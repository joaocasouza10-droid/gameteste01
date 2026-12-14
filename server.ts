import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { MUZZLE_SPECS, getWeaponSpecById, type Vec3Tuple } from './src/game/weapons.ts';
import {
  ARENA_MAPS,
  DEFAULT_ARENA_ID,
  sanitizeArenaMapId,
  type ArenaMapId,
} from './src/shared/arenas.ts';
import { sanitizeAvatarCustomization } from './src/shared/avatars.ts';
import {
  DEFAULT_ROOM_CODE,
  MAX_PLAYERS_PER_ROOM,
  PLAYER_ACCENT_PALETTE,
  PLAYER_MAX_HP,
  RESPAWN_DELAY_MS,
  clampPlayerPosition,
  isValidWeaponId,
  pickBestSpawnPoint,
  resolvePendingRespawns,
  sanitizeCustomization,
  sanitizePlayerName,
  sanitizeRoomCode,
  validateAndApplyShot,
  type ClientToServerMessage,
  type KillFeedEntry,
  type MultiplayerPlayerSnapshot,
  type RoomSummary,
  type ServerPlayerRecord,
  type ServerToClientMessage,
  type TracerSegment,
} from './src/shared/multiplayer.ts';

interface RoomState {
  code: string;
  mapId: ArenaMapId;
  players: Map<string, ServerPlayerRecord>;
  sockets: Map<string, WebSocket>;
  killFeed: KillFeedEntry[];
  dirty: boolean;
}

const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const RUNNING_UNDER_TSX =
  process.env.npm_lifecycle_event === 'dev' ||
  process.execArgv.some((arg) => arg.includes('tsx')) ||
  process.argv.some((arg) => arg.includes('tsx'));
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (!RUNNING_UNDER_TSX &&
    process.env.NODE_ENV !== 'development' &&
    fs.existsSync(path.join(DIST_DIR, 'index.html')));

const rooms = new Map<string, RoomState>();
const killCounterRef = { value: 0 };
const DEFAULT_PUBLIC_ROOMS = new Set<string>();

function getOrCreateRoom(code: string, requestedMapId?: ArenaMapId): RoomState {
  let room = rooms.get(code);
  if (!room) {
    const matchedPreset = ARENA_MAPS.find((m) => m.defaultRoomCode === code);
    const resolvedMap = sanitizeArenaMapId(
      requestedMapId ?? matchedPreset?.id ?? DEFAULT_ARENA_ID,
    );
    room = {
      code,
      mapId: resolvedMap,
      players: new Map(),
      sockets: new Map(),
      killFeed: [],
      dirty: false,
    };
    rooms.set(code, room);
  }
  return room;
}

// Keep all 3 CoD arena public rooms permanently visible in the lobby
for (const arena of ARENA_MAPS) {
  DEFAULT_PUBLIC_ROOMS.add(arena.defaultRoomCode);
  getOrCreateRoom(arena.defaultRoomCode, arena.id);
}
DEFAULT_PUBLIC_ROOMS.add(DEFAULT_ROOM_CODE);

function toPublicSnapshot(p: ServerPlayerRecord): MultiplayerPlayerSnapshot {
  return {
    id: p.id,
    name: p.name,
    accentColor: p.accentColor,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    weaponId: p.weaponId,
    customization: p.customization,
    avatar: p.avatar,
    isAiming: p.isAiming,
    isMoving: p.isMoving,
    hp: p.hp,
    maxHp: p.maxHp,
    alive: p.alive,
    kills: p.kills,
    deaths: p.deaths,
    damageDealt: p.damageDealt,
    headshots: p.headshots,
  };
}

function sendJson(ws: WebSocket, msg: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: RoomState, msg: ServerToClientMessage, excludeId?: string): void {
  const payload = JSON.stringify(msg);
  for (const [id, sock] of room.sockets.entries()) {
    if (id === excludeId) continue;
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(payload);
    }
  }
}

function leaveCurrentRoom(playerId: string, roomCode: string | null): void {
  if (!roomCode) return;
  const room = rooms.get(roomCode);
  if (!room) return;
  const existed = room.players.delete(playerId);
  room.sockets.delete(playerId);
  if (existed) {
    room.dirty = true;
    broadcastRoom(room, { type: 'player:left', playerId });
  }
  if (!DEFAULT_PUBLIC_ROOMS.has(room.code) && room.players.size === 0) {
    rooms.delete(room.code);
  }
}

