export type GamePhase = 'title' | 'playing' | 'paused' | 'customizing';

export type WeaponCategory = 'rifle' | 'shotgun' | 'mg' | 'sniper' | 'pistol';
export type OpticType = 'iron' | 'red_dot' | 'holo' | 'acog' | 'sniper_scope';
export type BarrelType = 'standard' | 'short' | 'long';
export type MuzzleType = 'none' | 'suppressor' | 'compensator' | 'flash_hider';
export type UnderbarrelType = 'none' | 'vertical_grip' | 'angled_grip' | 'bipod';
export type MagazineType = 'standard' | 'extended' | 'drum' | 'fast_mag';
export type LaserType = 'none' | 'tac_green' | 'ir_red';
export type StockType = 'standard' | 'no_stock' | 'heavy_stock';
export type PaintId =
  | 'obsidian'
  | 'desert'
  | 'olive'
  | 'arctic'
  | 'crimson'
  | 'gold'
  | 'urban_tiger'
  | 'cobalt';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface WeaponSpec {
  id: string;
  category: WeaponCategory;
  categoryLabel: string;
  shortName: string;
  name: string;
  roleClue: string;
  damage: number;
  pellets: number;
  spreadRad: number;
  headshotMultiplier: number;
  fireRateMs: number;
  maxAmmo: number;
  reloadTimeMs: number;
  automatic: boolean;
  recoil: number;
  cameraRecoil: number;
  hipPos: Vec3Tuple;
  ironAdsPos: Vec3Tuple;
  opticMount: Vec3Tuple;
  muzzleMount: Vec3Tuple;
  underbarrelMount?: Vec3Tuple;
  laserMount?: Vec3Tuple;
  magMount?: Vec3Tuple;
  stockMount?: Vec3Tuple;
}

export interface WeaponCustomization {
  optic: OpticType;
  muzzle: MuzzleType;
  paint: PaintId;
  barrel?: BarrelType;
  underbarrel?: UnderbarrelType;
  magazine?: MagazineType;
  laser?: LaserType;
  stock?: StockType;
}

export interface NormalizedWeaponCustomization {
  optic: OpticType;
  muzzle: MuzzleType;
  paint: PaintId;
  barrel: BarrelType;
  underbarrel: UnderbarrelType;
  magazine: MagazineType;
  laser: LaserType;
  stock: StockType;
}

export interface PaintFinish {
  id: PaintId;
  label: string;
  primaryHex: number;
  secondaryHex: number;
  swatchHex: string;
  roughness: number;
  metalness: number;
  hasCamoPattern: boolean;
}

export interface OpticSpec {
  id: OpticType;
  label: string;
  shortLabel: string;
  adsFov: number;
  adsSpeedMultiplier: number;
  spreadMultiplier: number;
  eyeHeightOffset: number;
}

export interface BarrelSpec {
  id: BarrelType;
  label: string;
  shortLabel: string;
  spreadMultiplier: number;
  recoilMultiplier: number;
  adsSpeedMultiplier: number;
  lengthOffset: number;
}

export interface MuzzleSpec {
  id: MuzzleType;
  label: string;
  shortLabel: string;
  recoilMultiplier: number;
  cameraRecoilMultiplier: number;
  spreadMultiplier: number;
  muzzleFlashScale: number;
  isSuppressed: boolean;
  lengthOffset: number;
}

export interface UnderbarrelSpec {
  id: UnderbarrelType;
  label: string;
  shortLabel: string;
  recoilMultiplier: number;
  cameraRecoilMultiplier: number;
  spreadMultiplier: number;
  adsSpeedMultiplier: number;
}

export interface MagazineSpec {
  id: MagazineType;
  label: string;
  shortLabel: string;
  ammoMultiplier: number;
  reloadMultiplier: number;
  adsSpeedMultiplier: number;
}

export interface LaserSpec {
  id: LaserType;
  label: string;
  shortLabel: string;
  spreadMultiplier: number;
  adsSpeedMultiplier: number;
  beamHex: number | null;
}

export interface StockSpec {
  id: StockType;
  label: string;
  shortLabel: string;
  recoilMultiplier: number;
  cameraRecoilMultiplier: number;
  adsSpeedMultiplier: number;
}

