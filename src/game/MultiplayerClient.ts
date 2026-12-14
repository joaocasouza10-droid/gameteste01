import type { ArenaMapId } from '../shared/arenas';
import type { AvatarCustomization } from '../shared/avatars';
import type { WeaponCustomization, Vec3Tuple } from './weapons';
import type {
  ClientToServerMessage,
  KillFeedEntry,
  MultiplayerPlayerSnapshot,
  ServerToClientMessage,
  ShotHitClaim,
  TracerSegment,
} from '../shared/multiplayer';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface MultiplayerClientHandlers {
  onStatusChange: (status: ConnectionStatus) => void;
  onRoomJoined: (payload: {
    selfId: string;
    roomCode: string;
    mapId: ArenaMapId;
    players: MultiplayerPlayerSnapshot[];
    killFeed: KillFeedEntry[];
  }) => void;
  onRoomError: (message: string) => void;
  onRoomState: (players: MultiplayerPlayerSnapshot[], mapId: ArenaMapId) => void;
  onPlayerJoined: (player: MultiplayerPlayerSnapshot) => void;
  onPlayerLeft: (playerId: string) => void;
  onPlayerFired: (payload: {
    shooterId: string;
    weaponId: string;
    isSuppressed: boolean;
    tracers: TracerSegment[];
  }) => void;
  onPlayerDamaged: (payload: {
    attackerId: string;
    attackerName: string;
    weaponShortName: string;
    attackerOrigin: Vec3Tuple;
    victimId: string;
    damage: number;
    isHeadshot: boolean;
    victimHp: number;
  }) => void;
  onPlayerKilled: (payload: { entry: KillFeedEntry; respawnDelayMs: number }) => void;
  onPlayerRespawned: (player: MultiplayerPlayerSnapshot) => void;
}

export class MultiplayerClient {
  private readonly handlers: MultiplayerClientHandlers;
  private socket: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private desiredJoin: {
    roomCode: string;
    mapId?: ArenaMapId;
    name: string;
    weaponId: string;
    customization: WeaponCustomization;
    avatar: AvatarCustomization;
  } | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private manualDisconnect = false;

  constructor(handlers: MultiplayerClientHandlers) {
    this.handlers = handlers;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public connectAndJoin(params: {
    roomCode: string;
    mapId?: ArenaMapId;
    name: string;
    weaponId: string;
    customization: WeaponCustomization;
    avatar: AvatarCustomization;
  }): void {
    this.manualDisconnect = false;
    this.desiredJoin = { ...params };

    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.send({ type: 'room:join', ...params });
      return;
    }

    if (this.socket && this.socket.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.openSocket();
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.desiredJoin = null;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.setStatus('disconnected');
  }

  public sendMove(payload: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    weaponId: string;
    customization: WeaponCustomization;
    avatar: AvatarCustomization;
    isAiming: boolean;
    isMoving: boolean;
  }): void {
    this.send({ type: 'player:move', ...payload });
  }

  public sendFire(payload: {
    weaponId: string;
    origin: Vec3Tuple;
    tracers: TracerSegment[];
    hits: ShotHitClaim[];
  }): void {
    this.send({ type: 'player:fire', ...payload });
  }

  private send(msg: ClientToServerMessage): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(msg));
  }

  private setStatus(next: ConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.handlers.onStatusChange(next);
  }

  private openSocket(): void {
    if (typeof window === 'undefined') return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    this.setStatus('connecting');
    const ws = new WebSocket(wsUrl);
    this.socket = ws;

    ws.addEventListener('open', () => {
      if (this.socket !== ws) return;
      this.reconnectAttempt = 0;
      this.setStatus('connected');
      if (this.desiredJoin) {
        this.send({ type: 'room:join', ...this.desiredJoin });
      }
    });

    ws.addEventListener('message', (ev) => {
      if (typeof ev.data !== 'string') return;
      let msg: ServerToClientMessage;
      try {
        msg = JSON.parse(ev.data) as ServerToClientMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'room:joined':
          this.handlers.onRoomJoined(msg);
          break;
        case 'room:error':
          this.handlers.onRoomError(msg.message);
          break;
        case 'room:state':
          this.handlers.onRoomState(msg.players, msg.mapId);
          break;
        case 'player:joined':
          this.handlers.onPlayerJoined(msg.player);
          break;
        case 'player:left':
          this.handlers.onPlayerLeft(msg.playerId);
          break;
        case 'player:fired':
          this.handlers.onPlayerFired(msg);
          break;
        case 'player:damaged':
          this.handlers.onPlayerDamaged(msg);
          break;
        case 'player:killed':
          this.handlers.onPlayerKilled({ entry: msg.entry, respawnDelayMs: msg.respawnDelayMs });
          break;
        case 'player:respawned':
          this.handlers.onPlayerRespawned(msg.player);
          break;
      }
    });

    ws.addEventListener('close', () => {
      if (this.socket === ws) {
        this.socket = null;
      }
      this.setStatus('disconnected');
      if (!this.manualDisconnect && this.desiredJoin) {
        const delayMs = Math.min(4000, 600 * Math.pow(1.5, this.reconnectAttempt));
        this.reconnectAttempt += 1;
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          if (!this.manualDisconnect && this.desiredJoin) {
            this.openSocket();
          }
        }, delayMs);
      }
    });

    ws.addEventListener('error', () => {
      // Close event handles reconnect cleanly
    });
  }
}
