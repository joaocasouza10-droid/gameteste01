import { useState } from 'react';
import {
  AVATAR_CATALOG,
  DEFAULT_AVATAR_CUSTOMIZATION,
  EYEWEAR_OPTIONS,
  FOOTWEAR_OPTIONS,
  getAvatarBaseSpecById,
  GLOVES_OPTIONS,
  HEADWEAR_OPTIONS,
  MASK_OPTIONS,
  VEST_OPTIONS,
  type AvatarCustomization,
} from '../shared/avatars';
import {
  BARREL_SPECS,
  getDefaultCustomizationForWeapon,
  getEffectiveWeaponStats,
  getWeaponCustomization,
  getWeaponSpecById,
  LASER_SPECS,
  MAGAZINE_SPECS,
  MUZZLE_SPECS,
  OPTIC_SPECS,
  PAINT_FINISHES,
  STOCK_SPECS,
  UNDERBARREL_SPECS,
  WEAPON_CATALOG,
  WEAPON_CATEGORIES,
  type BarrelType,
  type LaserType,
  type LoadoutConfig,
  type MagazineType,
  type MuzzleType,
  type OpticType,
  type PaintId,
  type StockType,
  type UnderbarrelType,
  type WeaponCategory,
  type WeaponCustomization,
} from '../game/weapons';

interface ArsenalModalProps {
  mode: 'weapon' | 'avatar';
  onModeChange: (mode: 'weapon' | 'avatar') => void;
  loadout: LoadoutConfig;
  avatar: AvatarCustomization;
  initialWeaponId: string;
  onSelectInspectWeapon: (weaponId: string) => void;
  onUpdateCustomization: (weaponId: string, custom: WeaponCustomization) => void;
  onUpdateAvatar: (avatar: AvatarCustomization) => void;
  onEquipSlot: (slotIndex: 0 | 1, weaponId: string) => void;
  onClose: () => void;
}