export const PAINT_FINISHES: readonly PaintFinish[] = [
  {
    id: 'obsidian',
    label: 'Grafite Tático',
    primaryHex: 0x262b34,
    secondaryHex: 0x15181e,
    swatchHex: '#2f3642',
    roughness: 0.45,
    metalness: 0.65,
    hasCamoPattern: false,
  },
  {
    id: 'desert',
    label: 'Areia Deserto',
    primaryHex: 0xb89b72,
    secondaryHex: 0x5c4c38,
    swatchHex: '#b89b72',
    roughness: 0.58,
    metalness: 0.25,
    hasCamoPattern: true,
  },
  {
    id: 'olive',
    label: 'Verde Oliva',
    primaryHex: 0x4d5d44,
    secondaryHex: 0x242b20,
    swatchHex: '#4d5d44',
    roughness: 0.6,
    metalness: 0.28,
    hasCamoPattern: true,
  },
  {
    id: 'arctic',
    label: 'Camo Ártica',
    primaryHex: 0xcbd5e1,
    secondaryHex: 0x475569,
    swatchHex: '#cbd5e1',
    roughness: 0.55,
    metalness: 0.22,
    hasCamoPattern: true,
  },
  {
    id: 'urban_tiger',
    label: 'Tigre Urbano',
    primaryHex: 0x475569,
    secondaryHex: 0x0f172a,
    swatchHex: '#64748b',
    roughness: 0.5,
    metalness: 0.35,
    hasCamoPattern: true,
  },
  {
    id: 'crimson',
    label: 'Carmesim Urbano',
    primaryHex: 0x991b22,
    secondaryHex: 0x1a1c22,
    swatchHex: '#b91c1c',
    roughness: 0.36,
    metalness: 0.68,
    hasCamoPattern: false,
  },
  {
    id: 'cobalt',
    label: 'Cobalto Tático',
    primaryHex: 0x1d4ed8,
    secondaryHex: 0x0f172a,
    swatchHex: '#2563eb',
    roughness: 0.28,
    metalness: 0.78,
    hasCamoPattern: false,
  },
  {
    id: 'gold',
    label: 'Titânio Dourado',
    primaryHex: 0xd4a338,
    secondaryHex: 0x1e222b,
    swatchHex: '#eab308',
    roughness: 0.22,
    metalness: 0.9,
    hasCamoPattern: false,
  },
] as const;

export const OPTIC_SPECS: Record<OpticType, OpticSpec> = {
  iron: {
    id: 'iron',
    label: 'Mira Padrão',
    shortLabel: 'Padrão',
    adsFov: 60,
    adsSpeedMultiplier: 1.0,
    spreadMultiplier: 1.0,
    eyeHeightOffset: 0,
  },
  red_dot: {
    id: 'red_dot',
    label: 'Ponto Vermelho',
    shortLabel: 'Red Dot',
    adsFov: 56,
    adsSpeedMultiplier: 1.2,
    spreadMultiplier: 0.9,
    eyeHeightOffset: 0.022,
  },
  holo: {
    id: 'holo',
    label: 'Mira Holográfica',
    shortLabel: 'Holográfica',
    adsFov: 52,
    adsSpeedMultiplier: 1.08,
    spreadMultiplier: 0.85,
    eyeHeightOffset: 0.024,
  },
  acog: {
    id: 'acog',
    label: 'Luneta ACOG 2.5x',
    shortLabel: 'ACOG 2.5x',
    adsFov: 38,
    adsSpeedMultiplier: 0.92,
    spreadMultiplier: 0.72,
    eyeHeightOffset: 0.026,
  },
  sniper_scope: {
    id: 'sniper_scope',
    label: 'Luneta Sniper 6x',
    shortLabel: 'Sniper 6x',
    adsFov: 24,
    adsSpeedMultiplier: 0.82,
    spreadMultiplier: 0.58,
    eyeHeightOffset: 0.03,
  },
};

export const BARREL_SPECS: Record<BarrelType, BarrelSpec> = {
  standard: {
    id: 'standard',
    label: 'Cano Padrão',
    shortLabel: 'Padrão',
    spreadMultiplier: 1.0,
    recoilMultiplier: 1.0,
    adsSpeedMultiplier: 1.0,
    lengthOffset: 0,
  },
  short: {
    id: 'short',
    label: 'Cano Curto CQB',
    shortLabel: 'Cano Curto',
    spreadMultiplier: 1.15,
    recoilMultiplier: 1.08,
    adsSpeedMultiplier: 1.18,
    lengthOffset: -0.08,
  },
  long: {
    id: 'long',
    label: 'Cano Pesado Longo',
    shortLabel: 'Cano Longo',
    spreadMultiplier: 0.75,
    recoilMultiplier: 0.88,
    adsSpeedMultiplier: 0.9,
    lengthOffset: 0.14,
  },
};

export const MUZZLE_SPECS: Record<MuzzleType, MuzzleSpec> = {
  none: {
    id: 'none',
    label: 'Boca Padrão',
    shortLabel: 'Padrão',
    recoilMultiplier: 1.0,
    cameraRecoilMultiplier: 1.0,
    spreadMultiplier: 1.0,
    muzzleFlashScale: 1.0,
    isSuppressed: false,
    lengthOffset: 0,
  },
  suppressor: {
    id: 'suppressor',
    label: 'Silenciador Tático',
    shortLabel: 'Silenciador',
    recoilMultiplier: 0.82,
    cameraRecoilMultiplier: 0.8,
    spreadMultiplier: 0.92,
    muzzleFlashScale: 0.25,
    isSuppressed: true,
    lengthOffset: 0.16,
  },
  compensator: {
    id: 'compensator',
    label: 'Compensador',
    shortLabel: 'Compensador',
    recoilMultiplier: 0.75,
    cameraRecoilMultiplier: 0.72,
    spreadMultiplier: 0.88,
    muzzleFlashScale: 1.25,
    isSuppressed: false,
    lengthOffset: 0.055,
  },
  flash_hider: {
    id: 'flash_hider',
    label: 'Quebra-Chamas',
    shortLabel: 'Quebra-Chama',
    recoilMultiplier: 0.88,
    cameraRecoilMultiplier: 0.86,
    spreadMultiplier: 0.85,
    muzzleFlashScale: 0.45,
    isSuppressed: false,
    lengthOffset: 0.065,
  },
};

