import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DEFAULT_ARENA_ID,
  getArenaMapById,
  sanitizeArenaMapId,
  type ArenaMapId,
} from '../shared/arenas';
import {
  sanitizeAvatarCustomization,
  type AvatarCustomization,
} from '../shared/avatars';
import {
  PLAYER_MAX_HP,
  type KillFeedEntry,
  type MultiplayerPlayerSnapshot,
  type ShotHitClaim,
  type TracerSegment,
} from '../shared/multiplayer';
import { RangeAudio } from './audio';
import {
  buildDamageSensorSnapshot,
  DAMAGE_ARC_DURATION_MS,
  pruneExpiredDamageEvents,
  type DamageSensorSnapshot,
  type IncomingDamageEvent,
} from './damageSensor';
import {
  buildFirstPersonHandsRig,
  buildOperatorAvatarModel,
  buildWeaponModel,
  RemotePlayerAvatar,
  type RemotePlayerUserData,
} from './models';
import {
  computeTargetPixelRatio,
  DEFAULT_GAME_SETTINGS,
  sanitizeGameSettings,
  type CameraPerspectiveMode,
  type GameSettings,
} from '../shared/settings';
import {
  createContactShadowTexture,
  createRangeGridTexture,
  createSurfaceBumpTexture,
  createWeaponCamoTexture,
} from './textures';
import {
  beginReload,
  commitShot,
  createHudSnapshot,
  createInitialWeaponState,
  equipWeaponInSlot,
  generatePelletOffsets,
  getEffectiveWeaponStats,
  getWeaponCustomization,
  getWeaponSpecById,
  PAINT_FINISHES,
  switchSlotState,
  updateReloadProgress,
  type GamePhase,
  type HudSnapshot,
  type LoadoutConfig,
  type PaintId,
  type Vec3Tuple,
  type WeaponCustomization,
} from './weapons';

export interface DamageFeedback {
  id: number;
  amount: number;
  isHeadshot: boolean;
}

export interface MultiplayerHudSnapshot {
  roomCode: string;
  mapId: ArenaMapId;
  selfId: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  deaths: number;
  killedBy: string | null;
  respawnAtMs: number;
  players: MultiplayerPlayerSnapshot[];
  killFeed: KillFeedEntry[];
  incomingHitId: number;
  scoreboardOpen: boolean;
}

export interface RangeEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMultiplayerHudUpdate: (mp: MultiplayerHudSnapshot) => void;
  onDamageFeedback: (feedback: DamageFeedback) => void;
  onDamageSensorUpdate: (sensor: DamageSensorSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onContextLossChange: (lost: boolean) => void;
  onSettingsChange?: (next: GameSettings) => void;
  onOpenSettings?: () => void;
  onLocalMoveSync: (payload: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    weaponId: string;
    customization: WeaponCustomization;
    avatar: AvatarCustomization;
    isAiming: boolean;
    isMoving: boolean;
  }) => void;
  onLocalFireSync: (payload: {
    weaponId: string;
    origin: Vec3Tuple;
    tracers: TracerSegment[];
    hits: ShotHitClaim[];
  }) => void;
}

interface ArenaColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

interface PooledParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface PooledTracer {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  life: number;
  active: boolean;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _eulerOffset = new THREE.Euler(0, 0, 0, 'YXZ');
const _quatOffset = new THREE.Quaternion();
const _playerForward = new THREE.Vector3();
const _playerRight = new THREE.Vector3();
const _camQuat = new THREE.Quaternion();
const _camBack = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _aimTarget = new THREE.Vector3();
const _baseAimDir = new THREE.Vector3();
const _aimQuat = new THREE.Quaternion();
const _forwardRef = new THREE.Vector3(0, 0, -1);

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function disposeGroupContents(group: THREE.Group): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        // Keep shared camo textures alive in cache; dispose only materials
        m.dispose();
      }
    }
  });
  group.clear();
}

