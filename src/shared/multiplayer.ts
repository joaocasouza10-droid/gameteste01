import {
  calculateShotDamage,
  getDefaultCustomizationForWeapon,
  getWeaponSpecById,
  WEAPON_CATALOG,
  type NormalizedWeaponCustomization,
  type Vec3Tuple,
  type WeaponCustomization,
} from '../game/weapons.ts';
import type { AvatarCustomization } from './avatars.ts';
import {
  DEFAULT_ARENA_ID,
  getArenaMapById,
  sanitizeArenaMapId,
  type ArenaMapId,
  type ArenaSpawnPoint,
} from './arenas.ts';

export const DEFAULT_ROOM_CODE = 'ARENA-1';
export const MAX_PLAYERS_PER_ROOM = 12;
export const PLAYER_MAX_HP = 100;
export const RESPAWN_DELAY_MS = 3000;

// Default bounds export kept for tests & default map reference
export const ARENA_BOUNDS = getArenaMapById(DEFAULT_ARENA_ID).bounds;

export const PLAYER_ACCENT_PALETTE: readonly string[] = [
  '#00ff88',
  '#38bdf8',
  '#ffaa00',
  '#f43f5e',
  '#a78bfa',
  '#2dd4bf',
] as const;

export interface MultiplayerPlayerSnapshot {
  id: string;
  name: string;
  accentColor: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  weaponId: string;
  customization: NormalizedWeaponCustomization;
  avatar: AvatarCustomization;
  isAiming: boolean;
  isMoving: boolean;
  hp: number;
  maxHp: number;
  alive: boolean;
  kills: number;
  deaths: number;
  damageDealt: number;
  headshots: number;
}

export interface KillFeedEntry {
  id: string;
  killerId: string;
  killerName: string;
  victimId: string;
  victimName: string;
  weaponShortName: string;
  isHeadshot: boolean;
  timestampMs: number;
}

export interface RoomSummary {
  code: string;
  mapId: ArenaMapId;
  playerCount: number;
  maxPlayers: number;
}

export interface ShotHitClaim {
  victimId: string;
  isHead: boolean;
  hitPoint: Vec3Tuple;
}

export interface TracerSegment {
  start: Vec3Tuple;
  end: Vec3Tuple;
}

export type ClientToServerMessage =
  | {
      type: 'room:join';
      roomCode: string;
      mapId?: ArenaMapId;
      name: string;
      weaponId: string;
      customization: WeaponCustomization;
      avatar?: AvatarCustomization;
    }
  | {
      type: 'player:move';
      x: number;
      y: number;
      z: number;
      yaw: number;
      pitch: number;
      weaponId: string;
      customization: WeaponCustomization;
      avatar?: AvatarCustomization;
      isAiming: boolean;
      isMoving: boolean;
    }
  | {
      type: 'player:fire';
      weaponId: string;
      origin: Vec3Tuple;
      tracers: TracerSegment[];
      hits: ShotHitClaim[];
    };

export type ServerToClientMessage =
  | {
      type: 'room:joined';
      selfId: string;
      roomCode: string;
      mapId: ArenaMapId;
      players: MultiplayerPlayerSnapshot[];
      killFeed: KillFeedEntry[];
    }
  | {
      type: 'room:error';
      message: string;
    }
  | {
      type: 'room:state';
      roomCode: string;
      mapId: ArenaMapId;
      players: MultiplayerPlayerSnapshot[];
    }
  | {
      type: 'player:joined';
      player: MultiplayerPlayerSnapshot;
    }
  | {
      type: 'player:left';
      playerId: string;
    }
  | {
      type: 'player:fired';
      shooterId: string;
      weaponId: string;
      isSuppressed: boolean;
      tracers: TracerSegment[];
    }
  | {
      type: 'player:damaged';
      attackerId: string;
      attackerName: string;
      weaponShortName: string;
      attackerOrigin: Vec3Tuple;
      victimId: string;
      damage: number;
      isHeadshot: boolean;
      victimHp: number;
    }
  | {
      type: 'player:killed';
      entry: KillFeedEntry;
      respawnDelayMs: number;
    }
  | {
      type: 'player:respawned';
      player: MultiplayerPlayerSnapshot;
    };

export function sanitizePlayerName(raw: string): string {
  const cleaned = raw
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .trim()
    .slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'Operador';
}

export function sanitizeRoomCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 16);
  return cleaned.length >= 2 ? cleaned : DEFAULT_ROOM_CODE;
}