export const UNDERBARREL_SPECS: Record<UnderbarrelType, UnderbarrelSpec> = {
  none: {
    id: 'none',
    label: 'Sem Acoplamento',
    shortLabel: 'Nenhum',
    recoilMultiplier: 1.0,
    cameraRecoilMultiplier: 1.0,
    spreadMultiplier: 1.0,
    adsSpeedMultiplier: 1.0,
  },
  vertical_grip: {
    id: 'vertical_grip',
    label: 'Empunhadura Vertical',
    shortLabel: 'Cabo Vertical',
    recoilMultiplier: 0.84,
    cameraRecoilMultiplier: 0.76,
    spreadMultiplier: 0.94,
    adsSpeedMultiplier: 0.96,
  },
  angled_grip: {
    id: 'angled_grip',
    label: 'Empunhadura Angular',
    shortLabel: 'Cabo Angular',
    recoilMultiplier: 0.92,
    cameraRecoilMultiplier: 0.9,
    spreadMultiplier: 0.9,
    adsSpeedMultiplier: 1.16,
  },
  bipod: {
    id: 'bipod',
    label: 'Bipé Tático',
    shortLabel: 'Bipé Tático',
    recoilMultiplier: 0.7,
    cameraRecoilMultiplier: 0.68,
    spreadMultiplier: 0.78,
    adsSpeedMultiplier: 0.88,
  },
};

export const MAGAZINE_SPECS: Record<MagazineType, MagazineSpec> = {
  standard: {
    id: 'standard',
    label: 'Carregador Padrão',
    shortLabel: 'Padrão',
    ammoMultiplier: 1.0,
    reloadMultiplier: 1.0,
    adsSpeedMultiplier: 1.0,
  },
  extended: {
    id: 'extended',
    label: 'Carregador Estendido',
    shortLabel: 'Estendido',
    ammoMultiplier: 1.4,
    reloadMultiplier: 1.12,
    adsSpeedMultiplier: 0.95,
  },
  drum: {
    id: 'drum',
    label: 'Tambor de Alta Cap.',
    shortLabel: 'Tambor Drum',
    ammoMultiplier: 1.85,
    reloadMultiplier: 1.28,
    adsSpeedMultiplier: 0.86,
  },
  fast_mag: {
    id: 'fast_mag',
    label: 'Recarga Rápida',
    shortLabel: 'Saque Rápido',
    ammoMultiplier: 1.0,
    reloadMultiplier: 0.7,
    adsSpeedMultiplier: 1.05,
  },
};

export const LASER_SPECS: Record<LaserType, LaserSpec> = {
  none: {
    id: 'none',
    label: 'Sem Laser',
    shortLabel: 'Nenhum',
    spreadMultiplier: 1.0,
    adsSpeedMultiplier: 1.0,
    beamHex: null,
  },
  tac_green: {
    id: 'tac_green',
    label: 'Laser Tático Verde',
    shortLabel: 'Laser Verde',
    spreadMultiplier: 0.82,
    adsSpeedMultiplier: 1.1,
    beamHex: 0x00ff88,
  },
  ir_red: {
    id: 'ir_red',
    label: 'Laser Precisão Vermelho',
    shortLabel: 'Laser Verm.',
    spreadMultiplier: 0.74,
    adsSpeedMultiplier: 1.04,
    beamHex: 0xff2e4c,
  },
};

export const STOCK_SPECS: Record<StockType, StockSpec> = {
  standard: {
    id: 'standard',
    label: 'Coronha Padrão',
    shortLabel: 'Padrão',
    recoilMultiplier: 1.0,
    cameraRecoilMultiplier: 1.0,
    adsSpeedMultiplier: 1.0,
  },
  no_stock: {
    id: 'no_stock',
    label: 'Sem Coronha (CQB)',
    shortLabel: 'Sem Coronha',
    recoilMultiplier: 1.22,
    cameraRecoilMultiplier: 1.18,
    adsSpeedMultiplier: 1.25,
  },
  heavy_stock: {
    id: 'heavy_stock',
    label: 'Coronha Tática Pesada',
    shortLabel: 'Pesada',
    recoilMultiplier: 0.78,
    cameraRecoilMultiplier: 0.82,
    adsSpeedMultiplier: 0.9,
  },
};

