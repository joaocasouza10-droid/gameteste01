import * as THREE from 'three';
import {
  getAvatarBaseSpecById,
  sanitizeAvatarCustomization,
  type AvatarCustomization,
} from '../shared/avatars';
import type { MultiplayerPlayerSnapshot } from '../shared/multiplayer';
import { drawPlayerNametagCanvas } from './textures';
import {
  BARREL_SPECS,
  getWeaponSpecById,
  LASER_SPECS,
  MUZZLE_SPECS,
  normalizeWeaponCustomization,
  PAINT_FINISHES,
  type BarrelType,
  type LaserType,
  type MagazineType,
  type MuzzleType,
  type OpticType,
  type PaintFinish,
  type PaintId,
  type StockType,
  type UnderbarrelType,
  type WeaponCategory,
  type WeaponCustomization,
  type WeaponSpec,
} from './weapons';

export interface WeaponModelBuild {
  group: THREE.Group;
  muzzle: THREE.Object3D;
}

function attachOpticToWeapon(
  group: THREE.Group,
  optic: OpticType,
  mount: { x: number; y: number; z: number },
  hardwareMat: THREE.Material,
  darkMat: THREE.Material,
): void {
  if (optic === 'iron') {
    const rearLeft = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.014), darkMat);
    rearLeft.position.set(mount.x - 0.008, mount.y + 0.004, mount.z + 0.06);
    const rearRight = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.014), darkMat);
    rearRight.position.set(mount.x + 0.008, mount.y + 0.004, mount.z + 0.06);
    const frontPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.014, 0.008),
      new THREE.MeshBasicMaterial({ color: 0x00ff88 }),
    );
    frontPost.position.set(mount.x, mount.y + 0.005, mount.z - 0.12);
    group.add(rearLeft, rearRight, frontPost);
    return;
  }

  if (optic === 'holo') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.072), darkMat);
    base.position.set(mount.x, mount.y + 0.004, mount.z);

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.036, 0.056), hardwareMat);
    postL.position.set(mount.x - 0.022, mount.y + 0.024, mount.z);

    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.036, 0.056), hardwareMat);
    postR.position.set(mount.x + 0.022, mount.y + 0.024, mount.z);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.007, 0.056), hardwareMat);
    hood.position.set(mount.x, mount.y + 0.043, mount.z);

    const holoMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
    const reticleRing = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.001, 8, 24), holoMat);
    reticleRing.position.set(mount.x, mount.y + 0.024, mount.z);

    const reticleDot = new THREE.Mesh(new THREE.SphereGeometry(0.002, 8, 8), holoMat);
    reticleDot.position.set(mount.x, mount.y + 0.024, mount.z);

    group.add(base, postL, postR, hood, reticleRing, reticleDot);
    return;
  }

  if (optic === 'red_dot') {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.044), darkMat);
    riser.position.set(mount.x, mount.y + 0.005, mount.z);

    const ringHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.021, 0.058, 20, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x161920,
        roughness: 0.3,
        metalness: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    ringHousing.rotation.x = Math.PI / 2;
    ringHousing.position.set(mount.x, mount.y + 0.024, mount.z);

    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 12), hardwareMat);
    turret.position.set(mount.x + 0.021, mount.y + 0.024, mount.z);
    turret.rotation.z = Math.PI / 2;

    const redDotMat = new THREE.MeshBasicMaterial({ color: 0xff2e4c });
    const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 10, 10), redDotMat);
    redDot.position.set(mount.x, mount.y + 0.022, mount.z);

    group.add(riser, ringHousing, turret, redDot);
    return;
  }

  if (optic === 'acog') {
    // 2.5x Prismatic tactical ACOG body with fiber-optic top strip
    const mountRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.095), darkMat);
    mountRail.position.set(mount.x, mount.y + 0.006, mount.z);

    const mainTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.017, 0.125, 18, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        roughness: 0.32,
        metalness: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    mainTube.rotation.x = Math.PI / 2;
    mainTube.position.set(mount.x, mount.y + 0.026, mount.z - 0.005);

    const frontBell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, 0.035, 18, 1, true),
      hardwareMat,
    );
    frontBell.rotation.x = Math.PI / 2;
    frontBell.position.set(mount.x, mount.y + 0.026, mount.z - 0.072);

    const fiberBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.07, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    fiberBar.rotation.x = Math.PI / 2;
    fiberBar.position.set(mount.x, mount.y + 0.048, mount.z - 0.01);

    const chevron = new THREE.Mesh(
      new THREE.ConeGeometry(0.0035, 0.007, 4),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
    );
    chevron.position.set(mount.x, mount.y + 0.026, mount.z - 0.02);

    group.add(mountRail, mainTube, frontBell, fiberBar, chevron);
    return;
  }

  // sniper_scope: 6x variable zoom rifle scope with dual rings & turrets
  const ringFront = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.02), darkMat);
  ringFront.position.set(mount.x, mount.y + 0.014, mount.z - 0.065);
  const ringRear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.02), darkMat);
  ringRear.position.set(mount.x, mount.y + 0.014, mount.z + 0.045);

  const scopeMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.25,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const bodyTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.21, 20, 1, true), scopeMat);
  bodyTube.rotation.x = Math.PI / 2;
  bodyTube.position.set(mount.x, mount.y + 0.03, mount.z - 0.02);

  const objectiveBell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.029, 0.019, 0.08, 22, 1, true),
    scopeMat,
  );
  objectiveBell.rotation.x = Math.PI / 2;
  objectiveBell.position.set(mount.x, mount.y + 0.03, mount.z - 0.145);

  const eyepiece = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.018, 0.055, 20, 1, true),
    hardwareMat,
  );
  eyepiece.rotation.x = Math.PI / 2;
  eyepiece.position.set(mount.x, mount.y + 0.03, mount.z + 0.098);

  const topTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 14), hardwareMat);
  topTurret.position.set(mount.x, mount.y + 0.052, mount.z - 0.015);
  const sideTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 14), hardwareMat);
  sideTurret.rotation.z = Math.PI / 2;
  sideTurret.position.set(mount.x + 0.022, mount.y + 0.03, mount.z - 0.015);

  const crosshairDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.0022, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x00ff88 }),
  );
  crosshairDot.position.set(mount.x, mount.y + 0.03, mount.z - 0.03);

  group.add(ringFront, ringRear, bodyTube, objectiveBell, eyepiece, topTurret, sideTurret, crosshairDot);
}

function attachBarrelExtension(
  group: THREE.Group,
  barrelType: BarrelType,
  muzzleMount: { x: number; y: number; z: number },
  darkMat: THREE.Material,
  hardwareMat: THREE.Material,
): number {
  const offset = BARREL_SPECS[barrelType].lengthOffset;
  if (barrelType === 'long') {
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.018, 0.15, 16), darkMat);
    ext.rotation.x = Math.PI / 2;
    ext.position.set(muzzleMount.x, muzzleMount.y, muzzleMount.z - 0.075);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.09), hardwareMat);
    collar.position.set(muzzleMount.x, muzzleMount.y, muzzleMount.z - 0.02);
    group.add(ext, collar);
  } else if (barrelType === 'short') {
    const compactCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.036, 14), hardwareMat);
    compactCollar.rotation.x = Math.PI / 2;
    compactCollar.position.set(muzzleMount.x, muzzleMount.y, muzzleMount.z + 0.085);
    group.add(compactCollar);
  }
  return offset;
}