export function isValidWeaponId(weaponId: string): boolean {
  return WEAPON_CATALOG.some((w) => w.id === weaponId);
}

export function sanitizeCustomization(
  weaponId: string,
  custom?: Partial<WeaponCustomization> | null,
): NormalizedWeaponCustomization {
  const fallback = getDefaultCustomizationForWeapon(weaponId);
  if (!custom) return fallback;

  const optic =
    custom.optic === 'iron' ||
    custom.optic === 'red_dot' ||
    custom.optic === 'holo' ||
    custom.optic === 'acog' ||
    custom.optic === 'sniper_scope'
      ? custom.optic
      : fallback.optic;

  const barrel =
    custom.barrel === 'standard' || custom.barrel === 'short' || custom.barrel === 'long'
      ? custom.barrel
      : fallback.barrel;

  const muzzle =
    custom.muzzle === 'none' ||
    custom.muzzle === 'suppressor' ||
    custom.muzzle === 'compensator' ||
    custom.muzzle === 'flash_hider'
      ? custom.muzzle
      : fallback.muzzle;

  const underbarrel =
    custom.underbarrel === 'none' ||
    custom.underbarrel === 'vertical_grip' ||
    custom.underbarrel === 'angled_grip' ||
    custom.underbarrel === 'bipod'
      ? custom.underbarrel
      : fallback.underbarrel;

  const magazine =
    custom.magazine === 'standard' ||
    custom.magazine === 'extended' ||
    custom.magazine === 'drum' ||
    custom.magazine === 'fast_mag'
      ? custom.magazine
      : fallback.magazine;

  const laser =
    custom.laser === 'none' || custom.laser === 'tac_green' || custom.laser === 'ir_red'
      ? custom.laser
      : fallback.laser;

  const stock =
    custom.stock === 'standard' || custom.stock === 'no_stock' || custom.stock === 'heavy_stock'
      ? custom.stock
      : fallback.stock;

  const paint =
    custom.paint === 'obsidian' ||
    custom.paint === 'desert' ||
    custom.paint === 'olive' ||
    custom.paint === 'arctic' ||
    custom.paint === 'urban_tiger' ||
    custom.paint === 'crimson' ||
    custom.paint === 'cobalt' ||
    custom.paint === 'gold'
      ? custom.paint
      : fallback.paint;

  return { optic, barrel, muzzle, underbarrel, magazine, laser, stock, paint };
}

export function clampPlayerPosition(pos: Vec3Tuple, mapId: ArenaMapId = DEFAULT_ARENA_ID): Vec3Tuple {
  const bounds = getArenaMapById(mapId).bounds;
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, Number.isFinite(pos.x) ? pos.x : 0)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, Number.isFinite(pos.y) ? pos.y : 1.75)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, Number.isFinite(pos.z) ? pos.z : 16)),
  };
}

export function pickBestSpawnPoint(
  occupiedPositions: Vec3Tuple[],
  mapId: ArenaMapId = DEFAULT_ARENA_ID,
): ArenaSpawnPoint {
  const spawns = getArenaMapById(sanitizeArenaMapId(mapId)).spawnPoints;
  if (occupiedPositions.length === 0) {
    return spawns[0];
  }
  let best = spawns[0];
  let bestMinDistSq = -1;
  for (const candidate of spawns) {
    let minDistSq = Number.POSITIVE_INFINITY;
    for (const occ of occupiedPositions) {
      const dx = candidate.x - occ.x;
      const dz = candidate.z - occ.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDistSq) minDistSq = distSq;
    }
    if (minDistSq > bestMinDistSq) {
      bestMinDistSq = minDistSq;
      best = candidate;
    }
  }
  return best;
}

export interface ServerPlayerRecord extends MultiplayerPlayerSnapshot {
  lastShotServerMs: number;
  respawnAtMs: number;
}

export interface ShotResolutionResult {
  accepted: boolean;
  damageEvents: Array<{
    victimId: string;
    damage: number;
    isHeadshot: boolean;
    victimHp: number;
    killed: boolean;
  }>;
  killEntries: KillFeedEntry[];
}