export const WEAPON_CATALOG: readonly WeaponSpec[] = [
  // RIFLES
  {
    id: 'mk18',
    category: 'rifle',
    categoryLabel: 'Rifles',
    shortName: 'M4A1 MK18',
    name: 'RIFLE TÁTICO M4A1 MK-18',
    roleClue: 'Automático · Versátil',
    damage: 28,
    pellets: 1,
    spreadRad: 0.004,
    headshotMultiplier: 2.0,
    fireRateMs: 110,
    maxAmmo: 30,
    reloadTimeMs: 1400,
    automatic: true,
    recoil: 0.035,
    cameraRecoil: 0.014,
    hipPos: { x: 0.23, y: -0.21, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.055, z: -0.34 },
    opticMount: { x: 0, y: 0.052, z: -0.02 },
    muzzleMount: { x: 0, y: 0.008, z: -0.58 },
    underbarrelMount: { x: 0, y: -0.03, z: -0.27 },
    laserMount: { x: 0.034, y: 0.014, z: -0.32 },
    magMount: { x: 0, y: -0.11, z: -0.06 },
    stockMount: { x: 0, y: -0.015, z: 0.24 },
  },
  {
    id: 'ak74m',
    category: 'rifle',
    categoryLabel: 'Rifles',
    shortName: 'AK-74M',
    name: 'RIFLE PESADO AK-74M',
    roleClue: 'Automático · Alto Impacto',
    damage: 36,
    pellets: 1,
    spreadRad: 0.006,
    headshotMultiplier: 2.0,
    fireRateMs: 145,
    maxAmmo: 30,
    reloadTimeMs: 1650,
    automatic: true,
    recoil: 0.048,
    cameraRecoil: 0.021,
    hipPos: { x: 0.23, y: -0.22, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.054, z: -0.34 },
    opticMount: { x: 0, y: 0.052, z: -0.01 },
    muzzleMount: { x: 0, y: 0.008, z: -0.60 },
    underbarrelMount: { x: 0, y: -0.032, z: -0.27 },
    laserMount: { x: 0.032, y: 0.012, z: -0.31 },
    magMount: { x: 0, y: -0.11, z: -0.06 },
    stockMount: { x: 0, y: -0.022, z: 0.26 },
  },
  {
    id: 'scarh',
    category: 'rifle',
    categoryLabel: 'Rifles',
    shortName: 'SCAR-H',
    name: 'RIFLE DMR SCAR-H',
    roleClue: 'Semiauto · Precisão',
    damage: 56,
    pellets: 1,
    spreadRad: 0.0015,
    headshotMultiplier: 2.3,
    fireRateMs: 220,
    maxAmmo: 20,
    reloadTimeMs: 1550,
    automatic: false,
    recoil: 0.058,
    cameraRecoil: 0.025,
    hipPos: { x: 0.23, y: -0.22, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.058, z: -0.34 },
    opticMount: { x: 0, y: 0.055, z: -0.03 },
    muzzleMount: { x: 0, y: 0.01, z: -0.64 },
    underbarrelMount: { x: 0, y: -0.032, z: -0.28 },
    laserMount: { x: 0.036, y: 0.016, z: -0.32 },
    magMount: { x: 0, y: -0.12, z: -0.05 },
    stockMount: { x: 0, y: -0.018, z: 0.26 },
  },

  // SHOTGUNS
  {
    id: 'm870',
    category: 'shotgun',
    categoryLabel: 'Shotguns',
    shortName: 'M870',
    name: 'ESPINGARDA M870 COMBAT',
    roleClue: 'Pump · 8 Projéteis',
    damage: 16,
    pellets: 8,
    spreadRad: 0.048,
    headshotMultiplier: 1.6,
    fireRateMs: 680,
    maxAmmo: 8,
    reloadTimeMs: 1850,
    automatic: false,
    recoil: 0.095,
    cameraRecoil: 0.042,
    hipPos: { x: 0.23, y: -0.23, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.048, z: -0.34 },
    opticMount: { x: 0, y: 0.044, z: -0.02 },
    muzzleMount: { x: 0, y: 0.012, z: -0.62 },
    underbarrelMount: { x: 0, y: -0.042, z: -0.28 },
    laserMount: { x: 0.032, y: 0.01, z: -0.3 },
    stockMount: { x: 0, y: -0.025, z: 0.24 },
  },
  {
    id: 'spas12',
    category: 'shotgun',
    categoryLabel: 'Shotguns',
    shortName: 'SPAS-12',
    name: 'ESPINGARDA SPAS-12 TÁTICA',
    roleClue: 'Semiauto · 6 Projéteis',
    damage: 14,
    pellets: 6,
    spreadRad: 0.042,
    headshotMultiplier: 1.6,
    fireRateMs: 320,
    maxAmmo: 10,
    reloadTimeMs: 1950,
    automatic: false,
    recoil: 0.075,
    cameraRecoil: 0.032,
    hipPos: { x: 0.23, y: -0.22, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.052, z: -0.34 },
    opticMount: { x: 0, y: 0.048, z: -0.02 },
    muzzleMount: { x: 0, y: 0.012, z: -0.60 },
    underbarrelMount: { x: 0, y: -0.042, z: -0.28 },
    laserMount: { x: 0.032, y: 0.01, z: -0.3 },
    stockMount: { x: 0, y: 0.02, z: 0.22 },
  },

  // METRALHADORAS / SMGs
  {
    id: 'mp5',
    category: 'mg',
    categoryLabel: 'Metralhadoras',
    shortName: 'MP5-K',
    name: 'SUBMETRALHADORA MP5-K',
    roleClue: 'Automática · Mobilidade CQB',
    damage: 25,
    pellets: 1,
    spreadRad: 0.0085,
    headshotMultiplier: 1.9,
    fireRateMs: 85,
    maxAmmo: 30,
    reloadTimeMs: 1200,
    automatic: true,
    recoil: 0.028,
    cameraRecoil: 0.011,
    hipPos: { x: 0.22, y: -0.21, z: -0.44 },
    ironAdsPos: { x: 0.0, y: -0.054, z: -0.33 },
    opticMount: { x: 0, y: 0.05, z: -0.01 },
    muzzleMount: { x: 0, y: 0.008, z: -0.42 },
    underbarrelMount: { x: 0, y: -0.032, z: -0.23 },
    laserMount: { x: 0.03, y: 0.01, z: -0.24 },
    magMount: { x: 0, y: -0.11, z: -0.09 },
    stockMount: { x: 0, y: -0.01, z: 0.22 },
  },
  {
    id: 'vector45',
    category: 'mg',
    categoryLabel: 'Metralhadoras',
    shortName: 'VECTOR .45',
    name: 'SUBMETRALHADORA VECTOR .45',
    roleClue: 'Automática · Ultra Cadência',
    damage: 21,
    pellets: 1,
    spreadRad: 0.011,
    headshotMultiplier: 1.8,
    fireRateMs: 75,
    maxAmmo: 32,
    reloadTimeMs: 1250,
    automatic: true,
    recoil: 0.026,
    cameraRecoil: 0.01,
    hipPos: { x: 0.22, y: -0.21, z: -0.44 },
    ironAdsPos: { x: 0.0, y: -0.055, z: -0.33 },
    opticMount: { x: 0, y: 0.052, z: -0.02 },
    muzzleMount: { x: 0, y: 0.01, z: -0.34 },
    underbarrelMount: { x: 0, y: -0.045, z: -0.2 },
    laserMount: { x: 0.032, y: 0.014, z: -0.2 },
    magMount: { x: 0, y: -0.14, z: -0.11 },
    stockMount: { x: 0, y: -0.01, z: 0.24 },
  },
  {
    id: 'm249',
    category: 'mg',
    categoryLabel: 'Metralhadoras',
    shortName: 'M249 SAW',
    name: 'METRALHADORA LEVE M249',
    roleClue: 'Automática · 100 Projéteis',
    damage: 26,
    pellets: 1,
    spreadRad: 0.012,
    headshotMultiplier: 1.9,
    fireRateMs: 95,
    maxAmmo: 100,
    reloadTimeMs: 2400,
    automatic: true,
    recoil: 0.042,
    cameraRecoil: 0.016,
    hipPos: { x: 0.24, y: -0.23, z: -0.48 },
    ironAdsPos: { x: 0.0, y: -0.068, z: -0.36 },
    opticMount: { x: 0, y: 0.062, z: 0.0 },
    muzzleMount: { x: 0, y: 0.008, z: -0.66 },
    underbarrelMount: { x: 0, y: -0.038, z: -0.32 },
    laserMount: { x: 0.04, y: 0.014, z: -0.35 },
    magMount: { x: -0.02, y: -0.11, z: -0.08 },
    stockMount: { x: 0, y: -0.015, z: 0.28 },
  },

  // SNIPERS
  {
    id: 'intervention',
    category: 'sniper',
    categoryLabel: 'Snipers',
    shortName: 'MSR .338',
    name: 'SNIPER TÁTICA MSR .338',
    roleClue: 'Ferrolho · Letal à Distância',
    damage: 98,
    pellets: 1,
    spreadRad: 0.0006,
    headshotMultiplier: 2.5,
    fireRateMs: 900,
    maxAmmo: 5,
    reloadTimeMs: 2100,
    automatic: false,
    recoil: 0.11,
    cameraRecoil: 0.048,
    hipPos: { x: 0.24, y: -0.22, z: -0.47 },
    ironAdsPos: { x: 0.0, y: -0.056, z: -0.34 },
    opticMount: { x: 0, y: 0.056, z: -0.02 },
    muzzleMount: { x: 0, y: 0.012, z: -0.78 },
    underbarrelMount: { x: 0, y: -0.035, z: -0.34 },
    laserMount: { x: 0.035, y: 0.016, z: -0.36 },
    magMount: { x: 0, y: -0.095, z: -0.05 },
    stockMount: { x: 0, y: -0.018, z: 0.28 },
  },
  {
    id: 'kar98k',
    category: 'sniper',
    categoryLabel: 'Snipers',
    shortName: 'KAR98K',
    name: 'CARABINA TÁTICA KAR98K',
    roleClue: 'Ferrolho · Mira Rápida',
    damage: 86,
    pellets: 1,
    spreadRad: 0.0009,
    headshotMultiplier: 2.4,
    fireRateMs: 740,
    maxAmmo: 5,
    reloadTimeMs: 1850,
    automatic: false,
    recoil: 0.09,
    cameraRecoil: 0.038,
    hipPos: { x: 0.23, y: -0.22, z: -0.46 },
    ironAdsPos: { x: 0.0, y: -0.052, z: -0.34 },
    opticMount: { x: 0, y: 0.05, z: -0.02 },
    muzzleMount: { x: 0, y: 0.01, z: -0.70 },
    underbarrelMount: { x: 0, y: -0.032, z: -0.3 },
    laserMount: { x: 0.032, y: 0.012, z: -0.32 },
    magMount: { x: 0, y: -0.08, z: -0.04 },
    stockMount: { x: 0, y: -0.022, z: 0.26 },
  },

  // PISTOLAS
  {
    id: 'g17',
    category: 'pistol',
    categoryLabel: 'Pistolas',
    shortName: 'G-17',
    name: 'PISTOLA TÁTICA G-17',
    roleClue: 'Semiauto · Ágil',
    damage: 38,
    pellets: 1,
    spreadRad: 0.005,
    headshotMultiplier: 2.5,
    fireRateMs: 180,
    maxAmmo: 15,
    reloadTimeMs: 1000,
    automatic: false,
    recoil: 0.055,
    cameraRecoil: 0.022,
    hipPos: { x: 0.22, y: -0.22, z: -0.44 },
    ironAdsPos: { x: 0.0, y: -0.058, z: -0.34 },
    opticMount: { x: 0, y: 0.046, z: -0.02 },
    muzzleMount: { x: 0, y: 0.02, z: -0.175 },
    laserMount: { x: 0.024, y: -0.01, z: -0.11 },
    magMount: { x: 0, y: -0.11, z: 0.04 },
  },
  {
    id: 'deagle',
    category: 'pistol',
    categoryLabel: 'Pistolas',
    shortName: 'DEAGLE .50',
    name: 'PISTOLA MAGNUM .50',
    roleClue: 'Semiauto · Calibre Pesado',
    damage: 68,
    pellets: 1,
    spreadRad: 0.004,
    headshotMultiplier: 2.6,
    fireRateMs: 340,
    maxAmmo: 7,
    reloadTimeMs: 1300,
    automatic: false,
    recoil: 0.09,
    cameraRecoil: 0.042,
    hipPos: { x: 0.22, y: -0.22, z: -0.44 },
    ironAdsPos: { x: 0.0, y: -0.064, z: -0.34 },
    opticMount: { x: 0, y: 0.052, z: -0.04 },
    muzzleMount: { x: 0, y: 0.022, z: -0.23 },
    laserMount: { x: 0.026, y: -0.01, z: -0.13 },
    magMount: { x: 0, y: -0.115, z: 0.045 },
  },
] as const;

