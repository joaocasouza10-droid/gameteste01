import { useCallback, useEffect, useRef, useState } from 'react';
import { ArsenalModal } from './components/ArsenalModal';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { MultiplayerClient } from './game/MultiplayerClient';
import { EMPTY_DAMAGE_SENSOR, type DamageSensorSnapshot } from './game/damageSensor';
import {
  RangeEngine,
  type DamageFeedback,
  type MultiplayerHudSnapshot,
} from './game/RangeEngine';
import {
  createDefaultLoadout,
  createHudSnapshot,
  createInitialWeaponState,
  getWeaponCustomization,
  type GamePhase,
  type HudSnapshot,
  type LoadoutConfig,
  type WeaponCustomization,
} from './game/weapons';
import {
  ARENA_MAPS,
  DEFAULT_ARENA_ID,
  getArenaMapById,
  sanitizeArenaMapId,
  type ArenaMapId,
} from './shared/arenas';
import {
  DEFAULT_AVATAR_CUSTOMIZATION,
  sanitizeAvatarCustomization,
  type AvatarCustomization,
} from './shared/avatars';
import {
  DEFAULT_ROOM_CODE,
  PLAYER_MAX_HP,
  sanitizePlayerName,
  sanitizeRoomCode,
  type RoomSummary,
} from './shared/multiplayer';

import {
  DEFAULT_GAME_SETTINGS,
  sanitizeGameSettings,
  type GameSettings,
} from './shared/settings';

const LOADOUT_STORAGE_KEY = 'tkk_range_loadout_v1';
const AVATAR_STORAGE_KEY = 'tkk_avatar_v1';
const SETTINGS_STORAGE_KEY = 'tkk_settings_v1';
const PLAYER_NAME_STORAGE_KEY = 'tkk_player_name_v1';
const ROOM_CODE_STORAGE_KEY = 'tkk_room_code_v1';
const MAP_ID_STORAGE_KEY = 'tkk_map_id_v1';

