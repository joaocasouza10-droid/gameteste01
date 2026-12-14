export type AvatarBaseId = 'rafael_m' | 'marcus_m' | 'elena_f' | 'nadia_f';
export type AvatarGender = 'male' | 'female';

export type HeadwearType = 'none' | 'helmet_tactical' | 'helmet_riot' | 'bandana' | 'unisex_cap';
export type MaskType = 'none' | 'balaclava' | 'half_skull' | 'respirator';
export type EyewearType = 'none' | 'tactical_goggles' | 'aviator_shades' | 'nvg_visor';
export type VestType = 'light_rig' | 'plate_carrier' | 'juggernaut';
export type GlovesType = 'tactical_black' | 'fingerless_tan' | 'armored_olive';
export type FootwearType = 'combat_boots' | 'desert_boots' | 'sneaker_tac';

export interface AvatarBaseSpec {
  id: AvatarBaseId;
  name: string;
  codename: string;
  gender: AvatarGender;
  genderLabel: string;
  skinHex: number;
  skinSwatch: string;
  hairHex: number;
  hairStyle: 'crew' | 'fade' | 'ponytail' | 'bob';
  eyeHex: number;
  uniformHex: number;
  pantsHex: number;
  shoulderScale: number;
  waistScale: number;
  hipScale: number;
  heightScale: number;
}

export interface AvatarCustomization {
  avatarId: AvatarBaseId;
  headwear: HeadwearType;
  mask: MaskType;
  eyewear: EyewearType;
  vest: VestType;
  gloves: GlovesType;
  footwear: FootwearType;
}

export interface AvatarGearOption<T extends string> {
  id: T;
  label: string;
  shortLabel: string;
}

// Maximum of 4 diverse base avatars: 2 men and 2 women
export const AVATAR_CATALOG: readonly AvatarBaseSpec[] = [
  {
    id: 'rafael_m',
    name: 'Rafael',
    codename: 'Vanguard',
    gender: 'male',
    genderLabel: 'Masculino',
    skinHex: 0xc99672,
    skinSwatch: '#c99672',
    hairHex: 0x261c16,
    hairStyle: 'crew',
    eyeHex: 0x3b281c,
    uniformHex: 0x2e3b4e,
    pantsHex: 0x1e2636,
    shoulderScale: 1.05,
    waistScale: 1.0,
    hipScale: 0.98,
    heightScale: 1.01,
  },
  {
    id: 'marcus_m',
    name: 'Marcus',
    codename: 'Titan',
    gender: 'male',
    genderLabel: 'Masculino',
    skinHex: 0x6e4730,
    skinSwatch: '#6e4730',
    hairHex: 0x141214,
    hairStyle: 'fade',
    eyeHex: 0x1e1410,
    uniformHex: 0x374133,
    pantsHex: 0x242b22,
    shoulderScale: 1.12,
    waistScale: 1.05,
    hipScale: 1.02,
    heightScale: 1.03,
  },
  {
    id: 'elena_f',
    name: 'Elena',
    codename: 'Valkyrie',
    gender: 'female',
    genderLabel: 'Feminino',
    skinHex: 0xe6baa0,
    skinSwatch: '#e6baa0',
    hairHex: 0x5c2c1d,
    hairStyle: 'ponytail',
    eyeHex: 0x2f5f6e,
    uniformHex: 0x343f52,
    pantsHex: 0x1d2432,
    shoulderScale: 0.9,
    waistScale: 0.84,
    hipScale: 0.96,
    heightScale: 0.97,
  },
  {
    id: 'nadia_f',
    name: 'Nadia',
    codename: 'Sombra',
    gender: 'female',
    genderLabel: 'Feminino',
    skinHex: 0xa36e4b,
    skinSwatch: '#a36e4b',
    hairHex: 0x171419,
    hairStyle: 'bob',
    eyeHex: 0x291a12,
    uniformHex: 0x3f3632,
    pantsHex: 0x222024,
    shoulderScale: 0.92,
    waistScale: 0.86,
    hipScale: 0.98,
    heightScale: 0.98,
  },
] as const;

export const HEADWEAR_OPTIONS: readonly AvatarGearOption<HeadwearType>[] = [
  { id: 'none', label: 'Sem Chapéu (Cabelo)', shortLabel: 'Natural' },
  { id: 'helmet_tactical', label: 'Capacete Tático', shortLabel: 'Capacete' },
  { id: 'helmet_riot', label: 'Capacete Pesado', shortLabel: 'Blindado' },
  { id: 'bandana', label: 'Bandana Tática', shortLabel: 'Bandana' },
  { id: 'unisex_cap', label: 'Boné Unissex', shortLabel: 'Boné Unissex' },
] as const;