export const WEAPON_CATEGORIES: readonly { id: WeaponCategory; label: string }[] = [
  { id: 'rifle', label: 'Rifles' },
  { id: 'shotgun', label: 'Shotguns' },
  { id: 'mg', label: 'Metralhadoras' },
  { id: 'sniper', label: 'Snipers' },
  { id: 'pistol', label: 'Pistolas' },
] as const;

export function getWeaponSpecById(id: string): WeaponSpec {
  return WEAPON_CATALOG.find((w) => w.id === id) ?? WEAPON_CATALOG[0];
}

export function normalizeWeaponCustomization(
  custom?: Partial<WeaponCustomization> | null,
): NormalizedWeaponCustomization {
  return {
    optic: custom?.optic ?? 'iron',
    muzzle: custom?.muzzle ?? 'none',
    paint: custom?.paint ?? 'obsidian',
    barrel: custom?.barrel ?? 'standard',
    underbarrel: custom?.underbarrel ?? 'none',
    magazine: custom?.magazine ?? 'standard',
    laser: custom?.laser ?? 'none',
    stock: custom?.stock ?? 'standard',
  };
}

export function getDefaultCustomizationForWeapon(weaponId: string): NormalizedWeaponCustomization {
  if (weaponId === 'mk18') {
    return normalizeWeaponCustomization({
      optic: 'holo',
      muzzle: 'none',
      paint: 'obsidian',
      underbarrel: 'angled_grip',
      laser: 'tac_green',
    });
  }
  if (weaponId === 'scarh') {
    return normalizeWeaponCustomization({
      optic: 'acog',
      muzzle: 'compensator',
      paint: 'desert',
      barrel: 'long',
      underbarrel: 'bipod',
      stock: 'heavy_stock',
    });
  }
  if (weaponId === 'mp5') {
    return normalizeWeaponCustomization({
      optic: 'red_dot',
      muzzle: 'suppressor',
      paint: 'urban_tiger',
      underbarrel: 'vertical_grip',
      stock: 'no_stock',
    });
  }
  if (weaponId === 'vector45') {
    return normalizeWeaponCustomization({
      optic: 'red_dot',
      muzzle: 'suppressor',
      paint: 'obsidian',
      magazine: 'extended',
      laser: 'tac_green',
    });
  }
  if (weaponId === 'intervention') {
    return normalizeWeaponCustomization({
      optic: 'sniper_scope',
      muzzle: 'suppressor',
      paint: 'arctic',
      barrel: 'long',
      underbarrel: 'bipod',
      stock: 'heavy_stock',
    });
  }
  if (weaponId === 'kar98k') {
    return normalizeWeaponCustomization({
      optic: 'sniper_scope',
      muzzle: 'flash_hider',
      paint: 'olive',
      laser: 'tac_green',
    });
  }
  return normalizeWeaponCustomization({ optic: 'iron', muzzle: 'none', paint: 'obsidian' });
}

