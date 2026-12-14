import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultCustomizationForWeapon } from '../game/weapons.ts';
import { ARENA_MAPS, getArenaMapById, sanitizeArenaMapId } from './arenas.ts';
import {
  AVATAR_CATALOG,
  DEFAULT_AVATAR_CUSTOMIZATION,
  HEADWEAR_OPTIONS,
  sanitizeAvatarCustomization,
} from './avatars.ts';
import {
  ARENA_BOUNDS,
  clampPlayerPosition,
  pickBestSpawnPoint,
  PLAYER_MAX_HP,
  RESPAWN_DELAY_MS,
  resolvePendingRespawns,
  sanitizeCustomization,
  sanitizePlayerName,
  sanitizeRoomCode,
  validateAndApplyShot,
  type ServerPlayerRecord,
} from './multiplayer.ts';

function makePlayer(id: string, x: number, z: number): ServerPlayerRecord {
  return {
    id,
    name: `Player_${id}`,
    accentColor: '#00ff88',
    x,
    y: 1.75,
    z,
    yaw: 0,
    pitch: 0,
    weaponId: 'mk18',
    customization: getDefaultCustomizationForWeapon('mk18'),
    avatar: DEFAULT_AVATAR_CUSTOMIZATION,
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
}

test('sanitization normalizes player names and room codes cleanly', () => {
  assert.equal(sanitizePlayerName('  Sniper<01>! '), 'Sniper01');
  assert.equal(sanitizePlayerName(' '), 'Operador');
  assert.equal(sanitizeRoomCode('sala alpha 99'), 'SALAALPHA99');
  assert.equal(sanitizeRoomCode('!'), 'ARENA-1');
});

test('clampPlayerPosition keeps coordinates inside arena walls', () => {
  const clamped = clampPlayerPosition({ x: 999, y: -5, z: -999 });
  assert.equal(clamped.x, ARENA_BOUNDS.maxX);
  assert.equal(clamped.y, ARENA_BOUNDS.minY);
  assert.equal(clamped.z, ARENA_BOUNDS.minZ);
});

test('pickBestSpawnPoint selects spawn farthest from active enemies', () => {
  const spawn = pickBestSpawnPoint([{ x: 0, y: 1.75, z: 16.5 }]);
  assert.ok(spawn.z < 0, 'Expected spawn on opposite side of arena from enemy at z=16.5');
});

test('validateAndApplyShot applies body, headshot, and multi-pellet shotgun damage', () => {
  const p1 = makePlayer('p1', 0, 10);
  const p2 = makePlayer('p2', 0, 0);
  const players = new Map([
    ['p1', p1],
    ['p2', p2],
  ]);
  const counter = { value: 0 };

  const res = validateAndApplyShot(
    p1,
    players,
    'm870',
    { x: 0, y: 1.75, z: 10 },
    [
      { victimId: 'p2', isHead: true, hitPoint: { x: 0, y: 1.85, z: 0 } },
      { victimId: 'p2', isHead: false, hitPoint: { x: 0.1, y: 1.3, z: 0 } },
      { victimId: 'p2', isHead: false, hitPoint: { x: -0.1, y: 1.2, z: 0 } },
    ],
    1000,
    counter,
  );

  assert.equal(res.accepted, true);
  assert.equal(res.damageEvents.length, 1);
  // m870: 16 * 1.6 = 26 (head) + 16 + 16 = 58
  assert.equal(res.damageEvents[0].damage, 58);
  assert.equal(p2.hp, 42);
  assert.equal(p1.damageDealt, 58);
  assert.equal(p1.headshots, 1);
});

test('validateAndApplyShot eliminates target, triggers killfeed, and respawns after delay', () => {
  const p1 = makePlayer('p1', 0, 10);
  const p2 = makePlayer('p2', 0, 0);
  p2.hp = 40;
  const players = new Map([
    ['p1', p1],
    ['p2', p2],
  ]);
  const counter = { value: 0 };

  const res = validateAndApplyShot(
    p1,
    players,
    'deagle',
    { x: 0, y: 1.75, z: 10 },
    [{ victimId: 'p2', isHead: false, hitPoint: { x: 0, y: 1.3, z: 0 } }],
    2000,
    counter,
  );

  assert.equal(res.accepted, true);
  assert.equal(res.killEntries.length, 1);
  assert.equal(res.killEntries[0].killerId, 'p1');
  assert.equal(res.killEntries[0].victimId, 'p2');
  assert.equal(p2.alive, false);
  assert.equal(p2.hp, 0);
  assert.equal(p1.kills, 1);
  assert.equal(p2.deaths, 1);

  // Before respawn delay
  assert.equal(resolvePendingRespawns(players, 2000 + RESPAWN_DELAY_MS - 100).length, 0);
  // After respawn delay
  const respawned = resolvePendingRespawns(players, 2000 + RESPAWN_DELAY_MS + 10);
  assert.equal(respawned.length, 1);
  assert.equal(p2.alive, true);
  assert.equal(p2.hp, PLAYER_MAX_HP);
});

test('validateAndApplyShot rejects spoofed out-of-range origins and rate-limit bursts', () => {
  const p1 = makePlayer('p1', 0, 10);
  const p2 = makePlayer('p2', 0, 0);
  const players = new Map([
    ['p1', p1],
    ['p2', p2],
  ]);
  const counter = { value: 0 };

  const spoofed = validateAndApplyShot(
    p1,
    players,
    'mk18',
    { x: 20, y: 1.75, z: -20 },
    [{ victimId: 'p2', isHead: true, hitPoint: { x: 0, y: 1.85, z: 0 } }],
    3000,
    counter,
  );
  assert.equal(spoofed.accepted, false);

  const valid = validateAndApplyShot(
    p1,
    players,
    'mk18',
    { x: 0, y: 1.75, z: 10 },
    [{ victimId: 'p2', isHead: false, hitPoint: { x: 0, y: 1.3, z: 0 } }],
    3000,
    counter,
  );
  assert.equal(valid.accepted, true);

  // Immediate burst 10ms later should be rejected by server fire rate gate
  const burst = validateAndApplyShot(
    p1,
    players,
    'mk18',
    { x: 0, y: 1.75, z: 10 },
    [{ victimId: 'p2', isHead: false, hitPoint: { x: 0, y: 1.3, z: 0 } }],
    3010,
    counter,
  );
  assert.equal(burst.accepted, false);
});

test('multi-arena registry supports 3 CoD arenas, bounds clamping, and Gunsmith sanitization', () => {
  assert.equal(ARENA_MAPS.length, 3);
  assert.equal(sanitizeArenaMapId('rust_outpost'), 'rust_outpost');
  assert.equal(sanitizeArenaMapId('unknown_map'), 'shipment');

  const rustBounds = getArenaMapById('rust_outpost').bounds;
  const clampedRust = clampPlayerPosition({ x: 500, y: 50, z: -500 }, 'rust_outpost');
  assert.equal(clampedRust.x, rustBounds.maxX);
  assert.equal(clampedRust.y, rustBounds.maxY);
  assert.equal(clampedRust.z, rustBounds.minZ);

  const shipmentSpawn = pickBestSpawnPoint([{ x: -17.5, y: 1.75, z: 17.5 }], 'shipment');
  assert.ok(shipmentSpawn.x > 0 && shipmentSpawn.z < 0);

  const clean = sanitizeCustomization('intervention', {
    optic: 'sniper_scope',
    barrel: 'long',
    muzzle: 'suppressor',
    underbarrel: 'bipod',
    magazine: 'extended',
    laser: 'ir_red',
    stock: 'heavy_stock',
    paint: 'urban_tiger',
  });
  assert.equal(clean.optic, 'sniper_scope');
  assert.equal(clean.barrel, 'long');
  assert.equal(clean.underbarrel, 'bipod');
  assert.equal(clean.magazine, 'extended');
  assert.equal(clean.laser, 'ir_red');
  assert.equal(clean.stock, 'heavy_stock');
  assert.equal(clean.paint, 'urban_tiger');
});

test('avatar catalog enforces max 4 diverse operators (2 men, 2 women) and gear sanitization', () => {
  assert.equal(AVATAR_CATALOG.length, 4);
  const men = AVATAR_CATALOG.filter((a) => a.gender === 'male');
  const women = AVATAR_CATALOG.filter((a) => a.gender === 'female');
  assert.equal(men.length, 2);
  assert.equal(women.length, 2);
  assert.ok(HEADWEAR_OPTIONS.some((h) => h.id === 'unisex_cap' && h.label.includes('Unissex')));

  const cleanFemale = sanitizeAvatarCustomization({
    avatarId: 'elena_f',
    headwear: 'unisex_cap',
    mask: 'half_skull',
    eyewear: 'aviator_shades',
    vest: 'juggernaut',
    gloves: 'fingerless_tan',
    footwear: 'desert_boots',
  });
  assert.equal(cleanFemale.avatarId, 'elena_f');
  assert.equal(cleanFemale.headwear, 'unisex_cap');
  assert.equal(cleanFemale.mask, 'half_skull');
  assert.equal(cleanFemale.eyewear, 'aviator_shades');
  assert.equal(cleanFemale.vest, 'juggernaut');
  assert.equal(cleanFemale.gloves, 'fingerless_tan');
  assert.equal(cleanFemale.footwear, 'desert_boots');

  const fallbackCheck = sanitizeAvatarCustomization({
    avatarId: 'invalid' as never,
    headwear: 'invalid' as never,
  });
  assert.equal(fallbackCheck.avatarId, DEFAULT_AVATAR_CUSTOMIZATION.avatarId);
  assert.equal(fallbackCheck.headwear, DEFAULT_AVATAR_CUSTOMIZATION.headwear);
});

