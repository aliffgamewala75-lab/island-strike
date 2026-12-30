import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import {
  ARMOR_MAX_DURABILITY,
  ARMOR_REDUCTION,
  BOT_NAMES,
  CHARACTERS,
  MAP_DICT,
  RARITY_COLORS,
  RARITY_DAMAGE_MULT,
  SCOPE_LABELS,
  SCOPE_ZOOM_FOV,
  VEHICLE_SPECS,
  WEAPONS,
  WEAPON_MAP,
  getScaledBotDifficulty,
  getWeaponScopeInfo,
} from './catalog';
import {
  ACTIVE_SKILL_MAP,
  ADVANCED_PET_MAP,
  EVO_WEAPONS,
  SUPER_MEDKIT_CONFIG,
  getPetCooldown,
} from './advancedCatalog';
import {
  PetRig,
  RiggedCharacter,
  buildCharacter,
  buildCharacterDef,
  buildGlooWall,
  buildLootBox,
  buildPet,
  buildTransportPlane,
  buildVehicle,
} from './models';
import { ColliderBox, RampCollider, getGroundHeight, getWalkableSurfaceY } from './terrain';
import { TextureBundle, createProceduralTextures } from './textures';
import {
  BotDifficulty,
  BotPersonality,
  CustomMapPreset,
  EmoteId,
  EquippedWeaponState,
  FloatingDamage,
  GameMode,
  GameSettings,
  HitZone,
  HudSnapshot,
  KillFeedItem,
  LoadoutSelection,
  LootRarity,
  MapId,
  MatchPhase,
  MinimapSnapshot,
  AdvancedPetId,
  CraftlandMap,
  CustomRoomConfig,
  EquippedSkills,
  NearbyPrompt,
  RemovableScopeType,
  ScopeType,
  Stance,
  ThermalTarget,
  TrainingZone,
  VehicleType,
  VendingItemDef,
  MatchLoadoutItemId,
} from './types';
import { TrainingTarget, buildCloudLayer, buildSkyDome, buildWorld } from './worldBuilder';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

interface Actor {
  id: string;
  name: string;
  isPlayer: boolean;
  isBot: boolean;
  team: number; // 0 = player team, 1+ = enemy teams/solo
  rig: RiggedCharacter;
  charId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  shield: number;
  maxShield: number;
  vestLevel: number;
  vestDurability: number;
  vestMaxDurability: number;
  helmetLevel: number;
  helmetDurability: number;
  helmetMaxDurability: number;
  backpackLevel: number;
  alive: boolean;
  knocked: boolean;
  bleedoutTimer: number;
  reviveProgress: number;
  stance: Stance;
  weapons: (EquippedWeaponState | null)[];
  activeSlot: number;
  glooWalls: number;
  medkits: number;
  firstAids: number;
  grenades: number;
  smokes: number;
  fireCooldown: number;
  shootKick: number;
  reloadTimer: number;
  reloadTotal: number;
  healTimer: number;
  healTotal: number;
  healAmount: number;
  abilityActiveTimer: number;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  inVehicleId: string | null;
  // Parachute
  inPlane: boolean;
  freefall: boolean;
  parachuting: boolean;
  planeJumpFrac: number;
  dropTargetX: number;
  dropTargetZ: number;
  // AI fields
  personality: BotPersonality;
  aiState: 'loot' | 'roam' | 'fight' | 'zone' | 'heal' | 'revive';
  aiTimer: number;
  aiTargetX: number;
  aiTargetZ: number;
  aiStrafeDir: number;
  aiEnemyId: string | null;
  aiGlooCooldown: number;
  aiGrenadeCooldown: number;
  kills: number;
  damageDealt: number;
  revealedTimer: number;
  lastShotTime: number;
  hitFlashTimer: number;
  ac80TargetId: string | null;
  ac80Streak: number;
}

interface LootItem {
  id: string;
  kind: string; // 'weapon:ranger_ar' | 'ammo' | 'medkit' | 'firstaid' | 'vest' | 'helmet' | 'backpack' | 'gloo' | 'grenade' | 'smoke'
  label: string;
  rarity: LootRarity;
  level?: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface GlooWallEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  collider: ColliderBox;
}

interface VehicleEntity {
  id: string;
  type: VehicleType;
  mesh: THREE.Group;
  wheels: THREE.Object3D[];
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  hp: number;
  maxHp: number;
  fuel: number;
  driverId: string | null;
  destroyed: boolean;
  engineTimer: number;
}

interface TracerEffect {
  line: THREE.Line;
  life: number;
}

interface ProjectileEntity {
  kind: 'grenade' | 'smoke';
  ownerId: string;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
}

interface SmokeCloud {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ParticleBurst {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const ZONE_STAGES = [
  { wait: 28, shrink: 22, radius: 145, dps: 2.0 },
  { wait: 24, shrink: 20, radius: 95, dps: 4.5 },
  { wait: 20, shrink: 18, radius: 58, dps: 8.0 },
  { wait: 16, shrink: 16, radius: 32, dps: 13.0 },
  { wait: 14, shrink: 14, radius: 14, dps: 20.0 },
  { wait: 10, shrink: 12, radius: 3.5, dps: 30.0 },
];

export interface MatchEndPayload {
  mode: GameMode;
  mapId: MapId;
  result: 'victory' | 'defeat';
  placement: number;
  totalParticipants: number;
  kills: number;
  damage: number;
  headshots: number;
  glooPlaced: number;
  survivalSec: number;
  lootCollected: number;
  xpEarned: number;
  coinsEarned: number;
  gemsEarned: number;
  rankDelta: number;
  isRanked: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMinimapUpdate: (mm: MinimapSnapshot) => void;
  onMatchEnd: (res: MatchEndPayload) => void;
  onSupplyStation?: () => void;
  onVendingOpen?: () => void;
}

export class IslandStrikeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureBundle;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;
  private callbacks: EngineCallbacks;

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Mode & state
  private inLobby = true;
  private paused = false;
  private phase: MatchPhase = 'idle';
  private mode: GameMode = 'br_solo';
  private mapId: MapId = 'solara';
  private difficulty: BotDifficulty = 'normal';
  private customPreset: CustomMapPreset | null = null;
  private loadout: LoadoutSelection;
  private settings: GameSettings;
  private playerName = 'Striker';
  private playerLevel = 1;
  private playerRp = 180;

  // Groups
  private lobbyGroup = new THREE.Group();
  private worldGroup: THREE.Group | null = null;
  private worldWaterMesh: THREE.Mesh | null = null;
  private worldCloudGroup: THREE.Group | null = null;
  private lobbyCloudGroup: THREE.Group | null = null;
  private fxGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private lobbyRig: RiggedCharacter | null = null;
  private lobbyPet: PetRig | null = null;
  private lobbyTurntableYaw = 0.25;
  private lobbyDragging = false;
  private lobbyLastX = 0;
  private lobbyEmote: EmoteId = 'idle';
  private lobbyEmoteTimer = 0;
  private playerGlooPlaced = 0;

  // World data
  private colliders: ColliderBox[] = [];
  private ramps: RampCollider[] = [];
  private actors: Actor[] = [];
  private playerActor: Actor | null = null;
  private playerPet: PetRig | null = null;
  private loots: LootItem[] = [];
  private glooWalls: GlooWallEntity[] = [];
  private vehicles: VehicleEntity[] = [];
  private trainingTargets: TrainingTarget[] = [];
  private supplyStations: { x: number; y: number; z: number }[] = [];
  private vendingMachines: { x: number; y: number; z: number }[] = [];
  private revivalPoints: { x: number; y: number; z: number }[] = [];
  private ziplines: { ax: number; ay: number; az: number; bx: number; by: number; bz: number }[] = [];
  private launchPads: { x: number; y: number; z: number; dirX: number; dirZ: number }[] = [];
  private arsenals: { x: number; y: number; z: number; opened?: boolean }[] = [];
  private airdrops: {
    id: string;
    x: number;
    y: number;
    targetY: number;
    z: number;
    landed: boolean;
    opened: boolean;
    mesh: THREE.Group;
  }[] = [];
  private airdropSpawnTimer = 26;
  private redZone = {
    active: false,
    x: 0,
    z: 0,
    radius: 36,
    timer: 32,
    bombTimer: 2.0,
    mesh: null as THREE.Mesh | null,
  };
  private playerMatchCoins = 0;
  private playerReviveCards = 1;
  private playerLootCollected = 0;
  private scopeInventory: Record<RemovableScopeType, number> = {
    red_dot: 0,
    '2x': 0,
    '4x': 0,
    thermal: 0,
  };
  private silencers = 0;
  private extendedMags = 0;
  private superMedkits = 0;
  private inhalers = 0;
  private repairKits = 0;
  private glooChips = 0;
  private portalCharges = 0;
  private uavTimer = 0;
  private droneTimer = 0;
  // Advanced Systems State
  private equippedSkills: EquippedSkills = {
    active: 'speed_surge',
    passives: ['swift_runner', 'armor_breaker', 'quick_healer'],
  };
  private activeAdvPet: AdvancedPetId = 'waggor_bot';
  private activePetLevel = 1;
  private petAbilityCooldown = 0;
  private petAbilityMaxCooldown = 60;
  private evoLevels: Record<string, number> = {};
  private matchLoadout: MatchLoadoutItemId[] = ['bonfire', 'supply_crate'];
  private customRoomConfig: CustomRoomConfig | null = null;
  private craftlandMap: CraftlandMap | null = null;
  private glooMakerCharge = 0;
  private glooMakerCharges = 0;
  private bonfireCharges = 0;
  private bonfireZones: { x: number; y: number; z: number; timer: number; mesh: THREE.Group }[] = [];
  private launchPadCharges = 1;
  private miniLaunchPadCharges = 1;
  private bountyPending = false;
  private scannerTimer = 0;
  private camouflageTimer = 0;
  private energyMasterTimer = 0;
  private activeMatchEmote: EmoteId | null = null;
  private activeMatchEmoteTimer = 0;
  private trainingZone: TrainingZone = 'target_range';
  private shotsFired = 0;
  private shotsHit = 0;
  private ziplineRide: {
    ax: number;
    ay: number;
    az: number;
    bx: number;
    by: number;
    bz: number;
    t: number;
  } | null = null;
  private tracers: TracerEffect[] = [];
  private projectiles: ProjectileEntity[] = [];
  private smokeClouds: SmokeCloud[] = [];
  private particles: ParticleBurst[] = [];

  // Plane & Safe zone
  private planeMesh: THREE.Group | null = null;
  private planeStart = new THREE.Vector2(-190, -120);
  private planeEnd = new THREE.Vector2(190, 120);
  private planeProgress = 0;
  private zoneMesh: THREE.Mesh | null = null;
  private zoneX = 0;
  private zoneZ = 0;
  private zoneRadius = 235;
  private nextZoneX = 0;
  private nextZoneZ = 0;
  private nextZoneRadius = 145;
  private zoneStage = 0;
  private zoneTimer = 28;
  private zoneShrinking = false;
  private zoneShrinkStartRadius = 235;
  private zoneShrinkStartX = 0;
  private zoneShrinkStartZ = 0;

  // Match counters
  private elapsedTime = 0;
  private survivalSec = 0;
  private totalParticipants = 0;
  private headshots = 0;
  private roundNumber = 1;
  private maxRounds = 7;
  private roundTimer = 0;
  private teamScore = 0;
  private enemyScore = 0;
  private csCurrency = 800;
  private roundMessage = '';
  private roundWinner: 'team' | 'enemy' | null = null;
  private loneWolfPickWeapon = false;
  private trainingHits = 0;
  private trainingScore = 0;
  private lastResult: MatchEndPayload | null = null;
  private noticeText = '';
  private noticeTimer = 0;
  private matchEnded = false;

  // UI feedback
  private killFeed: KillFeedItem[] = [];
  private killFeedSeq = 1;
  private floatingDamages: FloatingDamage[] = [];
  private dmgSeq = 1;
  private hitMarkerTimer = 0;
  private hitMarkerHeadshot = false;
  private lastHitZone: HitZone | null = null;
  private lastHitArmor = false;
  private damageFlashTimer = 0;
  private screenShake = 0;

  // Camera & Input
  private camYaw = 0;
  private camPitch = 0.22;
  private isADS = false;
  private sprintLocked = false;
  private glooPreviewActive = false;
  private glooPreviewMesh: THREE.Group | null = null;
  private glooPreviewValid = false;
  private glooPreviewPos = new THREE.Vector3();
  private keys = new Set<string>();
  private mouseFiring = false;
  private touchFiring = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private vehicleInput = { throttle: 0, steer: 0, brake: false, handbrake: false };
  private hudEmitAccum = 0;
  private mmEmitAccum = 0;
  private idSeq = 1;
  private lastFrameTs = 0;
  private nearbyPrompt: NearbyPrompt | null = null;
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: () => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(
    container: HTMLElement,
    initialLoadout: LoadoutSelection,
    initialSettings: GameSettings,
    playerName: string,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.loadout = { ...initialLoadout };
    this.settings = { ...initialSettings };
    this.playerName = playerName || 'Striker';
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, this.settings.graphics === 'high' || this.settings.graphics === 'ultra' ? 2 : 1.5)
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / Math.max(1, h), 0.15, 1150);

