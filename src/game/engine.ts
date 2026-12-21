import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENA_PLAYABLE_RADIUS, ArenaInstance, buildEncantadiaArena, groundHeightAt } from './arena';
import { RiftAudioEngine } from './audio';
import { buildFighterRig, FighterRig } from './fighters';
import { createMaterialLibrary } from './materials';
import { CombatEffectsPool } from './particles';
import { ElementalShaderController } from './elementalShaderVfx';
import { UniqueSkillVfxController } from './uniqueSkillVfx';
import { voiceManager } from './voices';
import type { NetworkMatchSnapshot } from '../multiplayer/client';
import {
  AbilitySpec,
  ARENA_LIST,
  ArenaChoice,
  ArenaId,
  ComboFlashState,
  Difficulty,
  ELEMENT_OF_FIGHTER,
  FIGHTER_POWER_COLORS,
  FIGHTER_ROSTER,
  FighterActionState,
  FighterId,
  FloatingCallout,
  GamePhase,
  HudSnapshot,
  MatchMode,
  VirtualInputState,
  hasSanggreMagicCircle,
} from './types';

interface FighterActor {
  isPlayer: boolean;
  id: FighterId;
  rig: FighterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  airY: number;
  airVelY: number;
  yaw: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  revenge: number;
  guardMeter: number;
  state: FighterActionState;
  stateTimer: number;
  stateDuration: number;
  hitConfirmed: boolean;
  vfxFired: boolean;
  pendingAbility: AbilitySpec | null;
  pendingSuper: boolean;
  abilityCooldowns: [number, number, number, number, number];
  hitFlash: number;
  comboCount: number;
  comboTimer: number;
  queuedLight: boolean;
  isTransformed: boolean;
  transformCooldown: number;
  transformSwapped: boolean;
  transformAuraTick: number;
  guardStartAt: number;
  guardWardTick: number;
  warriorMoteTick: number;
  stats: {
    maxCombo: number;
    parries: number;
    abilitiesUsed: number;
  };
  dashDir: THREE.Vector3;
  beamHitCount: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
  aiDesiredAction: 'approach' | 'strafe' | 'guard' | 'retreat';
}

interface ActiveProjectile {
  ownerIsPlayer: boolean;
  pos: THREE.Vector3;
  dirX: number;
  speed: number;
  velY: number;
  velZ: number;
  gravity: number;
  groundHug: boolean;
  trackTarget: boolean;
  crackTimer: number;
  damage: number;
  isSuper: boolean;
  life: number;
  hit: boolean;
  casterId?: FighterId;
  groupShare?: { hit: boolean };
}

interface ActiveFollowEffect {
  fighterId: FighterId;
  target: FighterActor | null;
  pos: THREE.Vector3;
  dirX: number;
  remaining: number;
  tickTimer: number;
}

interface InternalCallout {
  id: number;
  text: string;
  worldPos: THREE.Vector3;
  velY: number;
  age: number;
  life: number;
  color: string;
  scale: number;
}

export type CombatCommand =
  | 'light'
  | 'heavy'
  | 'special'
  | 'dash'
  | 'finisher'
  | 'ability1'
  | 'ability2'
  | 'ability3'
  | 'ability4'
  | 'ability5'
  | 'transform'
  | 'beamTap';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _handWorldPos = new THREE.Vector3();

function detectSoftwareContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createResilientRenderer(): THREE.WebGLRenderer {
  const attempts: THREE.WebGLRendererParameters[] = [
    { antialias: true, powerPreference: 'high-performance' },
    { antialias: true, powerPreference: 'default' },
    { antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
    { antialias: false, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: false },
  ];
  let lastError: unknown = null;
  for (const params of attempts) {
    try {
      return new THREE.WebGLRenderer(params);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('WebGL could not be initialized on this device.');
}

export class RiftArenaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio = new RiftAudioEngine();
  private materials: ReturnType<typeof createMaterialLibrary>;
  private arena: ArenaInstance;
  private vfx: CombatEffectsPool;
  private elementalVfx!: ElementalShaderController;
  private uniqueSkills!: UniqueSkillVfxController;
  private hemiLight!: THREE.HemisphereLight;
  private rimLightCool!: THREE.DirectionalLight;
  private rimLightWarm!: THREE.DirectionalLight;
  private combatLight!: THREE.PointLight;
  private showcaseLight!: THREE.PointLight;
  private showcaseRimLight!: THREE.PointLight;
  private combatLightTimer = 0;
  private combatLightDuration = 0.35;
  private combatLightMaxIntensity = 0;
  private fovPunch = 0;
  private arenaChoice: ArenaChoice = 'lireo';
  private activeArenaId: ArenaId = 'lireo';

  private playerRig!: FighterRig;
  private enemyRig!: FighterRig;
  private playerAllyRig?: FighterRig;
  private enemyAllyRig?: FighterRig;
  private player!: FighterActor;
  private enemy!: FighterActor;
  private playerAlly?: FighterActor | null;
  private enemyAlly?: FighterActor | null;
  private matchMode: MatchMode = '1v1';

  private playerChoice: FighterId = 'amihan';
  private playerAllyChoice: FighterId = 'danaya';
  private enemyChoice: FighterId = 'pirena';
  private enemyAllyChoice: FighterId = 'alena';
  private difficulty: Difficulty = 'warlord';

  private phase: GamePhase = 'title';
  private phaseBeforePause: GamePhase = 'fighting';
  private pickerShowcase = false;
  private showcaseYaw = 0;
  private showcaseTargetYaw = 0;
  private round = 1;
  private roundTimer = 60;
  private playerRounds = 0;
  private enemyRounds = 0;
  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerTimer = 0;
  private matchWinner: 'player' | 'enemy' | null = null;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private arenaIntensityBoost = 0;
  private comboFlash: ComboFlashState | null = null;
  private comboFlashTimer = 0;
  private comboFlashKey = 0;
  private finisherTimer = 0;
  private finishHimTimer = 0;
  private finishHimWinner: 'player' | 'enemy' | null = null;
  private finishHimElapsed = 0;
  private matchOverElapsed = 0;
  private headGrabbed = false;
  private finisherWindupFired = false;
  private beamClashTriggered = false;
  private beamClashActive = false;
  private beamClashBalance = 0.5; // 0..1 (1 = player winning, 0 = enemy winning)
  private beamClashTimer = 0;
  private readonly beamClashMaxDuration = 4.2;
  private beamClashPlayerTaps = 0;
  private beamClashEnemyTaps = 0;
  private beamClashAiTapTimer = 0;
  private beamClashSparkTimer = 0;
  private introTransformPeakFired = false;
  private introAuraTick = 0;

  private heldKeys = new Set<string>();
  private virtualInput: VirtualInputState = { moveX: 0, moveY: 0, guardHeld: false };
  private bufferedCmd: { cmd: CombatCommand; expiresAt: number } | null = null;

  private callouts: InternalCallout[] = [];
  private projectiles: ActiveProjectile[] = [];
  private followEffects: ActiveFollowEffect[] = [];
  private nextCalloutId = 1;

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private lastHudPush = 0;
  private emaFrameDt = 0.016;
  private adaptiveQualityTier: 0 | 1 | 2 = 0;
  private qualityCooldown = 1.5;
  private frameId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private disposed = false;

  private networkRole: 'offline' | 'p1' | 'p2' = 'offline';
  private remoteInput: VirtualInputState = { moveX: 0, moveY: 0, guardHeld: false };
  private remoteBufferedCmd: { cmd: CombatCommand; expiresAt: number } | null = null;
  private lastSentInput = { moveX: 0, moveY: 0, guardHeld: false, at: 0 };
  private lastSyncBroadcast = 0;
  private networkCallbacks: {
    onLocalInput?: (moveX: number, moveY: number, guardHeld: boolean) => void;
    onLocalCommand?: (cmd: CombatCommand) => void;
    onSyncSnapshot?: (snap: NetworkMatchSnapshot) => void;
  } = {};

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.renderer = createResilientRenderer();
    this.isSoftwareGl = detectSoftwareContext(this.renderer.getContext());

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const initW = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    const initH = Math.max(1, container.clientHeight || window.innerHeight || 720);
    this.renderer.setSize(initW, initH);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07060d);
    this.scene.fog = new THREE.FogExp2(0x0a0812, 0.0135);

    const aspect = initW / initH;
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 100);
    this.camera.position.set(0, 6.2, 10.6);
    this.camera.lookAt(0, 1.2, 0);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Skip PMREM environment map on constrained mobile/WebGL contexts
    }

    this.hemiLight = new THREE.HemisphereLight(0x99f6e4, 0x164e3f, 1.18);
    this.scene.add(this.hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2e0, 2.55);
    keyLight.position.set(3.5, 9.5, 6.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    const d = 6.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 3.2;
    this.scene.add(keyLight);

    this.rimLightCool = new THREE.DirectionalLight(0x34d399, 2.1);
    this.rimLightCool.position.set(-5.0, 5.5, -7.2);
    this.scene.add(this.rimLightCool);

    this.rimLightWarm = new THREE.DirectionalLight(0xfde68a, 1.55);
    this.rimLightWarm.position.set(5.2, 4.2, -6.5);
    this.scene.add(this.rimLightWarm);

    this.combatLight = new THREE.PointLight(0xffffff, 0, 10.5, 1.8);
    this.combatLight.position.set(0, 1.8, 0.5);
    this.scene.add(this.combatLight);

    this.showcaseLight = new THREE.PointLight(0xfff4e4, 0, 8.2, 1.35);
    this.showcaseLight.position.set(0.7, 2.15, 2.85);
    this.scene.add(this.showcaseLight);

    this.showcaseRimLight = new THREE.PointLight(0x38bdf8, 0, 7.5, 1.5);
    this.showcaseRimLight.position.set(-1.35, 2.05, -0.95);
    this.scene.add(this.showcaseRimLight);

    this.materials = createMaterialLibrary(this.renderer);
    this.arena = buildEncantadiaArena(this.materials, this.activeArenaId);
    this.applyArenaLighting(this.arena);
    this.scene.add(this.arena.group);

    this.vfx = new CombatEffectsPool();
    this.scene.add(this.vfx.group);

    this.elementalVfx = new ElementalShaderController(this.scene);
    this.uniqueSkills = new UniqueSkillVfxController(this.scene);

    this.spawnFighters(this.playerChoice, this.enemyChoice);

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Fallback to lazy per-frame shader compilation if eager pre-compile fails
      }
    }

    this.bindEvents();
    this.pushHud(true);
    this.tick();
  }

  private spawnFighters(
    playerId: FighterId,
    enemyId: FighterId,
    mode: MatchMode = '1v1',
    playerAllyId?: FighterId,
    enemyAllyId?: FighterId,
  ) {
    this.matchMode = mode;
    this.playerChoice = playerId;
    this.enemyChoice = enemyId;
    if (playerAllyId) this.playerAllyChoice = playerAllyId;
    if (enemyAllyId) this.enemyAllyChoice = enemyAllyId;

    if (this.playerRig) {
      this.playerRig.resetBrutality();
      this.scene.remove(this.playerRig.group);
      this.playerRig.dispose();
    }
    if (this.enemyRig) {
      this.enemyRig.resetBrutality();
      this.scene.remove(this.enemyRig.group);
      this.enemyRig.dispose();
    }
    if (this.playerAllyRig) {
      this.playerAllyRig.resetBrutality();
      this.scene.remove(this.playerAllyRig.group);
      this.playerAllyRig.dispose();
      this.playerAllyRig = undefined as any;
    }
    if (this.enemyAllyRig) {
      this.enemyAllyRig.resetBrutality();
      this.scene.remove(this.enemyAllyRig.group);
      this.enemyAllyRig.dispose();
      this.enemyAllyRig = undefined as any;
    }

    this.playerRig = buildFighterRig(playerId, this.materials);
    this.enemyRig = buildFighterRig(enemyId, this.materials);

    if (mode === '2v2') {
      const pAlly = this.playerAllyChoice;
      const eAlly = this.enemyAllyChoice;
      this.playerAllyRig = buildFighterRig(pAlly, this.materials);
      this.enemyAllyRig = buildFighterRig(eAlly, this.materials);
      this.scene.add(this.playerRig.group, this.playerAllyRig.group, this.enemyRig.group, this.enemyAllyRig.group);
      this.player = this.createActor(true, playerId, this.playerRig, -2.1, -0.3, Math.PI / 2);
      this.playerAlly = this.createActor(true, pAlly, this.playerAllyRig, -1.35, -0.95, Math.PI / 2);
      this.enemy = this.createActor(false, enemyId, this.enemyRig, 2.1, 0.3, -Math.PI / 2);
      this.enemyAlly = this.createActor(false, eAlly, this.enemyAllyRig, 1.35, 0.95, -Math.PI / 2);
    } else {
      this.playerAlly = null;
      this.enemyAlly = null;
      this.scene.add(this.playerRig.group, this.enemyRig.group);
      if (this.phase === 'title' && this.pickerShowcase) {
        const showcaseX = this.getShowcaseX();
        this.player = this.createActor(true, playerId, this.playerRig, showcaseX, 0.25, this.showcaseYaw);
        this.enemy = this.createActor(false, enemyId, this.enemyRig, 1.75, 0, -Math.PI / 2);
        this.enemy.rig.group.visible = false;
      } else {
        this.player = this.createActor(true, playerId, this.playerRig, -1.75, 0, Math.PI / 2);
        this.enemy = this.createActor(false, enemyId, this.enemyRig, 1.75, 0, -Math.PI / 2);
      }
    }
    this.syncActorTransforms();
  }

  private createActor(
    isPlayer: boolean,
    id: FighterId,
    rig: FighterRig,
    x: number,
    z: number,
    yaw: number,
  ): FighterActor {
    const profile = FIGHTER_ROSTER[id];
    const hpMult =
      !isPlayer && this.networkRole === 'offline'
        ? this.difficulty === 'acolyte'
          ? 0.85
          : this.difficulty === 'abyssal'
            ? 1.2
            : 1.0
        : 1.0;
    const maxHp = Math.round(profile.maxHp * hpMult);
    return {
      isPlayer,
      id,
      rig,
      pos: new THREE.Vector3(x, groundHeightAt(x, z), z),
      vel: new THREE.Vector3(),
      airY: 0,
      airVelY: 0,
      yaw,
      hp: maxHp,
      maxHp,
      energy: 50,
      maxEnergy: 100,
      revenge: 0,
      guardMeter: 100,
      state: 'idle',
      stateTimer: 0,
      stateDuration: 1,
      hitConfirmed: false,
      vfxFired: false,
      pendingAbility: null,
      pendingSuper: false,
      abilityCooldowns: [0, 0, 0, 0, 0],
      hitFlash: 0,
      comboCount: 0,
      comboTimer: 0,
      queuedLight: false,
      isTransformed: false,
      transformCooldown: 0,
      transformSwapped: false,
      transformAuraTick: 0,
      guardStartAt: -10,
      guardWardTick: 0,
      warriorMoteTick: 0,
      stats: {
        maxCombo: 0,
        parries: 0,
        abilitiesUsed: 0,
      },
      dashDir: new THREE.Vector3(1, 0, 0),
      beamHitCount: 0,
      aiThinkTimer: 0.25,
      aiStrafeDir: 1,
      aiDesiredAction: 'approach',
    };
  }

  private syncActorTransforms() {
    const actors = [this.player, this.enemy];
    if (this.playerAlly) actors.push(this.playerAlly);
    if (this.enemyAlly) actors.push(this.enemyAlly);
    for (const actor of actors) {
      actor.pos.y = groundHeightAt(actor.pos.x, actor.pos.z) + actor.airY;
      actor.rig.group.position.copy(actor.pos);
      actor.rig.group.rotation.y = actor.yaw;
    }
  }

  private applyArenaLighting(arena: ArenaInstance) {
    const l = arena.lighting;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(l.bgHex);
    } else {
      this.scene.background = new THREE.Color(l.bgHex);
    }
    this.scene.fog = new THREE.FogExp2(l.fogHex, l.fogDensity);
    this.hemiLight.color.setHex(l.hemiSky);
    this.hemiLight.groundColor.setHex(l.hemiGround);
    this.hemiLight.intensity = l.hemiIntensity + 0.14;
    this.rimLightCool.color.setHex(l.rimCool);
    this.rimLightWarm.color.setHex(l.rimWarm);
  }

  private resolveArenaId(choice: ArenaChoice): ArenaId {
    if (choice !== 'random') return choice;
    const pool = ARENA_LIST.filter((a) => a.id !== this.activeArenaId);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? ARENA_LIST[0];
    return pick.id;
  }

  public setArena(choice: ArenaChoice) {
    this.arenaChoice = choice;
    const nextId = this.resolveArenaId(choice);
    if (nextId === this.activeArenaId) {
      this.pushHud(true);
      return;
    }
    this.activeArenaId = nextId;
    this.scene.remove(this.arena.group);
    this.arena.dispose();
    this.arena = buildEncantadiaArena(this.materials, nextId);
    this.applyArenaLighting(this.arena);
    this.scene.add(this.arena.group);
    this.pushHud(true);
  }

  public setMatchup(
    playerId: FighterId,
    enemyId: FighterId,
    difficulty: Difficulty,
    playerAllyId: FighterId = 'amihan',
    enemyAllyId: FighterId = 'danaya',
    mode: MatchMode = '1v1',
  ) {
    const changed =
      playerId !== this.playerChoice ||
      enemyId !== this.enemyChoice ||
      playerAllyId !== this.playerAllyChoice ||
      enemyAllyId !== this.enemyAllyChoice ||
      mode !== this.matchMode;
    this.playerChoice = playerId;
    this.enemyChoice = enemyId;
    this.playerAllyChoice = playerAllyId;
    this.enemyAllyChoice = enemyAllyId;
    this.difficulty = difficulty;
    this.matchMode = mode;
    if (changed && this.phase === 'title') {
      this.spawnFighters(playerId, enemyId, mode, playerAllyId, enemyAllyId);
    }
    this.pushHud(true);
  }

  private getShowcaseX(): number {
    return 0;
  }

  public setPickerShowcase(active: boolean) {
    if (this.pickerShowcase === active) return;
    this.pickerShowcase = active;
    if (!active) {
      this.showcaseYaw = 0;
      this.showcaseTargetYaw = 0;
    }
    if (this.phase === 'title') {
      if (this.enemy?.rig?.group) {
        this.enemy.rig.group.visible = !active;
      }
      if (active) {
        const showcaseX = this.getShowcaseX();
        this.player.pos.set(showcaseX, groundHeightAt(showcaseX, 0.25), 0.25);
        this.player.yaw = this.showcaseYaw;
      } else {
        this.player.pos.set(-1.35, groundHeightAt(-1.35, 0), 0);
        this.enemy.pos.set(1.35, groundHeightAt(1.35, 0), 0);
        this.faceTarget(this.player, this.enemy);
        this.faceTarget(this.enemy, this.player);
      }
      this.syncActorTransforms();
    }
  }

  public rotateShowcase(deltaYaw: number) {
    if (!this.pickerShowcase) return;
    this.showcaseTargetYaw += deltaYaw;
  }

  public setNetworkCallbacks(cbs: {
    onLocalInput?: (moveX: number, moveY: number, guardHeld: boolean) => void;
    onLocalCommand?: (cmd: CombatCommand) => void;
    onSyncSnapshot?: (snap: NetworkMatchSnapshot) => void;
  }) {
    this.networkCallbacks = cbs;
  }

  public startMatch(
    playerId?: FighterId,
    enemyId?: FighterId,
    difficulty?: Difficulty,
    arenaChoice?: ArenaChoice,
    matchMode: MatchMode = '1v1',
    playerAllyId?: FighterId,
    enemyAllyId?: FighterId,
  ) {
    this.audio.unlock();
    this.networkRole = 'offline';
    this.pickerShowcase = false;
    this.showcaseYaw = 0;
    this.showcaseTargetYaw = 0;
    this.showcaseLight.intensity = 0;
    this.showcaseRimLight.intensity = 0;
    if (playerId) this.playerChoice = playerId;
    if (enemyId) this.enemyChoice = enemyId;
    if (playerAllyId) this.playerAllyChoice = playerAllyId;
    if (enemyAllyId) this.enemyAllyChoice = enemyAllyId;
    if (difficulty) this.difficulty = difficulty;
    this.matchMode = matchMode;
    if (arenaChoice) {
      this.setArena(arenaChoice);
    } else if (this.arenaChoice === 'random') {
      this.setArena('random');
    }

    this.round = 1;
    this.playerRounds = 0;
    this.enemyRounds = 0;
    this.matchWinner = null;
    this.spawnFighters(this.playerChoice, this.enemyChoice, matchMode, this.playerAllyChoice, this.enemyAllyChoice);
    this.beginRound();
  }

  public startOnlineMatch(role: 'p1' | 'p2', p1Fighter: FighterId, p2Fighter: FighterId, arenaId?: ArenaId) {
    this.audio.unlock();
    this.networkRole = role;
    this.pickerShowcase = false;
    this.showcaseYaw = 0;
    this.playerChoice = p1Fighter;
    this.enemyChoice = p2Fighter;
    this.difficulty = 'warlord';
    if (arenaId) {
      this.setArena(arenaId);
    }
    this.remoteInput = { moveX: 0, moveY: 0, guardHeld: false };
    this.remoteBufferedCmd = null;
    this.bufferedCmd = null;

    this.round = 1;
    this.playerRounds = 0;
    this.enemyRounds = 0;
    this.matchWinner = null;
    this.spawnFighters(this.playerChoice, this.enemyChoice);
    this.beginRound();
  }

  public setRemoteInput(moveX: number, moveY: number, guardHeld: boolean) {
    this.remoteInput.moveX = moveX;
    this.remoteInput.moveY = moveY;
    this.remoteInput.guardHeld = guardHeld;
  }

  public issueRemoteCommand(cmd: CombatCommand) {
    if (this.phase !== 'fighting') return;
    if (cmd === 'beamTap') {
      if (this.beamClashActive && this.networkRole === 'p1') {
        this.handleBeamTap(this.enemy);
      }
      return;
    }
    this.remoteBufferedCmd = { cmd, expiresAt: this.elapsed + 0.25 };
  }

  public applySyncSnapshot(snap: NetworkMatchSnapshot) {
    if (this.networkRole !== 'p2') return;

    this.roundTimer = snap.roundTimer;

    if (snap.phase === 'roundIntro' && snap.round !== this.round) {
      this.round = snap.round;
      this.beginRound();
      return;
    }

    if (snap.phase === 'fighting' && this.phase === 'roundIntro') {
      this.phase = 'fighting';
      this.bannerText = null;
      this.bannerSubtext = null;
    }

    if (snap.phase === 'roundOver' && this.phase !== 'roundOver') {
      this.endRound(snap.p1.hp >= snap.p2.hp ? 'player' : 'enemy', snap.bannerText || 'K.O.');
    } else if (snap.phase === 'matchOver' && this.phase !== 'matchOver' && snap.matchWinner) {
      this.endRound(snap.matchWinner, snap.bannerText || 'VICTORY');
    }

    this.playerRounds = snap.playerRounds;
    this.enemyRounds = snap.enemyRounds;

    const reconcileActor = (actor: FighterActor, src: NetworkMatchSnapshot['p1']) => {
      if (Math.abs(actor.pos.x - src.x) > 0.85) {
        actor.pos.x = src.x;
      } else {
        actor.pos.x = THREE.MathUtils.lerp(actor.pos.x, src.x, 0.35);
      }
      actor.pos.z = THREE.MathUtils.lerp(actor.pos.z, src.z, 0.35);
      actor.airY = THREE.MathUtils.lerp(actor.airY, src.airY, 0.4);
      actor.yaw = src.yaw;
      actor.hp = src.hp;
      actor.energy = src.energy;
      actor.revenge = src.revenge;
      actor.guardMeter = src.guardMeter;
      if (typeof src.isTransformed === 'boolean' && actor.isTransformed !== src.isTransformed) {
        actor.isTransformed = src.isTransformed;
        actor.rig.setWarriorMode(src.isTransformed);
      }
    };

    reconcileActor(this.player, snap.p1);
    reconcileActor(this.enemy, snap.p2);

    if (snap.beamClash?.active) {
      if (!this.beamClashActive) {
        this.beamClashActive = true;
        this.elementalVfx.startClashBeams(this.player.id, this.enemy.id);
      }
      this.beamClashBalance = snap.beamClash.balance;
      this.beamClashTimer = snap.beamClash.timer;
      this.beamClashPlayerTaps = snap.beamClash.playerTaps;
      this.beamClashEnemyTaps = snap.beamClash.enemyTaps;
    } else if (this.beamClashActive) {
      this.beamClashActive = false;
      this.elementalVfx.stopClashBeams();
      this.vfx.stopClashGroundCrack();
    }

    this.syncActorTransforms();
    this.pushHud(true);
  }

  private emitSyncSnapshot(force = false) {
    if (this.networkRole !== 'p1' || !this.networkCallbacks.onSyncSnapshot) return;
    if (!force && this.elapsed - this.lastSyncBroadcast < 0.066) return;
    this.lastSyncBroadcast = this.elapsed;

    this.networkCallbacks.onSyncSnapshot({
      phase: this.phase,
      round: this.round,
      roundTimer: this.roundTimer,
      playerRounds: this.playerRounds,
      enemyRounds: this.enemyRounds,
      matchWinner: this.matchWinner,
      finishHimWinner: this.finishHimWinner,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      p1: {
        x: Number(this.player.pos.x.toFixed(3)),
        z: Number(this.player.pos.z.toFixed(3)),
        airY: Number(this.player.airY.toFixed(3)),
        yaw: Number(this.player.yaw.toFixed(3)),
        hp: this.player.hp,
        energy: Math.round(this.player.energy),
        revenge: Math.round(this.player.revenge),
        guardMeter: Math.round(this.player.guardMeter),
        state: this.player.state,
        isTransformed: this.player.isTransformed,
      },
      p2: {
        x: Number(this.enemy.pos.x.toFixed(3)),
        z: Number(this.enemy.pos.z.toFixed(3)),
        airY: Number(this.enemy.airY.toFixed(3)),
        yaw: Number(this.enemy.yaw.toFixed(3)),
        hp: this.enemy.hp,
        energy: Math.round(this.enemy.energy),
        revenge: Math.round(this.enemy.revenge),
        guardMeter: Math.round(this.enemy.guardMeter),
        state: this.enemy.state,
        isTransformed: this.enemy.isTransformed,
      },
      beamClash: this.beamClashActive
        ? {
            active: true,
            balance: Number(this.beamClashBalance.toFixed(3)),
            timer: Number(this.beamClashTimer.toFixed(2)),
            maxDuration: this.beamClashMaxDuration,
            playerTaps: this.beamClashPlayerTaps,
            enemyTaps: this.beamClashEnemyTaps,
          }
        : undefined,
    });
  }

  private beginRound() {
    this.vfx.clearDecals();
    this.elementalVfx.clear();
    this.uniqueSkills.clear();
    this.callouts = [];
    this.projectiles = [];
    this.followEffects = [];
    this.roundTimer = 99;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.comboFlash = null;
    this.comboFlashTimer = 0;
    this.finishHimTimer = 0;
    this.finishHimWinner = null;
    this.finishHimElapsed = 0;
    this.headGrabbed = false;
    this.beamClashTriggered = false;
    this.beamClashActive = false;
    this.beamClashBalance = 0.5;
    this.beamClashTimer = 0;
    this.beamClashPlayerTaps = 0;
    this.beamClashEnemyTaps = 0;
    this.introTransformPeakFired = false;
    this.introAuraTick = 0;

    this.playerRig.resetBrutality();
    this.enemyRig.resetBrutality();
    this.playerRig.setTransformationGlow(0, 0xffffff);
    this.enemyRig.setTransformationGlow(0, 0xffffff);
    this.playerRig.setWarriorMode(false);
    this.enemyRig.setWarriorMode(false);

    if (this.matchMode === '2v2' && this.playerAllyRig && this.enemyAllyRig) {
      this.playerAllyRig.resetBrutality();
      this.enemyAllyRig.resetBrutality();
      this.playerAllyRig.setTransformationGlow(0, 0xffffff);
      this.enemyAllyRig.setTransformationGlow(0, 0xffffff);
      this.playerAllyRig.setWarriorMode(false);
      this.enemyAllyRig.setWarriorMode(false);

      this.player = this.createActor(true, this.playerChoice, this.playerRig, -2.1, -0.3, Math.PI / 2);
      this.playerAlly = this.createActor(true, this.playerAllyChoice, this.playerAllyRig, -1.35, -0.95, Math.PI / 2);
      this.enemy = this.createActor(false, this.enemyChoice, this.enemyRig, 2.1, 0.3, -Math.PI / 2);
      this.enemyAlly = this.createActor(false, this.enemyAllyChoice, this.enemyAllyRig, 1.35, 0.95, -Math.PI / 2);

      this.vfx.spawnMagicCircle(
        new THREE.Vector3(this.playerAlly.pos.x, groundHeightAt(this.playerAlly.pos.x, this.playerAlly.pos.z) + 0.05, this.playerAlly.pos.z),
        this.getAccentNum(this.playerAlly.id),
        1.75,
        0.8,
        3.0,
      );
      this.vfx.spawnMagicCircle(
        new THREE.Vector3(this.enemyAlly.pos.x, groundHeightAt(this.enemyAlly.pos.x, this.enemyAlly.pos.z) + 0.05, this.enemyAlly.pos.z),
        this.getAccentNum(this.enemyAlly.id),
        1.75,
        0.8,
        -3.0,
      );
      this.bannerSubtext = `${FIGHTER_ROSTER[this.player.id].name} & ${FIGHTER_ROSTER[this.playerAlly.id].name} vs ${FIGHTER_ROSTER[this.enemy.id].name} & ${FIGHTER_ROSTER[this.enemyAlly.id].name}`;
    } else {
      this.player = this.createActor(true, this.playerChoice, this.playerRig, -1.95, 0, Math.PI / 2);
      this.enemy = this.createActor(false, this.enemyChoice, this.enemyRig, 1.95, 0, -Math.PI / 2);
      this.bannerSubtext = `${FIGHTER_ROSTER[this.player.id].name} vs ${FIGHTER_ROSTER[this.enemy.id].name}`;
    }
    this.syncActorTransforms();

    this.phase = 'roundIntro';
    this.bannerText = `ROUND ${this.round}`;
    this.bannerTimer = 1.8;
    this.arenaIntensityBoost = 0.65;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);

    // Subtle elemental entrance ring while fighters begin in Royal Gown form
    this.vfx.spawnMagicCircle(
      new THREE.Vector3(this.player.pos.x, groundHeightAt(this.player.pos.x, this.player.pos.z) + 0.05, this.player.pos.z),
      this.getAccentNum(this.player.id),
      2.1,
      0.85,
      3.0,
    );
    this.vfx.spawnMagicCircle(
      new THREE.Vector3(this.enemy.pos.x, groundHeightAt(this.enemy.pos.x, this.enemy.pos.z) + 0.05, this.enemy.pos.z),
      this.getAccentNum(this.enemy.id),
      2.1,
      0.85,
      -3.0,
    );

    this.audio.playGong();
    voiceManager.playVoice(this.player.id, 'bark');
    this.emitSyncSnapshot(true);
    this.pushHud(true);
  }

  public togglePause() {
    if (this.phase === 'fighting' || this.phase === 'roundIntro' || this.phase === 'finishHim') {
      this.phaseBeforePause = this.phase;
      this.phase = 'paused';
      this.heldKeys.clear();
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.phase = this.phaseBeforePause;
      this.clock.getDelta();
      this.pushHud(true);
    }
  }

  public returnToTitle() {
    this.networkRole = 'offline';
    this.phase = 'title';
    this.bannerText = null;
    this.bannerSubtext = null;
    this.matchWinner = null;
    this.finishHimWinner = null;
    this.comboFlash = null;
    this.comboFlashTimer = 0;
    this.vfx.clearDecals();
    this.spawnFighters(this.playerChoice, this.enemyChoice, this.matchMode, this.playerAllyChoice, this.enemyAllyChoice);
    this.pushHud(true);
  }

  public setMuted(m: boolean) {
    this.audio.setMuted(m);
  }

  public setVirtualInput(input: Partial<VirtualInputState>) {
    if (input.moveX !== undefined) this.virtualInput.moveX = input.moveX;
    if (input.moveY !== undefined) this.virtualInput.moveY = input.moveY;
    if (input.guardHeld !== undefined) this.virtualInput.guardHeld = input.guardHeld;
  }

  public issueCommand(cmd: CombatCommand) {
    this.audio.unlock();
    if (this.phase !== 'fighting') return;
    if (cmd === 'beamTap') {
      if (!this.beamClashActive) return;
      const localActor = this.networkRole === 'p2' ? this.enemy : this.player;
      if (this.networkRole === 'p2') {
        this.networkCallbacks.onLocalCommand?.('beamTap');
        this.beamClashEnemyTaps += 1;
        this.audio.playSwing(false);
      } else {
        this.handleBeamTap(localActor);
        if (this.networkRole !== 'offline') {
          this.networkCallbacks.onLocalCommand?.('beamTap');
        }
      }
      return;
    }
    this.bufferedCmd = { cmd, expiresAt: this.elapsed + 0.2 };
    if (this.networkRole !== 'offline') {
      this.networkCallbacks.onLocalCommand?.(cmd);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.virtualInput.moveX = 0;
    this.virtualInput.moveY = 0;
    this.virtualInput.guardHeld = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    this.heldKeys.add(e.code);

    if (e.code === 'Escape') {
      if (this.phase === 'fighting' || this.phase === 'roundIntro' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'fighting') {
      if (this.beamClashActive) {
        if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Enter') {
          e.preventDefault();
          this.issueCommand('beamTap');
          return;
        }
      }
      if (e.code === 'KeyJ') this.issueCommand('light');
      else if (e.code === 'KeyK') this.issueCommand('heavy');
      else if (e.code === 'Digit1') this.issueCommand('ability1');
      else if (e.code === 'Digit2') this.issueCommand('ability2');
      else if (e.code === 'Digit3' || e.code === 'Space') {
        e.preventDefault();
        this.issueCommand('ability3');
      } else if (e.code === 'Digit4' || e.code === 'KeyE') {
        this.issueCommand('ability4');
      } else if (e.code === 'Digit5' || e.code === 'KeyR') {
        this.issueCommand('ability5');
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
        this.issueCommand('dash');
      } else if (e.code === 'KeyT') {
        this.issueCommand('transform');
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'fighting') return;
    if (this.beamClashActive) {
      if (e.button === 0) this.issueCommand('beamTap');
      return;
    }
    if (e.button === 0) this.issueCommand('light');
    else if (e.button === 2) this.issueCommand('heavy');
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.phase === 'fighting') e.preventDefault();
  };

  private getCanExecute(_attacker: FighterActor, _defender: FighterActor): boolean {
    return false;
  }

  private getWeaponOrigin(actor: FighterActor, dirX: number): THREE.Vector3 {
    actor.rig.group.updateMatrixWorld(true);
    actor.rig.weaponTip.getWorldPosition(_vecC);
    if (_vecC.lengthSq() < 0.0001) {
      return actor.pos.clone().add(new THREE.Vector3(dirX * 0.72, 1.32, 0));
    }
    return new THREE.Vector3(
      _vecC.x + dirX * 0.14,
      THREE.MathUtils.clamp(_vecC.y, 1.05, 1.9),
      0,
    );
  }

  private writeHandOrigin(actor: FighterActor, dirX: number, out: THREE.Vector3): THREE.Vector3 {
    actor.rig.group.updateMatrixWorld(true);
    const rObj = actor.rig.rightPalmSocket ?? actor.rig.bones.handR;
    const lObj = actor.rig.leftPalmSocket ?? actor.rig.bones.handL;
    rObj.getWorldPosition(_vecC);
    lObj.getWorldPosition(_vecD);
    if (_vecC.lengthSq() > 0.0001 && _vecD.lengthSq() > 0.0001) {
      return out.set(
        (_vecC.x + _vecD.x) * 0.5 + dirX * 0.01,
        (_vecC.y + _vecD.y) * 0.5,
        (_vecC.z + _vecD.z) * 0.5,
      );
    }
    if (_vecC.lengthSq() > 0.0001) {
      return out.set(_vecC.x + dirX * 0.01, _vecC.y, _vecC.z);
    }
    return out.set(actor.pos.x + dirX * 0.58, actor.pos.y + actor.airY + 1.38, actor.pos.z);
  }

  private getHandOrigin(actor: FighterActor, dirX: number): THREE.Vector3 {
    return this.writeHandOrigin(actor, dirX, new THREE.Vector3());
  }

  private tryConsumeCommand(actor: FighterActor, cmd: CombatCommand, target: FighterActor): boolean {
    const profile = FIGHTER_ROSTER[actor.id];
    const inLightChain = actor.state === 'light1' || actor.state === 'light2';
    const progress = actor.stateDuration > 0 ? actor.stateTimer / actor.stateDuration : 1;

    if (cmd === 'finisher' && this.getCanExecute(actor, target)) {
      this.triggerFinisher(actor, target);
      return true;
    }

    if (cmd === 'light' && inLightChain && progress > 0.35) {
      actor.queuedLight = true;
      return true;
    }

    const actionable = actor.state === 'idle' || actor.state === 'move' || actor.state === 'guard';
    if (!actionable) return false;

    this.faceTarget(actor, target);

    if (cmd === 'light') {
      this.enterState(actor, 'light1', 0.34 / profile.attackSpeed);
      this.audio.playSwing(false);
      voiceManager.playVoice(actor.id, 'light1');
      return true;
    }
    if (cmd === 'heavy') {
      this.enterState(actor, 'heavy', 0.62 / profile.attackSpeed);
      this.audio.playSwing(true);
      voiceManager.playVoice(actor.id, 'heavy');
      return true;
    }
    if (cmd === 'transform') {
      if (!profile.canTransform) return false;
      if (actor.transformCooldown > 0) return false;
      const isFourSanggre = hasSanggreMagicCircle(actor.id);
      actor.transformCooldown = 4.5;
      actor.transformSwapped = false;
      actor.transformAuraTick = 0;
      this.enterState(actor, 'transform', isFourSanggre ? 1.45 : 1.55);
      this.vfx.spawnTransformationEffect(actor.pos, actor.id, 'gather');
      this.elementalVfx.spawnTransformationEffect(actor.id, actor.pos, 'gather');
      this.triggerCombatLight(actor.pos, this.getAccentNum(actor.id), 6.2, 9.5, 0.55);
      this.audio.playOutburst();
      this.audio.playTransformChime();
      voiceManager.playVoice(actor.id, 'bark');
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      this.arenaIntensityBoost = 0.42;
      this.spawnCallout(
        actor.isTransformed ? 'ENCANTADIA ROBE!' : 'WARRIOR TRANSFORMATION!',
        actor.pos,
        profile.accentHex,
        1.25,
      );
      this.pushHud(true);
      return true;
    }

    if (cmd === 'dash') {
      if (actor.energy < 15) return false;
      actor.energy -= 15;
      const moveVec = actor.isPlayer ? this.readMoveVector() : _vecA.set(Math.sin(actor.yaw), 0, 0);
      const dirX = Math.abs(moveVec.x) > 0.15 ? Math.sign(moveVec.x) : target.pos.x >= actor.pos.x ? 1 : -1;
      actor.dashDir.set(dirX, 0, 0);
      this.enterState(actor, 'dash', 0.22);
      this.audio.playDash();
      this.audio.playElementalSound(actor.id, false, 'dash');
      this.vfx.spawnBurst(actor.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), this.getAccentNum(actor.id), 10, 4.2, 4, 0.8);
      this.vfx.spawnElementalFollowPulse(actor.id, actor.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), dirX);
      return true;
    }

    // Abilities 1-5 ('special' aliases Ability 3: Beam)
    const slotMap: Partial<Record<CombatCommand, 0 | 1 | 2 | 3 | 4>> = {
      ability1: 0,
      ability2: 1,
      ability3: 2,
      special: 2,
      ability4: 3,
      ability5: 4,
    };
    const slotIndex = slotMap[cmd];
    if (slotIndex !== undefined) {
      const spec = profile.abilities[slotIndex];
      if (actor.abilityCooldowns[slotIndex] > 0) return false;

      const isUltra = actor.revenge >= 100 && spec.slot >= 3;
      const isSuper = (actor.energy >= 100 && spec.slot >= 3) || isUltra;
      if (actor.energy < spec.cost && !isUltra) return false;

      if (isUltra) {
        actor.revenge = 0;
      } else {
        actor.energy = Math.max(0, actor.energy - spec.cost);
      }
      actor.abilityCooldowns[slotIndex] = spec.cooldown;
      actor.pendingAbility = spec;
      actor.pendingSuper = isSuper;
      actor.stats.abilitiesUsed += 1;

      const dirX = target.pos.x >= actor.pos.x ? 1 : -1;
      const accentNum = this.getAccentNum(actor.id);
      const element = ELEMENT_OF_FIGHTER[actor.id];

      if (spec.kind === 'wave') {
        this.enterState(actor, 'ability1', 0.42 / profile.attackSpeed);
        actor.pendingAbility = spec;
        actor.pendingSuper = isSuper;
        this.triggerCombatLight(actor.pos, accentNum, isSuper ? 4.8 : 3.6, 8.5, 0.34);
        this.audio.playSpecial();
        this.audio.playElementalSound(actor.id, isSuper, 'wave');
        voiceManager.playVoice(actor.id, 'ability1');
        this.launchWaveAbility(actor, target, spec, dirX, isSuper);
      } else if (spec.kind === 'strike') {
        this.enterState(actor, 'ability2', 0.48 / profile.attackSpeed);
        actor.pendingAbility = spec;
        actor.pendingSuper = isSuper;
        // Per-archetype lunge motion (Fire leaps into an aerial slam; Wind/Shadow dashes rapidly)
        if (
          actor.id === 'pirena' ||
          actor.id === 'arde' ||
          actor.id === 'alipato' ||
          actor.id === 'lavanea' ||
          actor.id === 'mira'
        ) {
          actor.airVelY = 4.4;
          actor.vel.x = dirX * 5.8;
        } else if (
          actor.id === 'amihan' ||
          actor.id === 'avilan' ||
          actor.id === 'erenea' ||
          actor.id === 'lira' ||
          actor.id === 'gargan'
        ) {
          actor.vel.x = dirX * 9.2;
          this.elementalVfx.emitDashGhost(actor.id, actor.pos, new THREE.Vector3(dirX, 0, 0));
        }
        this.audio.playSwing(true);
        this.audio.playElementalSound(actor.id, isSuper, 'strike');
        voiceManager.playVoice(actor.id, 'ability2');
      } else if (spec.kind === 'beam') {
        this.beamClashTriggered = false;
        this.enterState(actor, 'beam', 0.58 / profile.attackSpeed);
        actor.pendingAbility = spec;
        actor.pendingSuper = isSuper;
        const beamLightHex =
          element === 'water'
            ? 0x34d399
            : actor.id === 'gargan'
              ? 0x4c1d95
              : actor.id === 'avria'
                ? 0x6b21a8
                : actor.id === 'cassiopea'
                  ? 0xc084fc
                  : actor.id === 'ether'
                    ? 0xa3e635
                    : accentNum;
        this.triggerCombatLight(actor.pos, beamLightHex, 5.4, 9.5, 0.48);
        this.fovPunch = Math.max(this.fovPunch, 1.5);
        this.audio.playBeam();
        this.audio.playElementalSound(actor.id, true, 'beam');
        voiceManager.playVoice(actor.id, 'beam');

        // Automatic Counter-Beam for Fight Beam / Beam Clash!
        // "sa Oras nag beam Ang isa automatic mag bebeam den ung isa"
        if (
          target &&
          target.hp > 0 &&
          target.state !== 'beam' &&
          target.state !== 'knockdown' &&
          target.state !== 'dizzy' &&
          target.state !== 'transform'
        ) {
          const oppProfile = FIGHTER_ROSTER[target.id];
          const oppBeamSpec = oppProfile.abilities[2]; // Slot 3: Beam
          this.faceTarget(target, actor);
          target.vel.set(0, 0, 0);
          this.enterState(target, 'beam', 0.58 / oppProfile.attackSpeed);
          target.pendingAbility = oppBeamSpec;
          target.pendingSuper = target.energy >= 50 || isSuper;
          target.abilityCooldowns[2] = oppBeamSpec.cooldown;
          this.audio.playElementalSound(target.id, true, 'beam');
          voiceManager.playVoice(target.id, 'beam');
          this.spawnCallout('FIGHT BEAM!', target.pos, oppProfile.accentHex, 1.25);
        }

        if (target && target.state === 'beam' && !this.beamClashActive && this.networkRole !== 'p2') {
          this.startBeamClash();
        }
      } else if (spec.kind === 'outburst') {
        this.enterState(actor, 'outburst', 0.62 / profile.attackSpeed);
        actor.pendingAbility = spec;
        actor.pendingSuper = isSuper;
        this.triggerCombatLight(actor.pos, accentNum, 5.8, 10.0, 0.48);
        this.fovPunch = Math.max(this.fovPunch, 1.8);
        this.audio.playOutburst();
        this.audio.playElementalSound(actor.id, true, 'outburst');
        voiceManager.playVoice(actor.id, 'outburst');
      } else {
        this.enterState(actor, 'ultimate', 0.84 / profile.attackSpeed);
        actor.pendingAbility = spec;
        actor.pendingSuper = true;
        this.triggerCombatLight(actor.pos, accentNum, 7.2, 11.5, 0.65);
        this.fovPunch = Math.max(this.fovPunch, 2.4);
        voiceManager.playVoice(actor.id, 'ultimate');
        this.vfx.spawnMagicCircle(
          new THREE.Vector3(actor.pos.x, groundHeightAt(actor.pos.x, actor.pos.z) + 0.05, actor.pos.z),
          accentNum,
          3.2,
          0.95,
          3.4,
        );
        this.audio.playBeam();
        this.audio.playOutburst();
        this.audio.playElementalSound(actor.id, true, 'ultimate');
      }

      this.spawnCallout(
        isUltra ? `ULTRA ${spec.shortLabel}!` : spec.name.toUpperCase(),
        actor.pos,
        isUltra ? '#facc15' : profile.accentHex,
        spec.slot >= 4 ? 1.24 : 1.08,
      );
      return true;
    }

    return false;
  }

  private enterFinishHim(attacker: FighterActor, defender: FighterActor) {
    this.phase = 'finishHim';
    this.finishHimWinner = attacker.isPlayer ? 'player' : 'enemy';
    this.finishHimTimer = 4.6;
    this.finishHimElapsed = 0;
    this.bufferedCmd = null;
    this.hitstopTimer = 0.09;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
    this.arenaIntensityBoost = 0.52;

    defender.hp = 1;
    defender.vel.set(0, 0, 0);
    this.enterState(defender, 'dizzy', 5.0);
    if (attacker.state !== 'idle' && attacker.state !== 'move') {
      attacker.state = 'idle';
      attacker.stateTimer = 0;
    }

    this.audio.playGong();
    this.bannerText = 'FINISH HIM!';
    this.bannerSubtext = attacker.isPlayer
      ? 'Final Round · Press F, Heavy, or FIN!'
      : `${FIGHTER_ROSTER[attacker.id].name} approaches for the kill...`;
    this.bannerTimer = 4.6;
    this.pushHud(true);
  }

  private triggerFinisher(attacker: FighterActor, defender: FighterActor) {
    this.phase = 'finisher';
    this.finisherTimer = 0;
    this.headGrabbed = false;
    this.finisherWindupFired = false;
    this.hitstopTimer = 0.06;
    this.arenaIntensityBoost = 0.55;

    const toAttacker = _vecA.subVectors(attacker.pos, defender.pos);
    toAttacker.y = 0;
    if (toAttacker.lengthSq() < 0.01) toAttacker.set(-1, 0, 0);
    toAttacker.normalize();
    attacker.pos.copy(defender.pos).addScaledVector(toAttacker, 1.42);
    this.faceTarget(attacker, defender);
    this.faceTarget(defender, attacker);

    this.enterState(attacker, 'finisherExec', 2.95);
    this.enterState(defender, 'finisherVictim', 2.95);

    const profile = FIGHTER_ROSTER[attacker.id];
    this.bannerText = 'ENCANTADIA EXECUTION';
    this.bannerSubtext = profile.finisherName;
    this.bannerTimer = 2.9;
    this.audio.playGong();
    voiceManager.playVoice(attacker.id, 'finisher');
    this.pushHud(true);
  }

  private enterState(actor: FighterActor, state: FighterActionState, duration: number) {
    actor.state = state;
    actor.stateTimer = 0;
    actor.stateDuration = duration;
    actor.hitConfirmed = false;
    actor.beamHitCount = 0;
    actor.vfxFired = false;
    actor.pendingAbility = null;
    actor.pendingSuper = false;
    if (state !== 'light1' && state !== 'light2') {
      actor.queuedLight = false;
    }
  }

  private faceTarget(actor: FighterActor, target: FighterActor) {
    const dx = target.pos.x - actor.pos.x;
    const dz = target.pos.z - actor.pos.z;
    if (dx * dx + dz * dz > 0.0001) {
      actor.yaw = Math.atan2(dx, dz);
    }
  }

  private readMoveVector(): THREE.Vector3 {
    let x = this.virtualInput.moveX;
    let z = -this.virtualInput.moveY;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) x -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) x += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) z -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) z += 1;
    const v = _vecB.set(x, 0, z);
    if (v.lengthSq() > 1) v.normalize();
    return v;
  }

  private getAccentNum(id: FighterId): number {
    const map: Record<FighterId, number> = {
      mitena: 0xe0f2fe,
      danaya: 0x22c55e,
      alena: 0x06b6d4,
      amihan: 0x93c5fd,
      pirena: 0xef4444,
      minea: 0xf59e0b,
      cassiopea: 0xc4b5fd,
      gargan: 0x6b21a8,
      adhara: 0x9333ea,
      avria: 0xa855f7,
      ether: 0x10b981,
      emre: 0xfacc15,
      arde: 0xf97316,
      haliya: 0xe2e8f0,
      agua: 0x0284c7,
      alipato: 0xff4500,
      sari_a: 0x22c55e,
      avilan: 0x38bdf8,
      lavanea: 0xf97316,
      celebes: 0x0ea5e9,
      harahem: 0x22c55e,
      erenea: 0x7dd3fc,
      lira: 0x38bdf8,
      mira: 0xef4444,
    };
    return map[id];
  }

  private getAccentHex(id: FighterId): string {
    return FIGHTER_ROSTER[id].accentHex;
  }

  private triggerCombatLight(pos: THREE.Vector3, colorHex: number, intensity = 5.2, distance = 9.5, duration = 0.36) {
    this.combatLight.color.setHex(colorHex);
    this.combatLight.position.set(pos.x, pos.y + 1.4, pos.z + 0.85);
    this.combatLight.distance = distance;
    this.combatLight.intensity = intensity;
    this.combatLightMaxIntensity = intensity;
    this.combatLightDuration = Math.max(0.08, duration);
    this.combatLightTimer = this.combatLightDuration;
  }

  private spawnCallout(text: string, worldPos: THREE.Vector3, color: string, scale = 1) {
    this.callouts.push({
      id: this.nextCalloutId++,
      text,
      worldPos: worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 2.25, 0)),
      velY: 1.1,
      age: 0,
      life: 0.85,
      color,
      scale,
    });
  }

  private tick = () => {
    if (this.disposed) return;

    if (document.hidden) {
      this.clock.getDelta();
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    // Adaptive FPS stabilizer: gently lowers pixel ratio / shadow pass on slower GPUs
    if (!this.isSoftwareGl && rawDt > 0 && rawDt < 0.2) {
      this.emaFrameDt = this.emaFrameDt * 0.92 + rawDt * 0.08;
      this.qualityCooldown -= rawDt;
      if (this.qualityCooldown <= 0) {
        if (this.emaFrameDt > 0.033 && this.adaptiveQualityTier < 2) {
          this.adaptiveQualityTier = (this.adaptiveQualityTier + 1) as 1 | 2;
          this.renderer.setPixelRatio(this.adaptiveQualityTier >= 1 ? 1 : Math.min(window.devicePixelRatio || 1, 1.35));
          if (this.adaptiveQualityTier >= 2) {
            this.renderer.shadowMap.enabled = false;
          }
          this.qualityCooldown = 2.5;
        } else if (this.emaFrameDt > 0.025 && this.adaptiveQualityTier === 0) {
          this.adaptiveQualityTier = 1;
          this.renderer.setPixelRatio(1);
          this.qualityCooldown = 2.5;
        }
      }
    }

    if (this.phase !== 'paused') {
      this.elapsed += dt;
      this.arenaIntensityBoost = Math.max(0, this.arenaIntensityBoost - dt * 1.4);
      if (this.combatLightTimer > 0) {
        this.combatLightTimer = Math.max(0, this.combatLightTimer - dt);
        const fade = this.combatLightTimer / Math.max(0.01, this.combatLightDuration);
        this.combatLight.intensity = this.combatLightMaxIntensity * fade * fade;
      } else if (this.combatLight.intensity > 0) {
        this.combatLight.intensity = 0;
      }
      this.fovPunch = THREE.MathUtils.damp(this.fovPunch, 0, 11, dt);
      if (this.comboFlashTimer > 0) {
        this.comboFlashTimer = Math.max(0, this.comboFlashTimer - dt);
        if (this.comboFlashTimer <= 0 && this.comboFlash) {
          this.comboFlash = null;
          this.pushHud(true);
        }
      }
      this.arena.update(this.elapsed, this.arenaIntensityBoost, dt);
      this.vfx.update(dt);
      this.elementalVfx.update(dt, this.elapsed);
      this.uniqueSkills.update(dt, this.elapsed);
    }

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'roundIntro') {
      this.updateRoundIntro(dt);
    } else if (this.phase === 'fighting') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateCombat(dt);
      }
    } else if (this.phase === 'finishHim') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateFinishHim(dt);
      }
    } else if (this.phase === 'finisher') {
      this.updateFinisher(dt);
    } else if (this.phase === 'roundOver' || this.phase === 'matchOver') {
      this.updatePostRound(dt);
    }

    this.updateCamera(dt);
    this.updateCallouts(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.elapsed - this.lastHudPush >= 0.068) {
      this.pushHud(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as Partial<WebGL2RenderingContext> | null;
    if (!gl || typeof gl.fenceSync !== 'function' || typeof gl.getSyncParameter !== 'function') {
      this.frameId = requestAnimationFrame(cb);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE!, 0);
    gl.flush?.();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter!(sync, gl.SYNC_STATUS!);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync?.(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleScene(dt: number) {
    if (this.pickerShowcase) {
      const showcaseX = this.getShowcaseX();
      this.showcaseYaw = THREE.MathUtils.damp(this.showcaseYaw, this.showcaseTargetYaw, 9.5, dt);
      this.player.pos.set(showcaseX, groundHeightAt(showcaseX, 0.25), 0.25);
      this.player.yaw = this.showcaseYaw + Math.sin(this.elapsed * 0.72) * 0.085;
      if (this.enemy?.rig?.group) this.enemy.rig.group.visible = false;
      this.showcaseLight.intensity = 2.85;
      const pColors = FIGHTER_POWER_COLORS[this.player.id];
      this.showcaseRimLight.color.set(pColors.glow);
      this.showcaseRimLight.intensity = 3.2 + Math.sin(this.elapsed * 1.9) * 0.45;
      this.showcaseRimLight.position.set(
        -1.28 + Math.sin(this.elapsed * 0.55) * 0.28,
        2.08 + Math.cos(this.elapsed * 0.8) * 0.12,
        -0.92,
      );
      this.syncActorTransforms();
      this.player.rig.setPose('idle', 0, this.elapsed, 0, dt);
      return;
    }
    this.showcaseLight.intensity = 0;
    this.showcaseRimLight.intensity = 0;
    if (this.enemy?.rig?.group) this.enemy.rig.group.visible = true;
    this.player.pos.set(-1.35, groundHeightAt(-1.35, 0), 0);
    this.enemy.pos.set(1.35, groundHeightAt(1.35, 0), 0);
    this.faceTarget(this.player, this.enemy);
    this.faceTarget(this.enemy, this.player);
    this.syncActorTransforms();
    this.player.rig.setPose('idle', 0, this.elapsed, 0, dt);
    this.enemy.rig.setPose('idle', 0, this.elapsed + 1.2, 0, dt);
  }

  private updateRoundIntro(dt: number) {
    this.bannerTimer -= dt;

    this.faceTarget(this.player, this.enemy);
    this.faceTarget(this.enemy, this.player);
    this.syncActorTransforms();

    this.player.rig.setPose('idle', 0, this.elapsed, 0, dt);
    this.enemy.rig.setPose('idle', 0, this.elapsed + 0.9, 0, dt);

    if (this.bannerTimer <= 0.55 && this.bannerText !== 'FIGHT!') {
      this.bannerText = 'FIGHT!';
      this.bannerSubtext = FIGHTER_ROSTER[this.player.id].canTransform
        ? 'Press T or TRANSFORM for Warrior Armor'
        : null;
    }
    if (this.bannerTimer <= 0) {
      this.bannerText = null;
      this.bannerSubtext = null;
      this.phase = 'fighting';
      this.pushHud(true);
    }
  }

  private maybeEmitLocalInput(moveVec: THREE.Vector3, guardHeld: boolean) {
    if (this.networkRole === 'offline' || !this.networkCallbacks.onLocalInput) return;
    const mx = Number(moveVec.x.toFixed(2));
    const my = Number((-moveVec.z).toFixed(2));
    const changed =
      Math.abs(mx - this.lastSentInput.moveX) > 0.08 ||
      Math.abs(my - this.lastSentInput.moveY) > 0.08 ||
      guardHeld !== this.lastSentInput.guardHeld;
    if (changed || this.elapsed - this.lastSentInput.at > 0.1) {
      this.lastSentInput = { moveX: mx, moveY: my, guardHeld, at: this.elapsed };
      this.networkCallbacks.onLocalInput(mx, my, guardHeld);
    }
  }

  private updateCombat(dt: number) {
    this.roundTimer = Math.max(0, this.roundTimer - dt);
    if (this.roundTimer <= 0) {
      if (this.networkRole !== 'p2') {
        const pPct = this.player.hp / this.player.maxHp;
        const ePct = this.enemy.hp / this.enemy.maxHp;
        this.endRound(pPct >= ePct ? 'player' : 'enemy', 'TIME OVER');
      }
      return;
    }

    const localActor = this.networkRole === 'p2' ? this.enemy : this.player;
    const remoteTarget = localActor === this.player ? this.enemy : this.player;

    if (this.bufferedCmd && this.elapsed <= this.bufferedCmd.expiresAt) {
      if (this.tryConsumeCommand(localActor, this.bufferedCmd.cmd, remoteTarget)) {
        this.bufferedCmd = null;
      }
    } else if (this.bufferedCmd && this.elapsed > this.bufferedCmd.expiresAt) {
      this.bufferedCmd = null;
    }

    if (this.networkRole !== 'offline' && this.remoteBufferedCmd && this.elapsed <= this.remoteBufferedCmd.expiresAt) {
      if (this.tryConsumeCommand(remoteTarget, this.remoteBufferedCmd.cmd, localActor)) {
        this.remoteBufferedCmd = null;
      }
    } else if (this.remoteBufferedCmd && this.elapsed > this.remoteBufferedCmd.expiresAt) {
      this.remoteBufferedCmd = null;
    }

    const localMove = this.readMoveVector();
    const localGuard =
      this.heldKeys.has('KeyQ') ||
      this.heldKeys.has('KeyF') ||
      this.heldKeys.has('KeyB') ||
      this.virtualInput.guardHeld ||
      localMove.z > 0.62;
    this.maybeEmitLocalInput(localMove, localGuard);

    if (this.networkRole === 'offline') {
      this.updateActorMoveController(this.player, this.enemy, localMove, localGuard, dt);
      this.updateAiController(dt);
    } else if (this.networkRole === 'p1') {
      this.updateActorMoveController(this.player, this.enemy, localMove, localGuard, dt);
      const rVec = _vecA.set(this.remoteInput.moveX, 0, -this.remoteInput.moveY);
      const rGuard = this.remoteInput.guardHeld || rVec.z > 0.62;
      this.updateActorMoveController(this.enemy, this.player, rVec, rGuard, dt);
    } else {
      // Guest (p2): local controls enemy (P2), remote controls player (P1)
      const rVec = _vecA.set(this.remoteInput.moveX, 0, -this.remoteInput.moveY);
      const rGuard = this.remoteInput.guardHeld || rVec.z > 0.62;
      this.updateActorMoveController(this.player, this.enemy, rVec, rGuard, dt);
      this.updateActorMoveController(this.enemy, this.player, localMove, localGuard, dt);
    }

    this.stepActor(this.player, this.enemy, dt);
    this.stepActor(this.enemy, this.player, dt);
    if (this.matchMode === '2v2' && this.playerAlly && this.enemyAlly) {
      const pTarget = this.enemyAlly.hp > 0 ? this.enemyAlly : this.enemy;
      const eTarget = this.playerAlly.hp > 0 ? this.playerAlly : this.player;
      this.stepActor(this.playerAlly, pTarget, dt);
      this.stepActor(this.enemyAlly, eTarget, dt);
    }
    if (this.beamClashActive) {
      this.updateBeamClash(dt);
    }
    this.updateProjectiles(dt);
    this.updateFollowEffects(dt);

    this.resolveFighterSeparation();
    this.syncActorTransforms();

    if (this.networkRole === 'p1') {
      this.emitSyncSnapshot(false);
    }

    if (this.networkRole !== 'p2') {
      if (this.matchMode === '2v2') {
        const pTeamDead = this.player.hp <= 0 && (!this.playerAlly || this.playerAlly.hp <= 0);
        const eTeamDead = this.enemy.hp <= 0 && (!this.enemyAlly || this.enemyAlly.hp <= 0);
        if (pTeamDead) {
          this.endRound('enemy', 'K.O.');
        } else if (eTeamDead) {
          this.endRound('player', 'K.O.');
        }
      } else {
        if (this.player.hp <= 0) {
          this.endRound('enemy', 'K.O.');
        } else if (this.enemy.hp <= 0) {
          this.endRound('player', 'K.O.');
        }
      }
    }
  }

  private launchWaveAbility(
    actor: FighterActor,
    target: FighterActor,
    spec: { damage: number },
    dirX: number,
    isSuper: boolean,
  ) {
    const origin = this.getWeaponOrigin(actor, dirX);
    const id = actor.id;
    const accentNum = this.getAccentNum(id);
    const baseDmg = Math.max(8, isSuper ? Math.round(spec.damage * 1.25) : spec.damage);
    const baseSpd = isSuper ? 12.6 : 10.6;
    const baseLife = isSuper ? 1.15 : 0.98;
    const groupShare = { hit: false };

    const hasUniqueSkill = true;
    this.elementalVfx.emitChargeGlow(id, origin, 0.9, isSuper);
    if (hasUniqueSkill) {
      this.uniqueSkills.spawnWave(id, origin, dirX, isSuper);
      this.vfx.spawnCharacterSignatureVfx(id, origin, dirX, isSuper, 'wave');
      this.triggerCombatLight(origin, accentNum, isSuper ? 4.4 : 3.1, 7.5, 0.24);
    } else {
      this.elementalVfx.spawnSlashArc(id, origin, actor.yaw, isSuper);
      this.vfx.spawnCharacterSignatureVfx(id, origin, dirX, isSuper, 'wave');
      this.spawnFollowEffect(id, origin, dirX, null, 0.65);
    }

    const spawnOrb = (opts: {
      pos?: THREE.Vector3;
      velY?: number;
      velZ?: number;
      speedScale?: number;
      gravity?: number;
      groundHug?: boolean;
      trackTarget?: boolean;
      colorOverride?: number;
      scaleMult?: number;
      lifeMult?: number;
      skipBurst?: boolean;
      shared?: boolean;
    }) => {
      const pos = (opts.pos ?? origin).clone();
      const spdScale = opts.speedScale ?? 1;
      const lifeMult = opts.lifeMult ?? 1;
      if (!hasUniqueSkill) {
        this.vfx.spawnSignatureWave(pos, dirX, 0, id, isSuper, {
          velY: opts.velY,
          velZ: opts.velZ,
          speedScale: spdScale,
          gravity: opts.gravity,
          groundHug: opts.groundHug,
          colorOverride: opts.colorOverride,
          scaleMult: opts.scaleMult,
          lifeMult,
          skipBurst: opts.skipBurst,
        });
      }
      this.projectiles.push({
        ownerIsPlayer: actor.isPlayer,
        pos,
        dirX,
        speed: baseSpd * spdScale,
        velY: opts.velY ?? 0,
        velZ: opts.velZ ?? 0,
        gravity: opts.gravity ?? 0,
        groundHug: opts.groundHug ?? false,
        trackTarget: opts.trackTarget ?? false,
        crackTimer: 0,
        damage: baseDmg,
        isSuper,
        life: baseLife * lifeMult,
        hit: false,
        casterId: id,
        groupShare: opts.shared ? groupShare : undefined,
      });
    };

    if (id === 'mitena') {
      // 3-Spear Glacial Volley (high, center, low piercing speeds)
      if (!hasUniqueSkill) this.vfx.spawnIceShatter(origin);
      spawnOrb({ velY: 1.55, speedScale: 1.32, scaleMult: 0.96, shared: true });
      spawnOrb({ velY: 0.0, speedScale: 1.38, scaleMult: 1.08, skipBurst: true, shared: true });
      spawnOrb({ velY: -1.1, speedScale: 1.28, scaleMult: 0.96, skipBurst: true, shared: true });
    } else if (id === 'arde' || id === 'lavanea') {
      // Mid-Arc Meteor Fireball crashing solidly onto opponent lane
      if (!hasUniqueSkill) this.vfx.spawnDragonFire(origin, dirX, 20, 6.2, 0.8);
      spawnOrb({
        velY: 3.1,
        gravity: 9.8,
        speedScale: 0.98,
        scaleMult: 1.24,
        lifeMult: 1.2,
      });
    } else if (id === 'pirena' || id === 'alipato' || id === 'mira') {
      // 3-Way Crimson Flame Fan Spread
      spawnOrb({ velY: -1.25, velZ: -0.75, speedScale: 1.06, shared: true });
      spawnOrb({ velY: 0.25, velZ: 0, speedScale: 1.1, scaleMult: 1.12, skipBurst: true, shared: true });
      spawnOrb({ velY: 1.7, velZ: 0.75, speedScale: 1.06, skipBurst: true, shared: true });
    } else if (id === 'alena' || id === 'agua' || id === 'celebes') {
      // Twin Crashing Tidal Surges sweeping inward
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, -0.08, -0.44)),
        velZ: 0.58,
        speedScale: 1.02,
        scaleMult: 1.12,
        shared: true,
      });
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, 0.08, 0.44)),
        velZ: -0.58,
        speedScale: 1.02,
        scaleMult: 1.12,
        skipBurst: true,
        shared: true,
      });
    } else if (id === 'amihan' || id === 'avilan' || id === 'erenea' || id === 'lira') {
      // Forward Wind Tornado + Twin Fast Diagonal Gale Blades
      if (!hasUniqueSkill) this.vfx.spawnVortex(actor.pos, dirX, 'air', accentNum, isSuper);
      spawnOrb({ velY: 1.05, speedScale: 1.28, scaleMult: 1.05, shared: true });
      spawnOrb({ velY: -0.45, speedScale: 1.32, scaleMult: 0.96, skipBurst: true, shared: true });
    } else if (id === 'danaya' || id === 'sari_a' || id === 'harahem') {
      // Ground-Hugging Seismic Boulder carving arena cracks
      const groundOrigin = new THREE.Vector3(
        origin.x,
        groundHeightAt(origin.x, origin.z) + 0.42,
        origin.z,
      );
      if (!hasUniqueSkill) this.vfx.spawnGroundCrack(groundOrigin, accentNum, 0.9, 1.3);
      spawnOrb({
        pos: groundOrigin,
        groundHug: true,
        speedScale: 0.9,
        scaleMult: 1.35,
        lifeMult: 1.18,
      });
    } else if (id === 'minea') {
      // 4-Element Brilyante Diamond Volley (Air, Water, Fire, Earth)
      if (!hasUniqueSkill) this.vfx.spawnQuadElements(origin, 26, 6.2, 0.7);
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, 0.52, 0)),
        colorOverride: 0x7dd3fc,
        speedScale: 1.08,
        scaleMult: 0.92,
        shared: true,
      });
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, -0.42, 0)),
        colorOverride: 0x06b6d4,
        speedScale: 1.08,
        scaleMult: 0.92,
        skipBurst: true,
        shared: true,
      });
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, 0.05, -0.48)),
        colorOverride: 0xef4444,
        velZ: 0.35,
        speedScale: 1.1,
        scaleMult: 0.92,
        skipBurst: true,
        shared: true,
      });
      spawnOrb({
        pos: origin.clone().add(new THREE.Vector3(0, 0.05, 0.48)),
        colorOverride: 0x22c55e,
        velZ: -0.35,
        speedScale: 1.1,
        scaleMult: 0.92,
        skipBurst: true,
        shared: true,
      });
    } else if (id === 'haliya') {
      // Real Silver Moon + White Butterflies + Twin Curved Lunar Crescents
      if (!hasUniqueSkill) {
        this.vfx.spawnRealMoon(origin, 0.95, 1.05);
        this.vfx.spawnButterflies(origin, 0xffffff, 8);
      }
      spawnOrb({ velY: 0.5, velZ: -0.85, speedScale: 1.12, shared: true });
      spawnOrb({ velY: -0.35, velZ: 0.85, speedScale: 1.12, skipBurst: true, shared: true });
    } else if (id === 'cassiopea') {
      // Floating Astral Seal + Crisscrossing Lavender Prophecy Blades
      if (!hasUniqueSkill) this.vfx.spawnMagicCircle(origin, accentNum, 1.4, 0.55, 4.2);
      spawnOrb({ velZ: -1.1, speedScale: 1.14, shared: true });
      spawnOrb({ velZ: 1.1, speedScale: 1.14, skipBurst: true, shared: true });
    } else if (id === 'emre') {
      // Heaven Halo Lance + Delayed Descending Golden Sky Pillar on Target
      if (!hasUniqueSkill) this.vfx.spawnUltimateBarrage(target.pos, 'divine', 0xfacc15, 2);
      spawnOrb({ speedScale: 1.2, scaleMult: 1.25, trackTarget: true });
    } else if (id === 'ether') {
      // Slithering 3D Venom Serpent + Chasing Ground Poison Fissure Wave
      spawnOrb({ speedScale: 1.05, trackTarget: true, shared: true });
      spawnOrb({
        pos: new THREE.Vector3(origin.x, groundHeightAt(origin.x, origin.z) + 0.42, origin.z),
        groundHug: true,
        colorOverride: 0x10b981,
        speedScale: 0.95,
        scaleMult: 1.05,
        skipBurst: true,
        shared: true,
      });
    } else {
      // Gargan, Adhara, Avria: Curved Void Phantom Blades + Dark Smoke Shroud
      if (!hasUniqueSkill) this.vfx.spawnDarkSmoke(origin, 12, 3.2, 0.65);
      spawnOrb({ velY: 0.35, velZ: -1.12, speedScale: 1.14, shared: true });
      spawnOrb({ velY: -0.25, velZ: 1.12, speedScale: 1.14, skipBurst: true, shared: true });
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      const attacker = proj.ownerIsPlayer ? this.player : this.enemy;
      const defender = proj.ownerIsPlayer ? this.enemy : this.player;

      proj.life -= dt;
      proj.pos.x += proj.dirX * proj.speed * dt;
      if (proj.gravity !== 0) {
        proj.velY -= proj.gravity * dt;
      }

      if (proj.groundHug) {
        proj.pos.y = groundHeightAt(proj.pos.x, proj.pos.z) + 0.42;
        proj.crackTimer += dt;
        if (proj.crackTimer >= 0.14) {
          proj.crackTimer = 0;
          this.vfx.spawnGroundCrack(proj.pos, this.getAccentNum(proj.casterId ?? 'danaya'), 0.48, 0.65);
        }
      } else if (proj.trackTarget) {
        const targetY = defender.pos.y + defender.airY + 1.15;
        proj.pos.y = THREE.MathUtils.damp(proj.pos.y, targetY, 5.2, dt);
        proj.pos.z = THREE.MathUtils.damp(proj.pos.z, defender.pos.z, 5.8, dt);
      } else {
        proj.pos.y += proj.velY * dt;
        proj.pos.z = THREE.MathUtils.damp(proj.pos.z + proj.velZ * dt, defender.pos.z, 2.2, dt);
        const floorY = groundHeightAt(proj.pos.x, proj.pos.z) + 0.35;
        if (proj.pos.y < floorY) {
          proj.pos.y = floorY;
          if (proj.velY < 0) proj.velY *= -0.35;
        }
      }

      this.elementalVfx.emitProjectileTrail(proj.casterId ?? 'mitena', proj.pos, proj.dirX, proj.isSuper);
      if (proj.isSuper && (i % 2 === 0)) {
        this.triggerCombatLight(proj.pos, this.getAccentNum(proj.casterId ?? 'mitena'), 4.2, 8.0, 0.08);
      }
      if (proj.life <= 0 || proj.hit) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (defender.state === 'dash' || defender.state === 'transform' || defender.airY > 2.5) continue;

      if (
        Math.abs(proj.pos.x - defender.pos.x) < 1.35 &&
        Math.abs(proj.pos.z - defender.pos.z) < 2.15 &&
        Math.abs(proj.pos.y - (defender.pos.y + defender.airY + 1.15)) < 2.45
      ) {
        proj.hit = true;
        if (proj.groupShare) {
          if (proj.groupShare.hit) continue;
          proj.groupShare.hit = true;
        }
        this.applyDirectImpact(attacker, defender, proj.damage, proj.dirX, 0, proj.isSuper ? 7.5 : 5.2, true);
        this.triggerCombatLight(proj.pos, this.getAccentNum(attacker.id), proj.isSuper ? 7.2 : 5.4, 10.5, 0.35);
        this.audio.playElementalSound(attacker.id, proj.isSuper, 'impact');
        this.elementalVfx.spawnSlashArc(attacker.id, proj.pos, attacker.yaw, proj.isSuper);
        this.elementalVfx.spawnOutburst(attacker.id, proj.pos, proj.isSuper ? 2.4 : 1.75);
        this.elementalVfx.spawnImpactPulse(attacker.id, proj.pos, proj.isSuper);
        this.vfx.spawnElementalBurst(
          proj.pos,
          ELEMENT_OF_FIGHTER[attacker.id],
          proj.isSuper ? 38 : 24,
          6.8,
          proj.isSuper ? 1.45 : 1.1,
        );
        this.vfx.spawnCharacterSignatureVfx(attacker.id, proj.pos, proj.dirX, proj.isSuper, 'impact');
        this.spawnFollowEffect(attacker.id, proj.pos, proj.dirX, defender, 1.45);
      }
    }
  }

  private updateFinishHim(dt: number) {
    this.finishHimTimer -= dt;
    this.finishHimElapsed += dt;

    const winner = this.finishHimWinner === 'player' ? this.player : this.enemy;
    const victim = winner === this.player ? this.enemy : this.player;

    victim.vel.set(0, 0, 0);
    victim.rig.setHitFlash(Math.max(0, victim.hitFlash - dt * 4));
    victim.rig.setPose('dizzy', 0, this.elapsed, 0, dt);
    if (Math.random() < 0.22) {
      this.vfx.spawnBloodFountain(victim.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), 2);
    }

    const winnerIsHuman = this.networkRole !== 'offline' || winner.isPlayer;
    if (winnerIsHuman) {
      const winnerIsLocal =
        (this.networkRole === 'offline' && winner.isPlayer) ||
        (this.networkRole === 'p1' && winner === this.player) ||
        (this.networkRole === 'p2' && winner === this.enemy);

      const activeBuf = winnerIsLocal ? this.bufferedCmd : this.remoteBufferedCmd;
      if (activeBuf && this.elapsed <= activeBuf.expiresAt) {
        const cmd = activeBuf.cmd;
        if (
          cmd === 'finisher' ||
          cmd === 'heavy' ||
          cmd === 'special' ||
          cmd === 'light' ||
          cmd === 'ability1' ||
          cmd === 'ability2' ||
          cmd === 'ability3' ||
          cmd === 'ability4' ||
          cmd === 'ability5'
        ) {
          if (this.getCanExecute(winner, victim)) {
            if (winnerIsLocal) this.bufferedCmd = null;
            else this.remoteBufferedCmd = null;
            this.triggerFinisher(winner, victim);
            return;
          }
        }
        if (this.tryConsumeCommand(winner, cmd, victim)) {
          if (winnerIsLocal) this.bufferedCmd = null;
          else this.remoteBufferedCmd = null;
        }
      } else if (activeBuf && this.elapsed > activeBuf.expiresAt) {
        if (winnerIsLocal) this.bufferedCmd = null;
        else this.remoteBufferedCmd = null;
      }

      if (winnerIsLocal) {
        const localMove = this.readMoveVector();
        this.maybeEmitLocalInput(localMove, false);
        this.updateActorMoveController(winner, victim, localMove, false, dt);
      } else {
        const rVec = _vecA.set(this.remoteInput.moveX, 0, -this.remoteInput.moveY);
        this.updateActorMoveController(winner, victim, rVec, false, dt);
      }
      this.stepActor(winner, victim, dt);
    } else {
      const dx = victim.pos.x - winner.pos.x;
      const dz = victim.pos.z - winner.pos.z;
      const dist = Math.hypot(dx, dz);
      this.faceTarget(winner, victim);
      if (dist > 1.75 && this.finishHimElapsed < 1.35) {
        const profile = FIGHTER_ROSTER[winner.id];
        winner.state = 'move';
        winner.vel.set((dx / Math.max(0.01, dist)) * profile.moveSpeed * 1.1, 0, (dz / Math.max(0.01, dist)) * profile.moveSpeed * 1.1);
        this.stepActor(winner, victim, dt);
      } else {
        this.triggerFinisher(winner, victim);
        return;
      }
    }

    this.resolveFighterSeparation();
    this.syncActorTransforms();

    if (this.networkRole === 'p1') {
      this.emitSyncSnapshot(false);
    }

    if (this.finishHimTimer <= 0 && this.networkRole !== 'p2') {
      victim.hp = 0;
      this.vfx.spawnBloodFountain(victim.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 8);
      this.endRound(this.finishHimWinner!, 'K.O.');
    }
  }

  private updateActorMoveController(
    actor: FighterActor,
    opponent: FighterActor,
    moveVec: THREE.Vector3,
    guardPressed: boolean,
    dt: number,
  ) {
    const profile = FIGHTER_ROSTER[actor.id];

    if (actor.state === 'idle' || actor.state === 'move' || actor.state === 'guard') {
      if (moveVec.z < -0.62 && actor.airY <= 0.02) {
        actor.airVelY = 7.4;
        actor.airY = 0.03;
      }

      if (guardPressed && actor.guardMeter > 8 && actor.airY <= 0.05) {
        if (actor.state !== 'guard') {
          actor.guardStartAt = this.elapsed;
          actor.guardWardTick = 0;
        }
        actor.state = 'guard';
        this.faceTarget(actor, opponent);
        actor.vel.x = THREE.MathUtils.damp(actor.vel.x, 0, 14, dt);
        actor.vel.z = THREE.MathUtils.damp(actor.vel.z, 0, 14, dt);
      } else if (Math.abs(moveVec.x) > 0.14) {
        actor.state = 'move';
        const speedMult = actor.isTransformed ? 1.1 : 1.0;
        const targetVx = moveVec.x * profile.moveSpeed * speedMult;
        actor.vel.x = THREE.MathUtils.damp(actor.vel.x, targetVx, 16, dt);
        actor.vel.z = THREE.MathUtils.damp(actor.vel.z, 0, 12, dt);
        this.faceTarget(actor, opponent);
      } else {
        actor.state = 'idle';
        actor.vel.x = THREE.MathUtils.damp(actor.vel.x, 0, 14, dt);
        actor.vel.z = THREE.MathUtils.damp(actor.vel.z, 0, 12, dt);
        this.faceTarget(actor, opponent);
      }
    }
  }

  private updateAiController(dt: number) {
    this.updateAiActor(this.enemy, this.player, dt);
    if (this.matchMode === '2v2' && this.playerAlly && this.enemyAlly) {
      const pTarget = this.enemyAlly.hp > 0 ? this.enemyAlly : this.enemy;
      const eTarget = this.playerAlly.hp > 0 ? this.playerAlly : this.player;
      this.updateAiActor(this.playerAlly, pTarget, dt);
      this.updateAiActor(this.enemyAlly, eTarget, dt);
    }
  }

  private updateAiActor(ai: FighterActor, target: FighterActor, dt: number) {
    if (ai.hp <= 0) {
      ai.state = 'defeat';
      ai.vel.set(0, 0, 0);
      return;
    }

    let activeTarget = target;
    if (activeTarget.hp <= 0 && this.matchMode === '2v2') {
      if (activeTarget.isPlayer) {
        if (this.player.hp > 0) activeTarget = this.player;
        else if (this.playerAlly && this.playerAlly.hp > 0) activeTarget = this.playerAlly;
      } else {
        if (this.enemy.hp > 0) activeTarget = this.enemy;
        else if (this.enemyAlly && this.enemyAlly.hp > 0) activeTarget = this.enemyAlly;
      }
    }
    if (activeTarget.hp <= 0) {
      ai.state = 'victory';
      ai.vel.set(0, 0, 0);
      return;
    }

    const profile = FIGHTER_ROSTER[ai.id];
    const dist = ai.pos.distanceTo(activeTarget.pos);

    const aggro = this.difficulty === 'acolyte' ? 0.55 : this.difficulty === 'abyssal' ? 1.15 : 0.85;
    ai.aiThinkTimer -= dt;

    if (ai.state !== 'idle' && ai.state !== 'move' && ai.state !== 'guard') {
      return;
    }

    this.faceTarget(ai, activeTarget);

    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = (this.difficulty === 'acolyte' ? 0.45 : this.difficulty === 'abyssal' ? 0.18 : 0.3) + Math.random() * 0.2;
      const roll = Math.random();

      if (this.getCanExecute(ai, activeTarget) && roll < 0.65 * aggro) {
        this.tryConsumeCommand(ai, 'finisher', activeTarget);
        return;
      }

      const playerAttacking =
        activeTarget.state === 'light1' ||
        activeTarget.state === 'light2' ||
        activeTarget.state === 'light3' ||
        activeTarget.state === 'heavy' ||
        activeTarget.state === 'beam' ||
        activeTarget.state === 'outburst' ||
        activeTarget.state === 'ultimate' ||
        activeTarget.state === 'ability2';

      if (playerAttacking && dist < 3.4 && (activeTarget.state === 'beam' || activeTarget.state === 'outburst' || activeTarget.state === 'ultimate') && ai.energy >= 20 && roll < 0.28 * aggro) {
        this.tryConsumeCommand(ai, 'dash', activeTarget);
        return;
      } else if (playerAttacking && dist < 2.8 && ai.guardMeter > 25 && roll < 0.48 * aggro) {
        ai.aiDesiredAction = 'guard';
      } else if (profile.canTransform && !ai.isTransformed && ai.transformCooldown <= 0 && ai.hp / ai.maxHp < 0.68 && dist > 2.2 && roll < 0.25 * aggro) {
        this.tryConsumeCommand(ai, 'transform', activeTarget);
        return;
      } else if (dist <= 3.1 && ai.energy >= 30 && ai.abilityCooldowns[3] <= 0 && roll < 0.22 * aggro) {
        this.tryConsumeCommand(ai, 'ability4', activeTarget);
        return;
      } else if (ai.energy >= 50 && ai.abilityCooldowns[4] <= 0 && dist < 6.0 && roll < 0.14 * aggro) {
        this.tryConsumeCommand(ai, 'ability5', activeTarget);
        return;
      } else if (dist <= profile.reach + 0.25) {
        if (ai.energy >= 20 && ai.abilityCooldowns[1] <= 0 && roll < 0.22 * aggro) {
          this.tryConsumeCommand(ai, 'ability2', activeTarget);
          return;
        }
        if (roll < 0.55 * aggro) {
          this.tryConsumeCommand(ai, 'light', activeTarget);
          return;
        }
        if (roll < 0.78 * aggro) {
          this.tryConsumeCommand(ai, 'heavy', activeTarget);
          return;
        }
        ai.aiDesiredAction = 'retreat';
      } else if (dist >= 2.2 && dist <= 6.2 && ai.energy >= 25 && ai.abilityCooldowns[2] <= 0 && roll < 0.24 * aggro) {
        this.tryConsumeCommand(ai, 'ability3', activeTarget);
        return;
      } else if (dist > 2.5 && ai.energy >= 15 && ai.abilityCooldowns[0] <= 0 && roll < 0.24 * aggro) {
        this.tryConsumeCommand(ai, 'ability1', activeTarget);
        return;
      } else if (dist < 4.2 && ai.energy >= 20 && roll < 0.16 * aggro) {
        this.tryConsumeCommand(ai, 'dash', activeTarget);
        return;
      } else {
        ai.aiDesiredAction = 'approach';
      }
    }

    if ((ai.state as FighterActionState) === 'light1' || (ai.state as FighterActionState) === 'light2') {
      if (Math.random() < 0.55 * aggro && dist <= profile.reach + 0.3) {
        ai.queuedLight = true;
      }
    }

    const dirX = activeTarget.pos.x >= ai.pos.x ? 1 : -1;
    if (ai.aiDesiredAction === 'guard' && ai.guardMeter > 12) {
      if (ai.state !== 'guard') {
        ai.guardStartAt = this.elapsed;
        ai.guardWardTick = 0;
      }
      ai.state = 'guard';
      ai.vel.x = THREE.MathUtils.damp(ai.vel.x, 0, 14, dt);
      ai.vel.z = THREE.MathUtils.damp(ai.vel.z, 0, 14, dt);
    } else if (ai.aiDesiredAction === 'approach') {
      ai.state = 'move';
      ai.vel.x = THREE.MathUtils.damp(ai.vel.x, dirX * profile.moveSpeed * 0.92, 12, dt);
      ai.vel.z = THREE.MathUtils.damp(ai.vel.z, 0, 12, dt);
    } else if (ai.aiDesiredAction === 'retreat') {
      ai.state = 'move';
      ai.vel.x = THREE.MathUtils.damp(ai.vel.x, -dirX * profile.moveSpeed * 0.72, 12, dt);
      ai.vel.z = THREE.MathUtils.damp(ai.vel.z, 0, 12, dt);
    } else {
      ai.state = 'idle';
      ai.vel.x = THREE.MathUtils.damp(ai.vel.x, 0, 14, dt);
      ai.vel.z = THREE.MathUtils.damp(ai.vel.z, 0, 14, dt);
    }
  }

  private stepActor(actor: FighterActor, opponent: FighterActor, dt: number) {
    const profile = FIGHTER_ROSTER[actor.id];
    actor.stateTimer += dt;
    const progress = actor.stateDuration > 0 ? Math.min(1, actor.stateTimer / actor.stateDuration) : 1;

    // Cooldowns tick down
    for (let i = 0; i < 5; i++) {
      if (actor.abilityCooldowns[i] > 0) {
        actor.abilityCooldowns[i] = Math.max(0, actor.abilityCooldowns[i] - dt);
      }
    }
    if (actor.transformCooldown > 0) {
      actor.transformCooldown = Math.max(0, actor.transformCooldown - dt);
    }

    // Passive energy & guard regen
    actor.energy = Math.min(actor.maxEnergy, actor.energy + dt * 7.2);
    if (actor.state !== 'guard') {
      actor.guardMeter = Math.min(100, actor.guardMeter + dt * 16);
    } else {
      actor.guardMeter = Math.max(0, actor.guardMeter - dt * 5);
    }

    if (actor.comboTimer > 0) {
      actor.comboTimer -= dt;
      if (actor.comboTimer <= 0) actor.comboCount = 0;
    }

    if (actor.hitFlash > 0) {
      actor.hitFlash = Math.max(0, actor.hitFlash - dt * 6.5);
    }
    actor.rig.setHitFlash(actor.hitFlash);

    const accentNum = this.getAccentNum(actor.id);
    const element = ELEMENT_OF_FIGHTER[actor.id];
    const dirX = opponent.pos.x >= actor.pos.x ? 1 : -1;

    if (actor.state === 'guard') {
      actor.guardWardTick += dt;
      if (actor.guardWardTick >= 0.62) {
        actor.guardWardTick = 0;
        this.vfx.spawnGuardPulse(_vecD.set(actor.pos.x, actor.pos.y + actor.airY, actor.pos.z), accentNum, false);
      }
    }

    if (actor.isTransformed) {
      actor.warriorMoteTick += dt;
      if (actor.warriorMoteTick >= 0.24) {
        actor.warriorMoteTick = 0;
        this.elementalVfx.spawnAuraMote(actor.id, _vecD.set(actor.pos.x, actor.pos.y + actor.airY + 1.05, actor.pos.z));
      }
    }

    // Ambient signature elemental aura (subtle wisps only — no heavy smoke clouds obscuring fighters)
    if (actor.id === 'gargan' && Math.random() < 0.16) {
      const gemPos = actor.pos.clone().add(new THREE.Vector3(-0.48 * dirX, 1.28, 0.08));
      this.vfx.spawnDarkSmoke(gemPos, 2, 1.4, 0);
    } else if (actor.id === 'mitena' && Math.random() < 0.2) {
      const frostPos = actor.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 1.0 + Math.random() * 0.6, (Math.random() - 0.5) * 0.45));
      this.vfx.spawnSnowAndIce(frostPos, 2, 1.2, 0);
    }

    const chargePulseTick = Math.floor((actor.stateTimer - dt) * 20) !== Math.floor(actor.stateTimer * 20);

    // State-driven motion & active hit windows
    if (actor.state === 'dash') {
      const dashSpeed =
        actor.id === 'amihan' || actor.id === 'haliya' || actor.id === 'avilan' || actor.id === 'erenea' || actor.id === 'lira'
          ? 13.4
          : 11.2;
      actor.vel.copy(actor.dashDir).multiplyScalar(dashSpeed * (1 - progress * 0.55));
      if (Math.random() < 0.42) {
        this.elementalVfx.emitDashGhost(actor.id, actor.pos, actor.dashDir);
      }
    } else if (actor.state === 'light1' || actor.state === 'light2' || actor.state === 'light3') {
      if (progress > 0.2 && progress < 0.55) {
        actor.vel.set(Math.sin(actor.yaw) * 3.0, 0, 0);
      } else {
        actor.vel.multiplyScalar(0.84);
      }
      if (!actor.hitConfirmed && progress >= 0.34 && progress <= 0.65) {
        const dmg = actor.state === 'light3' ? Math.round(profile.lightDamage * 1.45) : profile.lightDamage;
        this.checkAttackHit(actor, opponent, dmg, profile.reach, actor.state === 'light3' ? 4.8 : 2.6, false);
      }
    } else if (actor.state === 'heavy') {
      if (progress > 0.38 && progress < 0.65) {
        actor.vel.set(Math.sin(actor.yaw) * 4.2, 0, 0);
      } else {
        actor.vel.multiplyScalar(0.84);
      }
      if (!actor.hitConfirmed && progress >= 0.46 && progress <= 0.72) {
        this.checkAttackHit(actor, opponent, profile.heavyDamage, profile.reach + 0.3, 7.2, true);
      }
    } else if (actor.state === 'ability2') {
      // Unique Slot 2 Strike Motion + Signature Archetype Eruption
      const isDashStrike =
        actor.id === 'amihan' ||
        actor.id === 'avilan' ||
        actor.id === 'erenea' ||
        actor.id === 'lira' ||
        actor.id === 'gargan';
      if (progress > 0.14 && progress < 0.66) {
        actor.vel.set(Math.sin(actor.yaw) * (isDashStrike ? 7.8 : 5.6), 0, 0);
        if (isDashStrike && Math.random() < 0.45) {
          this.elementalVfx.emitDashGhost(actor.id, actor.pos, new THREE.Vector3(dirX, 0, 0));
        }
      } else {
        actor.vel.multiplyScalar(0.84);
      }
      if (!actor.vfxFired && progress < 0.24 && chargePulseTick) {
        this.elementalVfx.emitChargeGlow(actor.id, this.getWeaponOrigin(actor, dirX), progress / 0.24, actor.pendingSuper);
      }
      if (!actor.vfxFired && progress >= 0.24) {
        actor.vfxFired = true;
        const tipOrigin = this.getWeaponOrigin(actor, dirX);
        const oppGround = opponent.pos.clone();
        const hasUniqueSkill = true;
        if (hasUniqueSkill) {
          this.uniqueSkills.spawnStrike(actor.id, actor.pos, opponent.pos, dirX, actor.pendingSuper);
          this.vfx.spawnCharacterSignatureVfx(actor.id, tipOrigin, dirX, actor.pendingSuper, 'strike');
          this.triggerCombatLight(oppGround, accentNum, actor.pendingSuper ? 5.2 : 3.8, 9.5, 0.34);
        } else {
          this.elementalVfx.spawnSlashArc(actor.id, tipOrigin, actor.yaw, actor.pendingSuper);
          this.vfx.spawnSignatureStrike(actor.pos, opponent.pos, dirX, actor.id, actor.pendingSuper);
          if (isDashStrike) {
            this.vfx.spawnVortex(actor.pos, dirX, actor.id === 'gargan' ? 'dark' : 'air', accentNum, actor.pendingSuper);
            this.elementalVfx.spawnOutburst(actor.id, tipOrigin, 2.25);
          } else {
            this.elementalVfx.spawnStrikeEruptions(actor.id, actor.pos, dirX, actor.pendingSuper);
            this.elementalVfx.spawnPlume(actor.id, oppGround, 0.95, 1.45, 0.66, 0.06);
          }
          this.vfx.spawnElementalBurst(tipOrigin, element, 24, 5.8, 1.25);
          this.vfx.spawnCharacterSignatureVfx(actor.id, tipOrigin, dirX, actor.pendingSuper, 'strike');
          this.spawnFollowEffect(actor.id, tipOrigin, dirX, null, 0.72);
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      }
      if (!actor.hitConfirmed && progress >= 0.22 && progress <= 0.88) {
        const rawDmg = actor.pendingAbility ? actor.pendingAbility.damage : profile.heavyDamage;
        const dmg = Math.max(11, actor.pendingSuper ? Math.round(rawDmg * 1.2) : rawDmg);
        const strikeReach = Math.max(profile.reach + 3.8, 6.8);
        const prevHit = actor.hitConfirmed;
        this.checkAttackHit(actor, opponent, dmg, strikeReach, 8.0, true);
        if (!prevHit && actor.hitConfirmed) {
          const hitCenter = opponent.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
          this.audio.playElementalSound(actor.id, actor.pendingSuper, 'impact');
          this.elementalVfx.spawnImpactPulse(actor.id, hitCenter, actor.pendingSuper);
          this.vfx.spawnCharacterSignatureVfx(actor.id, hitCenter, dirX, actor.pendingSuper, 'impact');
          this.spawnFollowEffect(actor.id, hitCenter, dirX, opponent, 1.4);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
        }
      }
    } else if (actor.state === 'beam') {
      actor.vel.multiplyScalar(0.68);
      if (this.beamClashActive) {
        // Hold beam firing stance during live tug-of-war clash
        actor.stateTimer = Math.min(actor.stateTimer, actor.stateDuration * 0.45);
        actor.vfxFired = true;
      } else {
        if (actor.vfxFired && progress < 0.86) {
          this.writeHandOrigin(actor, dirX, _handWorldPos);
          this.elementalVfx.syncBeamOrigin(actor.id, _handWorldPos);
          // Continuous dynamic elemental illumination bathed along the roaring beam path
          if (chargePulseTick) {
            this.triggerCombatLight(_handWorldPos, accentNum, actor.pendingSuper ? 6.8 : 5.2, 11.2, 0.12);
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
        }
        if (!actor.vfxFired && progress < 0.16 && chargePulseTick) {
          this.writeHandOrigin(actor, dirX, _handWorldPos);
          this.elementalVfx.emitChargeGlow(actor.id, _handWorldPos, progress / 0.16, actor.pendingSuper);
        }
        if (!actor.vfxFired && progress >= 0.16) {
          actor.vfxFired = true;
          const beamOrigin = this.getHandOrigin(actor, dirX);
          const distToOpp = actor.pos.distanceTo(opponent.pos);
          const isClashing = opponent.state === 'beam';
          const beamLen = isClashing ? Math.max(3.2, distToOpp * 0.55) : 7.2;

          this.elementalVfx.spawnBeam(actor.id, beamOrigin, dirX, beamLen, actor.pendingSuper);

          // Caster recoil & muzzle kinetic displacement
          actor.vel.x = -dirX * (actor.pendingSuper ? 2.4 : 1.6);
          this.vfx.spawnLandingDust(actor.pos, accentNum);
          this.vfx.spawnGroundCrack(actor.pos, accentNum, 0.42, 1.25);
          this.triggerCombatLight(beamOrigin, accentNum, actor.pendingSuper ? 7.8 : 6.0, 11.5, 0.38);
          this.fovPunch = Math.max(this.fovPunch, 1.8);

          const isVideoBeamElement =
            element === 'water' || element === 'fire' || element === 'air' || element === 'earth';
          if (!isClashing) {
            const midBeamPos = actor.pos.clone().add(new THREE.Vector3(dirX * 2.7, 0, 0));
            if (actor.id === 'danaya' || actor.id === 'sari_a' || actor.id === 'harahem') {
              this.vfx.spawnGroundCrack(midBeamPos, 0xd97706, 1.05, 1.35);
            } else if (actor.id === 'haliya' || actor.id === 'cassiopea') {
              this.vfx.spawnRealMoon(midBeamPos, 1.05, 1.05);
              this.vfx.spawnButterflies(midBeamPos, actor.id === 'cassiopea' ? 0xe9d5ff : 0xffffff, 10);
            } else if (actor.id === 'emre') {
              this.vfx.spawnUltimateBarrage(opponent.pos, 'divine', 0xfacc15, 3);
            } else if (actor.id === 'ether') {
              this.vfx.spawnSnakeAmbush(actor.pos, opponent.pos, dirX, 3);
              this.vfx.spawnBurst(beamOrigin, 0xecfccb, 14, 6.2, 4, 0.95);
            } else if (actor.id === 'minea') {
              this.vfx.spawnQuadElements(midBeamPos.clone().setY(1.2), 28, 6.2, 0.65);
            } else if (!isVideoBeamElement) {
              this.vfx.spawnDarkSmoke(midBeamPos.clone().setY(1.1), 14, 3.6, 0.8);
              this.elementalVfx.spawnPlume(actor.id, midBeamPos, 0.85, 1.3, 0.55, 0.03);
            }
          }
          if (!isVideoBeamElement) {
            if (actor.id === 'gargan') {
              this.vfx.spawnBurst(beamOrigin, 0x4c1d95, 18, 5.0, 4, actor.pendingSuper ? 1.05 : 0.85);
            } else if (actor.id === 'avria') {
              this.vfx.spawnBurst(beamOrigin, 0x6b21a8, 18, 5.0, 4, actor.pendingSuper ? 1.05 : 0.85);
            } else if (actor.id === 'cassiopea') {
              this.vfx.spawnBurst(beamOrigin, 0xc084fc, 18, 5.2, 4, actor.pendingSuper ? 1.05 : 0.85);
            } else {
              this.vfx.spawnElementalBurst(beamOrigin, element, 20, 5.2, actor.pendingSuper ? 1.05 : 0.85);
            }
            this.vfx.spawnCharacterSignatureVfx(actor.id, beamOrigin, dirX, actor.pendingSuper, 'beam');
            this.spawnFollowEffect(actor.id, beamOrigin, dirX, null, 0.48);
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
          this.arenaIntensityBoost = Math.min(0.36, this.arenaIntensityBoost + 0.18);

          if (opponent.state === 'beam' && !this.beamClashTriggered) {
            this.beamClashTriggered = true;
            const mid = new THREE.Vector3(
              (actor.pos.x + opponent.pos.x) * 0.5,
              1.35,
              (actor.pos.z + opponent.pos.z) * 0.5,
            );
            this.vfx.spawnFightBeamClash(mid, actor.id, opponent.id, accentNum, this.getAccentNum(opponent.id));
            this.vfx.spawnGroundCrack(mid, accentNum, 0.85, 2.2);
            this.elementalVfx.spawnImpactPulse(actor.id, mid, true);
            this.elementalVfx.spawnImpactPulse(opponent.id, mid, true);
            this.audio.playBeam();
            this.audio.playOutburst();
            this.audio.playHit(true);
            this.hitstopTimer = 0.08;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.82);
            this.arenaIntensityBoost = 0.38;
            actor.vel.x = -dirX * 5.2;
            opponent.vel.x = dirX * 5.2;
            this.spawnCallout('BEAM CLASH!', mid.clone().add(new THREE.Vector3(0, 1.15, 0)), '#facc15', 1.05);
          }
        }

        // Multi-Stage Progressive Beam Torrent Impacts (Stagger -> Mid-Torrent Surge -> Climax Detonation)
        if (!actor.hitConfirmed && progress >= 0.18 && progress <= 0.74) {
          const dx = (opponent.pos.x - actor.pos.x) * dirX;
          const dy = Math.abs(opponent.airY);
          if (dx >= -0.25 && dx <= 7.4 && dy <= 1.4 && opponent.state !== 'dash' && opponent.state !== 'transform' && opponent.state !== 'beam') {
            const baseDmg = actor.pendingAbility ? actor.pendingAbility.damage : profile.specialDamage;
            const totalDmg = actor.pendingSuper ? Math.round(baseDmg * 1.25) : baseDmg;
            const hitPos = opponent.pos.clone().add(new THREE.Vector3(0, 1.35, 0));

            if (progress >= 0.20 && actor.beamHitCount === 0) {
              // Surge 1: Leading torrent impact - locks target into stagger & hitstop
              actor.beamHitCount = 1;
              const s1Dmg = Math.max(1, Math.round(totalDmg * 0.34));
              this.applyDirectImpact(actor, opponent, s1Dmg, dirX, 0, 3.2, false);
              this.audio.playElementalSound(actor.id, false, 'impact');
              this.vfx.spawnBurst(hitPos, accentNum, 14, 5.2, 4, 0.85);
              this.elementalVfx.spawnSlashArc(actor.id, opponent.pos, actor.yaw, false);
              this.triggerCombatLight(hitPos, accentNum, 5.8, 9.5, 0.22);
            } else if (progress >= 0.42 && actor.beamHitCount === 1) {
              // Surge 2: Mid-torrent pressure acceleration - ground rips open beneath target's stance
              actor.beamHitCount = 2;
              const s2Dmg = Math.max(1, Math.round(totalDmg * 0.33));
              this.applyDirectImpact(actor, opponent, s2Dmg, dirX, 0, 4.0, false);
              this.audio.playHit(false);
              this.vfx.spawnGroundCrack(opponent.pos, accentNum, 0.72, 1.45);
              this.vfx.spawnBurst(hitPos, accentNum, 18, 6.4, 4, 1.05);
              this.vfx.spawnDarkSmoke(hitPos, 8, 3.2, 0.65);
              this.triggerCombatLight(hitPos, accentNum, 6.8, 10.5, 0.25);
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
            } else if (progress >= 0.65 && actor.beamHitCount === 2) {
              // Surge 3: Climax detonation launch - violent backward blast & signature VFX detonation
              actor.beamHitCount = 3;
              actor.hitConfirmed = true;
              const s3Dmg = Math.max(1, totalDmg - Math.round(totalDmg * 0.34) - Math.round(totalDmg * 0.33));
              this.applyDirectImpact(actor, opponent, s3Dmg, dirX, 0, 8.8, true);
              this.audio.playElementalSound(actor.id, true, 'impact');
              this.audio.playHit(true);
              this.elementalVfx.spawnSlashArc(actor.id, opponent.pos, actor.yaw, true);
              this.elementalVfx.spawnImpactPulse(actor.id, hitPos, actor.pendingSuper);
              this.vfx.spawnElementalBurst(hitPos, element, 38, 7.5, 1.4);
              this.vfx.spawnCharacterSignatureVfx(actor.id, hitPos, dirX, actor.pendingSuper, 'impact');
              this.spawnFollowEffect(actor.id, hitPos, dirX, opponent, 1.55);
              this.triggerCombatLight(hitPos, accentNum, 7.8, 12.0, 0.38);
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
            }
          }
        }
      }
    } else if (actor.state === 'outburst') {
      actor.vel.multiplyScalar(0.8);
      if (!actor.vfxFired && progress < 0.26 && chargePulseTick) {
        this.elementalVfx.emitChargeGlow(actor.id, this.getWeaponOrigin(actor, dirX), progress / 0.26, actor.pendingSuper);
      }
      if (!actor.vfxFired && progress >= 0.26) {
        actor.vfxFired = true;
        const isTargetCentered =
          actor.id === 'mitena' ||
          actor.id === 'haliya' ||
          actor.id === 'cassiopea' ||
          actor.id === 'emre' ||
          actor.id === 'agua' ||
          actor.id === 'celebes' ||
          actor.id === 'adhara' ||
          actor.id === 'avria';
        const center =
          isTargetCentered
            ? opponent.pos.clone().add(new THREE.Vector3(0, 1.15, 0))
            : actor.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
        const hasUniqueSkill = true;
        if (hasUniqueSkill) {
          this.uniqueSkills.spawnOutburst(actor.id, center, actor.pendingSuper);
          this.vfx.spawnCharacterSignatureVfx(actor.id, center, dirX, actor.pendingSuper, 'burst');
        } else {
          this.elementalVfx.spawnOutburst(actor.id, center, actor.pendingSuper ? 4.2 : 3.6);
          this.elementalVfx.spawnImpactPulse(actor.id, center, actor.pendingSuper);
          this.vfx.spawnOutburst(center, accentNum, actor.pendingSuper ? 4.0 : 3.4, element);
          this.vfx.spawnMagicCircle(
            new THREE.Vector3(center.x, groundHeightAt(center.x, center.z) + 0.05, center.z),
            accentNum,
            actor.pendingSuper ? 4.0 : 3.4,
            0.72,
            3.8,
          );
          this.vfx.spawnDarkSmoke(center, 22, 4.4, 1.15);
          this.vfx.spawnElementalBurst(center, element, 38, 7.8, 1.38);
          this.vfx.spawnCharacterSignatureVfx(actor.id, center, dirX, actor.pendingSuper, 'burst');
          this.spawnFollowEffect(actor.id, center, dirX, null, 0.9);
        }
        this.triggerCombatLight(center, accentNum, actor.pendingSuper ? 7.6 : 6.0, 11.5, 0.45);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
        this.arenaIntensityBoost = Math.min(0.38, this.arenaIntensityBoost + 0.22);
      }
      if (!actor.hitConfirmed && progress >= 0.22 && progress <= 0.82) {
        const isTargetCentered =
          actor.id === 'mitena' ||
          actor.id === 'haliya' ||
          actor.id === 'cassiopea' ||
          actor.id === 'emre' ||
          actor.id === 'agua' ||
          actor.id === 'celebes' ||
          actor.id === 'adhara' ||
          actor.id === 'avria';
        const burstOrigin = isTargetCentered ? opponent.pos : actor.pos;
        const distFromBurst = Math.hypot(opponent.pos.x - burstOrigin.x, opponent.pos.z - burstOrigin.z);
        const hitRadius = actor.pendingSuper ? 5.6 : 4.8;
        if (distFromBurst <= hitRadius && opponent.state !== 'dash' && opponent.state !== 'transform') {
          actor.hitConfirmed = true;
          const baseDmg = Math.max(15, actor.pendingAbility ? actor.pendingAbility.damage : 15);
          const dmg = actor.pendingSuper ? Math.round(baseDmg * 1.22) : baseDmg;
          const nx = opponent.pos.x >= actor.pos.x ? 1 : -1;
          this.applyDirectImpact(actor, opponent, dmg, nx, 0, 9.6, true);
          const impactPos = opponent.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
          this.audio.playElementalSound(actor.id, true, 'impact');
          this.elementalVfx.spawnImpactPulse(actor.id, impactPos, actor.pendingSuper);
          this.vfx.spawnCharacterSignatureVfx(actor.id, impactPos, nx, actor.pendingSuper, 'impact');
          this.spawnFollowEffect(actor.id, impactPos, nx, opponent, 1.55);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.068);
        }
      }
    } else if (actor.state === 'ultimate') {
      actor.vel.multiplyScalar(0.8);
      if (!actor.vfxFired && progress < 0.28 && chargePulseTick) {
        this.elementalVfx.emitChargeGlow(actor.id, this.getWeaponOrigin(actor, dirX), progress / 0.28, true);
      }
      if (!actor.vfxFired && progress >= 0.28) {
        actor.vfxFired = true;
        const weaponOrigin = this.getWeaponOrigin(actor, dirX);
        const hasUniqueSkill = true;
        if (hasUniqueSkill) {
          this.uniqueSkills.spawnUltimate(actor.id, actor.pos, opponent.pos, dirX);
          this.vfx.spawnCharacterSignatureVfx(actor.id, weaponOrigin, dirX, true, 'burst');
          this.vfx.spawnCharacterSignatureVfx(actor.id, opponent.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), dirX, true, 'ult');
        } else {
          this.elementalVfx.spawnUltimate(actor.id, actor.pos, opponent.pos, dirX, weaponOrigin);
          this.vfx.spawnSignatureUltimate(actor.pos, opponent.pos, dirX, actor.id, weaponOrigin);
          this.vfx.spawnDarkSmoke(opponent.pos, 26, 4.8, 1.25);
          this.vfx.spawnCharacterSignatureVfx(actor.id, weaponOrigin, dirX, true, 'burst');
          this.vfx.spawnCharacterSignatureVfx(actor.id, opponent.pos, dirX, true, 'ult');
          this.spawnFollowEffect(actor.id, opponent.pos, dirX, opponent, 1.65);
        }
        this.triggerCombatLight(opponent.pos, accentNum, 8.4, 13.0, 0.65);
        this.fovPunch = Math.max(this.fovPunch, 3.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.66);
        this.arenaIntensityBoost = 0.42;
      }
      if (!actor.hitConfirmed && progress >= 0.24 && progress <= 0.86) {
        const dx = (opponent.pos.x - actor.pos.x) * dirX;
        const dist = actor.pos.distanceTo(opponent.pos);
        const hitLane = dx >= -1.2 && dx <= 12.5;
        const hitBurst = dist <= 5.8;
        if ((hitLane || hitBurst) && opponent.state !== 'dash' && opponent.state !== 'transform') {
          actor.hitConfirmed = true;
          const dmg = Math.max(22, actor.pendingAbility ? actor.pendingAbility.damage : 22);
          this.applyDirectImpact(actor, opponent, dmg, dirX, 0, 11.2, true);
          const hitPos = opponent.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
          this.audio.playElementalSound(actor.id, true, 'impact');
          this.elementalVfx.spawnSlashArc(actor.id, opponent.pos, actor.yaw, true);
          this.elementalVfx.spawnImpactPulse(actor.id, hitPos, true);
          this.vfx.spawnElementalBurst(hitPos, element, 46, 8.2, 1.5);
          this.vfx.spawnCharacterSignatureVfx(actor.id, hitPos, dirX, true, 'impact');
          this.spawnFollowEffect(actor.id, hitPos, dirX, opponent, 1.75);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.085);
        }
      }
    } else if (actor.state === 'transform') {
      actor.vel.multiplyScalar(0.76);
      const isFourSanggre = hasSanggreMagicCircle(actor.id);
      const targetWarrior = !actor.isTransformed;

      if (isFourSanggre) {
        // 4 Sang'gres: Magic circle starts above head and sweeps downward top-to-bottom
        const sweepT = THREE.MathUtils.clamp((progress - 0.06) / 0.84, 0, 1);
        const localSweepY = THREE.MathUtils.lerp(2.68, -0.08, sweepT);
        const glowStrength =
          progress < 0.12
            ? progress / 0.12
            : progress < 0.86
              ? 0.92
              : Math.max(0, 1 - (progress - 0.86) / 0.14);
        actor.rig.setTransformationGlow(glowStrength, accentNum);

        if (!actor.transformSwapped) {
          actor.rig.setTransformSweep(localSweepY, targetWarrior);
        }

        actor.transformAuraTick += dt;
        if (actor.transformAuraTick >= 0.065 && progress >= 0.06 && progress < 0.90) {
          actor.transformAuraTick = 0;
          const worldSweepY = groundHeightAt(actor.pos.x, actor.pos.z) + THREE.MathUtils.lerp(2.68, 0.06, sweepT);
          this.vfx.spawnTransformSweepSparks(actor.pos, worldSweepY, actor.id);
        }

        if (progress >= 0.90 && !actor.transformSwapped) {
          actor.transformSwapped = true;
          actor.isTransformed = targetWarrior;
          actor.rig.setTransformSweep(null, actor.isTransformed);
          this.vfx.spawnTransformationEffect(actor.pos, actor.id, 'erupt');
          this.elementalVfx.spawnTransformationEffect(actor.id, actor.pos, 'erupt');
          this.audio.playSpecial();
          this.audio.playGong();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.54);
          this.arenaIntensityBoost = 0.48;
          this.spawnCallout(
            actor.isTransformed ? 'WARRIOR ARMOR!' : 'ENCANTADIA ROBE!',
            actor.pos,
            profile.accentHex,
            1.35,
          );
          this.pushHud(true);
        }
      } else {
        // Other transformable characters (Minea, Cassiopea, Mitena, etc.): elemental burst swap
        const glowStrength =
          progress < 0.45
            ? (progress / 0.45) * 0.85
            : progress < 0.72
              ? 1.0
              : Math.max(0, 1 - (progress - 0.72) / 0.28);
        actor.rig.setTransformationGlow(glowStrength, accentNum);

        if (progress < 0.45 && chargePulseTick) {
          this.elementalVfx.emitChargeGlow(
            actor.id,
            actor.pos.clone().add(new THREE.Vector3(0, 1.25, 0)),
            progress / 0.45,
            true,
          );
        }

        actor.transformAuraTick += dt;
        if (actor.transformAuraTick >= 0.085 && progress < 0.85) {
          actor.transformAuraTick = 0;
          this.vfx.spawnTransformationEffect(actor.pos, actor.id, 'aura');
        }

        if (progress >= 0.45 && !actor.transformSwapped) {
          actor.transformSwapped = true;
          actor.isTransformed = targetWarrior;
          actor.rig.setWarriorMode(actor.isTransformed);
          this.vfx.spawnTransformationEffect(actor.pos, actor.id, 'erupt');
          this.elementalVfx.spawnTransformationEffect(actor.id, actor.pos, 'erupt');
          this.audio.playSpecial();
          this.audio.playGong();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.54);
          this.arenaIntensityBoost = 0.48;
          this.spawnCallout(
            actor.isTransformed ? 'WARRIOR ARMOR!' : 'ENCANTADIA ROBE!',
            actor.pos,
            profile.accentHex,
            1.35,
          );
          this.pushHud(true);
        }
      }
    } else if (actor.state === 'special' || actor.state === 'ability1') {
      actor.vel.multiplyScalar(0.85);
    } else if (actor.state === 'hitstun' || actor.state === 'knockdown' || actor.state === 'dizzy') {
      actor.vel.x = THREE.MathUtils.damp(actor.vel.x, 0, 9, dt);
      actor.vel.z = THREE.MathUtils.damp(actor.vel.z, 0, 9, dt);
    }

    // Jump & Air Juggle arc physics
    if (actor.airY > 0 || actor.airVelY > 0) {
      const prevVelY = actor.airVelY;
      actor.airY += actor.airVelY * dt;
      actor.airVelY -= 21.5 * dt;
      if (actor.airY <= 0) {
        actor.airY = 0;
        actor.airVelY = 0;
        if (prevVelY < -6.2) {
          this.vfx.spawnLandingDust(
            _vecD.set(actor.pos.x, groundHeightAt(actor.pos.x, actor.pos.z), actor.pos.z),
            accentNum,
          );
        }
      }
    }

    // Clamp cleanly along the 2.5D arcade fighting lane
    actor.pos.x = THREE.MathUtils.clamp(actor.pos.x + actor.vel.x * dt, -ARENA_PLAYABLE_RADIUS, ARENA_PLAYABLE_RADIUS);
    actor.pos.z = THREE.MathUtils.damp(actor.pos.z, 0, 8, dt);

    // State completion transitions
    if (
      actor.state !== 'idle' &&
      actor.state !== 'move' &&
      actor.state !== 'guard' &&
      actor.state !== 'victory' &&
      actor.state !== 'defeat' &&
      actor.stateTimer >= actor.stateDuration
    ) {
      if (actor.state === 'transform') {
        actor.rig.setTransformationGlow(0, 0xffffff);
      }
      if (actor.state === 'light1' && actor.queuedLight) {
        this.faceTarget(actor, opponent);
        this.enterState(actor, 'light2', 0.34 / profile.attackSpeed);
        this.audio.playSwing(false);
      } else if (actor.state === 'light2' && actor.queuedLight) {
        this.faceTarget(actor, opponent);
        this.enterState(actor, 'light3', 0.44 / profile.attackSpeed);
        this.audio.playSwing(true);
      } else {
        actor.state = 'idle';
      }
    }

    const speedRatio = Math.min(1, Math.hypot(actor.vel.x, actor.vel.z) / profile.moveSpeed);
    actor.rig.setPose(actor.state, progress, this.elapsed, speedRatio, dt);
  }

  private checkAttackHit(
    attacker: FighterActor,
    defender: FighterActor,
    damage: number,
    reach: number,
    knockback: number,
    heavy: boolean,
  ) {
    if (defender.state === 'dash' || defender.state === 'transform') return;

    const dx = defender.pos.x - attacker.pos.x;
    const dz = defender.pos.z - attacker.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > reach) return;

    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);
    const nx = dist > 0.01 ? dx / dist : fwdX;
    const nz = dist > 0.01 ? dz / dist : fwdZ;
    const dot = fwdX * nx + fwdZ * nz;
    const minCos = attacker.state === 'ability2' ? -0.4 : 0.25;
    if (dot < minCos) return;

    attacker.hitConfirmed = true;
    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (heavy ? 18 : 11));

    const slashPos = attacker.pos.clone().add(new THREE.Vector3(fwdX * 0.85, 1.32, fwdZ * 0.85));
    const tilt = attacker.state === 'light2' ? -0.35 : attacker.state === 'light3' ? 1.15 : 0.22;
    this.vfx.spawnSlashArc(slashPos, attacker.yaw, tilt, this.getAccentNum(attacker.id), 0.9, heavy ? 2.5 : 1.9);
    if (heavy || attacker.state === 'light3') {
      this.elementalVfx.spawnSlashArc(attacker.id, attacker.pos, attacker.yaw, heavy);
    }
    if (attacker.state === 'ability2') {
      this.vfx.spawnElementalBurst(slashPos, ELEMENT_OF_FIGHTER[attacker.id], 20, 5.2, 1.15);
    }

    this.applyDirectImpact(attacker, defender, damage, nx, nz, knockback, heavy);
  }

  private applyDirectImpact(
    attacker: FighterActor,
    defender: FighterActor,
    damage: number,
    nx: number,
    nz: number,
    knockback: number,
    heavy: boolean,
  ) {
    const impactPoint = _vecD.set(defender.pos.x, defender.pos.y + defender.airY + 1.35, defender.pos.z).clone();
    const defAccent = this.getAccentNum(defender.id);
    const attAccent = this.getAccentNum(attacker.id);

    if (defender.state === 'guard' && defender.guardMeter > 0) {
      const isPerfectParry = this.elapsed - defender.guardStartAt <= 0.24;
      defender.stats.parries += 1;

      if (isPerfectParry) {
        defender.guardMeter = Math.min(100, defender.guardMeter + 14);
        defender.energy = Math.min(defender.maxEnergy, defender.energy + 18);
        defender.revenge = Math.min(100, defender.revenge + 18);
        attacker.vel.set(-nx * 5.2, 0, -nz * 5.2);
        this.audio.playParry(true);
        this.vfx.spawnGuardPulse(defender.pos, defAccent, true);
        this.vfx.spawnSwordClashSparks(impactPoint, -nx, -nz, true);
        this.vfx.spawnBurst(impactPoint, 0x38bdf8, 16, 6.2, 8, 0.95);
        this.triggerCombatLight(impactPoint, 0x38bdf8, 6.5, 9.5, 0.34);
        this.hitstopTimer = 0.068;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
        this.fovPunch = Math.max(this.fovPunch, 2.1);
        this.spawnCallout('PERFECT PARRY!', defender.pos, '#38bdf8', 1.24);
        this.pushHud(true);
        return;
      }

      const chip = Math.max(1, Math.round(damage * 0.2));
      defender.hp = Math.max(1, defender.hp - chip);
      defender.guardMeter = Math.max(0, defender.guardMeter - (heavy ? 48 : 22));
      defender.revenge = Math.min(100, defender.revenge + 14);
      defender.vel.set(nx * knockback * 0.55, 0, nz * knockback * 0.55);
      this.audio.playParry(false);
      this.vfx.spawnGuardPulse(defender.pos, defAccent, false);
      this.vfx.spawnSwordClashSparks(impactPoint, -nx, -nz, heavy);
      this.vfx.spawnBurst(impactPoint, 0xffd85c, 12, 5.2, 8, 0.85);
      this.hitstopTimer = 0.032;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);

      if (defender.guardMeter <= 0) {
        this.enterState(defender, 'dizzy', 1.15);
        this.audio.playGuardBreak();
        this.triggerCombatLight(impactPoint, 0xf59e0b, 6.5, 9.5, 0.4);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
        this.spawnCallout('GUARD BREAK!', defender.pos, '#f59e0b', 1.25);
      } else {
        this.spawnCallout('REVERSAL', defender.pos, '#f8fafc', 0.95);
      }
      this.pushHud(true);
      return;
    }

    const wasCounter =
      defender.state === 'light1' ||
      defender.state === 'light2' ||
      defender.state === 'heavy' ||
      defender.state === 'ability1' ||
      defender.state === 'ability2' ||
      defender.state === 'beam' ||
      defender.state === 'outburst' ||
      defender.state === 'ultimate' ||
      defender.state === 'special';
    const warriorMult = attacker.isTransformed ? 1.15 : 1.0;
    const comboScale = Math.max(0.62, 1 - Math.max(0, attacker.comboCount) * 0.055);
    const attackerDesperation = attacker.hp / attacker.maxHp <= 0.25 ? 1.12 : 1.0;
    const defenderLowHp = defender.hp / defender.maxHp <= 0.25;
    const finalDamage = Math.max(
      1,
      Math.round((wasCounter ? damage * 1.15 : damage) * warriorMult * comboScale * attackerDesperation),
    );

    defender.hp = Math.max(0, defender.hp - finalDamage);
    const revMult = defenderLowHp ? 1.55 : 1.25;
    defender.revenge = Math.min(100, defender.revenge + Math.round(finalDamage * revMult));
    defender.hitFlash = 1.0;
    defender.vel.set(nx * knockback, 0, nz * knockback);

    // Air Juggle launch & extend
    if (defender.airY > 0.1) {
      defender.airVelY = Math.max(defender.airVelY, heavy ? 5.2 : 3.9);
    } else if (heavy && knockback >= 7.2) {
      defender.airVelY = Math.max(defender.airVelY, 3.6);
      defender.airY = Math.max(defender.airY, 0.06);
    }

    attacker.comboCount += 1;
    attacker.comboTimer = 2.0;
    attacker.stats.maxCombo = Math.max(attacker.stats.maxCombo, attacker.comboCount);

    this.enterState(defender, heavy ? 'knockdown' : 'hitstun', heavy ? 0.52 : 0.28);
    this.audio.playHit(heavy);
    this.vfx.spawnSwordClashSparks(impactPoint, nx, nz, heavy);
    if (heavy) {
      this.vfx.spawnCharacterSignatureVfx(attacker.id, impactPoint, nx, false, 'impact');
      this.fovPunch = Math.max(this.fovPunch, 1.65);
    }
    this.triggerCombatLight(impactPoint, attAccent, heavy ? 5.2 : 2.8, 8.5, heavy ? 0.34 : 0.2);
    this.hitstopTimer = heavy ? 0.068 : 0.035;
    this.shakeIntensity = Math.max(this.shakeIntensity, heavy ? 0.36 : 0.16);
    this.arenaIntensityBoost = Math.min(0.45, this.arenaIntensityBoost + (heavy ? 0.28 : 0.12));

    if (attacker.comboCount >= 5) {
      const comboElement = ELEMENT_OF_FIGHTER[attacker.id];
      const comboPower = FIGHTER_POWER_COLORS[attacker.id];
      const intensity = Math.min(1, 0.6 + (attacker.comboCount - 5) * 0.08);
      this.vfx.spawnComboFloatingBurst(impactPoint, comboElement, attacker.comboCount);
      this.elementalVfx.spawnImpactPulse(attacker.id, impactPoint, attacker.comboCount >= 8);
      this.elementalVfx.spawnFloatingComboMotes(attacker.id, impactPoint, attacker.comboCount);
      this.triggerCombatLight(impactPoint, attAccent, heavy ? 6.8 : 5.4, 11.5, 0.42);
      this.arenaIntensityBoost = Math.min(0.65, this.arenaIntensityBoost + 0.22);
      this.fovPunch = Math.max(this.fovPunch, 1.4 + intensity * 0.8);
      this.comboFlash = {
        key: ++this.comboFlashKey,
        color: comboPower.rim,
        glowColor: comboPower.glow,
        coreColor: comboPower.core,
        combo: attacker.comboCount,
        intensity,
      };
      this.comboFlashTimer = 0.44;
    }

    this.spawnCallout(
      wasCounter ? `COUNTER -${finalDamage}` : `-${finalDamage}${heavy ? '!' : ''}`,
      defender.pos,
      wasCounter ? '#facc15' : heavy ? '#ef4444' : '#f8fafc',
      heavy ? 1.25 : 0.98,
    );
    this.pushHud(true);
  }

  private resolveFighterSeparation() {
    const list: FighterActor[] = [this.player, this.enemy];
    if (this.matchMode === '2v2') {
      if (this.playerAlly) list.push(this.playerAlly);
      if (this.enemyAlly) list.push(this.enemyAlly);
    }
    const minDist = 0.95;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : 1;
          const nz = dist > 0.001 ? dz / dist : 0;
          const push = (minDist - dist) * 0.5;
          a.pos.x -= nx * push;
          a.pos.z -= nz * push;
          b.pos.x += nx * push;
          b.pos.z += nz * push;
        }
      }
    }
  }

  private updateFinisher(dt: number) {
    this.finisherTimer += dt;
    const attacker = this.player.state === 'finisherExec' ? this.player : this.enemy;
    const victim = attacker === this.player ? this.enemy : this.player;

    attacker.stateTimer = this.finisherTimer;
    victim.stateTimer = this.finisherTimer;
    this.syncActorTransforms();

    const totalDur = 2.95;
    const progress = Math.min(1, this.finisherTimer / totalDur);
    attacker.rig.setPose('finisherExec', progress, this.elapsed, 0, dt, attacker.id);
    victim.rig.setPose('finisherVictim', progress, this.elapsed, 0, dt, attacker.id);
    victim.rig.setHitFlash(Math.max(0, victim.hitFlash - dt * 2.5));

    const fx = Math.sin(attacker.yaw);
    const fz = Math.cos(attacker.yaw);
    const chestOrigin = victim.pos.clone().add(new THREE.Vector3(0, 1.32, 0));

    const profile = FIGHTER_ROSTER[attacker.id];
    const accentNum = this.getAccentNum(attacker.id);
    const fType = profile.finisherType;

    // Trigger character-specific elemental/serpent/cyclone/beam windup power before lethal strike
    if (this.finisherTimer >= 0.16 && !this.finisherWindupFired) {
      this.finisherWindupFired = true;
      this.vfx.spawnFinisherPowerEffect(attacker.id, attacker.pos, victim.pos, fx, 'windup');
      this.elementalVfx.spawnOutburst(attacker.id, victim.pos, 2.8);
      this.elementalVfx.spawnSlashArc(attacker.id, attacker.pos, attacker.yaw, true);
    }

    if (fType === 'heart') {
      if (this.finisherTimer >= 0.72 && !attacker.hitConfirmed) {
        attacker.hitConfirmed = true;
        victim.hp = 0;
        victim.hitFlash = 1.0;
        this.audio.playHeartRip();
        this.vfx.spawnFinisherPowerEffect(attacker.id, attacker.pos, victim.pos, fx, 'impact');
        this.elementalVfx.spawnOutburst(attacker.id, victim.pos, 3.6);
        this.vfx.spawnBloodImpact(chestOrigin, -fx, -fz, true);
        this.vfx.spawnGoreGibs(chestOrigin, 36);
        this.shakeIntensity = 1.15;
        this.hitstopTimer = 0.12;
        this.bannerText = 'BRUTAL HEART RIP';
        this.bannerSubtext = profile.finisherName;
        this.spawnCallout('HEART RIPPED OUT!', victim.pos, profile.accentHex, 1.55);
      }
      if (attacker.hitConfirmed) {
        attacker.rig.setBrutalityEffect('holdHeart', progress, this.elapsed);
        victim.rig.setBrutalityEffect('victimHeartless', progress, this.elapsed);
        if (this.finisherTimer < 2.55 && Math.random() < 0.88) {
          this.vfx.spawnBloodFountain(chestOrigin, 16);
        }
      }
    } else if (fType === 'split') {
      const waistOrigin = victim.pos.clone().add(new THREE.Vector3(0, 1.02, 0));
      if (this.finisherTimer >= 1.05 && !attacker.hitConfirmed) {
        attacker.hitConfirmed = true;
        victim.hp = 0;
        victim.hitFlash = 1.0;
        this.audio.playSever();
        this.vfx.spawnFinisherPowerEffect(attacker.id, attacker.pos, victim.pos, fx, 'impact');
        this.elementalVfx.spawnOutburst(attacker.id, victim.pos, 3.8);
        this.elementalVfx.spawnSlashArc(attacker.id, victim.pos, attacker.yaw, true);
        this.vfx.spawnBloodImpact(waistOrigin, fx, fz, true);
        this.vfx.spawnGoreGibs(waistOrigin, 42);
        this.vfx.spawnSlashArc(waistOrigin, attacker.yaw, Math.PI * 0.48, accentNum, 1.35, 4.2, 0.5);
        this.shakeIntensity = 1.25;
        this.hitstopTimer = 0.14;
        this.bannerText = 'FATAL BISECTION';
        this.bannerSubtext = profile.finisherName;
        this.spawnCallout('SPLIT IN HALF!', victim.pos, profile.accentHex, 1.6);
      }
      if (attacker.hitConfirmed) {
        const splitP = Math.min(1, (this.finisherTimer - 1.05) / 0.9);
        victim.rig.setBrutalityEffect('victimSplit', splitP, this.elapsed);
        if (this.finisherTimer < 2.65 && Math.random() < 0.92) {
          this.vfx.spawnBloodFountain(waistOrigin, 18);
        }
      }
    } else if (fType === 'shatter') {
      if (this.finisherTimer >= 0.32 && this.finisherTimer < 1.32) {
        const freezeP = Math.min(1, (this.finisherTimer - 0.32) / 0.55);
        victim.rig.setBrutalityEffect('victimFrozen', freezeP, this.elapsed);
      }
      if (this.finisherTimer >= 1.32 && !attacker.hitConfirmed) {
        attacker.hitConfirmed = true;
        victim.hp = 0;
        this.audio.playShatter();
        this.vfx.spawnFinisherPowerEffect(attacker.id, attacker.pos, victim.pos, fx, 'impact');
        this.elementalVfx.spawnOutburst(attacker.id, victim.pos, 4.0);
        this.vfx.spawnGoreGibs(chestOrigin, 40);
        this.vfx.spawnSlashArc(chestOrigin, attacker.yaw, 0.1, accentNum, 1.25, 4.6, 0.5);
        this.shakeIntensity = 1.2;
        this.hitstopTimer = 0.12;
        this.bannerText = 'ABSOLUTE SHATTER';
        this.bannerSubtext = profile.finisherName;
        this.spawnCallout('SHATTERED TO PIECES!', victim.pos, profile.accentHex, 1.6);
      }
      if (attacker.hitConfirmed) {
        victim.rig.setBrutalityEffect('victimShattered', 1, this.elapsed);
      }
    } else {
      const neckPos = victim.pos.clone().add(new THREE.Vector3(0, 1.65, 0));
      if (this.finisherTimer >= 0.88 && !attacker.hitConfirmed) {
        attacker.hitConfirmed = true;
        victim.hp = 0;
        victim.hitFlash = 1.0;
        this.audio.playSever();
        this.vfx.spawnFinisherPowerEffect(attacker.id, attacker.pos, victim.pos, fx, 'impact');
        this.elementalVfx.spawnOutburst(attacker.id, victim.pos, 3.8);
        this.elementalVfx.spawnSlashArc(attacker.id, victim.pos, attacker.yaw, true);
        this.vfx.spawnBloodImpact(neckPos, fx, fz, true);
        this.vfx.spawnGoreGibs(neckPos, 38);
        this.vfx.spawnSlashArc(neckPos, attacker.yaw, 0.08, accentNum, 1.2, 3.8, 0.45);
        this.shakeIntensity = 1.15;
        this.hitstopTimer = 0.12;
        this.bannerText = 'DECAPITATION';
        this.bannerSubtext = profile.finisherName;
        this.spawnCallout('HEAD SEVERED!', victim.pos, profile.accentHex, 1.6);
      }
      if (attacker.hitConfirmed) {
        if (this.finisherTimer >= 1.12 && !this.headGrabbed) {
          this.headGrabbed = true;
          attacker.rig.attachSeveredHead(victim.rig.bones.head);
          this.audio.playHeartRip();
        }
        const decapP = Math.min(1, (this.finisherTimer - 0.88) / 0.24);
        victim.rig.setBrutalityEffect('victimDecap', decapP, this.elapsed);
        if (this.finisherTimer < 2.55 && Math.random() < 0.82) {
          this.vfx.spawnBloodFountain(victim.pos.clone().add(new THREE.Vector3(0, 1.45, 0)), 9);
        }
      }
    }

    if (this.finisherTimer >= totalDur) {
      this.endRound(attacker.isPlayer ? 'player' : 'enemy', 'K.O.');
    }
  }

  private endRound(winner: 'player' | 'enemy', reason: string) {
    this.beamClashActive = false;
    this.elementalVfx.stopClashBeams();
    this.vfx.stopClashGroundCrack();
    const loser = winner === 'player' ? this.enemy : this.player;
    if (winner === 'player') {
      this.playerRounds += 1;
      this.enterState(this.player, 'victory', 999);
      this.enterState(this.enemy, 'defeat', 2.4);
    } else {
      this.enemyRounds += 1;
      this.enterState(this.enemy, 'victory', 999);
      this.enterState(this.player, 'defeat', 2.4);
    }

    // Sequential audio: play loser death cry followed by winner character-specific victory declaration
    voiceManager.queueVoice(loser.id, 'death', 8);
    voiceManager.queueVoice(winner === 'player' ? this.player.id : this.enemy.id, 'victory', 7);

    // Pure white Retre spirit butterflies fly INWARD onto EVERY defeated warrior!
    this.vfx.spawnButterflies(
      loser.pos.clone().add(new THREE.Vector3(0, 0.35, 0)),
      0xffffff,
      28,
    );

    const winnerName = winner === 'player' ? FIGHTER_ROSTER[this.player.id].name : FIGHTER_ROSTER[this.enemy.id].name;

    if (this.playerRounds >= 2 || this.enemyRounds >= 2) {
      this.phase = 'matchOver';
      this.matchWinner = winner;
      this.matchOverElapsed = 0;
      this.bannerText = winner === 'player' ? 'VICTORY' : 'DEFEAT';
      this.bannerSubtext = `${winnerName} claims Encantadia`;
      this.bannerTimer = 999;
    } else {
      this.phase = 'roundOver';
      this.bannerText = reason;
      this.bannerSubtext = `${winnerName} wins Round ${this.round}`;
      this.bannerTimer = 2.6;
    }

    this.audio.playGong();
    this.emitSyncSnapshot(true);
    this.pushHud(true);
  }

  private updatePostRound(dt: number) {
    this.player.stateTimer += dt;
    this.enemy.stateTimer += dt;
    this.player.rig.setPose(
      this.player.state,
      Math.min(1, this.player.stateTimer / 1.4),
      this.elapsed,
      0,
      dt,
    );
    this.enemy.rig.setPose(
      this.enemy.state,
      Math.min(1, this.enemy.stateTimer / 1.4),
      this.elapsed,
      0,
      dt,
    );

    const loser = this.player.state === 'defeat' ? this.player : this.enemy;
    if (this.phase === 'roundOver') {
      if (Math.random() < 0.08) {
        this.vfx.spawnButterflies(loser.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xffffff, 2);
      }
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.round += 1;
        this.beginRound();
      }
    } else if (this.phase === 'matchOver') {
      this.matchOverElapsed += dt;
      if (this.matchOverElapsed < 4.5 && Math.random() < 0.08) {
        this.vfx.spawnButterflies(loser.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xffffff, 2);
      }
    }
  }

  private updateCamera(dt: number) {
    if (this.phase === 'title') {
      if (this.pickerShowcase) {
        const floatY = Math.sin(this.elapsed * 0.68) * 0.028;
        const floatX = Math.sin(this.elapsed * 0.34) * 0.045;
        _camTargetPos.set(floatX, 1.56 + floatY, 4.92);
        _camTargetLook.set(0, 0.84, 0.25);
      } else {
        const sway = Math.sin(this.elapsed * 0.4) * 0.65;
        _camTargetPos.set(sway, 1.95 + Math.sin(this.elapsed * 0.5) * 0.1, 5.75);
        _camTargetLook.set(0, 1.15, 0);
      }
    } else if (this.phase === 'roundIntro') {
      const ip = THREE.MathUtils.clamp(1 - this.bannerTimer / 2.4, 0, 1);
      const midX = (this.player.pos.x + this.enemy.pos.x) * 0.5;
      const sweepX = Math.sin(ip * Math.PI) * 1.1;
      const zoomZ = ip < 0.52 ? THREE.MathUtils.lerp(4.75, 4.35, ip / 0.52) : THREE.MathUtils.lerp(4.35, 6.2, (ip - 0.52) / 0.48);
      const camY = ip < 0.52 ? 1.62 : THREE.MathUtils.lerp(1.62, 1.98, (ip - 0.52) / 0.48);
      _camTargetPos.set(midX + sweepX, camY, zoomZ);
      _camTargetLook.set(midX, 1.24, 0);
    } else if (this.phase === 'finishHim') {
      const midX = (this.player.pos.x + this.enemy.pos.x) * 0.5;
      _camTargetPos.set(midX * 0.85, 1.85, 4.6);
      _camTargetLook.set(midX, 1.12, 0);
    } else if (this.phase === 'finisher') {
      const attacker = this.player.state === 'finisherExec' ? this.player : this.enemy;
      const victim = attacker === this.player ? this.enemy : this.player;
      const t = this.finisherTimer;
      const midX = (attacker.pos.x + victim.pos.x) * 0.5;
      const midZ = (attacker.pos.z + victim.pos.z) * 0.5;
      const progress = Math.min(1, t / 2.95);
      const orbit = 0.32 + t * 0.44;
      // Expansive cinematic sweep capturing both fighters and the grand arena scale
      const sweepRadius = 6.8 + Math.sin(progress * Math.PI) * 1.35;
      const craneY = 2.4 + Math.sin(t * 0.6) * 0.38;

      _camTargetPos.set(
        midX + Math.sin(orbit) * sweepRadius,
        craneY,
        midZ + Math.cos(orbit) * (sweepRadius * 0.95),
      );
      _camTargetLook.set(midX, 1.25, midZ);
    } else if (this.phase === 'matchOver') {
      // 5s cinematic victory orbit before Rematch / Home modal appears
      const victor = this.matchWinner === 'player' ? this.player : this.enemy;
      const orbit = this.matchOverElapsed * 0.48;
      _camTargetPos.set(
        victor.pos.x + Math.sin(orbit + 0.25) * 3.25,
        1.35 + Math.sin(orbit * 0.8) * 0.14,
        Math.cos(orbit + 0.25) * 3.25,
      );
      _camTargetLook.set(victor.pos.x, 1.28, victor.pos.z);
    } else {
      const transformCaster =
        this.player.state === 'transform'
          ? this.player
          : this.enemy.state === 'transform'
            ? this.enemy
            : null;
      const ultCaster =
        this.player.state === 'ultimate'
          ? this.player
          : this.enemy.state === 'ultimate'
            ? this.enemy
            : null;

      if (transformCaster) {
        const tp = transformCaster.stateDuration > 0 ? transformCaster.stateTimer / transformCaster.stateDuration : 0;
        const sweepAngle = Math.sin(tp * Math.PI) * 1.05;
        const baseDist = 3.72;
        _camTargetPos.set(
          transformCaster.pos.x + Math.sin(sweepAngle) * (baseDist * 0.42),
          1.48 + Math.sin(tp * Math.PI) * 0.14,
          baseDist,
        );
        _camTargetLook.set(transformCaster.pos.x, 1.24, 0);
      } else if (ultCaster && ultCaster.stateTimer < ultCaster.stateDuration * 0.34) {
        const opp = ultCaster === this.player ? this.enemy : this.player;
        const dir = opp.pos.x >= ultCaster.pos.x ? 1 : -1;
        _camTargetPos.set(ultCaster.pos.x - dir * 0.45, 2.18, 4.25);
        _camTargetLook.set(ultCaster.pos.x + dir * 0.25, 1.58, 0);
      } else {
        const midX = (this.player.pos.x + this.enemy.pos.x) * 0.5;
        const sep = Math.abs(this.player.pos.x - this.enemy.pos.x);
        const distPullback = THREE.MathUtils.clamp(5.4 + sep * 0.72, 6.0, 9.2);

        _camTargetPos.set(midX * 0.78, 1.92 + sep * 0.06, distPullback);
        _camTargetLook.set(midX, 1.18, 0);
      }
    }

    const baseFov = 44;
    const transformCasterState =
      this.phase === 'fighting'
        ? this.player.state === 'transform'
          ? this.player
          : this.enemy.state === 'transform'
            ? this.enemy
            : null
        : null;
    const ultCasterState =
      this.phase === 'fighting'
        ? this.player.state === 'ultimate'
          ? this.player
          : this.enemy.state === 'ultimate'
            ? this.enemy
            : null
        : null;
    const transformActive = transformCasterState !== null;
    const ultWindup =
      ultCasterState !== null && ultCasterState.stateTimer < ultCasterState.stateDuration * 0.34;
    const ultRelease =
      ultCasterState !== null && ultCasterState.stateTimer >= ultCasterState.stateDuration * 0.34;
    const impactSurge =
      this.phase === 'fighting' &&
      (this.player.state === 'beam' ||
        this.player.state === 'outburst' ||
        this.enemy.state === 'beam' ||
        this.enemy.state === 'outburst');

    // Dynamic FOV + subtle Dolly Zoom (inverse tangent distance compensation along look axis)
    // keeps the caster locked at cinematic framing while the background warps in depth.
    let finisherFov = 55;
    let dollyRefFov = baseFov;
    let dollyStrength = 0;

    if (this.phase === 'finisher') {
      dollyRefFov = 55;
      const fp = Math.min(1, this.finisherTimer / 2.95);
      if (fp < 0.36) {
        finisherFov = THREE.MathUtils.lerp(56, 47.5, fp / 0.36);
      } else if (fp < 0.65) {
        finisherFov = 47.5 + Math.sin(((fp - 0.36) / 0.29) * Math.PI) * 1.5;
      } else {
        finisherFov = THREE.MathUtils.lerp(48.5, 59, (fp - 0.65) / 0.35);
      }
      dollyStrength = 0.72;
    }

    let cinematicFov = baseFov;
    if (transformCasterState) {
      const tp =
        transformCasterState.stateDuration > 0
          ? THREE.MathUtils.clamp(transformCasterState.stateTimer / transformCasterState.stateDuration, 0, 1)
          : 0;
      const dollyWave = Math.sin(tp * Math.PI);
      cinematicFov = baseFov - dollyWave * 8.0; // Compresses background inward at transformation peak
      dollyStrength = 0.88;
    } else if (ultWindup && ultCasterState) {
      const windupDur = Math.max(0.01, ultCasterState.stateDuration * 0.34);
      const up = THREE.MathUtils.clamp(ultCasterState.stateTimer / windupDur, 0, 1);
      cinematicFov = THREE.MathUtils.lerp(baseFov, 35.5, Math.sin(up * Math.PI * 0.5));
      dollyStrength = 0.9;
    } else if (ultRelease && ultCasterState) {
      const windupDur = ultCasterState.stateDuration * 0.34;
      const remDur = Math.max(0.01, ultCasterState.stateDuration - windupDur);
      const rp = THREE.MathUtils.clamp((ultCasterState.stateTimer - windupDur) / remDur, 0, 1);
      const surgeWave = Math.sin(Math.pow(rp, 0.65) * Math.PI);
      cinematicFov = baseFov + surgeWave * 6.5; // Expands spatial depth outward as ultimate unleashes
      dollyStrength = 0.85;
    } else if (impactSurge) {
      const clashDisparity = this.beamClashActive ? Math.abs(this.beamClashBalance - 0.5) * 2 : 0;
      cinematicFov = 49.5 + clashDisparity * 2.0;
      dollyStrength = 0.82;
    }

    const targetFov = (this.phase === 'finisher' ? finisherFov : cinematicFov) + this.fovPunch;

    if (dollyStrength > 0.001) {
      const refHalfTan = Math.tan(THREE.MathUtils.degToRad(dollyRefFov * 0.5));
      const targetHalfTan = Math.tan(THREE.MathUtils.degToRad(targetFov * 0.5));
      const idealScale = THREE.MathUtils.clamp(refHalfTan / Math.max(0.05, targetHalfTan), 0.82, 1.32);
      const dollyScale = THREE.MathUtils.lerp(1, idealScale, dollyStrength);
      _vecA.subVectors(_camTargetPos, _camTargetLook).multiplyScalar(dollyScale);
      _camTargetPos.copy(_camTargetLook).add(_vecA);
      _camTargetPos.y = Math.max(1.12, _camTargetPos.y);
    }

    // Dynamic cinematic pan speed: smooth movie-grade dampening without erratic limb-tracking jerks
    const finisherPanSpeed =
      this.phase === 'finisher'
        ? THREE.MathUtils.lerp(4.8, 6.4, Math.min(1, this.finisherTimer / 1.6))
        : 6.2;

    const camLambda =
      this.phase === 'finisher'
        ? finisherPanSpeed
        : transformActive
          ? 8.5
          : ultWindup
            ? 9.5
            : this.phase === 'finishHim'
              ? 8.5
              : this.phase === 'matchOver'
                ? 3.8
                : 6.2;
    const fovLambda = dollyStrength > 0.001 ? camLambda : 7.5;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, fovLambda, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, camLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, camLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, camLambda, dt);

    let shakeRoll = 0;
    if (this.shakeIntensity > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.z += (Math.random() - 0.5) * this.shakeIntensity * 0.35;
      shakeRoll = (Math.random() - 0.5) * this.shakeIntensity * 0.032;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    }

    this.camera.lookAt(_camTargetLook);
    if (shakeRoll !== 0) {
      this.camera.rotation.z += shakeRoll;
    }
  }

  private updateCallouts(dt: number) {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.age += dt;
      c.worldPos.y += c.velY * dt;
      c.velY *= 0.94;
      if (c.age >= c.life) {
        this.callouts.splice(i, 1);
      }
    }
  }

  private pushHud(force: boolean) {
    if (!force && this.elapsed - this.lastHudPush < 0.068) return;
    this.lastHudPush = this.elapsed;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const projected: FloatingCallout[] = [];
    for (const c of this.callouts) {
      _vecA.copy(c.worldPos).project(this.camera);
      if (_vecA.z > 1) continue;
      projected.push({
        id: c.id,
        text: c.text,
        x: ((_vecA.x + 1) / 2) * w,
        y: ((-_vecA.y + 1) / 2) * h,
        color: c.color,
        scale: c.scale,
        opacity: Math.max(0, 1 - Math.pow(c.age / c.life, 2)),
      });
    }

    const finisherReady = this.getCanExecute(this.player, this.enemy);

    this.onHudUpdate({
      phase: this.phase,
      round: this.round,
      roundTimer: Math.ceil(this.roundTimer),
      playerRounds: this.playerRounds,
      enemyRounds: this.enemyRounds,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      matchWinner: this.matchWinner,
      matchOverMenuReady: this.phase === 'matchOver' && this.matchOverElapsed >= 5.0,
      matchOverCountdown: Math.max(0, Math.ceil(5.0 - this.matchOverElapsed)),
      finisherReady,
      arenaId: this.activeArenaId,
      player: {
        id: this.player.id,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        energy: Math.floor(this.player.energy),
        maxEnergy: this.player.maxEnergy,
        revenge: Math.floor(this.player.revenge),
        guardMeter: Math.round(this.player.guardMeter),
        guardBroken: this.player.state === 'dizzy',
        comboCount: this.player.comboCount,
        state: this.player.state,
        canExecute: finisherReady,
        isStunned: this.player.state === 'hitstun' || this.player.state === 'knockdown' || this.player.state === 'dizzy',
        isTransformed: this.player.isTransformed,
        transformCooldown: this.player.transformCooldown,
        abilityCooldowns: [...this.player.abilityCooldowns] as [number, number, number, number, number],
        matchStats: { ...this.player.stats },
      },
      enemy: {
        id: this.enemy.id,
        hp: Math.ceil(this.enemy.hp),
        maxHp: this.enemy.maxHp,
        energy: Math.floor(this.enemy.energy),
        maxEnergy: this.enemy.maxEnergy,
        revenge: Math.floor(this.enemy.revenge),
        guardMeter: Math.round(this.enemy.guardMeter),
        guardBroken: this.enemy.state === 'dizzy',
        comboCount: this.enemy.comboCount,
        state: this.enemy.state,
        canExecute: this.getCanExecute(this.enemy, this.player),
        isStunned: this.enemy.state === 'hitstun' || this.enemy.state === 'knockdown' || this.enemy.state === 'dizzy',
        isTransformed: this.enemy.isTransformed,
        transformCooldown: this.enemy.transformCooldown,
        abilityCooldowns: [...this.enemy.abilityCooldowns] as [number, number, number, number, number],
        matchStats: { ...this.enemy.stats },
      },
      mode: this.matchMode,
      playerAlly: this.playerAlly
        ? {
            id: this.playerAlly.id,
            hp: Math.ceil(this.playerAlly.hp),
            maxHp: this.playerAlly.maxHp,
            energy: Math.floor(this.playerAlly.energy),
            maxEnergy: this.playerAlly.maxEnergy,
            revenge: Math.floor(this.playerAlly.revenge),
            guardMeter: Math.round(this.playerAlly.guardMeter),
            comboCount: this.playerAlly.comboCount,
            state: this.playerAlly.state,
            canExecute: false,
            isStunned:
              this.playerAlly.state === 'hitstun' ||
              this.playerAlly.state === 'knockdown' ||
              this.playerAlly.state === 'dizzy',
            isTransformed: this.playerAlly.isTransformed,
            transformCooldown: this.playerAlly.transformCooldown,
            abilityCooldowns: [...this.playerAlly.abilityCooldowns] as [
              number,
              number,
              number,
              number,
              number,
            ],
          }
        : null,
      enemyAlly: this.enemyAlly
        ? {
            id: this.enemyAlly.id,
            hp: Math.ceil(this.enemyAlly.hp),
            maxHp: this.enemyAlly.maxHp,
            energy: Math.floor(this.enemyAlly.energy),
            maxEnergy: this.enemyAlly.maxEnergy,
            revenge: Math.floor(this.enemyAlly.revenge),
            guardMeter: Math.round(this.enemyAlly.guardMeter),
            comboCount: this.enemyAlly.comboCount,
            state: this.enemyAlly.state,
            canExecute: false,
            isStunned:
              this.enemyAlly.state === 'hitstun' ||
              this.enemyAlly.state === 'knockdown' ||
              this.enemyAlly.state === 'dizzy',
            isTransformed: this.enemyAlly.isTransformed,
            transformCooldown: this.enemyAlly.transformCooldown,
            abilityCooldowns: [...this.enemyAlly.abilityCooldowns] as [
              number,
              number,
              number,
              number,
              number,
            ],
          }
        : null,
      callouts: projected,
      comboFlash: this.comboFlash,
      beamClash: this.beamClashActive
        ? {
            active: true,
            balance: this.beamClashBalance,
            playerTaps: this.beamClashPlayerTaps,
            enemyTaps: this.beamClashEnemyTaps,
            timeLeft: Math.max(0, this.beamClashMaxDuration - this.beamClashTimer),
            maxDuration: this.beamClashMaxDuration,
          }
        : undefined,
    });
  }

  private startBeamClash() {
    this.beamClashActive = true;
    this.beamClashTriggered = true;
    this.beamClashBalance = 0.5;
    this.beamClashTimer = 0;
    this.beamClashPlayerTaps = 0;
    this.beamClashEnemyTaps = 0;
    this.beamClashAiTapTimer = 0.24;
    this.beamClashSparkTimer = 0;

    // Ensure enough horizontal separation so both beams clearly collide across center stage
    const sep = Math.abs(this.player.pos.x - this.enemy.pos.x);
    if (sep < 3.4) {
      const center = (this.player.pos.x + this.enemy.pos.x) * 0.5;
      const pLeft = this.player.pos.x <= this.enemy.pos.x;
      this.player.pos.x = THREE.MathUtils.clamp(center + (pLeft ? -1.85 : 1.85), -ARENA_PLAYABLE_RADIUS, ARENA_PLAYABLE_RADIUS);
      this.enemy.pos.x = THREE.MathUtils.clamp(center + (pLeft ? 1.85 : -1.85), -ARENA_PLAYABLE_RADIUS, ARENA_PLAYABLE_RADIUS);
    }

    this.faceTarget(this.player, this.enemy);
    this.faceTarget(this.enemy, this.player);
    this.player.vel.set(0, 0, 0);
    this.enemy.vel.set(0, 0, 0);
    this.player.stateDuration = 5.5;
    this.enemy.stateDuration = 5.5;
    this.player.stateTimer = 0.16;
    this.enemy.stateTimer = 0.16;
    this.player.vfxFired = true;
    this.enemy.vfxFired = true;

    if (this.matchMode === '2v2' && this.playerAlly && this.enemyAlly) {
      this.playerAlly.pos.set(this.player.pos.x - 0.75, groundHeightAt(this.player.pos.x - 0.75, -0.9), -0.9);
      this.faceTarget(this.playerAlly, this.enemy);
      this.playerAlly.vel.set(0, 0, 0);
      this.playerAlly.stateDuration = 5.5;
      this.playerAlly.stateTimer = 0.16;
      this.playerAlly.state = 'beam';
      this.playerAlly.vfxFired = true;

      this.enemyAlly.pos.set(this.enemy.pos.x + 0.75, groundHeightAt(this.enemy.pos.x + 0.75, 0.9), 0.9);
      this.faceTarget(this.enemyAlly, this.player);
      this.enemyAlly.vel.set(0, 0, 0);
      this.enemyAlly.stateDuration = 5.5;
      this.enemyAlly.stateTimer = 0.16;
      this.enemyAlly.state = 'beam';
      this.enemyAlly.vfxFired = true;
    }

    this.elementalVfx.startClashBeams(this.player.id, this.enemy.id);

    const mid = new THREE.Vector3(
      (this.player.pos.x + this.enemy.pos.x) * 0.5,
      1.35,
      (this.player.pos.z + this.enemy.pos.z) * 0.5,
    );
    this.vfx.spawnFightBeamClash(mid, this.player.id, this.enemy.id, this.getAccentNum(this.player.id), this.getAccentNum(this.enemy.id));
    this.vfx.spawnGroundCrack(mid, this.getAccentNum(this.player.id), 0.78, 2.2);
    this.vfx.updateClashGroundCrack(mid, 0xfacc15, 0.12, 0.016);
    this.audio.playBeam();
    this.audio.playOutburst();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.72);
    this.arenaIntensityBoost = 0.50;
    this.spawnCallout('BEAM FIGHT!', mid.clone().add(new THREE.Vector3(0, 1.15, 0)), '#facc15', 1.05);
    this.pushHud(true);
  }

  private handleBeamTap(actor: FighterActor) {
    if (!this.beamClashActive) return;
    const step = actor.isTransformed ? 0.068 : 0.056;
    if (actor === this.player) {
      this.beamClashPlayerTaps += 1;
      this.beamClashBalance = THREE.MathUtils.clamp(this.beamClashBalance + step, 0, 1);
    } else {
      this.beamClashEnemyTaps += 1;
      this.beamClashBalance = THREE.MathUtils.clamp(this.beamClashBalance - step, 0, 1);
    }

    const pDir = this.enemy.pos.x >= this.player.pos.x ? 1 : -1;
    const pOrigin = this.getHandOrigin(this.player, pDir);
    const eOrigin = this.getHandOrigin(this.enemy, -pDir);
    const clashPos = new THREE.Vector3().lerpVectors(pOrigin, eOrigin, THREE.MathUtils.clamp(this.beamClashBalance, 0.06, 0.94));
    const disparity = Math.abs(this.beamClashBalance - 0.5) * 2;
    this.vfx.spawnBurst(clashPos, this.getAccentNum(actor.id), 6, 7.2, 2, 0.95);
    this.audio.playSwing(false);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.20 + disparity * 0.26);
    this.pushHud(true);
  }

  private updateBeamClash(dt: number) {
    this.beamClashTimer += dt;
    this.faceTarget(this.player, this.enemy);
    this.faceTarget(this.enemy, this.player);
    this.player.vel.set(0, 0, 0);
    this.enemy.vel.set(0, 0, 0);

    const pDir = this.enemy.pos.x >= this.player.pos.x ? 1 : -1;
    const pOrigin = this.getHandOrigin(this.player, pDir);
    const eOrigin = this.getHandOrigin(this.enemy, -pDir);
    const clashPos = this.elementalVfx.updateClashBeams(pOrigin, eOrigin, this.beamClashBalance, this.elapsed, dt);

    const disparity = Math.abs(this.beamClashBalance - 0.5) * 2;
    const dominant = this.beamClashBalance >= 0.5 ? this.player : this.enemy;
    const domColor = this.getAccentNum(dominant.id);

    // Continuous screen-shake & animated ground-crack fissure scaled directly to beam power disparity
    const struggleShake = 0.09 + disparity * 0.44 + Math.abs(Math.sin(this.elapsed * 34)) * (0.04 + disparity * 0.08);
    this.shakeIntensity = Math.max(this.shakeIntensity, struggleShake);
    this.vfx.updateClashGroundCrack(clashPos, domColor, disparity, dt);

    // Dynamic real-time duel illumination pulsating at clash point
    this.triggerCombatLight(clashPos, domColor, 7.5 + disparity * 3.8, 12.5, 0.12);

    // Offline AI taps at difficulty-tuned speed so faster player tapping reliably wins!
    if (this.networkRole === 'offline') {
      this.beamClashAiTapTimer -= dt;
      if (this.beamClashAiTapTimer <= 0) {
        const baseInterval =
          this.difficulty === 'acolyte' ? 0.30 : this.difficulty === 'abyssal' ? 0.155 : 0.21;
        this.beamClashAiTapTimer = baseInterval + Math.random() * 0.06;
        this.handleBeamTap(this.enemy);
      }
    }

    this.beamClashSparkTimer += dt;
    if (this.beamClashSparkTimer >= 0.09) {
      this.beamClashSparkTimer = 0;
      const pColor = this.getAccentNum(this.player.id);
      const eColor = this.getAccentNum(this.enemy.id);
      this.vfx.spawnBurst(clashPos, pColor, 7, 7.4, 3, 1.1);
      this.vfx.spawnBurst(clashPos, eColor, 7, 7.4, 3, 1.1);
      this.vfx.spawnCharacterSignatureVfx(dominant.id, clashPos, dominant === this.player ? pDir : -pDir, true, 'impact');
      if (disparity > 0.22) {
        this.vfx.spawnGroundCrack(clashPos, domColor, 0.42 + disparity * 0.68, 1.85);
      }
      const floorPos = new THREE.Vector3(clashPos.x, groundHeightAt(clashPos.x, clashPos.z) + 0.08, clashPos.z);
      this.vfx.spawnBurst(floorPos, 0x57534e, Math.round(3 + disparity * 5), 4.6 + disparity * 3.2, 18, 0.9);
      // Kinetic foot dust kicked up from intense bracing
      this.vfx.spawnLandingDust(this.player.pos, pColor);
      this.vfx.spawnLandingDust(this.enemy.pos, eColor);
      this.arenaIntensityBoost = 0.52;
    }

    if (this.networkRole !== 'p2') {
      if (
        this.beamClashBalance >= 0.94 ||
        this.beamClashBalance <= 0.06 ||
        this.beamClashTimer >= this.beamClashMaxDuration
      ) {
        this.resolveBeamClash();
      }
    }
  }

  private spawnFollowEffect(
    fighterId: FighterId,
    pos: THREE.Vector3,
    dirX: number,
    target: FighterActor | null,
    duration = 1.4,
  ) {
    const supported =
      fighterId === 'pirena' ||
      fighterId === 'alipato' ||
      fighterId === 'arde' ||
      fighterId === 'lavanea' ||
      fighterId === 'mira' ||
      fighterId === 'alena' ||
      fighterId === 'agua' ||
      fighterId === 'celebes' ||
      fighterId === 'amihan' ||
      fighterId === 'avilan' ||
      fighterId === 'erenea' ||
      fighterId === 'lira' ||
      fighterId === 'danaya' ||
      fighterId === 'sari_a' ||
      fighterId === 'harahem';
    if (!supported) return;

    if (this.followEffects.length >= 8) {
      this.followEffects.shift();
    }
    this.followEffects.push({
      fighterId,
      target,
      pos: pos.clone(),
      dirX,
      remaining: duration,
      tickTimer: 0,
    });
  }

  private updateFollowEffects(dt: number) {
    for (let i = this.followEffects.length - 1; i >= 0; i--) {
      const fx = this.followEffects[i];
      fx.remaining -= dt;
      if (fx.remaining <= 0) {
        this.followEffects.splice(i, 1);
        continue;
      }

      if (fx.target) {
        fx.pos.set(fx.target.pos.x, fx.target.pos.y + fx.target.airY + 1.0, fx.target.pos.z);
      } else {
        fx.pos.x += fx.dirX * 3.4 * dt;
      }

      fx.tickTimer -= dt;
      if (fx.tickTimer <= 0) {
        fx.tickTimer = 0.11;
        this.vfx.spawnElementalFollowPulse(fx.fighterId, fx.pos, fx.dirX);
      }
    }
  }

  private resolveBeamClash() {
    if (!this.beamClashActive) return;
    this.beamClashActive = false;
    this.elementalVfx.stopClashBeams();
    this.vfx.stopClashGroundCrack();

    const winner = this.beamClashBalance >= 0.5 ? this.player : this.enemy;
    const loser = winner === this.player ? this.enemy : this.player;
    const dirX = loser.pos.x >= winner.pos.x ? 1 : -1;
    const dominance = Math.abs(this.beamClashBalance - 0.5) * 2;
    const dmg = Math.round(14 + dominance * 8);

    const winOrigin = this.getHandOrigin(winner, dirX);
    const winElement = ELEMENT_OF_FIGHTER[winner.id];
    const winColor =
      winElement === 'water'
        ? 0x2dd4bf
        : winElement === 'fire'
          ? 0xf97316
          : winElement === 'air'
            ? 0x38bdf8
            : winElement === 'earth'
              ? 0xd97706
              : winner.id === 'gargan'
                ? 0x4c1d95
                : winner.id === 'avria'
                  ? 0x6b21a8
                  : winner.id === 'cassiopea'
                    ? 0xc084fc
                    : winner.id === 'ether'
                      ? 0xa3e635
                      : this.getAccentNum(winner.id);

    // Winner's beam blasts from their hand straight through the losing fighter!
    this.elementalVfx.spawnBeam(winner.id, winOrigin, dirX, 7.6, true);
    this.vfx.spawnBeam(winOrigin, dirX, winColor, 7.6, 1.05, winElement);

    const hitPos = loser.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
    this.vfx.spawnCharacterSignatureVfx(winner.id, hitPos, dirX, true, 'ult');
    this.vfx.spawnGroundCrack(loser.pos, winColor, 0.95 + dominance * 0.35, 3.0);
    this.elementalVfx.spawnOutburst(winner.id, hitPos, 3.8);
    this.elementalVfx.spawnImpactPulse(winner.id, hitPos, true);
    this.spawnFollowEffect(winner.id, hitPos, dirX, loser, 1.65);
    this.audio.playBeam();
    this.audio.playOutburst();
    this.audio.playElementalSound(winner.id, true, 'beam');
    this.audio.playHit(true);

    winner.state = 'idle';
    winner.hitConfirmed = true;
    loser.hitConfirmed = true;

    this.applyDirectImpact(winner, loser, dmg, dirX, 0, 11.5, true);
    this.hitstopTimer = 0.10;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.95 + dominance * 0.35);
    this.arenaIntensityBoost = 0.38;

    this.spawnCallout(`${FIGHTER_ROSTER[winner.id].name.toUpperCase()} WINS BEAM!`, hitPos, '#facc15', 1.48);
    this.pushHud(true);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);

    this.playerRig?.dispose();
    this.enemyRig?.dispose();
    this.playerAllyRig?.dispose();
    this.enemyAllyRig?.dispose();
    this.arena.dispose();
    this.vfx.dispose();
    this.elementalVfx?.dispose();
    this.uniqueSkills?.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