export interface LoadoutConfig {
  slots: [string, string];
  customizations: Record<string, WeaponCustomization>;
}

export function createDefaultLoadout(): LoadoutConfig {
  const customizations: Record<string, WeaponCustomization> = {};
  for (const spec of WEAPON_CATALOG) {
    customizations[spec.id] = getDefaultCustomizationForWeapon(spec.id);
  }
  return {
    slots: ['mk18', 'g17'],
    customizations,
  };
}

export function getWeaponCustomization(
  loadout: LoadoutConfig,
  weaponId: string,
): NormalizedWeaponCustomization {
  return normalizeWeaponCustomization(
    loadout.customizations[weaponId] ?? getDefaultCustomizationForWeapon(weaponId),
  );
}

export interface EffectiveWeaponStats {
  damagePerPellet: number;
  maxShotDamage: number;
  pellets: number;
  spreadRad: number;
  recoil: number;
  cameraRecoil: number;
  adsFov: number;
  adsSpeed: number;
  adsPos: Vec3Tuple;
  isSuppressed: boolean;
  muzzleFlashScale: number;
  fireRateMs: number;
  maxAmmo: number;
  reloadTimeMs: number;
  muzzleLengthTotal: number;
}

export function getEffectiveWeaponStats(
  spec: WeaponSpec,
  custom: WeaponCustomization,
): EffectiveWeaponStats {
  const norm = normalizeWeaponCustomization(custom);
  const optic = OPTIC_SPECS[norm.optic] ?? OPTIC_SPECS.iron;
  const barrel = BARREL_SPECS[norm.barrel] ?? BARREL_SPECS.standard;
  const muzzle = MUZZLE_SPECS[norm.muzzle] ?? MUZZLE_SPECS.none;
  const underbarrel = UNDERBARREL_SPECS[norm.underbarrel] ?? UNDERBARREL_SPECS.none;
  const magazine = MAGAZINE_SPECS[norm.magazine] ?? MAGAZINE_SPECS.standard;
  const laser = LASER_SPECS[norm.laser] ?? LASER_SPECS.none;
  const stock = STOCK_SPECS[norm.stock] ?? STOCK_SPECS.standard;

  const adsPos: Vec3Tuple =
    norm.optic === 'iron'
      ? { ...spec.ironAdsPos }
      : {
          x: -spec.opticMount.x,
          y: -(spec.opticMount.y + optic.eyeHeightOffset),
          z: spec.ironAdsPos.z,
        };

  const maxAmmo = Math.max(1, Math.round(spec.maxAmmo * magazine.ammoMultiplier));
  const reloadTimeMs = Math.max(550, Math.round(spec.reloadTimeMs * magazine.reloadMultiplier));
  const adsSpeed =
    12 *
    optic.adsSpeedMultiplier *
    barrel.adsSpeedMultiplier *
    underbarrel.adsSpeedMultiplier *
    magazine.adsSpeedMultiplier *
    laser.adsSpeedMultiplier *
    stock.adsSpeedMultiplier;

  return {
    damagePerPellet: spec.damage,
    maxShotDamage: spec.damage * spec.pellets,
    pellets: spec.pellets,
    spreadRad:
      spec.spreadRad *
      optic.spreadMultiplier *
      barrel.spreadMultiplier *
      muzzle.spreadMultiplier *
      underbarrel.spreadMultiplier *
      laser.spreadMultiplier,
    recoil:
      spec.recoil *
      barrel.recoilMultiplier *
      muzzle.recoilMultiplier *
      underbarrel.recoilMultiplier *
      stock.recoilMultiplier,
    cameraRecoil:
      spec.cameraRecoil *
      muzzle.cameraRecoilMultiplier *
      underbarrel.cameraRecoilMultiplier *
      stock.cameraRecoilMultiplier,
    adsFov: optic.adsFov,
    adsSpeed,
    adsPos,
    isSuppressed: muzzle.isSuppressed,
    muzzleFlashScale: muzzle.muzzleFlashScale,
    fireRateMs: spec.fireRateMs,
    maxAmmo,
    reloadTimeMs,
    muzzleLengthTotal: barrel.lengthOffset + muzzle.lengthOffset,
  };
}