    // Three-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight('#a8d4f5', '#556644', 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff1cf', 1.85);
    this.sunLight.position.set(85, 130, 75);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadowQuality !== 'off';
    this.sunLight.shadow.mapSize.set(
      this.settings.shadowQuality === 'high' ? 2048 : 1024,
      this.settings.shadowQuality === 'high' ? 2048 : 1024
    );
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    this.sunLight.shadow.camera.left = -95;
    this.sunLight.shadow.camera.right = 95;
    this.sunLight.shadow.camera.top = 95;
    this.sunLight.shadow.camera.bottom = -95;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    this.rimLight.position.set(-70, 50, -80);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.lobbyGroup, this.entityGroup, this.fxGroup);

    this.applyMapAtmosphere(this.mapId);
    this.buildLobbyScene();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    this.boundResize = () => this.onResize();
    this.boundKeyDown = (e) => this.onKeyDown(e);
    this.boundKeyUp = (e) => this.onKeyUp(e);
    this.boundPointerDown = (e) => this.onPointerDown(e);
    this.boundPointerMove = (e) => this.onPointerMove(e);
    this.boundPointerUp = () => {
      this.lobbyDragging = false;
      this.mouseFiring = false;
    };
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundContextLost = (e) => e.preventDefault();
    this.boundContextRestored = () => {};

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.boundContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.clock.start();
    this.scheduleNextTick();
  }

  private scheduleNextTick() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private applyMapAtmosphere(mapId: MapId) {
    const md = MAP_DICT[mapId] ?? MAP_DICT.solara;
    this.scene.background = new THREE.Color(md.skyColor);
    const farMult =
      this.settings.renderDistance === 'near'
        ? 1.5
        : this.settings.renderDistance === 'far'
        ? 0.72
        : 1.0;
    this.scene.fog = new THREE.FogExp2(md.fogColor, md.fogDensity * farMult);
    this.sunLight.color.set(md.sunColor);
    this.sunLight.intensity = md.sunIntensity;
    this.hemiLight.color.set(md.hemiSky);
    this.hemiLight.groundColor.set(md.hemiGround);
  }

  /** Build the realistic hero-framed 3D Lobby scene with sculpted human character & pet */
  private buildLobbyScene() {
    while (this.lobbyGroup.children.length > 0) {
      this.lobbyGroup.remove(this.lobbyGroup.children[0]);
    }
    const md = MAP_DICT[this.mapId] ?? MAP_DICT.solara;

    // Sky dome + soft clouds
    this.lobbyGroup.add(buildSkyDome(md, 460));
    this.lobbyCloudGroup = buildCloudLayer(this.textures, 190, 68);
    this.lobbyGroup.add(this.lobbyCloudGroup);

    // Textured ground terrain extending to horizon
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(110, 120, 1, 36),
      new THREE.MeshStandardMaterial({
        map: this.textures.terrainDetail,
        normalMap: this.textures.terrainNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        color: md.groundBase,
        roughness: 0.92,
      })
    );
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.lobbyGroup.add(ground);

    // Detailed concrete/gunmetal tactical pedestal
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.75, 0.24, 12),
      new THREE.MeshStandardMaterial({
        map: this.textures.concrete,
        normalMap: this.textures.concreteNormal,
        color: '#28323e',
        roughness: 0.42,
        metalness: 0.68,
      })
    );
    pedBase.position.y = 0.12;
    pedBase.receiveShadow = true;
    const pedRing = new THREE.Mesh(
      new THREE.RingGeometry(2.02, 2.2, 36),
      new THREE.MeshBasicMaterial({ color: md.accentColor, side: THREE.DoubleSide })
    );
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.25;
    this.lobbyGroup.add(pedBase, pedRing);

    // Background textured military hangars / concrete towers for depth
    const bgMat = new THREE.MeshStandardMaterial({
      map: this.textures.concrete,
      normalMap: this.textures.concreteNormal,
      color: '#465464',
      roughness: 0.82,
    });
    [
      [-12, -16, 6, 8, 4.5],
      [12, -19, 6.5, 10, 5],
      [-19, -26, 9, 13, 6],
      [21, -24, 6, 6.5, 5],
    ].forEach(([x, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bgMat);
      m.position.set(x, h * 0.5, z);
      m.receiveShadow = true;
      this.lobbyGroup.add(m);
    });

    // Realistic alpha-cutout trees framing the operator
    const trunkMat = new THREE.MeshStandardMaterial({
      map: this.textures.bark,
      normalMap: this.textures.barkNormal,
      color: '#a89684',
      roughness: 0.94,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      map: this.textures.leafCluster,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      color: new THREE.Color(md.treeColor).lerp(new THREE.Color('#ffffff'), 0.42),
      roughness: 0.86,
    });
    [
      [-6.8, -6.2],
      [7.2, -7.2],
      [-12.5, -4.5],
      [13.5, -5.8],
    ].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 3.8, 8), trunkMat);
      trunk.position.set(tx, 1.9, tz);
      trunk.castShadow = true;
      this.lobbyGroup.add(trunk);
      for (let c = 0; c < 4; c++) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), leafMat);
        card.position.set(tx, 3.8 + (c % 2) * 0.55, tz);
        card.rotation.y = (c / 4) * Math.PI;
        card.rotation.x = (c - 1.5) * 0.12;
        this.lobbyGroup.add(card);
      }
    });

    // Sculpted human operator & companion pet
    const charDef = buildCharacterDef(this.loadout.characterId);
    this.lobbyRig = buildCharacter(charDef, this.loadout, this.textures, false, false);
    this.lobbyRig.group.position.set(0, 0.24, 0);
    this.lobbyRig.group.rotation.y = this.lobbyTurntableYaw;
    this.lobbyGroup.add(this.lobbyRig.group);

    this.lobbyPet = buildPet(this.loadout.petId, this.loadout.petSkinId);
    this.lobbyPet.group.position.set(1.25, 0.24, 0.35);
    this.lobbyPet.group.rotation.y = -0.35;
    this.lobbyGroup.add(this.lobbyPet.group);

    // Warm 3-point hero light rig positioned cleanly on lobby character
    this.sunLight.position.set(6, 9, 8);
    this.sunLight.target.position.set(0, 1.2, 0);

    // Crisp hero framing showcasing face, eyes, hair, 5-finger hands, weapon & pet
    this.camera.fov = 42;
    this.camera.position.set(0, 1.48, 4.15);
    this.camera.lookAt(0, 1.26, 0);
    this.camera.updateProjectionMatrix();
  }

  public setLobbyEmote(emote: EmoteId) {
    this.lobbyEmote = emote;
    this.lobbyEmoteTimer = emote === 'idle' ? 0 : 3.4;
  }

  public setPlayerProfile(level: number, rp: number) {
    this.playerLevel = Math.max(1, level);
    this.playerRp = Math.max(0, rp);
  }

  public updateLoadout(loadout: LoadoutSelection) {
    this.loadout = { ...loadout };
    if (this.inLobby) {
      this.buildLobbyScene();
    }
  }

  public updateSettings(settings: GameSettings, playerName?: string) {
    this.settings = { ...settings };
    if (playerName) this.playerName = playerName;
    gameAudio.setVolumes(settings.sfxVolume, settings.musicVolume);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.shadowQuality !== 'off';
    this.sunLight.castShadow = !this.isSoftwareGl && settings.shadowQuality !== 'off';
    const qRatio =
      settings.displayQuality === 'max' || settings.displayQuality === 'ultra' || settings.graphics === 'high' || settings.graphics === 'ultra'
        ? 2
        : settings.displayQuality === 'smooth'
        ? 1
        : 1.5;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qRatio));
    this.applyMapAtmosphere(this.mapId);
  }

  public setSelectedMap(mapId: MapId) {
    this.mapId = mapId;
    this.applyMapAtmosphere(mapId);
    if (this.inLobby) {
      this.buildLobbyScene();
    }
  }

  public enterLobby() {
    this.inLobby = true;
    this.paused = false;
    this.phase = 'idle';
    this.clearMatchEntities();
    this.lobbyGroup.visible = true;
    this.applyMapAtmosphere(this.mapId);
    this.buildLobbyScene();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  private clearMatchEntities() {
    if (this.worldGroup) {
      this.scene.remove(this.worldGroup);
      this.worldGroup = null;
    }
    this.worldWaterMesh = null;
    this.worldCloudGroup = null;
    while (this.entityGroup.children.length > 0) {
      this.entityGroup.remove(this.entityGroup.children[0]);
    }
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.colliders = [];
    this.ramps = [];
    this.actors = [];
    this.playerActor = null;
    this.playerPet = null;
    this.loots = [];
    this.glooWalls = [];
    this.vehicles = [];
    this.trainingTargets = [];
    this.supplyStations = [];
    this.vendingMachines = [];
    this.revivalPoints = [];
    this.ziplines = [];
    this.launchPads = [];
    this.arsenals = [];
    this.airdrops = [];
    this.airdropSpawnTimer = 26;
    if (this.redZone.mesh) {
      this.scene.remove(this.redZone.mesh);
      this.redZone.mesh = null;
    }
    this.redZone = { active: false, x: 0, z: 0, radius: 36, timer: 32, bombTimer: 2.0, mesh: null };
    this.ziplineRide = null;
    this.tracers = [];
    this.projectiles = [];
    this.smokeClouds = [];
    this.particles = [];
    this.planeMesh = null;
    this.zoneMesh = null;
    this.glooPreviewMesh = null;
    this.glooPreviewActive = false;
    this.killFeed = [];
    this.floatingDamages = [];
    this.matchEnded = false;
  }

  public startMatch(
    mode: GameMode,
    mapId: MapId,
    difficulty: BotDifficulty,
    customPreset: CustomMapPreset | null = null
  ) {
    gameAudio.unlock();
    this.inLobby = false;
    this.paused = false;
    this.mode = mode;
    this.mapId = customPreset ? customPreset.baseMapId : mapId;
    this.difficulty = customPreset
      ? customPreset.difficulty
      : this.settings.autoScaleDifficulty
      ? getScaledBotDifficulty(this.playerLevel, this.playerRp)
      : difficulty;
    this.customPreset = customPreset;
    this.lobbyGroup.visible = false;
    this.clearMatchEntities();
    this.applyMapAtmosphere(this.mapId);

    const world = buildWorld(this.mapId, mode, this.textures);
    this.worldGroup = world.group;
    this.worldWaterMesh = world.waterMesh;
    this.worldCloudGroup = world.cloudGroup;
    this.colliders = world.colliders;
    this.ramps = world.ramps;
    this.trainingTargets = world.trainingTargets;
    this.supplyStations = world.supplyStations;
    this.vendingMachines = world.vendingMachines;
    this.revivalPoints = world.revivalPoints;
    this.ziplines = world.ziplines;
    this.launchPads = world.launchPads;
    this.arsenals = world.arsenals.map((a) => ({ ...a, opened: false }));
    this.scene.add(this.worldGroup);

    this.survivalSec = 0;
    this.headshots = 0;
    this.playerGlooPlaced = 0;
    this.playerMatchCoins = mode === 'training' ? 2000 : 200;
    this.playerReviveCards = 0;
    this.playerLootCollected = 0;
    this.scopeInventory =
      mode === 'training'
        ? { red_dot: 1, '2x': 1, '4x': 1, thermal: 1 }
        : { red_dot: 0, '2x': 0, '4x': 0, thermal: 0 };
    this.silencers = mode === 'training' ? 2 : 0;
    this.extendedMags = mode === 'training' ? 2 : 0;
    this.superMedkits = mode === 'training' ? 2 : 0;
    this.inhalers = mode === 'training' ? 3 : 0;
    this.repairKits = mode === 'training' ? 2 : 0;
    this.glooChips = 0;
    this.portalCharges = mode === 'training' ? 2 : 0;
    this.uavTimer = 0;
    this.droneTimer = 0;
    this.glooMakerCharge = 0;
    this.glooMakerCharges = 0;
    this.bonfireCharges = this.matchLoadout.includes('bonfire') ? 1 : 0;
    this.launchPadCharges = mode === 'training' ? 3 : 1;
    this.miniLaunchPadCharges = mode === 'training' ? 3 : 1;
    this.bountyPending = this.matchLoadout.includes('bounty_token');
    this.scannerTimer = this.matchLoadout.includes('scanner') ? 15 : 0;
    this.camouflageTimer = 0;
    this.energyMasterTimer = 0;
    this.activeMatchEmote = null;
    this.activeMatchEmoteTimer = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.bonfireZones = [];
    this.petAbilityMaxCooldown = getPetCooldown(this.activeAdvPet, this.activePetLevel);
    this.petAbilityCooldown = Math.min(12, this.petAbilityMaxCooldown);
    // Build Craftland custom map props if active in custom mode
    if (this.mode === 'custom' && this.craftlandMap) {
      this.buildCraftlandProps(this.craftlandMap);
    }
    // Apply starting loadout crates & custom HP after player spawns
    this.trainingHits = 0;
    this.trainingScore = 0;
    this.roundNumber = 1;
    this.teamScore = 0;
    this.enemyScore = 0;
    this.csCurrency = 900;
    this.roundWinner = null;
    this.roundMessage = '';
    this.loneWolfPickWeapon = false;
    this.isADS = false;
    this.glooPreviewActive = false;
    this.nearbyPrompt = null;

    // Gloo Wall preview ghost
    this.glooPreviewMesh = buildGlooWall(this.textures, this.loadout.glooSkinId, true);
    this.glooPreviewMesh.visible = false;
    this.fxGroup.add(this.glooPreviewMesh);

    const isBR =
      mode === 'br_solo' ||
      mode === 'br_duo' ||
      mode === 'br_squad' ||
      mode === 'br_ranked_solo' ||
      mode === 'br_ranked_duo' ||
      mode === 'br_ranked_squad' ||
      mode === 'custom';

    // Spawn vehicles on islands and training ground
    const vTypes: VehicleType[] = ['jeep', 'sports', 'pickup', 'motorcycle', 'military'];
    world.vehicleAnchors.forEach((va, idx) => {
      const vt = vTypes[idx % vTypes.length];
      const vBuilt = buildVehicle(vt);
      vBuilt.group.position.set(va.x, va.y, va.z);
      vBuilt.group.rotation.y = va.rot;
      this.entityGroup.add(vBuilt.group);
      this.vehicles.push({
        id: `veh_${this.idSeq++}`,
        type: vt,
        mesh: vBuilt.group,
        wheels: vBuilt.wheels,
        x: va.x,
        y: va.y,
        z: va.z,
        yaw: va.rot,
        speed: 0,
        hp: VEHICLE_SPECS[vt].hp,
        maxHp: VEHICLE_SPECS[vt].hp,
        fuel: 100,
        driverId: null,
        destroyed: false,
        engineTimer: 0,
      });
    });

    if (isBR) {
      this.setupBattleRoyale(world.lootAnchors);
    } else if (mode === 'clash_squad' || mode === 'cs_ranked') {
      this.maxRounds = 7;
      this.setupClashSquad();
    } else if (mode === 'lone_wolf_1v1' || mode === 'lone_wolf_2v2') {
      this.maxRounds = 9;
      this.setupLoneWolf();
    } else if (mode === 'training') {
      this.setupTraining();
    }

    this.applyPostSpawnAdvancedSetup();
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
    this.emitHud();
    this.emitMinimap();
  }

  private setupBattleRoyale(lootAnchors: { x: number; y: number; z: number; highTier: boolean }[]) {
    // Spawn ground loot items
    for (const anchor of lootAnchors) {
      this.spawnRandomLoot(anchor.x, anchor.y, anchor.z, anchor.highTier);
    }

    // Randomized transport airplane flight path across the island
    const angle = Math.random() * Math.PI * 2;
    const dist = 215;
    this.planeStart.set(Math.cos(angle) * dist, Math.sin(angle) * dist);
    this.planeEnd.set(-Math.cos(angle) * dist, -Math.sin(angle) * dist);
    this.planeProgress = 0;
    this.planeMesh = buildTransportPlane();
    this.planeMesh.position.set(this.planeStart.x, 96, this.planeStart.y);
    this.planeMesh.rotation.y = Math.atan2(
      this.planeEnd.x - this.planeStart.x,
      this.planeEnd.y - this.planeStart.y
    );
    this.entityGroup.add(this.planeMesh);

    // Safe Zone cylinder
    this.zoneStage = 0;
    this.zoneX = 0;
    this.zoneZ = 0;
    this.zoneRadius = 225;
    this.nextZoneX = (Math.random() - 0.5) * 90;
    this.nextZoneZ = (Math.random() - 0.5) * 90;
    this.nextZoneRadius = ZONE_STAGES[0].radius;
    this.zoneTimer = ZONE_STAGES[0].wait;
    this.zoneShrinking = false;
    this.createZoneMesh();

    // Determine bot count (up to 49 bots = 50 total participants)
    const desiredBots = this.customPreset
      ? this.customPreset.botCount
      : this.settings.graphics === 'low'
      ? Math.min(29, this.settings.brBotCount)
      : this.settings.brBotCount;
    const botCount = Math.max(8, Math.min(49, desiredBots));
    this.totalParticipants = botCount + 1;

    const teamSize =
      this.mode === 'br_squad' || this.mode === 'br_ranked_squad'
        ? 4
        : this.mode === 'br_duo' || this.mode === 'br_ranked_duo'
        ? 2
        : 1;

    // Player starts inside transport plane
    this.playerActor = this.createActor('player', this.playerName, true, false, 0, this.loadout.characterId, 0, 96, 0);
    this.playerActor.inPlane = true;
    this.playerActor.rig.group.visible = false;
    this.giveStarterKit(this.playerActor);

    // Attach pet to player
    this.playerPet = buildPet(this.loadout.petId, this.loadout.petSkinId);
    this.entityGroup.add(this.playerPet.group);

    // Bots
    const md = MAP_DICT[this.mapId] ?? MAP_DICT.solara;
    for (let i = 0; i < botCount; i++) {
      const team = teamSize === 1 ? i + 1 : Math.floor((i + 1) / teamSize);
      const cid = CHARACTERS[(i + 1) % CHARACTERS.length].id;
      const bName = BOT_NAMES[i % BOT_NAMES.length] + (i >= BOT_NAMES.length ? `${i}` : '');
      const bot = this.createActor(`bot_${i}`, bName, false, true, team, cid, 0, 96, 0);
      bot.inPlane = true;
      bot.rig.group.visible = false;
      bot.planeJumpFrac = 0.08 + Math.random() * 0.72;
      const poi = md.pois[Math.floor(Math.random() * md.pois.length)];
      bot.dropTargetX = poi.x + (Math.random() - 0.5) * 44;
      bot.dropTargetZ = poi.z + (Math.random() - 0.5) * 44;
      this.giveStarterKit(bot);
      // Give bots a random primary rifle after landing logic (or starter in custom)
      if (this.customPreset) {
        bot.weapons[0] = this.makeWeaponState(this.customPreset.startingWeaponId, 'rare');
        bot.activeSlot = 0;
        bot.rig.updateWeapon(this.customPreset.startingWeaponId);
      }
    }

    this.phase = 'airplane';
    this.showNotice('Tap JUMP when over your landing spot', 4.5);
  }

  private giveStarterKit(actor: Actor) {
    const startW = this.customPreset?.startingWeaponId;
    if (startW && WEAPON_MAP[startW]) {
      actor.weapons[0] = this.makeWeaponState(startW, 'rare');
      actor.activeSlot = 0;
    } else {
      actor.weapons[0] = null;
      actor.activeSlot = 2;
    }
    actor.weapons[1] = null;
    actor.weapons[2] = this.makeWeaponState('usp', 'common');
    actor.weapons[3] = this.makeWeaponState('combat_knife', 'common');
    actor.glooWalls = this.customPreset
      ? this.customPreset.glooWallsStart
      : actor.isPlayer && this.loadout.petId === 'robot'
      ? 3
      : 2;
    actor.medkits = 1;
    actor.firstAids = 2;
    actor.grenades = 1;
    actor.smokes = 1;
    const wId = actor.weapons[actor.activeSlot]?.weaponId ?? 'usp';
    actor.rig.updateWeapon(wId, actor.isPlayer ? this.loadout.weaponSkinId : 'w_standard');
  }

  private setupClashSquad() {
    this.totalParticipants = 8;
    this.zoneRadius = 60;
    this.spawnClashSquadRound();
  }

  private spawnClashSquadRound() {
    this.clearActorsOnly();
    this.clearGlooWalls();
    this.playerActor = this.createActor('player', this.playerName, true, false, 0, this.loadout.characterId, -6, 0, 32);
    this.playerActor.yaw = Math.PI;
    this.camYaw = Math.PI;
    this.playerActor.weapons[2] = this.makeWeaponState('usp', 'common');
    this.playerActor.weapons[3] = this.makeWeaponState('combat_knife', 'common');
    this.playerActor.weapons[0] =
      this.roundNumber === 1 ? null : this.makeWeaponState('m4a1', 'uncommon');
    this.playerActor.activeSlot = this.playerActor.weapons[0] ? 0 : 2;
    this.playerActor.glooWalls = 2;
    this.playerActor.medkits = 1;
    this.playerActor.grenades = 1;
    this.playerActor.rig.updateWeapon(
      this.playerActor.weapons[this.playerActor.activeSlot]?.weaponId ?? 'usp',
      this.loadout.weaponSkinId
    );
    this.playerPet = buildPet(this.loadout.petId, this.loadout.petSkinId);
    this.entityGroup.add(this.playerPet.group);

    // 3 AI teammates
    for (let i = 0; i < 3; i++) {
      const a = this.createActor(
        `ally_${i}`,
        BOT_NAMES[i],
        false,
        true,
        0,
        CHARACTERS[(i + 1) % CHARACTERS.length].id,
        -2 + i * 4,
        0,
        32
      );
      a.yaw = Math.PI;
      const w = this.roundNumber === 1 ? 'vector' : 'm4a1';
      a.weapons[0] = this.makeWeaponState(w, 'uncommon');
      a.weapons[3] = this.makeWeaponState('combat_knife', 'common');
      a.activeSlot = 0;
      a.glooWalls = 1;
      a.rig.updateWeapon(w);
    }

    // 4 AI opponents
    for (let i = 0; i < 4; i++) {
      const e = this.createActor(
        `enemy_${i}`,
        BOT_NAMES[10 + i],
        false,
        true,
        1,
        CHARACTERS[(i + 2) % CHARACTERS.length].id,
        -6 + i * 4,
        0,
        -32
      );
      e.yaw = 0;
      const w = this.roundNumber === 1 ? 'usp' : this.roundNumber > 3 ? 'ak47' : 'm4a1';
      e.weapons[0] = this.makeWeaponState(w, this.roundNumber > 3 ? 'rare' : 'uncommon');
      e.weapons[3] = this.makeWeaponState('combat_knife', 'common');
      e.activeSlot = 0;
      e.glooWalls = 1;
      e.rig.updateWeapon(w);
    }

    this.phase = 'buy_phase';
    this.roundTimer = 14;
    this.roundWinner = null;
    this.roundMessage = `Round ${this.roundNumber} · Buy Phase`;
  }

  private setupLoneWolf() {
    const teamSize = this.mode === 'lone_wolf_2v2' ? 2 : 1;
    this.totalParticipants = teamSize * 2;
    this.spawnLoneWolfRound(teamSize);
  }

  private spawnLoneWolfRound(teamSize: number) {
    this.clearActorsOnly();
    this.clearGlooWalls();
    this.playerActor = this.createActor('player', this.playerName, true, false, 0, this.loadout.characterId, 0, 0, 20);
    this.playerActor.yaw = Math.PI;
    this.camYaw = Math.PI;
    this.playerActor.weapons[0] = this.makeWeaponState('m4a1', 'rare');
    this.playerActor.weapons[2] = this.makeWeaponState('deagle', 'rare');
    this.playerActor.weapons[3] = this.makeWeaponState('katana', 'common');
    this.playerActor.activeSlot = 0;
    this.playerActor.glooWalls = 3;
    this.playerActor.medkits = 2;
    this.playerActor.rig.updateWeapon('m4a1', this.loadout.weaponSkinId);
    this.playerPet = buildPet(this.loadout.petId, this.loadout.petSkinId);
    this.entityGroup.add(this.playerPet.group);

    if (teamSize === 2) {
      const ally = this.createActor('ally_0', BOT_NAMES[0], false, true, 0, 'mira', 4, 0, 20);
      ally.yaw = Math.PI;
      ally.weapons[0] = this.makeWeaponState('m4a1', 'rare');
      ally.activeSlot = 0;
      ally.glooWalls = 2;
      ally.rig.updateWeapon('m4a1');
    }

    for (let i = 0; i < teamSize; i++) {
      const en = this.createActor(
        `enemy_${i}`,
        BOT_NAMES[20 + i],
        false,
        true,
        1,
        CHARACTERS[(i + 3) % CHARACTERS.length].id,
        i * 4 - (teamSize === 2 ? 2 : 0),
        0,
        -20
      );
      en.yaw = 0;
      en.weapons[0] = this.makeWeaponState('m4a1', 'rare');
      en.activeSlot = 0;
      en.glooWalls = 2;
      en.rig.updateWeapon('m4a1');
    }

    this.phase = 'weapon_pick';
    this.loneWolfPickWeapon = true;
    this.roundTimer = 8;
    this.roundWinner = null;
    this.roundMessage = `Round ${this.roundNumber} · Pick Weapon`;
  }

  private setupTraining() {
    this.totalParticipants = 1;
    this.playerActor = this.createActor('player', this.playerName, true, false, 0, this.loadout.characterId, 0, 0.3, 35);
    this.playerActor.yaw = Math.PI;
    this.camYaw = Math.PI;
    this.playerActor.weapons[0] = this.makeWeaponState(this.loadout.lobbyWeaponId || 'm4a1', 'epic');
    this.playerActor.weapons[1] = this.makeWeaponState('awm', 'legendary');
    this.playerActor.weapons[2] = this.makeWeaponState('deagle', 'rare');
    this.playerActor.weapons[3] = this.makeWeaponState('katana', 'common');
    this.playerActor.activeSlot = 0;
    this.playerActor.glooWalls = 10;
    this.playerActor.medkits = 5;
    this.playerActor.grenades = 5;
    this.playerActor.smokes = 5;
    this.playerActor.rig.updateWeapon(this.playerActor.weapons[0].weaponId, this.loadout.weaponSkinId);
    this.playerPet = buildPet(this.loadout.petId, this.loadout.petSkinId);
    this.entityGroup.add(this.playerPet.group);
    this.phase = 'combat';
    this.showNotice('Training Ground Ready · Test all 59 weapons at the Armory', 4);
  }

  private clearActorsOnly() {
    for (const a of this.actors) {
      this.entityGroup.remove(a.rig.group);
    }
    this.actors = [];
    if (this.playerPet) {
      this.entityGroup.remove(this.playerPet.group);
      this.playerPet = null;
    }
  }

  private clearGlooWalls() {
    for (const g of this.glooWalls) {
      this.fxGroup.remove(g.mesh);
    }
    this.glooWalls = [];
  }

  private createActor(
    id: string,
    name: string,
    isPlayer: boolean,
    isBot: boolean,
    team: number,
    charId: string,
    x: number,
    y: number,
    z: number
  ): Actor {
    const def = buildCharacterDef(charId);
    const isEnemy = team !== 0;
    const isAlly = !isPlayer && team === 0;
    const rig = buildCharacter(
      def,
      isPlayer ? this.loadout : undefined,
      this.textures,
      isEnemy,
      isAlly
    );
    rig.group.position.set(x, y, z);
    this.entityGroup.add(rig.group);

    const maxCd = this.customPreset?.fastAbilities
      ? Math.max(8, def.abilityCooldown * 0.45)
      : def.abilityCooldown;

    const actor: Actor = {
      id,
      name,
      isPlayer,
      isBot,
      team,
      rig,
      charId,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      grounded: true,
      hp: 200,
      maxHp: 200,
      ep: isPlayer ? 100 : 80,
      maxEp: 200,
      shield: 0,
      maxShield: 100,
      vestLevel: 0,
      vestDurability: 0,
      vestMaxDurability: 0,
      helmetLevel: 0,
      helmetDurability: 0,
      helmetMaxDurability: 0,
      backpackLevel: 1,
      alive: true,
      knocked: false,
      bleedoutTimer: 0,
      reviveProgress: 0,
      stance: 'stand',
      weapons: [null, null, null, null],
      activeSlot: 2,
      glooWalls: 2,
      medkits: 1,
      firstAids: 2,
      grenades: 1,
      smokes: 1,
      fireCooldown: 0,
      shootKick: 0,
      reloadTimer: 0,
      reloadTotal: 1,
      healTimer: 0,
      healTotal: 1,
      healAmount: 0,
      abilityActiveTimer: 0,
      abilityCooldown: 0,
      abilityMaxCooldown: maxCd,
      inVehicleId: null,
      inPlane: false,
      freefall: false,
      parachuting: false,
      planeJumpFrac: 0.5,
      dropTargetX: 0,
      dropTargetZ: 0,
      personality: (['aggressive', 'defensive', 'sniper', 'tactical', 'support', 'balanced'] as BotPersonality[])[
        Math.floor(Math.random() * 6)
      ],
      aiState: 'loot',
      aiTimer: Math.random() * 1.5,
      aiTargetX: x,
      aiTargetZ: z,
      aiStrafeDir: Math.random() < 0.5 ? -1 : 1,
      aiEnemyId: null,
      aiGlooCooldown: 0,
      aiGrenadeCooldown: 6,
      kills: 0,
      damageDealt: 0,
      revealedTimer: 0,
      lastShotTime: -10,
      hitFlashTimer: 0,
      ac80TargetId: null,
      ac80Streak: 0,
    };
    this.actors.push(actor);
    return actor;
  }

  private makeWeaponState(weaponId: string, rarity: LootRarity): EquippedWeaponState {
    const def = WEAPON_MAP[weaponId] ?? WEAPON_MAP.m4a1;
    const scopeInfo = getWeaponScopeInfo(def.id);
    return {
      weaponId: def.id,
      rarity,
      ammoInMag: def.magSize,
      reserveAmmo: def.category === 'melee' ? 0 : def.magSize * 4,
      scope: scopeInfo.builtin ?? 'none',
      silenced: def.id === 'vss' || def.id === 'mac10' || def.id === 'vsk94',
      extendedMag: false,
    };
  }

  private getEffectiveMagSize(eq: EquippedWeaponState): number {
    const def = WEAPON_MAP[eq.weaponId];
    if (!def) return 30;
    return eq.extendedMag ? Math.ceil(def.magSize * 1.35) : def.magSize;
  }

  private getActiveScopeInfo(eq?: EquippedWeaponState | null): {
    scope: ScopeType;
    builtin: boolean;
    supportsRemovable: boolean;
  } {
    if (!eq) return { scope: 'none', builtin: false, supportsRemovable: false };
    const info = getWeaponScopeInfo(eq.weaponId);
    const scope: ScopeType =
      eq.scope && eq.scope !== 'none' ? eq.scope : info.builtin ?? 'none';
    const isBuiltinActive = info.builtin !== null && scope === info.builtin;
    return {
      scope,
      builtin: isBuiltinActive,
      supportsRemovable: info.supportsRemovable,
    };
  }

  public canReviveInCurrentMode(): boolean {
    return (
      this.mode === 'br_duo' ||
      this.mode === 'br_squad' ||
      this.mode === 'br_ranked_duo' ||
      this.mode === 'br_ranked_squad'
    );
  }

  private spawnRandomLoot(x: number, y: number, z: number, highTier: boolean) {
    const rarities: LootRarity[] = highTier
      ? ['rare', 'epic', 'legendary']
      : ['common', 'uncommon', 'rare'];
    const rarity = rarities[Math.floor(Math.random() * rarities.length)];
    const r = Math.random();
    let kind = 'ammo';
    let label = 'Ammo Box';
    let level = 1;

    if (r < 0.45) {
      const gunPool = WEAPONS.filter((w) => w.category !== 'melee');
      const w = gunPool[Math.floor(Math.random() * gunPool.length)];
      kind = `weapon:${w.id}`;
      label = w.name;
    } else if (r < 0.57) {
      kind = 'medkit';
      label = 'Medkit';
    } else if (r < 0.67) {
      kind = 'firstaid';
      label = 'First Aid';
    } else if (r < 0.76) {
      kind = 'gloo';
      label = 'Gloo Wall';
    } else if (r < 0.84) {
      kind = 'vest';
      level = highTier ? (Math.random() < 0.35 ? 4 : 3) : Math.random() < 0.35 ? 1 : 2;
      label = `Armor Vest Lv.${level}`;
    } else if (r < 0.91) {
      kind = 'helmet';
      level = highTier ? (Math.random() < 0.35 ? 4 : 3) : Math.random() < 0.35 ? 1 : 2;
      label = `Helmet Lv.${level}`;
    } else if (r < 0.94) {
      kind = 'grenade';
      label = 'Frag Grenade';
    } else if (r < 0.97) {
      kind = 'smoke';
      label = 'Smoke Grenade';
    } else {
      const pool: RemovableScopeType[] = highTier
        ? ['2x', '4x', 'thermal']
        : ['red_dot', '2x', '4x'];
      const sc = pool[Math.floor(Math.random() * pool.length)];
      kind = `scope:${sc}`;
      label = SCOPE_LABELS[sc];
    }

    const mesh = buildLootBox(kind, rarity, this.textures);
    mesh.position.set(x, y, z);
    this.entityGroup.add(mesh);

    this.loots.push({
      id: `loot_${this.idSeq++}`,
      kind,
      label,
      rarity,
      level,
      x,
      y,
      z,
      mesh,
      collected: false,
    });
  }

  private createZoneMesh() {
    if (this.zoneMesh) this.fxGroup.remove(this.zoneMesh);
    const geo = new THREE.CylinderGeometry(1, 1, 90, 48, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneMesh = new THREE.Mesh(geo, mat);
    this.zoneMesh.position.set(this.zoneX, 36, this.zoneZ);
    this.zoneMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
    this.fxGroup.add(this.zoneMesh);
  }

  // --- PLAYER ACTIONS (called from UI buttons or keyboard) ---
  public jumpFromPlane() {
    if (this.phase !== 'airplane' || !this.playerActor || !this.planeMesh) return;
    const p = this.playerActor;
    p.inPlane = false;
    p.freefall = true;
    p.parachuting = false;
    p.x = this.planeMesh.position.x;
    p.y = this.planeMesh.position.y - 3;
    p.z = this.planeMesh.position.z;
    p.vy = -12;
    p.rig.group.visible = true;
    p.rig.group.position.set(p.x, p.y, p.z);
    this.phase = 'freefall';
    this.showNotice('Steer to landing spot · Deploy parachute anytime', 3.5);
  }

  public deployParachute() {
    if (this.phase !== 'freefall' || !this.playerActor) return;
    const p = this.playerActor;
    p.freefall = false;
    p.parachuting = true;
    p.vy = -4.8;
    p.rig.setParachuteVisible(true, this.loadout.parachuteSkinId);
    this.phase = 'parachute';
    gameAudio.playParachute();
  }

  public triggerJump() {
    if (!this.playerActor || !this.playerActor.alive) return;
    if (this.phase === 'airplane') {
      this.jumpFromPlane();
      return;
    }
    if (this.phase === 'freefall') {
      this.deployParachute();
      return;
    }
    const p = this.playerActor;
    if (p.inVehicleId) {
      this.interactOrVehicle();
      return;
    }
    if (p.grounded && !p.knocked) {
      p.stance = 'stand';
      p.vy = this.customPreset?.lowGravity ? 11.8 : 8.4;
      p.grounded = false;
      gameAudio.playJump();
    }
  }

  public toggleCrouch() {
    if (!this.playerActor || this.playerActor.knocked || this.playerActor.inVehicleId) return;
    this.playerActor.stance = this.playerActor.stance === 'crouch' ? 'stand' : 'crouch';
  }

  public toggleProne() {
    if (!this.playerActor || this.playerActor.knocked || this.playerActor.inVehicleId) return;
    this.playerActor.stance = this.playerActor.stance === 'prone' ? 'stand' : 'prone';
  }

  public setADS(ads: boolean) {
    this.isADS = ads;
  }

  public setTouchFire(firing: boolean) {
    this.touchFiring = firing;
  }

  public setTouchMove(mx: number, my: number) {
    this.touchMoveX = mx;
    this.touchMoveY = my;
  }

  public toggleSprintLock() {
    this.sprintLocked = !this.sprintLocked;
    if (this.sprintLocked && this.playerActor && this.playerActor.stance !== 'stand') {
      this.playerActor.stance = 'stand';
    }
  }

  public setVehicleControl(throttle: number, steer: number, brake: boolean, handbrake: boolean) {
    this.vehicleInput = { throttle, steer, brake, handbrake };
  }

  public applyLookDelta(dx: number, dy: number) {
    const activeWep = this.playerActor?.weapons[this.playerActor.activeSlot];
    const scopeInfo = this.getActiveScopeInfo(activeWep);
    let adsMult = (this.settings.sensRedDot ?? 0.85) * 0.68;
    if (scopeInfo.scope === '8x') {
      adsMult = (this.settings.sensSniper ?? 0.7) * 0.24;
    } else if (scopeInfo.scope === '4x') {
      adsMult = (this.settings.sens4x ?? 0.75) * 0.36;
    } else if (scopeInfo.scope === 'thermal') {
      adsMult = (this.settings.sens4x ?? 0.75) * 0.42;
    } else if (scopeInfo.scope === '2x') {
      adsMult = (this.settings.sens2x ?? 0.8) * 0.52;
    } else if (scopeInfo.scope === 'red_dot') {
      adsMult = (this.settings.sensRedDot ?? 0.85) * 0.66;
    }
    const sens = 0.0042 * this.settings.sensitivity * (this.isADS ? adsMult : 1);
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, -0.45, 1.05);
  }

  public selectSlot(slot: number) {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked) return;
    if (slot < 0 || slot > 3) return;
    if (!p.weapons[slot]) return;
    p.activeSlot = slot;
    p.reloadTimer = 0;
    p.rig.updateWeapon(p.weapons[slot]!.weaponId, this.loadout.weaponSkinId);
    this.glooPreviewActive = false;
  }

  public triggerReload() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked) return;
    const eq = p.weapons[p.activeSlot];
    if (!eq) return;
    const def = WEAPON_MAP[eq.weaponId];
    if (!def || def.category === 'melee' || p.reloadTimer > 0) return;
    if (eq.ammoInMag >= this.getEffectiveMagSize(eq) || eq.reserveAmmo <= 0) return;

    const charDef = buildCharacterDef(p.charId);
    const speedMult =
      p.abilityActiveTimer > 0 && charDef.abilityId === 'quick_reload' ? 0.45 : 1.0;
    p.reloadTotal = Math.max(0.45, def.reloadTime * speedMult);
    p.reloadTimer = p.reloadTotal;
    gameAudio.playReload();
  }

  // --- WEAPON ATTACHMENTS & TACTICAL GADGETS ---
  public attachScope(slot: number, scope: RemovableScopeType): { ok: boolean; message: string } {
    const p = this.playerActor;
    if (!p || !p.alive) return { ok: false, message: 'Unavailable' };
    const eq = p.weapons[slot];
    if (!eq) return { ok: false, message: 'No weapon equipped in slot' };
    const info = getWeaponScopeInfo(eq.weaponId);
    if (!info.supportsRemovable) {
      this.showNotice('Scope Not Supported', 1.8);
      return { ok: false, message: 'Scope Not Supported' };
    }
    if ((this.scopeInventory[scope] ?? 0) <= 0) {
      return { ok: false, message: `No ${SCOPE_LABELS[scope]} in backpack` };
    }
    // Return previously attached removable scope back to inventory
    if (eq.scope && eq.scope !== 'none' && eq.scope !== '8x' && eq.scope !== info.builtin) {
      this.scopeInventory[eq.scope] = (this.scopeInventory[eq.scope] ?? 0) + 1;
    }
    this.scopeInventory[scope] -= 1;
    eq.scope = scope;
    gameAudio.playPickup();
    this.showNotice(`Equipped ${SCOPE_LABELS[scope]}`, 1.8);
    this.emitHud();
    return { ok: true, message: `Equipped ${SCOPE_LABELS[scope]}` };
  }

  public removeScope(slot: number): { ok: boolean; message: string } {
    const p = this.playerActor;
    if (!p || !p.alive) return { ok: false, message: 'Unavailable' };
    const eq = p.weapons[slot];
    if (!eq) return { ok: false, message: 'No weapon equipped' };
    const info = getWeaponScopeInfo(eq.weaponId);
    if (!eq.scope || eq.scope === 'none' || eq.scope === info.builtin) {
      return { ok: false, message: 'Built-in scope cannot be removed' };
    }
    if (eq.scope !== '8x') {
      this.scopeInventory[eq.scope] = (this.scopeInventory[eq.scope] ?? 0) + 1;
    }
    eq.scope = info.builtin ?? 'none';
    this.showNotice('Scope removed', 1.4);
    this.emitHud();
    return { ok: true, message: 'Scope removed' };
  }

  public attachSilencer(slot: number): { ok: boolean; message: string } {
    const p = this.playerActor;
    if (!p || !p.alive) return { ok: false, message: 'Unavailable' };
    const eq = p.weapons[slot];
    if (!eq) return { ok: false, message: 'No weapon in slot' };
    const def = WEAPON_MAP[eq.weaponId];
    if (!def || def.category === 'melee' || def.category === 'special') {
      return { ok: false, message: 'Silencer Not Supported' };
    }
    if (eq.silenced) return { ok: false, message: 'Already silenced' };
    if (this.silencers <= 0) return { ok: false, message: 'No Silencer in backpack' };
    this.silencers--;
    eq.silenced = true;
    gameAudio.playPickup();
    this.showNotice(`Silencer attached to ${def.name}`, 1.6);
    this.emitHud();
    return { ok: true, message: `Silencer attached to ${def.name}` };
  }

  public attachExtendedMag(slot: number): { ok: boolean; message: string } {
    const p = this.playerActor;
    if (!p || !p.alive) return { ok: false, message: 'Unavailable' };
    const eq = p.weapons[slot];
    if (!eq) return { ok: false, message: 'No weapon in slot' };
    const def = WEAPON_MAP[eq.weaponId];
    if (!def || def.category === 'melee') return { ok: false, message: 'Not Supported' };
    if (eq.extendedMag) return { ok: false, message: 'Extended Mag already attached' };
    if (this.extendedMags <= 0) return { ok: false, message: 'No Extended Magazine in backpack' };
    this.extendedMags--;
    eq.extendedMag = true;
    eq.ammoInMag = this.getEffectiveMagSize(eq);
    gameAudio.playPickup();
    this.showNotice(`Extended Mag attached (+35%)`, 1.6);
    this.emitHud();
    return { ok: true, message: 'Extended Mag attached (+35%)' };
  }

  public useSuperMedkit() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || this.superMedkits <= 0) return;
    this.superMedkits--;
    p.hp = p.maxHp;
    p.ep = Math.min(p.maxEp, p.ep + (SUPER_MEDKIT_CONFIG.bonusEp ?? 30));
    if (this.activeAdvPet === 'healing_otter') {
      p.ep = Math.min(p.maxEp, p.ep + 20 + this.activePetLevel * 9);
    }
    gameAudio.playHeal();
    this.showNotice('Super Medkit used · Full HP!', 1.8);
    this.emitHud();
  }

  public useInhaler() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || this.inhalers <= 0) return;
    this.inhalers--;
    p.hp = Math.min(p.maxHp, p.hp + 25);
    p.ep = Math.min(p.maxEp, p.ep + 30);
    gameAudio.playHeal();
    this.showNotice('Inhaler used (+25 HP / +30 EP)', 1.5);
    this.emitHud();
  }

  public useRepairKit() {
    const p = this.playerActor;
    if (!p || !p.alive || this.repairKits <= 0) return;
    this.repairKits--;
    if (p.vestLevel > 0) p.vestDurability = p.vestMaxDurability;
    if (p.helmetLevel > 0) p.helmetDurability = p.helmetMaxDurability;
    p.shield = Math.min(p.maxShield, p.shield + 40);
    gameAudio.playPickup();
    this.showNotice('Armor repaired to 100%', 1.6);
    this.emitHud();
  }

  public useGlooChip() {
    const p = this.playerActor;
    if (!p || !p.alive || this.glooChips <= 0) return;
    this.glooChips--;
    p.glooWalls += 3;
    this.glooMakerCharges += 1;
    this.glooMakerCharge = Math.min(100, this.glooMakerCharge + 50);
    gameAudio.playPickup();
    this.showNotice('+3 Gloo Walls & Maker Boosted', 1.6);
    this.emitHud();
  }

  // --- ADVANCED SYSTEM CONFIG & PUBLIC ACTIONS ---
  public setAdvancedConfig(cfg: {
    equippedSkills?: EquippedSkills;
    activeAdvPet?: AdvancedPetId;
    petLevel?: number;
    evoLevels?: Record<string, number>;
    matchLoadout?: MatchLoadoutItemId[];
    customRoom?: CustomRoomConfig | null;
    craftlandMap?: CraftlandMap | null;
  }) {
    if (cfg.equippedSkills) this.equippedSkills = cfg.equippedSkills;
    if (cfg.activeAdvPet) this.activeAdvPet = cfg.activeAdvPet;
    if (typeof cfg.petLevel === 'number') this.activePetLevel = Math.max(1, Math.min(5, cfg.petLevel));
    if (cfg.evoLevels) this.evoLevels = cfg.evoLevels;
    if (cfg.matchLoadout) this.matchLoadout = cfg.matchLoadout.slice(0, 2);
    if (cfg.customRoom !== undefined) this.customRoomConfig = cfg.customRoom;
    if (cfg.craftlandMap !== undefined) this.craftlandMap = cfg.craftlandMap;
    this.petAbilityMaxCooldown = getPetCooldown(this.activeAdvPet, this.activePetLevel);
  }

  public applyPostSpawnAdvancedSetup() {
    const p = this.playerActor;
    if (!p) return;
    // Custom room HP & gloo/ammo rules
    if (this.mode === 'custom' && this.customRoomConfig) {
      const targetHp = Math.max(100, Math.min(500, this.customRoomConfig.customHp || 200));
      p.maxHp = targetHp;
      p.hp = targetHp;
      if (this.customRoomConfig.unlimitedGloo) p.glooWalls = 99;
      if (this.customRoomConfig.weaponRestriction !== 'all') {
        const wMap: Record<string, string> = {
          shotguns_only: 'm1887',
          snipers_only: 'awm',
          pistols_only: 'deagle',
          ar_smg: 'm4a1',
        };
        const wid = wMap[this.customRoomConfig.weaponRestriction];
        if (wid) {
          p.weapons[0] = this.makeWeaponState(wid, 'epic');
          p.activeSlot = 0;
          p.rig.updateWeapon(wid, this.loadout.weaponSkinId);
        }
      }
    }
    // Loadout Crates
    if (this.matchLoadout.includes('supply_crate')) {
      p.medkits += 2;
      p.glooWalls += 2;
      p.weapons.forEach((w) => {
        if (w) {
          const wd = WEAPON_MAP[w.weaponId];
          if (wd && wd.category !== 'melee') w.reserveAmmo += wd.magSize * 2;
        }
      });
    }
    if (this.matchLoadout.includes('armor_crate')) {
      if (p.vestLevel < 2) {
        p.vestLevel = 2;
        p.vestMaxDurability = ARMOR_MAX_DURABILITY[2] ?? 180;
        p.vestDurability = p.vestMaxDurability;
      }
      if (p.helmetLevel < 2) {
        p.helmetLevel = 2;
        p.helmetMaxDurability = ARMOR_MAX_DURABILITY[2] ?? 180;
        p.helmetDurability = p.helmetMaxDurability;
      }
    }
    // Sync active skill cooldown
    const sk = ACTIVE_SKILL_MAP[this.equippedSkills.active];
    if (sk) {
      p.abilityMaxCooldown = sk.cooldown;
    }
  }

  public setTrainingZone(zone: TrainingZone) {
    this.trainingZone = zone;
    const p = this.playerActor;
    if (!p || this.mode !== 'training') return;
    if (zone === 'target_range') {
      p.x = 0;
      p.z = 20;
      this.shotsFired = 0;
      this.shotsHit = 0;
      this.showNotice('Training · Target Range (Static & Moving Targets)', 2.2);
    } else if (zone === 'combat_zone') {
      p.x = 34;
      p.z = 0;
      // Ensure live bots exist in combat zone
      const aliveBots = this.actors.filter((a) => a.isBot && a.alive).length;
      if (aliveBots < 3) {
        for (let i = aliveBots; i < 4; i++) {
          const bx = 34 + (Math.random() - 0.5) * 18;
          const bz = -18 + (Math.random() - 0.5) * 12;
          const by = getGroundHeight(this.mapId, bx, bz, true);
          const charId = CHARACTERS[i % CHARACTERS.length]?.id ?? 'char_kael';
          const en = this.createActor(`tbot_${this.idSeq++}`, `Target Bot ${i + 1}`, false, true, 1 + i, charId, bx, by, bz);
          en.weapons[0] = this.makeWeaponState('m4a1', 'uncommon');
          en.activeSlot = 0;
          en.rig.updateWeapon('m4a1', 'w_standard');
        }
      }
      this.showNotice('Training · Combat Zone (Endless Bot Battles)', 2.2);
    } else {
      p.x = -34;
      p.z = 8;
      this.showNotice('Training · Social Zone (Vehicles, Emotes & Stunts)', 2.2);
    }
    p.y = getGroundHeight(this.mapId, p.x, p.z, true);
    p.rig.group.position.set(p.x, p.y, p.z);
    this.emitHud();
  }

  public playMatchEmote(emote: EmoteId) {
    this.activeMatchEmote = emote;
    this.activeMatchEmoteTimer = 2.8;
    const p = this.playerActor;
    if (p) {
      for (let i = 0; i < 6; i++) this.spawnImpact(p.x, p.y + 1.6, p.z, '#f59e0b');
    }
    this.showNotice(`Emote: ${emote.replace(/_/g, ' ')}`, 1.8);
    this.emitHud();
  }

  public deployBonfire() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || this.bonfireCharges <= 0) {
      this.showNotice('No Bonfire available', 1.4);
      return;
    }
    this.bonfireCharges--;
    const bx = p.x + Math.sin(this.camYaw) * 2.4;
    const bz = p.z + Math.cos(this.camYaw) * 2.4;
    const by = getGroundHeight(this.mapId, bx, bz, this.isArenaMode());
    const bg = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(5.6, 6.0, 28),
      new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.35, 8),
      new THREE.MeshBasicMaterial({ color: '#fb923c' })
    );
    fire.position.y = 0.65;
    bg.position.set(bx, by, bz);
    bg.add(ring, fire);
    this.fxGroup.add(bg);
    this.bonfireZones.push({ x: bx, y: by, z: bz, timer: 10, mesh: bg });
    gameAudio.playHeal();
    this.showNotice('Bonfire deployed · Stand inside to heal HP & EP!', 2.2);
    this.emitHud();
  }

  public deployLaunchPad(mini = false) {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked) return;
    if (mini) {
      if (this.miniLaunchPadCharges <= 0) {
        this.showNotice('No Mini Launch Pad left', 1.4);
        return;
      }
      this.miniLaunchPadCharges--;
    } else {
      if (this.launchPadCharges <= 0) {
        this.showNotice('No Launch Pad left', 1.4);
        return;
      }
      this.launchPadCharges--;
    }
    const sx = Math.sin(this.camYaw);
    const cz = Math.cos(this.camYaw);
    const lx = p.x + sx * 2.6;
    const lz = p.z + cz * 2.6;
    const ly = getGroundHeight(this.mapId, lx, lz, this.isArenaMode());
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(mini ? 1.1 : 1.7, mini ? 1.3 : 2.0, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: mini ? '#22d3ee' : '#f59e0b', emissive: mini ? '#0891b2' : '#d97706', emissiveIntensity: 0.6 })
    );
    pad.position.set(lx, ly + 0.14, lz);
    this.fxGroup.add(pad);
    this.launchPads.push({ x: lx, y: ly, z: lz, dirX: sx, dirZ: cz });
    // Instant boost launch forward and up!
    p.vy = mini ? 14.5 : 21.0;
    p.vx = sx * (mini ? 14 : 21);
    p.vz = cz * (mini ? 14 : 21);
    p.grounded = false;
    gameAudio.playJump();
    this.showNotice(mini ? 'Mini Launch Pad Boost!' : 'Launch Pad Deployed!', 1.8);
    this.emitHud();
  }

  private buildCraftlandProps(map: CraftlandMap) {
    const scale = 2.6;
    const wallMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 });
    const houseMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.75 });
    const boxMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
    const padMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.35 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });

    for (const o of map.objects.slice(0, 80)) {
      const wx = o.x * scale;
      const wz = o.z * scale;
      const gy = getGroundHeight(this.mapId, wx, wz, this.isArenaMode()) + (o.y ?? 0);
      if (o.kind === 'house' || o.kind === 'building') {
        const h = o.kind === 'building' ? 6.5 : 3.6;
        const w = o.kind === 'building' ? 5.2 : 4.4;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), o.kind === 'building' ? wallMat : houseMat);
        mesh.position.set(wx, gy + h * 0.5, wz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.worldGroup?.add(mesh);
        this.colliders.push({
          id: `cl_${o.id}`,
          minX: wx - w * 0.5,
          maxX: wx + w * 0.5,
          minY: gy,
          maxY: gy + h,
          minZ: wz - w * 0.5,
          maxZ: wz + w * 0.5,
        });
      } else if (o.kind === 'wall' || o.kind === 'box') {
        const w = o.kind === 'wall' ? 3.8 : 2.0;
        const h = o.kind === 'wall' ? 2.6 : 1.7;
        const d = o.kind === 'wall' ? 0.8 : 2.0;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.kind === 'wall' ? wallMat : boxMat);
        mesh.position.set(wx, gy + h * 0.5, wz);
        mesh.castShadow = true;
        this.worldGroup?.add(mesh);
        this.colliders.push({
          id: `cl_${o.id}`,
          minX: wx - w * 0.5,
          maxX: wx + w * 0.5,
          minY: gy,
          maxY: gy + h,
          minZ: wz - d * 0.5,
          maxZ: wz + d * 0.5,
        });
      } else if (o.kind === 'platform' || o.kind === 'ramp') {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 3.4), padMat);
        mesh.position.set(wx, gy, wz);
        this.worldGroup?.add(mesh);
        this.colliders.push({
          id: `cl_${o.id}`,
          minX: wx - 1.7,
          maxX: wx + 1.7,
          minY: gy - 0.3,
          maxY: gy + 0.25,
          minZ: wz - 1.7,
          maxZ: wz + 1.7,
        });
      } else if (o.kind === 'tree') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.2, 7), trunkMat);
        trunk.position.set(wx, gy + 1.6, wz);
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.8, 7), leafMat);
        leaf.position.set(wx, gy + 4.4, wz);
        this.worldGroup?.add(trunk, leaf);
      } else if (o.kind === 'loot') {
        this.spawnRandomLoot(wx, gy + 0.1, wz, true);
      }
    }
  }

  private getActiveEvoInfo(weaponId?: string): { name: string; level: number; dmgMult: number; rateMult: number; killColor: string } | null {
    if (!weaponId) return null;
    const evo = EVO_WEAPONS.find((e) => e.weaponId === weaponId);
    if (!evo) return null;
    const lv = this.evoLevels[evo.id] ?? 1;
    const dmgMult = lv >= 6 ? 1.12 : lv >= 3 ? 1.06 : lv >= 2 ? 1.03 : 1.0;
    const rateMult = lv >= 4 ? 1.08 : 1.0;
    return { name: evo.name, level: lv, dmgMult, rateMult, killColor: evo.accentColor };
  }

  public usePortal() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.inVehicleId || this.portalCharges <= 0) return;
    const dist = 22;
    const sx = Math.sin(this.camYaw);
    const cz = Math.cos(this.camYaw);
    const mapHalf = (this.isArenaMode() ? 60 : (MAP_DICT[this.mapId]?.size ?? 520) * 0.45);
    const nx = THREE.MathUtils.clamp(p.x + sx * dist, -mapHalf, mapHalf);
    const nz = THREE.MathUtils.clamp(p.z + cz * dist, -mapHalf, mapHalf);
    const ny = getGroundHeight(this.mapId, nx, nz, this.isArenaMode());
    this.portalCharges--;
    for (let i = 0; i < 8; i++) this.spawnImpact(p.x, p.y + 1, p.z, '#38bdf8');
    p.x = nx;
    p.z = nz;
    p.y = ny + 0.3;
    p.rig.group.position.set(p.x, p.y, p.z);
    for (let i = 0; i < 10; i++) this.spawnImpact(p.x, p.y + 1, p.z, '#0ea5e9');
    gameAudio.playPickup();
    this.showNotice('Portal Blink Activated!', 1.8);
    this.emitHud();
  }

  public useUav() {
    if (!this.playerActor || !this.playerActor.alive) return;
    this.uavTimer = 10;
    this.showNotice('UAV Radar Online · 10s', 2.0);
    this.emitMinimap();
    this.emitHud();
  }

  public useMiniDrone() {
    if (!this.playerActor || !this.playerActor.alive) return;
    this.droneTimer = 12;
    this.showNotice('Mini Drone Scanning · 12s', 2.0);
    this.emitMinimap();
    this.emitHud();
  }

  private reviveEliminatedTeammate(): boolean {
    const p = this.playerActor;
    if (!p || !this.canReviveInCurrentMode()) return false;
    const deadAlly = this.actors.find((a) => a.team === 0 && !a.isPlayer && !a.alive);
    if (!deadAlly) return false;
    deadAlly.alive = true;
    deadAlly.knocked = false;
    deadAlly.hp = deadAlly.maxHp;
    deadAlly.shield = 60;
    deadAlly.x = p.x + 2.6;
    deadAlly.z = p.z + 2.6;
    deadAlly.y = getGroundHeight(this.mapId, deadAlly.x, deadAlly.z, this.isArenaMode());
    deadAlly.rig.group.visible = true;
    deadAlly.rig.group.position.set(deadAlly.x, deadAlly.y, deadAlly.z);
    deadAlly.weapons[0] = this.makeWeaponState('m4a1', 'uncommon');
    deadAlly.activeSlot = 0;
    deadAlly.rig.updateWeapon('m4a1', 'w_standard');
    for (let i = 0; i < 10; i++) this.spawnImpact(deadAlly.x, deadAlly.y + 1.2, deadAlly.z, '#10b981');
    this.killFeed.unshift({
      id: this.killFeedSeq++,
      killer: p.name,
      victim: `${deadAlly.name} (Revived)`,
      weapon: 'Revive Card',
      headshot: false,
      isPlayerInvolved: true,
      time: this.elapsedTime,
    });
    if (this.killFeed.length > 5) this.killFeed.pop();
    this.showNotice(`${deadAlly.name} has been revived!`, 2.8);
    return true;
  }

  public toggleGlooWall() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.inVehicleId) return;
    if (this.phase !== 'combat' && this.phase !== 'buy_phase') return;
    if (p.glooWalls <= 0) {
      this.showNotice('No Gloo Walls left', 1.6);
      return;
    }
    if (!this.glooPreviewActive) {
      this.glooPreviewActive = true;
      this.showNotice('Tap Gloo again or Fire to place', 1.8);
    } else {
      this.deployGlooWall(p, true);
      this.glooPreviewActive = false;
    }
  }

  public quickDeployGloo() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.glooWalls <= 0 || p.inVehicleId) return;
    this.deployGlooWall(p, true);
    this.glooPreviewActive = false;
  }

  private deployGlooWall(actor: Actor, isPlayer: boolean) {
    const dist = 3.6;
    const usePreview = isPlayer && this.glooPreviewActive;
    const yaw = isPlayer ? this.camYaw : actor.yaw;
    const gx = usePreview ? this.glooPreviewPos.x : actor.x + Math.sin(yaw) * dist;
    const gz = usePreview ? this.glooPreviewPos.z : actor.z + Math.cos(yaw) * dist;
    const gy = getGroundHeight(this.mapId, gx, gz, this.isArenaMode());

    // Prevent placing directly inside a building wall
    if (usePreview && !this.glooPreviewValid) {
      this.showNotice('Cannot place wall here', 1.4);
      return;
    }

    const unlimitedGloo = this.mode === 'custom' && Boolean(this.customRoomConfig?.unlimitedGloo);
    if (!unlimitedGloo) {
      if (isPlayer && this.glooMakerCharges > 0 && actor.glooWalls <= 0) {
        this.glooMakerCharges--;
      } else {
        actor.glooWalls = Math.max(0, actor.glooWalls - 1);
      }
    }
    if (isPlayer) this.playerGlooPlaced++;
    const mesh = buildGlooWall(
      this.textures,
      isPlayer ? this.loadout.glooSkinId : 'g_std',
      false
    );
    mesh.position.set(gx, gy, gz);
    mesh.rotation.y = yaw;
    this.fxGroup.add(mesh);

    const collider: ColliderBox = {
      id: `gloo_${this.idSeq++}`,
      minX: gx - 1.9,
      maxX: gx + 1.9,
      minY: gy,
      maxY: gy + 2.4,
      minZ: gz - 1.0,
      maxZ: gz + 1.0,
      isBuilding: true,
    };
    this.glooWalls.push({
      id: collider.id,
      mesh,
      x: gx,
      y: gy,
      z: gz,
      yaw: mesh.rotation.y,
      hp: 420,
      maxHp: 420,
      collider,
    });
    if (isPlayer || Math.hypot(actor.x - (this.playerActor?.x ?? 0), actor.z - (this.playerActor?.z ?? 0)) < 35) {
      gameAudio.playGlooDeploy();
    }
  }

  public useMedkit() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.healTimer > 0) return;
    if (p.hp >= p.maxHp) return;
    if (p.medkits > 0) {
      p.medkits--;
      const quickHealerMult = this.equippedSkills.passives.includes('quick_healer') ? 0.65 : 1.0;
      const fast = this.loadout.petId === 'dog' ? 0.88 : 1.0;
      p.healTotal = 2.6 * fast * quickHealerMult;
      p.healTimer = p.healTotal;
      p.healAmount = 120;
      if (this.activeAdvPet === 'healing_otter') {
        p.ep = Math.min(p.maxEp, p.ep + 25 + (this.activePetLevel - 1) * 10);
      }
      gameAudio.playHeal();
    } else if (p.firstAids > 0) {
      p.firstAids--;
      const quickHealerMult = this.equippedSkills.passives.includes('quick_healer') ? 0.65 : 1.0;
      p.healTotal = 1.6 * quickHealerMult;
      p.healTimer = p.healTotal;
      p.healAmount = 55;
      if (this.activeAdvPet === 'healing_otter') {
        p.ep = Math.min(p.maxEp, p.ep + 18 + (this.activePetLevel - 1) * 8);
      }
      gameAudio.playHeal();
    }
  }

  public throwProjectile(kind: 'grenade' | 'smoke') {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.inVehicleId) return;
    if (kind === 'grenade' && p.grenades <= 0) return;
    if (kind === 'smoke' && p.smokes <= 0) return;
    if (kind === 'grenade') p.grenades--;
    else p.smokes--;

    this.spawnProjectile(p, kind, this.camYaw, this.camPitch);
  }

  private spawnProjectile(actor: Actor, kind: 'grenade' | 'smoke', yaw: number, pitch: number) {
    const beastBonus =
      actor.isPlayer && this.activeAdvPet === 'beast_companion'
        ? 1.2 + (this.activePetLevel - 1) * 0.06
        : 1.0;
    const speed = 19 * beastBonus;
    const vx = Math.sin(yaw) * Math.cos(pitch * 0.45) * speed;
    const vz = Math.cos(yaw) * Math.cos(pitch * 0.45) * speed;
    const vy = 7.5 - pitch * 4.5;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({
        color: kind === 'grenade' ? '#166534' : '#64748b',
        roughness: 0.5,
      })
    );
    mesh.position.set(actor.x, actor.y + 1.5, actor.z);
    this.fxGroup.add(mesh);
    this.projectiles.push({
      kind,
      ownerId: actor.id,
      mesh,
      x: actor.x,
      y: actor.y + 1.5,
      z: actor.z,
      vx,
      vy,
      vz,
      fuse: kind === 'grenade' ? 2.1 : 1.4,
    });
  }

  public activateAbility() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked || p.abilityCooldown > 0) return;
    const sk = ACTIVE_SKILL_MAP[this.equippedSkills.active];
    p.abilityMaxCooldown = sk.cooldown;
    p.abilityActiveTimer = Math.max(0.5, sk.duration);
    p.abilityCooldown = sk.cooldown;
    gameAudio.playAbility();

    if (sk.id === 'energy_shield') {
      p.shield = Math.min(p.maxShield, p.shield + 80);
      p.rig.setShieldActive(true);
    } else if (sk.id === 'energy_master') {
      p.ep = Math.min(p.maxEp, p.ep + 50);
      this.energyMasterTimer = sk.duration;
    } else if (sk.id === 'shadow_dash') {
      const sx = Math.sin(this.camYaw);
      const cz = Math.cos(this.camYaw);
      const dashDist = 14;
      const half = this.isArenaMode() ? 55 : (MAP_DICT[this.mapId]?.size ?? 520) * 0.45;
      for (let i = 0; i < 6; i++) this.spawnImpact(p.x, p.y + 1, p.z, '#a855f7');
      p.x = THREE.MathUtils.clamp(p.x + sx * dashDist, -half, half);
      p.z = THREE.MathUtils.clamp(p.z + cz * dashDist, -half, half);
      p.y = getGroundHeight(this.mapId, p.x, p.z, this.isArenaMode());
      p.rig.group.position.set(p.x, p.y, p.z);
      for (let i = 0; i < 8; i++) this.spawnImpact(p.x, p.y + 1, p.z, '#c084fc');
    } else if (sk.id === 'camouflage') {
      this.camouflageTimer = sk.duration;
    }
    this.showNotice(`${sk.name} activated!`, 2.2);
    this.emitHud();
  }

  public interactOrVehicle() {
    const p = this.playerActor;
    if (!p || !p.alive || p.knocked) return;

    // Exit current vehicle
    if (p.inVehicleId) {
      const veh = this.vehicles.find((v) => v.id === p.inVehicleId);
      if (veh) {
        veh.driverId = null;
        p.x = veh.x + Math.cos(veh.yaw) * 2.4;
        p.z = veh.z - Math.sin(veh.yaw) * 2.4;
        p.y = getGroundHeight(this.mapId, p.x, p.z, this.isArenaMode());
      }
      p.inVehicleId = null;
      return;
    }

    // Revive nearby knocked teammate
    const mate = this.actors.find(
      (a) =>
        a.id !== p.id &&
        a.alive &&
        a.knocked &&
        a.team === p.team &&
        Math.hypot(a.x - p.x, a.z - p.z) < 3.4
    );
    if (mate) {
      mate.knocked = false;
      mate.hp = Math.round(mate.maxHp * 0.45);
      mate.bleedoutTimer = 0;
      gameAudio.playHeal();
      this.showNotice(`Revived ${mate.name}`, 2);
      return;
    }

    // Training Supply station
    if (this.mode === 'training') {
      for (const s of this.supplyStations) {
        if (Math.hypot(s.x - p.x, s.z - p.z) < 3.6) {
          p.glooWalls = 10;
          p.medkits = 5;
          p.grenades = 5;
          p.smokes = 5;
          p.weapons.forEach((w) => {
            if (w) {
              const wd = WEAPON_MAP[w.weaponId];
              w.ammoInMag = wd.magSize;
              w.reserveAmmo = wd.magSize * 6;
            }
          });
          this.callbacks.onSupplyStation?.();
          return;
        }
      }
    }

    // Check Vending Machine (match-only coins)
    for (const vm of this.vendingMachines) {
      if (Math.hypot(vm.x - p.x, vm.z - p.z) < 3.8) {
        this.callbacks.onVendingOpen?.();
        return;
      }
    }

    // Check Revival Point (uses Revive Card or revives fallen squad mate)
    for (const rp of this.revivalPoints) {
      if (Math.hypot(rp.x - p.x, rp.z - p.z) < 4.4) {
        const deadMate = this.actors.find((a) => !a.isPlayer && a.team === p.team && !a.alive);
        if (deadMate) {
          deadMate.alive = true;
          deadMate.knocked = false;
          deadMate.hp = deadMate.maxHp;
          deadMate.shield = 50;
          deadMate.x = rp.x + 2;
          deadMate.z = rp.z;
          deadMate.y = rp.y + 0.1;
          deadMate.rig.group.visible = true;
          gameAudio.playHeal();
          this.showNotice(`Revived ${deadMate.name} at Revival Point!`, 2.4);
          return;
        } else if (this.playerReviveCards > 0 && p.hp < p.maxHp) {
          this.playerReviveCards--;
          p.hp = p.maxHp;
          p.shield = p.maxShield;
          gameAudio.playHeal();
          this.showNotice('Revive Card restored HP & Shield!', 2.2);
          return;
        }
        this.showNotice('All squad members are alive', 1.6);
        return;
      }
    }

    // Check Airdrop crate
    for (const ad of this.airdrops) {
      if (ad.landed && !ad.opened && Math.hypot(ad.x - p.x, ad.z - p.z) < 4.2) {
        ad.opened = true;
        this.spawnRandomLoot(ad.x - 1.2, ad.targetY + 0.08, ad.z, true);
        this.spawnRandomLoot(ad.x + 1.2, ad.targetY + 0.08, ad.z, true);
        p.glooWalls += 3;
        p.medkits += 2;
        this.playerMatchCoins += 250;
        this.playerLootCollected += 2;
        gameAudio.playPickup();
        this.showNotice('Airdrop opened! +250 Match Coins', 2.4);
        return;
      }
    }

    // Check Arsenal Vault
    for (const ar of this.arsenals) {
      if (!ar.opened && Math.hypot(ar.x - p.x, ar.z - p.z) < 4.2) {
        ar.opened = true;
        this.spawnRandomLoot(ar.x, ar.y + 0.12, ar.z + 1.6, true);
        this.spawnRandomLoot(ar.x + 1.3, ar.y + 0.12, ar.z + 1.6, true);
        this.playerMatchCoins += 300;
        this.playerReviveCards += 1;
        gameAudio.playPickup();
        this.showNotice('Arsenal unlocked! +300 Match Coins & Revive Card', 2.6);
        return;
      }
    }

    // Check Zipline
    for (const zl of this.ziplines) {
      const da = Math.hypot(zl.ax - p.x, zl.az - p.z);
      const db = Math.hypot(zl.bx - p.x, zl.bz - p.z);
      if (da < 3.6) {
        this.ziplineRide = { ax: zl.ax, ay: zl.ay + 5, az: zl.az, bx: zl.bx, by: zl.by + 5, bz: zl.bz, t: 0 };
        this.showNotice('Riding zipline', 1.4);
        return;
      } else if (db < 3.6) {
        this.ziplineRide = { ax: zl.bx, ay: zl.by + 5, az: zl.bz, bx: zl.ax, by: zl.ay + 5, bz: zl.az, t: 0 };
        this.showNotice('Riding zipline', 1.4);
        return;
      }
    }

    // Check Launch Pad
    for (const lp of this.launchPads) {
      if (Math.hypot(lp.x - p.x, lp.z - p.z) < 3.4) {
        p.vy = 24;
        p.vx = lp.dirX * 36;
        p.vz = lp.dirZ * 36;
        p.grounded = false;
        p.parachuting = true;
        this.showNotice('Launched!', 1.5);
        return;
      }
    }

    // Enter nearby vehicle
    for (const v of this.vehicles) {
      if (v.destroyed || v.driverId) continue;
      if (Math.hypot(v.x - p.x, v.z - p.z) < 4.2) {
        v.driverId = p.id;
        p.inVehicleId = v.id;
        this.showNotice(`Driving ${VEHICLE_SPECS[v.type].name}`, 1.8);
        return;
      }
    }

    // Manual loot pickup
    for (const l of this.loots) {
      if (l.collected) continue;
      if (Math.hypot(l.x - p.x, l.z - p.z) < 3.4) {
        this.pickupLoot(p, l);
        return;
      }
    }
  }

  public buyVendingItem(
    itemOrKind: VendingItemDef | string,
    weaponId?: string,
    cost = 0
  ): { ok: boolean; message: string } {
    const p = this.playerActor;
    if (!p || !p.alive) return { ok: false, message: 'Cannot purchase right now' };

    const kind = typeof itemOrKind === 'string' ? itemOrKind : itemOrKind.kind;
    const itemCost = typeof itemOrKind === 'string' ? cost : itemOrKind.cost;
    const itemName = typeof itemOrKind === 'string' ? kind : itemOrKind.name;
    const wid = typeof itemOrKind === 'string' ? weaponId : itemOrKind.weaponId;
    const amount = typeof itemOrKind === 'string' ? 2 : (itemOrKind.amount ?? 1);

    if (kind === 'revive_card') {
      if (!this.canReviveInCurrentMode()) {
        this.showNotice('Revival unavailable in Solo mode', 2.0);
        return { ok: false, message: 'Revival is only available in Duo/Squad modes' };
      }
      const hasEliminated = this.actors.some((a) => a.team === 0 && !a.isPlayer && !a.alive);
      if (!hasEliminated) {
        return { ok: false, message: 'No eliminated teammate to revive' };
      }
    }

    if (this.playerMatchCoins < itemCost) {
      this.showNotice('Not Enough FF Coins', 1.8);
      return { ok: false, message: 'Not Enough FF Coins' };
    }

    this.playerMatchCoins -= itemCost;

    if (kind === 'weapon' && wid) {
      const def = WEAPON_MAP[wid];
      if (def) {
        const slot = def.category === 'pistol' ? 2 : !p.weapons[0] ? 0 : !p.weapons[1] ? 1 : p.activeSlot === 2 || p.activeSlot === 3 ? 0 : p.activeSlot;
        p.weapons[slot] = this.makeWeaponState(wid, 'epic');
        p.activeSlot = slot;
        p.rig.updateWeapon(wid, this.loadout.weaponSkinId);
      }
    } else if (kind === 'scope' && typeof itemOrKind !== 'string' && itemOrKind.scopeType) {
      const sc = itemOrKind.scopeType;
      this.scopeInventory[sc] = (this.scopeInventory[sc] ?? 0) + 1;
      // Auto-equip immediately if current weapon supports removable scopes and has none
      const activeEq = p.weapons[p.activeSlot];
      if (activeEq && getWeaponScopeInfo(activeEq.weaponId).supportsRemovable && (!activeEq.scope || activeEq.scope === 'none')) {
        this.scopeInventory[sc] -= 1;
        activeEq.scope = sc;
      }
    } else if (kind === 'silencer') {
      const activeEq = p.weapons[p.activeSlot];
      const def = activeEq ? WEAPON_MAP[activeEq.weaponId] : null;
      if (activeEq && def && def.category !== 'melee' && def.category !== 'special' && !activeEq.silenced) {
        activeEq.silenced = true;
      } else {
        this.silencers++;
      }
    } else if (kind === 'extended_mag') {
      const activeEq = p.weapons[p.activeSlot];
      const def = activeEq ? WEAPON_MAP[activeEq.weaponId] : null;
      if (activeEq && def && def.category !== 'melee' && !activeEq.extendedMag) {
        activeEq.extendedMag = true;
        activeEq.ammoInMag = this.getEffectiveMagSize(activeEq);
      } else {
        this.extendedMags++;
      }
    } else if (kind === 'vest') {
      p.vestLevel = 3;
      p.vestMaxDurability = ARMOR_MAX_DURABILITY[3] ?? 240;
      p.vestDurability = p.vestMaxDurability;
      p.shield = Math.min(p.maxShield, Math.max(p.shield, 75));
    } else if (kind === 'helmet') {
      p.helmetLevel = 3;
      p.helmetMaxDurability = ARMOR_MAX_DURABILITY[3] ?? 240;
      p.helmetDurability = p.helmetMaxDurability;
    } else if (kind === 'repair_kit') {
      if (p.vestLevel > 0) p.vestDurability = p.vestMaxDurability;
      if (p.helmetLevel > 0) p.helmetDurability = p.helmetMaxDurability;
      this.repairKits++;
    } else if (kind === 'medkit') {
      p.medkits += amount;
    } else if (kind === 'super_medkit') {
      this.superMedkits++;
    } else if (kind === 'inhaler') {
      this.inhalers += amount;
    } else if (kind === 'gloo') {
      p.glooWalls += amount;
    } else if (kind === 'gloo_chip') {
      p.glooWalls += 3;
      this.glooChips++;
    } else if (kind === 'grenade') {
      p.grenades += amount;
    } else if (kind === 'smoke') {
      p.smokes += amount;
    } else if (kind === 'mini_drone') {
      this.droneTimer = 12;
    } else if (kind === 'portal') {
      this.portalCharges++;
    } else if (kind === 'uav') {
      this.uavTimer = 10;
    } else if (kind === 'revive_card') {
      this.reviveEliminatedTeammate();
    } else if (kind === 'ammo') {
      p.weapons.forEach((w) => {
        if (w) {
          const wd = WEAPON_MAP[w.weaponId];
          w.reserveAmmo += wd.magSize * 3;
        }
      });
    }

    gameAudio.playPickup();
    this.showNotice(`Purchased ${itemName}`, 1.8);
    this.emitHud();
    this.emitMinimap();
    return { ok: true, message: `Purchased ${itemName}` };
  }

  public buyClashSquadItem(kind: string, weaponId?: string, cost = 0) {
    const p = this.playerActor;
    if (!p || this.phase !== 'buy_phase' || this.csCurrency < cost) return;
    this.csCurrency -= cost;
    if (kind === 'weapon' && weaponId) {
      const def = WEAPON_MAP[weaponId];
      const slot = def.category === 'pistol' ? 2 : 0;
      p.weapons[slot] = this.makeWeaponState(weaponId, 'rare');
      p.activeSlot = slot;
      p.rig.updateWeapon(weaponId, this.loadout.weaponSkinId);
    } else if (kind === 'vest') {
      p.vestLevel = Math.min(4, p.vestLevel + 1);
      p.vestMaxDurability = ARMOR_MAX_DURABILITY[p.vestLevel] ?? 120;
      p.vestDurability = p.vestMaxDurability;
      p.shield = Math.min(p.maxShield, 30 + p.vestLevel * 18);
    } else if (kind === 'helmet') {
      p.helmetLevel = Math.min(4, p.helmetLevel + 1);
      p.helmetMaxDurability = ARMOR_MAX_DURABILITY[p.helmetLevel] ?? 120;
      p.helmetDurability = p.helmetMaxDurability;
    } else if (kind === 'gloo') {
      p.glooWalls += 2;
    } else if (kind === 'medkit') {
      p.medkits += 1;
    } else if (kind === 'grenade') {
      p.grenades += 1;
    }
    gameAudio.playPickup();
    this.emitHud();
  }

  public pickLoneWolfWeapon(weaponId: string) {
    const p = this.playerActor;
    if (!p) return;
    p.weapons[0] = this.makeWeaponState(weaponId, 'epic');
    p.activeSlot = 0;
    p.rig.updateWeapon(weaponId, this.loadout.weaponSkinId);
    if (this.mode === 'lone_wolf_1v1' || this.mode === 'lone_wolf_2v2') {
      // Mirror weapon to opponents for fair competitive duel
      for (const a of this.actors) {
        if (!a.isPlayer) {
          a.weapons[0] = this.makeWeaponState(weaponId, 'epic');
          a.activeSlot = 0;
          a.rig.updateWeapon(weaponId);
        }
      }
      this.loneWolfPickWeapon = false;
      this.phase = 'combat';
      this.roundTimer = 75;
    } else if (this.mode === 'training') {
      p.rig.updateWeapon(weaponId, this.loadout.weaponSkinId);
    }
    gameAudio.playPickup();
    this.emitHud();
  }

  public skipBuyPhase() {
    if (this.phase === 'buy_phase') {
      this.phase = 'combat';
      this.roundTimer = 95;
      this.roundMessage = '';
      this.emitHud();
    }
  }

  private showNotice(text: string, duration = 2.2) {
    this.noticeText = text;
    this.noticeTimer = duration;
  }

  private isArenaMode() {
    return (
      this.mode === 'clash_squad' ||
      this.mode === 'cs_ranked' ||
      this.mode === 'lone_wolf_1v1' ||
      this.mode === 'lone_wolf_2v2' ||
      this.mode === 'training'
    );
  }

  // --- INPUT HANDLERS ---
  private onKeyDown(e: KeyboardEvent) {
    if (this.inLobby) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (this.paused) return;

    if (e.code === 'Space') this.triggerJump();
    if (e.code === 'KeyC') this.toggleCrouch();
    if (e.code === 'KeyZ') this.toggleProne();
    if (e.code === 'KeyR') this.triggerReload();
    if (e.code === 'KeyQ' || e.code === 'KeyG') this.toggleGlooWall();
    if (e.code === 'KeyE' || e.code === 'KeyF') this.interactOrVehicle();
    if (e.code === 'KeyH' || e.code === 'Digit5') this.useMedkit();
    if (e.code === 'KeyX') this.activateAbility();
    if (e.code === 'KeyV') this.throwProjectile('grenade');
    if (e.code === 'KeyB') this.throwProjectile('smoke');
    if (e.code === 'Digit1') this.selectSlot(0);
    if (e.code === 'Digit2') this.selectSlot(1);
    if (e.code === 'Digit3') this.selectSlot(2);
    if (e.code === 'Digit4') this.selectSlot(3);
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private onPointerDown(e: PointerEvent) {
    gameAudio.unlock();
    if (this.inLobby) {
      this.lobbyDragging = true;
      this.lobbyLastX = e.clientX;
      return;
    }
    if (this.paused || this.phase === 'buy_phase' || this.phase === 'weapon_pick') return;
    if (e.button === 2) {
      this.isADS = !this.isADS;
      return;
    }
    if (e.pointerType === 'mouse' && e.button === 0) {
      if (this.glooPreviewActive) {
        this.deployGlooWall(this.playerActor!, true);
        this.glooPreviewActive = false;
      } else {
        this.mouseFiring = true;
      }
      if (document.pointerLockElement !== this.renderer.domElement && this.phase === 'combat') {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Pointer lock may be blocked in iframes; drag fallback still works
        }
      }
    }
  }

  private onPointerMove(e: PointerEvent) {
    if (this.inLobby) {
      if (this.lobbyDragging) {
        const dx = e.clientX - this.lobbyLastX;
        this.lobbyLastX = e.clientX;
        this.lobbyTurntableYaw += dx * 0.012;
      }
      return;
    }
    if (this.paused) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.applyLookDelta(e.movementX, e.movementY);
    } else if (e.buttons === 1 && e.pointerType === 'mouse' && !this.mouseFiring) {
      this.applyLookDelta(e.movementX, e.movementY);
    }
  }

  // --- MAIN TICK ---
  private tick() {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const now = performance.now();

    if (this.settings.fpsCap === 30 && now - this.lastFrameTs < 30 && !this.isSoftwareGl) {
      this.scheduleNextTick();
      return;
    }
    this.lastFrameTs = now;
    this.elapsedTime += dt;

    if (this.inLobby) {
      this.updateLobby(dt);
    } else if (!this.paused) {
      this.updateMatch(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private updateLobby(dt: number) {
    if (this.lobbyEmoteTimer > 0) {
      this.lobbyEmoteTimer -= dt;
      if (this.lobbyEmoteTimer <= 0) this.lobbyEmote = 'idle';
    }
    if (this.lobbyCloudGroup) {
      this.lobbyCloudGroup.rotation.y += dt * 0.008;
    }
    if (this.lobbyRig) {
      if (!this.lobbyDragging && this.lobbyEmote === 'idle') {
        this.lobbyTurntableYaw = THREE.MathUtils.damp(this.lobbyTurntableYaw, this.lobbyTurntableYaw + dt * 0.14, 4, dt);
      }
      this.lobbyRig.group.rotation.y = this.lobbyTurntableYaw;
      this.lobbyRig.animate(dt, this.elapsedTime, {
        speed: 0,
        grounded: true,
        crouch: false,
        prone: false,
        ads: false,
        shootKick: 0,
        reloadFrac: 0,
        freefall: false,
        parachuting: false,
        knocked: false,
        dead: false,
        inVehicle: false,
        idleLobby: true,
        emote: this.lobbyEmote,
      });
    }
    if (this.lobbyPet) {
      this.lobbyPet.animate(this.elapsedTime, false);
    }
  }

  private updateMatch(dt: number) {
    if (this.worldWaterMesh) {
      const wm = this.worldWaterMesh.material as THREE.MeshStandardMaterial;
      if (wm.normalMap) {
        wm.normalMap.offset.x += dt * 0.035;
        wm.normalMap.offset.y += dt * 0.022;
      }
    }
    if (this.worldCloudGroup) {
      this.worldCloudGroup.rotation.y += dt * 0.006;
    }
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = '';
    }
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer -= dt;
    if (this.damageFlashTimer > 0) this.damageFlashTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.8);

    // Update floating damage indicators
    for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
      const f = this.floatingDamages[i];
      f.life -= dt;
      f.y -= dt * 9;
      if (f.life <= 0) this.floatingDamages.splice(i, 1);
    }

    // Update training moving targets
    for (const t of this.trainingTargets) {
      if (t.respawnTimer > 0) {
        t.respawnTimer -= dt;
        t.mesh.visible = t.respawnTimer <= 0;
        if (t.respawnTimer <= 0) t.hp = t.maxHp;
      }
      if (t.moving && t.respawnTimer <= 0) {
        t.x = t.baseX + Math.sin(this.elapsedTime * t.speed * 0.5) * t.range;
        t.mesh.position.x = t.x;
      }
    }

    // Airplane phase
    if (this.planeMesh) {
      this.planeProgress += dt * 0.032;
      const px = THREE.MathUtils.lerp(this.planeStart.x, this.planeEnd.x, this.planeProgress);
      const pz = THREE.MathUtils.lerp(this.planeStart.y, this.planeEnd.y, this.planeProgress);
      this.planeMesh.position.set(px, 96, pz);

      // Bots jump off plane at their scheduled fractions
      for (const b of this.actors) {
        if (b.isBot && b.inPlane && this.planeProgress >= b.planeJumpFrac) {
          b.inPlane = false;
          b.freefall = true;
          b.x = px + (Math.random() - 0.5) * 6;
          b.y = 92;
          b.z = pz + (Math.random() - 0.5) * 6;
          b.vy = -14;
          b.rig.group.visible = true;
        }
      }

      if (this.playerActor?.inPlane) {
        this.playerActor.x = px;
        this.playerActor.y = 96;
        this.playerActor.z = pz;
        if (this.planeProgress >= 0.94) {
          this.jumpFromPlane();
        }
      }

      if (this.planeProgress >= 1.15) {
        this.entityGroup.remove(this.planeMesh);
        this.planeMesh = null;
      }
    }

    // Round phase timers (Clash Squad / Lone Wolf)
    if (this.phase === 'buy_phase' || this.phase === 'weapon_pick') {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) {
        this.phase = 'combat';
        this.loneWolfPickWeapon = false;
        this.roundTimer = 90;
        this.roundMessage = '';
      }
    } else if (this.phase === 'round_end') {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) {
        this.roundNumber++;
        if (this.mode === 'clash_squad' || this.mode === 'cs_ranked') {
          if (this.teamScore >= 4 || this.enemyScore >= 4 || this.roundNumber > this.maxRounds) {
            this.finishMatch(this.teamScore >= this.enemyScore ? 'victory' : 'defeat');
          } else {
            this.spawnClashSquadRound();
          }
        } else {
          const teamSize = this.mode === 'lone_wolf_2v2' ? 2 : 1;
          if (this.teamScore >= 5 || this.enemyScore >= 5 || this.roundNumber > this.maxRounds) {
            this.finishMatch(this.teamScore >= this.enemyScore ? 'victory' : 'defeat');
          } else {
            this.spawnLoneWolfRound(teamSize);
          }
        }
      }
    }

    if (
      this.phase === 'combat' ||
      this.phase === 'freefall' ||
      this.phase === 'parachute' ||
      this.phase === 'airplane'
    ) {
      this.survivalSec += dt;
    }

    // Safe Zone, Airdrops & Red Zone (Battle Royale / Custom)
    if (!this.isArenaMode() && this.zoneMesh && (this.phase === 'combat' || this.phase === 'freefall' || this.phase === 'parachute')) {
      this.updateSafeZone(dt);
      this.updateAirdropsAndRedZone(dt);
    }

    // Update player input
    if (this.playerActor) {
      this.updatePlayer(this.playerActor, dt);
    }

    // Tick tactical scanners (UAV & Mini Drone)
    if (this.uavTimer > 0) this.uavTimer = Math.max(0, this.uavTimer - dt);
    if (this.droneTimer > 0) this.droneTimer = Math.max(0, this.droneTimer - dt);

    // Update AI bots
    for (const a of this.actors) {
      if (a.isBot) this.updateBot(a, dt);
      this.updateActorCommon(a, dt);
    }

    // Update player pet following
    if (this.playerPet && this.playerActor && this.playerActor.alive && !this.playerActor.inPlane) {
      const p = this.playerActor;
      const targetX = p.x - Math.cos(p.yaw) * 1.15 - Math.sin(p.yaw) * 0.9;
      const targetZ = p.z + Math.sin(p.yaw) * 1.15 - Math.cos(p.yaw) * 0.9;
      this.playerPet.group.position.x = THREE.MathUtils.damp(this.playerPet.group.position.x, targetX, 6, dt);
      this.playerPet.group.position.z = THREE.MathUtils.damp(this.playerPet.group.position.z, targetZ, 6, dt);
      this.playerPet.group.position.y = THREE.MathUtils.damp(
        this.playerPet.group.position.y,
        getWalkableSurfaceY(this.mapId, this.playerPet.group.position.x, this.playerPet.group.position.z, p.y, this.colliders, this.ramps, this.isArenaMode()),
        8,
        dt
      );
      this.playerPet.group.rotation.y = p.yaw;
      this.playerPet.animate(this.elapsedTime, Math.hypot(p.vx, p.vz) > 0.5);
      this.playerPet.group.visible = !p.inVehicleId && !p.freefall && !p.parachuting;
    }

    // Update vehicles
    this.updateVehicles(dt);

    // Update loot bobbing & player auto-pickup
    this.updateLoots(dt);

    // Update projectiles, smoke, tracers, particles
    this.updateFX(dt);

    // Update Gloo Wall placement preview
    this.updateGlooPreview();

    // Update camera
    this.updateCamera(dt);

    // Check victory / defeat conditions
    if (!this.matchEnded && this.mode !== 'training') {
      this.checkMatchState();
    }

    // Emit throttled HUD & Minimap snapshots
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
    this.mmEmitAccum += dt;
    if (this.mmEmitAccum >= 0.14) {
      this.mmEmitAccum = 0;
      this.emitMinimap();
    }
  }

  private updateSafeZone(dt: number) {
    const stage = ZONE_STAGES[Math.min(this.zoneStage, ZONE_STAGES.length - 1)];
    const speedMult = this.customPreset?.zoneSpeedMult ?? 1.0;
    this.zoneTimer -= dt * speedMult;

    if (!this.zoneShrinking) {
      if (this.zoneTimer <= 0) {
        this.zoneShrinking = true;
        this.zoneTimer = stage.shrink;
        this.zoneShrinkStartRadius = this.zoneRadius;
        this.zoneShrinkStartX = this.zoneX;
        this.zoneShrinkStartZ = this.zoneZ;
        this.showNotice('Safe Zone is shrinking!', 2.6);
      }
    } else {
      const t = 1 - Math.max(0, this.zoneTimer) / Math.max(0.1, stage.shrink);
      this.zoneRadius = THREE.MathUtils.lerp(this.zoneShrinkStartRadius, this.nextZoneRadius, t);
      this.zoneX = THREE.MathUtils.lerp(this.zoneShrinkStartX, this.nextZoneX, t);
      this.zoneZ = THREE.MathUtils.lerp(this.zoneShrinkStartZ, this.nextZoneZ, t);
      if (this.zoneTimer <= 0) {
        this.zoneShrinking = false;
        this.zoneStage = Math.min(ZONE_STAGES.length - 1, this.zoneStage + 1);
        const nextStage = ZONE_STAGES[this.zoneStage];
        this.zoneTimer = nextStage.wait;
        const shift = (this.zoneRadius - nextStage.radius) * 0.4;
        this.nextZoneX = this.zoneX + (Math.random() - 0.5) * shift;
        this.nextZoneZ = this.zoneZ + (Math.random() - 0.5) * shift;
        this.nextZoneRadius = nextStage.radius;
      }
    }

    if (this.zoneMesh) {
      this.zoneMesh.position.set(this.zoneX, 36, this.zoneZ);
      this.zoneMesh.scale.set(Math.max(1, this.zoneRadius), 1, Math.max(1, this.zoneRadius));
    }

    // Apply danger zone damage
    for (const a of this.actors) {
      if (!a.alive || a.inPlane || a.freefall || a.parachuting) continue;
      const dist = Math.hypot(a.x - this.zoneX, a.z - this.zoneZ);
      if (dist > this.zoneRadius) {
        a.hp -= stage.dps * dt;
        if (a.isPlayer) this.damageFlashTimer = Math.max(this.damageFlashTimer, 0.14);
        if (a.hp <= 0) {
          this.eliminateActor(a, null, 'Safe Zone', false);
        }
      }
    }
  }

  private updatePlayer(p: Actor, dt: number) {
    if (!p.alive || p.inPlane) return;

    // Input axes
    let moveX = this.touchMoveX;
    let moveY = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    // Active Zipline ride
    if (this.ziplineRide) {
      this.ziplineRide.t += dt * 0.52;
      const t = Math.min(1, this.ziplineRide.t);
      p.x = THREE.MathUtils.lerp(this.ziplineRide.ax, this.ziplineRide.bx, t);
      p.y = THREE.MathUtils.lerp(this.ziplineRide.ay, this.ziplineRide.by, t) - 2.2;
      p.z = THREE.MathUtils.lerp(this.ziplineRide.az, this.ziplineRide.bz, t);
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.rig.group.position.set(p.x, p.y, p.z);
      if (t >= 1) {
        this.ziplineRide = null;
        p.y = getGroundHeight(this.mapId, p.x, p.z, this.isArenaMode());
      }
      return;
    }

    // Driving vehicle
    if (p.inVehicleId) {
      const veh = this.vehicles.find((v) => v.id === p.inVehicleId);
      if (veh && !veh.destroyed) {
        const spec = VEHICLE_SPECS[veh.type];
        const throttle =
          this.vehicleInput.throttle !== 0 ? this.vehicleInput.throttle : -moveY;
        const steer =
          this.vehicleInput.steer !== 0 ? this.vehicleInput.steer : -moveX;
        const braking = this.vehicleInput.brake || this.keys.has('Space');
        const handbraking = this.vehicleInput.handbrake;
        if (handbraking) {
          veh.speed = THREE.MathUtils.damp(veh.speed, 0, 7.5, dt);
        } else if (braking) {
          if (veh.speed > 1) {
            veh.speed = Math.max(0, veh.speed - spec.accel * 1.9 * dt);
          } else {
            veh.speed -= spec.accel * 0.6 * dt;
          }
        } else if (veh.fuel > 0) {
          if (Math.abs(throttle) > 0.05) {
            veh.speed += throttle * spec.accel * dt;
            veh.fuel = Math.max(0, veh.fuel - dt * 1.4);
          } else {
            veh.speed = THREE.MathUtils.damp(veh.speed, 0, 2.2, dt);
          }
        } else {
          veh.speed = THREE.MathUtils.damp(veh.speed, 0, 1.5, dt);
        }
        veh.speed = THREE.MathUtils.clamp(veh.speed, -spec.maxSpeed * 0.4, spec.maxSpeed);
        if (Math.abs(veh.speed) > 0.5) {
          const driftTurn = handbraking ? 1.45 : 1.0;
          veh.yaw += steer * spec.turn * driftTurn * (veh.speed > 0 ? 1 : -1) * dt;
        }
        p.x = veh.x;
        p.y = veh.y + 0.5;
        p.z = veh.z;
        p.yaw = veh.yaw;
        this.camYaw = THREE.MathUtils.damp(this.camYaw, veh.yaw + Math.PI, 2.4, dt);
        veh.engineTimer -= dt;
        if (veh.engineTimer <= 0 && Math.abs(veh.speed) > 1.5) {
          veh.engineTimer = 0.09;
          gameAudio.playEngineTick(Math.abs(veh.speed) / spec.maxSpeed);
        }
      }
      return;
    }

    // Forward/Right vectors based on camera yaw
    _fwd.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    _right.set(-Math.cos(this.camYaw), 0, Math.sin(this.camYaw));

    // Freefall / Parachute steering (Sky Falcon speeds up descent!)
    if (p.freefall || p.parachuting) {
      const falconMult =
        this.activeAdvPet === 'sky_falcon' ? 1.2 + (this.activePetLevel - 1) * 0.08 : 1.0;
      const steerSpeed = (p.freefall ? 18 : 13) * falconMult;
      const dx = (_fwd.x * -moveY + _right.x * moveX) * steerSpeed;
      const dz = (_fwd.z * -moveY + _right.z * moveX) * steerSpeed;
      p.vx = THREE.MathUtils.damp(p.vx, dx, 5, dt);
      p.vz = THREE.MathUtils.damp(p.vz, dz, 5, dt);
      p.vy = (p.freefall ? -24 : -5.6) * falconMult;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      p.yaw = this.camYaw;

      const groundY = getWalkableSurfaceY(this.mapId, p.x, p.z, p.y, this.colliders, this.ramps, this.isArenaMode());
      if (p.freefall && p.y - groundY < 26) {
        this.deployParachute();
      }
      if (p.y <= groundY) {
        p.y = groundY;
        p.vy = 0;
        p.freefall = false;
        p.parachuting = false;
        p.grounded = true;
        p.rig.setParachuteVisible(false);
        this.phase = 'combat';
        this.showNotice('Landed! Loot weapons and armor', 2.4);
      }
      return;
    }

    if (this.phase === 'buy_phase' || this.phase === 'weapon_pick') return;

    // Grounded movement
    const eq = p.weapons[p.activeSlot];
    const wDef = eq ? WEAPON_MAP[eq.weaponId] : WEAPON_MAP.usp;
    const speedBoost =
      p.abilityActiveTimer > 0 && this.equippedSkills.active === 'speed_surge' ? 1.38 : 1.0;
    const swiftMult = this.equippedSkills.passives.includes('swift_runner') ? 1.14 : 1.0;
    const catPerk = this.loadout.petId === 'cat' && p.stance === 'crouch' ? 1.04 : 1.0;
    const stanceMult = p.knocked ? 0.3 : p.stance === 'prone' ? 0.42 : p.stance === 'crouch' ? 0.68 : 1.0;
    // Sprint lock pushes forward when player isn't actively pulling back
    if (this.sprintLocked && mag < 0.12 && !this.isADS && !p.knocked && p.stance === 'stand') {
      moveY = -1;
    }
    const wantSprint =
      (this.keys.has('ShiftLeft') || this.sprintLocked) &&
      moveY < -0.1 &&
      !this.isADS &&
      !p.knocked &&
      p.stance === 'stand';
    const sprintMult = wantSprint ? 1.24 * swiftMult : 1.0;
    const speed = 7.4 * wDef.moveSpeedMult * speedBoost * catPerk * stanceMult * sprintMult;

    // Tick Gloo Wall Maker auto-generation
    if (p.alive && this.phase === 'combat') {
      this.glooMakerCharge += dt * 2.8;
      if (this.glooMakerCharge >= 100) {
        this.glooMakerCharge -= 100;
        this.glooMakerCharges = Math.min(4, this.glooMakerCharges + 1);
        p.glooWalls = Math.min(12, p.glooWalls + 1);
        this.showNotice('Gloo Wall Maker generated +1 Wall', 1.5);
      }
      // Tick active pet cooldowns (Waggor Bot & Scout Drone)
      if (this.petAbilityMaxCooldown > 0) {
        this.petAbilityCooldown -= dt;
        if (this.petAbilityCooldown <= 0) {
          this.petAbilityCooldown = this.petAbilityMaxCooldown;
          if (this.activeAdvPet === 'waggor_bot' && p.glooWalls < 4) {
            p.glooWalls++;
            this.showNotice('Waggor Bot generated +1 Gloo Wall', 1.8);
          } else if (this.activeAdvPet === 'scout_drone') {
            const rad = 35 + this.activePetLevel * 6;
            for (const a of this.actors) {
              if (a.alive && a.team !== 0 && Math.hypot(a.x - p.x, a.z - p.z) <= rad) {
                a.revealedTimer = Math.max(a.revealedTimer, 4.5);
              }
            }
          }
        }
      }
      // Tick Energy Master EP->HP conversion
      if (this.energyMasterTimer > 0) {
        this.energyMasterTimer = Math.max(0, this.energyMasterTimer - dt);
        if (p.ep > 0 && p.hp < p.maxHp) {
          const conv = Math.min(p.ep, 14 * dt, p.maxHp - p.hp);
          p.ep -= conv;
          p.hp += conv;
        }
      }
      // Tick Camouflage / Scanner / Emote timers
      const wasCamo = this.camouflageTimer > 0;
      if (this.camouflageTimer > 0) this.camouflageTimer = Math.max(0, this.camouflageTimer - dt);
      const isCamo = this.camouflageTimer > 0;
      if (wasCamo !== isCamo) {
        p.rig.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial) {
                m.transparent = isCamo;
                m.opacity = isCamo ? 0.32 : 1;
                m.needsUpdate = true;
              }
            }
          }
        });
      }
      if (this.scannerTimer > 0) this.scannerTimer = Math.max(0, this.scannerTimer - dt);
      if (this.activeMatchEmoteTimer > 0) {
        this.activeMatchEmoteTimer -= dt;
        if (this.activeMatchEmoteTimer <= 0) this.activeMatchEmote = null;
      }
      // Tick Bonfire healing zones
      for (let i = this.bonfireZones.length - 1; i >= 0; i--) {
        const bf = this.bonfireZones[i];
        bf.timer -= dt;
        if (Math.hypot(p.x - bf.x, p.z - bf.z) <= 6.0) {
          p.hp = Math.min(p.maxHp, p.hp + 12 * dt);
          p.ep = Math.min(p.maxEp, p.ep + 10 * dt);
        }
        if (bf.timer <= 0) {
          this.fxGroup.remove(bf.mesh);
          this.bonfireZones.splice(i, 1);
        }
      }
    }

    const targetVX = (_fwd.x * -moveY + _right.x * moveX) * speed;
    const targetVZ = (_fwd.z * -moveY + _right.z * moveX) * speed;
    p.vx = THREE.MathUtils.damp(p.vx, targetVX, 13, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVZ, 13, dt);

    // Character faces camera look direction for responsive over-the-shoulder gunplay
    p.yaw = THREE.MathUtils.damp(p.yaw, this.camYaw, 18, dt);

    this.moveActorWithCollisions(p, dt);

    if (p.grounded && Math.hypot(p.vx, p.vz) > 1.8) {
      gameAudio.playFootstep(sprintMult > 1.1);
    }

    // Firing
    const wantFire = (this.mouseFiring || this.touchFiring) && !p.knocked && !this.glooPreviewActive;
    if (wantFire) {
      this.tryFireActor(p);
    }
  }

  private updateBot(b: Actor, dt: number) {
    if (!b.alive || b.inPlane) return;

    if (b.freefall || b.parachuting) {
      const dx = b.dropTargetX - b.x;
      const dz = b.dropTargetZ - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 1) {
        const sp = b.freefall ? 16 : 11;
        b.x += (dx / d) * sp * dt;
        b.z += (dz / d) * sp * dt;
        b.yaw = Math.atan2(dx, dz);
      }
      b.vy = b.freefall ? -22 : -6.2;
      b.y += b.vy * dt;
      const gy = getWalkableSurfaceY(this.mapId, b.x, b.z, b.y, this.colliders, this.ramps, this.isArenaMode());
      if (b.freefall && b.y - gy < 28) {
        b.freefall = false;
        b.parachuting = true;
        b.rig.setParachuteVisible(true);
      }
      if (b.y <= gy) {
        b.y = gy;
        b.freefall = false;
        b.parachuting = false;
        b.grounded = true;
        b.rig.setParachuteVisible(false);
        // Equip a weapon matched to bot personality when landing
        if (!b.weapons[0] && Math.random() < 0.88) {
          const pool =
            b.personality === 'sniper'
              ? ['awm', 'kar98k', 'sks', 'svd', 'woodpecker']
              : b.personality === 'aggressive'
              ? ['mp40', 'm1887', 'vector', 'm1014', 'ak47']
              : b.personality === 'support'
              ? ['m249', 'm60', 'aug', 'm4a1', 'scar']
              : ['m4a1', 'ak47', 'scar', 'ump', 'mp5', 'g36', 'm1014', 'an94'];
          const w = pool[Math.floor(Math.random() * pool.length)];
          b.weapons[0] = this.makeWeaponState(w, 'common');
          b.activeSlot = 0;
          b.rig.updateWeapon(w);
        }
      }
      return;
    }

    if (this.phase === 'buy_phase' || this.phase === 'weapon_pick' || this.phase === 'round_end') {
      b.vx = 0;
      b.vz = 0;
      return;
    }

    if (b.aiGlooCooldown > 0) b.aiGlooCooldown -= dt;
    if (b.aiGrenadeCooldown > 0) b.aiGrenadeCooldown -= dt;
    b.aiTimer -= dt;

    // 8-Tier progressive AI accuracy curve
    const diffAccMap: Record<BotDifficulty, number> = {
      beginner: 0.16,
      easy: 0.24,
      normal: 0.36,
      hard: 0.5,
      expert: 0.62,
      elite: 0.72,
      master: 0.81,
      grandmaster: 0.89,
    };
    const diffAcc = diffAccMap[this.difficulty] ?? 0.36;
    const isHighTier =
      this.difficulty === 'hard' ||
      this.difficulty === 'expert' ||
      this.difficulty === 'elite' ||
      this.difficulty === 'master' ||
      this.difficulty === 'grandmaster';

    // Heal when hurt & safe
    if (b.hp < 95 && b.medkits > 0 && b.healTimer <= 0 && !b.knocked) {
      b.medkits--;
      b.healTotal = 2.6;
      b.healTimer = 2.6;
      b.healAmount = 100;
    }

    // Revive downed teammate if nearby (support bots prioritize farther out)
    const reviveRange = b.personality === 'support' ? 28 : 16;
    const downedMate = this.actors.find(
      (o) => o.id !== b.id && o.alive && o.knocked && o.team === b.team && Math.hypot(o.x - b.x, o.z - b.z) < reviveRange
    );
    if (downedMate && !b.knocked) {
      const dx = downedMate.x - b.x;
      const dz = downedMate.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.5) {
        downedMate.knocked = false;
        downedMate.hp = 90;
      } else {
        b.vx = (dx / d) * 6.4;
        b.vz = (dz / d) * 6.4;
        b.yaw = Math.atan2(dx, dz);
        this.moveActorWithCollisions(b, dt);
        return;
      }
    }

    // Safe Zone priority
    if (!this.isArenaMode()) {
      const zDist = Math.hypot(b.x - this.zoneX, b.z - this.zoneZ);
      if (zDist > this.zoneRadius * 0.88) {
        const dx = this.zoneX - b.x;
        const dz = this.zoneZ - b.z;
        const len = Math.max(0.1, Math.hypot(dx, dz));
        b.vx = (dx / len) * 6.8;
        b.vz = (dz / len) * 6.8;
        b.yaw = Math.atan2(dx, dz);
        this.moveActorWithCollisions(b, dt);
        return;
      }
    }

    // Find closest visible enemy respecting line of sight
    let nearestEnemy: Actor | null = null;
    let nearestDist = b.personality === 'sniper' ? 98 : this.isArenaMode() ? 78 : 70;
    for (const o of this.actors) {
      if (!o.alive || o.team === b.team || o.inPlane || o.freefall || o.parachuting) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      const detectRange =
        o.isPlayer && o.abilityActiveTimer > 0 && buildCharacterDef(o.charId).abilityId === 'stealth_move'
          ? 24
          : nearestDist;
      if (d < detectRange) {
        if (this.hasLineOfSight(b.x, b.y + 1.4, b.z, o.x, o.y + 1.2, o.z)) {
          nearestDist = d;
          nearestEnemy = o;
        }
      }
    }

    if (nearestEnemy && !b.knocked) {
      const dx = nearestEnemy.x - b.x;
      const dz = nearestEnemy.z - b.z;
      b.yaw = Math.atan2(dx, dz);

      // Deploy defensive Gloo Wall when low HP (tactical/defensive bots faster)
      const glooHpThresh = b.personality === 'defensive' || b.personality === 'tactical' ? 140 : 105;
      if (b.hp < glooHpThresh && b.glooWalls > 0 && b.aiGlooCooldown <= 0 && nearestDist < 34) {
        this.deployGlooWall(b, false);
        b.aiGlooCooldown = isHighTier ? 9 : 14;
      }

      // Personality-driven movement & strafing
      if (b.aiTimer <= 0) {
        b.aiTimer = (isHighTier ? 0.55 : 0.9) + Math.random() * 1.1;
        b.aiStrafeDir = -b.aiStrafeDir;
      }
      const prefMin = b.personality === 'aggressive' ? 6 : b.personality === 'sniper' ? 36 : 12;
      const prefMax = b.personality === 'aggressive' ? 16 : b.personality === 'sniper' ? 64 : 28;
      const fwdPush = nearestDist > prefMax ? 0.72 : nearestDist < prefMin ? -0.58 : 0;
      const strafeScale = b.personality === 'tactical' || isHighTier ? 0.85 : 0.65;
      const nx = dx / Math.max(0.1, nearestDist);
      const nz = dz / Math.max(0.1, nearestDist);
      b.vx = (nx * fwdPush - nz * b.aiStrafeDir * strafeScale) * 5.8;
      b.vz = (nz * fwdPush + nx * b.aiStrafeDir * strafeScale) * 5.8;

      if (b.fireCooldown <= 0 && Math.random() < diffAcc + 0.14) {
        this.tryFireActor(b, nearestEnemy, diffAcc);
      }

      // Throw grenade on hard+ tiers
      if (
        isHighTier &&
        b.grenades > 0 &&
        b.aiGrenadeCooldown <= 0 &&
        nearestDist > 12 &&
        nearestDist < 30
      ) {
        b.grenades--;
        b.aiGrenadeCooldown = this.difficulty === 'grandmaster' ? 11 : 16;
        this.spawnProjectile(b, 'grenade', b.yaw, -0.15);
      }
    } else {
      // Roam / seek nearest weapon loot
      if (b.aiTimer <= 0) {
        b.aiTimer = 2.8 + Math.random() * 2.5;
        let goalLoot: LootItem | null = null;
        if (!b.weapons[0]) {
          let best = 38;
          for (const l of this.loots) {
            if (!l.collected && l.kind.startsWith('weapon:')) {
              const d = Math.hypot(l.x - b.x, l.z - b.z);
              if (d < best) {
                best = d;
                goalLoot = l;
              }
            }
          }
        }
        if (goalLoot) {
          b.aiTargetX = goalLoot.x;
          b.aiTargetZ = goalLoot.z;
        } else {
          const r = this.isArenaMode() ? 22 : this.zoneRadius * 0.65;
          const ang = Math.random() * Math.PI * 2;
          b.aiTargetX = this.zoneX + Math.cos(ang) * Math.random() * r;
          b.aiTargetZ = this.zoneZ + Math.sin(ang) * Math.random() * r;
        }
      }
      const dx = b.aiTargetX - b.x;
      const dz = b.aiTargetZ - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 2) {
        b.vx = (dx / d) * 5.8;
        b.vz = (dz / d) * 5.8;
        b.yaw = Math.atan2(dx, dz);
      } else {
        b.vx = 0;
        b.vz = 0;
      }

      // Bot auto-pickup close loot
      for (const l of this.loots) {
        if (!l.collected && Math.hypot(l.x - b.x, l.z - b.z) < 2.2) {
          this.pickupLoot(b, l);
        }
      }
    }

    this.moveActorWithCollisions(b, dt);
  }

  private updateActorCommon(a: Actor, dt: number) {
    if (a.fireCooldown > 0) a.fireCooldown -= dt;
    if (a.shootKick > 0) a.shootKick = Math.max(0, a.shootKick - dt * 6);
    if (a.revealedTimer > 0) a.revealedTimer -= dt;
    if (a.hitFlashTimer > 0) a.hitFlashTimer -= dt;
    if (a.abilityCooldown > 0) a.abilityCooldown = Math.max(0, a.abilityCooldown - dt);

    if (a.abilityActiveTimer > 0) {
      a.abilityActiveTimer -= dt;
      const def = buildCharacterDef(a.charId);
      if (def.abilityId === 'healing_aura') {
        for (const ally of this.actors) {
          if (ally.alive && ally.team === a.team && Math.hypot(ally.x - a.x, ally.z - a.z) < 9) {
            ally.hp = Math.min(ally.maxHp, ally.hp + 7 * dt);
          }
        }
      }
      if (a.abilityActiveTimer <= 0) {
        a.rig.setShieldActive(false);
      }
    }

    // Reload completion
    if (a.reloadTimer > 0) {
      a.reloadTimer -= dt;
      if (a.reloadTimer <= 0) {
        const eq = a.weapons[a.activeSlot];
        if (eq) {
          const def = WEAPON_MAP[eq.weaponId];
          const needed = this.getEffectiveMagSize(eq) - eq.ammoInMag;
          const taken = Math.min(needed, eq.reserveAmmo);
          eq.ammoInMag += taken;
          eq.reserveAmmo -= taken;
        }
      }
    }

    // Heal completion
    if (a.healTimer > 0) {
      a.healTimer -= dt;
      if (a.healTimer <= 0) {
        a.hp = Math.min(a.maxHp, a.hp + a.healAmount);
      }
    }

    // EP (Energy) slowly converts into HP when hurt
    if (a.alive && !a.knocked && a.ep > 0 && a.hp < a.maxHp) {
      const conv = Math.min(a.ep, 2.5 * dt, a.maxHp - a.hp);
      a.ep = Math.max(0, a.ep - conv);
      a.hp = Math.min(a.maxHp, a.hp + conv);
    }

    // Knockdown bleedout
    if (a.alive && a.knocked) {
      a.bleedoutTimer -= dt;
      if (a.bleedoutTimer <= 0) {
        this.eliminateActor(a, null, 'Bleedout', false);
      }
    }

    // Position & animate 3D rig
    a.rig.group.position.set(a.x, a.y, a.z);
    a.rig.group.rotation.y = a.yaw;
    a.rig.setHighlighted(a.revealedTimer > 0 || a.hitFlashTimer > 0);
    a.rig.animate(dt, this.elapsedTime, {
      speed: Math.hypot(a.vx, a.vz),
      grounded: a.grounded,
      crouch: a.stance === 'crouch',
      prone: a.stance === 'prone',
      ads: a.isPlayer && this.isADS,
      shootKick: a.shootKick,
      reloadFrac: a.reloadTimer > 0 ? 1 - a.reloadTimer / a.reloadTotal : 0,
      freefall: a.freefall,
      parachuting: a.parachuting,
      knocked: a.knocked,
      dead: !a.alive,
      inVehicle: Boolean(a.inVehicleId),
    });
  }

  private moveActorWithCollisions(a: Actor, dt: number) {
    const gravity = this.customPreset?.lowGravity ? 13 : 22;
    a.vy -= gravity * dt;

    let nx = a.x + a.vx * dt;
    let nz = a.z + a.vz * dt;
    const ny = a.y + a.vy * dt;

    // World boundary clamp
    const bound = this.isArenaMode()
      ? this.mode === 'training'
        ? 76
        : this.mode === 'clash_squad' || this.mode === 'cs_ranked'
        ? 45
        : 28
      : 210;
    nx = THREE.MathUtils.clamp(nx, -bound, bound);
    nz = THREE.MathUtils.clamp(nz, -bound, bound);

    const rad = 0.42;
    const allBoxes = this.glooWalls.map((g) => g.collider).concat(this.colliders);
    for (const c of allBoxes) {
      if (a.y + 1.5 <= c.minY || a.y >= c.maxY - 0.55) continue;
      if (nx + rad > c.minX && nx - rad < c.maxX && nz + rad > c.minZ && nz - rad < c.maxZ) {
        const prevXInside = a.x + rad > c.minX && a.x - rad < c.maxX;
        if (prevXInside) nz = a.z;
        else nx = a.x;
      }
    }

    a.x = nx;
    a.z = nz;

    const surfY = getWalkableSurfaceY(this.mapId, a.x, a.z, a.y, this.colliders, this.ramps, this.isArenaMode());
    if (ny <= surfY) {
      a.y = surfY;
      a.vy = 0;
      a.grounded = true;
    } else {
      a.y = ny;
      a.grounded = false;
    }
  }

  private hasLineOfSight(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number): boolean {
    const steps = 6;
    const allBoxes = this.glooWalls.map((g) => g.collider).concat(this.colliders);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const sz = z1 + (z2 - z1) * t;
      for (const c of allBoxes) {
        if (sx >= c.minX && sx <= c.maxX && sz >= c.minZ && sz <= c.maxZ && sy >= c.minY && sy <= c.maxY) {
          return false;
        }
      }
    }
    return true;
  }

  private tryFireActor(actor: Actor, botTarget?: Actor, botAccuracy = 0.5) {
    if (actor.fireCooldown > 0 || actor.reloadTimer > 0) return;
    const eq = actor.weapons[actor.activeSlot];
    if (!eq) return;
    const def = WEAPON_MAP[eq.weaponId];
    if (!def) return;

    if (def.category !== 'melee') {
      const unlimitedAmmo = this.mode === 'custom' && Boolean(this.customRoomConfig?.unlimitedAmmo);
      if (!unlimitedAmmo) {
        if (eq.ammoInMag <= 0) {
          if (actor.isPlayer) this.triggerReload();
          else {
            eq.ammoInMag = def.magSize;
          }
          return;
        }
        eq.ammoInMag--;
      }
    }

    const evoInfo = actor.isPlayer ? this.getActiveEvoInfo(def.id) : null;
    if (actor.isPlayer && def.category !== 'melee') this.shotsFired++;
    actor.fireCooldown = 1 / (def.fireRate * (evoInfo?.rateMult ?? 1.0));
    actor.shootKick = 1.0;
    actor.lastShotTime = eq.silenced ? this.elapsedTime - 1.5 : this.elapsedTime;
    actor.healTimer = 0; // cancel healing on fire

    const distToPlayer = this.playerActor
      ? Math.hypot(actor.x - this.playerActor.x, actor.z - this.playerActor.z)
      : 0;
    const silenceMult = eq.silenced ? 0.42 : 1.0;
    const soundFactor = (actor.isPlayer ? 1 : Math.max(0, 1 - distToPlayer / 95)) * silenceMult;
    gameAudio.playShot(def.category, soundFactor);

    const originX = actor.x;
    const originY = actor.y + (actor.stance === 'prone' ? 0.5 : actor.stance === 'crouch' ? 1.15 : 1.48);
    const originZ = actor.z;

    let baseDir: THREE.Vector3;
    if (actor.isPlayer) {
      // Aim directly through camera center crosshair
      baseDir = _v1.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      this.camPitch = THREE.MathUtils.clamp(this.camPitch - def.recoil * (this.isADS ? 0.45 : 0.72), -0.35, 1.05);
      this.screenShake = Math.min(0.4, this.screenShake + def.recoil * 1.9);
    } else if (botTarget) {
      const tx = botTarget.x;
      const ty = botTarget.y + 1.18;
      const tz = botTarget.z;
      baseDir = _v1.set(tx - originX, ty - originY, tz - originZ).normalize();
    } else {
      baseDir = _v1.set(Math.sin(actor.yaw), 0, Math.cos(actor.yaw));
    }

    const baseSpread = actor.isPlayer
      ? this.isADS
        ? def.adsSpread
        : def.spread
      : (1 - botAccuracy) * 0.14 + def.spread;

    const burstTotal =
      def.burstCount && def.burstCount > 1 && def.category !== 'melee'
        ? Math.min(def.burstCount, eq.ammoInMag + 1)
        : 1;
    if (burstTotal > 1) {
      eq.ammoInMag = Math.max(0, eq.ammoInMag - (burstTotal - 1));
    }

    const pellets = def.pellets;
    for (let b = 0; b < burstTotal; b++) {
      for (let p = 0; p < pellets; p++) {
        const dir = _v2.copy(baseDir);
        const burstSpread = b * 0.008;
        dir.x += (Math.random() - 0.5) * (baseSpread + burstSpread) * 2;
        dir.y += (Math.random() - 0.5) * (baseSpread + burstSpread) * 1.6;
        dir.z += (Math.random() - 0.5) * (baseSpread + burstSpread) * 2;
        dir.normalize();

        this.castBullet(actor, def, eq.rarity, originX, originY, originZ, dir);
      }
    }
  }

  private castBullet(
    shooter: Actor,
    def: (typeof WEAPONS)[number],
    rarity: LootRarity,
    ox: number,
    oy: number,
    oz: number,
    dir: THREE.Vector3
  ) {
    let hitDist = def.range;
    let hitActor: Actor | null = null;
    let hitZone: HitZone = 'chest';
    let hitGloo: GlooWallEntity | null = null;
    let piercedGloo: GlooWallEntity | null = null;
    let hitTarget: TrainingTarget | null = null;

    // Step 1: check building & Gloo Wall collisions along ray
    const stepCheck = (c: ColliderBox): number | null => {
      const tminX = (c.minX - ox) / (dir.x || 1e-6);
      const tmaxX = (c.maxX - ox) / (dir.x || 1e-6);
      const t1x = Math.min(tminX, tmaxX);
      const t2x = Math.max(tminX, tmaxX);
      const tminY = (c.minY - oy) / (dir.y || 1e-6);
      const tmaxY = (c.maxY - oy) / (dir.y || 1e-6);
      const t1y = Math.min(tminY, tmaxY);
      const t2y = Math.max(tminY, tmaxY);
      const tminZ = (c.minZ - oz) / (dir.z || 1e-6);
      const tmaxZ = (c.maxZ - oz) / (dir.z || 1e-6);
      const t1z = Math.min(tminZ, tmaxZ);
      const t2z = Math.max(tminZ, tmaxZ);
      const enter = Math.max(t1x, t1y, t1z);
      const exit = Math.min(t2x, t2y, t2z);
      if (exit >= Math.max(0, enter) && enter < hitDist) {
        return Math.max(0, enter);
      }
      return null;
    };

    for (const c of this.colliders) {
      const t = stepCheck(c);
      if (t !== null && t < hitDist) hitDist = t;
    }

    for (const g of this.glooWalls) {
      const t = stepCheck(g.collider);
      if (t !== null && t < hitDist) {
        if (def.id === 'm82b') {
          // M82B pierces right through Gloo Walls while damaging them
          piercedGloo = g;
        } else {
          hitDist = t;
          hitGloo = g;
        }
      }
    }

    // Step 2: check actors with 5-zone body-part hit detection
    for (const target of this.actors) {
      if (!target.alive || target.id === shooter.id || target.inPlane) continue;
      if (target.team === shooter.team && !def.healsAlly) continue;
      const toX = target.x - ox;
      const toY = target.y + 1.0 - oy;
      const toZ = target.z - oz;
      const proj = toX * dir.x + toY * dir.y + toZ * dir.z;
      if (proj < 0 || proj > hitDist) continue;
      const closestX = ox + dir.x * proj;
      const closestY = oy + dir.y * proj;
      const closestZ = oz + dir.z * proj;
      const latDist = Math.hypot(closestX - target.x, closestZ - target.z);
      const height = target.stance === 'prone' ? 0.8 : target.stance === 'crouch' ? 1.35 : 1.85;
      if (latDist < 0.62 && closestY >= target.y && closestY <= target.y + height) {
        hitDist = proj;
        hitActor = target;
        hitGloo = null;
        const relH = (closestY - target.y) / height;
        if (relH >= 0.78) hitZone = 'head';
        else if (relH >= 0.56) hitZone = latDist > 0.36 ? 'arm' : 'chest';
        else if (relH >= 0.36) hitZone = 'stomach';
        else hitZone = 'leg';
      }
    }

    // Step 3: check training targets
    if (this.mode === 'training') {
      for (const tt of this.trainingTargets) {
        if (tt.respawnTimer > 0) continue;
        const toX = tt.x - ox;
        const toY = tt.y - oy;
        const toZ = tt.z - oz;
        const proj = toX * dir.x + toY * dir.y + toZ * dir.z;
        if (proj < 0 || proj > hitDist) continue;
        const cx = ox + dir.x * proj;
        const cy = oy + dir.y * proj;
        const cz = oz + dir.z * proj;
        if (Math.hypot(cx - tt.x, cy - tt.y, cz - tt.z) < 0.92) {
          hitDist = proj;
          hitTarget = tt;
          hitActor = null;
          hitGloo = null;
          hitZone = cy > tt.y + 0.35 ? 'head' : 'chest';
        }
      }
    }

    const endX = ox + dir.x * hitDist;
    const endY = oy + dir.y * hitDist;
    const endZ = oz + dir.z * hitDist;

    if (def.category !== 'melee') {
      this.spawnTracer(ox, oy, oz, endX, endY, endZ, shooter.isPlayer ? '#fde68a' : '#fca5a5');
    }

    // Apply M82B anti-materiel damage to pierced Gloo Wall
    if (piercedGloo) {
      piercedGloo.hp -= def.damage * RARITY_DAMAGE_MULT[rarity] * 2.4;
      this.spawnImpact(piercedGloo.x, piercedGloo.y + 1.1, piercedGloo.z, '#38bdf8');
      if (piercedGloo.hp <= 0) {
        this.fxGroup.remove(piercedGloo.mesh);
        this.glooWalls = this.glooWalls.filter((gw) => gw.id !== piercedGloo!.id);
      }
    }

    if (def.explosive) {
      // Explosive launchers (M79, RGS50, MGL140) detonate on impact with splash damage
      const distP = this.playerActor ? Math.hypot(endX - this.playerActor.x, endZ - this.playerActor.z) : 0;
      gameAudio.playExplosion(Math.max(0, 1 - distP / 90));
      if (distP < 22) this.screenShake = Math.min(0.6, this.screenShake + 0.35);
      for (let k = 0; k < 8; k++) {
        this.spawnImpact(endX, endY + 0.3, endZ, k % 2 === 0 ? '#f59e0b' : '#ef4444');
      }
      const splashR = 7.2;
      for (const a of this.actors) {
        if (!a.alive) continue;
        const d = Math.hypot(a.x - endX, a.z - endZ);
        if (d < splashR) {
          const dmg = Math.max(12, Math.round((1 - d / splashR) * def.damage * RARITY_DAMAGE_MULT[rarity]));
          this.applyDamage(a, dmg, shooter, def.name, false, a.x, a.y + 1, a.z, 'normal');
        }
      }
      for (const g of this.glooWalls) {
        if (Math.hypot(g.x - endX, g.z - endZ) < splashR) {
          g.hp -= 220;
          if (g.hp <= 0) {
            this.fxGroup.remove(g.mesh);
          }
        }
      }
      this.glooWalls = this.glooWalls.filter((g) => g.hp > 0);
      return;
    }

    if (hitGloo) {
      hitGloo.hp -= def.damage * RARITY_DAMAGE_MULT[rarity];
      this.spawnImpact(endX, endY, endZ, '#38bdf8');
      if (hitGloo.hp <= 0) {
        this.fxGroup.remove(hitGloo.mesh);
        this.glooWalls = this.glooWalls.filter((gw) => gw.id !== hitGloo!.id);
      }
      return;
    }

    if (hitTarget) {
      const zoneMult = hitZone === 'head' ? def.headshotMult : 1.0;
      const dmg = Math.round(def.damage * RARITY_DAMAGE_MULT[rarity] * zoneMult);
      hitTarget.hp -= dmg;
      this.trainingHits++;
      this.trainingScore += dmg;
      this.hitMarkerTimer = 0.16;
      this.hitMarkerHeadshot = hitZone === 'head';
      this.lastHitZone = hitZone;
      this.lastHitArmor = false;
      gameAudio.playHit(hitZone === 'head');
      this.spawnFloatingDamage(
        endX,
        endY + 0.4,
        endZ,
        dmg,
        hitZone === 'head',
        hitZone === 'head' ? 'headshot' : 'normal'
      );
      this.spawnImpact(endX, endY, endZ, hitZone === 'head' ? '#ef4444' : '#f59e0b');
      if (hitTarget.hp <= 0) {
        hitTarget.respawnTimer = 2.0;
        hitTarget.mesh.visible = false;
      }
      return;
    }

    if (hitActor) {
      if (def.healsAlly && hitActor.team === shooter.team) {
        hitActor.hp = Math.min(hitActor.maxHp, hitActor.hp + 28);
        this.spawnImpact(endX, endY, endZ, '#10b981');
        if (shooter.isPlayer) gameAudio.playHeal();
        return;
      }
      const hitHead = hitZone === 'head';
      // 5-zone multiplier
      const zoneMult =
        hitZone === 'head'
          ? def.headshotMult
          : hitZone === 'chest'
          ? 1.0
          : hitZone === 'stomach'
          ? 0.85
          : hitZone === 'arm'
          ? 0.75
          : 0.7;

      // Distance-based damage falloff
      const effRange = def.effectiveRange ?? def.range * 0.4;
      const minFalloff = def.falloffMinMult ?? 0.5;
      let distMult = 1.0;
      if (hitDist > effRange) {
        const t = Math.min(1, (hitDist - effRange) / Math.max(1, def.range - effRange));
        distMult = 1.0 - t * (1.0 - minFalloff);
      }

      // AC80 consecutive-hit damage boost
      let ac80Mult = 1.0;
      if (def.id === 'ac80') {
        const sameTarget = shooter.ac80TargetId === hitActor.id;
        if (sameTarget && shooter.ac80Streak >= 1) {
          ac80Mult = 1.45;
        }
        shooter.ac80TargetId = hitActor.id;
        shooter.ac80Streak = sameTarget ? shooter.ac80Streak + 1 : 1;
      }

      const pierceMult = piercedGloo ? 0.72 : 1.0;
      const evoBonus = shooter.isPlayer ? (this.getActiveEvoInfo(def.id)?.dmgMult ?? 1.0) : 1.0;
      const oneTapBoost =
        this.mode === 'custom' && this.customRoomConfig?.oneTapMode && hitHead ? 6.0 : 1.0;
      const rawDmg =
        def.damage *
        RARITY_DAMAGE_MULT[rarity] *
        zoneMult *
        distMult *
        ac80Mult *
        pierceMult *
        evoBonus *
        oneTapBoost;

      // Lv.1-4 Vest & Helmet mitigation with armor penetration and Armor Breaker passive
      const passivePen =
        shooter.isPlayer && this.equippedSkills.passives.includes('armor_breaker') ? 0.2 : 0;
      const pen = Math.min(0.95, (def.armorPen ?? 0.2) + passivePen);
      let hitArmor = false;
      let armorMit = 0;

      if (hitHead && hitActor.helmetLevel > 0 && hitActor.helmetDurability > 0) {
        const baseRed = ARMOR_REDUCTION[hitActor.helmetLevel] ?? 0;
        armorMit = baseRed * (1 - pen);
        hitArmor = true;
        hitActor.helmetDurability = Math.max(0, hitActor.helmetDurability - Math.round(rawDmg * 0.35));
        if (hitActor.helmetDurability <= 0) {
          hitActor.helmetLevel = 0;
          hitActor.helmetMaxDurability = 0;
          if (hitActor.isPlayer) this.showNotice('Helmet destroyed!', 2.0);
        }
      } else if (
        (hitZone === 'chest' || hitZone === 'stomach' || hitZone === 'arm') &&
        hitActor.vestLevel > 0 &&
        hitActor.vestDurability > 0
      ) {
        const baseRed = ARMOR_REDUCTION[hitActor.vestLevel] ?? 0;
        armorMit = baseRed * (1 - pen);
        hitArmor = true;
        hitActor.vestDurability = Math.max(0, hitActor.vestDurability - Math.round(rawDmg * 0.38));
        if (hitActor.vestDurability <= 0) {
          hitActor.vestLevel = 0;
          hitActor.vestMaxDurability = 0;
          if (hitActor.isPlayer) this.showNotice('Armor vest destroyed!', 2.0);
        }
      }

      const finalDmg = Math.max(4, Math.round(rawDmg * (1 - armorMit)));
      const hitType: 'normal' | 'armor' | 'headshot' = hitHead
        ? 'headshot'
        : hitArmor
        ? 'armor'
        : 'normal';

      if (shooter.isPlayer) {
        this.lastHitZone = hitZone;
        this.lastHitArmor = hitArmor;
      }

      this.applyDamage(hitActor, finalDmg, shooter, def.name, hitHead, endX, endY, endZ, hitType);
    } else if (hitDist < def.range) {
      this.spawnImpact(endX, endY, endZ, '#cbd5e1');
    }
  }

  private applyDamage(
    victim: Actor,
    amount: number,
    attacker: Actor | null,
    weaponName: string,
    headshot: boolean,
    hx: number,
    hy: number,
    hz: number,
    hitType: 'normal' | 'armor' | 'headshot' = headshot ? 'headshot' : 'normal'
  ) {
    if (!victim.alive) return;
    victim.hitFlashTimer = 0.08;
    let rem = amount;
    if (victim.shield > 0) {
      const absorbed = Math.min(victim.shield, rem);
      victim.shield -= absorbed;
      rem -= absorbed;
    }
    victim.hp -= rem;

    if (attacker) {
      attacker.damageDealt += amount;
      if (attacker.isPlayer) {
        this.shotsHit++;
        this.hitMarkerTimer = 0.2;
        this.hitMarkerHeadshot = headshot;
        if (headshot) this.headshots++;
        // Enemy Tracker passive reveals hit enemies on minimap
        if (this.equippedSkills.passives.includes('enemy_tracker') && victim.team !== 0) {
          victim.revealedTimer = Math.max(victim.revealedTimer, 6.0);
        }
        gameAudio.playHit(headshot);
        this.spawnFloatingDamage(hx, hy + 0.35, hz, amount, headshot, hitType);
      }
    }
    if (victim.isPlayer) {
      this.damageFlashTimer = 0.25;
      this.screenShake = Math.min(0.45, this.screenShake + 0.18);
    }
    this.spawnImpact(hx, hy, hz, headshot ? '#ef4444' : hitType === 'armor' ? '#facc15' : '#f8fafc');

    if (victim.hp <= 0) {
      const hasLiveMate =
        (this.mode === 'br_duo' ||
          this.mode === 'br_squad' ||
          this.mode === 'br_ranked_duo' ||
          this.mode === 'br_ranked_squad' ||
          this.mode === 'clash_squad' ||
          this.mode === 'cs_ranked' ||
          this.mode === 'lone_wolf_2v2') &&
        this.actors.some((a) => a.id !== victim.id && a.alive && !a.knocked && a.team === victim.team);

      if (hasLiveMate && !victim.knocked) {
        victim.knocked = true;
        victim.hp = 60;
        victim.bleedoutTimer = 28;
        if (victim.isPlayer) this.showNotice('Knocked down! Wait for teammate revive', 3.5);
        return;
      }
      this.eliminateActor(victim, attacker, weaponName, headshot);
    }
  }

  private eliminateActor(
    victim: Actor,
    killer: Actor | null,
    weaponName: string,
    headshot: boolean
  ) {
    if (!victim.alive) return;
    victim.alive = false;
    victim.hp = 0;
    victim.knocked = false;

    if (killer && killer.id !== victim.id) {
      killer.kills++;
      if (killer.isPlayer) {
        this.playerMatchCoins += 150;
        if (this.mode === 'clash_squad' || this.mode === 'cs_ranked') {
          this.csCurrency += 400;
        }
      }
    }

    this.killFeed.unshift({
      id: this.killFeedSeq++,
      killer: killer ? killer.name : 'Zone',
      victim: victim.name,
      weapon: weaponName,
      headshot,
      isPlayerInvolved: Boolean(victim.isPlayer || killer?.isPlayer),
      time: this.elapsedTime,
    });
    if (this.killFeed.length > 5) this.killFeed.pop();

    // Bounty Token bonus on first kill
    if (killer?.isPlayer && this.bountyPending) {
      this.bountyPending = false;
      this.playerMatchCoins += 250;
      this.spawnRandomLoot(victim.x + 0.6, victim.y + 0.1, victim.z, true);
      this.showNotice('Bounty Token Claimed · +250 FF Coins & High-Tier Loot!', 2.6);
    }

    // Endless Combat Zone respawn in Training Ground
    if (this.mode === 'training' && victim.isBot && this.trainingZone === 'combat_zone') {
      window.setTimeout(() => {
        if (this.disposed || this.mode !== 'training') return;
        victim.alive = true;
        victim.hp = victim.maxHp;
        victim.x = 34 + (Math.random() - 0.5) * 18;
        victim.z = -18 + (Math.random() - 0.5) * 12;
        victim.y = getGroundHeight(this.mapId, victim.x, victim.z, true);
        victim.rig.group.visible = true;
        victim.rig.group.position.set(victim.x, victim.y, victim.z);
      }, 2500);
    }

    // Drop loot crate when eliminated in BR
    if (!this.isArenaMode()) {
      this.spawnRandomLoot(victim.x, victim.y + 0.06, victim.z, true);
    }
  }

  private spawnFloatingDamage(
    x: number,
    y: number,
    z: number,
    value: number,
    headshot: boolean,
    hitType: 'normal' | 'armor' | 'headshot' = headshot ? 'headshot' : 'normal'
  ) {
    _v3.set(x, y, z).project(this.camera);
    if (_v3.z > 1) return;
    this.floatingDamages.push({
      id: this.dmgSeq++,
      value,
      headshot,
      hitType,
      x: (_v3.x * 0.5 + 0.5) * 100,
      y: (-_v3.y * 0.5 + 0.5) * 100,
      life: headshot ? 0.92 : 0.72,
    });
    if (this.floatingDamages.length > 12) this.floatingDamages.shift();
  }

  private spawnTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: string) {
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x1, y1, z1),
      new THREE.Vector3(x2, y2, z2),
    ]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.78 });
    const line = new THREE.Line(geom, mat);
    this.fxGroup.add(line);
    this.tracers.push({ line, life: 0.08 });
  }

  private spawnImpact(x: number, y: number, z: number, color: string) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.16),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 5,
      vy: 1.5 + Math.random() * 4,
      vz: (Math.random() - 0.5) * 5,
      life: 0.25,
    });
  }

  private updateFX(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.fxGroup.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 4));
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Grenades & smoke
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.fuse -= dt;
      pr.vy -= 20 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      const gy = getGroundHeight(this.mapId, pr.x, pr.z, this.isArenaMode());
      if (pr.y < gy + 0.18) {
        pr.y = gy + 0.18;
        pr.vy = Math.abs(pr.vy) * 0.35;
        pr.vx *= 0.65;
        pr.vz *= 0.65;
      }
      pr.mesh.position.set(pr.x, pr.y, pr.z);

      if (pr.fuse <= 0) {
        this.fxGroup.remove(pr.mesh);
        if (pr.kind === 'grenade') {
          this.detonateGrenade(pr);
        } else {
          const cloud = new THREE.Mesh(
            new THREE.SphereGeometry(5.2, 14, 12),
            new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.78, roughness: 1 })
          );
          cloud.position.set(pr.x, pr.y + 1.8, pr.z);
          this.fxGroup.add(cloud);
          this.smokeClouds.push({ mesh: cloud, life: 9, maxLife: 9 });
        }
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const sc = this.smokeClouds[i];
      sc.life -= dt;
      const mat = sc.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.min(0.78, (sc.life / sc.maxLife) * 1.1);
      if (sc.life <= 0) {
        this.fxGroup.remove(sc.mesh);
        this.smokeClouds.splice(i, 1);
      }
    }
  }

  private detonateGrenade(pr: ProjectileEntity) {
    const owner = this.actors.find((a) => a.id === pr.ownerId) ?? null;
    const distP = this.playerActor
      ? Math.hypot(pr.x - this.playerActor.x, pr.z - this.playerActor.z)
      : 0;
    gameAudio.playExplosion(Math.max(0, 1 - distP / 80));
    if (distP < 20) this.screenShake = Math.min(0.6, this.screenShake + 0.42);
    for (let k = 0; k < 10; k++) {
      this.spawnImpact(pr.x, pr.y + 0.5, pr.z, k % 2 === 0 ? '#f59e0b' : '#ef4444');
    }
    for (const a of this.actors) {
      if (!a.alive) continue;
      const d = Math.hypot(a.x - pr.x, a.z - pr.z);
      if (d < 8.5) {
        const dmg = Math.round((1 - d / 8.5) * 135);
        this.applyDamage(a, dmg, owner, 'Frag Grenade', false, a.x, a.y + 1, a.z);
      }
    }
    for (const g of this.glooWalls) {
      if (Math.hypot(g.x - pr.x, g.z - pr.z) < 6) {
        g.hp -= 240;
      }
    }
  }

  private updateVehicles(dt: number) {
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      if (!v.driverId) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 2.5, dt);
      }
      if (Math.abs(v.speed) > 0.05) {
        const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
        const bound = this.isArenaMode() ? 72 : 204;
        v.x = THREE.MathUtils.clamp(nx, -bound, bound);
        v.z = THREE.MathUtils.clamp(nz, -bound, bound);
        v.y = getGroundHeight(this.mapId, v.x, v.z, this.isArenaMode());
        v.wheels.forEach((w) => {
          w.rotation.x += v.speed * dt * 1.4;
        });

        // Knockback enemy actors hit by moving vehicle
        if (Math.abs(v.speed) > 6) {
          const driver = this.actors.find((a) => a.id === v.driverId) ?? null;
          for (const a of this.actors) {
            if (!a.alive || a.inVehicleId || a.id === v.driverId) continue;
            if (Math.hypot(a.x - v.x, a.z - v.z) < 2.6) {
              this.applyDamage(a, Math.round(Math.abs(v.speed) * 4), driver, VEHICLE_SPECS[v.type].name, false, a.x, a.y + 1, a.z);
            }
          }
        }
      } else {
        v.y = getGroundHeight(this.mapId, v.x, v.z, this.isArenaMode());
      }
      v.mesh.position.set(v.x, v.y, v.z);
      v.mesh.rotation.y = v.yaw;
    }
  }

  private updateLoots(dt: number) {
    this.nearbyPrompt = null;
    const p = this.playerActor;
    if (p && p.alive && !p.inPlane && !p.freefall && !p.parachuting && !p.inVehicleId) {
      for (const l of this.loots) {
        if (l.collected) continue;
        const d = Math.hypot(l.x - p.x, l.z - p.z);
        const autoRadius = this.settings.autoPickupSpeed === 'fast' ? 2.9 : 2.3;
        const allowAuto =
          this.settings.autoPickup &&
          (l.kind.startsWith('weapon:')
            ? this.settings.autoPickupWeapons
            : l.kind === 'ammo'
            ? this.settings.autoPickupAmmo
            : l.kind === 'vest' || l.kind === 'helmet'
            ? this.settings.autoPickupArmor
            : l.kind === 'medkit' || l.kind === 'firstaid'
            ? this.settings.autoPickupMedkits
            : l.kind === 'grenade' || l.kind === 'smoke'
            ? this.settings.autoPickupGrenades
            : l.kind === 'gloo'
            ? this.settings.autoPickupGloo
            : true);
        if (d < autoRadius && allowAuto) {
          this.pickupLoot(p, l);
        } else if (d < 3.4 && !this.nearbyPrompt) {
          this.nearbyPrompt = { kind: 'loot', label: l.label, rarity: l.rarity };
        }
      }
    } else {
      for (const l of this.loots) {
        if (!l.collected) l.mesh.children[1]?.rotateY(dt * 1.2);
      }
    }

    if (p && p.alive && !this.nearbyPrompt && !p.inVehicleId) {
      // Check revive
      const mate = this.actors.find(
        (a) => a.id !== p.id && a.alive && a.knocked && a.team === p.team && Math.hypot(a.x - p.x, a.z - p.z) < 3.6
      );
      if (mate) {
        this.nearbyPrompt = { kind: 'revive', label: `Revive ${mate.name}` };
        return;
      }
      // Check vending machine
      for (const vm of this.vendingMachines) {
        if (Math.hypot(vm.x - p.x, vm.z - p.z) < 3.8) {
          this.nearbyPrompt = { kind: 'vending', label: 'Vending Machine (Match Coins)' };
          return;
        }
      }
      // Check revival point
      for (const rp of this.revivalPoints) {
        if (Math.hypot(rp.x - p.x, rp.z - p.z) < 4.4) {
          this.nearbyPrompt = { kind: 'revival', label: 'Revival Point' };
          return;
        }
      }
      // Check airdrop
      for (const ad of this.airdrops) {
        if (ad.landed && !ad.opened && Math.hypot(ad.x - p.x, ad.z - p.z) < 4.2) {
          this.nearbyPrompt = { kind: 'airdrop', label: 'Open Airdrop Crate', rarity: 'legendary' };
          return;
        }
      }
      // Check arsenal
      for (const ar of this.arsenals) {
        if (!ar.opened && Math.hypot(ar.x - p.x, ar.z - p.z) < 4.2) {
          this.nearbyPrompt = { kind: 'arsenal', label: 'Unlock Arsenal Vault', rarity: 'epic' };
          return;
        }
      }
      // Check zipline
      for (const zl of this.ziplines) {
        if (Math.hypot(zl.ax - p.x, zl.az - p.z) < 3.6 || Math.hypot(zl.bx - p.x, zl.bz - p.z) < 3.6) {
          this.nearbyPrompt = { kind: 'zipline', label: 'Ride Zipline' };
          return;
        }
      }
      // Check launch pad
      for (const lp of this.launchPads) {
        if (Math.hypot(lp.x - p.x, lp.z - p.z) < 3.4) {
          this.nearbyPrompt = { kind: 'launchpad', label: 'Use Launch Pad' };
          return;
        }
      }
      // Check supply station
      if (this.mode === 'training') {
        for (const s of this.supplyStations) {
          if (Math.hypot(s.x - p.x, s.z - p.z) < 3.8) {
            this.nearbyPrompt = { kind: 'supply', label: 'Armory Supply Station' };
            return;
          }
        }
      }
      // Check vehicle
      for (const v of this.vehicles) {
        if (!v.destroyed && !v.driverId && Math.hypot(v.x - p.x, v.z - p.z) < 4.2) {
          this.nearbyPrompt = { kind: 'vehicle', label: `Drive ${VEHICLE_SPECS[v.type].name}` };
          return;
        }
      }
    }
  }

  private updateAirdropsAndRedZone(dt: number) {
    // Periodic Airdrop crates
    this.airdropSpawnTimer -= dt;
    if (this.airdropSpawnTimer <= 0 && this.airdrops.length < 4) {
      this.airdropSpawnTimer = 42;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * Math.max(18, this.zoneRadius * 0.65);
      const ax = this.zoneX + Math.cos(a) * r;
      const az = this.zoneZ + Math.sin(a) * r;
      const targetY = Math.max(MAP_DICT[this.mapId].waterLevel + 0.5, getGroundHeight(this.mapId, ax, az, false));
      const group = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.8, 2.1),
        new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.4 })
      );
      box.position.y = 0.9;
      box.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.35, 2.18),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3 })
      );
      stripe.position.y = 0.95;
      const chute = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: '#fef08a', side: THREE.DoubleSide })
      );
      chute.position.y = 4.6;
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.38, 42, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
      );
      beacon.position.y = 21;
      group.add(box, stripe, chute, beacon);
      group.position.set(ax, targetY + 46, az);
      this.entityGroup.add(group);
      this.airdrops.push({ id: `ad_${this.idSeq++}`, x: ax, y: targetY + 46, targetY, z: az, landed: false, opened: false, mesh: group });
      this.showNotice('Airdrop crate incoming!', 2.6);
    }

    for (const ad of this.airdrops) {
      if (!ad.landed) {
        ad.y -= 6.5 * dt;
        if (ad.y <= ad.targetY) {
          ad.y = ad.targetY;
          ad.landed = true;
          if (ad.mesh.children[2]) ad.mesh.children[2].visible = false;
        }
        ad.mesh.position.y = ad.y;
      }
      if (ad.opened && ad.mesh.children[3]) ad.mesh.children[3].visible = false;
    }

    // Periodic Red Zone bombardment
    this.redZone.timer -= dt;
    if (!this.redZone.active && this.redZone.timer <= 0) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * Math.max(20, this.zoneRadius * 0.55);
      this.redZone.x = this.zoneX + Math.cos(a) * r;
      this.redZone.z = this.zoneZ + Math.sin(a) * r;
      this.redZone.radius = 34;
      this.redZone.active = true;
      this.redZone.timer = 22;
      this.redZone.bombTimer = 1.6;
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(this.redZone.radius, this.redZone.radius, 38, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
      );
      cyl.position.set(this.redZone.x, 18, this.redZone.z);
      this.redZone.mesh = cyl;
      this.scene.add(cyl);
      this.showNotice('Red Zone bombardment active! Seek cover!', 3.0);
    } else if (this.redZone.active) {
      this.redZone.bombTimer -= dt;
      if (this.redZone.bombTimer <= 0) {
        this.redZone.bombTimer = 2.1;
        const ba = Math.random() * Math.PI * 2;
        const br = Math.random() * this.redZone.radius * 0.9;
        const bx = this.redZone.x + Math.cos(ba) * br;
        const bz = this.redZone.z + Math.sin(ba) * br;
        const by = getGroundHeight(this.mapId, bx, bz, false);
        for (let k = 0; k < 6; k++) {
          this.spawnImpact(bx + (Math.random() - 0.5) * 2.5, by + 0.8, bz + (Math.random() - 0.5) * 2.5, k % 2 === 0 ? '#f59e0b' : '#ef4444');
        }
        gameAudio.playExplosion();
        for (const actor of this.actors) {
          if (!actor.alive || actor.inPlane || actor.freefall) continue;
          if (Math.hypot(actor.x - bx, actor.z - bz) < 9.5) {
            this.applyDamage(actor, 48, null, 'Red Zone', false, actor.x, actor.y + 1, actor.z);
          }
        }
      }
      if (this.redZone.timer <= 0) {
        this.redZone.active = false;
        this.redZone.timer = 38;
        if (this.redZone.mesh) {
          this.scene.remove(this.redZone.mesh);
          this.redZone.mesh = null;
        }
      }
    }
  }

  private pickupLoot(actor: Actor, loot: LootItem) {
    if (loot.kind.startsWith('weapon:')) {
      const wid = loot.kind.split(':')[1];
      const def = WEAPON_MAP[wid];
      if (!def) return;
      const slot = def.category === 'pistol' ? 2 : !actor.weapons[0] ? 0 : !actor.weapons[1] ? 1 : actor.activeSlot === 2 || actor.activeSlot === 3 ? 0 : actor.activeSlot;
      actor.weapons[slot] = this.makeWeaponState(wid, loot.rarity);
      if (actor.activeSlot === slot || actor.activeSlot === 2) {
        actor.activeSlot = slot;
        actor.rig.updateWeapon(wid, actor.isPlayer ? this.loadout.weaponSkinId : 'w_standard');
      }
    } else if (loot.kind === 'ammo') {
      actor.weapons.forEach((w) => {
        if (w) {
          const wd = WEAPON_MAP[w.weaponId];
          w.reserveAmmo += wd.magSize * 2;
        }
      });
    } else if (loot.kind === 'medkit') {
      actor.medkits++;
    } else if (loot.kind === 'firstaid') {
      actor.firstAids++;
    } else if (loot.kind === 'gloo') {
      actor.glooWalls += 2;
    } else if (loot.kind === 'grenade') {
      actor.grenades++;
    } else if (loot.kind === 'smoke') {
      actor.smokes++;
    } else if (loot.kind === 'vest') {
      const lv = Math.min(4, Math.max(1, loot.level ?? 2));
      const maxDur = ARMOR_MAX_DURABILITY[lv] ?? 180;
      if (lv > actor.vestLevel || (lv === actor.vestLevel && actor.vestDurability < maxDur * 0.7)) {
        actor.vestLevel = lv;
        actor.vestMaxDurability = maxDur;
        actor.vestDurability = maxDur;
        actor.shield = Math.min(actor.maxShield, actor.shield + 30);
      }
    } else if (loot.kind === 'helmet') {
      const lv = Math.min(4, Math.max(1, loot.level ?? 2));
      const maxDur = ARMOR_MAX_DURABILITY[lv] ?? 180;
      if (lv > actor.helmetLevel || (lv === actor.helmetLevel && actor.helmetDurability < maxDur * 0.7)) {
        actor.helmetLevel = lv;
        actor.helmetMaxDurability = maxDur;
        actor.helmetDurability = maxDur;
      }
    } else if (loot.kind.startsWith('scope:') && actor.isPlayer) {
      const sc = loot.kind.split(':')[1] as RemovableScopeType;
      if (sc in this.scopeInventory) {
        this.scopeInventory[sc] += 1;
      }
    }

    loot.collected = true;
    this.entityGroup.remove(loot.mesh);
    if (actor.isPlayer) {
      this.playerLootCollected++;
      this.playerMatchCoins += 40;
      gameAudio.playPickup();
      this.showNotice(`Picked up ${loot.label}`, 1.4);
    }
  }

  private updateGlooPreview() {
    if (!this.glooPreviewMesh || !this.playerActor) return;
    if (!this.glooPreviewActive || !this.playerActor.alive) {
      this.glooPreviewMesh.visible = false;
      return;
    }
    const p = this.playerActor;
    const gx = p.x + Math.sin(this.camYaw) * 3.6;
    const gz = p.z + Math.cos(this.camYaw) * 3.6;
    const gy = getGroundHeight(this.mapId, gx, gz, this.isArenaMode());
    let blocked = false;
    for (const c of this.colliders) {
      if (gx > c.minX + 0.2 && gx < c.maxX - 0.2 && gz > c.minZ + 0.2 && gz < c.maxZ - 0.2 && gy < c.maxY) {
        blocked = true;
        break;
      }
    }
    this.glooPreviewValid = !blocked;
    this.glooPreviewPos.set(gx, gy, gz);
    this.glooPreviewMesh.position.set(gx, gy, gz);
    this.glooPreviewMesh.rotation.y = this.camYaw;
    this.glooPreviewMesh.visible = true;
  }

  private updateCamera(dt: number) {
    const p = this.playerActor;
    if (!p) return;

    if (this.phase === 'airplane' && this.planeMesh) {
      const targetPos = _v1.set(
        this.planeMesh.position.x - Math.sin(this.planeMesh.rotation.y) * 28,
        this.planeMesh.position.y + 12,
        this.planeMesh.position.z - Math.cos(this.planeMesh.rotation.y) * 28
      );
      this.camera.position.lerp(targetPos, 0.14);
      this.camera.lookAt(this.planeMesh.position.x, this.planeMesh.position.y - 4, this.planeMesh.position.z);
      return;
    }

    const activeEq = p.weapons[p.activeSlot];
    const scopeInfo = this.getActiveScopeInfo(activeEq);
    const useFirstPersonAim =
      this.isADS && !p.inVehicleId && !p.freefall && !p.parachuting && scopeInfo.scope !== 'none';
    const targetFov = this.isADS
      ? SCOPE_ZOOM_FOV[scopeInfo.scope] ?? 48
      : p.inVehicleId
      ? 68
      : 60;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, useFirstPersonAim ? 16 : 11, dt);
    this.camera.updateProjectionMatrix();

    // Hide player body when zoomed in through a scoped first-person optic so it never clips the lens
    p.rig.group.visible =
      p.alive &&
      !p.inPlane &&
      !(useFirstPersonAim && (scopeInfo.scope === '2x' || scopeInfo.scope === '4x' || scopeInfo.scope === '8x' || scopeInfo.scope === 'thermal'));

    const sx = Math.sin(this.camYaw);
    const cz = Math.cos(this.camYaw);
    const cp = Math.cos(this.camPitch);
    const sp = Math.sin(this.camPitch);
    const pivotH = p.inVehicleId ? 2.1 : p.stance === 'prone' ? 0.75 : p.stance === 'crouch' ? 1.2 : 1.56;

    if (useFirstPersonAim) {
      // TRUE FIRST-PERSON AIMING VIEW (while main gameplay stays third-person)
      const eyeX = p.x + sx * 0.35;
      const eyeY = p.y + pivotH + 0.04;
      const eyeZ = p.z + cz * 0.35;
      const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 0.4 : 0;
      const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 0.4 : 0;
      this.camera.position.set(eyeX + shakeX, eyeY + shakeY, eyeZ);
      this.camera.lookAt(eyeX + sx * 40 * cp, eyeY - 40 * sp, eyeZ + cz * 40 * cp);
      this.sunLight.position.set(p.x + 75, p.y + 115, p.z + 65);
      this.sunLight.target.position.set(p.x, p.y, p.z);
      return;
    }

    // Smooth close third-person camera with wall/ceiling collision prevention
    const maxDist = p.inVehicleId ? 8.8 : p.parachuting ? 7.8 : p.freefall ? 6.5 : this.isADS ? 2.1 : 4.05;
    const shoulderOffset = p.inVehicleId || p.freefall || p.parachuting ? 0 : this.isADS ? 0.56 : 0.72;

    const lookX = p.x - cz * shoulderOffset;
    const lookY = p.y + pivotH;
    const lookZ = p.z + sx * shoulderOffset;

    let rawDesiredX = lookX - sx * maxDist * cp;
    let rawDesiredY = lookY + maxDist * sp + 0.35;
    let rawDesiredZ = lookZ - cz * maxDist * cp;

    // Step along segment from shoulder pivot to camera to prevent clipping inside walls/buildings
    if (!p.freefall && !p.parachuting) {
      const steps = 10;
      const dx = rawDesiredX - lookX;
      const dy = rawDesiredY - lookY;
      const dz = rawDesiredZ - lookZ;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const cx = lookX + dx * t;
        const cy = lookY + dy * t;
        const czp = lookZ + dz * t;
        let hitWall = false;
        for (const c of this.colliders) {
          if (
            cx >= c.minX - 0.3 &&
            cx <= c.maxX + 0.3 &&
            czp >= c.minZ - 0.3 &&
            czp <= c.maxZ + 0.3 &&
            cy >= c.minY - 0.25 &&
            cy <= c.maxY + 0.25
          ) {
            hitWall = true;
            break;
          }
        }
        if (hitWall) {
          const safeT = Math.max(0.18, (i - 1) / steps);
          rawDesiredX = lookX + dx * safeT;
          rawDesiredY = lookY + dy * safeT;
          rawDesiredZ = lookZ + dz * safeT;
          break;
        }
      }
    }

    const desiredX = rawDesiredX;
    const desiredY = Math.max(
      getGroundHeight(this.mapId, rawDesiredX, rawDesiredZ, this.isArenaMode()) + 0.55,
      rawDesiredY
    );
    const desiredZ = rawDesiredZ;

    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX + shakeX, 18, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY + shakeY, 18, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 18, dt);

    const targetX = lookX + sx * 14 * cp;
    const targetY = lookY - 14 * sp;
    const targetZ = lookZ + cz * 14 * cp;
    this.camera.lookAt(targetX, targetY, targetZ);

    // Keep shadow frustum centered near player
    this.sunLight.position.set(p.x + 75, p.y + 115, p.z + 65);
    this.sunLight.target.position.set(p.x, p.y, p.z);
  }

  private checkMatchState() {
    const p = this.playerActor;
    if (!p) return;

    if (
      this.mode === 'clash_squad' ||
      this.mode === 'cs_ranked' ||
      this.mode === 'lone_wolf_1v1' ||
      this.mode === 'lone_wolf_2v2'
    ) {
      if (this.phase !== 'combat') return;
      const alliesAlive = this.actors.some((a) => a.team === 0 && a.alive);
      const enemiesAlive = this.actors.some((a) => a.team === 1 && a.alive);
      if (!enemiesAlive) {
        this.teamScore++;
        this.roundWinner = 'team';
        this.roundMessage = 'ROUND VICTORY';
        this.phase = 'round_end';
        this.roundTimer = 3.2;
        if (this.mode === 'clash_squad' || this.mode === 'cs_ranked') this.csCurrency += 1500;
        gameAudio.playVictory();
      } else if (!alliesAlive) {
        this.enemyScore++;
        this.roundWinner = 'enemy';
        this.roundMessage = 'ROUND DEFEAT';
        this.phase = 'round_end';
        this.roundTimer = 3.2;
        if (this.mode === 'clash_squad' || this.mode === 'cs_ranked') this.csCurrency += 1100;
        gameAudio.playDefeat();
      }
      return;
    }

    // Battle Royale / Custom
    const aliveTeams = new Set<number>();
    let aliveCount = 0;
    for (const a of this.actors) {
      if (a.alive) {
        aliveCount++;
        aliveTeams.add(a.team);
      }
    }
    if (!p.alive) {
      this.finishMatch('defeat', aliveCount + 1);
    } else if (aliveTeams.size === 1 && aliveTeams.has(0)) {
      this.finishMatch('victory', 1);
    }
  }

  private finishMatch(result: 'victory' | 'defeat', placement = 1) {
    if (this.matchEnded) return;
    this.matchEnded = true;
    this.phase = result;
    const p = this.playerActor;
    const kills = p?.kills ?? 0;
    const damage = p?.damageDealt ?? 0;
    const isRanked =
      this.mode === 'br_ranked_solo' ||
      this.mode === 'br_ranked_duo' ||
      this.mode === 'br_ranked_squad' ||
      this.mode === 'cs_ranked';
    const xpEarned =
      (result === 'victory' ? 210 : 75) + kills * 38 + Math.round(this.survivalSec * 0.7) + (isRanked ? 45 : 0);
    const coinsEarned =
      (result === 'victory' ? 240 : 80) + kills * 30 + Math.round(damage * 0.08);
    const gemsEarned = result === 'victory' ? (isRanked ? 12 : 6) : isRanked ? 3 : 0;
    const rankDelta = isRanked
      ? result === 'victory'
        ? 68 + kills * 7
        : Math.max(-34, Math.round(28 - placement * 1.25 + kills * 7))
      : result === 'victory'
      ? 24 + kills * 3
      : Math.max(-10, Math.round(10 - placement * 0.4 + kills * 3));

    this.lastResult = {
      mode: this.mode,
      mapId: this.mapId,
      result,
      placement: result === 'victory' ? 1 : placement,
      totalParticipants: this.totalParticipants,
      kills,
      damage,
      headshots: this.headshots,
      glooPlaced: this.playerGlooPlaced,
      survivalSec: Math.round(this.survivalSec),
      lootCollected: this.playerLootCollected,
      xpEarned,
      coinsEarned,
      gemsEarned,
      rankDelta,
      isRanked,
    };

    if (result === 'victory') gameAudio.playVictory();
    else gameAudio.playDefeat();

    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitHud();
    this.callbacks.onMatchEnd(this.lastResult);
  }

  private emitHud() {
    const p = this.playerActor;
    const stage = ZONE_STAGES[Math.min(this.zoneStage, ZONE_STAGES.length - 1)];
    const aliveCount = this.actors.filter((a) => a.alive).length;
    const charDef = buildCharacterDef(p?.charId ?? this.loadout.characterId);
    const distZone = p ? Math.hypot(p.x - this.zoneX, p.z - this.zoneZ) : 0;
    const outsideZone = !this.isArenaMode() && Boolean(p && !p.inPlane && !p.freefall && distZone > this.zoneRadius);
    const veh = p?.inVehicleId ? this.vehicles.find((v) => v.id === p.inVehicleId) : null;
    const groundY = p ? getGroundHeight(this.mapId, p.x, p.z, this.isArenaMode()) : 0;

    const squad = this.actors
      .filter((a) => a.team === 0 && !a.isPlayer)
      .map((a) => ({
        id: a.id,
        name: a.name,
        hp: Math.max(0, Math.round(a.hp)),
        maxHp: a.maxHp,
        alive: a.alive,
        knocked: a.knocked,
      }));

    this.callbacks.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      mapId: this.mapId,
      hp: Math.max(0, Math.round(p?.hp ?? 200)),
      maxHp: p?.maxHp ?? 200,
      ep: Math.max(0, Math.round(p?.ep ?? 0)),
      maxEp: p?.maxEp ?? 200,
      shield: Math.round(p?.shield ?? 0),
      maxShield: p?.maxShield ?? 100,
      vestLevel: p?.vestLevel ?? 0,
      vestDurability: Math.round(p?.vestDurability ?? 0),
      vestMaxDurability: p?.vestMaxDurability ?? 0,
      helmetLevel: p?.helmetLevel ?? 0,
      helmetDurability: Math.round(p?.helmetDurability ?? 0),
      helmetMaxDurability: p?.helmetMaxDurability ?? 0,
      backpackLevel: p?.backpackLevel ?? 1,
      stance: p?.stance ?? 'stand',
      isADS: this.isADS,
      isSprinting: Boolean((this.keys.has('ShiftLeft') || this.sprintLocked) && p && Math.hypot(p.vx, p.vz) > 6.5),
      sprintLocked: this.sprintLocked,
      lastHitZone: this.lastHitZone,
      lastHitArmor: this.lastHitArmor,
      isReloading: Boolean(p && p.reloadTimer > 0),
      reloadProgress: p && p.reloadTimer > 0 ? 1 - p.reloadTimer / p.reloadTotal : 0,
      isHealing: Boolean(p && p.healTimer > 0),
      healProgress: p && p.healTimer > 0 ? 1 - p.healTimer / p.healTotal : 0,
      isKnocked: Boolean(p?.knocked),
      bleedoutTimer: Math.max(0, Math.round(p?.bleedoutTimer ?? 0)),
      reviveProgress: p?.reviveProgress ?? 0,
      glooPreviewActive: this.glooPreviewActive,
      spreadPx: this.isADS ? 7 : Math.round(14 + Math.hypot(p?.vx ?? 0, p?.vz ?? 0) * 1.4),
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerHeadshot: this.hitMarkerHeadshot,
      damageFlashTimer: this.damageFlashTimer,
      aliveCount,
      totalCount: this.totalParticipants,
      kills: p?.kills ?? 0,
      damageDealt: p?.damageDealt ?? 0,
      headshots: this.headshots,
      glooPlaced: this.playerGlooPlaced,
      survivalSec: Math.round(this.survivalSec),
      placement: this.lastResult?.placement ?? aliveCount,
      altitude: Math.max(0, Math.round((p?.y ?? 0) - groundY)),
      canJumpFromPlane: this.phase === 'airplane',
      canDeployParachute: this.phase === 'freefall',
      planeProgress: this.planeProgress,
      zoneStage: this.zoneStage + 1,
      zoneTimer: Math.max(0, Math.ceil(this.zoneTimer)),
      zoneShrinking: this.zoneShrinking,
      outsideZone,
      zoneDamagePerSec: stage.dps,
      distanceToSafe: Math.max(0, Math.round(distZone - this.zoneRadius)),
      weapons: p ? p.weapons.map((w) => (w ? { ...w } : null)) : [null, null, null, null],
      activeSlot: p?.activeSlot ?? 0,
      glooWalls: p?.glooWalls ?? 0,
      medkits: p?.medkits ?? 0,
      firstAids: p?.firstAids ?? 0,
      grenades: p?.grenades ?? 0,
      smokes: p?.smokes ?? 0,
      abilityName: charDef.abilityName,
      abilityActive: Boolean(p && p.abilityActiveTimer > 0),
      abilityCooldown: Math.ceil(p?.abilityCooldown ?? 0),
      abilityMaxCooldown: p?.abilityMaxCooldown ?? charDef.abilityCooldown,
      nearbyPrompt: this.nearbyPrompt,
      vehicle: veh
        ? {
            type: veh.type,
            name: VEHICLE_SPECS[veh.type].name,
            speedKmh: Math.abs(Math.round(veh.speed * 3.6)),
            hp: Math.max(0, Math.round(veh.hp)),
            maxHp: veh.maxHp,
            fuel: Math.round(veh.fuel),
          }
        : null,
      killFeed: [...this.killFeed],
      floatingDamages: this.floatingDamages.map((f) => ({ ...f })),
      squad,
      roundNumber: this.roundNumber,
      maxRounds: this.maxRounds,
      roundTimer: Math.max(0, Math.ceil(this.roundTimer)),
      teamScore: this.teamScore,
      enemyScore: this.enemyScore,
      csCurrency: this.csCurrency,
      roundMessage: this.roundMessage,
      roundWinner: this.roundWinner,
      loneWolfPickWeapon: this.loneWolfPickWeapon,
      trainingHits: this.trainingHits,
      trainingScore: this.trainingScore,
      xpEarned: this.lastResult?.xpEarned ?? 0,
      coinsEarned: this.lastResult?.coinsEarned ?? 0,
      gemsEarned: this.lastResult?.gemsEarned ?? 0,
      rankDelta: this.lastResult?.rankDelta ?? 0,
      playerX: p?.x ?? 0,
      playerZ: p?.z ?? 0,
      playerYaw: this.camYaw,
      noticeText: this.noticeText,
      activeBotDiff: this.difficulty,
      matchCoins: this.playerMatchCoins,
      reviveCards: this.playerReviveCards,
      redZoneActive: this.redZone.active,
      insideRedZone:
        this.redZone.active &&
        Boolean(p && Math.hypot(p.x - this.redZone.x, p.z - this.redZone.z) <= this.redZone.radius),
      lootCollected: this.playerLootCollected,
      airdropCount: this.airdrops.filter((a) => !a.opened).length,
      activeScope: this.getActiveScopeInfo(p?.weapons[p.activeSlot]).scope,
      activeScopeBuiltin: this.getActiveScopeInfo(p?.weapons[p.activeSlot]).builtin,
      activeWeaponSupportsScope: this.getActiveScopeInfo(p?.weapons[p.activeSlot]).supportsRemovable,
      scopeInventory: { ...this.scopeInventory },
      silencers: this.silencers,
      extendedMags: this.extendedMags,
      superMedkits: this.superMedkits,
      inhalers: this.inhalers,
      repairKits: this.repairKits,
      glooChips: this.glooChips,
      portalCharges: this.portalCharges,
      uavTimer: Math.ceil(this.uavTimer),
      droneTimer: Math.ceil(this.droneTimer),
      thermalTargets: (() => {
        const list: ThermalTarget[] = [];
        if (!p || !this.isADS || this.getActiveScopeInfo(p.weapons[p.activeSlot]).scope !== 'thermal') {
          return list;
        }
        const camPos = this.camera.position;
        for (const e of this.actors) {
          if (!e.alive || e.team === 0) continue;
          const dist = Math.hypot(e.x - p.x, e.z - p.z);
          if (dist > 140) continue;
          // STRICT LINE-OF-SIGHT CHECK: Never reveal enemies behind solid walls/buildings
          if (!this.hasLineOfSight(camPos.x, camPos.y, camPos.z, e.x, e.y + 1.15, e.z)) continue;
          _v3.set(e.x, e.y + 1.05, e.z).project(this.camera);
          if (_v3.z < -1 || _v3.z > 1) continue;
          const sxPct = (_v3.x * 0.5 + 0.5) * 100;
          const syPct = (-_v3.y * 0.5 + 0.5) * 100;
          if (sxPct < 6 || sxPct > 94 || syPct < 6 || syPct > 94) continue;
          list.push({ id: e.id, x: sxPct, y: syPct, dist: Math.round(dist) });
        }
        return list;
      })(),
      canReviveInMode: this.canReviveInCurrentMode(),
      hasEliminatedTeammate: this.actors.some((a) => a.team === 0 && !a.isPlayer && !a.alive),
      activeSkillId: this.equippedSkills.active,
      activeSkillName: ACTIVE_SKILL_MAP[this.equippedSkills.active]?.name ?? 'Skill',
      camouflageActive: this.camouflageTimer > 0,
      passiveSkills: [...this.equippedSkills.passives],
      activePetId: this.activeAdvPet,
      activePetName: ADVANCED_PET_MAP[this.activeAdvPet]?.name ?? 'Pet',
      petAbilityCooldown: Math.max(0, Math.ceil(this.petAbilityCooldown)),
      petAbilityMaxCooldown: this.petAbilityMaxCooldown,
      glooMakerCharge: Math.round(this.glooMakerCharge),
      glooMakerCharges: this.glooMakerCharges,
      bonfireCharges: this.bonfireCharges,
      launchPadCharges: this.launchPadCharges,
      miniLaunchPadCharges: this.miniLaunchPadCharges,
      bountyPending: this.bountyPending,
      scannerTimer: Math.ceil(this.scannerTimer),
      activeEmote: this.activeMatchEmote,
      trainingZone: this.trainingZone,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      customRoomActive: this.mode === 'custom',
      oneTapActive: Boolean(this.mode === 'custom' && this.customRoomConfig?.oneTapMode),
      unlimitedGlooActive: Boolean(this.mode === 'custom' && this.customRoomConfig?.unlimitedGloo),
      unlimitedAmmoActive: Boolean(this.mode === 'custom' && this.customRoomConfig?.unlimitedAmmo),
      evoWeaponLevel: this.getActiveEvoInfo(p?.weapons[p.activeSlot]?.weaponId)?.level ?? 0,
      evoWeaponName: this.getActiveEvoInfo(p?.weapons[p.activeSlot]?.weaponId)?.name ?? null,
    });
  }

  private emitMinimap() {
    const md = MAP_DICT[this.mapId] ?? MAP_DICT.solara;
    const p = this.playerActor;
    const enemies = this.actors
      .filter((a) => a.alive && a.team !== 0)
      .filter((a) => {
        if (a.revealedTimer > 0 || this.elapsedTime - a.lastShotTime < 2.2) return true;
        if (!p) return false;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (this.uavTimer > 0 && d <= 130) return true;
        if (this.droneTimer > 0 && d <= 55) return true;
        if (this.scannerTimer > 0 && d <= 90) return true;
        return false;
      })
      .map((a) => {
        const d = p ? Math.hypot(a.x - p.x, a.z - p.z) : 999;
        const scanned =
          (this.uavTimer > 0 && d <= 130) ||
          (this.droneTimer > 0 && d <= 55) ||
          (this.scannerTimer > 0 && d <= 90);
        return { x: a.x, z: a.z, revealed: a.revealedTimer > 0 || scanned };
      });
    const allies = this.actors
      .filter((a) => a.alive && a.team === 0 && !a.isPlayer)
      .map((a) => ({ x: a.x, z: a.z }));
    const vehicles = this.vehicles
      .filter((v) => !v.destroyed && !v.driverId)
      .map((v) => ({ x: v.x, z: v.z }));
    const lootHigh = this.loots
      .filter((l) => !l.collected && (l.rarity === 'legendary' || l.rarity === 'epic'))
      .slice(0, 12)
      .map((l) => ({ x: l.x, z: l.z }));
    const vendingMachines = this.vendingMachines.map((v) => ({ x: v.x, z: v.z }));

    this.callbacks.onMinimapUpdate({
      mapId: this.mapId,
      mapSize: this.isArenaMode() ? 120 : md.size,
      playerX: p?.x ?? 0,
      playerZ: p?.z ?? 0,
      playerYaw: this.camYaw,
      zoneX: this.zoneX,
      zoneZ: this.zoneZ,
      zoneRadius: this.zoneRadius,
      nextZoneX: this.nextZoneX,
      nextZoneZ: this.nextZoneZ,
      nextZoneRadius: this.nextZoneRadius,
      planeActive: Boolean(this.planeMesh),
      planeStartX: this.planeStart.x,
      planeStartZ: this.planeStart.y,
      planeEndX: this.planeEnd.x,
      planeEndZ: this.planeEnd.y,
      planeX: this.planeMesh?.position.x ?? 0,
      planeZ: this.planeMesh?.position.z ?? 0,
      enemies,
      allies,
      vehicles,
      lootHigh,
      vendingMachines,
      pois: this.isArenaMode() ? [] : md.pois,
      mode: this.mode,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.boundContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { RARITY_COLORS };