function attachMuzzleToWeapon(
  group: THREE.Group,
  muzzleType: MuzzleType,
  mount: { x: number; y: number; z: number },
  darkMat: THREE.Material,
  hardwareMat: THREE.Material,
): THREE.Object3D {
  const muzzleAnchor = new THREE.Object3D();

  if (muzzleType === 'suppressor') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.017, 0.032, 16), hardwareMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(mount.x, mount.y, mount.z - 0.016);

    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.145, 20), darkMat);
    can.rotation.x = Math.PI / 2;
    can.position.set(mount.x, mount.y, mount.z - 0.102);

    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.021, 0.015, 16), hardwareMat);
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(mount.x, mount.y, mount.z - 0.18);

    group.add(collar, can, endCap);
    muzzleAnchor.position.set(mount.x, mount.y, mount.z - MUZZLE_SPECS.suppressor.lengthOffset - 0.02);
  } else if (muzzleType === 'compensator') {
    const brakeBody = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.058), hardwareMat);
    brakeBody.position.set(mount.x, mount.y, mount.z - 0.029);

    const portBand = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.018, 0.014), darkMat);
    portBand.position.set(mount.x, mount.y, mount.z - 0.03);

    group.add(brakeBody, portBand);
    muzzleAnchor.position.set(mount.x, mount.y, mount.z - MUZZLE_SPECS.compensator.lengthOffset - 0.015);
  } else if (muzzleType === 'flash_hider') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.024, 14), darkMat);
    base.rotation.x = Math.PI / 2;
    base.position.set(mount.x, mount.y, mount.z - 0.012);

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.046), hardwareMat);
      prong.position.set(
        mount.x + Math.cos(ang) * 0.011,
        mount.y + Math.sin(ang) * 0.011,
        mount.z - 0.044,
      );
      group.add(prong);
    }
    group.add(base);
    muzzleAnchor.position.set(mount.x, mount.y, mount.z - MUZZLE_SPECS.flash_hider.lengthOffset - 0.015);
  } else {
    muzzleAnchor.position.set(mount.x, mount.y, mount.z - 0.02);
  }

  group.add(muzzleAnchor);
  return muzzleAnchor;
}

function attachUnderbarrelToWeapon(
  group: THREE.Group,
  underbarrel: UnderbarrelType,
  mount: { x: number; y: number; z: number } | undefined,
  polymerMat: THREE.Material,
  darkMat: THREE.Material,
  accentMat: THREE.Material,
): void {
  if (!mount || underbarrel === 'none') return;

  const railClamp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.056), darkMat);
  railClamp.position.set(mount.x, mount.y, mount.z);
  group.add(railClamp);

  if (underbarrel === 'vertical_grip') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.095, 14), polymerMat);
    stem.position.set(mount.x, mount.y - 0.052, mount.z);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 14), accentMat);
    ring.position.set(mount.x, mount.y - 0.022, mount.z);
    group.add(stem, ring);
  } else if (underbarrel === 'angled_grip') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.032, 0.11), polymerMat);
    body.position.set(mount.x, mount.y - 0.02, mount.z);
    body.rotation.x = 0.28;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.022), accentMat);
    lip.position.set(mount.x, mount.y - 0.03, mount.z - 0.048);
    group.add(body, lip);
  } else if (underbarrel === 'bipod') {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.14, 10), darkMat);
    legL.position.set(mount.x - 0.024, mount.y - 0.036, mount.z - 0.06);
    legL.rotation.x = Math.PI / 2 - 0.25;
    legL.rotation.z = 0.22;
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.14, 10), darkMat);
    legR.position.set(mount.x + 0.024, mount.y - 0.036, mount.z - 0.06);
    legR.rotation.x = Math.PI / 2 - 0.25;
    legR.rotation.z = -0.22;
    const footL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10), polymerMat);
    footL.rotation.x = Math.PI / 2;
    footL.position.set(mount.x - 0.038, mount.y - 0.052, mount.z - 0.125);
    const footR = footL.clone();
    footR.position.set(mount.x + 0.038, mount.y - 0.052, mount.z - 0.125);
    group.add(legL, legR, footL, footR);
  }
}

function attachMagazineVariant(
  group: THREE.Group,
  magazine: MagazineType,
  mount: { x: number; y: number; z: number } | undefined,
  polymerMat: THREE.Material,
  darkMat: THREE.Material,
): void {
  if (!mount || magazine === 'standard') return;

  if (magazine === 'extended') {
    const ext = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.085, 0.064), darkMat);
    ext.position.set(mount.x, mount.y - 0.075, mount.z - 0.01);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.018, 0.07), polymerMat);
    pad.position.set(mount.x, mount.y - 0.12, mount.z - 0.01);
    group.add(ext, pad);
  } else if (magazine === 'drum') {
    const drumL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.065, 18), darkMat);
    drumL.rotation.x = Math.PI / 2;
    drumL.position.set(mount.x - 0.048, mount.y - 0.055, mount.z);
    const drumR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.065, 18), darkMat);
    drumR.rotation.x = Math.PI / 2;
    drumR.position.set(mount.x + 0.048, mount.y - 0.055, mount.z);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.046, 0.062), polymerMat);
    bridge.position.set(mount.x, mount.y - 0.04, mount.z);
    group.add(drumL, drumR, bridge);
  } else if (magazine === 'fast_mag') {
    const pullLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.005, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
    );
    pullLoop.position.set(mount.x, mount.y - 0.085, mount.z - 0.008);
    group.add(pullLoop);
  }
}

function attachLaserToWeapon(
  group: THREE.Group,
  laser: LaserType,
  mount: { x: number; y: number; z: number } | undefined,
  darkMat: THREE.Material,
  hardwareMat: THREE.Material,
): void {
  if (!mount || laser === 'none') return;
  const spec = LASER_SPECS[laser];
  const colorHex = spec.beamHex ?? 0x00ff88;

  const peqBox = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.072), darkMat);
  peqBox.position.set(mount.x, mount.y, mount.z);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), hardwareMat);
  dial.position.set(mount.x, mount.y + 0.013, mount.z + 0.01);

  const lensMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), lensMat);
  lens.position.set(mount.x + 0.005, mount.y, mount.z - 0.037);

  // Subtle tactical laser beam projecting forward from PEQ emitter
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 1.4, 6), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(mount.x + 0.005, mount.y, mount.z - 0.74);
  beam.userData.excludeFromPreviewBounds = true;

  group.add(peqBox, dial, lens, beam);
}

function attachStockVariant(
  group: THREE.Group,
  stock: StockType,
  mount: { x: number; y: number; z: number } | undefined,
  primaryMat: THREE.Material,
  polymerMat: THREE.Material,
  darkMat: THREE.Material,
): void {
  if (!mount) return;

  if (stock === 'no_stock') {
    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.035, 12), darkMat);
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(mount.x, mount.y + 0.012, mount.z - 0.06);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 14), polymerMat);
    loop.position.set(mount.x, mount.y + 0.012, mount.z - 0.085);
    group.add(endCap, loop);
    return;
  }

  if (stock === 'heavy_stock') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.125, 0.25), primaryMat);
    body.position.set(mount.x, mount.y - 0.006, mount.z + 0.01);
    const cheekRiser = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.03, 0.14), polymerMat);
    cheekRiser.position.set(mount.x, mount.y + 0.065, mount.z - 0.01);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.132, 0.028), darkMat);
    pad.position.set(mount.x, mount.y - 0.008, mount.z + 0.138);
    group.add(body, cheekRiser, pad);
  }
}