export class RangeEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: RangeEngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly audio = new RangeAudio();

  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly raycaster = new THREE.Raycaster();
  private isPointerLocked = false;
  private pointerLockTimestamp = 0;

  private readonly camoTextures = new Map<PaintId, THREE.CanvasTexture>();

  private readonly weaponPivot = new THREE.Group();
  private readonly firstPersonHandsContainer = new THREE.Group();
  private localHandsKey = '';
  private readonly slotContainers: [THREE.Group, THREE.Group] = [
    new THREE.Group(),
    new THREE.Group(),
  ];
  private readonly slotMuzzles: [THREE.Object3D | null, THREE.Object3D | null] = [null, null];

  private readonly localAvatarGroup = new THREE.Group();
  private readonly localAvatarBodyMount = new THREE.Group();
  private localAvatarLegLeft: THREE.Group | null = null;
  private localAvatarLegRight: THREE.Group | null = null;
  private localAvatarWeaponMount: THREE.Group | null = null;
  private localAvatarMuzzle: THREE.Object3D | null = null;
  private localAvatarWalkCycle = 0;
  private localAvatarKey = '';
  private localAvatarWeaponKey = '';

  private readonly previewPivot = new THREE.Group();
  private readonly previewContainer = new THREE.Group();
  private previewMode: 'weapon' | 'avatar' = 'weapon';
  private previewWeaponId = 'mk18';
  private previewMaxSize = 0.9;
  private previewYaw = 0.55;
  private previewPitch = 0.08;
  private isPreviewDragging = false;
  private previewDragX = 0;
  private previewDragY = 0;

  private readonly muzzleFlashLight: THREE.PointLight;
  private readonly muzzleFlashMesh: THREE.Mesh;
  private readonly muzzleFlashMat: THREE.MeshBasicMaterial;
  private muzzleFlashTimer = 0;

  private readonly contactShadowTex: THREE.CanvasTexture;
  private readonly bumpTex: THREE.CanvasTexture;
  private readonly maxAnisotropy: number;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly accentLightGroup = new THREE.Group();
  private readonly arenaGroup = new THREE.Group();
  private activeFloorTex: THREE.CanvasTexture | null = null;
  private activeMapId: ArenaMapId = DEFAULT_ARENA_ID;

  private readonly remoteAvatars = new Map<string, RemotePlayerAvatar>();
  private readonly remoteHitMeshes: THREE.Mesh[] = [];
  private readonly environmentColliders: THREE.Mesh[] = [];
  private readonly arenaBoxes: ArenaColliderBox[] = [];

  private readonly particlePool: PooledParticle[] = [];
  private readonly tracerPool: PooledTracer[] = [];
  private readonly bulletHoles: THREE.Mesh[] = [];
  private bulletHoleCursor = 0;
  private readonly bulletHoleGeo: THREE.CircleGeometry;
  private readonly bulletHoleMat: THREE.MeshBasicMaterial;

  private phase: GamePhase = 'title';
  private returnPhaseAfterArsenal: GamePhase = 'playing';
  private loadout: LoadoutConfig;
  private avatarCustomization: AvatarCustomization;
  private settings: GameSettings;
  private weaponState: ReturnType<typeof createInitialWeaponState>;
  private damageFeedbackId = 0;

  // Decoupled player spatial state (shared by 1st & 3rd person)
  private readonly playerPos = new THREE.Vector3(0, 1.75, 14);
  private playerYaw = 0;
  private playerPitch = 0;
  private currentThirdPersonDist = DEFAULT_GAME_SETTINGS.thirdPersonDistance;

  // Authoritative Multiplayer Local State
  private selfId = '';
  private roomCode = 'SHIPMENT-1';
  private localHp = PLAYER_MAX_HP;
  private localMaxHp = PLAYER_MAX_HP;
  private localAlive = true;
  private localDeaths = 0;
  private killedBy: string | null = null;
  private respawnAtMs = 0;
  private roomPlayers: MultiplayerPlayerSnapshot[] = [];
  private killFeed: KillFeedEntry[] = [];
  private incomingHitId = 0;
  private incomingDamageEvents: IncomingDamageEvent[] = [];
  private totalHitsTaken = 0;
  private lastSensorEmitMs = 0;
  private hadActiveSensorLastEmit = false;
  private scoreboardOpen = false;
  private lastMoveSyncMs = 0;

  private moveForward = false;
  private moveBackward = false;
  private moveLeft = false;
  private moveRight = false;
  private isSprinting = false;
  private canJump = true;
  private isFiring = false;
  private isAiming = false;
  private isMouseDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private readonly velocity = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private recoilOffset = 0;
  private recoilPitch = 0;
  private cameraShakeTrauma = 0;
  private bobTimer = 0;
  private hitstopTimer = 0;

  private simTime = 0;
  private lastFrameTs = 0;
  private frameId = 0;
  private disposed = false;
  private pointerWasLockedInPlay = false;

  constructor(
    container: HTMLElement,
    initialLoadout: LoadoutConfig,
    initialAvatar: AvatarCustomization,
    initialSettings: GameSettings,
    callbacks: RangeEngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.loadout = {
      slots: [initialLoadout.slots[0], initialLoadout.slots[1]],
      customizations: { ...initialLoadout.customizations },
    };
    this.avatarCustomization = sanitizeAvatarCustomization(initialAvatar);
    this.settings = sanitizeGameSettings(initialSettings);
    this.currentThirdPersonDist = this.settings.thirdPersonDistance;
    this.audio.setVolume(this.settings.masterVolume);
    this.weaponState = createInitialWeaponState(this.loadout);
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Scene & Atmospheric Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161d29);
    this.scene.fog = new THREE.FogExp2(0x161d29, 0.014);

    // 2. Camera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, width / height, 0.05, 500);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.copy(this.playerPos);
    this.scene.add(this.camera);

    // 3. Renderer (Software WebGL & Graphics Quality safe)
    const shadowsEnabled = !this.isSoftwareGl && this.settings.graphicsQuality !== 'performance';
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      computeTargetPixelRatio(
        this.settings.graphicsQuality,
        window.devicePixelRatio || 1,
        this.isSoftwareGl,
      ),
    );
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'range-canvas');
    container.appendChild(this.renderer.domElement);

    // 4. Studio Environment Map for Metallic & Camo Reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Balanced Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e8, 1.85);
    this.keyLight.position.set(18, 32, 22);
    this.keyLight.castShadow = !this.isSoftwareGl && this.settings.graphicsQuality !== 'performance';
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 90;
    const d = 35;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.scene.add(this.accentLightGroup);
    this.scene.add(this.arenaGroup);

    // 6. Textures & Initial CoD Tactical Arena Environment
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.bumpTex = createSurfaceBumpTexture(this.maxAnisotropy);
    this.contactShadowTex = createContactShadowTexture();

    for (const finish of PAINT_FINISHES) {
      if (finish.hasCamoPattern) {
        this.camoTextures.set(finish.id, createWeaponCamoTexture(finish, this.maxAnisotropy));
      }
    }

    this.bulletHoleGeo = new THREE.CircleGeometry(0.045, 8);
    this.bulletHoleMat = new THREE.MeshBasicMaterial({
      color: 0x090b0e,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (let i = 0; i < 80; i++) {
      const hole = new THREE.Mesh(this.bulletHoleGeo, this.bulletHoleMat);
      hole.visible = false;
      this.scene.add(hole);
      this.bulletHoles.push(hole);
    }

    this.loadArena(DEFAULT_ARENA_ID);

    // 7. First-Person Weapon & Hands Rig + Local Third-Person Avatar + Workbench Preview Rig
    this.camera.add(this.weaponPivot);
    this.weaponPivot.add(
      this.slotContainers[0],
      this.slotContainers[1],
      this.firstPersonHandsContainer,
    );
    const initHip = getWeaponSpecById(this.loadout.slots[0]).hipPos;
    this.weaponPivot.position.set(initHip.x, initHip.y, initHip.z);
    this.rebuildSlotModel(0);
    this.rebuildSlotModel(1);
    this.syncActiveSlotVisibility();
    this.rebuildFirstPersonHands(true);

    const localShadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 24),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    localShadowDisc.rotation.x = -Math.PI / 2;
    localShadowDisc.position.y = 0.015;
    this.localAvatarGroup.add(localShadowDisc, this.localAvatarBodyMount);
    this.localAvatarGroup.visible = false;
    this.scene.add(this.localAvatarGroup);
    this.rebuildLocalAvatar(true);

    this.camera.add(this.previewPivot);
    this.previewPivot.position.set(-0.26, 0.0, -1.25);
    this.previewPivot.add(this.previewContainer);
    this.previewPivot.visible = false;

    const previewKeyLight = new THREE.PointLight(0xffffff, 7.5, 5);
    previewKeyLight.position.set(0.55, 0.75, 0.85);
    this.previewPivot.add(previewKeyLight);

    const previewRimLight = new THREE.PointLight(0x93c5fd, 4.5, 5);
    previewRimLight.position.set(-0.75, -0.35, -0.65);
    this.previewPivot.add(previewRimLight);

    this.muzzleFlashLight = new THREE.PointLight(0xffaa33, 0, 8);
    this.scene.add(this.muzzleFlashLight);

    this.muzzleFlashMat = new THREE.MeshBasicMaterial({
      color: 0xffcc44,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.muzzleFlashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.muzzleFlashMat);
    this.weaponPivot.add(this.muzzleFlashMesh);

    // 9. Zero-GC Pooled Effects (Particles, Tracers, Bullet Holes)
    const particleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    for (let i = 0; i < 120; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffcc44 });
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        active: false,
      });
    }

    for (let i = 0; i < 32; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 0, -1),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xffdd66,
        transparent: true,
        opacity: 0.9,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      this.scene.add(line);
      this.tracerPool.push({ line, mat, life: 0, active: false });
    }

    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.emitMultiplayerHud();
    this.lastFrameTs = performance.now();
    this.tick();
  }

  private loadArena(mapId: ArenaMapId): void {
    const arena = getArenaMapById(sanitizeArenaMapId(mapId));
    this.activeMapId = arena.id;

    disposeGroupContents(this.arenaGroup);
    this.accentLightGroup.clear();
    if (this.activeFloorTex) {
      this.activeFloorTex.dispose();
      this.activeFloorTex = null;
    }
    this.environmentColliders.length = 0;
    this.arenaBoxes.length = 0;
    for (const hole of this.bulletHoles) {
      hole.visible = false;
    }
    this.bulletHoleCursor = 0;

    this.scene.background = new THREE.Color(arena.skyHex);
    this.scene.fog = new THREE.FogExp2(arena.fogHex, arena.fogDensity);

    this.hemiLight.color.setHex(arena.hemiSkyHex);
    this.hemiLight.groundColor.setHex(arena.hemiGroundHex);
    this.hemiLight.intensity = arena.hemiIntensity;

    this.keyLight.color.setHex(arena.keyLightHex);
    this.keyLight.intensity = arena.keyLightIntensity;
    this.keyLight.position.set(arena.keyLightPos.x, arena.keyLightPos.y, arena.keyLightPos.z);

    for (const lightCfg of arena.accentLights.slice(0, 2)) {
      const pt = new THREE.PointLight(lightCfg.color, lightCfg.intensity, lightCfg.distance);
      pt.position.set(lightCfg.pos.x, lightCfg.pos.y, lightCfg.pos.z);
      this.accentLightGroup.add(pt);
    }

    const floorSize = arena.isOutdoor ? 160 : 90;
    this.activeFloorTex = createRangeGridTexture(
      this.maxAnisotropy,
      arena.floorHex,
      arena.gridLineHex,
    );
    if (arena.isOutdoor) {
      this.activeFloorTex.repeat.set(44, 44);
    } else {
      this.activeFloorTex.repeat.set(26, 26);
    }

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.activeFloorTex,
      bumpMap: this.bumpTex,
      bumpScale: 0.015,
      roughness: arena.id === 'rust_outpost' ? 0.9 : 0.78,
      metalness: arena.id === 'rust_outpost' ? 0.06 : 0.14,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, floorSize), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.arenaGroup.add(floor);
    this.environmentColliders.push(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: arena.wallHex,
      bumpMap: this.bumpTex,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.12,
    });

    const addColliderBox = (
      w: number,
      h: number,
      depth: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = true;
      this.arenaGroup.add(mesh);
      this.environmentColliders.push(mesh);
      return mesh;
    };

    const wallMinX = arena.bounds.minX - 1.4;
    const wallMaxX = arena.bounds.maxX + 1.4;
    const wallMinZ = arena.bounds.minZ - 1.4;
    const wallMaxZ = arena.bounds.maxZ + 1.4;
    const spanX = wallMaxX - wallMinX + 1;
    const spanZ = wallMaxZ - wallMinZ + 1;
    const centerX = (wallMinX + wallMaxX) * 0.5;
    const centerZ = (wallMinZ + wallMaxZ) * 0.5;
    const wh = arena.wallHeight;

    addColliderBox(spanX, wh, 1, centerX, wh * 0.5, wallMinZ, wallMat);
    addColliderBox(spanX, wh, 1, centerX, wh * 0.5, wallMaxZ, wallMat);
    addColliderBox(1, wh, spanZ, wallMinX, wh * 0.5, centerZ, wallMat);
    addColliderBox(1, wh, spanZ, wallMaxX, wh * 0.5, centerZ, wallMat);

    if (arena.hasRoofTrusses) {
      const trussMat = new THREE.MeshStandardMaterial({
        color: 0x243042,
        roughness: 0.5,
        metalness: 0.65,
      });
      for (const zPos of [8, -2, -12, -20]) {
        const truss = new THREE.Mesh(new THREE.BoxGeometry(spanX - 1, 0.45, 0.55), trussMat);
        truss.position.set(centerX, wh - 0.8, zPos);
        this.arenaGroup.add(truss);
      }
    }

    if (arena.id === 'rust_outpost') {
      const duneMat = new THREE.MeshStandardMaterial({
        color: 0x876846,
        roughness: 0.94,
        metalness: 0.04,
      });
      const outerBerms: Array<[number, number, number, number, number, number]> = [
        [96, 3.2, 6, 0, 1.6, -42],
        [96, 2.8, 6, 0, 1.4, 42],
        [6, 3.0, 90, -42, 1.5, 0],
        [6, 3.4, 90, 42, 1.7, 0],
      ];
      for (const [w, h, d, x, y, z] of outerBerms) {
        const berm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), duneMat);
        berm.position.set(x, y, z);
        this.arenaGroup.add(berm);
      }
    }

    for (const obs of arena.obstacles) {
      const defaultColor =
        obs.kind === 'platform'
          ? 0x1e293b
          : obs.kind === 'barrier'
            ? 0x263144
            : obs.kind === 'pillar'
              ? 0x2c384b
              : 0x334155;
      const obsColor = obs.colorHex ?? defaultColor;

      if (obs.kind === 'tank') {
        const tankMat = new THREE.MeshStandardMaterial({
          color: obsColor,
          bumpMap: this.bumpTex,
          bumpScale: 0.015,
          roughness: 0.52,
          metalness: 0.48,
        });
        const radius = obs.w * 0.5;
        const tankMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, obs.h, 18),
          tankMat,
        );
        tankMesh.position.set(obs.x, obs.y, obs.z);
        tankMesh.castShadow = !this.isSoftwareGl;
        tankMesh.receiveShadow = true;
        this.arenaGroup.add(tankMesh);
        this.environmentColliders.push(tankMesh);

        const bandMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.4,
          metalness: 0.72,
        });
        for (const offsetFrac of [-0.28, 0.28]) {
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, 0.14, 18),
            bandMat,
          );
          band.position.set(obs.x, obs.y + obs.h * offsetFrac, obs.z);
          this.arenaGroup.add(band);
        }
      } else {
        const mat = new THREE.MeshStandardMaterial({
          color: obsColor,
          bumpMap: this.bumpTex,
          bumpScale: 0.018,
          roughness: obs.kind === 'container' ? 0.5 : obs.kind === 'barrier' ? 0.76 : 0.6,
          metalness: obs.kind === 'container' ? 0.45 : obs.kind === 'platform' ? 0.35 : 0.25,
        });
        addColliderBox(obs.w, obs.h, obs.d, obs.x, obs.y, obs.z, mat);

        if (obs.kind === 'container') {
          const ribMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.5,
            metalness: 0.65,
          });
          const longX = obs.w >= obs.d;
          const ribCount = 4;
          for (let i = 0; i < ribCount; i++) {
            const t = (i / (ribCount - 1) - 0.5) * 0.78;
            if (longX) {
              const rib = new THREE.Mesh(
                new THREE.BoxGeometry(0.1, obs.h * 0.88, obs.d + 0.05),
                ribMat,
              );
              rib.position.set(obs.x + t * obs.w, obs.y, obs.z);
              this.arenaGroup.add(rib);
            } else {
              const rib = new THREE.Mesh(
                new THREE.BoxGeometry(obs.w + 0.05, obs.h * 0.88, 0.1),
                ribMat,
              );
              rib.position.set(obs.x, obs.y, obs.z + t * obs.d);
              this.arenaGroup.add(rib);
            }
          }
        }
      }

      if (obs.accentColor !== undefined) {
        const trimMat = new THREE.MeshStandardMaterial({
          color: obs.accentColor,
          emissive: obs.accentColor,
          emissiveIntensity: 0.28,
          roughness: 0.35,
          metalness: 0.5,
        });
        const trim =
          obs.kind === 'tank'
            ? new THREE.Mesh(
                new THREE.CylinderGeometry(obs.w * 0.51, obs.w * 0.51, 0.09, 18),
                trimMat,
              )
            : new THREE.Mesh(new THREE.BoxGeometry(obs.w + 0.04, 0.08, obs.d + 0.04), trimMat);
        trim.position.set(obs.x, obs.y + obs.h * 0.5 - 0.04, obs.z);
        this.arenaGroup.add(trim);
      }

      this.arenaBoxes.push({
        minX: obs.x - obs.w * 0.5,
        maxX: obs.x + obs.w * 0.5,
        minZ: obs.z - obs.d * 0.5,
        maxZ: obs.z + obs.d * 0.5,
        topY: obs.y + obs.h * 0.5,
      });
    }

    const markerWidth = Math.min(40, (arena.bounds.maxX - arena.bounds.minX) * 0.82);
    const markerGeo = new THREE.PlaneGeometry(markerWidth, 0.15);
    const markerMat = new THREE.MeshBasicMaterial({
      color: arena.gridLineHex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const zPos of [12, 4, -4, -12]) {
      const line = new THREE.Mesh(markerGeo, markerMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(centerX, 0.02, zPos);
      this.arenaGroup.add(line);
    }
  }

  public previewArena(mapId: ArenaMapId): void {
    const clean = sanitizeArenaMapId(mapId);
    if (clean === this.activeMapId) return;
    this.loadArena(clean);
    this.emitMultiplayerHud();
  }

  private rebuildSlotModel(slotIndex: 0 | 1): void {
    const container = this.slotContainers[slotIndex];
    disposeGroupContents(container);
    const weaponId = this.loadout.slots[slotIndex];
    const spec = getWeaponSpecById(weaponId);
    const custom = getWeaponCustomization(this.loadout, weaponId);
    const camoTex = this.camoTextures.get(custom.paint) ?? null;
    const built = buildWeaponModel(spec, custom, camoTex);
    container.add(built.group);
    this.slotMuzzles[slotIndex] = built.muzzle;
  }

  private rebuildFirstPersonHands(force = false): void {
    const weaponId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const spec = getWeaponSpecById(weaponId);
    const av = sanitizeAvatarCustomization(this.avatarCustomization);
    const key = `${av.avatarId}:${av.gloves}:${spec.category}`;
    if (force || key !== this.localHandsKey) {
      this.localHandsKey = key;
      disposeGroupContents(this.firstPersonHandsContainer);
      const rig = buildFirstPersonHandsRig(av, spec.category);
      this.firstPersonHandsContainer.add(rig);
    }
    this.firstPersonHandsContainer.visible = this.settings.showFirstPersonHands;
  }

  private rebuildLocalAvatar(force = false): void {
    const av = sanitizeAvatarCustomization(this.avatarCustomization);
    const avatarKey = `${av.avatarId}:${av.headwear}:${av.mask}:${av.eyewear}:${av.vest}:${av.gloves}:${av.footwear}`;
    if (force || avatarKey !== this.localAvatarKey) {
      this.localAvatarKey = avatarKey;
      disposeGroupContents(this.localAvatarBodyMount);
      const built = buildOperatorAvatarModel(av, '#00ff88', false);
      this.localAvatarBodyMount.add(built.root);
      this.localAvatarLegLeft = built.legLeft;
      this.localAvatarLegRight = built.legRight;
      this.localAvatarWeaponMount = built.weaponMount;
      this.localAvatarWeaponKey = '';
    }

    const weaponId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const custom = getWeaponCustomization(this.loadout, weaponId);
    const weaponKey = `${weaponId}:${custom.optic}:${custom.barrel}:${custom.muzzle}:${custom.underbarrel}:${custom.magazine}:${custom.laser}:${custom.stock}:${custom.paint}`;
    if ((force || weaponKey !== this.localAvatarWeaponKey) && this.localAvatarWeaponMount) {
      this.localAvatarWeaponKey = weaponKey;
      disposeGroupContents(this.localAvatarWeaponMount);
      const spec = getWeaponSpecById(weaponId);
      const camoTex = this.camoTextures.get(custom.paint) ?? null;
      const builtWeapon = buildWeaponModel(spec, custom, camoTex);
      builtWeapon.group.scale.setScalar(0.84);
      this.localAvatarWeaponMount.add(builtWeapon.group);
      this.localAvatarMuzzle = builtWeapon.muzzle;
    }
  }

  private rebuildPreviewModel(): void {
    disposeGroupContents(this.previewContainer);

    const subjectGroup = new THREE.Group();

    if (this.previewMode === 'avatar') {
      const builtOp = buildOperatorAvatarModel(this.avatarCustomization, '#00ff88', false);
      // Equip player's active primary weapon inside the operator's hands
      const heldWeaponId = this.loadout.slots[this.weaponState.currentSlotIndex];
      const heldSpec = getWeaponSpecById(heldWeaponId);
      const heldCustom = getWeaponCustomization(this.loadout, heldWeaponId);
      const heldCamo = this.camoTextures.get(heldCustom.paint) ?? null;
      const builtWeapon = buildWeaponModel(heldSpec, heldCustom, heldCamo);
      builtWeapon.group.scale.setScalar(0.84);
      builtWeapon.group.rotation.set(0.12, 0.04, 0);
      builtWeapon.group.traverse((obj) => {
        if (obj.userData?.excludeFromPreviewBounds) {
          obj.visible = false;
        }
      });
      builtOp.weaponMount.add(builtWeapon.group);

      // Rotate slightly so front of operator faces camera nicely
      builtOp.root.rotation.y = Math.PI;
      subjectGroup.add(builtOp.root);

      // Grounded tactical turntable pedestal disc
      const pedestalMat = new THREE.MeshStandardMaterial({
        color: 0x121b2a,
        roughness: 0.45,
        metalness: 0.65,
      });
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.68, 0.06, 28),
        pedestalMat,
      );
      pedestal.position.y = -0.03;
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.6, 32), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.004;
      subjectGroup.add(pedestal, ring);
    } else {
      const spec = getWeaponSpecById(this.previewWeaponId);
      const custom = getWeaponCustomization(this.loadout, spec.id);
      const camoTex = this.camoTextures.get(custom.paint) ?? null;
      const built = buildWeaponModel(spec, custom, camoTex);
      built.group.visible = true;
      subjectGroup.add(built.group);
    }

    const box = new THREE.Box3();
    subjectGroup.updateMatrixWorld(true);
    subjectGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && !mesh.userData?.excludeFromPreviewBounds) {
        box.expandByObject(mesh);
      }
    });
    if (box.isEmpty()) {
      box.setFromObject(subjectGroup);
    }
    const center = box.getCenter(_vecA);
    const size = box.getSize(_vecB);
    subjectGroup.position.set(-center.x, -center.y, -center.z);
    this.previewMaxSize = Math.max(0.45, size.x, size.y, size.z);
    this.previewContainer.add(subjectGroup);
    this.previewContainer.rotation.y = this.previewYaw;
    this.previewContainer.rotation.x = this.previewPitch;
    this.updatePreviewFraming();
  }

  private updatePreviewFraming(): void {
    const aspect = this.camera.aspect || 1.6;
    const previewFovRad = THREE.MathUtils.degToRad(55);
    const tanHalfFov = Math.tan(previewFovRad * 0.5);
    const isAvatar = this.previewMode === 'avatar';

    if (aspect >= 1.1) {
      // Desktop: right drawer leaves ~64% open stage on the left
      const openWidthFraction = 0.64;
      const distForWidth =
        (this.previewMaxSize * (isAvatar ? 1.55 : 1.45)) /
        (2 * tanHalfFov * aspect * openWidthFraction);
      const distForHeight = (this.previewMaxSize * (isAvatar ? 1.38 : 1.15)) / (2 * tanHalfFov);
      const dist = Math.max(isAvatar ? 2.45 : 0.85, distForWidth, distForHeight);
      const visibleWidth = 2 * dist * tanHalfFov * aspect;
      this.previewPivot.position.set(-0.17 * visibleWidth, isAvatar ? -0.04 : -0.02, -dist);
    } else {
      // Mobile portrait: bottom drawer covers lower ~60%, frame subject cleanly in upper open band
      const distForWidth =
        (this.previewMaxSize * (isAvatar ? 1.48 : 1.32)) / (2 * tanHalfFov * aspect);
      const distForHeight = (this.previewMaxSize * (isAvatar ? 2.65 : 1.3)) / (2 * tanHalfFov);
      const dist = Math.max(isAvatar ? 3.85 : 1.05, distForWidth, distForHeight);
      const visibleHeight = 2 * dist * tanHalfFov;
      this.previewPivot.position.set(0, (isAvatar ? 0.24 : 0.16) * visibleHeight, -dist);
    }
  }

  private syncActiveSlotVisibility(): void {
    this.slotContainers[0].visible = this.weaponState.currentSlotIndex === 0;
    this.slotContainers[1].visible = this.weaponState.currentSlotIndex === 1;
  }

  public getIsMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public updateSettings(next: GameSettings): void {
    const clean = sanitizeGameSettings(next);
    const prevQuality = this.settings.graphicsQuality;
    const prevMode = this.settings.cameraMode;
    this.settings = clean;

    this.audio.setVolume(clean.masterVolume);
    this.firstPersonHandsContainer.visible = clean.showFirstPersonHands;

    if (prevQuality !== clean.graphicsQuality) {
      this.renderer.setPixelRatio(
        computeTargetPixelRatio(
          clean.graphicsQuality,
          window.devicePixelRatio || 1,
          this.isSoftwareGl,
        ),
      );
      const shadowsOn = !this.isSoftwareGl && clean.graphicsQuality !== 'performance';
      if (this.renderer.shadowMap.enabled !== shadowsOn) {
        this.renderer.shadowMap.enabled = shadowsOn;
        this.keyLight.castShadow = shadowsOn;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    if (prevMode !== clean.cameraMode) {
      this.currentThirdPersonDist = clean.thirdPersonDistance;
    }

    if (this.phase === 'playing' || this.phase === 'paused') {
      if (!this.isAiming) {
        this.camera.fov = clean.fov;
        this.camera.updateProjectionMatrix();
      }
      this.updateCameraTransform(1.0);
    } else if (this.phase === 'title') {
      this.camera.fov = clean.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  public toggleCameraPerspective(): CameraPerspectiveMode {
    const nextMode: CameraPerspectiveMode =
      this.settings.cameraMode === 'first_person' ? 'third_person' : 'first_person';
    const updated: GameSettings = { ...this.settings, cameraMode: nextMode };
    this.updateSettings(updated);
    this.callbacks.onSettingsChange?.(updated);
    return nextMode;
  }

  public startPlay(lockPointer = true, spawnPos?: { x: number; y: number; z: number; yaw: number }): void {
    const comingFromTitle = this.phase === 'title';
    this.phase = 'playing';
    this.clearHeldInputs();

    if (spawnPos) {
      this.playerPos.set(spawnPos.x, spawnPos.y, spawnPos.z);
      this.playerYaw = spawnPos.yaw;
      this.playerPitch = 0;
      this.velocity.set(0, 0, 0);
    } else if (comingFromTitle) {
      this.playerPos.set(0, 1.75, 16.5);
      this.playerYaw = 0;
      this.playerPitch = 0;
      this.velocity.set(0, 0, 0);
    }

    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.updateCameraTransform(1.0);

    const activeHip = getWeaponSpecById(this.loadout.slots[this.weaponState.currentSlotIndex]).hipPos;
    this.weaponPivot.position.set(activeHip.x, activeHip.y, activeHip.z);
    this.weaponPivot.rotation.set(0, 0, 0);
    this.previewPivot.visible = false;
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
    this.emitMultiplayerHud();

    if (lockPointer) {
      this.tryLockPointer();
    }
  }

  public pausePlay(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.clearHeldInputs();
    this.pointerWasLockedInPlay = false;
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    this.callbacks.onPhaseChange('paused');
    this.emitHud();
  }

  public resumePlay(lockPointer = true): void {
    if (this.phase === 'playing') return;
    this.phase = 'playing';
    this.clearHeldInputs();
    this.previewPivot.visible = false;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.updateCameraTransform(1.0);
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
    if (lockPointer) {
      this.tryLockPointer();
    }
  }

  public openArsenal(weaponId?: string, initialMode: 'weapon' | 'avatar' = 'weapon'): void {
    if (this.phase !== 'customizing') {
      this.returnPhaseAfterArsenal = this.phase === 'title' ? 'title' : 'playing';
    }
    this.phase = 'customizing';
    this.clearHeldInputs();
    this.pointerWasLockedInPlay = false;
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }

    this.previewMode = initialMode;
    this.previewWeaponId = weaponId ?? this.loadout.slots[this.weaponState.currentSlotIndex];
    this.previewYaw = initialMode === 'avatar' ? 0.35 : 0.65;
    this.previewPitch = initialMode === 'avatar' ? 0.04 : 0.08;
    this.rebuildPreviewModel();

    this.weaponPivot.visible = false;
    this.localAvatarGroup.visible = false;
    this.previewPivot.visible = true;
    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();
    this.callbacks.onPhaseChange('customizing');
    this.emitHud();
  }

  public setPreviewMode(mode: 'weapon' | 'avatar'): void {
    if (this.previewMode === mode) return;
    this.previewMode = mode;
    this.previewYaw = mode === 'avatar' ? 0.35 : 0.65;
    this.previewPitch = mode === 'avatar' ? 0.04 : 0.08;
    this.rebuildPreviewModel();
  }

  public updateAvatarCustomization(avatar: AvatarCustomization): void {
    this.avatarCustomization = sanitizeAvatarCustomization(avatar);
    this.rebuildFirstPersonHands(false);
    this.rebuildLocalAvatar(false);
    if (this.previewMode === 'avatar' && this.phase === 'customizing') {
      this.rebuildPreviewModel();
    }
    this.pushLocalMoveSync(true);
  }

  public closeArsenal(lockPointer = true): void {
    if (this.phase !== 'customizing') return;
    this.previewPivot.visible = false;
    if (this.returnPhaseAfterArsenal === 'title') {
      this.camera.fov = this.settings.fov;
      this.camera.updateProjectionMatrix();
      this.returnToTitle();
    } else {
      this.resumePlay(lockPointer);
      this.pushLocalMoveSync(true);
    }
  }

  public setInspectedWeapon(weaponId: string): void {
    this.previewWeaponId = weaponId;
    if (this.previewMode === 'weapon') {
      this.rebuildPreviewModel();
    }
  }

  public updateWeaponCustomization(weaponId: string, custom: WeaponCustomization): void {
    this.loadout.customizations[weaponId] = { ...custom };
    const spec = getWeaponSpecById(weaponId);
    const stats = getEffectiveWeaponStats(spec, custom);

    if (this.loadout.slots[0] === weaponId) {
      this.rebuildSlotModel(0);
      if (!this.weaponState.isReloading) {
        this.weaponState.ammoBySlot[0] = stats.maxAmmo;
      } else {
        this.weaponState.ammoBySlot[0] = Math.min(this.weaponState.ammoBySlot[0], stats.maxAmmo);
      }
    }
    if (this.loadout.slots[1] === weaponId) {
      this.rebuildSlotModel(1);
      if (!this.weaponState.isReloading) {
        this.weaponState.ammoBySlot[1] = stats.maxAmmo;
      } else {
        this.weaponState.ammoBySlot[1] = Math.min(this.weaponState.ammoBySlot[1], stats.maxAmmo);
      }
    }
    this.rebuildLocalAvatar(false);
    if (this.previewWeaponId === weaponId) {
      this.rebuildPreviewModel();
    }
    this.emitHud();
    this.pushLocalMoveSync(true);
  }

  public equipWeapon(slotIndex: 0 | 1, weaponId: string): void {
    equipWeaponInSlot(this.weaponState, this.loadout, slotIndex, weaponId);
    this.rebuildSlotModel(slotIndex);
    this.syncActiveSlotVisibility();
    this.rebuildFirstPersonHands(false);
    this.rebuildLocalAvatar(false);
    const activeHip = getWeaponSpecById(this.loadout.slots[this.weaponState.currentSlotIndex]).hipPos;
    this.weaponPivot.position.set(activeHip.x, activeHip.y, activeHip.z);
    this.previewWeaponId = weaponId;
    if (this.phase === 'customizing') {
      this.rebuildPreviewModel();
    }
    this.emitHud();
    this.pushLocalMoveSync(true);
  }

  public restartRange(lockPointer = true): void {
    this.weaponState = createInitialWeaponState(this.loadout);
    this.syncActiveSlotVisibility();
    this.bulletHoles.forEach((h) => {
      h.visible = false;
    });
    this.bulletHoleCursor = 0;

    this.velocity.set(0, 0, 0);
    this.recoilOffset = 0;
    this.recoilPitch = 0;
    this.cameraShakeTrauma = 0;

    this.phase = 'playing';
    this.clearHeldInputs();
    this.weaponPivot.visible = this.localAlive;
    this.previewPivot.visible = false;
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
    this.emitMultiplayerHud();

    if (lockPointer) {
      this.tryLockPointer();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.clearHeldInputs();
    this.pointerWasLockedInPlay = false;
    this.previewPivot.visible = false;
    this.localAvatarGroup.visible = false;
    this.clearRemotePlayers();
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
    this.incomingDamageEvents = [];
    this.emitDamageSensor();
    this.callbacks.onPhaseChange('title');
    this.emitHud();
    this.emitMultiplayerHud();
  }

  // --- Multiplayer Sync Hooks ---
  public applyRoomJoined(payload: {
    selfId: string;
    roomCode: string;
    mapId?: ArenaMapId;
    players: MultiplayerPlayerSnapshot[];
    killFeed: KillFeedEntry[];
  }): void {
    const targetMap = sanitizeArenaMapId(payload.mapId ?? this.activeMapId);
    if (targetMap !== this.activeMapId) {
      this.loadArena(targetMap);
    }
    this.selfId = payload.selfId;
    this.roomCode = payload.roomCode;
    this.killFeed = payload.killFeed.slice(-6);
    this.clearRemotePlayers();

    const selfSnap = payload.players.find((p) => p.id === payload.selfId);
    if (selfSnap) {
      this.localHp = selfSnap.hp;
      this.localMaxHp = selfSnap.maxHp;
      this.localAlive = selfSnap.alive;
      this.localDeaths = selfSnap.deaths;
      this.weaponState.kills = selfSnap.kills;
      this.weaponState.totalDamage = selfSnap.damageDealt;
      this.weaponState.headshots = selfSnap.headshots;
      this.playerPos.set(selfSnap.x, selfSnap.y, selfSnap.z);
      this.playerYaw = selfSnap.yaw;
      this.playerPitch = 0;
      this.velocity.set(0, 0, 0);
      this.updateCameraTransform(1.0);
    }

    this.incomingDamageEvents = [];
    this.totalHitsTaken = 0;
    this.syncRoomPlayers(payload.players, targetMap);
    this.emitHud();
    this.emitMultiplayerHud();
    this.emitDamageSensor();
  }

  public syncRoomPlayers(players: MultiplayerPlayerSnapshot[], mapId?: ArenaMapId): void {
    if (mapId) {
      const targetMap = sanitizeArenaMapId(mapId);
      if (targetMap !== this.activeMapId) {
        this.loadArena(targetMap);
      }
    }
    this.roomPlayers = players;
    const activeIds = new Set<string>();

    for (const p of players) {
      if (p.id === this.selfId) {
        this.localHp = p.hp;
        this.localMaxHp = p.maxHp;
        this.localAlive = p.alive;
        this.localDeaths = p.deaths;
        this.weaponState.kills = p.kills;
        this.weaponState.totalDamage = p.damageDealt;
        this.weaponState.headshots = p.headshots;
        continue;
      }
      activeIds.add(p.id);
      const existing = this.remoteAvatars.get(p.id);
      if (existing) {
        existing.syncSnapshot(p, this.camoTextures, false);
      } else {
        const avatar = new RemotePlayerAvatar(
          p,
          this.scene,
          this.contactShadowTex,
          this.camoTextures,
          !this.isSoftwareGl,
        );
        this.remoteAvatars.set(p.id, avatar);
        this.rebuildRemoteHitMeshes();
      }
    }

    let removedAny = false;
    for (const [id, avatar] of this.remoteAvatars.entries()) {
      if (!activeIds.has(id)) {
        avatar.dispose(this.scene);
        this.remoteAvatars.delete(id);
        removedAny = true;
      }
    }
    if (removedAny) {
      this.rebuildRemoteHitMeshes();
    }
    this.emitHud();
    this.emitMultiplayerHud();
  }

  public handleRemotePlayerJoined(player: MultiplayerPlayerSnapshot): void {
    if (player.id === this.selfId) return;
    if (!this.roomPlayers.some((p) => p.id === player.id)) {
      this.roomPlayers = [...this.roomPlayers, player];
    }
    if (!this.remoteAvatars.has(player.id)) {
      const avatar = new RemotePlayerAvatar(
        player,
        this.scene,
        this.contactShadowTex,
        this.camoTextures,
        !this.isSoftwareGl,
      );
      this.remoteAvatars.set(player.id, avatar);
      this.rebuildRemoteHitMeshes();
    }
    this.emitMultiplayerHud();
  }

  public handleRemotePlayerLeft(playerId: string): void {
    this.roomPlayers = this.roomPlayers.filter((p) => p.id !== playerId);
    const avatar = this.remoteAvatars.get(playerId);
    if (avatar) {
      avatar.dispose(this.scene);
      this.remoteAvatars.delete(playerId);
      this.rebuildRemoteHitMeshes();
    }
    this.emitMultiplayerHud();
  }

  public handleRemotePlayerFired(payload: {
    shooterId: string;
    weaponId: string;
    isSuppressed: boolean;
    tracers: TracerSegment[];
  }): void {
    if (payload.shooterId === this.selfId) return;
    const spec = getWeaponSpecById(payload.weaponId);
    this.audio.playShot(spec.category, payload.isSuppressed, spec.id);
    for (const seg of payload.tracers) {
      _vecA.set(seg.start.x, seg.start.y, seg.start.z);
      _vecB.set(seg.end.x, seg.end.y, seg.end.z);
      this.spawnTracer(_vecA, _vecB);
    }
  }

  public handlePlayerDamaged(payload: {
    attackerId: string;
    attackerName: string;
    weaponShortName: string;
    attackerOrigin: Vec3Tuple;
    victimId: string;
    damage: number;
    isHeadshot: boolean;
    victimHp: number;
  }): void {
    if (payload.attackerId === this.selfId) {
      this.weaponState.shotsHit += 1;
      if (payload.isHeadshot) this.weaponState.headshots += 1;
      this.weaponState.totalDamage += payload.damage;
      this.audio.playHit(payload.isHeadshot);
      this.damageFeedbackId += 1;
      this.callbacks.onDamageFeedback({
        id: this.damageFeedbackId,
        amount: payload.damage,
        isHeadshot: payload.isHeadshot,
      });
      this.emitHud();
    }

    if (payload.victimId === this.selfId) {
      this.localHp = payload.victimHp;
      this.incomingHitId += 1;
      this.totalHitsTaken += 1;
      const nowPerf = performance.now();
      this.incomingDamageEvents.push({
        id: this.incomingHitId,
        attackerId: payload.attackerId,
        attackerName: payload.attackerName || 'Adversário',
        weaponShortName: payload.weaponShortName || 'ARMA',
        amount: payload.damage,
        isHeadshot: payload.isHeadshot,
        attackerOrigin: payload.attackerOrigin ?? {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z - 5,
        },
        createdAtMs: nowPerf,
        expiresAtMs: nowPerf + DAMAGE_ARC_DURATION_MS,
      });
      if (this.incomingDamageEvents.length > 8) {
        this.incomingDamageEvents = this.incomingDamageEvents.slice(-8);
      }
      if (this.settings.cameraShake) {
        this.cameraShakeTrauma = Math.min(1, this.cameraShakeTrauma + 0.35);
      }
      this.emitMultiplayerHud();
      this.emitDamageSensor();
    } else {
      const avatar = this.remoteAvatars.get(payload.victimId);
      avatar?.triggerHitFlash();
    }
  }

  public handlePlayerKilled(payload: { entry: KillFeedEntry; respawnDelayMs: number }): void {
    this.killFeed = [...this.killFeed.slice(-4), payload.entry];
    if (payload.entry.killerId === this.selfId) {
      this.weaponState.kills += 1;
      this.hitstopTimer = 0.04;
      this.audio.playTargetDestroy();
      this.emitHud();
    }
    if (payload.entry.victimId === this.selfId) {
      this.localAlive = false;
      this.localHp = 0;
      this.localDeaths += 1;
      this.killedBy = payload.entry.killerName;
      this.respawnAtMs = Date.now() + payload.respawnDelayMs;
      this.clearHeldInputs();
      this.weaponPivot.visible = false;
      this.localAvatarGroup.visible = false;
    } else {
      const avatar = this.remoteAvatars.get(payload.entry.victimId);
      if (avatar) {
        _vecC.copy(avatar.group.position).add(_vecB.set(0, 1.3, 0));
        this.spawnExplosionParticles(_vecC);
        avatar.group.visible = false;
      }
    }
    this.emitMultiplayerHud();
  }

  public handlePlayerRespawned(player: MultiplayerPlayerSnapshot): void {
    if (player.id === this.selfId) {
      this.localAlive = true;
      this.localHp = player.hp;
      this.killedBy = null;
      this.respawnAtMs = 0;
      this.playerPos.set(player.x, player.y, player.z);
      this.playerYaw = player.yaw;
      this.playerPitch = 0;
      this.velocity.set(0, 0, 0);
      this.weaponState = createInitialWeaponState(this.loadout);
      this.weaponState.kills = player.kills;
      this.weaponState.totalDamage = player.damageDealt;
      this.weaponState.headshots = player.headshots;
      this.syncActiveSlotVisibility();
      this.rebuildFirstPersonHands(false);
      this.rebuildLocalAvatar(false);
      this.updateCameraTransform(1.0);
      this.incomingDamageEvents = [];
      this.emitHud();
      this.emitMultiplayerHud();
      this.emitDamageSensor();
    } else {
      const avatar = this.remoteAvatars.get(player.id);
      if (avatar) {
        avatar.syncSnapshot(player, this.camoTextures, true);
      }
      this.emitMultiplayerHud();
    }
  }

  private clearRemotePlayers(): void {
    for (const avatar of this.remoteAvatars.values()) {
      avatar.dispose(this.scene);
    }
    this.remoteAvatars.clear();
    this.remoteHitMeshes.length = 0;
    this.roomPlayers = [];
  }

  private rebuildRemoteHitMeshes(): void {
    this.remoteHitMeshes.length = 0;
    for (const avatar of this.remoteAvatars.values()) {
      this.remoteHitMeshes.push(...avatar.hitMeshes);
    }
  }

  public selectSlot(slotIndex: 0 | 1): void {
    if (this.phase !== 'playing') return;
    if (switchSlotState(this.weaponState, slotIndex)) {
      this.syncActiveSlotVisibility();
      this.rebuildFirstPersonHands(false);
      this.rebuildLocalAvatar(false);
      this.recoilOffset = 0.08;
      this.isAiming = false;
      this.emitHud();
    }
  }

  public triggerReload(): void {
    if (this.phase !== 'playing') return;
    if (beginReload(this.weaponState, this.loadout, performance.now())) {
      this.isAiming = false;
      this.audio.playReload();
      this.emitHud();
    }
  }

  private tryLockPointer(): void {
    try {
      const req = this.renderer.domElement.requestPointerLock?.();
      if (req && typeof (req as Promise<void>).catch === 'function') {
        (req as Promise<void>).catch(() => undefined);
      }
    } catch {
      // Ignore
    }
  }

  private clearHeldInputs(): void {
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.isSprinting = false;
    this.isFiring = false;
    this.isAiming = false;
    this.isMouseDragging = false;
    this.isPreviewDragging = false;
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(
      createHudSnapshot(this.weaponState, this.loadout, this.isAiming, this.isPointerLocked),
    );
  }

  private emitMultiplayerHud(): void {
    this.callbacks.onMultiplayerHudUpdate({
      roomCode: this.roomCode,
      mapId: this.activeMapId,
      selfId: this.selfId,
      hp: this.localHp,
      maxHp: this.localMaxHp,
      alive: this.localAlive,
      deaths: this.localDeaths,
      killedBy: this.killedBy,
      respawnAtMs: this.respawnAtMs,
      players: this.roomPlayers,
      killFeed: this.killFeed,
      incomingHitId: this.incomingHitId,
      scoreboardOpen: this.scoreboardOpen,
    });
  }

  private emitDamageSensor(): void {
    const nowPerf = performance.now();
    this.incomingDamageEvents = pruneExpiredDamageEvents(this.incomingDamageEvents, nowPerf);
    const snapshot = buildDamageSensorSnapshot(
      this.incomingDamageEvents,
      {
        x: this.playerPos.x,
        y: this.playerPos.y,
        z: this.playerPos.z,
      },
      this.playerYaw,
      nowPerf,
      this.totalHitsTaken,
    );
    this.hadActiveSensorLastEmit = snapshot.arcs.length > 0 || snapshot.lastHit !== null;
    this.lastSensorEmitMs = nowPerf;
    this.callbacks.onDamageSensorUpdate(snapshot);
  }

  private pushLocalMoveSync(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastMoveSyncMs < 50) return;
    this.lastMoveSyncMs = now;
    const weaponId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const custom = getWeaponCustomization(this.loadout, weaponId);
    const isMoving =
      (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) &&
      this.canJump;
    this.callbacks.onLocalMoveSync({
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.playerYaw,
      pitch: this.playerPitch,
      weaponId,
      customization: custom,
      avatar: this.avatarCustomization,
      isAiming: this.isAiming,
      isMoving,
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }

    if (this.phase === 'title') {
      if (e.code === 'KeyB') {
        e.preventDefault();
        this.openArsenal();
      } else if (e.code === 'KeyO') {
        e.preventDefault();
        this.callbacks.onOpenSettings?.();
      }
      return;
    }

    if (this.phase === 'customizing') {
      if (e.code === 'Escape' || e.code === 'KeyB') {
        e.preventDefault();
        this.closeArsenal(true);
      }
      return;
    }

    if (e.code === 'KeyB') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.openArsenal();
        return;
      }
    }

    if (e.code === 'KeyO') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.callbacks.onOpenSettings?.();
        return;
      }
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (this.phase === 'playing') {
        e.preventDefault();
        this.pausePlay();
        return;
      } else if (this.phase === 'paused' && e.code === 'KeyP') {
        e.preventDefault();
        this.resumePlay(true);
        return;
      }
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'KeyV') {
      e.preventDefault();
      this.toggleCameraPerspective();
      return;
    }

    if (e.code === 'Tab') {
      e.preventDefault();
      if (!this.scoreboardOpen) {
        this.scoreboardOpen = true;
        this.emitMultiplayerHud();
      }
      return;
    }

    if (!this.localAlive) return;

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.moveForward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.moveBackward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.moveLeft = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.moveRight = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isSprinting = true;
        break;
      case 'Space':
        if (this.canJump) {
          this.velocity.y += 7.5;
          this.canJump = false;
        }
        break;
      case 'KeyR':
        this.triggerReload();
        break;
      case 'Digit1':
        this.selectSlot(0);
        break;
      case 'Digit2':
        this.selectSlot(1);
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Tab' && this.scoreboardOpen) {
      e.preventDefault();
      this.scoreboardOpen = false;
      this.emitMultiplayerHud();
      return;
    }

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.moveForward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.moveBackward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.moveLeft = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.moveRight = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isSprinting = false;
        break;
    }
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase === 'customizing') {
      if (e.target === this.renderer.domElement && e.button === 0) {
        this.isPreviewDragging = true;
        this.previewDragX = e.clientX;
        this.previewDragY = e.clientY;
      }
      return;
    }

    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;

    if (e.button === 0) {
      this.isFiring = true;
      this.isMouseDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.fireWeapon();
      if (!this.isPointerLocked) {
        this.tryLockPointer();
      }
    } else if (e.button === 2) {
      this.isAiming = true;
      this.syncAimVisualImmediate();
      this.emitHud();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase === 'customizing') {
      if (this.isPreviewDragging) {
        const dx = e.clientX - this.previewDragX;
        const dy = e.clientY - this.previewDragY;
        this.previewDragX = e.clientX;
        this.previewDragY = e.clientY;
        this.previewYaw += dx * 0.01;
        this.previewPitch = THREE.MathUtils.clamp(this.previewPitch + dy * 0.008, -0.5, 0.5);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    const baseFov = this.settings.fov;
    const zoomRatio = this.isAiming ? Math.max(0.32, this.camera.fov / Math.max(60, baseFov)) : 1;
    const sensScale =
      this.settings.mouseSensitivity * (this.isAiming ? this.settings.adsSensitivity : 1) * zoomRatio;
    const ySign = this.settings.invertY ? -1 : 1;

    if (this.isPointerLocked) {
      if (performance.now() - this.pointerLockTimestamp < 50) {
        return;
      }
      if (Math.abs(e.movementX) > 450 || Math.abs(e.movementY) > 450) {
        return;
      }
      const dx = THREE.MathUtils.clamp(e.movementX, -180, 180);
      const dy = THREE.MathUtils.clamp(e.movementY, -180, 180);
      this.playerYaw -= dx * 0.002 * sensScale;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - dy * 0.002 * sensScale * ySign,
        -Math.PI / 2.2,
        Math.PI / 2.2,
      );
      return;
    }

    if (this.isMouseDragging) {
      if (e.clientX === 0 && e.clientY === 0) {
        return;
      }
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      if (Math.abs(dx) > 220 || Math.abs(dy) > 220) {
        return;
      }
      this.playerYaw -= dx * 0.0022 * sensScale;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - dy * 0.0022 * sensScale * ySign,
        -Math.PI / 2.2,
        Math.PI / 2.2,
      );
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.isFiring = false;
      this.isMouseDragging = false;
      this.isPreviewDragging = false;
    } else if (e.button === 2) {
      if (this.isAiming) {
        this.isAiming = false;
        this.syncAimVisualImmediate();
        this.emitHud();
      }
    }
  };

  private isZoomedScopeActive(): boolean {
    const activeId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const activeCustom = getWeaponCustomization(this.loadout, activeId);
    return (
      this.isAiming && (activeCustom.optic === 'sniper_scope' || activeCustom.optic === 'acog')
    );
  }

  private syncAimVisualImmediate(): void {
    const activeId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const activeSpec = getWeaponSpecById(activeId);
    const activeCustom = getWeaponCustomization(this.loadout, activeId);
    const activeStats = getEffectiveWeaponStats(activeSpec, activeCustom);
    const isZoomedOptic =
      activeCustom.optic === 'sniper_scope' || activeCustom.optic === 'acog';
    const isZoomedScopeView = this.isAiming && isZoomedOptic;
    const isThirdPerson = this.settings.cameraMode === 'third_person' && !isZoomedScopeView;

    this.weaponPivot.visible =
      this.phase === 'playing' && this.localAlive && !isZoomedScopeView && !isThirdPerson;
    this.localAvatarGroup.visible =
      this.phase === 'playing' && this.localAlive && isThirdPerson;

    if (isZoomedScopeView || (!this.isAiming && isZoomedOptic) || this.isSoftwareGl) {
      this.camera.fov = this.isAiming
        ? Math.min(this.settings.fov, activeStats.adsFov)
        : this.settings.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') {
      e.preventDefault();
    }
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.isPointerLocked = locked;
    if (locked) {
      this.pointerWasLockedInPlay = true;
      this.pointerLockTimestamp = performance.now();
    } else if (this.phase === 'playing' && this.pointerWasLockedInPlay) {
      this.pausePlay();
      return;
    }
    this.emitHud();
  };

  private onBlur = (): void => {
    this.clearHeldInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private onResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.updatePreviewFraming();
    this.renderer.render(this.scene, this.camera);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLossChange(true);
  };

  private onContextRestored = (): void => {
    this.callbacks.onContextLossChange(false);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private fireWeapon(): void {
    if (!this.localAlive) return;
    const now = performance.now();
    const spec = commitShot(this.weaponState, this.loadout, now);

    if (!spec) {
      if (
        !this.weaponState.isReloading &&
        this.weaponState.ammoBySlot[this.weaponState.currentSlotIndex] <= 0
      ) {
        this.triggerReload();
      }
      return;
    }

    const custom = getWeaponCustomization(this.loadout, spec.id);
    const stats = getEffectiveWeaponStats(spec, custom);

    this.audio.playShot(spec.category, stats.isSuppressed, spec.id);
    this.recoilOffset = Math.min(this.recoilOffset + stats.recoil, 0.16);
    const kick = stats.cameraRecoil * (this.isAiming ? 0.65 : 1.0);
    this.recoilPitch += kick;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch + kick,
      -Math.PI / 2.2,
      Math.PI / 2.2,
    );
    if (this.settings.cameraShake) {
      this.cameraShakeTrauma = Math.min(
        1,
        this.cameraShakeTrauma + (spec.category === 'shotgun' ? 0.28 : 0.14),
      );
    }

    const isThirdPerson =
      this.settings.cameraMode === 'third_person' && !this.isZoomedScopeActive();

    if (isThirdPerson && this.localAvatarMuzzle) {
      this.localAvatarGroup.updateMatrixWorld(true);
      this.localAvatarMuzzle.getWorldPosition(_vecA);
      this.muzzleFlashMesh.position.set(0, -10, 0);
    } else {
      const muzzleObj = this.slotMuzzles[this.weaponState.currentSlotIndex];
      if (muzzleObj) {
        muzzleObj.getWorldPosition(_vecA);
        this.muzzleFlashMesh.position.copy(muzzleObj.position);
      } else {
        _vecA.copy(this.playerPos);
      }
    }
    this.muzzleFlashMesh.scale.setScalar(stats.muzzleFlashScale);
    this.muzzleFlashMat.opacity = isThirdPerson
      ? 0
      : Math.min(0.95, 0.85 * stats.muzzleFlashScale);
    this.muzzleFlashLight.position.copy(_vecA);
    this.muzzleFlashLight.intensity = 10 * stats.muzzleFlashScale;
    this.muzzleFlashTimer = 0.048;

    // Resolve center-reticle aim direction (converges accurately in 3rd-person, straight from eye in 1st-person)
    if (isThirdPerson) {
      this.camera.updateMatrixWorld(true);
      _vecD.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const minCamDist = Math.max(0.5, this.camera.position.distanceTo(this.playerPos) * 0.85);
      this.raycaster.set(this.camera.position, _vecD);

      const camPlayerHits = this.raycaster.intersectObjects(this.remoteHitMeshes, false);
      const camEnvHits = this.raycaster.intersectObjects(this.environmentColliders, false);
      const validPlayerHit = camPlayerHits.find((h) => {
        if (h.distance < minCamDist) return false;
        const ud = h.object.userData as Partial<RemotePlayerUserData> | undefined;
        const av = ud?.playerId ? this.remoteAvatars.get(ud.playerId) : undefined;
        return Boolean(av && av.group.visible);
      });
      const validEnvHit = camEnvHits.find((h) => h.distance >= minCamDist);

      if (validPlayerHit && (!validEnvHit || validPlayerHit.distance <= validEnvHit.distance)) {
        _aimTarget.copy(validPlayerHit.point);
      } else if (validEnvHit) {
        _aimTarget.copy(validEnvHit.point);
      } else {
        _aimTarget.copy(this.camera.position).addScaledVector(_vecD, 80);
      }
      _baseAimDir.copy(_aimTarget).sub(this.playerPos).normalize();
      _aimQuat.setFromUnitVectors(_forwardRef, _baseAimDir);
    } else {
      _eulerOffset.set(this.playerPitch, this.playerYaw, 0, 'YXZ');
      _aimQuat.setFromEuler(_eulerOffset);
    }

    const pellets = generatePelletOffsets(stats.pellets, stats.spreadRad, this.isAiming);
    const hitClaims: ShotHitClaim[] = [];
    const tracerSegments: TracerSegment[] = [];

    for (let pIdx = 0; pIdx < pellets.length; pIdx++) {
      const offset = pellets[pIdx];
      _eulerOffset.set(offset.pitch, offset.yaw, 0, 'YXZ');
      _quatOffset.setFromEuler(_eulerOffset);

      _rayDir.set(0, 0, -1).applyQuaternion(_quatOffset).applyQuaternion(_aimQuat).normalize();
      this.raycaster.set(this.playerPos, _rayDir);

      const playerHits = this.raycaster.intersectObjects(this.remoteHitMeshes, false);
      const envHits = this.raycaster.intersectObjects(this.environmentColliders, false);

      const closestPlayer = playerHits.find((h) => {
        const ud = h.object.userData as Partial<RemotePlayerUserData> | undefined;
        const av = ud?.playerId ? this.remoteAvatars.get(ud.playerId) : undefined;
        return Boolean(av && av.group.visible);
      }) ?? null;
      const closestEnv = envHits.length > 0 ? envHits[0] : null;

      if (
        closestPlayer &&
        (!closestEnv || closestPlayer.distance <= closestEnv.distance)
      ) {
        const userData = closestPlayer.object.userData as Partial<RemotePlayerUserData> | undefined;
        if (userData?.playerId) {
          const isHead = Boolean(userData.isHead);
          hitClaims.push({
            victimId: userData.playerId,
            isHead,
            hitPoint: {
              x: closestPlayer.point.x,
              y: closestPlayer.point.y,
              z: closestPlayer.point.z,
            },
          });

          _vecB.copy(closestPlayer.point);
          if (closestPlayer.face) {
            _vecC
              .copy(closestPlayer.face.normal)
              .transformDirection(closestPlayer.object.matrixWorld);
          } else {
            _vecC.set(0, 1, 0);
          }
          this.spawnImpactSparks(_vecB, _vecC, true, stats.pellets > 1 ? 3 : 8);
          this.spawnTracer(_vecA, closestPlayer.point);
          tracerSegments.push({
            start: { x: _vecA.x, y: _vecA.y, z: _vecA.z },
            end: {
              x: closestPlayer.point.x,
              y: closestPlayer.point.y,
              z: closestPlayer.point.z,
            },
          });
          continue;
        }
      }

      if (closestEnv) {
        if (closestEnv.face) {
          _vecC.copy(closestEnv.face.normal).transformDirection(closestEnv.object.matrixWorld);
        } else {
          _vecC.set(0, 1, 0);
        }
        this.spawnImpactSparks(closestEnv.point, _vecC, false, stats.pellets > 1 ? 2 : 5);
        this.placeBulletHole(closestEnv.point, _vecC);
        this.spawnTracer(_vecA, closestEnv.point);
        tracerSegments.push({
          start: { x: _vecA.x, y: _vecA.y, z: _vecA.z },
          end: { x: closestEnv.point.x, y: closestEnv.point.y, z: closestEnv.point.z },
        });
      } else {
        _vecB.copy(this.playerPos).addScaledVector(_rayDir, 80);
        this.spawnTracer(_vecA, _vecB);
        tracerSegments.push({
          start: { x: _vecA.x, y: _vecA.y, z: _vecA.z },
          end: { x: _vecB.x, y: _vecB.y, z: _vecB.z },
        });
      }
    }

    this.callbacks.onLocalFireSync({
      weaponId: spec.id,
      origin: {
        x: this.playerPos.x,
        y: this.playerPos.y,
        z: this.playerPos.z,
      },
      tracers: tracerSegments,
      hits: hitClaims,
    });

    if (this.weaponState.ammoBySlot[this.weaponState.currentSlotIndex] === 0) {
      beginReload(this.weaponState, this.loadout, now + 220);
      this.audio.playReload();
    }

    this.emitHud();
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3): void {
    const tracer = this.tracerPool.find((t) => !t.active) ?? this.tracerPool[0];
    const posAttr = tracer.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, start.x, start.y, start.z);
    posAttr.setXYZ(1, end.x, end.y, end.z);
    posAttr.needsUpdate = true;

    tracer.active = true;
    tracer.life = 0.08;
    tracer.mat.opacity = 0.9;
    tracer.line.visible = true;
  }

  private placeBulletHole(position: THREE.Vector3, normal: THREE.Vector3): void {
    const hole = this.bulletHoles[this.bulletHoleCursor];
    this.bulletHoleCursor = (this.bulletHoleCursor + 1) % this.bulletHoles.length;
    hole.position.copy(position).addScaledVector(normal, 0.01);
    _vecB.copy(position).add(normal);
    hole.lookAt(_vecB);
    hole.visible = true;
  }

  private spawnImpactSparks(
    position: THREE.Vector3,
    normal: THREE.Vector3,
    isTargetHit: boolean,
    count: number,
  ): void {
    const color = isTargetHit ? 0xff4444 : 0xffcc44;
    let spawned = 0;

    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (p.active) continue;
      p.active = true;
      p.maxLife = 0.35 + Math.random() * 0.2;
      p.life = p.maxLife;
      p.mat.color.setHex(color);
      p.mesh.position.copy(position);
      p.mesh.scale.setScalar(0.55);
      p.mesh.visible = true;
      p.vel
        .set(
          (Math.random() - 0.5) * 5,
          Math.random() * 4 + 1,
          (Math.random() - 0.5) * 5,
        )
        .addScaledVector(normal, 3);
      spawned++;
    }
  }

  private spawnExplosionParticles(position: THREE.Vector3): void {
    const count = 20;
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (p.active) continue;
      p.active = true;
      p.maxLife = 0.6 + Math.random() * 0.3;
      p.life = p.maxLife;
      p.mat.color.setHex(spawned % 2 === 0 ? 0x2563eb : 0xf59e0b);
      p.mesh.position.copy(position);
      p.mesh.scale.setScalar(1.4);
      p.mesh.visible = true;
      p.vel.set(
        (Math.random() - 0.5) * 9,
        Math.random() * 7 + 2,
        (Math.random() - 0.5) * 9,
      );
      spawned++;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const syncState = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (syncState === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameTs) / 1000);
    this.lastFrameTs = now;
    const dt = Math.min(rawDt, 0.05);

    this.step(dt, now);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateCameraTransform(dt: number, nowMs = performance.now()): void {
    const isZoomedScopeView = this.isZoomedScopeActive();
    const isThirdPerson = this.settings.cameraMode === 'third_person' && !isZoomedScopeView;

    this.weaponPivot.visible =
      this.phase === 'playing' && this.localAlive && !isZoomedScopeView && !isThirdPerson;
    this.localAvatarGroup.visible =
      (this.phase === 'playing' || this.phase === 'paused') && this.localAlive && isThirdPerson;

    const shakeMag = this.settings.cameraShake
      ? this.cameraShakeTrauma * this.cameraShakeTrauma
      : 0;
    const shakePitch = shakeMag > 0.0001 ? Math.sin(nowMs * 0.047) * shakeMag * 0.015 : 0;
    const shakeYaw = shakeMag > 0.0001 ? Math.cos(nowMs * 0.061) * shakeMag * 0.015 : 0;

    if (!isThirdPerson) {
      this.camera.position.copy(this.playerPos);
      this.camera.rotation.set(
        THREE.MathUtils.clamp(this.playerPitch + shakePitch, -Math.PI / 2.2, Math.PI / 2.2),
        this.playerYaw + shakeYaw,
        0,
        'YXZ',
      );
      return;
    }

    // Update Local Operator Avatar Pose
    this.localAvatarGroup.position.set(
      this.playerPos.x,
      this.playerPos.y - 1.75,
      this.playerPos.z,
    );
    this.localAvatarGroup.rotation.y = this.playerYaw;

    if (this.localAvatarWeaponMount) {
      this.localAvatarWeaponMount.rotation.x = THREE.MathUtils.damp(
        this.localAvatarWeaponMount.rotation.x,
        this.playerPitch * 0.75,
        14,
        dt,
      );
      this.localAvatarWeaponMount.position.x = THREE.MathUtils.damp(
        this.localAvatarWeaponMount.position.x,
        this.isAiming ? 0.16 : 0.24,
        12,
        dt,
      );
    }

    const isMoving =
      (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) &&
      this.canJump;
    if (this.localAvatarLegLeft && this.localAvatarLegRight) {
      if (isMoving) {
        this.localAvatarWalkCycle += dt * (this.isSprinting ? 14 : 10);
        const swing = Math.sin(this.localAvatarWalkCycle) * 0.45;
        this.localAvatarLegLeft.rotation.x = swing;
        this.localAvatarLegRight.rotation.x = -swing;
      } else {
        this.localAvatarLegLeft.rotation.x = THREE.MathUtils.damp(
          this.localAvatarLegLeft.rotation.x,
          0,
          12,
          dt,
        );
        this.localAvatarLegRight.rotation.x = THREE.MathUtils.damp(
          this.localAvatarLegRight.rotation.x,
          0,
          12,
          dt,
        );
      }
    }

    // Over-the-shoulder Third-Person Camera with Wall Pull-in Raycast
    const targetDist = this.settings.thirdPersonDistance * (this.isAiming ? 0.62 : 1.0);
    this.currentThirdPersonDist = THREE.MathUtils.damp(
      this.currentThirdPersonDist,
      targetDist,
      14,
      dt,
    );

    _eulerOffset.set(this.playerPitch, this.playerYaw, 0, 'YXZ');
    _camQuat.setFromEuler(_eulerOffset);
    _camBack.set(0, 0, 1).applyQuaternion(_camQuat);
    _camRight.set(1, 0, 0).applyQuaternion(_camQuat);
    _camUp.set(0, 1, 0).applyQuaternion(_camQuat);

    const shoulderSign = this.settings.thirdPersonShoulder === 'left' ? -1 : 1;
    const lateralOffset = shoulderSign * (this.isAiming ? 0.48 : 0.56);

    // Pivot at operator upper-back/shoulder
    _vecB.set(this.playerPos.x, this.playerPos.y - 0.12, this.playerPos.z);
    _vecC
      .copy(_vecB)
      .addScaledVector(_camRight, lateralOffset)
      .addScaledVector(_camUp, 0.16)
      .addScaledVector(_camBack, this.currentThirdPersonDist);

    _rayDir.copy(_vecC).sub(_vecB);
    const desiredLen = _rayDir.length();
    if (desiredLen > 0.001) {
      _rayDir.divideScalar(desiredLen);
      this.raycaster.set(_vecB, _rayDir);
      const wallHits = this.raycaster.intersectObjects(this.environmentColliders, false);
      if (wallHits.length > 0 && wallHits[0].distance < desiredLen) {
        const clampedLen = Math.max(0.55, wallHits[0].distance - 0.25);
        _vecC.copy(_vecB).addScaledVector(_rayDir, clampedLen);
      }
    }

    if (_vecC.y < 0.42) _vecC.y = 0.42;

    this.camera.position.copy(_vecC);
    this.camera.rotation.set(
      THREE.MathUtils.clamp(this.playerPitch + shakePitch, -Math.PI / 2.2, Math.PI / 2.2),
      this.playerYaw + shakeYaw,
      0,
      'YXZ',
    );
  }

  private step(dt: number, nowMs: number): void {
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleFlashMat.opacity = 0;
        this.muzzleFlashLight.intensity = 0;
      }
    }

    if (this.cameraShakeTrauma > 0) {
      this.cameraShakeTrauma = Math.max(0, this.cameraShakeTrauma - dt * 2.4);
    }

    let simDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      simDt = 0;
    }

    if (this.phase === 'customizing') {
      this.weaponPivot.visible = false;
      this.localAvatarGroup.visible = false;
      this.previewPivot.visible = true;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 55, 10, dt);
      this.camera.updateProjectionMatrix();

      if (!this.isPreviewDragging) {
        this.previewYaw += dt * 0.42;
      }
      this.previewContainer.rotation.y = this.previewYaw;
      this.previewContainer.rotation.x = this.previewPitch;
      return;
    }

    if (this.phase === 'title') {
      this.simTime += dt;
      this.weaponPivot.visible = false;
      this.localAvatarGroup.visible = false;
      this.previewPivot.visible = false;
      const angle = this.simTime * 0.2;
      this.camera.position.set(
        Math.sin(angle) * 12.5,
        7.4 + Math.sin(this.simTime * 0.35) * 0.35,
        19.0,
      );
      this.camera.lookAt(0, 1.8, -1);
      return;
    }

    if (this.phase === 'paused') {
      for (const avatar of this.remoteAvatars.values()) {
        avatar.update(dt);
      }
      return;
    }

    // --- PLAYING PHASE ---
    this.previewPivot.visible = false;
    this.simTime += simDt;

    if (updateReloadProgress(this.weaponState, this.loadout, nowMs)) {
      this.emitHud();
    }

    for (const avatar of this.remoteAvatars.values()) {
      avatar.update(simDt);
    }

    if (
      (this.incomingDamageEvents.length > 0 || this.hadActiveSensorLastEmit) &&
      nowMs - this.lastSensorEmitMs >= 55
    ) {
      this.emitDamageSensor();
    }

    const activeId = this.loadout.slots[this.weaponState.currentSlotIndex];
    const activeSpec = getWeaponSpecById(activeId);
    const activeCustom = getWeaponCustomization(this.loadout, activeId);
    const activeStats = getEffectiveWeaponStats(activeSpec, activeCustom);

    if (this.localAlive && this.isFiring && activeSpec.automatic) {
      this.fireWeapon();
    }

    const damping = Math.exp(-10 * dt);
    this.velocity.x *= damping;
    this.velocity.z *= damping;
    this.velocity.y -= 22.0 * dt;

    if (this.localAlive) {
      this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
      this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
      if (this.direction.lengthSq() > 0) {
        this.direction.normalize();
      }

      const speed = this.isSprinting ? 75.0 : 45.0;
      if (this.moveForward || this.moveBackward) {
        this.velocity.z -= this.direction.z * speed * dt;
      }
      if (this.moveLeft || this.moveRight) {
        this.velocity.x -= this.direction.x * speed * dt;
      }
    }

    _playerForward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    _playerRight.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

    this.playerPos.addScaledVector(_playerRight, -this.velocity.x * dt);
    this.playerPos.addScaledVector(_playerForward, -this.velocity.z * dt);
    this.playerPos.y += this.velocity.y * dt;

    // Arena AABB Obstacle & Floor Collision
    const playerRadius = 0.45;
    let groundEyeY = 1.75;
    for (let i = 0; i < this.arenaBoxes.length; i++) {
      const box = this.arenaBoxes[i];
      const feetY = this.playerPos.y - 1.75;
      const inX =
        this.playerPos.x > box.minX - playerRadius &&
        this.playerPos.x < box.maxX + playerRadius;
      const inZ =
        this.playerPos.z > box.minZ - playerRadius &&
        this.playerPos.z < box.maxZ + playerRadius;
      if (!inX || !inZ) continue;

      if (feetY >= box.topY - 0.55 && this.velocity.y <= 0) {
        groundEyeY = Math.max(groundEyeY, box.topY + 1.75);
      } else if (feetY < box.topY - 0.45) {
        const pushLeft = this.playerPos.x - (box.minX - playerRadius);
        const pushRight = box.maxX + playerRadius - this.playerPos.x;
        const pushFront = this.playerPos.z - (box.minZ - playerRadius);
        const pushBack = box.maxZ + playerRadius - this.playerPos.z;
        const minPush = Math.min(pushLeft, pushRight, pushFront, pushBack);
        if (minPush === pushLeft) this.playerPos.x = box.minX - playerRadius;
        else if (minPush === pushRight) this.playerPos.x = box.maxX + playerRadius;
        else if (minPush === pushFront) this.playerPos.z = box.minZ - playerRadius;
        else this.playerPos.z = box.maxZ + playerRadius;
      }
    }

    if (this.playerPos.y <= groundEyeY) {
      this.velocity.y = 0;
      this.playerPos.y = groundEyeY;
      this.canJump = true;
    }

    const bounds = getArenaMapById(this.activeMapId).bounds;
    this.playerPos.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.playerPos.x));
    this.playerPos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, this.playerPos.z));

    this.pushLocalMoveSync(false);

    if (this.recoilPitch > 0.0001) {
      const recovered = this.recoilPitch * (1 - Math.exp(-9 * dt));
      this.recoilPitch -= recovered;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - recovered,
        -Math.PI / 2.2,
        Math.PI / 2.2,
      );
    }

    const baseFov = this.settings.fov;
    const targetFov = this.isAiming ? Math.min(baseFov, activeStats.adsFov) : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, activeStats.adsSpeed, dt);
      this.camera.updateProjectionMatrix();
    }

    this.updateCameraTransform(dt, nowMs);

    const basePos = this.isAiming ? activeStats.adsPos : activeSpec.hipPos;
    _vecA.set(basePos.x, basePos.y, basePos.z);

    const isMoving =
      (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) &&
      this.canJump;
    if (isMoving) {
      const bobSpeed = this.isSprinting ? 14 : 9;
      const bobAmount = this.isAiming ? 0.003 : 0.012;
      this.bobTimer += dt * bobSpeed;
      _vecA.x += Math.cos(this.bobTimer * 0.5) * bobAmount;
      _vecA.y += Math.abs(Math.sin(this.bobTimer)) * bobAmount;
    }

    this.recoilOffset = THREE.MathUtils.damp(this.recoilOffset, 0, 14, dt);
    _vecA.z += this.recoilOffset;

    if (this.weaponState.isReloading) {
      _vecA.y -= 0.14;
      this.weaponPivot.rotation.x = THREE.MathUtils.damp(
        this.weaponPivot.rotation.x,
        -0.45,
        10,
        dt,
      );
    } else {
      this.weaponPivot.rotation.x = THREE.MathUtils.damp(
        this.weaponPivot.rotation.x,
        this.recoilOffset * 1.8,
        14,
        dt,
      );
    }

    const alpha = 1 - Math.exp(-20 * dt);
    this.weaponPivot.position.lerp(_vecA, alpha);

    const shake = this.settings.cameraShake
      ? this.cameraShakeTrauma * this.cameraShakeTrauma
      : 0;
    this.weaponPivot.rotation.z = Math.sin(nowMs * 0.05) * shake * 0.04;

    for (let i = 0; i < this.tracerPool.length; i++) {
      const t = this.tracerPool[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        t.line.visible = false;
      } else {
        t.mat.opacity = Math.max(0, t.life / 0.08);
      }
    }

    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        p.vel.y -= 15 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.scale.setScalar(Math.max(0.01, (p.life / p.maxLife) * 1.3));
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          m.dispose();
        }
      }
    });

    for (const tex of this.camoTextures.values()) {
      tex.dispose();
    }
    this.camoTextures.clear();

    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