export const MASK_OPTIONS: readonly AvatarGearOption<MaskType>[] = [
  { id: 'none', label: 'Sem Máscara', shortLabel: 'Nenhuma' },
  { id: 'balaclava', label: 'Balaclava Tática', shortLabel: 'Balaclava' },
  { id: 'half_skull', label: 'Máscara Caveira', shortLabel: 'Caveira' },
  { id: 'respirator', label: 'Respirador Tático', shortLabel: 'Respirador' },
] as const;

export const EYEWEAR_OPTIONS: readonly AvatarGearOption<EyewearType>[] = [
  { id: 'none', label: 'Sem Óculos', shortLabel: 'Nenhum' },
  { id: 'tactical_goggles', label: 'Óculos Táticos', shortLabel: 'Táticos' },
  { id: 'aviator_shades', label: 'Óculos Escuros', shortLabel: 'Escuros' },
  { id: 'nvg_visor', label: 'Visor Noturno', shortLabel: 'Visor NVG' },
] as const;

export const VEST_OPTIONS: readonly AvatarGearOption<VestType>[] = [
  { id: 'light_rig', label: 'Colete Leve', shortLabel: 'Colete Leve' },
  { id: 'plate_carrier', label: 'Plate Carrier', shortLabel: 'Plate Carrier' },
  { id: 'juggernaut', label: 'Colete Blindado', shortLabel: 'Blindado' },
] as const;

export const GLOVES_OPTIONS: readonly AvatarGearOption<GlovesType>[] = [
  { id: 'tactical_black', label: 'Luvas Táticas Pretas', shortLabel: 'Táticas' },
  { id: 'fingerless_tan', label: 'Luvas Meio-Dedo', shortLabel: 'Meio-Dedo' },
  { id: 'armored_olive', label: 'Luvas Blindadas Oliva', shortLabel: 'Oliva' },
] as const;

export const FOOTWEAR_OPTIONS: readonly AvatarGearOption<FootwearType>[] = [
  { id: 'combat_boots', label: 'Coturno Tático', shortLabel: 'Coturno' },
  { id: 'desert_boots', label: 'Bota do Deserto', shortLabel: 'Bota Deserto' },
  { id: 'sneaker_tac', label: 'Tênis Tático', shortLabel: 'Tênis Tac.' },
] as const;

export const DEFAULT_AVATAR_CUSTOMIZATION: AvatarCustomization = {
  avatarId: 'rafael_m',
  headwear: 'helmet_tactical',
  mask: 'none',
  eyewear: 'tactical_goggles',
  vest: 'plate_carrier',
  gloves: 'tactical_black',
  footwear: 'combat_boots',
};

export function getAvatarBaseSpecById(id: string): AvatarBaseSpec {
  return AVATAR_CATALOG.find((a) => a.id === id) ?? AVATAR_CATALOG[0];
}

export function sanitizeAvatarCustomization(
  raw?: Partial<AvatarCustomization> | null,
): AvatarCustomization {
  const def = DEFAULT_AVATAR_CUSTOMIZATION;
  if (!raw || typeof raw !== 'object') return { ...def };

  const avatarId: AvatarBaseId = AVATAR_CATALOG.some((a) => a.id === raw.avatarId)
    ? (raw.avatarId as AvatarBaseId)
    : def.avatarId;

  const headwear: HeadwearType = HEADWEAR_OPTIONS.some((o) => o.id === raw.headwear)
    ? (raw.headwear as HeadwearType)
    : def.headwear;

  const mask: MaskType = MASK_OPTIONS.some((o) => o.id === raw.mask)
    ? (raw.mask as MaskType)
    : def.mask;

  const eyewear: EyewearType = EYEWEAR_OPTIONS.some((o) => o.id === raw.eyewear)
    ? (raw.eyewear as EyewearType)
    : def.eyewear;

  const vest: VestType = VEST_OPTIONS.some((o) => o.id === raw.vest)
    ? (raw.vest as VestType)
    : def.vest;

  const gloves: GlovesType = GLOVES_OPTIONS.some((o) => o.id === raw.gloves)
    ? (raw.gloves as GlovesType)
    : def.gloves;

  const footwear: FootwearType = FOOTWEAR_OPTIONS.some((o) => o.id === raw.footwear)
    ? (raw.footwear as FootwearType)
    : def.footwear;

  return { avatarId, headwear, mask, eyewear, vest, gloves, footwear };
}