export function buildWeaponModel(
  spec: WeaponSpec,
  custom: WeaponCustomization,
  camoTexture?: THREE.Texture | null,
): WeaponModelBuild {
  const norm = normalizeWeaponCustomization(custom);
  const group = new THREE.Group();
  const finish = PAINT_FINISHES.find((p) => p.id === norm.paint) ?? PAINT_FINISHES[0];

  const primaryMat = new THREE.MeshStandardMaterial({
    color: finish.hasCamoPattern && camoTexture ? 0xffffff : finish.primaryHex,
    map: finish.hasCamoPattern && camoTexture ? camoTexture : null,
    roughness: finish.roughness,
    metalness: finish.metalness,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: finish.secondaryHex,
    roughness: Math.min(0.85, finish.roughness + 0.15),
    metalness: Math.max(0.15, finish.metalness - 0.1),
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    roughness: 0.28,
    metalness: 0.85,
  });

  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f26,
    roughness: 0.74,
    metalness: 0.12,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: norm.paint === 'obsidian' ? 0x6b3e26 : finish.primaryHex,
    map: finish.hasCamoPattern && camoTexture ? camoTexture : null,
    roughness: 0.65,
    metalness: 0.08,
  });

  const hasCustomStock = Boolean(spec.stockMount && norm.stock !== 'standard');

  if (spec.id === 'mk18') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.082, 0.34), primaryMat);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.56), darkMetalMat);
    rail.position.set(0, 0.046, -0.11);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.064, 0.28), secondaryMat);
    handguard.position.set(0, 0.005, -0.28);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 16), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.47);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.18, 0.072), polymerMat);
    mag.position.set(0, -0.11, -0.06);
    mag.rotation.x = 0.18;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.05), polymerMat);
    grip.position.set(0, -0.075, 0.09);
    grip.rotation.x = -0.28;
    group.add(receiver, rail, handguard, barrel, mag, grip);
    if (!hasCustomStock) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.105, 0.22), polymerMat);
      stock.position.set(0, -0.015, 0.25);
      group.add(stock);
    }
  } else if (spec.id === 'ak74m') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.08, 0.36), primaryMat);
    const dustCover = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.022, 0.26), secondaryMat);
    dustCover.position.set(0, 0.044, 0.01);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.062, 0.26), woodMat);
    handguard.position.set(0, 0.002, -0.27);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 12), darkMetalMat);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.032, -0.26);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 14), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.48);
    const magUpper = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.07), secondaryMat);
    magUpper.position.set(0, -0.08, -0.06);
    magUpper.rotation.x = 0.22;
    const magLower = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.1, 0.068), secondaryMat);
    magLower.position.set(0, -0.16, -0.09);
    magLower.rotation.x = 0.42;
    group.add(receiver, dustCover, handguard, gasTube, barrel, magUpper, magLower);
    if (!hasCustomStock) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.1, 0.24), woodMat);
      stock.position.set(0, -0.022, 0.26);
      group.add(stock);
    }
  } else if (spec.id === 'scarh') {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.44), primaryMat);
    upper.position.set(0, 0.01, -0.06);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.014, 0.56), darkMetalMat);
    rail.position.set(0, 0.052, -0.1);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.046, 0.28), secondaryMat);
    lower.position.set(0, -0.04, 0.01);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 16), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.51);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.085), secondaryMat);
    mag.position.set(0, -0.12, -0.05);
    group.add(upper, rail, lower, barrel, mag);
    if (!hasCustomStock) {
      const uggStock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.12, 0.23), primaryMat);
      uggStock.position.set(0, -0.018, 0.26);
      group.add(uggStock);
    }
  } else if (spec.id === 'm870') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.28), primaryMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 16), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.014, -0.37);
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 14), secondaryMat);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.02, -0.34);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.19, 14), polymerMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, -0.02, -0.28);
    group.add(receiver, barrel, magTube, pump);
    if (!hasCustomStock) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.11, 0.28), polymerMat);
      stock.position.set(0, -0.025, 0.24);
      stock.rotation.x = 0.08;
      group.add(stock);
    }
  } else if (spec.id === 'spas12') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.082, 0.3), primaryMat);
    const heatShield = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.048, 0.36), secondaryMat);
    heatShield.position.set(0, 0.02, -0.3);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 16), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.012, -0.36);
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 14), darkMetalMat);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.022, -0.34);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.055), polymerMat);
    grip.position.set(0, -0.075, 0.09);
    grip.rotation.x = -0.25;
    group.add(receiver, heatShield, barrel, magTube, grip);
    if (!hasCustomStock) {
      const foldingArm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.02, 0.24), darkMetalMat);
      foldingArm.position.set(0, 0.055, 0.1);
      group.add(foldingArm);
    }
  } else if (spec.id === 'mp5') {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.074, 0.34), primaryMat);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.058, 0.18), polymerMat);
    handguard.position.set(0, -0.004, -0.23);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 14), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.36);
    const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.19, 0.048), secondaryMat);
    curvedMag.position.set(0, -0.11, -0.09);
    curvedMag.rotation.x = 0.28;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.048), polymerMat);
    grip.position.set(0, -0.07, 0.08);
    grip.rotation.x = -0.26;
    group.add(upper, handguard, barrel, curvedMag, grip);
    if (!hasCustomStock) {
      const sliderRodL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 8), darkMetalMat);
      sliderRodL.rotation.x = Math.PI / 2;
      sliderRodL.position.set(-0.022, 0, 0.22);
      const sliderRodR = sliderRodL.clone();
      sliderRodR.position.set(0.022, 0, 0.22);
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.028), polymerMat);
      butt.position.set(0, -0.01, 0.33);
      group.add(sliderRodL, sliderRodR, butt);
    }
  } else if (spec.id === 'vector45') {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.34), primaryMat);
    const recoilHousing = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.12), secondaryMat);
    recoilHousing.position.set(0, -0.055, -0.11);
    const stickMag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.048), polymerMat);
    stickMag.position.set(0, -0.14, -0.11);
    stickMag.rotation.x = 0.18;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 14), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.24);
    group.add(upper, recoilHousing, stickMag, barrel);
    if (!hasCustomStock) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.085, 0.2), polymerMat);
      stock.position.set(0, -0.01, 0.24);
      group.add(stock);
    }
  } else if (spec.id === 'm249') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.4), primaryMat);
    const feedTray = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.026, 0.18), secondaryMat);
    feedTray.position.set(0, 0.052, 0.0);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.32), darkMetalMat);
    shroud.position.set(0, 0.005, -0.34);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 16), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.008, -0.54);
    const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.12), secondaryMat);
    boxMag.position.set(-0.02, -0.11, -0.08);
    group.add(receiver, feedTray, shroud, barrel, boxMag);
    if (!hasCustomStock) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.24), polymerMat);
      stock.position.set(0, -0.015, 0.28);
      group.add(stock);
    }
  } else if (spec.id === 'intervention') {
    // CoD MW2 Intervention / MSR .338 tactical bolt-action chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.082, 0.48), primaryMat);
    chassis.position.set(0, 0.006, -0.06);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.46), darkMetalMat);
    rail.position.set(0, 0.05, -0.06);
    const flutedBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.56, 16), darkMetalMat);
    flutedBarrel.rotation.x = Math.PI / 2;
    flutedBarrel.position.set(0, 0.012, -0.5);
    const boltHandle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.014), secondaryMat);
    boltHandle.position.set(0.038, 0.018, 0.06);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.095), secondaryMat);
    mag.position.set(0, -0.085, -0.05);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.052), polymerMat);
    grip.position.set(0, -0.075, 0.11);
    grip.rotation.x = -0.25;
    group.add(chassis, rail, flutedBarrel, boltHandle, mag, grip);
    if (!hasCustomStock) {
      const skeletalRail = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.034, 0.28), darkMetalMat);
      skeletalRail.position.set(0, 0.005, 0.28);
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.115, 0.045), polymerMat);
      butt.position.set(0, -0.02, 0.4);
      group.add(skeletalRail, butt);
    }
  } else if (spec.id === 'kar98k') {
    const bodyWood = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.56), woodMat);
    bodyWood.position.set(0, -0.004, -0.14);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.044, 0.28), darkMetalMat);
    receiver.position.set(0, 0.026, -0.04);
    const longBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.52, 16), darkMetalMat);
    longBarrel.rotation.x = Math.PI / 2;
    longBarrel.position.set(0, 0.01, -0.44);
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), secondaryMat);
    boltKnob.position.set(0.036, 0.024, 0.04);
    group.add(bodyWood, receiver, longBarrel, boltKnob);
    if (!hasCustomStock) {
      const woodStock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.098, 0.28), woodMat);
      woodStock.position.set(0, -0.026, 0.25);
      woodStock.rotation.x = 0.08;
      group.add(woodStock);
    }
  } else if (spec.id === 'g17') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.048, 0.24), primaryMat);
    slide.position.set(0, 0.02, -0.04);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.024, 0.22), polymerMat);
    frame.position.set(0, -0.012, -0.03);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.125, 0.06), polymerMat);
    grip.position.set(0, -0.062, 0.04);
    grip.rotation.x = -0.22;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 12), secondaryMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.165);
    group.add(slide, frame, grip, barrel);
  } else {
    // deagle .50
    const barrelShroud = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.054, 0.3), primaryMat);
    barrelShroud.position.set(0, 0.022, -0.07);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.012, 0.28), secondaryMat);
    rib.position.set(0, 0.05, -0.07);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.03, 0.23), darkMetalMat);
    frame.position.set(0, -0.015, -0.02);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.135, 0.066), polymerMat);
    grip.position.set(0, -0.068, 0.045);
    grip.rotation.x = -0.2;
    group.add(barrelShroud, rib, frame, grip);
  }

  attachOpticToWeapon(group, norm.optic, spec.opticMount, secondaryMat, darkMetalMat);
  const barrelOffset = attachBarrelExtension(
    group,
    norm.barrel,
    spec.muzzleMount,
    darkMetalMat,
    secondaryMat,
  );
  const shiftedMuzzleMount = {
    x: spec.muzzleMount.x,
    y: spec.muzzleMount.y,
    z: spec.muzzleMount.z - barrelOffset,
  };
  const muzzle = attachMuzzleToWeapon(group, norm.muzzle, shiftedMuzzleMount, darkMetalMat, secondaryMat);
  attachUnderbarrelToWeapon(group, norm.underbarrel, spec.underbarrelMount, polymerMat, darkMetalMat, secondaryMat);
  attachMagazineVariant(group, norm.magazine, spec.magMount, polymerMat, darkMetalMat);
  attachLaserToWeapon(group, norm.laser, spec.laserMount, darkMetalMat, secondaryMat);
  attachStockVariant(group, norm.stock, spec.stockMount, primaryMat, polymerMat, darkMetalMat);

  return { group, muzzle };
}

