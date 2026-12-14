import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEAPON_CATALOG,
  WEAPON_CATEGORIES,
  createDefaultLoadout,
  createInitialWeaponState,
  calculateShotDamage,
  calculateAccuracyPercent,
  getWeaponSpecById,
  getEffectiveWeaponStats,
  generatePelletOffsets,
  switchSlotState,
  equipWeaponInSlot,
  checkCanFire,
  commitShot,
  beginReload,
  updateReloadProgress,
  createHudSnapshot,
} from './weapons';

test('catalog covers rifles, shotguns, pistols, and machine guns', () => {
  const categoriesInCatalog = new Set(WEAPON_CATALOG.map((w) => w.category));
  for (const cat of WEAPON_CATEGORIES) {
    assert.equal(categoriesInCatalog.has(cat.id), true, `Missing category ${cat.id}`);
  }
  assert.ok(WEAPON_CATALOG.length >= 8);
});

test('attachment modifiers adjust recoil, ADS, suppression, and flash accurately', () => {
  const mk18 = getWeaponSpecById('mk18');
  const stockStats = getEffectiveWeaponStats(mk18, {
    optic: 'iron',
    muzzle: 'none',
    paint: 'obsidian',
  });
  const suppressedHolo = getEffectiveWeaponStats(mk18, {
    optic: 'holo',
    muzzle: 'suppressor',
    paint: 'arctic',
  });
  const compRedDot = getEffectiveWeaponStats(mk18, {
    optic: 'red_dot',
    muzzle: 'compensator',
    paint: 'gold',
  });

  assert.equal(stockStats.isSuppressed, false);
  assert.equal(suppressedHolo.isSuppressed, true);
  assert.ok(suppressedHolo.recoil < stockStats.recoil);
  assert.ok(suppressedHolo.muzzleFlashScale < stockStats.muzzleFlashScale);
  assert.ok(suppressedHolo.adsFov < stockStats.adsFov);

  assert.ok(compRedDot.cameraRecoil < suppressedHolo.cameraRecoil);
  assert.ok(compRedDot.adsSpeed > stockStats.adsSpeed);
});

test('shotgun pellet generation produces expected multi-pellet spreads', () => {
  const m870 = getWeaponSpecById('m870');
  assert.equal(m870.pellets, 8);
  const offsets = generatePelletOffsets(m870.pellets, m870.spreadRad, false, () => 0.5);
  assert.equal(offsets.length, 8);

  const adsOffsets = generatePelletOffsets(m870.pellets, m870.spreadRad, true, () => 0.5);
  assert.equal(adsOffsets.length, 8);
});

test('damage calculation handles body shots and headshots accurately', () => {
  const mk18 = getWeaponSpecById('mk18');
  const g17 = getWeaponSpecById('g17');

  assert.equal(calculateShotDamage(mk18, false), 28);
  assert.equal(calculateShotDamage(mk18, true), 56);
  assert.equal(calculateShotDamage(g17, false), 38);
  assert.equal(calculateShotDamage(g17, true), 95);
});

test('firing, equipping into slots, and reloading work across weapons', () => {
  const loadout = createDefaultLoadout();
  const state = createInitialWeaponState(loadout);

  const first = commitShot(state, loadout, 1000);
  assert.equal(first?.id, 'mk18');
  assert.equal(state.ammoBySlot[0], 29);

  // Equip M249 LMG into slot 0
  equipWeaponInSlot(state, loadout, 0, 'm249');
  assert.equal(loadout.slots[0], 'm249');
  assert.equal(state.ammoBySlot[0], 100);

  // Switch to slot 1 (G-17)
  assert.equal(switchSlotState(state, 1), true);
  const pistolShot = commitShot(state, loadout, 1300);
  assert.equal(pistolShot?.id, 'g17');
  assert.equal(state.ammoBySlot[1], 14);

  // Reload slot 1
  assert.equal(beginReload(state, loadout, 1400), true);
  assert.deepEqual(checkCanFire(state, loadout, 1500), { allowed: false, reason: 'reloading' });
  assert.equal(updateReloadProgress(state, loadout, 2400), true);
  assert.equal(state.ammoBySlot[1], 15);
});

test('accuracy and HUD snapshot reflect active customization', () => {
  const loadout = createDefaultLoadout();
  loadout.customizations.mk18 = { optic: 'red_dot', muzzle: 'suppressor', paint: 'crimson' };
  const state = createInitialWeaponState(loadout);
  state.shotsFired = 4;
  state.shotsHit = 3;

  const snap = createHudSnapshot(state, loadout, true, false);
  assert.equal(snap.accuracyPercent, 75);
  assert.equal(snap.activeOptic, 'red_dot');
  assert.equal(snap.activeMuzzle, 'suppressor');
  assert.equal(snap.activePaint, 'crimson');
  assert.equal(calculateAccuracyPercent(0, 0), 0);
});

test('CoD Gunsmith attachments scale magazine, reload speed, zoom FOV, and recoil', () => {
  const mp5 = getWeaponSpecById('mp5');
  assert.equal(mp5.category, 'mg');
  const msr = getWeaponSpecById('intervention');
  assert.equal(msr.category, 'sniper');

  const baseMp5 = getEffectiveWeaponStats(mp5, {
    optic: 'iron',
    barrel: 'standard',
    muzzle: 'none',
    underbarrel: 'none',
    magazine: 'standard',
    laser: 'none',
    stock: 'standard',
    paint: 'obsidian',
  });

  const kittedMp5 = getEffectiveWeaponStats(mp5, {
    optic: 'acog',
    barrel: 'long',
    muzzle: 'flash_hider',
    underbarrel: 'bipod',
    magazine: 'drum',
    laser: 'ir_red',
    stock: 'heavy_stock',
    paint: 'urban_tiger',
  });

  const rushMp5 = getEffectiveWeaponStats(mp5, {
    optic: 'red_dot',
    barrel: 'short',
    muzzle: 'compensator',
    underbarrel: 'angled_grip',
    magazine: 'fast_mag',
    laser: 'tac_green',
    stock: 'no_stock',
    paint: 'cobalt',
  });

  assert.ok(kittedMp5.maxAmmo > baseMp5.maxAmmo);
  assert.ok(kittedMp5.reloadTimeMs > baseMp5.reloadTimeMs);
  assert.ok(kittedMp5.spreadRad < baseMp5.spreadRad);
  assert.ok(kittedMp5.recoil < baseMp5.recoil);
  assert.ok(kittedMp5.adsFov < baseMp5.adsFov);
  assert.ok(kittedMp5.muzzleLengthTotal > baseMp5.muzzleLengthTotal);

  assert.ok(rushMp5.reloadTimeMs < baseMp5.reloadTimeMs);
  assert.ok(rushMp5.adsSpeed > baseMp5.adsSpeed);

  const sniperStats = getEffectiveWeaponStats(msr, {
    optic: 'sniper_scope',
    muzzle: 'suppressor',
    paint: 'arctic',
  });
  assert.equal(sniperStats.adsFov, 24);
  assert.equal(sniperStats.isSuppressed, true);
});

