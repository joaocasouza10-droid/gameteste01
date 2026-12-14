import type { Vec3Tuple } from './weapons.ts';

export const DAMAGE_ARC_DURATION_MS = 1500;
export const DAMAGE_LOG_RETENTION_MS = 4500;
export const MAX_ACTIVE_DAMAGE_ARCS = 4;

export type DamageSeverity = 'light' | 'heavy' | 'critical';

export interface IncomingDamageEvent {
  id: number;
  attackerId: string;
  attackerName: string;
  weaponShortName: string;
  amount: number;
  isHeadshot: boolean;
  attackerOrigin: Vec3Tuple;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface DamageSensorArc {
  id: number;
  attackerId: string;
  attackerName: string;
  weaponShortName: string;
  amount: number;
  isHeadshot: boolean;
  angleDeg: number;
  directionLabel: string;
  distanceM: number;
  opacity: number;
  severity: DamageSeverity;
}

export interface DamageSensorSummary {
  id: number;
  attackerName: string;
  weaponShortName: string;
  amount: number;
  isHeadshot: boolean;
  directionLabel: string;
  distanceM: number;
  severity: DamageSeverity;
  active: boolean;
}

export interface DamageSensorSnapshot {
  arcs: DamageSensorArc[];
  lastHit: DamageSensorSummary | null;
  totalHitsTaken: number;
}

export const EMPTY_DAMAGE_SENSOR: DamageSensorSnapshot = {
  arcs: [],
  lastHit: null,
  totalHitsTaken: 0,
};

/**
 * Computes the horizontal bearing angle in radians from the victim's facing direction
 * to the attacker's world origin.
 * Three.js camera forward vector at yaw is (-sin(yaw), 0, -cos(yaw)),
 * and right vector is (cos(yaw), 0, -sin(yaw)).
 * Returned angle: 0 = front, +PI/2 = right, +-PI = rear, -PI/2 = left.
 */
export function computeRelativeDamageAngleRad(
  victimPos: Vec3Tuple,
  victimYawRad: number,
  attackerOrigin: Vec3Tuple,
): number {
  const dx = attackerOrigin.x - victimPos.x;
  const dz = attackerOrigin.z - victimPos.z;
  const distSq = dx * dx + dz * dz;
  if (distSq < 1e-6) {
    return 0;
  }

  const sinYaw = Math.sin(victimYawRad);
  const cosYaw = Math.cos(victimYawRad);

  const forwardComp = dx * -sinYaw + dz * -cosYaw;
  const rightComp = dx * cosYaw + dz * -sinYaw;

  return Math.atan2(rightComp, forwardComp);
}

export function getDirectionLabelPtBr(angleRad: number): string {
  let deg = (angleRad * 180) / Math.PI;
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;

  if (deg >= -22.5 && deg < 22.5) return 'Frente';
  if (deg >= 22.5 && deg < 67.5) return 'Frente Dir.';
  if (deg >= 67.5 && deg < 112.5) return 'Direita';
  if (deg >= 112.5 && deg < 157.5) return 'Retaguarda Dir.';
  if (deg >= 157.5 || deg < -157.5) return 'Retaguarda';
  if (deg >= -157.5 && deg < -112.5) return 'Retaguarda Esq.';
  if (deg >= -112.5 && deg < -67.5) return 'Esquerda';
  return 'Frente Esq.';
}

export function classifyDamageSeverity(amount: number, isHeadshot: boolean): DamageSeverity {
  if (isHeadshot || amount >= 45) return 'critical';
  if (amount >= 25) return 'heavy';
  return 'light';
}

export function pruneExpiredDamageEvents(
  events: readonly IncomingDamageEvent[],
  nowMs: number,
  retentionMs = DAMAGE_LOG_RETENTION_MS,
): IncomingDamageEvent[] {
  return events.filter((ev) => nowMs - ev.createdAtMs < retentionMs);
}

export function buildDamageSensorSnapshot(
  events: readonly IncomingDamageEvent[],
  victimPos: Vec3Tuple,
  victimYawRad: number,
  nowMs: number,
  totalHitsTaken: number,
): DamageSensorSnapshot {
  const recent = pruneExpiredDamageEvents(events, nowMs, DAMAGE_LOG_RETENTION_MS);
  if (recent.length === 0) {
    return {
      arcs: [],
      lastHit: null,
      totalHitsTaken,
    };
  }

  const activeArcs: DamageSensorArc[] = [];
  for (let i = recent.length - 1; i >= 0; i--) {
    const ev = recent[i];
    if (nowMs >= ev.expiresAtMs) continue;
    const dx = ev.attackerOrigin.x - victimPos.x;
    const dz = ev.attackerOrigin.z - victimPos.z;
    const distanceM = Math.max(1, Math.round(Math.hypot(dx, dz)));
    const angleRad = computeRelativeDamageAngleRad(victimPos, victimYawRad, ev.attackerOrigin);
    const angleDeg = (angleRad * 180) / Math.PI;
    const remaining = Math.max(0, ev.expiresAtMs - nowMs);
    const duration = Math.max(1, ev.expiresAtMs - ev.createdAtMs);
    const opacity = Math.min(1, Math.max(0.12, remaining / duration));

    activeArcs.push({
      id: ev.id,
      attackerId: ev.attackerId,
      attackerName: ev.attackerName,
      weaponShortName: ev.weaponShortName,
      amount: Math.round(ev.amount),
      isHeadshot: ev.isHeadshot,
      angleDeg,
      directionLabel: getDirectionLabelPtBr(angleRad),
      distanceM,
      opacity,
      severity: classifyDamageSeverity(ev.amount, ev.isHeadshot),
    });

    if (activeArcs.length >= MAX_ACTIVE_DAMAGE_ARCS) {
      break;
    }
  }

  const latest = recent[recent.length - 1];
  const latestDx = latest.attackerOrigin.x - victimPos.x;
  const latestDz = latest.attackerOrigin.z - victimPos.z;
  const latestAngleRad = computeRelativeDamageAngleRad(
    victimPos,
    victimYawRad,
    latest.attackerOrigin,
  );

  return {
    arcs: activeArcs,
    lastHit: {
      id: latest.id,
      attackerName: latest.attackerName,
      weaponShortName: latest.weaponShortName,
      amount: Math.round(latest.amount),
      isHeadshot: latest.isHeadshot,
      directionLabel: getDirectionLabelPtBr(latestAngleRad),
      distanceM: Math.max(1, Math.round(Math.hypot(latestDx, latestDz))),
      severity: classifyDamageSeverity(latest.amount, latest.isHeadshot),
      active: nowMs < latest.expiresAtMs,
    },
    totalHitsTaken,
  };
}