export function getFinishById(id: PaintId): PaintFinish {
  return PAINT_FINISHES.find((p) => p.id === id) ?? PAINT_FINISHES[0];
}

function createLimbSegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radiusStart: number,
  radiusEnd: number,
  mat: THREE.Material,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = Math.max(0.02, dir.length());
  const geo = new THREE.CylinderGeometry(radiusEnd, radiusStart, len, 12);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.lookAt(end);
  return mesh;
}

export function buildFirstPersonHandsRig(
  rawCustom: AvatarCustomization,
  category: WeaponCategory,
): THREE.Group {
  const custom = sanitizeAvatarCustomization(rawCustom);
  const spec = getAvatarBaseSpecById(custom.avatarId);
  const rig = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinHex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: spec.uniformHex,
    roughness: 0.62,
    metalness: 0.18,
  });
  const cuffDarkMat = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    roughness: 0.55,
    metalness: 0.35,
  });

  const glovePalette: Record<typeof custom.gloves, { main: number; armor: number }> = {
    tactical_black: { main: 0x181e29, armor: 0x0b0e14 },
    fingerless_tan: { main: 0x9b825d, armor: 0x3b3124 },
    armored_olive: { main: 0x45543c, armor: 0x1e251a },
  };
  const gColors = glovePalette[custom.gloves];
  const gloveMat = new THREE.MeshStandardMaterial({
    color: gColors.main,
    roughness: 0.64,
    metalness: 0.22,
  });
  const gloveArmorMat = new THREE.MeshStandardMaterial({
    color: gColors.armor,
    roughness: 0.34,
    metalness: 0.68,
  });
  const fingerMat = custom.gloves === 'fingerless_tan' ? skinMat : gloveMat;
  const isPistol = category === 'pistol';

  // Right Hand & Forearm (Grip & Trigger)
  const rightArm = new THREE.Group();
  const gripZ = isPistol ? 0.044 : 0.088;
  const gripY = isPistol ? -0.068 : -0.072;

  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.068), gloveMat);
  rPalm.position.set(0.008, gripY, gripZ);

  const rKnuckles = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.058, 0.048), gloveArmorMat);
  rKnuckles.position.set(0.032, gripY + 0.008, gripZ - 0.004);

  const rFingers = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.052, 0.026), fingerMat);
  rFingers.position.set(-0.006, gripY - 0.006, gripZ - 0.034);

  const rThumb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.044), fingerMat);
  rThumb.position.set(-0.022, gripY + 0.028, gripZ - 0.008);
  rThumb.rotation.x = 0.28;

  const rWristEnd = new THREE.Vector3(0.012, gripY - 0.008, gripZ + 0.03);
  const rCuffJoint = new THREE.Vector3(0.036, gripY - 0.032, gripZ + 0.095);
  const rElbow = new THREE.Vector3(0.14, gripY - 0.14, gripZ + 0.36);

  const rWristSeg = createLimbSegment(rCuffJoint, rWristEnd, 0.028, 0.025, skinMat);
  const rWatch = createLimbSegment(
    rCuffJoint.clone().lerp(rWristEnd, 0.35),
    rCuffJoint.clone().lerp(rWristEnd, 0.68),
    0.032,
    0.031,
    cuffDarkMat,
  );
  const rSleeveSeg = createLimbSegment(rElbow, rCuffJoint, 0.044, 0.033, sleeveMat);

  rightArm.add(rPalm, rKnuckles, rFingers, rThumb, rWristSeg, rWatch, rSleeveSeg);

  // Left Support Hand & Forearm
  const leftArm = new THREE.Group();
  if (isPistol) {
    const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.064, 0.066), gloveMat);
    lPalm.position.set(-0.022, gripY - 0.01, gripZ - 0.004);

    const lKnuckles = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.052, 0.046), gloveArmorMat);
    lKnuckles.position.set(-0.044, gripY - 0.006, gripZ - 0.01);

    const lFingers = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.022), fingerMat);
    lFingers.position.set(0.002, gripY - 0.014, gripZ - 0.042);

    const lWristEnd = new THREE.Vector3(-0.028, gripY - 0.015, gripZ + 0.025);
    const lCuffJoint = new THREE.Vector3(-0.068, gripY - 0.045, gripZ + 0.095);
    const lElbow = new THREE.Vector3(-0.185, gripY - 0.145, gripZ + 0.36);

    const lWristSeg = createLimbSegment(lCuffJoint, lWristEnd, 0.027, 0.024, skinMat);
    const lCuffBand = createLimbSegment(
      lCuffJoint.clone().lerp(lWristEnd, 0.15),
      lCuffJoint.clone().lerp(lWristEnd, 0.38),
      0.031,
      0.029,
      cuffDarkMat,
    );
    const lSleeveSeg = createLimbSegment(lElbow, lCuffJoint, 0.043, 0.032, sleeveMat);

    leftArm.add(lPalm, lKnuckles, lFingers, lWristSeg, lCuffBand, lSleeveSeg);
  } else {
    // Support hand cradling forward handguard below optic line
    const handZ = category === 'mg' ? -0.25 : -0.21;
    const handY = -0.034;

    const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.032, 0.078), gloveMat);
    lPalm.position.set(-0.012, handY, handZ);

    const lSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.072), gloveArmorMat);
    lSideWall.position.set(-0.038, handY + 0.012, handZ);

    const lFingers = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.064), fingerMat);
    lFingers.position.set(0.02, handY + 0.01, handZ - 0.002);

    const lThumb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.048), fingerMat);
    lThumb.position.set(-0.038, handY + 0.028, handZ - 0.016);
    lThumb.rotation.x = 0.15;

    const lWristEnd = new THREE.Vector3(-0.026, handY - 0.004, handZ + 0.035);
    const lCuffJoint = new THREE.Vector3(-0.062, handY - 0.034, handZ + 0.105);
    const lElbow = new THREE.Vector3(-0.22, handY - 0.175, handZ + 0.42);

    const lWristSeg = createLimbSegment(lCuffJoint, lWristEnd, 0.028, 0.025, skinMat);
    const lCuffBand = createLimbSegment(
      lCuffJoint.clone().lerp(lWristEnd, 0.12),
      lCuffJoint.clone().lerp(lWristEnd, 0.34),
      0.032,
      0.03,
      cuffDarkMat,
    );
    const lSleeveSeg = createLimbSegment(lElbow, lCuffJoint, 0.045, 0.033, sleeveMat);

    leftArm.add(lPalm, lSideWall, lFingers, lThumb, lWristSeg, lCuffBand, lSleeveSeg);
  }

  rig.add(rightArm, leftArm);
  rig.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });
  return rig;
}

