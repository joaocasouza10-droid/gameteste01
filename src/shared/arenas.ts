import type { Vec3Tuple } from '../game/weapons.ts';

export type ArenaMapId = 'killhouse' | 'shipment' | 'rust_outpost';

export interface ArenaObstacleSpec {
  id: string;
  kind: 'crate' | 'container' | 'barrier' | 'pillar' | 'platform' | 'tank' | 'wall';
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  colorHex?: number;
  accentColor?: number;
}

export interface ArenaSpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface ArenaBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface ArenaMapSpec {
  id: ArenaMapId;
  name: string;
  shortName: string;
  subtitle: string;
  defaultRoomCode: string;
  isOutdoor: boolean;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  floorHex: number;
  gridLineHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  keyLightHex: number;
  keyLightIntensity: number;
  keyLightPos: Vec3Tuple;
  accentLights: Array<{ color: number; intensity: number; distance: number; pos: Vec3Tuple }>;
  wallHex: number;
  wallHeight: number;
  hasRoofTrusses: boolean;
  bounds: ArenaBounds;
  spawnPoints: readonly ArenaSpawnPoint[];
  obstacles: readonly ArenaObstacleSpec[];
}

export const DEFAULT_ARENA_ID: ArenaMapId = 'shipment';

export const ARENA_MAPS: readonly ArenaMapSpec[] = [
  {
    id: 'shipment',
    name: 'Porto de Contêineres',
    shortName: 'Porto CQB',
    subtitle: 'CQB Intenso · Estilo Shipment',
    defaultRoomCode: 'SHIPMENT-1',
    isOutdoor: true,
    skyHex: 0x162233,
    fogHex: 0x162233,
    fogDensity: 0.011,
    floorHex: 0x262f3b,
    gridLineHex: 0x3b495c,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x1e293b,
    hemiIntensity: 0.95,
    keyLightHex: 0xfff1dc,
    keyLightIntensity: 1.9,
    keyLightPos: { x: 24, y: 36, z: 18 },
    accentLights: [
      { color: 0x38bdf8, intensity: 18, distance: 32, pos: { x: -12, y: 7, z: -12 } },
      { color: 0xf59e0b, intensity: 18, distance: 32, pos: { x: 12, y: 7, z: 10 } },
    ],
    wallHex: 0x1d2736,
    wallHeight: 5.5,
    hasRoofTrusses: false,
    bounds: { minX: -22.5, maxX: 22.5, minZ: -22.5, maxZ: 22.5, minY: 1.75, maxY: 10.5 },
    spawnPoints: [
      { x: -17.5, y: 1.75, z: 17.5, yaw: -0.78 },
      { x: 17.5, y: 1.75, z: -17.5, yaw: 2.36 },
      { x: 17.5, y: 1.75, z: 17.5, yaw: 0.78 },
      { x: -17.5, y: 1.75, z: -17.5, yaw: -2.36 },
      { x: 0, y: 1.75, z: 19.0, yaw: 0 },
      { x: 0, y: 1.75, z: -19.0, yaw: Math.PI },
    ],
    obstacles: [
      // Four iconic quadrant shipping container stacks
      { id: 'cont-nw-1', kind: 'container', x: -8.5, y: 1.45, z: -8.5, w: 6.2, h: 2.9, d: 2.6, colorHex: 0x991b1b, accentColor: 0xef4444 },
      { id: 'cont-nw-2', kind: 'container', x: -8.5, y: 4.35, z: -8.5, w: 6.2, h: 2.9, d: 2.6, colorHex: 0x1e3a5f },
      { id: 'cont-ne-1', kind: 'container', x: 8.5, y: 1.45, z: -8.5, w: 2.6, h: 2.9, d: 6.2, colorHex: 0x1e40af, accentColor: 0x38bdf8 },
      { id: 'cont-ne-2', kind: 'container', x: 8.5, y: 4.35, z: -8.5, w: 2.6, h: 2.9, d: 6.2, colorHex: 0xb45309 },
      { id: 'cont-sw-1', kind: 'container', x: -8.5, y: 1.45, z: 8.5, w: 2.6, h: 2.9, d: 6.2, colorHex: 0x365314, accentColor: 0x84cc16 },
      { id: 'cont-se-1', kind: 'container', x: 8.5, y: 1.45, z: 8.5, w: 6.2, h: 2.9, d: 2.6, colorHex: 0x9a3412, accentColor: 0xf59e0b },
      { id: 'cont-se-2', kind: 'container', x: 8.5, y: 4.35, z: 8.5, w: 6.2, h: 2.9, d: 2.6, colorHex: 0x334155 },

      // Center tactical crossroad low crates & barrels
      { id: 'mid-crate-c', kind: 'platform', x: 0, y: 0.45, z: 0, w: 3.4, h: 0.9, d: 3.4, colorHex: 0x475569, accentColor: 0xf59e0b },
      { id: 'mid-box-w', kind: 'crate', x: -1.1, y: 1.4, z: 0, w: 1.0, h: 1.0, d: 1.2, colorHex: 0x64748b },
      { id: 'mid-box-e', kind: 'crate', x: 1.1, y: 1.4, z: 0, w: 1.0, h: 1.0, d: 1.2, colorHex: 0x64748b },

      // Perimeter cargo containers & concrete headglitch barriers
      { id: 'edge-cont-w', kind: 'container', x: -18.0, y: 1.45, z: 0, w: 2.8, h: 2.9, d: 7.4, colorHex: 0x1e293b, accentColor: 0x38bdf8 },
      { id: 'edge-cont-e', kind: 'container', x: 18.0, y: 1.45, z: 0, w: 2.8, h: 2.9, d: 7.4, colorHex: 0x7c2d12, accentColor: 0xfbbf24 },
      { id: 'bar-n', kind: 'barrier', x: 0, y: 0.65, z: -13.5, w: 4.4, h: 1.3, d: 0.9, colorHex: 0x334155 },
      { id: 'bar-s', kind: 'barrier', x: 0, y: 0.65, z: 13.5, w: 4.4, h: 1.3, d: 0.9, colorHex: 0x334155 },
      { id: 'crate-sw', kind: 'crate', x: -14.0, y: 0.75, z: 12.5, w: 2.2, h: 1.5, d: 2.2, colorHex: 0x78350f },
      { id: 'crate-ne', kind: 'crate', x: 14.0, y: 0.75, z: -12.5, w: 2.2, h: 1.5, d: 2.2, colorHex: 0x78350f },
    ],
  },
  {
    id: 'killhouse',
    name: 'Armazém Tático',
    shortName: 'Armazém',
    subtitle: 'Simétrico · Estilo Killhouse',
    defaultRoomCode: 'ARENA-1',
    isOutdoor: false,
    skyHex: 0x161d29,
    fogHex: 0x161d29,
    fogDensity: 0.014,
    floorHex: 0x232b38,
    gridLineHex: 0x334155,
    hemiSkyHex: 0xdbeafe,
    hemiGroundHex: 0x1e293b,
    hemiIntensity: 0.85,
    keyLightHex: 0xfff5e8,
    keyLightIntensity: 1.85,
    keyLightPos: { x: 18, y: 32, z: 22 },
    accentLights: [
      { color: 0x00ff88, intensity: 16, distance: 26, pos: { x: -8, y: 5, z: -10 } },
      { color: 0xffaa00, intensity: 16, distance: 26, pos: { x: 8, y: 5, z: -10 } },
    ],
    wallHex: 0x1a2230,
    wallHeight: 10,
    hasRoofTrusses: true,
    bounds: { minX: -23.4, maxX: 23.4, minZ: -24.4, maxZ: 20.4, minY: 1.75, maxY: 9.5 },
    spawnPoints: [
      { x: 0, y: 1.75, z: 16.5, yaw: 0 },
      { x: 0, y: 1.75, z: -20.5, yaw: Math.PI },
      { x: -19.5, y: 1.75, z: 14.5, yaw: -0.55 },
      { x: 19.5, y: 1.75, z: -18.5, yaw: Math.PI - 0.55 },
      { x: 19.5, y: 1.75, z: 14.5, yaw: 0.55 },
      { x: -19.5, y: 1.75, z: -18.5, yaw: Math.PI + 0.55 },
    ],
    obstacles: [
      { id: 'center-plat', kind: 'platform', x: 0, y: 0.4, z: -2, w: 6.4, h: 0.8, d: 6.4, accentColor: 0x00ff88 },
      { id: 'center-block-n', kind: 'crate', x: 0, y: 1.45, z: -4.1, w: 2.2, h: 1.3, d: 0.9 },
      { id: 'center-block-s', kind: 'crate', x: 0, y: 1.45, z: 0.1, w: 2.2, h: 1.3, d: 0.9 },
      { id: 'pillar-nw', kind: 'pillar', x: -9.5, y: 2.2, z: -9.5, w: 2.2, h: 4.4, d: 2.2, accentColor: 0x38bdf8 },
      { id: 'pillar-ne', kind: 'pillar', x: 9.5, y: 2.2, z: -9.5, w: 2.2, h: 4.4, d: 2.2, accentColor: 0x38bdf8 },
      { id: 'pillar-sw', kind: 'pillar', x: -9.5, y: 2.2, z: 5.5, w: 2.2, h: 4.4, d: 2.2, accentColor: 0xffaa00 },
      { id: 'pillar-se', kind: 'pillar', x: 9.5, y: 2.2, z: 5.5, w: 2.2, h: 4.4, d: 2.2, accentColor: 0xffaa00 },
      { id: 'flank-w1', kind: 'crate', x: -16.5, y: 1.1, z: -2, w: 3.0, h: 2.2, d: 4.6 },
      { id: 'flank-e1', kind: 'crate', x: 16.5, y: 1.1, z: -2, w: 3.0, h: 2.2, d: 4.6 },
      { id: 'flank-w2', kind: 'crate', x: -14.5, y: 0.85, z: -16, w: 2.6, h: 1.7, d: 2.6 },
      { id: 'flank-e2', kind: 'crate', x: 14.5, y: 0.85, z: -16, w: 2.6, h: 1.7, d: 2.6 },
      { id: 'flank-w3', kind: 'crate', x: -14.5, y: 0.85, z: 12, w: 2.6, h: 1.7, d: 2.6 },
      { id: 'flank-e3', kind: 'crate', x: 14.5, y: 0.85, z: 12, w: 2.6, h: 1.7, d: 2.6 },
      { id: 'barrier-n1', kind: 'barrier', x: -4.2, y: 0.65, z: -15.5, w: 3.6, h: 1.3, d: 0.85 },
      { id: 'barrier-n2', kind: 'barrier', x: 4.2, y: 0.65, z: -15.5, w: 3.6, h: 1.3, d: 0.85 },
      { id: 'barrier-s1', kind: 'barrier', x: -4.2, y: 0.65, z: 11.5, w: 3.6, h: 1.3, d: 0.85 },
      { id: 'barrier-s2', kind: 'barrier', x: 4.2, y: 0.65, z: 11.5, w: 3.6, h: 1.3, d: 0.85 },
    ],
  },
  {
    id: 'rust_outpost',
    name: 'Posto do Deserto',
    shortName: 'Deserto',
    subtitle: 'Torre Central · Estilo Rust',
    defaultRoomCode: 'DESERTO-1',
    isOutdoor: true,
    skyHex: 0x7c5e42,
    fogHex: 0x7c5e42,
    fogDensity: 0.0115,
    floorHex: 0x9c7b56,
    gridLineHex: 0x856645,
    hemiSkyHex: 0xfde68a,
    hemiGroundHex: 0x452d1a,
    hemiIntensity: 1.05,
    keyLightHex: 0xfff0d4,
    keyLightIntensity: 2.25,
    keyLightPos: { x: 26, y: 38, z: 16 },
    accentLights: [
      { color: 0xff8c2b, intensity: 14, distance: 28, pos: { x: 0, y: 7.5, z: 0 } },
    ],
    wallHex: 0x6b4f35,
    wallHeight: 3.2,
    hasRoofTrusses: false,
    bounds: { minX: -24.5, maxX: 24.5, minZ: -24.5, maxZ: 24.5, minY: 1.75, maxY: 11.5 },
    spawnPoints: [
      { x: -19.5, y: 1.75, z: 19.5, yaw: -0.78 },
      { x: 19.5, y: 1.75, z: -19.5, yaw: 2.36 },
      { x: 19.5, y: 1.75, z: 19.5, yaw: 0.78 },
      { x: -19.5, y: 1.75, z: -19.5, yaw: -2.36 },
      { x: -20.5, y: 1.75, z: 0, yaw: -Math.PI / 2 },
      { x: 20.5, y: 1.75, z: 0, yaw: Math.PI / 2 },
    ],
    obstacles: [
      // Stepped tactical climb to the central Rust oil tower
      { id: 'tower-base', kind: 'platform', x: 0, y: 0.45, z: 0, w: 8.6, h: 0.9, d: 8.6, colorHex: 0x57483b },
      { id: 'tower-step-1', kind: 'platform', x: -3.2, y: 1.25, z: 1.8, w: 2.4, h: 0.7, d: 2.8, colorHex: 0x78563c },
      { id: 'tower-step-2', kind: 'platform', x: -3.2, y: 1.95, z: -1.4, w: 2.4, h: 0.7, d: 2.8, colorHex: 0x855e40 },
      { id: 'tower-deck', kind: 'platform', x: 0, y: 2.65, z: 0, w: 4.8, h: 0.7, d: 4.8, colorHex: 0x4b3f35, accentColor: 0xf59e0b },
      { id: 'tower-mast', kind: 'pillar', x: 0, y: 5.5, z: 0, w: 1.2, h: 5.0, d: 1.2, colorHex: 0x7c2d12, accentColor: 0xf59e0b },
      { id: 'tower-parapet-n', kind: 'barrier', x: 0, y: 3.45, z: -2.1, w: 2.8, h: 0.9, d: 0.4, colorHex: 0x3f3730 },
      { id: 'tower-parapet-s', kind: 'barrier', x: 0, y: 3.45, z: 2.1, w: 2.8, h: 0.9, d: 0.4, colorHex: 0x3f3730 },

      // Industrial oil silos & fuel tanks
      { id: 'silo-nw', kind: 'tank', x: -13.5, y: 2.1, z: -12.5, w: 3.4, h: 4.2, d: 3.4, colorHex: 0x9a3412, accentColor: 0xfbbf24 },
      { id: 'silo-se', kind: 'tank', x: 13.5, y: 2.1, z: 12.5, w: 3.4, h: 4.2, d: 3.4, colorHex: 0x475569, accentColor: 0xf59e0b },

      // Corrugated outpost containers & concrete blast walls
      { id: 'shed-ne', kind: 'container', x: 13.5, y: 1.4, z: -12.5, w: 5.4, h: 2.8, d: 3.0, colorHex: 0x5c4028 },
      { id: 'shed-sw', kind: 'container', x: -13.5, y: 1.4, z: 12.5, w: 5.4, h: 2.8, d: 3.0, colorHex: 0x44403c },
      { id: 'pipe-rack-w', kind: 'barrier', x: -12.5, y: 0.75, z: 0, w: 1.4, h: 1.5, d: 5.6, colorHex: 0x713f12 },
      { id: 'pipe-rack-e', kind: 'barrier', x: 12.5, y: 0.75, z: 0, w: 1.4, h: 1.5, d: 5.6, colorHex: 0x713f12 },
      { id: 'sandbag-n', kind: 'barrier', x: 0, y: 0.65, z: -14.5, w: 5.0, h: 1.3, d: 1.0, colorHex: 0xa1825a },
      { id: 'sandbag-s', kind: 'barrier', x: 0, y: 0.65, z: 14.5, w: 5.0, h: 1.3, d: 1.0, colorHex: 0xa1825a },
    ],
  },
] as const;

export function isValidArenaMapId(id: string): id is ArenaMapId {
  return ARENA_MAPS.some((m) => m.id === id);
}

export function sanitizeArenaMapId(raw?: string | null): ArenaMapId {
  if (raw && isValidArenaMapId(raw)) return raw;
  return DEFAULT_ARENA_ID;
}

export function getArenaMapById(id?: string | null): ArenaMapSpec {
  return ARENA_MAPS.find((m) => m.id === id) ?? ARENA_MAPS[0];
}