export interface PelletOffset {
  yaw: number;
  pitch: number;
}

export function generatePelletOffsets(
  pellets: number,
  spreadRad: number,
  isAiming: boolean,
  rng: () => number = Math.random,
): PelletOffset[] {
  const effectiveSpread = isAiming ? spreadRad * 0.65 : spreadRad;
  const offsets: PelletOffset[] = [];
  for (let i = 0; i < pellets; i++) {
    if (i === 0 && pellets === 1 && effectiveSpread <= 0.005) {
      offsets.push({
        yaw: isAiming ? 0 : (rng() - 0.5) * effectiveSpread * 0.4,
        pitch: isAiming ? 0 : (rng() - 0.5) * effectiveSpread * 0.4,
      });
    } else {
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * effectiveSpread;
      offsets.push({
        yaw: Math.cos(angle) * radius,
        pitch: Math.sin(angle) * radius,
      });
    }
  }
  return offsets;
}

export interface WeaponRuntimeState {
  ammoBySlot: [number, number];
  currentSlotIndex: 0 | 1;
  isReloading: boolean;
  reloadEndsAtMs: number;
  lastShotTimeMs: number;
  kills: number;
  headshots: number;
  totalDamage: number;
  shotsFired: number;
  shotsHit: number;
}

export function createInitialWeaponState(loadout: LoadoutConfig = createDefaultLoadout()): WeaponRuntimeState {
  const slot0Spec = getWeaponSpecById(loadout.slots[0]);
  const slot1Spec = getWeaponSpecById(loadout.slots[1]);
  const slot0Stats = getEffectiveWeaponStats(slot0Spec, getWeaponCustomization(loadout, slot0Spec.id));
  const slot1Stats = getEffectiveWeaponStats(slot1Spec, getWeaponCustomization(loadout, slot1Spec.id));
  return {
    ammoBySlot: [slot0Stats.maxAmmo, slot1Stats.maxAmmo],
    currentSlotIndex: 0,
    isReloading: false,
    reloadEndsAtMs: 0,
    lastShotTimeMs: -1000,
    kills: 0,
    headshots: 0,
    totalDamage: 0,
    shotsFired: 0,
    shotsHit: 0,
  };
}

export function calculateShotDamage(spec: WeaponSpec, isHeadshot: boolean): number {
  return Math.round(spec.damage * (isHeadshot ? spec.headshotMultiplier : 1));
}

