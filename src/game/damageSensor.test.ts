import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDamageSensorSnapshot,
  classifyDamageSeverity,
  computeRelativeDamageAngleRad,
  DAMAGE_ARC_DURATION_MS,
  getDirectionLabelPtBr,
  type IncomingDamageEvent,
} from './damageSensor';

test('computeRelativeDamageAngleRad maps front, right, rear, and left bearings accurately', () => {
  const victim = { x: 0, y: 1.75, z: 0 };

  // Facing -Z (yaw = 0)
  const front = computeRelativeDamageAngleRad(victim, 0, { x: 0, y: 1.75, z: -10 });
  const right = computeRelativeDamageAngleRad(victim, 0, { x: 10, y: 1.75, z: 0 });
  const rear = computeRelativeDamageAngleRad(victim, 0, { x: 0, y: 1.75, z: 10 });
  const left = computeRelativeDamageAngleRad(victim, 0, { x: -10, y: 1.75, z: 0 });

  assert.ok(Math.abs(front) < 0.01);
  assert.ok(Math.abs(right - Math.PI / 2) < 0.01);
  assert.ok(Math.abs(Math.abs(rear) - Math.PI) < 0.01);
  assert.ok(Math.abs(left + Math.PI / 2) < 0.01);

  // Rotate player 90 deg left (yaw = +PI/2): now facing -X, so -X is Frente and -Z is Direita
  const frontAfterTurn = computeRelativeDamageAngleRad(victim, Math.PI / 2, {
    x: -10,
    y: 1.75,
    z: 0,
  });
  const rightAfterTurn = computeRelativeDamageAngleRad(victim, Math.PI / 2, {
    x: 0,
    y: 1.75,
    z: -10,
  });

  assert.ok(Math.abs(frontAfterTurn) < 0.01);
  assert.ok(Math.abs(rightAfterTurn - Math.PI / 2) < 0.01);
});

test('getDirectionLabelPtBr classifies 8 compass sectors in Portuguese', () => {
  assert.equal(getDirectionLabelPtBr(0), 'Frente');
  assert.equal(getDirectionLabelPtBr(Math.PI / 4), 'Frente Dir.');
  assert.equal(getDirectionLabelPtBr(Math.PI / 2), 'Direita');
  assert.equal(getDirectionLabelPtBr((3 * Math.PI) / 4), 'Retaguarda Dir.');
  assert.equal(getDirectionLabelPtBr(Math.PI), 'Retaguarda');
  assert.equal(getDirectionLabelPtBr((-3 * Math.PI) / 4), 'Retaguarda Esq.');
  assert.equal(getDirectionLabelPtBr(-Math.PI / 2), 'Esquerda');
  assert.equal(getDirectionLabelPtBr(-Math.PI / 4), 'Frente Esq.');
});

test('buildDamageSensorSnapshot prunes expired arcs, caps active arcs, and keeps lastHit telemetry briefly', () => {
  const events: IncomingDamageEvent[] = [
    {
      id: 1,
      attackerId: 'p2',
      attackerName: 'Marcus',
      weaponShortName: 'M4A1',
      amount: 24,
      isHeadshot: false,
      attackerOrigin: { x: 12, y: 1.75, z: 0 },
      createdAtMs: 1000,
      expiresAtMs: 1000 + DAMAGE_ARC_DURATION_MS,
    },
    {
      id: 2,
      attackerId: 'p3',
      attackerName: 'Elena',
      weaponShortName: 'AWP',
      amount: 68,
      isHeadshot: true,
      attackerOrigin: { x: 0, y: 1.75, z: 15 },
      createdAtMs: 1200,
      expiresAtMs: 1200 + DAMAGE_ARC_DURATION_MS,
    },
  ];

  // Active phase: both arcs visible, newest first
  const activeSnap = buildDamageSensorSnapshot(events, { x: 0, y: 1.75, z: 0 }, 0, 1500, 2);
  assert.equal(activeSnap.arcs.length, 2);
  assert.equal(activeSnap.arcs[0].attackerName, 'Elena');
  assert.equal(activeSnap.arcs[0].severity, 'critical');
  assert.equal(activeSnap.arcs[0].directionLabel, 'Retaguarda');
  assert.equal(activeSnap.arcs[1].directionLabel, 'Direita');
  assert.equal(activeSnap.lastHit?.active, true);
  assert.equal(activeSnap.lastHit?.distanceM, 15);
  assert.equal(classifyDamageSeverity(20, false), 'light');
  assert.equal(classifyDamageSeverity(30, false), 'heavy');
  assert.equal(classifyDamageSeverity(15, true), 'critical');

  // After arc expiry (2900ms), arcs fade out cleanly while lastHit stays visible until retention window ends
  const postArcSnap = buildDamageSensorSnapshot(events, { x: 0, y: 1.75, z: 0 }, 0, 2900, 2);
  assert.equal(postArcSnap.arcs.length, 0);
  assert.equal(postArcSnap.lastHit?.active, false);
  assert.equal(postArcSnap.lastHit?.attackerName, 'Elena');

  // After full retention expiry (7000ms), sensor clears back to idle
  const clearedSnap = buildDamageSensorSnapshot(events, { x: 0, y: 1.75, z: 0 }, 0, 7000, 2);
  assert.equal(clearedSnap.arcs.length, 0);
  assert.equal(clearedSnap.lastHit, null);
});