export interface RemotePlayerUserData {
  playerId: string;
  isHead: boolean;
}

export interface OperatorAvatarBuild {
  root: THREE.Group;
  legLeft: THREE.Group;
  legRight: THREE.Group;
  upperBody: THREE.Group;
  weaponMount: THREE.Group;
  hitMeshes: THREE.Mesh[];
  torsoMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
}

export function buildOperatorAvatarModel(
  rawCustom: AvatarCustomization,
  accentColor: string,
  castShadow: boolean,
  hitPlayerId?: string,
): OperatorAvatarBuild {
  const custom = sanitizeAvatarCustomization(rawCustom);
  const spec = getAvatarBaseSpecById(custom.avatarId);
  const root = new THREE.Group();
  root.scale.setScalar(spec.heightScale);

  const hitMeshes: THREE.Mesh[] = [];
  const tagHit = (mesh: THREE.Mesh, isHead: boolean): void => {
    if (hitPlayerId) {
      mesh.userData = { playerId: hitPlayerId, isHead } satisfies RemotePlayerUserData;
    }
    hitMeshes.push(mesh);
  };

  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinHex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairHex,
    roughness: 0.85,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: spec.eyeHex });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: spec.pantsHex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    color: spec.uniformHex,
    roughness: 0.58,
    metalness: 0.22,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x263144,
    roughness: 0.42,
    metalness: 0.45,
  });
  const darkGearMat = new THREE.MeshStandardMaterial({
    color: 0x161d29,
    roughness: 0.56,
    metalness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.55,
  });

  // Footwear materials
  const bootColors: Record<typeof custom.footwear, { main: number; sole: number; rough: number }> = {
    combat_boots: { main: 0x111827, sole: 0x090d14, rough: 0.5 },
    desert_boots: { main: 0xa48861, sole: 0x2a241d, rough: 0.78 },
    sneaker_tac: { main: 0x273447, sole: 0xd1d5db, rough: 0.62 },
  };
  const bootCfg = bootColors[custom.footwear];
  const bootMainMat = new THREE.MeshStandardMaterial({
    color: bootCfg.main,
    roughness: bootCfg.rough,
    metalness: 0.2,
  });
  const bootSoleMat = new THREE.MeshStandardMaterial({
    color: bootCfg.sole,
    roughness: 0.85,
    metalness: 0.1,
  });

  // Glove materials
  const gloveColors: Record<typeof custom.gloves, { main: number; armor: number }> = {
    tactical_black: { main: 0x171c26, armor: 0x0b0e14 },
    fingerless_tan: { main: 0x9b825d, armor: 0x3b3124 },
    armored_olive: { main: 0x45543c, armor: 0x1e251a },
  };
  const gloveCfg = gloveColors[custom.gloves];
  const gloveMat = new THREE.MeshStandardMaterial({
    color: gloveCfg.main,
    roughness: 0.65,
    metalness: 0.22,
  });
  const gloveArmorMat = new THREE.MeshStandardMaterial({
    color: gloveCfg.armor,
    roughness: 0.35,
    metalness: 0.65,
  });

  // Legs + Footwear
  const legSpread = 0.125 * spec.hipScale;
  const legW = spec.gender === 'female' ? 0.155 : 0.18;
  const buildLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.88, 0);

    const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(legW, 0.42, 0.19), pantsMat);
    upperLeg.position.y = -0.21;
    upperLeg.castShadow = castShadow;
    tagHit(upperLeg, false);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(legW * 0.92, 0.11, 0.05), darkGearMat);
    kneePad.position.set(0, -0.43, -0.095);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(legW * 0.92, 0.3, 0.175), pantsMat);
    shin.position.y = -0.56;
    shin.castShadow = castShadow;
    tagHit(shin, false);

    // Footwear assembly sitting flush at y = -0.88 (world y = 0)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.78, -0.02);

    if (custom.footwear === 'sneaker_tac') {
      const upperShoe = new THREE.Mesh(new THREE.BoxGeometry(legW * 0.96, 0.11, 0.25), bootMainMat);
      upperShoe.position.y = -0.015;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(legW * 1.0, 0.045, 0.26), bootSoleMat);
      sole.position.y = -0.075;
      const toeCap = new THREE.Mesh(new THREE.BoxGeometry(legW * 0.94, 0.06, 0.06), bootSoleMat);
      toeCap.position.set(0, -0.04, -0.11);
      shoeGroup.add(upperShoe, sole, toeCap);
    } else {
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(legW * 1.04, 0.13, 0.19), bootMainMat);
      cuff.position.set(0, 0.04, 0.015);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(legW * 1.02, 0.11, 0.26), bootMainMat);
      foot.position.set(0, -0.03, -0.02);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(legW * 1.06, 0.04, 0.27), bootSoleMat);
      sole.position.set(0, -0.08, -0.02);
      shoeGroup.add(cuff, foot, sole);
    }

    leg.add(upperLeg, kneePad, shin, shoeGroup);
    return leg;
  };

  const legLeft = buildLeg(-legSpread);
  const legRight = buildLeg(legSpread);
  root.add(legLeft, legRight);

  // Upper body
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.88, 0);
  root.add(upperBody);

  const chestW = 0.42 * spec.shoulderScale;
  const waistW = 0.36 * spec.waistScale;
  const lowerTorso = new THREE.Mesh(new THREE.BoxGeometry(waistW, 0.28, 0.23), torsoMat);
  lowerTorso.position.y = 0.14;
  lowerTorso.castShadow = castShadow;
  tagHit(lowerTorso, false);

  const upperTorso = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.34, 0.25), torsoMat);
  upperTorso.position.y = 0.43;
  upperTorso.castShadow = castShadow;
  tagHit(upperTorso, false);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), skinMat);
  neck.position.y = 0.63;
  upperBody.add(lowerTorso, upperTorso, neck);

  // Belt & holster detail
  const belt = new THREE.Mesh(new THREE.BoxGeometry(waistW + 0.03, 0.07, 0.26), darkGearMat);
  belt.position.y = 0.04;
  upperBody.add(belt);

  // Tactical Vest Variants
  const vestBaseColors: Record<typeof custom.vest, number> = {
    light_rig: 0x263142,
    plate_carrier: 0x1e293b,
    juggernaut: 0x353c47,
  };
  const vestMat = new THREE.MeshStandardMaterial({
    color: vestBaseColors[custom.vest],
    roughness: 0.64,
    metalness: 0.28,
  });

  if (custom.vest === 'light_rig') {
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.88, 0.24, 0.275), vestMat);
    chestBand.position.set(0, 0.29, 0);
    tagHit(chestBand, false);
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.26), vestMat);
    strapL.position.set(-chestW * 0.26, 0.45, 0);
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.26), vestMat);
    strapR.position.set(chestW * 0.26, 0.45, 0);
    const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.06), darkGearMat);
    pouchL.position.set(-0.08, 0.23, -0.15);
    const pouchR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.06), darkGearMat);
    pouchR.position.set(0.08, 0.23, -0.15);
    upperBody.add(chestBand, strapL, strapR, pouchL, pouchR);
  } else if (custom.vest === 'plate_carrier') {
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.92, 0.42, 0.29), vestMat);
    carrier.position.set(0, 0.36, 0);
    carrier.castShadow = castShadow;
    tagHit(carrier, false);

    const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), darkGearMat);
    backPack.position.set(0, 0.36, 0.19);
    backPack.castShadow = castShadow;

    for (const px of [-0.1, 0, 0.1]) {
      const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.055), darkGearMat);
      magPouch.position.set(px, 0.25, -0.165);
      upperBody.add(magPouch);
    }
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.02), accentMat);
    patch.position.set(0, 0.44, -0.15);
    upperBody.add(carrier, backPack, patch);
  } else {
    // Juggernaut / Colete Blindado
    const armorChest = new THREE.Mesh(new THREE.BoxGeometry(chestW * 1.04, 0.48, 0.33), vestMat);
    armorChest.position.set(0, 0.37, 0);
    armorChest.castShadow = castShadow;
    tagHit(armorChest, false);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.11, 14), darkGearMat);
    collar.position.set(0, 0.62, 0.01);

    const groinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.06), vestMat);
    groinGuard.position.set(0, 0.08, -0.15);

    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), darkGearMat);
    backPlate.position.set(0, 0.37, 0.2);

    const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.24), vestMat);
    pauldronL.position.set(-(chestW * 0.5 + 0.05), 0.49, 0);
    const pauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.24), vestMat);
    pauldronR.position.set(chestW * 0.5 + 0.05, 0.49, 0);

    upperBody.add(armorChest, collar, groinGuard, backPlate, pauldronL, pauldronR);
  }

  // Arms + Gloves
  const armOffset = chestW * 0.5 + 0.055;
  const armThick = spec.gender === 'female' ? 0.105 : 0.125;
  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * armOffset, 0.54, 0);

    const shoulderPatch = new THREE.Mesh(new THREE.BoxGeometry(armThick + 0.015, 0.13, 0.15), accentMat);
    shoulderPatch.position.y = -0.04;

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(armThick, 0.26, armThick + 0.01), torsoMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = castShadow;

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.92, 0.22, armThick * 0.95), skinMat);
    forearm.position.set(0, -0.35, -0.05);
    forearm.rotation.x = 0.35;

    // Glove + hand at end of forearm
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.45, -0.11);

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.95, 0.06, armThick * 0.95), gloveArmorMat);
    cuff.position.y = 0.04;

    const palm = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.9, 0.1, 0.11), gloveMat);
    palm.position.y = -0.025;

    const knuckles = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.94, 0.035, 0.045), gloveArmorMat);
    knuckles.position.set(0, -0.02, -0.045);

    handGroup.add(cuff, palm, knuckles);
    if (custom.gloves === 'fingerless_tan') {
      const fingers = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.82, 0.045, 0.09), skinMat);
      fingers.position.y = -0.085;
      handGroup.add(fingers);
    } else {
      const fingers = new THREE.Mesh(new THREE.BoxGeometry(armThick * 0.84, 0.045, 0.09), gloveMat);
      fingers.position.y = -0.085;
      handGroup.add(fingers);
    }

    arm.add(shoulderPatch, upperArm, forearm, handGroup);
    return arm;
  };

  const armLeft = buildArm(-1);
  const armRight = buildArm(1);
  // Subtle tactical ready stance rotation
  armLeft.rotation.x = 0.34;
  armLeft.rotation.z = -0.06;
  armRight.rotation.x = 0.85;
  armRight.rotation.z = 0.03;
  upperBody.add(armLeft, armRight);

  // Head + Facial features + Hair
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.8, 0);
  upperBody.add(headPivot);

  const headW = spec.gender === 'female' ? 0.225 : 0.245;
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(headW, 0.255, 0.245), skinMat);
  headMesh.castShadow = castShadow;
  tagHit(headMesh, true);
  headPivot.add(headMesh);

  // Eyes (visible unless masked with visor/shades)
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.02), eyeMat);
  eyeL.position.set(-0.048, 0.02, -0.123);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.02), eyeMat);
  eyeR.position.set(0.048, 0.02, -0.123);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(headW * 0.72, 0.018, 0.02), hairMat);
  brow.position.set(0, 0.052, -0.123);
  headPivot.add(eyeL, eyeR, brow);

  // Hair (depends on headwear coverage)
  const fullHelmetCoversTop =
    custom.headwear === 'helmet_tactical' || custom.headwear === 'helmet_riot';
  if (!fullHelmetCoversTop) {
    if (custom.headwear === 'none') {
      const topHair = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.018, 0.065, 0.26), hairMat);
      topHair.position.set(0, 0.12, 0.005);
      headPivot.add(topHair);
    }
    if (spec.hairStyle === 'crew' || spec.hairStyle === 'fade') {
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.012, 0.14, 0.045), hairMat);
      backHair.position.set(0, 0.055, 0.12);
      headPivot.add(backHair);
    } else if (spec.hairStyle === 'ponytail') {
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.16), hairMat);
      sideL.position.set(-headW * 0.52, 0.04, 0.03);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.16), hairMat);
      sideR.position.set(headW * 0.52, 0.04, 0.03);
      const ponytail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), hairMat);
      ponytail.position.set(0, -0.02, 0.165);
      ponytail.rotation.x = 0.25;
      headPivot.add(sideL, sideR, ponytail);
    } else if (spec.hairStyle === 'bob') {
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.2), hairMat);
      sideL.position.set(-headW * 0.53, -0.01, 0.02);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.2), hairMat);
      sideR.position.set(headW * 0.53, -0.01, 0.02);
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.03, 0.2, 0.055), hairMat);
      backHair.position.set(0, 0.0, 0.125);
      headPivot.add(sideL, sideR, backHair);
    }
  }

  // Headwear (Helmets, Bandana, Unisex Cap)
  if (custom.headwear === 'helmet_tactical') {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.055, 0.14, 0.295), headMat);
    shell.position.set(0, 0.1, 0.008);
    shell.castShadow = castShadow;
    tagHit(shell, true);

    const dome = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.02, 0.045, 0.24), headMat);
    dome.position.set(0, 0.17, 0.008);

    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.17), darkGearMat);
    railL.position.set(-(headW * 0.5 + 0.032), 0.08, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.17), darkGearMat);
    railR.position.set(headW * 0.5 + 0.032, 0.08, 0);

    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.03), darkGearMat);
    nvgMount.position.set(0, 0.11, -0.15);

    headPivot.add(shell, dome, railL, railR, nvgMount);
  } else if (custom.headwear === 'helmet_riot') {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.07, 0.18, 0.315), darkGearMat);
    shell.position.set(0, 0.09, 0.012);
    shell.castShadow = castShadow;
    tagHit(shell, true);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.035, 0.05, 0.26), headMat);
    crown.position.set(0, 0.185, 0.01);

    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.15), headMat);
    earL.position.set(-(headW * 0.5 + 0.035), 0.02, 0.02);
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.15), headMat);
    earR.position.set(headW * 0.5 + 0.035, 0.02, 0.02);

    const nape = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.05, 0.11, 0.04), darkGearMat);
    nape.position.set(0, -0.02, 0.155);

    headPivot.add(shell, crown, earL, earR, nape);
  } else if (custom.headwear === 'bandana') {
    const bandanaMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.78,
      metalness: 0.05,
    });
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.03, 0.068, 0.275), bandanaMat);
    wrap.position.set(0, 0.088, 0.004);
    tagHit(wrap, true);

    const crownCloth = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.02, 0.04, 0.255), bandanaMat);
    crownCloth.position.set(0, 0.13, 0.006);

    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), bandanaMat);
    knot.position.set(0, 0.08, 0.145);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.02), bandanaMat);
    tailL.position.set(-0.025, 0.015, 0.165);
    tailL.rotation.set(0.25, 0, -0.2);

    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.02), bandanaMat);
    tailR.position.set(0.025, 0.025, 0.165);
    tailR.rotation.set(0.3, 0, 0.22);

    headPivot.add(wrap, crownCloth, knot, tailL, tailR);
  } else if (custom.headwear === 'unisex_cap') {
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.72,
      metalness: 0.12,
    });
    const capCrown = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.032, 0.115, 0.275), capMat);
    capCrown.position.set(0, 0.115, 0.005);
    capCrown.castShadow = castShadow;
    tagHit(capCrown, true);

    const capTop = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.01, 0.03, 0.23), capMat);
    capTop.position.set(0, 0.175, 0.005);

    const capButton = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.015, 8), darkGearMat);
    capButton.position.set(0, 0.193, 0.005);

    // Structured curved-feel visor brim facing forward (-Z)
    const brim = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.025, 0.02, 0.155), capMat);
    brim.position.set(0, 0.068, -0.18);
    brim.rotation.x = 0.14;

    const frontPatch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.015), accentMat);
    frontPatch.position.set(0, 0.118, -0.136);

    headPivot.add(capCrown, capTop, capButton, brim, frontPatch);
  }

  // Eyewear (Óculos)
  if (custom.eyewear === 'tactical_goggles') {
    const goggleFrameMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.45,
      metalness: 0.4,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.8,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.026, 0.068, 0.04), goggleFrameMat);
    frame.position.set(0, 0.025, -0.128);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(headW - 0.01, 0.048, 0.015), lensMat);
    lens.position.set(0, 0.025, -0.145);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.04, 0.03, 0.255), darkGearMat);
    strap.position.set(0, 0.028, 0.01);
    headPivot.add(frame, lens, strap);
  } else if (custom.eyewear === 'aviator_shades') {
    const shadeLensMat = new THREE.MeshStandardMaterial({
      color: 0x090d14,
      roughness: 0.08,
      metalness: 0.92,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.85,
    });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.044, 0.016), shadeLensMat);
    lensL.position.set(-0.05, 0.022, -0.132);
    const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.044, 0.016), shadeLensMat);
    lensR.position.set(0.05, 0.022, -0.132);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.015), frameMat);
    bridge.position.set(0, 0.03, -0.133);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), frameMat);
    armL.position.set(-(headW * 0.5 + 0.008), 0.028, -0.05);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), frameMat);
    armR.position.set(headW * 0.5 + 0.008, 0.028, -0.05);
    headPivot.add(lensL, lensR, bridge, armL, armR);
  } else if (custom.eyewear === 'nvg_visor') {
    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.05), darkGearMat);
    nvgMount.position.set(0, 0.055, -0.14);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
    for (const nx of [-0.046, 0.046]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.075, 10), darkGearMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(nx, 0.028, -0.165);
      const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10), glowMat);
      optic.rotation.x = Math.PI / 2;
      optic.position.set(nx, 0.028, -0.204);
      headPivot.add(tube, optic);
    }
    headPivot.add(nvgMount);
  }

  // Mask (Máscara)
  if (custom.mask === 'balaclava') {
    const maskMat = new THREE.MeshStandardMaterial({
      color: 0x151c28,
      roughness: 0.82,
      metalness: 0.06,
    });
    const lowerWrap = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.022, 0.135, 0.265), maskMat);
    lowerWrap.position.set(0, -0.068, -0.004);
    tagHit(lowerWrap, true);
    headPivot.add(lowerWrap);
  } else if (custom.mask === 'half_skull') {
    const maskMat = new THREE.MeshStandardMaterial({
      color: 0x11151d,
      roughness: 0.52,
      metalness: 0.25,
    });
    const skullWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.1,
    });
    const jawShell = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.024, 0.12, 0.265), maskMat);
    jawShell.position.set(0, -0.072, -0.006);
    tagHit(jawShell, true);
    const teethRow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.016), skullWhiteMat);
    teethRow.position.set(0, -0.075, -0.136);
    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.02), skullWhiteMat);
    noseBridge.position.set(0, -0.032, -0.136);
    headPivot.add(jawShell, teethRow, noseBridge);
  } else if (custom.mask === 'respirator') {
    const maskBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.075), darkGearMat);
    maskBody.position.set(0, -0.062, -0.135);
    const canMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.4,
      metalness: 0.65,
    });
    const filterL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 10), canMat);
    filterL.rotation.z = Math.PI / 2;
    filterL.rotation.y = 0.45;
    filterL.position.set(-0.085, -0.07, -0.145);
    const filterR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 10), canMat);
    filterR.rotation.z = Math.PI / 2;
    filterR.rotation.y = -0.45;
    filterR.position.set(0.085, -0.07, -0.145);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(headW + 0.025, 0.03, 0.255), darkGearMat);
    strap.position.set(0, -0.06, 0.005);
    headPivot.add(maskBody, filterL, filterR, strap);
  }

  const weaponMount = new THREE.Group();
  weaponMount.position.set(armOffset, 0.31, -0.36);
  upperBody.add(weaponMount);

  return {
    root,
    legLeft,
    legRight,
    upperBody,
    weaponMount,
    hitMeshes,
    torsoMat,
    headMat,
  };
}