export function calculateAccuracyPercent(shotsFired: number, shotsHit: number): number {
  if (shotsFired <= 0) return 0;
  return Math.min(100, Math.round((shotsHit / shotsFired) * 100));
}

export function canSwitchSlot(state: WeaponRuntimeState, nextSlot: 0 | 1): boolean {
  return nextSlot !== state.currentSlotIndex && !state.isReloading;
}

export function switchSlotState(state: WeaponRuntimeState, nextSlot: 0 | 1): boolean {
  if (!canSwitchSlot(state, nextSlot)) return false;
  state.currentSlotIndex = nextSlot;
  return true;
}

export function equipWeaponInSlot(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  slotIndex: 0 | 1,
  weaponId: string,
): void {
  const spec = getWeaponSpecById(weaponId);
  const stats = getEffectiveWeaponStats(spec, getWeaponCustomization(loadout, spec.id));
  loadout.slots[slotIndex] = spec.id;
  state.ammoBySlot[slotIndex] = stats.maxAmmo;
  state.currentSlotIndex = slotIndex;
  state.isReloading = false;
  state.reloadEndsAtMs = 0;
}

export type FireCheckResult =
  | { allowed: true; weapon: WeaponSpec }
  | { allowed: false; reason: 'reloading' | 'cooldown' | 'empty' };

export function checkCanFire(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  nowMs: number,
): FireCheckResult {
  const weapon = getWeaponSpecById(loadout.slots[state.currentSlotIndex]);
  if (state.isReloading) {
    return { allowed: false, reason: 'reloading' };
  }
  if (nowMs - state.lastShotTimeMs < weapon.fireRateMs) {
    return { allowed: false, reason: 'cooldown' };
  }
  if (state.ammoBySlot[state.currentSlotIndex] <= 0) {
    return { allowed: false, reason: 'empty' };
  }
  return { allowed: true, weapon };
}

export function commitShot(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  nowMs: number,
): WeaponSpec | null {
  const check = checkCanFire(state, loadout, nowMs);
  if (!check.allowed) return null;
  state.lastShotTimeMs = nowMs;
  state.ammoBySlot[state.currentSlotIndex] -= 1;
  state.shotsFired += 1;
  return check.weapon;
}

export function beginReload(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  nowMs: number,
): boolean {
  const weapon = getWeaponSpecById(loadout.slots[state.currentSlotIndex]);
  const stats = getEffectiveWeaponStats(weapon, getWeaponCustomization(loadout, weapon.id));
  const currentAmmo = state.ammoBySlot[state.currentSlotIndex];
  if (state.isReloading || currentAmmo >= stats.maxAmmo) {
    return false;
  }
  state.isReloading = true;
  state.reloadEndsAtMs = nowMs + stats.reloadTimeMs;
  return true;
}

export function updateReloadProgress(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  nowMs: number,
): boolean {
  if (!state.isReloading) return false;
  if (nowMs >= state.reloadEndsAtMs) {
    const weapon = getWeaponSpecById(loadout.slots[state.currentSlotIndex]);
    const stats = getEffectiveWeaponStats(weapon, getWeaponCustomization(loadout, weapon.id));
    state.ammoBySlot[state.currentSlotIndex] = stats.maxAmmo;
    state.isReloading = false;
    state.reloadEndsAtMs = 0;
    return true;
  }
  return false;
}

export interface HudSnapshot {
  kills: number;
  headshots: number;
  totalDamage: number;
  accuracyPercent: number;
  shotsFired: number;
  currentSlotIndex: 0 | 1;
  slots: [string, string];
  activeWeaponId: string;
  activeOptic: OpticType;
  activeMuzzle: MuzzleType;
  activeBarrel: BarrelType;
  activeUnderbarrel: UnderbarrelType;
  activeMagazine: MagazineType;
  activeLaser: LaserType;
  activeStock: StockType;
  activePaint: PaintId;
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  isAiming: boolean;
  isPointerLocked: boolean;
}

export function createHudSnapshot(
  state: WeaponRuntimeState,
  loadout: LoadoutConfig,
  isAiming: boolean,
  isPointerLocked: boolean,
): HudSnapshot {
  const activeId = loadout.slots[state.currentSlotIndex];
  const spec = getWeaponSpecById(activeId);
  const custom = getWeaponCustomization(loadout, activeId);
  const stats = getEffectiveWeaponStats(spec, custom);
  return {
    kills: state.kills,
    headshots: state.headshots,
    totalDamage: state.totalDamage,
    accuracyPercent: calculateAccuracyPercent(state.shotsFired, state.shotsHit),
    shotsFired: state.shotsFired,
    currentSlotIndex: state.currentSlotIndex,
    slots: [loadout.slots[0], loadout.slots[1]],
    activeWeaponId: spec.id,
    activeOptic: custom.optic,
    activeMuzzle: custom.muzzle,
    activeBarrel: custom.barrel,
    activeUnderbarrel: custom.underbarrel,
    activeMagazine: custom.magazine,
    activeLaser: custom.laser,
    activeStock: custom.stock,
    activePaint: custom.paint,
    ammo: Math.min(state.ammoBySlot[state.currentSlotIndex], stats.maxAmmo),
    maxAmmo: stats.maxAmmo,
    isReloading: state.isReloading,
    isAiming,
    isPointerLocked,
  };
}