export function validateAndApplyShot(
  shooter: ServerPlayerRecord,
  playersById: Map<string, ServerPlayerRecord>,
  weaponId: string,
  origin: Vec3Tuple,
  hits: ShotHitClaim[],
  nowMs: number,
  killCounterRef: { value: number },
): ShotResolutionResult {
  if (!shooter.alive || !isValidWeaponId(weaponId)) {
    return { accepted: false, damageEvents: [], killEntries: [] };
  }

  const spec = getWeaponSpecById(weaponId);
  if (nowMs - shooter.lastShotServerMs < spec.fireRateMs * 0.72) {
    return { accepted: false, damageEvents: [], killEntries: [] };
  }

  const ox = (origin?.x ?? shooter.x) - shooter.x;
  const oy = (origin?.y ?? shooter.y) - shooter.y;
  const oz = (origin?.z ?? shooter.z) - shooter.z;
  if (ox * ox + oy * oy + oz * oz > 16) {
    return { accepted: false, damageEvents: [], killEntries: [] };
  }

  shooter.lastShotServerMs = nowMs;
  const maxClaims = Math.max(1, spec.pellets);
  const clampedHits = hits.slice(0, maxClaims);

  const victimAgg = new Map<
    string,
    { totalDamage: number; anyHeadshot: boolean }
  >();

  for (const hit of clampedHits) {
    if (!hit || hit.victimId === shooter.id) continue;
    const victim = playersById.get(hit.victimId);
    if (!victim || !victim.alive) continue;

    const vx = (hit.hitPoint?.x ?? victim.x) - victim.x;
    const vz = (hit.hitPoint?.z ?? victim.z) - victim.z;
    const vy = hit.hitPoint?.y ?? victim.y;
    const feetY = victim.y - 1.75;
    if (vx * vx + vz * vz > 3.25 || vy < feetY - 0.5 || vy > feetY + 2.6) {
      continue;
    }

    const dmg = calculateShotDamage(spec, Boolean(hit.isHead));
    const existing = victimAgg.get(victim.id) ?? { totalDamage: 0, anyHeadshot: false };
    existing.totalDamage += dmg;
    if (hit.isHead) existing.anyHeadshot = true;
    victimAgg.set(victim.id, existing);
  }

  const damageEvents: ShotResolutionResult['damageEvents'] = [];
  const killEntries: KillFeedEntry[] = [];

  for (const [victimId, agg] of victimAgg.entries()) {
    const victim = playersById.get(victimId);
    if (!victim || !victim.alive) continue;

    const applied = Math.min(victim.hp, agg.totalDamage);
    victim.hp = Math.max(0, victim.hp - applied);
    shooter.damageDealt += applied;
    if (agg.anyHeadshot) shooter.headshots += 1;

    let killed = false;
    if (victim.hp <= 0) {
      killed = true;
      victim.alive = false;
      victim.deaths += 1;
      victim.respawnAtMs = nowMs + RESPAWN_DELAY_MS;
      shooter.kills += 1;
      killCounterRef.value += 1;
      killEntries.push({
        id: `kill-${nowMs}-${killCounterRef.value}`,
        killerId: shooter.id,
        killerName: shooter.name,
        victimId: victim.id,
        victimName: victim.name,
        weaponShortName: spec.shortName,
        isHeadshot: agg.anyHeadshot,
        timestampMs: nowMs,
      });
    }

    damageEvents.push({
      victimId,
      damage: agg.totalDamage,
      isHeadshot: agg.anyHeadshot,
      victimHp: victim.hp,
      killed,
    });
  }

  return {
    accepted: true,
    damageEvents,
    killEntries,
  };
}

export function resolvePendingRespawns(
  playersById: Map<string, ServerPlayerRecord>,
  nowMs: number,
  mapId: ArenaMapId = DEFAULT_ARENA_ID,
): ServerPlayerRecord[] {
  const respawned: ServerPlayerRecord[] = [];
  for (const player of playersById.values()) {
    if (!player.alive && player.respawnAtMs > 0 && nowMs >= player.respawnAtMs) {
      const others: Vec3Tuple[] = [];
      for (const other of playersById.values()) {
        if (other.id !== player.id && other.alive) {
          others.push({ x: other.x, y: other.y, z: other.z });
        }
      }
      const spawn = pickBestSpawnPoint(others, mapId);
      player.x = spawn.x;
      player.y = spawn.y;
      player.z = spawn.z;
      player.yaw = spawn.yaw;
      player.pitch = 0;
      player.hp = PLAYER_MAX_HP;
      player.alive = true;
      player.respawnAtMs = 0;
      respawned.push(player);
    }
  }
  return respawned;
}