export class RemotePlayerAvatar {
  public readonly id: string;
  public readonly group: THREE.Group;
  public readonly hitMeshes: THREE.Mesh[] = [];
  public readonly muzzleAnchor: THREE.Object3D;

  private readonly targetPos = new THREE.Vector3();
  private targetYaw = 0;
  private targetPitch = 0;
  private targetIsMoving = false;
  private targetIsAiming = false;
  private walkCycle = 0;
  private hitFlashTimer = 0;
  private readonly castShadow: boolean;
  private accentColor = '#00ff88';

  private currentAvatarKey = '';
  private currentWeaponKey = '';
  private currentHp = -1;
  private currentName = '';

  private readonly bodyMount: THREE.Group;
  private legLeft: THREE.Group | null = null;
  private legRight: THREE.Group | null = null;
  private weaponMount: THREE.Group | null = null;
  private torsoMat: THREE.MeshStandardMaterial | null = null;
  private headMat: THREE.MeshStandardMaterial | null = null;

  private readonly nametagCanvas: HTMLCanvasElement;
  private readonly nametagTexture: THREE.CanvasTexture;
  private readonly nametagSprite: THREE.Sprite;

  constructor(
    snapshot: MultiplayerPlayerSnapshot,
    scene: THREE.Scene,
    contactShadowTexture: THREE.Texture,
    camoTextures: Map<PaintId, THREE.CanvasTexture>,
    castShadow: boolean,
  ) {
    this.id = snapshot.id;
    this.castShadow = castShadow;
    this.accentColor = snapshot.accentColor;
    this.group = new THREE.Group();
    this.targetPos.set(snapshot.x, snapshot.y - 1.75, snapshot.z);
    this.group.position.copy(this.targetPos);
    this.group.rotation.y = snapshot.yaw;

    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 24),
      new THREE.MeshBasicMaterial({
        map: contactShadowTexture,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    this.group.add(shadowDisc);

    this.bodyMount = new THREE.Group();
    this.group.add(this.bodyMount);

    this.muzzleAnchor = new THREE.Object3D();
    this.muzzleAnchor.position.set(0.24, 1.32, -0.78);
    this.group.add(this.muzzleAnchor);

    this.nametagCanvas = document.createElement('canvas');
    this.nametagCanvas.width = 256;
    this.nametagCanvas.height = 64;
    this.nametagTexture = new THREE.CanvasTexture(this.nametagCanvas);
    this.nametagTexture.colorSpace = THREE.SRGBColorSpace;
    const spriteMat = new THREE.SpriteMaterial({
      map: this.nametagTexture,
      transparent: true,
      depthTest: false,
    });
    this.nametagSprite = new THREE.Sprite(spriteMat);
    this.nametagSprite.position.set(0, 2.15, 0);
    this.nametagSprite.scale.set(1.35, 0.34, 1);
    this.group.add(this.nametagSprite);

    scene.add(this.group);
    this.syncSnapshot(snapshot, camoTextures, true);
  }

  public syncSnapshot(
    snapshot: MultiplayerPlayerSnapshot,
    camoTextures: Map<PaintId, THREE.CanvasTexture>,
    immediate = false,
  ): void {
    this.targetPos.set(snapshot.x, snapshot.y - 1.75, snapshot.z);
    this.targetYaw = snapshot.yaw;
    this.targetPitch = snapshot.pitch;
    this.targetIsMoving = snapshot.isMoving;
    this.targetIsAiming = snapshot.isAiming;
    this.group.visible = snapshot.alive;
    this.accentColor = snapshot.accentColor;

    if (immediate) {
      this.group.position.copy(this.targetPos);
      this.group.rotation.y = this.targetYaw;
    }

    const av = sanitizeAvatarCustomization(snapshot.avatar);
    const avatarKey = `${av.avatarId}:${av.headwear}:${av.mask}:${av.eyewear}:${av.vest}:${av.gloves}:${av.footwear}`;
    const avatarChanged = avatarKey !== this.currentAvatarKey;
    if (avatarChanged) {
      this.currentAvatarKey = avatarKey;
      this.rebuildBodyMesh(av);
      this.currentWeaponKey = '';
    }

    const c = normalizeWeaponCustomization(snapshot.customization);
    const weaponKey = `${snapshot.weaponId}:${c.optic}:${c.barrel}:${c.muzzle}:${c.underbarrel}:${c.magazine}:${c.laser}:${c.stock}:${c.paint}`;
    if (weaponKey !== this.currentWeaponKey) {
      this.currentWeaponKey = weaponKey;
      this.rebuildWeaponMesh(snapshot.weaponId, c, camoTextures);
    }

    if (snapshot.hp !== this.currentHp || snapshot.name !== this.currentName) {
      this.currentHp = snapshot.hp;
      this.currentName = snapshot.name;
      drawPlayerNametagCanvas(
        this.nametagCanvas,
        snapshot.name,
        snapshot.accentColor,
        snapshot.hp / Math.max(1, snapshot.maxHp),
      );
      this.nametagTexture.needsUpdate = true;
    }
  }

  private rebuildBodyMesh(avatar: AvatarCustomization): void {
    this.bodyMount.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) mat.dispose();
      }
    });
    this.bodyMount.clear();
    this.hitMeshes.length = 0;

    const built = buildOperatorAvatarModel(avatar, this.accentColor, this.castShadow, this.id);
    this.bodyMount.add(built.root);
    this.legLeft = built.legLeft;
    this.legRight = built.legRight;
    this.weaponMount = built.weaponMount;
    this.torsoMat = built.torsoMat;
    this.headMat = built.headMat;
    this.hitMeshes.push(...built.hitMeshes);
  }

  private rebuildWeaponMesh(
    weaponId: string,
    custom: WeaponCustomization,
    camoTextures: Map<PaintId, THREE.CanvasTexture>,
  ): void {
    if (!this.weaponMount) return;
    this.weaponMount.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) mat.dispose();
      }
    });
    this.weaponMount.clear();

    const spec = getWeaponSpecById(weaponId);
    const camoTex = camoTextures.get(custom.paint) ?? null;
    const built = buildWeaponModel(spec, custom, camoTex);
    built.group.scale.setScalar(0.84);
    this.weaponMount.add(built.group);
  }

  public triggerHitFlash(): void {
    this.torsoMat?.emissive.setHex(0xffffff);
    this.headMat?.emissive.setHex(0xffffff);
    this.hitFlashTimer = 0.08;
  }

  public update(dt: number): void {
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      if (this.hitFlashTimer <= 0) {
        this.torsoMat?.emissive.setHex(0x000000);
        this.headMat?.emissive.setHex(0x000000);
      }
    }

    if (!this.group.visible) return;

    const alpha = 1 - Math.exp(-16 * dt);
    this.group.position.lerp(this.targetPos, alpha);

    let angleDiff = this.targetYaw - this.group.rotation.y;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.group.rotation.y += angleDiff * alpha;

    if (this.weaponMount) {
      this.weaponMount.rotation.x = THREE.MathUtils.damp(
        this.weaponMount.rotation.x,
        this.targetPitch * 0.75,
        14,
        dt,
      );
      this.weaponMount.position.x = THREE.MathUtils.damp(
        this.weaponMount.position.x,
        this.targetIsAiming ? 0.16 : 0.24,
        12,
        dt,
      );
    }

    if (this.legLeft && this.legRight) {
      if (this.targetIsMoving) {
        this.walkCycle += dt * 11;
        const swing = Math.sin(this.walkCycle) * 0.45;
        this.legLeft.rotation.x = swing;
        this.legRight.rotation.x = -swing;
      } else {
        this.legLeft.rotation.x = THREE.MathUtils.damp(this.legLeft.rotation.x, 0, 12, dt);
        this.legRight.rotation.x = THREE.MathUtils.damp(this.legRight.rotation.x, 0, 12, dt);
      }
    }
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) mat.dispose();
      }
    });
    this.nametagTexture.dispose();
  }
}