function listActiveRooms(): RoomSummary[] {
  const list: RoomSummary[] = [];
  for (const room of rooms.values()) {
    list.push({
      code: room.code,
      mapId: room.mapId,
      playerCount: room.players.size,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
    });
  }
  list.sort((a, b) => {
    if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
    const aPub = DEFAULT_PUBLIC_ROOMS.has(a.code) ? 0 : 1;
    const bPub = DEFAULT_PUBLIC_ROOMS.has(b.code) ? 0 : 1;
    return aPub - bPub;
  });
  return list;
}

function finiteOr(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function sanitizeTracers(raw: unknown): TracerSegment[] {
  if (!Array.isArray(raw)) return [];
  const out: TracerSegment[] = [];
  for (const item of raw.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue;
    const seg = item as { start?: Partial<Vec3Tuple>; end?: Partial<Vec3Tuple> };
    if (!seg.start || !seg.end) continue;
    out.push({
      start: {
        x: finiteOr(seg.start.x, 0),
        y: finiteOr(seg.start.y, 1.5),
        z: finiteOr(seg.start.z, 0),
      },
      end: {
        x: finiteOr(seg.end.x, 0),
        y: finiteOr(seg.end.y, 1.5),
        z: finiteOr(seg.end.z, -20),
      },
    });
  }
  return out;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: listActiveRooms() });
  });

  if (IS_PROD) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      const indexFile = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 32 * 1024,
  });

  wss.on('connection', (ws) => {
    const clientId = crypto.randomUUID().slice(0, 8);
    let currentRoomCode: string | null = null;

    ws.on('message', (rawData) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(rawData.toString('utf8')) as ClientToServerMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

      if (msg.type === 'room:join') {
        const nextCode = sanitizeRoomCode(typeof msg.roomCode === 'string' ? msg.roomCode : '');
        const requestedMap =
          typeof msg.mapId === 'string' ? sanitizeArenaMapId(msg.mapId) : undefined;
        const room = getOrCreateRoom(nextCode, requestedMap);

        if (currentRoomCode !== nextCode && room.players.size >= MAX_PLAYERS_PER_ROOM) {
          sendJson(ws, {
            type: 'room:error',
            message: `Sala ${nextCode} atingiu o limite de ${MAX_PLAYERS_PER_ROOM} jogadores.`,
          });
          return;
        }

        if (currentRoomCode && currentRoomCode !== nextCode) {
          leaveCurrentRoom(clientId, currentRoomCode);
        }

        currentRoomCode = nextCode;
        const occupied: Vec3Tuple[] = [];
        for (const p of room.players.values()) {
          if (p.id !== clientId && p.alive) {
            occupied.push({ x: p.x, y: p.y, z: p.z });
          }
        }
        const spawn = pickBestSpawnPoint(occupied, room.mapId);
        const weaponId = isValidWeaponId(msg.weaponId) ? msg.weaponId : 'mk18';
        const custom = sanitizeCustomization(weaponId, msg.customization);
        const avatar = sanitizeAvatarCustomization(msg.avatar);
        const accentColor =
          PLAYER_ACCENT_PALETTE[room.players.size % PLAYER_ACCENT_PALETTE.length];

        const record: ServerPlayerRecord = {
          id: clientId,
          name: sanitizePlayerName(typeof msg.name === 'string' ? msg.name : ''),
          accentColor,
          x: spawn.x,
          y: spawn.y,
          z: spawn.z,
          yaw: spawn.yaw,
          pitch: 0,
          weaponId,
          customization: custom,
          avatar,
          isAiming: false,
          isMoving: false,
          hp: PLAYER_MAX_HP,
          maxHp: PLAYER_MAX_HP,
          alive: true,
          kills: 0,
          deaths: 0,
          damageDealt: 0,
          headshots: 0,
          lastShotServerMs: -10000,
          respawnAtMs: 0,
        };

        room.players.set(clientId, record);
        room.sockets.set(clientId, ws);
        room.dirty = true;

        const snapshot = toPublicSnapshot(record);
        sendJson(ws, {
          type: 'room:joined',
          selfId: clientId,
          roomCode: room.code,
          mapId: room.mapId,
          players: Array.from(room.players.values()).map(toPublicSnapshot),
          killFeed: room.killFeed.slice(-6),
        });
        broadcastRoom(room, { type: 'player:joined', player: snapshot }, clientId);
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      const player = room.players.get(clientId);
      if (!player) return;

      if (msg.type === 'player:move') {
        const weaponId = isValidWeaponId(msg.weaponId) ? msg.weaponId : player.weaponId;
        player.weaponId = weaponId;
        player.customization = sanitizeCustomization(weaponId, msg.customization);
        if (msg.avatar) {
          player.avatar = sanitizeAvatarCustomization(msg.avatar);
        }
        player.isAiming = Boolean(msg.isAiming);
        player.isMoving = Boolean(msg.isMoving);

        if (player.alive) {
          const clamped = clampPlayerPosition(
            {
              x: finiteOr(msg.x, player.x),
              y: finiteOr(msg.y, player.y),
              z: finiteOr(msg.z, player.z),
            },
            room.mapId,
          );
          player.x = clamped.x;
          player.y = clamped.y;
          player.z = clamped.z;
          player.yaw = finiteOr(msg.yaw, player.yaw);
          player.pitch = Math.max(-1.45, Math.min(1.45, finiteOr(msg.pitch, player.pitch)));
        }
        room.dirty = true;
        return;
      }

      if (msg.type === 'player:fire') {
        const weaponId = isValidWeaponId(msg.weaponId) ? msg.weaponId : player.weaponId;
        const spec = getWeaponSpecById(weaponId);
        const nowMs = Date.now();
        const origin: Vec3Tuple = {
          x: finiteOr(msg.origin?.x, player.x),
          y: finiteOr(msg.origin?.y, player.y),
          z: finiteOr(msg.origin?.z, player.z),
        };
        const hits = Array.isArray(msg.hits)
          ? msg.hits
              .filter((h) => h && typeof h.victimId === 'string')
              .map((h) => ({
                victimId: h.victimId,
                isHead: Boolean(h.isHead),
                hitPoint: {
                  x: finiteOr(h.hitPoint?.x, 0),
                  y: finiteOr(h.hitPoint?.y, 1.5),
                  z: finiteOr(h.hitPoint?.z, 0),
                },
              }))
          : [];

        const result = validateAndApplyShot(
          player,
          room.players,
          spec.id,
          origin,
          hits,
          nowMs,
          killCounterRef,
        );

        if (!result.accepted) return;

        const isSuppressed = MUZZLE_SPECS[player.customization.muzzle]?.isSuppressed ?? false;
        const tracers = sanitizeTracers(msg.tracers);
        broadcastRoom(
          room,
          {
            type: 'player:fired',
            shooterId: player.id,
            weaponId: spec.id,
            isSuppressed,
            tracers,
          },
          player.id,
        );

        for (const dmgEv of result.damageEvents) {
          broadcastRoom(room, {
            type: 'player:damaged',
            attackerId: player.id,
            attackerName: player.name,
            weaponShortName: spec.shortName,
            attackerOrigin: { x: player.x, y: player.y, z: player.z },
            victimId: dmgEv.victimId,
            damage: dmgEv.damage,
            isHeadshot: dmgEv.isHeadshot,
            victimHp: dmgEv.victimHp,
          });
        }

        for (const entry of result.killEntries) {
          room.killFeed.push(entry);
          if (room.killFeed.length > 16) {
            room.killFeed.shift();
          }
          broadcastRoom(room, {
            type: 'player:killed',
            entry,
            respawnDelayMs: RESPAWN_DELAY_MS,
          });
        }

        if (result.damageEvents.length > 0 || result.killEntries.length > 0) {
          room.dirty = true;
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(clientId, currentRoomCode);
      currentRoomCode = null;
    });

    ws.on('error', () => {
      leaveCurrentRoom(clientId, currentRoomCode);
      currentRoomCode = null;
    });
  });

  // 20Hz authoritative room state & respawn tick
  setInterval(() => {
    const nowMs = Date.now();
    for (const room of rooms.values()) {
      if (room.players.size === 0) continue;

      const respawned = resolvePendingRespawns(room.players, nowMs, room.mapId);
      for (const p of respawned) {
        room.dirty = true;
        broadcastRoom(room, {
          type: 'player:respawned',
          player: toPublicSnapshot(p),
        });
      }

      if (room.dirty) {
        room.dirty = false;
        broadcastRoom(room, {
          type: 'room:state',
          roomCode: room.code,
          mapId: room.mapId,
          players: Array.from(room.players.values()).map(toPublicSnapshot),
        });
      }
    }
  }, 50);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TKK Arena multiplayer server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
