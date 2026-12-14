export type CameraPerspectiveMode = 'first_person' | 'third_person';
export type ThirdPersonShoulder = 'right' | 'left';
export type GraphicsQualityPreset = 'high' | 'balanced' | 'performance';

export interface GameSettings {
  mouseSensitivity: number;
  adsSensitivity: number;
  invertY: boolean;
  cameraMode: CameraPerspectiveMode;
  fov: number;
  thirdPersonDistance: number;
  thirdPersonShoulder: ThirdPersonShoulder;
  showFirstPersonHands: boolean;
  graphicsQuality: GraphicsQualityPreset;
  cameraShake: boolean;
  masterVolume: number;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  adsSensitivity: 0.75,
  invertY: false,
  cameraMode: 'first_person',
  fov: 75,
  thirdPersonDistance: 2.8,
  thirdPersonShoulder: 'right',
  showFirstPersonHands: true,
  graphicsQuality: 'balanced',
  cameraShake: true,
  masterVolume: 85,
};

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeGameSettings(raw?: Partial<GameSettings> | null): GameSettings {
  const s = raw ?? {};
  return {
    mouseSensitivity: Number(
      clampNumber(s.mouseSensitivity, 0.2, 3.0, DEFAULT_GAME_SETTINGS.mouseSensitivity).toFixed(2),
    ),
    adsSensitivity: Number(
      clampNumber(s.adsSensitivity, 0.25, 1.5, DEFAULT_GAME_SETTINGS.adsSensitivity).toFixed(2),
    ),
    invertY: typeof s.invertY === 'boolean' ? s.invertY : DEFAULT_GAME_SETTINGS.invertY,
    cameraMode:
      s.cameraMode === 'first_person' || s.cameraMode === 'third_person'
        ? s.cameraMode
        : DEFAULT_GAME_SETTINGS.cameraMode,
    fov: Math.round(clampNumber(s.fov, 60, 105, DEFAULT_GAME_SETTINGS.fov)),
    thirdPersonDistance: Number(
      clampNumber(
        s.thirdPersonDistance,
        2.0,
        4.5,
        DEFAULT_GAME_SETTINGS.thirdPersonDistance,
      ).toFixed(2),
    ),
    thirdPersonShoulder:
      s.thirdPersonShoulder === 'right' || s.thirdPersonShoulder === 'left'
        ? s.thirdPersonShoulder
        : DEFAULT_GAME_SETTINGS.thirdPersonShoulder,
    showFirstPersonHands:
      typeof s.showFirstPersonHands === 'boolean'
        ? s.showFirstPersonHands
        : DEFAULT_GAME_SETTINGS.showFirstPersonHands,
    graphicsQuality:
      s.graphicsQuality === 'high' ||
      s.graphicsQuality === 'balanced' ||
      s.graphicsQuality === 'performance'
        ? s.graphicsQuality
        : DEFAULT_GAME_SETTINGS.graphicsQuality,
    cameraShake:
      typeof s.cameraShake === 'boolean' ? s.cameraShake : DEFAULT_GAME_SETTINGS.cameraShake,
    masterVolume: Math.round(
      clampNumber(s.masterVolume, 0, 100, DEFAULT_GAME_SETTINGS.masterVolume),
    ),
  };
}

export function computeTargetPixelRatio(
  quality: GraphicsQualityPreset,
  devicePixelRatio: number,
  isSoftwareGl: boolean,
): number {
  if (isSoftwareGl || quality === 'performance') return 1;
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  if (quality === 'balanced') return Math.min(safeDpr, 1.5);
  return Math.min(safeDpr, 2);
}