function loadSavedLoadout(): LoadoutConfig {
  const fallback = createDefaultLoadout();
  try {
    const raw = window.localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LoadoutConfig>;
    if (
      Array.isArray(parsed.slots) &&
      parsed.slots.length === 2 &&
      typeof parsed.slots[0] === 'string' &&
      typeof parsed.slots[1] === 'string'
    ) {
      return {
        slots: [parsed.slots[0], parsed.slots[1]],
        customizations: {
          ...fallback.customizations,
          ...(parsed.customizations ?? {}),
        },
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

function loadSavedAvatar(): AvatarCustomization {
  try {
    const raw = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AVATAR_CUSTOMIZATION };
    return sanitizeAvatarCustomization(JSON.parse(raw) as Partial<AvatarCustomization>);
  } catch {
    return { ...DEFAULT_AVATAR_CUSTOMIZATION };
  }
}

function loadSavedSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    return sanitizeGameSettings(JSON.parse(raw) as Partial<GameSettings>);
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

function loadSavedString(key: string, fallback: string): string {
  try {
    const v = window.localStorage.getItem(key);
    if (v && v.trim().length > 0) return v;
  } catch {
    // Ignore
  }
  return fallback;
}

const INITIAL_MP_HUD: MultiplayerHudSnapshot = {
  roomCode: 'SHIPMENT-1',
  mapId: DEFAULT_ARENA_ID,
  selfId: '',
  hp: PLAYER_MAX_HP,
  maxHp: PLAYER_MAX_HP,
  alive: true,
  deaths: 0,
  killedBy: null,
  respawnAtMs: 0,
  players: [],
  killFeed: [],
  incomingHitId: 0,
  scoreboardOpen: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RangeEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const damageTimeoutRef = useRef<number | null>(null);
  const pendingLockRef = useRef<boolean>(true);
  const phaseRef = useRef<GamePhase>('title');

  const [loadout, setLoadout] = useState<LoadoutConfig>(() => loadSavedLoadout());
  const loadoutRef = useRef<LoadoutConfig>(loadout);
  loadoutRef.current = loadout;

  const [avatar, setAvatar] = useState<AvatarCustomization>(() => loadSavedAvatar());
  const avatarRef = useRef<AvatarCustomization>(avatar);
  avatarRef.current = avatar;

  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const resumeAfterSettingsRef = useRef(false);

  const [arsenalMode, setArsenalMode] = useState<'weapon' | 'avatar'>('weapon');

  const [playerName, setPlayerName] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const paramName = params.get('name');
    if (paramName) return sanitizePlayerName(paramName);
    return loadSavedString(PLAYER_NAME_STORAGE_KEY, 'Operador');
  });
  const [selectedMapId, setSelectedMapId] = useState<ArenaMapId>(() => {
    const params = new URLSearchParams(window.location.search);
    const paramMap = params.get('map');
    if (paramMap) return sanitizeArenaMapId(paramMap);
    return sanitizeArenaMapId(loadSavedString(MAP_ID_STORAGE_KEY, DEFAULT_ARENA_ID));
  });
  const selectedMapIdRef = useRef<ArenaMapId>(selectedMapId);
  selectedMapIdRef.current = selectedMapId;

  const [roomCode, setRoomCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const paramRoom = params.get('room');
    if (paramRoom) return sanitizeRoomCode(paramRoom);
    const paramMap = params.get('map');
    if (paramMap) return getArenaMapById(sanitizeArenaMapId(paramMap)).defaultRoomCode;
    return loadSavedString(
      ROOM_CODE_STORAGE_KEY,
      getArenaMapById(sanitizeArenaMapId(loadSavedString(MAP_ID_STORAGE_KEY, DEFAULT_ARENA_ID)))
        .defaultRoomCode,
    );
  });

  const [rooms, setRooms] = useState<RoomSummary[]>(() =>
    ARENA_MAPS.map((m) => ({
      code: m.defaultRoomCode,
      mapId: m.id,
      playerCount: 0,
      maxPlayers: 12,
    })),
  );
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(() =>
    createHudSnapshot(createInitialWeaponState(loadout), loadout, false, false),
  );
  const hudRef = useRef<HudSnapshot>(hud);
  hudRef.current = hud;

  const [mpHud, setMpHud] = useState<MultiplayerHudSnapshot>(INITIAL_MP_HUD);
  const [damageFeedback, setDamageFeedback] = useState<DamageFeedback | null>(null);
  const [damageSensor, setDamageSensor] = useState<DamageSensorSnapshot>(EMPTY_DAMAGE_SENSOR);
  const [isMuted, setIsMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(loadout));
    } catch {
      // Ignore
    }
  }, [loadout]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatar));
    } catch {
      // Ignore
    }
  }, [avatar]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, playerName);
    } catch {
      // Ignore
    }
  }, [playerName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ROOM_CODE_STORAGE_KEY, roomCode);
    } catch {
      // Ignore
    }
  }, [roomCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MAP_ID_STORAGE_KEY, selectedMapId);
    } catch {
      // Ignore
    }
    if (phaseRef.current === 'title') {
      engineRef.current?.previewArena(selectedMapId);
    }
  }, [selectedMapId]);

  // Fetch active rooms while on the lobby screen
  useEffect(() => {
    if (phase !== 'title') return;
    let active = true;
    const fetchRooms = async () => {
      try {
        const res = await fetch('/api/rooms');
        if (!res.ok) return;
        const data = (await res.json()) as { rooms?: RoomSummary[] };
        if (active && Array.isArray(data.rooms)) {
          setRooms(data.rooms);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    void fetchRooms();
    const id = window.setInterval(() => {
      void fetchRooms();
    }, 3000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [phase]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const initialLoadout = loadSavedLoadout();
    const initialAvatar = loadSavedAvatar();
    const initialSettings = loadSavedSettings();
    const client = new MultiplayerClient({
      onStatusChange: (status) => {
        if (status === 'disconnected' && phaseRef.current === 'title') {
          setIsConnecting(false);
        }
      },
      onRoomJoined: (payload) => {
        setIsConnecting(false);
        setConnectionError(null);
        setSelectedMapId(payload.mapId);
        const eng = engineRef.current;
        if (!eng) return;
        eng.applyRoomJoined(payload);
        const selfSnap = payload.players.find((p) => p.id === payload.selfId);
        if (phaseRef.current === 'title') {
          eng.startPlay(
            pendingLockRef.current,
            selfSnap
              ? { x: selfSnap.x, y: selfSnap.y, z: selfSnap.z, yaw: selfSnap.yaw }
              : undefined,
          );
        }
      },
      onRoomError: (message) => {
        setIsConnecting(false);
        setConnectionError(message);
      },
      onRoomState: (players, mapId) => {
        engineRef.current?.syncRoomPlayers(players, mapId);
      },
      onPlayerJoined: (player) => {
        engineRef.current?.handleRemotePlayerJoined(player);
      },
      onPlayerLeft: (playerId) => {
        engineRef.current?.handleRemotePlayerLeft(playerId);
      },
      onPlayerFired: (payload) => {
        engineRef.current?.handleRemotePlayerFired(payload);
      },
      onPlayerDamaged: (payload) => {
        engineRef.current?.handlePlayerDamaged(payload);
      },
      onPlayerKilled: (payload) => {
        engineRef.current?.handlePlayerKilled(payload);
      },
      onPlayerRespawned: (player) => {
        engineRef.current?.handlePlayerRespawned(player);
      },
    });
    mpClientRef.current = client;

    const engine = new RangeEngine(mountEl, initialLoadout, initialAvatar, initialSettings, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onMultiplayerHudUpdate: (mp) => {
        setMpHud(mp);
      },
      onDamageFeedback: (feedback) => {
        setDamageFeedback(feedback);
        if (damageTimeoutRef.current !== null) {
          window.clearTimeout(damageTimeoutRef.current);
        }
        damageTimeoutRef.current = window.setTimeout(() => {
          setDamageFeedback(null);
        }, 480);
      },
      onDamageSensorUpdate: (sensor) => {
        setDamageSensor(sensor);
      },
      onPhaseChange: (nextPhase) => {
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
        document.body.dataset.state = nextPhase;
      },
      onContextLossChange: (lost) => {
        setContextLost(lost);
      },
      onSettingsChange: (nextSettings) => {
        setSettings(sanitizeGameSettings(nextSettings));
      },
      onOpenSettings: () => {
        if (phaseRef.current === 'playing') {
          resumeAfterSettingsRef.current = true;
          engineRef.current?.pausePlay();
        } else {
          resumeAfterSettingsRef.current = false;
        }
        setSettingsOpen(true);
      },
      onLocalMoveSync: (payload) => {
        client.sendMove(payload);
      },
      onLocalFireSync: (payload) => {
        client.sendFire(payload);
      },
    });

    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      pendingLockRef.current = false;
      const autoMap = sanitizeArenaMapId(params.get('map') ?? selectedMapIdRef.current);
      const autoRoom = sanitizeRoomCode(
        params.get('room') ?? getArenaMapById(autoMap).defaultRoomCode ?? DEFAULT_ROOM_CODE,
      );
      const autoName = sanitizePlayerName(params.get('name') ?? 'Operador');
      const activeWeaponId = initialLoadout.slots[0];
      engine.previewArena(autoMap);
      client.connectAndJoin({
        roomCode: autoRoom,
        mapId: autoMap,
        name: autoName,
        weaponId: activeWeaponId,
        customization: getWeaponCustomization(initialLoadout, activeWeaponId),
        avatar: initialAvatar,
      });
      engine.startPlay(false);
    } else {
      engine.previewArena(selectedMapIdRef.current);
      document.body.dataset.state = 'title';
    }

    return () => {
      if (damageTimeoutRef.current !== null) {
        window.clearTimeout(damageTimeoutRef.current);
      }
      client.disconnect();
      mpClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectMap = useCallback((mapId: ArenaMapId) => {
    setSelectedMapId(mapId);
    engineRef.current?.previewArena(mapId);
    const presetCodes = new Set(ARENA_MAPS.map((m) => m.defaultRoomCode));
    setRoomCode((prev) => {
      const normalized = prev.trim().toUpperCase();
      if (!normalized || presetCodes.has(normalized) || normalized === DEFAULT_ROOM_CODE) {
        return getArenaMapById(mapId).defaultRoomCode;
      }
      return prev;
    });
  }, []);

  const handleSelectRoom = useCallback((room: RoomSummary) => {
    setRoomCode(room.code);
    setSelectedMapId(room.mapId);
    engineRef.current?.previewArena(room.mapId);
  }, []);

  const handleJoinMatch = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setConnectionError(null);
    setIsConnecting(true);
    pendingLockRef.current = true;

    const cleanName = sanitizePlayerName(playerName);
    const cleanRoom = sanitizeRoomCode(roomCode);
    setPlayerName(cleanName);
    setRoomCode(cleanRoom);

    const activeWeaponId = hudRef.current.activeWeaponId || loadoutRef.current.slots[0];
    const custom = getWeaponCustomization(loadoutRef.current, activeWeaponId);

    mpClientRef.current?.connectAndJoin({
      roomCode: cleanRoom,
      mapId: selectedMapId,
      name: cleanName,
      weaponId: activeWeaponId,
      customization: custom,
      avatar: avatarRef.current,
    });
  }, [playerName, roomCode, selectedMapId]);

  const handlePause = useCallback(() => {
    engineRef.current?.pausePlay();
  }, []);

  const handleResume = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.resumePlay(true);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setIsConnecting(false);
    setConnectionError(null);
    mpClientRef.current?.disconnect();
    engineRef.current?.returnToTitle();
  }, []);

  const handleOpenArsenal = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setArsenalMode('weapon');
    engineRef.current?.openArsenal(undefined, 'weapon');
  }, []);

  const handleOpenOperator = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setArsenalMode('avatar');
    engineRef.current?.openArsenal(undefined, 'avatar');
  }, []);

  const handleSwitchArsenalMode = useCallback((mode: 'weapon' | 'avatar') => {
    setArsenalMode(mode);
    engineRef.current?.setPreviewMode(mode);
  }, []);

  const handleUpdateAvatar = useCallback((nextAvatar: AvatarCustomization) => {
    const clean = sanitizeAvatarCustomization(nextAvatar);
    setAvatar(clean);
    engineRef.current?.updateAvatarCustomization(clean);
  }, []);

  const handleCloseArsenal = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.closeArsenal(true);
  }, []);

  const handleSelectInspectWeapon = useCallback((weaponId: string) => {
    engineRef.current?.setInspectedWeapon(weaponId);
  }, []);

  const handleUpdateCustomization = useCallback(
    (weaponId: string, custom: WeaponCustomization) => {
      setLoadout((prev) => ({
        ...prev,
        customizations: {
          ...prev.customizations,
          [weaponId]: custom,
        },
      }));
      engineRef.current?.updateWeaponCustomization(weaponId, custom);
    },
    [],
  );

  const handleEquipSlot = useCallback((slotIndex: 0 | 1, weaponId: string) => {
    setLoadout((prev) => {
      const nextSlots: [string, string] = [prev.slots[0], prev.slots[1]];
      nextSlots[slotIndex] = weaponId;
      return { ...prev, slots: nextSlots };
    });
    engineRef.current?.equipWeapon(slotIndex, weaponId);
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    setIsMuted(engineRef.current.toggleMute());
  }, []);

  const handleToggleCameraMode = useCallback(() => {
    engineRef.current?.toggleCameraPerspective();
  }, []);

  const handleOpenSettings = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (phaseRef.current === 'playing') {
      resumeAfterSettingsRef.current = true;
      engineRef.current?.pausePlay();
    } else {
      resumeAfterSettingsRef.current = false;
    }
    setSettingsOpen(true);
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    const clean = sanitizeGameSettings(next);
    setSettings(clean);
    engineRef.current?.updateSettings(clean);
  }, []);

  const handleResetSettings = useCallback(() => {
    const def = { ...DEFAULT_GAME_SETTINGS };
    setSettings(def);
    engineRef.current?.updateSettings(def);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
    if (resumeAfterSettingsRef.current) {
      resumeAfterSettingsRef.current = false;
      engineRef.current?.resumePlay(true);
    }
  }, []);

  const handleSelectSlot = useCallback((slotIndex: 0 | 1) => {
    engineRef.current?.selectSlot(slotIndex);
  }, []);

  const handleReload = useCallback(() => {
    engineRef.current?.triggerReload();
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0b0e14]">
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0e14]/95 px-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-[#121926] p-6">
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Contexto Gráfico Interrompido
            </h2>
            <p className="text-sm text-slate-300">
              Aguardando restauração do WebGL para continuar na arena online.
            </p>
          </div>
        </div>
      )}

      {phase === 'title' && (
        <TitleOverlay
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          roomCode={roomCode}
          onRoomCodeChange={setRoomCode}
          selectedMapId={selectedMapId}
          onSelectMap={handleSelectMap}
          rooms={rooms}
          onSelectRoom={handleSelectRoom}
          isConnecting={isConnecting}
          connectionError={connectionError}
          onJoinMatch={handleJoinMatch}
          onOpenArsenal={handleOpenArsenal}
          onOpenOperator={handleOpenOperator}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {phase === 'playing' && (
        <GameHud
          hud={hud}
          mpHud={mpHud}
          damageFeedback={damageFeedback}
          damageSensor={damageSensor}
          cameraMode={settings.cameraMode}
          isMuted={isMuted}
          onToggleCameraMode={handleToggleCameraMode}
          onOpenSettings={handleOpenSettings}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onOpenArsenal={handleOpenArsenal}
          onSelectSlot={handleSelectSlot}
          onReload={handleReload}
        />
      )}

      {phase === 'paused' && !settingsOpen && (
        <PauseModal
          hud={hud}
          mpHud={mpHud}
          onResume={handleResume}
          onOpenArsenal={handleOpenArsenal}
          onOpenSettings={handleOpenSettings}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {phase === 'customizing' && (
        <ArsenalModal
          mode={arsenalMode}
          onModeChange={handleSwitchArsenalMode}
          loadout={loadout}
          avatar={avatar}
          initialWeaponId={hud.activeWeaponId}
          onSelectInspectWeapon={handleSelectInspectWeapon}
          onUpdateCustomization={handleUpdateCustomization}
          onUpdateAvatar={handleUpdateAvatar}
          onEquipSlot={handleEquipSlot}
          onClose={handleCloseArsenal}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleUpdateSettings}
          onResetDefaults={handleResetSettings}
          onClose={handleCloseSettings}
        />
      )}
    </main>
  );
}