export function ArsenalModal({
  mode,
  onModeChange,
  loadout,
  avatar,
  initialWeaponId,
  onSelectInspectWeapon,
  onUpdateCustomization,
  onUpdateAvatar,
  onEquipSlot,
  onClose,
}: ArsenalModalProps) {
  const initialSpec = getWeaponSpecById(initialWeaponId);
  const [activeCategory, setActiveCategory] = useState<WeaponCategory>(initialSpec.category);
  const [inspectedId, setInspectedId] = useState<string>(initialSpec.id);

  const inspectedSpec = getWeaponSpecById(inspectedId);
  const custom = getWeaponCustomization(loadout, inspectedSpec.id);
  const stats = getEffectiveWeaponStats(inspectedSpec, custom);
  const avatarSpec = getAvatarBaseSpecById(avatar.avatarId);

  const weaponsInCategory = WEAPON_CATALOG.filter((w) => w.category === activeCategory);

  const handlePickWeapon = (weaponId: string) => {
    setInspectedId(weaponId);
    onSelectInspectWeapon(weaponId);
  };

  const handleCategoryChange = (cat: WeaponCategory) => {
    setActiveCategory(cat);
    const firstInCat = WEAPON_CATALOG.find((w) => w.category === cat);
    if (firstInCat) {
      handlePickWeapon(firstInCat.id);
    }
  };

  const setField = <K extends keyof WeaponCustomization>(
    key: K,
    value: WeaponCustomization[K],
  ) => {
    onUpdateCustomization(inspectedSpec.id, { ...custom, [key]: value });
  };

  const setAvatarField = <K extends keyof AvatarCustomization>(
    key: K,
    value: AvatarCustomization[K],
  ) => {
    onUpdateAvatar({ ...avatar, [key]: value });
  };

  const handleResetDefaults = () => {
    if (mode === 'avatar') {
      onUpdateAvatar({ ...DEFAULT_AVATAR_CUSTOMIZATION });
    } else {
      onUpdateCustomization(inspectedSpec.id, getDefaultCustomizationForWeapon(inspectedSpec.id));
    }
  };

  const opticOptions: readonly OpticType[] =
    inspectedSpec.category === 'pistol' || inspectedSpec.category === 'shotgun'
      ? ['iron', 'red_dot', 'holo', 'acog']
      : ['iron', 'red_dot', 'holo', 'acog', 'sniper_scope'];

  const barrelOptions: readonly BarrelType[] = ['standard', 'short', 'long'];
  const muzzleOptions: readonly MuzzleType[] = ['none', 'suppressor', 'compensator', 'flash_hider'];
  const underbarrelOptions: readonly UnderbarrelType[] = [
    'none',
    'vertical_grip',
    'angled_grip',
    'bipod',
  ];
  const magazineOptions: readonly MagazineType[] = ['standard', 'extended', 'drum', 'fast_mag'];
  const laserOptions: readonly LaserType[] = ['none', 'tac_green', 'ir_red'];
  const stockOptions: readonly StockType[] = ['standard', 'no_stock', 'heavy_stock'];

  const activeAttachmentsCount = [
    custom.optic !== 'iron',
    custom.barrel !== 'standard',
    custom.muzzle !== 'none',
    custom.underbarrel !== 'none',
    custom.magazine !== 'standard',
    custom.laser !== 'none',
    custom.stock !== 'standard',
  ].filter(Boolean).length;

  // Normalized 0..100 stat indicators
  const damageScore = Math.min(100, Math.round((stats.maxShotDamage / 128) * 100));
  const rpm = Math.round(60000 / stats.fireRateMs);
  const rpmScore = Math.min(100, Math.round((rpm / 800) * 100));
  const stabilityScore = Math.max(
    12,
    Math.min(100, Math.round((1 - Math.min(0.11, stats.recoil) / 0.11) * 100)),
  );
  const accuracyScore = Math.max(
    18,
    Math.min(100, Math.round((1 - Math.min(0.055, stats.spreadRad) / 0.055) * 100)),
  );
  const mobilityScore = Math.max(
    25,
    Math.min(100, Math.round(((stats.adsSpeed - 6) / 14) * 100)),
  );

  const isEquippedSlot0 = loadout.slots[0] === inspectedSpec.id;
  const isEquippedSlot1 = loadout.slots[1] === inspectedSpec.id;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col md:flex-row pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label="Armeiro e Personalização de Armas"
      data-testid="arsenal-modal"
    >
      {/* Left 3D Preview Viewport Info (Unobstructed 3D turntable behind) */}
      <div className="flex-1 flex flex-col justify-between p-5 sm:p-8 pointer-events-none bg-gradient-to-r from-[#0b0e14]/72 via-transparent to-transparent">
        {mode === 'avatar' ? (
          <div>
            <div className="text-[11px] sm:text-xs font-semibold tracking-widest text-[#00ff88] uppercase">
              Operador 3D · {avatarSpec.genderLabel}
            </div>
            <h2 className="font-display text-lg sm:text-4xl font-bold text-white tracking-wide mt-0.5 sm:mt-1 leading-tight">
              {avatarSpec.name} &ldquo;{avatarSpec.codename}&rdquo;
            </h2>
            <div className="text-xs sm:text-sm text-slate-300 mt-0.5 sm:mt-1">
              {HEADWEAR_OPTIONS.find((o) => o.id === avatar.headwear)?.shortLabel} ·{' '}
              {VEST_OPTIONS.find((o) => o.id === avatar.vest)?.shortLabel} ·{' '}
              {FOOTWEAR_OPTIONS.find((o) => o.id === avatar.footwear)?.shortLabel}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-[11px] sm:text-xs font-semibold tracking-widest text-[#00ff88] uppercase">
              Armeiro Tático 3D · {activeAttachmentsCount} Acessórios Ativos
            </div>
            <h2 className="font-display text-lg sm:text-4xl font-bold text-white tracking-wide mt-0.5 sm:mt-1 leading-tight">
              {inspectedSpec.name}
            </h2>
            <div className="text-xs sm:text-sm text-slate-300 mt-0.5 sm:mt-1">
              {inspectedSpec.categoryLabel} · {inspectedSpec.roleClue}
            </div>
          </div>
        )}

        <div className="hidden md:flex items-center gap-5 text-xs text-slate-300">
          <span>Arraste no modelo para girar 360°</span>
          <span>·</span>
          <span>
            Slot [1]:{' '}
            <strong className="text-white">{getWeaponSpecById(loadout.slots[0]).shortName}</strong>
          </span>
          <span>·</span>
          <span>
            Slot [2]:{' '}
            <strong className="text-white">{getWeaponSpecById(loadout.slots[1]).shortName}</strong>
          </span>
        </div>
      </div>

      {/* Right Gunsmith & Operator Workbench Drawer */}
      <aside className="w-full md:w-[490px] h-[60vh] md:h-full bg-[#0d131f]/96 border-t md:border-t-0 md:border-l border-white/12 flex flex-col pointer-events-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-white tracking-wide uppercase whitespace-nowrap">
              {mode === 'avatar' ? 'Operador' : 'Armeiro'}
            </h3>
            <p className="text-xs text-slate-400 truncate">
              {mode === 'avatar'
                ? 'Escolha avatar, equipamentos e vestuário'
                : 'Personalize classe, acessórios e pintura'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-2.5 py-1.5 rounded-lg border border-white/12 bg-[#121b2b] text-[11px] font-semibold text-slate-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
              title="Restaurar configuração padrão"
            >
              Padrão
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#162032] text-xs font-semibold text-slate-200 hover:text-white hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
            >
              Fechar [B]
            </button>
          </div>
        </div>

        {/* Mode Switch Tabs: Armas | Operador */}
        <div className="px-5 pt-3 pb-1 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#080c14] border border-white/10">
            <button
              type="button"
              data-testid="mode-tab-weapon"
              onClick={() => onModeChange('weapon')}
              className={`py-2 px-3 rounded-md text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap truncate ${
                mode === 'weapon'
                  ? 'bg-[#00ff88] text-[#081018]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Armas
            </button>
            <button
              type="button"
              data-testid="mode-tab-avatar"
              onClick={() => onModeChange('avatar')}
              className={`py-2 px-3 rounded-md text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap truncate ${
                mode === 'avatar'
                  ? 'bg-[#00ff88] text-[#081018]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Operador
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        {mode === 'avatar' ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5" data-testid="avatar-customizer-panel">
            {/* 4 Diverse Base Avatars (2 Men + 2 Women) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Operadores (2 Homens · 2 Mulheres)
                </span>
                <span className="text-xs text-slate-300">4 / 4</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {AVATAR_CATALOG.map((av) => {
                  const active = avatar.avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      data-testid={`avatar-pick-${av.id}`}
                      onClick={() => setAvatarField('avatarId', av.id)}
                      className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#142034] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-md border border-white/20 shrink-0"
                        style={{ backgroundColor: av.skinSwatch }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-xs text-white truncate">
                          {av.name} · {av.codename}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {av.genderLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1. Headwear (Capacetes, Bandana, Boné Unissex) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Cabeça (Capacete · Bandana · Boné)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HEADWEAR_OPTIONS.map((opt) => {
                  const active = avatar.headwear === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`headwear-${opt.id}`}
                      onClick={() => setAvatarField('headwear', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Eyewear (Óculos) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Óculos e Visor
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EYEWEAR_OPTIONS.map((opt) => {
                  const active = avatar.eyewear === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`eyewear-${opt.id}`}
                      onClick={() => setAvatarField('eyewear', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Mask (Máscaras) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Máscara
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MASK_OPTIONS.map((opt) => {
                  const active = avatar.mask === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`mask-${opt.id}`}
                      onClick={() => setAvatarField('mask', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Vest (Coletes) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Colete Tático
              </div>
              <div className="grid grid-cols-3 gap-2">
                {VEST_OPTIONS.map((opt) => {
                  const active = avatar.vest === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`vest-${opt.id}`}
                      onClick={() => setAvatarField('vest', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Gloves (Luvas) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Luvas
              </div>
              <div className="grid grid-cols-3 gap-2">
                {GLOVES_OPTIONS.map((opt) => {
                  const active = avatar.gloves === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`gloves-${opt.id}`}
                      onClick={() => setAvatarField('gloves', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Footwear (Calçados) */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Calçados
              </div>
              <div className="grid grid-cols-3 gap-2">
                {FOOTWEAR_OPTIONS.map((opt) => {
                  const active = avatar.footwear === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`footwear-${opt.id}`}
                      onClick={() => setAvatarField('footwear', opt.id)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* 5 Category Tabs */}
          <div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 p-1 rounded-lg bg-[#080c14] border border-white/10">
              {WEAPON_CATEGORIES.map((cat) => {
                const active = cat.id === activeCategory;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`cat-tab-${cat.id}`}
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`py-2 px-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#1a273d] text-[#00ff88] border border-[#00ff88]/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weapons in Selected Category */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Armas da Classe
            </div>
            <div className="space-y-2">
              {weaponsInCategory.map((w) => {
                const selected = w.id === inspectedSpec.id;
                const slot0 = loadout.slots[0] === w.id;
                const slot1 = loadout.slots[1] === w.id;
                return (
                  <div
                    key={w.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border p-2.5 transition-colors ${
                      selected
                        ? 'bg-[#142034] border-[#00ff88]/60'
                        : 'bg-[#101726] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`weapon-pick-${w.id}`}
                      onClick={() => handlePickWeapon(w.id)}
                      className="flex-1 text-left cursor-pointer min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {w.shortName}
                        </span>
                        {(slot0 || slot1) && (
                          <span className="font-mono-hud text-[11px] text-[#00ff88]">
                            {slot0 ? 'Slot 1' : 'Slot 2'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{w.roleClue}</div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEquipSlot(0, w.id)}
                        className={`px-2.5 py-1.5 rounded text-xs font-mono-hud font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          slot0
                            ? 'bg-[#00ff88] text-[#081018] border-[#00ff88]'
                            : 'bg-[#162032] text-slate-300 border-white/12 hover:border-white/30'
                        }`}
                        title="Equipar no Slot 1"
                      >
                        [1]
                      </button>
                      <button
                        type="button"
                        onClick={() => onEquipSlot(1, w.id)}
                        className={`px-2.5 py-1.5 rounded text-xs font-mono-hud font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          slot1
                            ? 'bg-[#ffaa00] text-[#081018] border-[#ffaa00]'
                            : 'bg-[#162032] text-slate-300 border-white/12 hover:border-white/30'
                        }`}
                        title="Equipar no Slot 2"
                      >
                        [2]
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1. Optic Selector */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Mira / Óptica
            </div>
            <div className="grid grid-cols-3 gap-2">
              {opticOptions.map((opticKey) => {
                const spec = OPTIC_SPECS[opticKey];
                const active = custom.optic === opticKey;
                return (
                  <button
                    key={opticKey}
                    type="button"
                    data-testid={`optic-${opticKey}`}
                    onClick={() => setField('optic', opticKey)}
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#16263d] border-[#00ff88] text-white'
                        : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {spec.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Barrel Selector (Long guns) */}
          {inspectedSpec.category !== 'pistol' && (
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Cano
              </div>
              <div className="grid grid-cols-3 gap-2">
                {barrelOptions.map((barrelKey) => {
                  const spec = BARREL_SPECS[barrelKey];
                  const active = custom.barrel === barrelKey;
                  return (
                    <button
                      key={barrelKey}
                      type="button"
                      data-testid={`barrel-${barrelKey}`}
                      onClick={() => setField('barrel', barrelKey)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {spec.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Muzzle Selector */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Boca do Cano
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {muzzleOptions.map((muzzleKey) => {
                const spec = MUZZLE_SPECS[muzzleKey];
                const active = custom.muzzle === muzzleKey;
                return (
                  <button
                    key={muzzleKey}
                    type="button"
                    data-testid={`muzzle-${muzzleKey}`}
                    onClick={() => setField('muzzle', muzzleKey)}
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#16263d] border-[#00ff88] text-white'
                        : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {spec.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Underbarrel Selector */}
          {inspectedSpec.underbarrelMount && (
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Acoplamento (Trilho Inferior)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {underbarrelOptions.map((ubKey) => {
                  const spec = UNDERBARREL_SPECS[ubKey];
                  const active = custom.underbarrel === ubKey;
                  return (
                    <button
                      key={ubKey}
                      type="button"
                      data-testid={`underbarrel-${ubKey}`}
                      onClick={() => setField('underbarrel', ubKey)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {spec.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Magazine Selector */}
          {inspectedSpec.magMount && (
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Munição / Carregador
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {magazineOptions.map((magKey) => {
                  const spec = MAGAZINE_SPECS[magKey];
                  const active = custom.magazine === magKey;
                  return (
                    <button
                      key={magKey}
                      type="button"
                      data-testid={`magazine-${magKey}`}
                      onClick={() => setField('magazine', magKey)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#16263d] border-[#00ff88] text-white'
                          : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {spec.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Laser & 7. Stock Row */}
          <div className="grid grid-cols-1 gap-4">
            {inspectedSpec.laserMount && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Laser Tático
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {laserOptions.map((laserKey) => {
                    const spec = LASER_SPECS[laserKey];
                    const active = custom.laser === laserKey;
                    return (
                      <button
                        key={laserKey}
                        type="button"
                        data-testid={`laser-${laserKey}`}
                        onClick={() => setField('laser', laserKey)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                          active
                            ? 'bg-[#16263d] border-[#00ff88] text-white'
                            : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {inspectedSpec.stockMount && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Coronha
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {stockOptions.map((stockKey) => {
                    const spec = STOCK_SPECS[stockKey];
                    const active = custom.stock === stockKey;
                    return (
                      <button
                        key={stockKey}
                        type="button"
                        data-testid={`stock-${stockKey}`}
                        onClick={() => setField('stock', stockKey)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                          active
                            ? 'bg-[#16263d] border-[#00ff88] text-white'
                            : 'bg-[#101726] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 8. Weapon Paint / Camo Swatches */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Pintura e Camuflagem
              </span>
              <span className="text-xs text-slate-300">
                {PAINT_FINISHES.find((p) => p.id === custom.paint)?.label}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {PAINT_FINISHES.map((paint) => {
                const active = custom.paint === paint.id;
                return (
                  <button
                    key={paint.id}
                    type="button"
                    data-testid={`paint-${paint.id}`}
                    aria-label={`Pintura ${paint.label}`}
                    title={paint.label}
                    onClick={() => setField('paint', paint.id as PaintId)}
                    className={`h-9 rounded-lg border-2 transition-transform cursor-pointer flex items-center justify-center ${
                      active
                        ? 'border-[#00ff88] scale-[1.03]'
                        : 'border-white/15 hover:border-white/40'
                    }`}
                    style={{ backgroundColor: paint.swatchHex }}
                  >
                    {paint.hasCamoPattern && (
                      <span className="text-[10px] font-bold text-[#0b0e14]/80">CAMO</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Performance Metrics */}
          <div className="rounded-lg border border-white/10 bg-[#0a0f18] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs pb-1 border-b border-white/8">
              <span className="text-slate-400">Capacidade · Recarga</span>
              <span className="font-mono-hud text-[#00ff88]">
                {stats.maxAmmo} mun. · {(stats.reloadTimeMs / 1000).toFixed(1)}s
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Dano</span>
              <span className="font-mono-hud text-white">
                {inspectedSpec.pellets > 1
                  ? `${inspectedSpec.damage} × ${inspectedSpec.pellets} (${stats.maxShotDamage})`
                  : inspectedSpec.damage}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#ffaa00] transition-all duration-150"
                style={{ width: `${damageScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Cadência</span>
              <span className="font-mono-hud text-white">{rpm} RPM</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#00ff88] transition-all duration-150"
                style={{ width: `${rpmScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Precisão</span>
              <span className="font-mono-hud text-white">{accuracyScore}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-150"
                style={{ width: `${accuracyScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Controle de Recuo</span>
              <span className="font-mono-hud text-white">{stabilityScore}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-150"
                style={{ width: `${stabilityScore}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Mobilidade ADS</span>
              <span className="font-mono-hud text-white">{mobilityScore}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-violet-400 transition-all duration-150"
                style={{ width: `${mobilityScore}%` }}
              />
            </div>
          </div>
        </div>
        )}

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/10 bg-[#0b101b] flex items-center gap-2.5 shrink-0">
          {mode === 'weapon' && !isEquippedSlot0 && !isEquippedSlot1 && (
            <button
              type="button"
              onClick={() => onEquipSlot(0, inspectedSpec.id)}
              className="px-4 py-3 rounded-lg border border-white/15 bg-[#162032] text-xs font-semibold text-white hover:bg-[#1e2c44] transition-colors cursor-pointer whitespace-nowrap"
            >
              Equipar [1]
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onClose}
            className="flex-1 py-3 px-5 rounded-lg bg-[#00ff88] text-[#081018] font-display font-bold text-sm tracking-wider uppercase hover:bg-[#2dff9d] transition-colors cursor-pointer whitespace-nowrap"
          >
            Aplicar e Voltar
          </button>
        </div>
      </aside>
    </div>
  );
}
