import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeTargetPixelRatio,
  DEFAULT_GAME_SETTINGS,
  sanitizeGameSettings,
} from './settings';

test('sanitizeGameSettings clamps sensitivity, FOV, third-person distance, and volume', () => {
  const clean = sanitizeGameSettings({
    mouseSensitivity: 12,
    adsSensitivity: 0.01,
    invertY: true,
    cameraMode: 'third_person',
    fov: 150,
    thirdPersonDistance: 9.5,
    thirdPersonShoulder: 'left',
    showFirstPersonHands: false,
    graphicsQuality: 'performance',
    cameraShake: false,
    masterVolume: -25,
  });

  assert.equal(clean.mouseSensitivity, 3.0);
  assert.equal(clean.adsSensitivity, 0.25);
  assert.equal(clean.invertY, true);
  assert.equal(clean.cameraMode, 'third_person');
  assert.equal(clean.fov, 105);
  assert.equal(clean.thirdPersonDistance, 4.5);
  assert.equal(clean.thirdPersonShoulder, 'left');
  assert.equal(clean.showFirstPersonHands, false);
  assert.equal(clean.graphicsQuality, 'performance');
  assert.equal(clean.cameraShake, false);
  assert.equal(clean.masterVolume, 0);
});

test('sanitizeGameSettings falls back cleanly on invalid or missing fields', () => {
  const clean = sanitizeGameSettings(null);
  assert.deepEqual(clean, DEFAULT_GAME_SETTINGS);

  const partial = sanitizeGameSettings({
    fov: Number.NaN,
    cameraMode: 'invalid' as unknown as 'first_person',
    graphicsQuality: 'ultra' as unknown as 'high',
  });
  assert.equal(partial.fov, DEFAULT_GAME_SETTINGS.fov);
  assert.equal(partial.cameraMode, 'first_person');
  assert.equal(partial.graphicsQuality, 'balanced');
});

test('computeTargetPixelRatio respects software GL and performance presets', () => {
  assert.equal(computeTargetPixelRatio('high', 3, true), 1);
  assert.equal(computeTargetPixelRatio('performance', 2.5, false), 1);
  assert.equal(computeTargetPixelRatio('balanced', 2.5, false), 1.5);
  assert.equal(computeTargetPixelRatio('high', 2.5, false), 2);
});
