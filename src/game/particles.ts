import * as THREE from 'three';
import { groundHeightAt } from './arena';
import { ELEMENT_OF_FIGHTER, ElementKind, FighterId, hasSanggreMagicCircle } from './types';

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  gravity: number;
  color: THREE.Color;
  floating: boolean;
  floatSeed: number;
  drag: number;
}

interface SlashRingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
}

interface BloodDecalSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
}

interface EnergyWaveSlot {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  spearMesh: THREE.Mesh;
  crescentMesh: THREE.Mesh;
  halo1: THREE.Mesh;
  halo2: THREE.Mesh;
  mote1: THREE.Mesh;
  mote2: THREE.Mesh;
  mote3: THREE.Mesh;
  mote4: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  mote3Mat: THREE.MeshBasicMaterial;
  mote4Mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  gravity: number;
  groundHug: boolean;
  crackTimer: number;
  colorHex: number;
  element: ElementKind;
  fighterId: FighterId;
}

interface EruptionSlot {
  group: THREE.Group;
  spireMain: THREE.Mesh;
  spireL: THREE.Mesh;
  spireR: THREE.Mesh;
  baseRing: THREE.Mesh;
  spireMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  active: boolean;
  delay: number;
  age: number;
  life: number;
  maxScale: number;
  element: ElementKind;
  origin: THREE.Vector3;
  burstFired: boolean;
}

interface BeamSlot {
  group: THREE.Group;
  shaftGroup: THREE.Group;
  muzzleMesh: THREE.Mesh;
  muzzleSeal: THREE.Mesh;
  muzzleSealInner: THREE.Mesh;
  gemGroup: THREE.Group;
  gemMat: THREE.MeshStandardMaterial;
  bezelMat: THREE.MeshStandardMaterial;
  rings: THREE.Mesh[];
  ringMats: THREE.MeshBasicMaterial[];
  shards: THREE.Mesh[];
  helixBeads: THREE.Mesh[];
  lightningLines: THREE.Line[];
  lightningPositions: Float32Array[];
  lightningMats: THREE.LineBasicMaterial[];
  lightningTimer: number;
  darkTier: 0 | 1 | 2;
  isClearWater: boolean;
  isLightPurple: boolean;
  coreMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
  sealMat: THREE.MeshBasicMaterial;
  sealInnerMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  length: number;
  radiusScale: number;
  dirX: number;
  colorHex: number;
  element: ElementKind;
}

interface OutburstSlot {
  group: THREE.Group;
  domeMesh: THREE.Mesh;
  columnMesh: THREE.Mesh;
  magicSeal: THREE.Mesh;
  ring1: THREE.Mesh;
  ring2: THREE.Mesh;
  ring3: THREE.Mesh;
  pillars: THREE.Mesh[];
  domeMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  sealMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  maxRadius: number;
  element: ElementKind;
  colorHex: number;
}

interface MagicCircleSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  maxRadius: number;
  spinSpeed: number;
  startY: number | null;
  endY: number | null;
}

interface SkyMeteorSlot {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  active: boolean;
  delay: number;
  age: number;
  life: number;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  colorHex: number;
  element: ElementKind;
  impacted: boolean;
}

interface SnakeSlot {
  group: THREE.Group;
  segments: THREE.Mesh[];
  headGroup: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  bellyMat: THREE.MeshBasicMaterial;
  active: boolean;
  mode: 'charge' | 'ambush' | 'finisher';
  delay: number;
  age: number;
  life: number;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  vel: THREE.Vector3;
  dirX: number;
  phase: number;
  baseScale: number;
}

interface VortexSlot {
  group: THREE.Group;
  rings: THREE.Mesh[];
  ringMats: THREE.MeshBasicMaterial[];
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  baseScale: number;
  element: ElementKind;
}

interface ButterflySlot {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  targetOrigin: THREE.Vector3;
  startRadius: number;
  startY: number;
  orbitSpeed: number;
  phase: number;
}

interface SmokePuffSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  gravity: number;
  scaleStart: number;
  scaleEnd: number;
  baseOpacity: number;
  rotSpeed: number;
}

interface RealMoonSlot {
  group: THREE.Group;
  sphere: THREE.Mesh;
  halo: THREE.Mesh;
  sphereMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  baseScale: number;
}

interface GroundCrackSlot {
  group: THREE.Group;
  darkMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
  darkMat: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  intensity: number;
}

const MAX_PARTICLES = 440;
const MAX_SLASH_RINGS = 18;
const MAX_DECALS = 18;
const MAX_WAVES = 22;
const MAX_ERUPTIONS = 18;
const MAX_BEAMS = 8;
const MAX_OUTBURSTS = 8;
const MAX_CIRCLES = 12;
const MAX_METEORS = 18;
const MAX_SNAKES = 14;
const MAX_VORTEXES = 8;
const MAX_BUTTERFLIES = 40;
const MAX_SMOKE_PUFFS = 52;
const MAX_MOONS = 4;
const MAX_GROUND_CRACKS = 12;

const ELEMENT_PALETTES: Record<ElementKind, { colors: number[]; gravity: number }> = {
  fire: { colors: [0xff2200, 0xff5a00, 0xff9900, 0xfef08a, 0xdc2626], gravity: -5.4 },
  ice: { colors: [0xffffff, 0xf8fafc, 0xe0f2fe, 0x7dd3fc], gravity: 2.2 },
  water: { colors: [0x0284c7, 0x06b6d4, 0x38bdf8, 0xbae6fd, 0xe0f2fe], gravity: 15.5 },
  earth: { colors: [0x78350f, 0x92400e, 0x6b4226, 0x22c55e, 0x57534e], gravity: 17.5 },
  air: { colors: [0xffffff, 0xf1f5f9, 0xe0f2fe, 0xbae6fd], gravity: -2.2 },
  prism: { colors: [0xef4444, 0x06b6d4, 0xf8fafc, 0x22c55e, 0x78350f], gravity: -1.2 },
  lunar: { colors: [0xffffff, 0xe2e8f0, 0xcbd5e1, 0x93c5fd], gravity: -1.0 },
  dark: { colors: [0x18181b, 0x27272a, 0x6b21a8, 0x9333ea, 0xc084fc], gravity: -1.8 },
  poison: { colors: [0x10b981, 0x84cc16, 0x059669, 0x34d399], gravity: -2.2 },
  divine: { colors: [0xfacc15, 0xfef08a, 0xfef9c3, 0xeab308], gravity: -2.8 },
};

const PRISM_RING_COLORS = [0xef4444, 0x06b6d4, 0xf8fafc, 0x22c55e, 0x78350f, 0xf97316];

const FIGHTER_ACCENT_NUM: Record<FighterId, number> = {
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

function createMagicCircleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 126);
  grad.addColorStop(0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.88, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 96 : 104;
    const r1 = 114;
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  const drawDiamond = (rot: number, rad: number) => {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  };
  ctx.lineWidth = 2.6;
  drawDiamond(0, 100);
  drawDiamond(Math.PI / 4, 100);

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const px = cx + Math.cos(a) * 68;
    const py = cy + Math.sin(a) * 68;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMoonTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(96, 86, 18, 128, 128, 136);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#e2e8f0');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle lunar maria & craters for realistic 3D moon silhouette
  const craters: [number, number, number, string][] = [
    [76, 88, 28, 'rgba(100,116,139,0.28)'],
    [164, 72, 22, 'rgba(100,116,139,0.24)'],
    [142, 154, 34, 'rgba(71,85,105,0.25)'],
    [88, 168, 18, 'rgba(100,116,139,0.26)'],
    [192, 134, 15, 'rgba(100,116,139,0.22)'],
    [116, 118, 14, 'rgba(148,163,184,0.32)'],
  ];
  for (const [x, y, r, color] of craters) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, r * 0.85, Math.PI * 0.85, Math.PI * 1.7);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGroundCrackTextures(): { darkTex: THREE.CanvasTexture; glowTex: THREE.CanvasTexture } {
  const size = 256;
  const darkCanvas = document.createElement('canvas');
  darkCanvas.width = size;
  darkCanvas.height = size;
  const dCtx = darkCanvas.getContext('2d')!;

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = size;
  glowCanvas.height = size;
  const gCtx = glowCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Soft charred impact crater depression
  const scorch = dCtx.createRadialGradient(cx, cy, 4, cx, cy, 118);
  scorch.addColorStop(0, 'rgba(10, 8, 12, 0.86)');
  scorch.addColorStop(0.35, 'rgba(20, 16, 22, 0.58)');
  scorch.addColorStop(0.72, 'rgba(28, 22, 20, 0.22)');
  scorch.addColorStop(1, 'rgba(0, 0, 0, 0)');
  dCtx.fillStyle = scorch;
  dCtx.beginPath();
  dCtx.arc(cx, cy, 118, 0, Math.PI * 2);
  dCtx.fill();

  // Soft glowing core crater for energy veins
  const coreGlow = gCtx.createRadialGradient(cx, cy, 2, cx, cy, 62);
  coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
  coreGlow.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
  coreGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  gCtx.fillStyle = coreGlow;
  gCtx.beginPath();
  gCtx.arc(cx, cy, 62, 0, Math.PI * 2);
  gCtx.fill();

  const prng = (seed: number) => {
    const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };

  // Draw branching jagged fissure paths on both dark fracture & glowing vein layers
  const rays = 11;
  for (let r = 0; r < rays; r++) {
    const baseAng = (r / rays) * Math.PI * 2 + (prng(r * 3 + 1) - 0.5) * 0.28;
    const maxLen = 78 + prng(r * 7 + 2) * 42;
    const segs = 7;
    let px = cx;
    let py = cy;
    let ang = baseAng;

    const pts: [number, number][] = [[px, py]];
    for (let s = 1; s <= segs; s++) {
      const step = (maxLen / segs) * (0.75 + prng(r * 19 + s) * 0.5);
      ang += (prng(r * 31 + s * 5) - 0.5) * 0.55;
      px += Math.cos(ang) * step;
      py += Math.sin(ang) * step;
      pts.push([px, py]);

      // Secondary fork cracks
      if (s === 2 || s === 4) {
        const forkSign = prng(r * 13 + s) > 0.5 ? 1 : -1;
        let fx = px;
        let fy = py;
        let fAng = ang + forkSign * (0.45 + prng(r * 23 + s) * 0.45);
        const fPts: [number, number][] = [[fx, fy]];
        for (let fs = 0; fs < 3; fs++) {
          const fStep = 10 + prng(r * 41 + s * 7 + fs) * 12;
          fAng += (prng(r * 53 + fs) - 0.5) * 0.4;
          fx += Math.cos(fAng) * fStep;
          fy += Math.sin(fAng) * fStep;
          fPts.push([fx, fy]);
        }
        for (const [ctx, lw, style] of [
          [dCtx, 4.4, 'rgba(120, 113, 108, 0.45)'],
          [dCtx, 2.4, 'rgba(6, 5, 8, 0.94)'],
          [gCtx, 2.6, 'rgba(255, 255, 255, 0.72)'],
        ] as [CanvasRenderingContext2D, number, string][]) {
          ctx.strokeStyle = style;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          fPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.stroke();
        }
      }
    }

    // Main fissure: outer stone highlight lip, deep black crack, glowing fissure core
    for (const [ctx, lw, style] of [
      [dCtx, 6.2, 'rgba(138, 128, 118, 0.42)'],
      [dCtx, 3.6, 'rgba(4, 4, 7, 0.96)'],
      [gCtx, 3.8, 'rgba(255, 255, 255, 0.88)'],
    ] as [CanvasRenderingContext2D, number, string][]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
  }

  const darkTex = new THREE.CanvasTexture(darkCanvas);
  darkTex.colorSpace = THREE.SRGBColorSpace;
  darkTex.needsUpdate = true;

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.needsUpdate = true;

  return { darkTex, glowTex };
}

export class CombatEffectsPool {
  public readonly group = new THREE.Group();
  private magicCircleTex: THREE.CanvasTexture;
  private moonTex: THREE.CanvasTexture;
  private groundCrackDarkTex: THREE.CanvasTexture;
  private groundCrackGlowTex: THREE.CanvasTexture;

  private particles: ParticleSlot[] = [];
  private instanced: THREE.InstancedMesh;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.MeshBasicMaterial;

  private slashRings: SlashRingSlot[] = [];
  private ringGeo: THREE.BufferGeometry;

  private decals: BloodDecalSlot[] = [];
  private decalGeo: THREE.BufferGeometry;

  private waves: EnergyWaveSlot[] = [];
  private waveCoreGeo: THREE.BufferGeometry;
  private waveSpearGeo: THREE.BufferGeometry;
  private waveCrescentGeo: THREE.BufferGeometry;
  private waveHaloGeo: THREE.BufferGeometry;
  private waveMoteGeo: THREE.BufferGeometry;

  private eruptions: EruptionSlot[] = [];
  private eruptionSpireGeo: THREE.BufferGeometry;
  private eruptionRingGeo: THREE.BufferGeometry;

  private beams: BeamSlot[] = [];
  private beamCoreGeo: THREE.BufferGeometry;
  private beamOuterGeo: THREE.BufferGeometry;
  private beamMuzzleGeo: THREE.BufferGeometry;
  private beamSealGeo: THREE.BufferGeometry;
  private beamGemGeo: THREE.BufferGeometry;
  private beamBezelGeo: THREE.BufferGeometry;
  private beamRingGeo: THREE.BufferGeometry;
  private beamShardGeo: THREE.BufferGeometry;
  private beamHelixGeo: THREE.BufferGeometry;

  private outbursts: OutburstSlot[] = [];
  private outburstDomeGeo: THREE.BufferGeometry;
  private outburstColumnGeo: THREE.BufferGeometry;
  private outburstRingGeo: THREE.BufferGeometry;
  private outburstPillarGeo: THREE.BufferGeometry;

  private circles: MagicCircleSlot[] = [];
  private circleGeo: THREE.BufferGeometry;

  private meteors: SkyMeteorSlot[] = [];
  private meteorCoreGeo: THREE.BufferGeometry;
  private meteorShellGeo: THREE.BufferGeometry;

  private snakes: SnakeSlot[] = [];
  private snakeSegGeo: THREE.BufferGeometry;
  private snakeHeadGeo: THREE.BufferGeometry;
  private snakeHoodGeo: THREE.BufferGeometry;
  private snakeFangGeo: THREE.BufferGeometry;
  private snakeEyeGeo: THREE.BufferGeometry;
  private snakeFangMat: THREE.MeshBasicMaterial;
  private snakeEyeMat: THREE.MeshBasicMaterial;

  private vortexes: VortexSlot[] = [];
  private vortexRingGeo: THREE.BufferGeometry;

  private butterflies: ButterflySlot[] = [];
  private butterflyWingGeo: THREE.BufferGeometry;

  private smokePuffs: SmokePuffSlot[] = [];
  private smokePuffGeo: THREE.BufferGeometry;

  private moons: RealMoonSlot[] = [];
  private moonSphereGeo: THREE.BufferGeometry;
  private moonHaloGeo: THREE.BufferGeometry;

  private groundCracks: GroundCrackSlot[] = [];
  private groundCrackGeo: THREE.BufferGeometry;
  private clashCrackGroup: THREE.Group;
  private clashCrackDarkMesh: THREE.Mesh;
  private clashCrackGlowMesh: THREE.Mesh;
  private clashCrackDarkMat: THREE.MeshBasicMaterial;
  private clashCrackGlowMat: THREE.MeshBasicMaterial;
  private clashCrackActive = false;
  private clashCrackAge = 0;

  private dummy = new THREE.Object3D();
  private _tmpPos = new THREE.Vector3();
  private _tmpPos2 = new THREE.Vector3();
  private _tmpColor = new THREE.Color(0xffffff);

  constructor() {
    this.group.name = 'COMBAT_VFX_POOL';
    this.magicCircleTex = createMagicCircleTexture();
    this.moonTex = createMoonTexture();
    const crackTex = createGroundCrackTextures();
    this.groundCrackDarkTex = crackTex.darkTex;
    this.groundCrackGlowTex = crackTex.glowTex;

    // Pooled 3D particle shards
    this.particleGeo = new THREE.OctahedronGeometry(0.072, 0);
    this.particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.instanced = new THREE.InstancedMesh(this.particleGeo, this.particleMat, MAX_PARTICLES);
    this.instanced.frustumCulled = false;
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.5,
        scale: 1,
        gravity: 14,
        color: new THREE.Color(0xbb0a1e),
        floating: false,
        floatSeed: 0,
        drag: 0,
      });
      this.instanced.setMatrixAt(i, zeroMat);
      this.instanced.setColorAt(i, new THREE.Color(0xbb0a1e));
    }
    this.instanced.instanceMatrix.needsUpdate = true;
    if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;
    this.group.add(this.instanced);

    // Pooled slash arc & shockwave rings
    this.ringGeo = new THREE.RingGeometry(0.45, 0.74, 28, 1, 0, Math.PI * 1.48);
    for (let i = 0; i < MAX_SLASH_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff3b1f,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.slashRings.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.25,
        startScale: 0.6,
        endScale: 2.2,
      });
    }

    // Pooled floor blood decals
    this.decalGeo = new THREE.CircleGeometry(0.32, 14);
    for (let i = 0; i < MAX_DECALS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x5c060f,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(this.decalGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.group.add(mesh);
      this.decals.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 8.5,
      });
    }

    // Pooled 3D Signature Wave Projectiles (Slot 1 — customizable per hero!)
    this.waveCoreGeo = new THREE.SphereGeometry(0.24, 14, 12);
    this.waveSpearGeo = new THREE.ConeGeometry(0.22, 0.76, 6);
    this.waveSpearGeo.rotateZ(-Math.PI / 2);
    this.waveCrescentGeo = new THREE.RingGeometry(0.28, 0.56, 20, 1, -Math.PI * 0.58, Math.PI * 1.16);
    this.waveHaloGeo = new THREE.TorusGeometry(0.4, 0.085, 10, 24);
    this.waveMoteGeo = new THREE.OctahedronGeometry(0.11, 0);

    for (let i = 0; i < MAX_WAVES; i++) {
      const waveGroup = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mote3Mat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mote4Mat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const coreMesh = new THREE.Mesh(this.waveCoreGeo, coreMat);
      coreMesh.scale.set(1.35, 1.0, 1.0);
      const spearMesh = new THREE.Mesh(this.waveSpearGeo, haloMat);
      spearMesh.position.x = 0.24;
      const crescentMesh = new THREE.Mesh(this.waveCrescentGeo, haloMat);
      crescentMesh.position.x = 0.12;

      const halo1 = new THREE.Mesh(this.waveHaloGeo, haloMat);
      halo1.rotation.y = Math.PI / 2;
      const halo2 = new THREE.Mesh(this.waveHaloGeo, haloMat);
      halo2.rotation.y = Math.PI / 2;
      halo2.scale.setScalar(1.32);
      halo2.position.x = -0.22;

      const mote1 = new THREE.Mesh(this.waveMoteGeo, coreMat);
      const mote2 = new THREE.Mesh(this.waveMoteGeo, haloMat);
      const mote3 = new THREE.Mesh(this.waveMoteGeo, mote3Mat);
      const mote4 = new THREE.Mesh(this.waveMoteGeo, mote4Mat);

      waveGroup.add(coreMesh, spearMesh, crescentMesh, halo1, halo2, mote1, mote2, mote3, mote4);
      waveGroup.visible = false;
      this.group.add(waveGroup);

      this.waves.push({
        group: waveGroup,
        coreMesh,
        spearMesh,
        crescentMesh,
        halo1,
        halo2,
        mote1,
        mote2,
        mote3,
        mote4,
        coreMat,
        haloMat,
        mote3Mat,
        mote4Mat,
        active: false,
        age: 0,
        life: 0.52,
        vel: new THREE.Vector3(),
        gravity: 0,
        groundHug: false,
        crackTimer: 0,
        colorHex: 0x38bdf8,
        element: 'ice',
        fighterId: 'mitena',
      });
    }

    // Pooled 3D Ground Eruption Chains (Slot 2)
    this.eruptionSpireGeo = new THREE.ConeGeometry(0.24, 1.55, 6);
    this.eruptionSpireGeo.translate(0, 0.77, 0);
    this.eruptionRingGeo = new THREE.RingGeometry(0.22, 0.54, 24);
    this.eruptionRingGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < MAX_ERUPTIONS; i++) {
      const eGroup = new THREE.Group();
      const spireMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const spireMain = new THREE.Mesh(this.eruptionSpireGeo, spireMat);
      const spireL = new THREE.Mesh(this.eruptionSpireGeo, spireMat);
      spireL.position.set(-0.18, 0, 0.14);
      spireL.rotation.set(0.18, 0.4, 0.28);
      spireL.scale.set(0.72, 0.75, 0.72);
      const spireR = new THREE.Mesh(this.eruptionSpireGeo, spireMat);
      spireR.position.set(0.18, 0, -0.14);
      spireR.rotation.set(-0.18, -0.4, -0.28);
      spireR.scale.set(0.72, 0.75, 0.72);
      const baseRing = new THREE.Mesh(this.eruptionRingGeo, ringMat);
      baseRing.position.y = 0.04;

      eGroup.add(spireMain, spireL, spireR, baseRing);
      eGroup.visible = false;
      this.group.add(eGroup);

      this.eruptions.push({
        group: eGroup,
        spireMain,
        spireL,
        spireR,
        baseRing,
        spireMat,
        ringMat,
        active: false,
        delay: 0,
        age: 0,
        life: 0.48,
        maxScale: 1.0,
        element: 'ice',
        origin: new THREE.Vector3(),
        burstFired: false,
      });
    }

    // Pooled 3D Elemental Beams (Slot 3 — open-ended tapered cylinders so ends never show flat discs)
    this.beamCoreGeo = new THREE.CylinderGeometry(0.036, 0.064, 1, 16, 1, true);
    this.beamCoreGeo.rotateZ(-Math.PI / 2);
    this.beamCoreGeo.translate(0.5, 0, 0);

    this.beamOuterGeo = new THREE.CylinderGeometry(0.082, 0.145, 1, 18, 1, true);
    this.beamOuterGeo.rotateZ(-Math.PI / 2);
    this.beamOuterGeo.translate(0.5, 0, 0);

    this.beamMuzzleGeo = new THREE.SphereGeometry(0.12, 12, 10);
    this.beamSealGeo = new THREE.PlaneGeometry(0.56, 0.56);
    this.beamSealGeo.rotateY(Math.PI / 2);
    this.beamGemGeo = new THREE.OctahedronGeometry(0.075, 0);
    this.beamGemGeo.scale(0.85, 1.35, 0.78);
    this.beamBezelGeo = new THREE.TorusGeometry(0.105, 0.012, 8, 22);
    this.beamBezelGeo.rotateY(Math.PI / 2);
    this.beamRingGeo = new THREE.TorusGeometry(0.17, 0.024, 8, 24);
    this.beamShardGeo = new THREE.ConeGeometry(0.048, 0.2, 5);
    this.beamShardGeo.rotateZ(-Math.PI / 2);
    this.beamHelixGeo = new THREE.SphereGeometry(0.042, 8, 8);

    for (let i = 0; i < MAX_BEAMS; i++) {
      const beamGroup = new THREE.Group();
      const shaftGroup = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sealMat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sealInnerMat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0xfef08a,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const gemMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.0,
        roughness: 0.16,
        metalness: 0.24,
      });
      const bezelMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.85,
        roughness: 0.24,
        emissive: 0x78350f,
        emissiveIntensity: 0.35,
      });

      const coreMesh = new THREE.Mesh(this.beamCoreGeo, coreMat);
      const outerMesh = new THREE.Mesh(this.beamOuterGeo, outerMat);
      shaftGroup.add(coreMesh, outerMesh);

      const muzzleMesh = new THREE.Mesh(this.beamMuzzleGeo, outerMat);
      const muzzleSeal = new THREE.Mesh(this.beamSealGeo, sealMat);
      muzzleSeal.position.x = 0.06;
      const muzzleSealInner = new THREE.Mesh(this.beamSealGeo, sealInnerMat);
      muzzleSealInner.position.x = 0.11;
      muzzleSealInner.scale.setScalar(0.66);

      const gemGroup = new THREE.Group();
      const gemMesh = new THREE.Mesh(this.beamGemGeo, gemMat);
      gemMesh.position.x = 0.03;
      const bezelMesh = new THREE.Mesh(this.beamBezelGeo, bezelMat);
      bezelMesh.position.x = 0.03;
      gemGroup.add(gemMesh, bezelMesh);

      const rings: THREE.Mesh[] = [];
      const ringMats: THREE.MeshBasicMaterial[] = [];
      for (let r = 0; r < 6; r++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(this.beamRingGeo, rMat);
        ring.rotation.y = Math.PI / 2;
        rings.push(ring);
        ringMats.push(rMat);
        beamGroup.add(ring);
      }

      const shards: THREE.Mesh[] = [];
      for (let s = 0; s < 8; s++) {
        const shard = new THREE.Mesh(this.beamShardGeo, outerMat);
        shards.push(shard);
        beamGroup.add(shard);
      }

      const helixBeads: THREE.Mesh[] = [];
      for (let h = 0; h < 12; h++) {
        const bead = new THREE.Mesh(this.beamHelixGeo, h % 2 === 0 ? coreMat : outerMat);
        helixBeads.push(bead);
        beamGroup.add(bead);
      }

      const lightningLines: THREE.Line[] = [];
      const lightningPositions: Float32Array[] = [];
      const lightningMats: THREE.LineBasicMaterial[] = [];
      const lColors = [0xecfccb, 0xbef264, 0x4ade80];
      for (let k = 0; k < 3; k++) {
        const positions = new Float32Array(20 * 3);
        const lGeo = new THREE.BufferGeometry();
        lGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const lMat = new THREE.LineBasicMaterial({
          color: lColors[k],
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(lGeo, lMat);
        line.visible = false;
        shaftGroup.add(line);
        lightningLines.push(line);
        lightningPositions.push(positions);
        lightningMats.push(lMat);
      }

      beamGroup.add(shaftGroup, muzzleMesh, muzzleSeal, muzzleSealInner, gemGroup);
      beamGroup.visible = false;
      this.group.add(beamGroup);

      this.beams.push({
        group: beamGroup,
        shaftGroup,
        muzzleMesh,
        muzzleSeal,
        muzzleSealInner,
        gemGroup,
        gemMat,
        bezelMat,
        rings,
        ringMats,
        shards,
        helixBeads,
        lightningLines,
        lightningPositions,
        lightningMats,
        lightningTimer: 0,
        darkTier: 0,
        isClearWater: false,
        isLightPurple: false,
        coreMat,
        outerMat,
        sealMat,
        sealInnerMat,
        active: false,
        age: 0,
        life: 0.58,
        length: 6.8,
        radiusScale: 1,
        dirX: 1,
        colorHex: 0x38bdf8,
        element: 'ice',
      });
    }

    // Pooled 3D Elemental Outbursts (Slot 4 — unified Outburst structure across characters)
    this.outburstDomeGeo = new THREE.SphereGeometry(1, 22, 16);
    this.outburstColumnGeo = new THREE.CylinderGeometry(0.42, 0.72, 5.2, 16, 1, true);
    this.outburstColumnGeo.translate(0, 1.8, 0);
    this.outburstRingGeo = new THREE.TorusGeometry(1, 0.082, 10, 32);
    this.outburstPillarGeo = new THREE.ConeGeometry(0.26, 2.2, 6);

    this.circleGeo = new THREE.PlaneGeometry(2, 2);
    this.circleGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < MAX_OUTBURSTS; i++) {
      const obGroup = new THREE.Group();
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sealMat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const domeMesh = new THREE.Mesh(this.outburstDomeGeo, domeMat);
      const columnMesh = new THREE.Mesh(this.outburstColumnGeo, domeMat);
      const magicSeal = new THREE.Mesh(this.circleGeo, sealMat);
      magicSeal.position.y = -1.15;

      const ring1 = new THREE.Mesh(this.outburstRingGeo, ringMat);
      ring1.rotation.x = Math.PI / 2;
      const ring2 = new THREE.Mesh(this.outburstRingGeo, ringMat);
      ring2.rotation.set(Math.PI / 3, 0, Math.PI / 5);
      const ring3 = new THREE.Mesh(this.outburstRingGeo, ringMat);
      ring3.rotation.set(-Math.PI / 3, 0, -Math.PI / 4);

      const pillars: THREE.Mesh[] = [];
      for (let p = 0; p < 10; p++) {
        const pil = new THREE.Mesh(this.outburstPillarGeo, ringMat);
        pillars.push(pil);
        obGroup.add(pil);
      }

      obGroup.add(domeMesh, columnMesh, magicSeal, ring1, ring2, ring3);
      obGroup.visible = false;
      this.group.add(obGroup);

      this.outbursts.push({
        group: obGroup,
        domeMesh,
        columnMesh,
        magicSeal,
        ring1,
        ring2,
        ring3,
        pillars,
        domeMat,
        ringMat,
        sealMat,
        active: false,
        age: 0,
        life: 0.62,
        maxRadius: 3.6,
        element: 'ice',
        colorHex: 0x38bdf8,
      });
    }

    // Pooled Standalone Magic Circles
    for (let i = 0; i < MAX_CIRCLES; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.circleGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.circles.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 1.0,
        maxRadius: 2.4,
        spinSpeed: 2.2,
        startY: null,
        endY: null,
      });
    }

    // Pooled Sky Barrage Meteors / Spears
    this.meteorCoreGeo = new THREE.ConeGeometry(0.18, 1.25, 6);
    this.meteorCoreGeo.rotateX(Math.PI / 2);
    this.meteorShellGeo = new THREE.OctahedronGeometry(0.32, 0);

    for (let i = 0; i < MAX_METEORS; i++) {
      const mGroup = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const spear = new THREE.Mesh(this.meteorCoreGeo, mat);
      const head = new THREE.Mesh(this.meteorShellGeo, coreMat);
      head.position.z = 0.42;
      mGroup.add(spear, head);
      mGroup.visible = false;
      this.group.add(mGroup);

      this.meteors.push({
        group: mGroup,
        mat,
        coreMat,
        active: false,
        delay: 0,
        age: 0,
        life: 0.34,
        startPos: new THREE.Vector3(),
        targetPos: new THREE.Vector3(),
        colorHex: 0x38bdf8,
        element: 'ice',
        impacted: false,
      });
    }

    // Pooled 3D Slithering Snakes (Ether's Serpent Goddess Skills & Brutality!)
    this.snakeSegGeo = new THREE.SphereGeometry(0.105, 10, 8);
    this.snakeHeadGeo = new THREE.ConeGeometry(0.14, 0.32, 8);
    this.snakeHeadGeo.rotateX(Math.PI / 2);
    this.snakeHoodGeo = new THREE.SphereGeometry(0.19, 10, 8);
    this.snakeHoodGeo.scale(1.45, 0.45, 1.15);
    this.snakeFangGeo = new THREE.ConeGeometry(0.022, 0.11, 6);
    this.snakeFangGeo.rotateX(Math.PI);
    this.snakeEyeGeo = new THREE.SphereGeometry(0.028, 6, 6);
    this.snakeFangMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.snakeEyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    for (let i = 0; i < MAX_SNAKES; i++) {
      const sGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x10b981,
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.2,
      });
      const bellyMat = new THREE.MeshBasicMaterial({
        color: 0x84cc16,
      });

      const segments: THREE.Mesh[] = [];
      for (let s = 0; s < 9; s++) {
        const seg = new THREE.Mesh(this.snakeSegGeo, s % 3 === 0 ? bellyMat : bodyMat);
        const taper = 1.0 - s * 0.085;
        seg.scale.set(taper, taper, taper * 1.4);
        seg.position.z = -s * 0.17;
        segments.push(seg);
        sGroup.add(seg);
      }

      const headGroup = new THREE.Group();
      const headCone = new THREE.Mesh(this.snakeHeadGeo, bodyMat);
      headCone.position.z = 0.12;
      const hood = new THREE.Mesh(this.snakeHoodGeo, bodyMat);
      hood.position.set(0, 0.02, -0.02);
      const eyeL = new THREE.Mesh(this.snakeEyeGeo, this.snakeEyeMat);
      eyeL.position.set(-0.075, 0.055, 0.09);
      const eyeR = new THREE.Mesh(this.snakeEyeGeo, this.snakeEyeMat);
      eyeR.position.set(0.075, 0.055, 0.09);
      const fangL = new THREE.Mesh(this.snakeFangGeo, this.snakeFangMat);
      fangL.position.set(-0.04, -0.04, 0.21);
      const fangR = new THREE.Mesh(this.snakeFangGeo, this.snakeFangMat);
      fangR.position.set(0.04, -0.04, 0.21);
      headGroup.add(headCone, hood, eyeL, eyeR, fangL, fangR);
      sGroup.add(headGroup);

      sGroup.visible = false;
      this.group.add(sGroup);

      this.snakes.push({
        group: sGroup,
        segments,
        headGroup,
        bodyMat,
        bellyMat,
        active: false,
        mode: 'charge',
        delay: 0,
        age: 0,
        life: 0.65,
        startPos: new THREE.Vector3(),
        targetPos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        dirX: 1,
        phase: Math.random() * Math.PI * 2,
        baseScale: 1,
      });
    }

    // Pooled 3D Spinning Wind Tornadoes / Water Whirlpools (Amihan & Alena!)
    this.vortexRingGeo = new THREE.TorusGeometry(0.45, 0.075, 8, 22);
    for (let i = 0; i < MAX_VORTEXES; i++) {
      const vGroup = new THREE.Group();
      const rings: THREE.Mesh[] = [];
      const ringMats: THREE.MeshBasicMaterial[] = [];
      for (let r = 0; r < 7; r++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0x93c5fd,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(this.vortexRingGeo, mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.2 + r * 0.34;
        const sc = 0.45 + r * 0.22;
        ring.scale.setScalar(sc);
        rings.push(ring);
        ringMats.push(mat);
        vGroup.add(ring);
      }
      vGroup.visible = false;
      this.group.add(vGroup);
      this.vortexes.push({
        group: vGroup,
        rings,
        ringMats,
        active: false,
        age: 0,
        life: 0.72,
        vel: new THREE.Vector3(),
        baseScale: 1,
        element: 'air',
      });
    }

    // Pooled Pure White Inward Retre Spirit Butterflies (First/Non-Brutality Deaths!)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.14, 0.16, 0.22, 0.08);
    wingShape.quadraticCurveTo(0.24, -0.02, 0.12, -0.06);
    wingShape.quadraticCurveTo(0.18, -0.15, 0.06, -0.16);
    wingShape.quadraticCurveTo(0.02, -0.08, 0, 0);
    this.butterflyWingGeo = new THREE.ShapeGeometry(wingShape);

    for (let i = 0; i < MAX_BUTTERFLIES; i++) {
      const bfGroup = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const wingR = new THREE.Mesh(this.butterflyWingGeo, mat);
      const wingL = new THREE.Mesh(this.butterflyWingGeo, mat);
      wingL.scale.x = -1;
      bfGroup.add(wingR, wingL);
      bfGroup.visible = false;
      this.group.add(bfGroup);

      this.butterflies.push({
        group: bfGroup,
        wingL,
        wingR,
        mat,
        active: false,
        age: 0,
        life: 2.3,
        targetOrigin: new THREE.Vector3(),
        startRadius: 3.4,
        startY: 2.8,
        orbitSpeed: 2.2,
        phase: 0,
      });
    }

    // Pooled 3D Billowing Smoke Clouds (NormalBlending for real brown earth smoke & white air smoke)
    this.smokePuffGeo = new THREE.IcosahedronGeometry(0.32, 1);
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokePuffGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.smokePuffs.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.72,
        vel: new THREE.Vector3(),
        gravity: -1.4,
        scaleStart: 0.65,
        scaleEnd: 2.2,
        baseOpacity: 0.52,
        rotSpeed: 2.0,
      });
    }

    // Pooled Real 3D Silver Cratered Moons (Haliya's lunar power!)
    this.moonSphereGeo = new THREE.SphereGeometry(0.68, 22, 16);
    this.moonHaloGeo = new THREE.RingGeometry(0.76, 1.08, 32);
    for (let i = 0; i < MAX_MOONS; i++) {
      const mGroup = new THREE.Group();
      const sphereMat = new THREE.MeshBasicMaterial({
        map: this.moonTex,
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.92,
      });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const sphere = new THREE.Mesh(this.moonSphereGeo, sphereMat);
      const halo = new THREE.Mesh(this.moonHaloGeo, haloMat);
      mGroup.add(sphere, halo);
      mGroup.visible = false;
      this.group.add(mGroup);
      this.moons.push({
        group: mGroup,
        sphere,
        halo,
        sphereMat,
        haloMat,
        active: false,
        age: 0,
        life: 1.0,
        baseScale: 1.0,
      });
    }

    // Pooled Animated Ground-Crack Fractures + Live Beam-Clash Ground Fracture
    this.groundCrackGeo = new THREE.PlaneGeometry(2.5, 2.5);
    this.groundCrackGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < MAX_GROUND_CRACKS; i++) {
      const cGroup = new THREE.Group();
      const darkMat = new THREE.MeshBasicMaterial({
        map: this.groundCrackDarkTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const glowMat = new THREE.MeshBasicMaterial({
        map: this.groundCrackGlowTex,
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const darkMesh = new THREE.Mesh(this.groundCrackGeo, darkMat);
      const glowMesh = new THREE.Mesh(this.groundCrackGeo, glowMat);
      glowMesh.position.y = 0.004;
      cGroup.add(darkMesh, glowMesh);
      cGroup.visible = false;
      this.group.add(cGroup);
      this.groundCracks.push({
        group: cGroup,
        darkMesh,
        glowMesh,
        darkMat,
        glowMat,
        active: false,
        age: 0,
        life: 2.4,
        startScale: 0.25,
        endScale: 1.5,
        intensity: 0.8,
      });
    }

    this.clashCrackGroup = new THREE.Group();
    this.clashCrackDarkMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackDarkTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.clashCrackGlowMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackGlowTex,
      color: 0xfacc15,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.clashCrackDarkMesh = new THREE.Mesh(this.groundCrackGeo, this.clashCrackDarkMat);
    this.clashCrackGlowMesh = new THREE.Mesh(this.groundCrackGeo, this.clashCrackGlowMat);
    this.clashCrackGlowMesh.position.y = 0.005;
    this.clashCrackGroup.add(this.clashCrackDarkMesh, this.clashCrackGlowMesh);
    this.clashCrackGroup.visible = false;
    this.group.add(this.clashCrackGroup);
  }

  public spawnBurst(
    origin: THREE.Vector3,
    colorHex: number,
    count: number,
    speed: number,
    gravity = 15,
    scale = 1,
  ) {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.15) * Math.PI * 0.65;
      const s = speed * (0.55 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * Math.cos(phi) * s, Math.abs(Math.sin(phi)) * s + 1.5, Math.sin(theta) * Math.cos(phi) * s);
      p.age = 0;
      p.life = 0.28 + Math.random() * 0.35;
      p.scale = scale * (0.65 + Math.random() * 0.9);
      p.gravity = gravity;
      p.floating = false;
      p.floatSeed = 0;
      p.drag = 0;
      p.color.setHex(colorHex);
      spawned++;
    }
  }

  public spawnElementalBurst(
    origin: THREE.Vector3,
    element: ElementKind,
    count: number,
    speed: number,
    scale = 1,
  ) {
    const preset = ELEMENT_PALETTES[element];
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.2) * Math.PI * 0.7;
      const s = speed * (0.5 + Math.random() * 0.9);
      p.vel.set(
        Math.cos(theta) * Math.cos(phi) * s,
        Math.abs(Math.sin(phi)) * s + (preset.gravity < 0 ? 1.8 : 1.2),
        Math.sin(theta) * Math.cos(phi) * s,
      );
      p.age = 0;
      p.life = 0.32 + Math.random() * 0.42;
      p.scale = scale * (element === 'earth' ? 1.35 : 0.8 + Math.random() * 0.95);
      p.gravity = preset.gravity;
      p.floating = false;
      p.floatSeed = 0;
      p.drag = 0;
      p.color.setHex(preset.colors[spawned % preset.colors.length]);
      spawned++;
    }
  }

  public spawnComboFloatingBurst(
    origin: THREE.Vector3,
    element: ElementKind,
    comboCount: number,
  ) {
    const preset = ELEMENT_PALETTES[element];
    const targetCount = Math.min(36, 16 + Math.max(0, comboCount - 5) * 3);
    const scaleBoost = Math.min(1.55, 1.05 + Math.max(0, comboCount - 5) * 0.06);
    const goldenAngle = 2.399963229728653;
    let spawned = 0;

    for (let i = 0; i < MAX_PARTICLES && spawned < targetCount; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.floating = true;
      p.floatSeed = Math.random() * Math.PI * 2 + spawned * 0.47;
      p.drag = 2.5 + Math.random() * 1.4;

      const angle = spawned * goldenAngle + (Math.random() - 0.5) * 0.35;
      const radialOffset = 0.16 + Math.random() * 0.38;
      const vertOffset = (Math.random() - 0.45) * 0.65;
      p.pos.set(
        origin.x + Math.cos(angle) * radialOffset,
        origin.y + vertOffset,
        origin.z + Math.sin(angle) * radialOffset,
      );

      const radialSpeed = (1.6 + Math.random() * 2.1) * scaleBoost;
      p.vel.set(
        Math.cos(angle) * radialSpeed,
        0.9 + Math.random() * 1.55,
        Math.sin(angle) * radialSpeed,
      );
      p.age = 0;
      p.life = 0.88 + Math.random() * 0.56;
      p.scale = (0.9 + Math.random() * 0.9) * scaleBoost;
      p.gravity = -(1.45 + Math.random() * 0.75);
      p.color.setHex(preset.colors[spawned % preset.colors.length]);
      if (comboCount >= 8 && spawned % 3 === 0) {
        this._tmpColor.setHex(0xffffff);
        p.color.lerp(this._tmpColor, 0.38);
      }
      spawned++;
    }

    this.spawnSlashArc(origin, Math.random() * Math.PI, 0.22, preset.colors[0], 0.55, 2.25 * scaleBoost, 0.34);
  }

  public spawnMagicCircle(origin: THREE.Vector3, colorHex: number, maxRadius = 2.4, life = 0.95, spinSpeed = 2.6) {
    for (let i = 0; i < MAX_CIRCLES; i++) {
      const c = this.circles[i];
      if (!c.active) {
        c.active = true;
        c.age = 0;
        c.life = life;
        c.maxRadius = maxRadius;
        c.spinSpeed = spinSpeed;
        c.startY = null;
        c.endY = null;
        c.mat.color.setHex(colorHex);
        c.mat.opacity = 0.95;
        c.mesh.position.copy(origin);
        c.mesh.scale.setScalar(0.2);
        c.mesh.visible = true;
        return;
      }
    }
  }

  public spawnDescendingMagicCircle(
    origin: THREE.Vector3,
    startY: number,
    endY: number,
    colorHex: number,
    maxRadius = 1.95,
    life = 1.45,
    spinSpeed = 5.4,
  ) {
    for (let i = 0; i < MAX_CIRCLES; i++) {
      const c = this.circles[i];
      if (!c.active) {
        c.active = true;
        c.age = 0;
        c.life = life;
        c.maxRadius = maxRadius;
        c.spinSpeed = spinSpeed;
        c.startY = startY;
        c.endY = endY;
        c.mat.color.setHex(colorHex);
        c.mat.opacity = 0.95;
        c.mesh.position.set(origin.x, startY, origin.z);
        c.mesh.scale.setScalar(maxRadius * 0.45);
        c.mesh.visible = true;
        return;
      }
    }
  }

  public spawnTransformSweepSparks(origin: THREE.Vector3, worldY: number, fighterId: FighterId) {
    const element = ELEMENT_OF_FIGHTER[fighterId];
    const colorHex = FIGHTER_ACCENT_NUM[fighterId];
    const ringPos = new THREE.Vector3(origin.x, worldY, origin.z);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + Math.random() * 0.5;
      const r = 0.62 + Math.random() * 0.28;
      const pPos = new THREE.Vector3(
        origin.x + Math.cos(ang) * r,
        worldY + (Math.random() - 0.5) * 0.08,
        origin.z + Math.sin(ang) * r,
      );
      this.spawnElementalBurst(pPos, element, 2, 1.9, 0.85);
    }
    this.spawnBurst(ringPos, colorHex, 5, 2.4, -2.5, 0.72);
  }

  public spawnGroundCrack(pos: THREE.Vector3, colorHex: number, intensity = 0.85, life = 2.4) {
    let slot = this.groundCracks.find((c) => !c.active);
    if (!slot) {
      slot = this.groundCracks.reduce((oldest, curr) => (curr.age > oldest.age ? curr : oldest), this.groundCracks[0]);
    }
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.intensity = THREE.MathUtils.clamp(intensity, 0.25, 1.4);
    slot.startScale = 0.24;
    slot.endScale = 0.92 + slot.intensity * 1.15;
    slot.glowMat.color.setHex(colorHex);
    slot.darkMat.opacity = 0.92;
    slot.glowMat.opacity = 0.78;
    const gy = groundHeightAt(pos.x, pos.z);
    slot.group.position.set(pos.x, gy + 0.026, pos.z);
    slot.group.rotation.y = Math.random() * Math.PI * 2;
    slot.group.scale.setScalar(slot.startScale);
    slot.group.visible = true;
  }

  public updateClashGroundCrack(clashPos: THREE.Vector3, colorHex: number, disparity: number, dt: number) {
    if (!this.clashCrackActive) {
      this.clashCrackActive = true;
      this.clashCrackAge = 0;
      this.clashCrackGroup.rotation.y = Math.random() * Math.PI * 2;
    }
    this.clashCrackAge += dt;
    const gy = groundHeightAt(clashPos.x, clashPos.z);
    const tremor = Math.sin(this.clashCrackAge * 38) * (0.04 + disparity * 0.08);
    const baseScale = THREE.MathUtils.lerp(0.95, 2.15, disparity) + tremor;
    this.clashCrackGroup.position.set(clashPos.x, gy + 0.030, clashPos.z);
    this.clashCrackGroup.scale.setScalar(Math.max(0.55, baseScale));
    this.clashCrackDarkMat.opacity = 0.78 + disparity * 0.18;
    this.clashCrackGlowMat.color.setHex(colorHex);
    this.clashCrackGlowMat.opacity = Math.min(0.95, 0.45 + disparity * 0.48 + Math.sin(this.clashCrackAge * 28) * 0.12);
    this.clashCrackGroup.visible = true;
  }

  public stopClashGroundCrack() {
    this.clashCrackActive = false;
    this.clashCrackGroup.visible = false;
  }

  // Ether's Slithering Serpent Pool Spawners!
  public spawnSnakeProjectile(origin: THREE.Vector3, dirX: number, isSuper = false) {
    for (let i = 0; i < MAX_SNAKES; i++) {
      const s = this.snakes[i];
      if (s.active) continue;
      s.active = true;
      s.mode = 'charge';
      s.delay = 0;
      s.age = 0;
      s.life = isSuper ? 0.62 : 0.52;
      s.dirX = dirX >= 0 ? 1 : -1;
      s.baseScale = isSuper ? 1.45 : 1.18;
      s.phase = Math.random() * Math.PI * 2;
      s.bodyMat.color.setHex(0x059669);
      s.bodyMat.emissive.setHex(0x10b981);
      s.bellyMat.color.setHex(0xa3e635);
      s.startPos.copy(origin);
      s.vel.set(s.dirX * (isSuper ? 12.0 : 9.8), 0, 0);
      s.group.position.copy(origin);
      s.group.rotation.set(0, s.dirX >= 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      s.group.scale.setScalar(s.baseScale);
      s.group.visible = true;
      this.spawnMagicCircle(origin.clone().setY(groundHeightAt(origin.x, origin.z) + 0.05), 0x10b981, 1.4, 0.55, 3.5);
      this.spawnElementalBurst(origin, 'poison', 24, 5.2, 1.15);
      return;
    }
  }

  public spawnSnakeAmbush(startPos: THREE.Vector3, targetPos: THREE.Vector3, dirX: number, count = 4) {
    let spawned = 0;
    for (let i = 0; i < MAX_SNAKES && spawned < count; i++) {
      const s = this.snakes[i];
      if (s.active) continue;
      s.active = true;
      s.mode = 'ambush';
      s.delay = spawned * 0.07;
      s.age = 0;
      s.life = 0.68;
      s.dirX = dirX >= 0 ? 1 : -1;
      s.baseScale = 1.12 + spawned * 0.1;
      s.phase = spawned * 1.4;
      s.bodyMat.color.setHex(spawned % 2 === 0 ? 0x059669 : 0x047857);
      s.bodyMat.emissive.setHex(0x10b981);
      s.bellyMat.color.setHex(0x84cc16);

      const x = THREE.MathUtils.lerp(startPos.x + s.dirX * 0.8, targetPos.x, (spawned + 1) / count);
      const z = (spawned - (count - 1) * 0.5) * 0.45;
      const gy = groundHeightAt(x, z);
      s.startPos.set(x, gy - 0.35, z);
      s.targetPos.set(targetPos.x + s.dirX * 0.25, gy + 1.35, z * 0.35);
      s.group.position.copy(s.startPos);
      s.group.scale.setScalar(s.baseScale);
      s.group.visible = false;
      this.spawnMagicCircle(new THREE.Vector3(x, gy + 0.05, z), 0x10b981, 1.1, 0.72, 4.0);
      spawned++;
    }
  }

  public spawnSnakeFinisher(attackerPos: THREE.Vector3, victimPos: THREE.Vector3) {
    this.spawnMagicCircle(new THREE.Vector3(victimPos.x, groundHeightAt(victimPos.x, victimPos.z) + 0.05, victimPos.z), 0x10b981, 2.5, 1.5, 3.8);
    let spawned = 0;
    for (let i = 0; i < MAX_SNAKES && spawned < 4; i++) {
      const s = this.snakes[i];
      if (s.active) continue;
      s.active = true;
      s.mode = 'finisher';
      s.delay = spawned * 0.08;
      s.age = 0;
      s.life = 1.25;
      s.dirX = victimPos.x >= attackerPos.x ? 1 : -1;
      s.baseScale = 1.45;
      s.phase = spawned * 1.55;
      s.bodyMat.color.setHex(0x065f46);
      s.bodyMat.emissive.setHex(0x10b981);
      s.bellyMat.color.setHex(0xa3e635);

      const ang = (spawned / 4) * Math.PI * 2 + 0.35;
      s.startPos.set(victimPos.x + Math.cos(ang) * 1.45, groundHeightAt(victimPos.x, victimPos.z) - 0.15, victimPos.z + Math.sin(ang) * 1.25);
      s.targetPos.set(victimPos.x, victimPos.y + 1.28, victimPos.z);
      s.group.position.copy(s.startPos);
      s.group.scale.setScalar(s.baseScale);
      s.group.visible = false;
      spawned++;
    }
  }

  // Spinning 3D Tornado / Whirlpool / Fire Spiral Vortex Spawner
  public spawnVortex(
    origin: THREE.Vector3,
    dirX: number,
    element: ElementKind,
    colorHex: number,
    isSuper = false,
    stationary = false,
  ) {
    for (let i = 0; i < MAX_VORTEXES; i++) {
      const v = this.vortexes[i];
      if (v.active) continue;
      v.active = true;
      v.age = 0;
      v.life = stationary ? 1.15 : isSuper ? 0.78 : 0.66;
      v.element = element;
      v.baseScale = isSuper ? 1.32 : 1.08;
      if (stationary) {
        v.vel.set(0, 0, 0);
        v.group.position.set(origin.x, groundHeightAt(origin.x, origin.z), origin.z);
      } else {
        v.vel.set(dirX * 5.8, 0, 0);
        v.group.position.set(origin.x + dirX * 0.75, groundHeightAt(origin.x, origin.z), origin.z);
      }
      v.group.scale.setScalar(v.baseScale);
      for (let r = 0; r < v.ringMats.length; r++) {
        v.ringMats[r].color.setHex(
          element === 'fire' ? (r % 2 === 0 ? 0xff4500 : 0xfacc15) : r % 2 === 0 ? colorHex : 0xffffff,
        );
        v.ringMats[r].opacity = 0.88;
      }
      v.group.visible = true;
      this.spawnMagicCircle(
        new THREE.Vector3(v.group.position.x, groundHeightAt(v.group.position.x, v.group.position.z) + 0.05, v.group.position.z),
        colorHex,
        stationary ? 2.2 : 1.85,
        stationary ? 1.1 : 0.75,
        4.5,
      );
      return;
    }
  }

  // Cinematic Encantadia Transformation Effects
  // Only the 4 Sang'gres (Pirena, Amihan, Alena, Danaya) get the overhead descending Magic Circle sweep!
  public spawnTransformationEffect(origin: THREE.Vector3, fighterId: FighterId, stage: 'gather' | 'aura' | 'erupt') {
    const element = ELEMENT_OF_FIGHTER[fighterId];
    const colorHex = FIGHTER_ACCENT_NUM[fighterId];
    const gy = groundHeightAt(origin.x, origin.z);
    const groundPos = new THREE.Vector3(origin.x, gy + 0.05, origin.z);
    const chestPos = origin.clone().add(new THREE.Vector3(0, 1.28, 0));
    const isFourSanggre = hasSanggreMagicCircle(fighterId);

    if (stage === 'gather') {
      if (isFourSanggre) {
        // 4 Sang'gres: Twin glowing Magic Circles start ABOVE the head ("sa taas") and descend top-to-bottom ("pababa")
        this.spawnDescendingMagicCircle(origin, gy + 2.68, gy + 0.06, colorHex, 1.95, 1.45, 5.6);
        this.spawnDescendingMagicCircle(origin, gy + 2.68, gy + 0.06, 0xffffff, 1.32, 1.45, -7.2);
        this.spawnElementalBurst(new THREE.Vector3(origin.x, gy + 2.55, origin.z), element, 24, 3.6, 1.05);
      } else {
        // Non-Sang'gre transformable fighters: elemental swirl without descending overhead magic circle
        this.spawnSlashArc(chestPos, 0, 0.08, colorHex, 1.4, 0.55, 0.42);
        if (element === 'fire') {
          this.spawnVortex(origin, 1, 'fire', 0xff4500, true, true);
          this.spawnElementalBurst(groundPos, 'fire', 34, 5.0, 1.28);
        } else {
          this.spawnElementalBurst(groundPos, element, 26, 4.2, 1.15);
        }
      }
      return;
    }

    if (stage === 'aura') {
      this.spawnElementalBurst(chestPos, element, element === 'fire' ? 14 : 10, 3.4, element === 'fire' ? 1.25 : 1.08);
      if (element === 'fire') {
        this.spawnBurst(groundPos, 0xfacc15, 6, 3.8, -5.0, 1.0);
      }
      return;
    }

    // 'erupt' culmination: signature elemental burst + transformation aura
    if (!isFourSanggre) {
      this.spawnSlashArc(chestPos, 0, 0.14, colorHex, 0.7, 3.1, 0.45);
    }
    this.spawnOutburst(chestPos, colorHex, 2.9, element);
    this.spawnElementalBurst(chestPos, element, 54, 7.2, 1.4);

    if (fighterId === 'pirena' || fighterId === 'alipato' || fighterId === 'arde' || fighterId === 'lavanea' || fighterId === 'mira') {
      this.spawnVortex(origin, 1, 'fire', 0xff4500, true, true);
      this.spawnSlashArc(groundPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0, 0.05, 0xfacc15, 0.65, 3.3, 0.46);
      this.spawnBurst(chestPos, 0xfacc15, 24, 6.8, -4.8, 1.28);
    } else if (element === 'air' || element === 'water' || element === 'poison' || element === 'lunar') {
      this.spawnVortex(origin, 1, element, colorHex, true, true);
    } else if (fighterId === 'minea') {
      this.spawnElementalBurst(chestPos, 'prism', 42, 6.8, 1.35);
    }
  }

  public spawnElementalChain(
    startPos: THREE.Vector3,
    dirX: number,
    element: ElementKind,
    colorHex: number,
    count = 5,
  ) {
    let spawned = 0;
    for (let i = 0; i < MAX_ERUPTIONS && spawned < count; i++) {
      const er = this.eruptions[i];
      if (er.active) continue;
      er.active = true;
      er.delay = spawned * 0.055;
      er.age = 0;
      er.life = 0.45;
      er.burstFired = false;
      er.element = element;
      er.maxScale = 0.9 + spawned * 0.14;

      const x = startPos.x + dirX * (0.9 + spawned * 0.68);
      const z = (Math.random() - 0.5) * 0.36;
      const gy = groundHeightAt(x, z);
      er.origin.set(x, gy, z);
      er.group.position.copy(er.origin);
      er.group.rotation.y = Math.random() * Math.PI * 2;
      er.group.scale.set(1, 0.01, 1);

      const palette = ELEMENT_PALETTES[element].colors;
      er.spireMat.color.setHex(element === 'prism' ? palette[spawned % palette.length] : colorHex);
      er.ringMat.color.setHex(element === 'fire' ? 0xfef08a : 0xffffff);
      er.spireMat.opacity = 0;
      er.ringMat.opacity = 0;
      er.group.visible = false;
      spawned++;
    }
  }

  // Slot 1 Signature Wave (Different per character! Supports custom trajectories, multi-volleys, gravity arcs, and ground fissures)
  public spawnSignatureWave(
    origin: THREE.Vector3,
    dirX: number,
    dirZ: number,
    fighterId: FighterId,
    isSuper = false,
    opts?: {
      velY?: number;
      velZ?: number;
      speedScale?: number;
      gravity?: number;
      groundHug?: boolean;
      colorOverride?: number;
      scaleMult?: number;
      lifeMult?: number;
      skipBurst?: boolean;
    },
  ) {
    if (fighterId === 'ether' && !opts?.groundHug && opts?.colorOverride === undefined) {
      this.spawnSnakeProjectile(origin, dirX, isSuper);
      return;
    }

    const element = ELEMENT_OF_FIGHTER[fighterId];
    const colorHex = opts?.colorOverride ?? FIGHTER_ACCENT_NUM[fighterId];

    for (let i = 0; i < MAX_WAVES; i++) {
      const w = this.waves[i];
      if (!w.active) {
        w.active = true;
        w.age = 0;
        w.life = (isSuper ? 0.58 : 0.48) * (opts?.lifeMult ?? 1);
        w.colorHex = colorHex;
        w.element = element;
        w.fighterId = fighterId;
        w.gravity = opts?.gravity ?? 0;
        w.groundHug = opts?.groundHug ?? false;
        w.crackTimer = 0;

        w.coreMat.color.setHex(
          opts?.colorOverride !== undefined
            ? opts.colorOverride
            : fighterId === 'gargan' || fighterId === 'avria' || fighterId === 'adhara'
              ? 0xa855f7
              : fighterId === 'cassiopea'
                ? 0xddd6fe
                : fighterId === 'emre'
                  ? 0xfef08a
                  : fighterId === 'pirena' || fighterId === 'arde' || fighterId === 'lavanea' || fighterId === 'mira'
                    ? 0xfef08a
                    : 0xffffff,
        );
        w.coreMat.opacity = 0.64;
        w.haloMat.color.setHex(colorHex);
        w.haloMat.opacity = 0.56;
        w.group.position.copy(origin);
        w.group.rotation.set(0, Math.atan2(dirX, dirZ) - Math.PI / 2, 0);
        w.group.scale.setScalar((isSuper ? 1.55 : 1.18) * (opts?.scaleMult ?? 1));
        const baseSpd = (isSuper ? 12.0 : 9.8) * (opts?.speedScale ?? 1);
        w.vel.set(dirX * baseSpd, opts?.velY ?? 0, dirZ * baseSpd + (opts?.velZ ?? 0));

        // Unique per-character projectile geometry configuration
        w.spearMesh.visible =
          fighterId === 'mitena' ||
          fighterId === 'emre' ||
          fighterId === 'adhara' ||
          fighterId === 'avria' ||
          fighterId === 'lavanea';
        w.crescentMesh.visible =
          fighterId === 'haliya' ||
          fighterId === 'amihan' ||
          fighterId === 'gargan' ||
          fighterId === 'cassiopea' ||
          fighterId === 'erenea' ||
          fighterId === 'lira';
        w.halo1.visible = fighterId !== 'danaya' && fighterId !== 'harahem' && fighterId !== 'sari_a';
        w.halo2.visible =
          fighterId === 'alena' ||
          fighterId === 'celebes' ||
          fighterId === 'minea' ||
          fighterId === 'emre' ||
          fighterId === 'pirena' ||
          fighterId === 'mira';

        const isMinea = fighterId === 'minea' && opts?.colorOverride === undefined;
        w.mote3.visible = isMinea;
        w.mote4.visible = isMinea;
        if (isMinea) {
          w.coreMat.color.setHex(0xf8fafc); // Air
          w.haloMat.color.setHex(0x06b6d4); // Water
          w.mote3Mat.color.setHex(0xef4444); // Fire
          w.mote4Mat.color.setHex(0x22c55e); // Earth
          w.mote3Mat.opacity = 0.72;
          w.mote4Mat.opacity = 0.72;
        }

        w.coreMesh.scale.set(
          fighterId === 'danaya' || fighterId === 'harahem' || fighterId === 'sari_a' ? 1.25 : fighterId === 'emre' ? 1.75 : 1.35,
          fighterId === 'haliya' || fighterId === 'amihan' || fighterId === 'erenea' || fighterId === 'lira'
            ? 0.65
            : fighterId === 'danaya' || fighterId === 'harahem' || fighterId === 'sari_a'
              ? 1.25
              : 1.0,
          fighterId === 'danaya' || fighterId === 'harahem' || fighterId === 'sari_a' ? 1.25 : 0.95,
        );

        w.group.visible = true;
        if (!opts?.skipBurst) {
          this.spawnSlashArc(origin, Math.atan2(dirX, dirZ), 0.15, colorHex, 0.5, 1.85, 0.22);
          this.spawnElementalBurst(origin, element, isSuper ? 34 : 24, 5.6, isSuper ? 1.4 : 1.08);
        }
        return;
      }
    }
  }

  // Slot 2 Signature Strike (Unique per character!)
  public spawnSignatureStrike(
    actorPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dirX: number,
    fighterId: FighterId,
    isSuper = false,
  ) {
    const element = ELEMENT_OF_FIGHTER[fighterId];
    const colorHex = FIGHTER_ACCENT_NUM[fighterId];

    if (fighterId === 'ether') {
      this.spawnSnakeAmbush(actorPos, targetPos, dirX, isSuper ? 5 : 4);
      return;
    }
    if (
      fighterId === 'amihan' ||
      fighterId === 'alena' ||
      fighterId === 'agua' ||
      fighterId === 'avilan' ||
      fighterId === 'celebes' ||
      fighterId === 'erenea' ||
      fighterId === 'lira'
    ) {
      const vortexEl = fighterId === 'amihan' || fighterId === 'avilan' || fighterId === 'erenea' || fighterId === 'lira' ? 'air' : 'water';
      this.spawnVortex(actorPos, dirX, vortexEl, colorHex, isSuper);
      this.spawnElementalChain(actorPos, dirX, element, colorHex, isSuper ? 5 : 4);
      return;
    }
    if (fighterId === 'emre') {
      this.spawnUltimateBarrage(targetPos, 'divine', 0xfacc15, 4);
      this.spawnElementalChain(actorPos, dirX, 'divine', 0xfacc15, 5);
      return;
    }
    this.spawnElementalChain(actorPos, dirX, element, colorHex, isSuper ? 6 : 5);
  }

  // Slot 5 Signature Ultimate (Unique per character!)
  public spawnSignatureUltimate(
    attackerPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dirX: number,
    fighterId: FighterId,
    weaponOrigin: THREE.Vector3,
  ) {
    const element = ELEMENT_OF_FIGHTER[fighterId];
    const colorHex = FIGHTER_ACCENT_NUM[fighterId];

    if (fighterId === 'ether') {
      this.spawnSnakeAmbush(attackerPos, targetPos, dirX, 5);
      this.spawnOutburst(attackerPos.clone().add(new THREE.Vector3(0, 1.35, 0)), colorHex, 4.1, element);
      this.spawnUltimateBarrage(targetPos, element, colorHex, 6);
      return;
    }
    if (
      fighterId === 'amihan' ||
      fighterId === 'alena' ||
      fighterId === 'agua' ||
      fighterId === 'avilan' ||
      fighterId === 'celebes' ||
      fighterId === 'erenea' ||
      fighterId === 'lira'
    ) {
      const vortexEl = fighterId === 'amihan' || fighterId === 'avilan' || fighterId === 'erenea' || fighterId === 'lira' ? 'air' : 'water';
      this.spawnVortex(attackerPos, dirX, vortexEl, colorHex, true);
      this.spawnVortex(targetPos.clone().add(new THREE.Vector3(-dirX * 1.1, 0, 0)), dirX, vortexEl, colorHex, true);
    }

    this.spawnOutburst(attackerPos.clone().add(new THREE.Vector3(0, 1.45, 0)), colorHex, 4.3, element);
    this.spawnBeam(weaponOrigin, dirX, colorHex, 7.5, 1.0, element);
    this.spawnUltimateBarrage(targetPos, element, colorHex, 7);
  }

  // Power-Based Brutality Finale Effects ("kung ano ung power nila Ayun ung gagamitin nilang pang Patay")
  public spawnFinisherPowerEffect(
    attackerId: FighterId,
    attackerPos: THREE.Vector3,
    victimPos: THREE.Vector3,
    dirX: number,
    beat: 'windup' | 'impact',
  ) {
    const element = ELEMENT_OF_FIGHTER[attackerId];
    const colorHex = FIGHTER_ACCENT_NUM[attackerId];
    const chestPos = this._tmpPos.copy(victimPos).setY(victimPos.y + 1.28);
    const groundVictim = new THREE.Vector3(victimPos.x, groundHeightAt(victimPos.x, victimPos.z) + 0.05, victimPos.z);

    if (beat === 'windup') {
      this.spawnMagicCircle(groundVictim, colorHex, 2.75, 1.8, 4.2);
      if (attackerId === 'ether') {
        this.spawnSnakeFinisher(attackerPos, victimPos);
      } else if (
        attackerId === 'amihan' ||
        attackerId === 'alena' ||
        attackerId === 'agua' ||
        attackerId === 'avilan' ||
        attackerId === 'celebes' ||
        attackerId === 'erenea' ||
        attackerId === 'lira'
      ) {
        const vortexEl = attackerId === 'amihan' || attackerId === 'avilan' || attackerId === 'erenea' || attackerId === 'lira' ? 'air' : 'water';
        this.spawnVortex(victimPos.clone().add(new THREE.Vector3(-dirX * 0.65, 0, 0)), dirX, vortexEl, colorHex, true);
      } else if (attackerId === 'mitena') {
        this.spawnBeam(attackerPos.clone().add(new THREE.Vector3(dirX * 0.6, 1.35, 0)), dirX, 0x38bdf8, 2.4, 0.85, 'ice');
      } else if (attackerId === 'emre') {
        this.spawnUltimateBarrage(victimPos, 'divine', 0xfacc15, 5);
      } else {
        this.spawnElementalBurst(chestPos, element, 28, 4.8, 1.35);
      }
      return;
    }

    // Impact beat: unleash character's signature power!
    if (attackerId === 'ether') {
      this.spawnElementalBurst(chestPos, 'poison', 48, 7.4, 1.6);
      this.spawnOutburst(chestPos, 0x10b981, 2.6, 'poison');
    } else if (attackerId === 'mitena') {
      this.spawnIceShatter(chestPos);
      this.spawnOutburst(chestPos, 0x38bdf8, 2.9, 'ice');
    } else if (attackerId === 'emre') {
      this.spawnOutburst(chestPos, 0xfacc15, 3.2, 'divine');
      this.spawnElementalBurst(chestPos, 'divine', 64, 8.6, 1.65);
      this.spawnMagicCircle(groundVictim, 0xfacc15, 3.6, 1.1, -4.5);
    } else if (
      attackerId === 'amihan' ||
      attackerId === 'alena' ||
      attackerId === 'agua' ||
      attackerId === 'avilan' ||
      attackerId === 'celebes' ||
      attackerId === 'erenea' ||
      attackerId === 'lira'
    ) {
      const vortexEl = attackerId === 'amihan' || attackerId === 'avilan' || attackerId === 'erenea' || attackerId === 'lira' ? 'air' : 'water';
      this.spawnVortex(victimPos.clone().add(new THREE.Vector3(-dirX * 0.45, 0, 0)), dirX, vortexEl, colorHex, true);
      this.spawnElementalBurst(chestPos, element, 50, 8.2, 1.5);
    } else if (attackerId === 'minea') {
      this.spawnOutburst(chestPos, 0xf59e0b, 3.0, 'prism');
      this.spawnElementalBurst(chestPos, 'prism', 56, 8.5, 1.6);
    } else if (attackerId === 'pirena' || attackerId === 'arde' || attackerId === 'alipato' || attackerId === 'lavanea' || attackerId === 'mira') {
      this.spawnElementalChain(attackerPos, dirX, 'fire', colorHex, 4);
      this.spawnOutburst(chestPos, colorHex, 2.8, 'fire');
    } else if (attackerId === 'danaya' || attackerId === 'sari_a' || attackerId === 'harahem') {
      this.spawnElementalChain(attackerPos, dirX, 'earth', 0x22c55e, 5);
      this.spawnElementalBurst(chestPos, 'earth', 48, 7.8, 1.65);
    } else {
      this.spawnOutburst(chestPos, colorHex, 2.8, element);
      this.spawnElementalBurst(chestPos, element, 48, 7.8, 1.55);
    }
  }

  public spawnBeamClash(midpoint: THREE.Vector3, colorA: number, colorB: number) {
    this.spawnSlashArc(midpoint, 0, Math.PI / 2, colorA, 0.4, 3.8, 0.42);
    this.spawnSlashArc(midpoint, Math.PI / 2, 0.25, colorB, 0.4, 3.6, 0.42);
    this.spawnMagicCircle(new THREE.Vector3(midpoint.x, groundHeightAt(midpoint.x, midpoint.z) + 0.05, midpoint.z), 0xffffff, 2.8, 0.72, 4.0);
    this.spawnBurst(midpoint, colorA, 34, 8.8, 4, 1.35);
    this.spawnBurst(midpoint, colorB, 34, 8.8, 4, 1.35);
    this.spawnBurst(midpoint, 0xffffff, 22, 6.5, 2, 1.25);
  }

  // Fight Beam Clash: Simultaneous dual elemental blast collision with shockwave rings
  public spawnFightBeamClash(
    midpoint: THREE.Vector3,
    fighterA: FighterId,
    fighterB: FighterId,
    colorA: number,
    colorB: number,
  ) {
    this.spawnSlashArc(midpoint, 0, Math.PI / 2, colorA, 0.5, 4.2, 0.48);
    this.spawnSlashArc(midpoint, Math.PI / 2, 0.25, colorB, 0.5, 4.0, 0.48);
    this.spawnMagicCircle(new THREE.Vector3(midpoint.x, groundHeightAt(midpoint.x, midpoint.z) + 0.05, midpoint.z), 0xffffff, 3.4, 0.85, 4.5);
    this.spawnMagicCircle(new THREE.Vector3(midpoint.x, groundHeightAt(midpoint.x, midpoint.z) + 0.10, midpoint.z), 0xfacc15, 2.6, 0.75, -4.5);
    this.spawnBurst(midpoint, colorA, 32, 9.2, 4, 1.35);
    this.spawnBurst(midpoint, colorB, 32, 9.2, 4, 1.35);
    this.spawnBurst(midpoint, 0xffffff, 24, 7.2, 2, 1.3);
    // Unleash both fighters' signature elemental power effects simultaneously at collision point!
    this.spawnCharacterSignatureVfx(fighterA, midpoint, 1, true, 'burst');
    this.spawnCharacterSignatureVfx(fighterB, midpoint, -1, true, 'burst');
  }

  public spawnUltimateBarrage(targetPos: THREE.Vector3, element: ElementKind, colorHex: number, count = 6) {
    const skyCenter = new THREE.Vector3(targetPos.x, targetPos.y + 4.8, targetPos.z);
    this.spawnMagicCircle(skyCenter, colorHex, 3.2, 1.05, -3.5);
    this.spawnMagicCircle(new THREE.Vector3(targetPos.x, groundHeightAt(targetPos.x, targetPos.z) + 0.05, targetPos.z), colorHex, 3.4, 1.15, 2.8);

    const palette = ELEMENT_PALETTES[element].colors;
    let spawned = 0;
    for (let i = 0; i < MAX_METEORS && spawned < count; i++) {
      const m = this.meteors[i];
      if (m.active) continue;
      m.active = true;
      m.delay = spawned * 0.065;
      m.age = 0;
      m.life = 0.28;
      m.impacted = false;
      m.element = element;
      m.colorHex = element === 'prism' ? palette[spawned % palette.length] : colorHex;

      const offsetX = (Math.random() - 0.5) * 2.1;
      const offsetZ = (Math.random() - 0.5) * 1.4;
      m.startPos.set(targetPos.x + offsetX * 1.35, targetPos.y + 4.9 + Math.random() * 0.8, targetPos.z + offsetZ);
      m.targetPos.set(targetPos.x + offsetX * 0.55, groundHeightAt(targetPos.x, targetPos.z) + 0.15, targetPos.z + offsetZ * 0.4);
      m.mat.color.setHex(m.colorHex);
      m.coreMat.color.setHex(0xffffff);
      m.group.position.copy(m.startPos);
      m.group.lookAt(m.targetPos);
      m.group.visible = false;
      spawned++;
    }
  }

  // Pure White Butterflies Flying INWARD onto the Fallen Character!
  public spawnButterflies(targetOrigin: THREE.Vector3, _unusedColor = 0xffffff, count = 22) {
    let spawned = 0;
    for (let i = 0; i < MAX_BUTTERFLIES && spawned < count; i++) {
      const bf = this.butterflies[i];
      if (bf.active) continue;
      bf.active = true;
      bf.age = 0;
      bf.life = 2.1 + Math.random() * 1.0;
      bf.targetOrigin.copy(targetOrigin);
      bf.startRadius = 2.6 + Math.random() * 1.9;
      bf.startY = targetOrigin.y + 1.85 + Math.random() * 1.75;
      bf.orbitSpeed = (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 1.6);
      bf.phase = (spawned / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.45;
      // Strictly Pure White Retre Butterflies
      bf.mat.color.setHex(spawned % 2 === 0 ? 0xffffff : 0xf8fafc);
      bf.mat.opacity = 0;
      bf.group.position.set(
        targetOrigin.x + Math.cos(bf.phase) * bf.startRadius,
        bf.startY,
        targetOrigin.z + Math.sin(bf.phase) * bf.startRadius,
      );
      bf.group.scale.setScalar(0.72 + Math.random() * 0.55);
      bf.group.visible = true;
      spawned++;
    }
  }

  public spawnSwordClashSparks(origin: THREE.Vector3, dirX: number, dirZ: number, heavy: boolean) {
    const count = heavy ? 26 : 14;
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const radial = (heavy ? 3.8 : 2.6) + Math.random() * (heavy ? 4.8 : 3.2);
      p.vel.set(
        dirX * (heavy ? 2.4 : 1.4) + Math.cos(angle) * radial,
        1.2 + Math.random() * (heavy ? 4.5 : 3.0),
        dirZ * (heavy ? 2.4 : 1.4) + Math.sin(angle) * radial,
      );
      p.age = 0;
      p.life = 0.24 + Math.random() * 0.22;
      p.scale = (heavy ? 0.95 : 0.72) * (0.65 + Math.random() * 0.65);
      p.gravity = 9.5;
      p.color.setHex(spawned % 3 === 0 ? 0xfff3b0 : spawned % 2 === 0 ? 0xffd85c : 0xf5d36b);
      spawned++;
    }
  }

  public spawnBloodImpact(origin: THREE.Vector3, dirX: number, dirZ: number, heavy: boolean) {
    this.spawnSwordClashSparks(origin, dirX, dirZ, heavy);
  }

  public spawnBloodFountain(_origin: THREE.Vector3, _count = 0) {
    // Gore/blood removed cleanly per user request.
  }

  public spawnGoreGibs(_origin: THREE.Vector3, _count = 0) {
    // Gore/gibs removed cleanly per user request.
  }

  public spawnIceShatter(origin: THREE.Vector3) {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < 68; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.3) * 0.9, (Math.random() - 0.5) * 0.5));
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.2 + Math.random() * 5.8;
      p.vel.set(Math.cos(angle) * speed, 2.5 + Math.random() * 5.5, Math.sin(angle) * speed);
      p.age = 0;
      p.life = 0.55 + Math.random() * 0.5;
      p.scale = 1.35 + Math.random() * 1.45;
      p.gravity = 13;
      p.color.setHex(spawned % 3 === 0 ? 0xffffff : spawned % 2 === 0 ? 0x38bdf8 : 0xe0f2fe);
      spawned++;
    }
  }

  // 1. Mitena: Real White Snow flurry drifting down + sharp icy glacier shards + light snowy mist
  public spawnSnowAndIce(origin: THREE.Vector3, count = 32, speed = 5.0, smokeScale = 1.0) {
    let spawned = 0;
    const snowCutoff = Math.floor(count * 0.65);
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.65, (Math.random() - 0.3) * 0.55, (Math.random() - 0.5) * 0.5));
      const theta = Math.random() * Math.PI * 2;
      const isSnow = spawned < snowCutoff;
      if (isSnow) {
        const s = speed * 0.36 * (0.5 + Math.random() * 0.9);
        p.vel.set(Math.cos(theta) * s, 0.8 + Math.random() * 1.9, Math.sin(theta) * s);
        p.age = 0;
        p.life = 0.78 + Math.random() * 0.55;
        p.scale = 0.9 + Math.random() * 0.75;
        p.gravity = 2.6;
        p.color.setHex(spawned % 3 === 0 ? 0xf8fafc : 0xffffff);
      } else {
        const s = speed * (0.75 + Math.random() * 0.85);
        p.vel.set(Math.cos(theta) * s, 2.2 + Math.random() * 3.8, Math.sin(theta) * s);
        p.age = 0;
        p.life = 0.42 + Math.random() * 0.35;
        p.scale = 1.2 + Math.random() * 0.85;
        p.gravity = 11.5;
        p.color.setHex(spawned % 2 === 0 ? 0xe0f2fe : 0x7dd3fc);
      }
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(2 * smokeScale));
      this.spawnSmokeCloud(origin, [0xffffff, 0xf8fafc, 0xe2e8f0], puffCount, 1.5, 0.24 * smokeScale, 0.62 * smokeScale, 0.7, 0.55, 0.20, 0);
    }
  }

  public spawnSmokeCloud(
    origin: THREE.Vector3,
    colors: number[],
    count = 4,
    speed = 2.2,
    scaleStart = 0.26,
    scaleEnd = 0.75,
    gravity = -1.4,
    life = 0.58,
    baseOpacity = 0.30,
    dirX = 0,
  ) {
    let spawned = 0;
    for (let i = 0; i < MAX_SMOKE_PUFFS && spawned < count; i++) {
      const sp = this.smokePuffs[i];
      if (sp.active) continue;
      sp.active = true;
      sp.age = 0;
      sp.life = life * (0.85 + Math.random() * 0.3);
      sp.gravity = gravity;
      sp.scaleStart = scaleStart * (0.85 + Math.random() * 0.3);
      sp.scaleEnd = scaleEnd * (0.85 + Math.random() * 0.35);
      sp.baseOpacity = baseOpacity;
      sp.rotSpeed = (Math.random() - 0.5) * 3.4;

      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.55 + Math.random() * 0.65);
      sp.mesh.position
        .copy(origin)
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.24, (Math.random() - 0.3) * 0.20, (Math.random() - 0.5) * 0.24));
      sp.vel.set(
        Math.cos(ang) * spd + dirX * speed * 0.5,
        0.45 + Math.random() * 1.15,
        Math.sin(ang) * spd,
      );
      sp.mat.color.setHex(colors[spawned % colors.length]);
      sp.mat.opacity = baseOpacity;
      sp.mesh.scale.setScalar(sp.scaleStart);
      sp.mesh.visible = true;
      spawned++;
    }
  }

  // 2. Pirena / Alipato: Real roaring flames + crackling embers + subtle heat smoke
  public spawnFireFlames(origin: THREE.Vector3, count = 28, speed = 5.8, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0xff1a00, 0xff5500, 0xf97316, 0xfbbf24, 0xfef9c3];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.42, (Math.random() - 0.4) * 0.35, (Math.random() - 0.5) * 0.42));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.45 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * s * 0.65, 3.6 + Math.random() * 5.2, Math.sin(theta) * s * 0.65);
      p.age = 0;
      p.life = 0.36 + Math.random() * 0.38;
      p.scale = 1.2 + Math.random() * 1.15;
      p.gravity = -6.4;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(2 * smokeScale));
      this.spawnSmokeCloud(origin, [0x451a03, 0x292524, 0x7c2d12], puffCount, 1.6, 0.22 * smokeScale, 0.64 * smokeScale, -2.0, 0.52, 0.20, 0);
    }
  }

  // 3. Amihan / Avilan: Swirling white & sky-mist Smoke Air clouds + gale ribbons
  public spawnWindGale(origin: THREE.Vector3, dirX: number, count = 26, speed = 6.2, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0xffffff, 0xf1f5f9, 0xe0f2fe, 0x93c5fd];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.35));
      const theta = Math.random() * Math.PI * 2;
      const vx = dirX * (speed * (0.8 + Math.random() * 0.8)) + Math.cos(theta) * 2.2;
      p.vel.set(vx, 1.5 + Math.sin(theta) * 3.2, Math.sin(theta) * 2.4);
      p.age = 0;
      p.life = 0.38 + Math.random() * 0.34;
      p.scale = 0.9 + Math.random() * 0.8;
      p.gravity = -1.8;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(
        origin,
        [0xffffff, 0xf1f5f9, 0xe0f2fe, 0xcbd5e1],
        puffCount,
        2.2,
        0.24 * smokeScale,
        0.72 * smokeScale,
        -1.4,
        0.54,
        0.26,
        dirX,
      );
    }
  }

  // 4. Danaya / Sari-a: Brown Smoke Earth + exploding boulders & emerald living thorns
  public spawnEarthDebris(origin: THREE.Vector3, count = 28, speed = 5.5, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0x78350f, 0x92400e, 0x573b26, 0x22c55e, 0x78716c];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.4));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.6 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * s, 3.2 + Math.random() * 5.0, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.44 + Math.random() * 0.4;
      p.scale = 1.4 + Math.random() * 1.15;
      p.gravity = 19.5;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(
        origin,
        [0x6b4226, 0x854d27, 0x78350f, 0x573b26, 0x713f12],
        puffCount,
        1.9,
        0.26 * smokeScale,
        0.78 * smokeScale,
        -0.85,
        0.58,
        0.30,
        0,
      );
    }
  }

  // 5. Alena / Agua: Real splashing ocean water torrent, falling droplets & seafoam rings
  public spawnWaterSurge(origin: THREE.Vector3, count = 28, speed = 5.6) {
    let spawned = 0;
    const colors = [0x0284c7, 0x06b6d4, 0x38bdf8, 0xbae6fd, 0xffffff];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.38, (Math.random() - 0.35) * 0.35, (Math.random() - 0.5) * 0.38));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.55 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * s, 3.4 + Math.random() * 5.0, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.42 + Math.random() * 0.36;
      p.scale = 1.1 + Math.random() * 0.9;
      p.gravity = 16.2;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    const groundSplash = new THREE.Vector3(origin.x, groundHeightAt(origin.x, origin.z) + 0.08, origin.z);
    this.spawnSlashArc(groundSplash, 0, 0, 0x38bdf8, 0.35, 1.95, 0.34);
  }

  // 6. Ether: Slithering serpent venom fangs & toxic spores
  public spawnEtherSnakeVfx(origin: THREE.Vector3, dirX: number, count = 26, speed = 5.2) {
    let spawned = 0;
    const colors = [0x10b981, 0x059669, 0x84cc16, 0x34d399, 0x064e3b];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.6 + Math.random() * 0.8);
      p.vel.set(dirX * s + Math.cos(theta) * 1.8, Math.sin(theta * 2) * 2.8 + 1.2, Math.sin(theta) * 2.2);
      p.age = 0;
      p.life = 0.45 + Math.random() * 0.35;
      p.scale = 1.15 + Math.random() * 0.85;
      p.gravity = -2.5;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
  }

  // 7. Avria: Dark & Purple occult smoke + violet magic arcs
  public spawnDarkPurpleMagic(origin: THREE.Vector3, count = 26, speed = 5.2, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0x9333ea, 0xa855f7, 0xc084fc, 0x581c87, 0x27272a, 0x18181b];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.6 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * s, 2.2 + Math.random() * 3.6, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.45 + Math.random() * 0.4;
      p.scale = 1.15 + Math.random() * 0.95;
      p.gravity = -2.2;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(origin, [0x18181b, 0x3b0764, 0x581c87, 0x7e22ce], puffCount, 1.8, 0.24 * smokeScale, 0.68 * smokeScale, -1.3, 0.56, 0.28, 0);
    }
  }

  // 8. Adhara: Dark & Purple spectral soul wisps + dark smoke
  public spawnSoulDarkWisps(origin: THREE.Vector3, count = 26, speed = 4.8, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0x9333ea, 0xa855f7, 0xd8b4fe, 0x4c1d95, 0x18181b, 0x6b21a8];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.45 + Math.random() * 0.7);
      p.vel.set(Math.cos(theta) * s, 3.2 + Math.random() * 4.0, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.52 + Math.random() * 0.42;
      p.scale = 1.1 + Math.random() * 0.9;
      p.gravity = -3.8;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(origin, [0x09090b, 0x2e1065, 0x581c87, 0x7e22ce], puffCount, 1.7, 0.22 * smokeScale, 0.66 * smokeScale, -1.5, 0.56, 0.28, 0);
    }
  }

  // 9. Arde: Dragon fire roaring magma hellfire blast + dragon smoke
  public spawnDragonFire(origin: THREE.Vector3, dirX: number, count = 30, speed = 6.8, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0xff2a00, 0xf97316, 0xfbbf24, 0xe11d48, 0xfef08a];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35));
      const theta = Math.random() * Math.PI * 2;
      const vx = dirX * (speed * (0.8 + Math.random() * 0.8)) + Math.cos(theta) * 2.4;
      p.vel.set(vx, 2.8 + Math.sin(theta) * 3.6, Math.sin(theta) * 2.2);
      p.age = 0;
      p.life = 0.42 + Math.random() * 0.38;
      p.scale = 1.35 + Math.random() * 1.1;
      p.gravity = -4.6;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(origin, [0x450a0a, 0x292524, 0x9a3412], puffCount, 1.9, 0.24 * smokeScale, 0.70 * smokeScale, -2.0, 0.54, 0.24, dirX);
    }
  }

  // 10. Emre: Celestial Devas Divine Yellow light god rays
  public spawnDivineLight(origin: THREE.Vector3, count = 26, speed = 5.4) {
    let spawned = 0;
    const colors = [0xfacc15, 0xfef08a, 0xfef9c3, 0xeab308, 0xf59e0b];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.6 + Math.random() * 0.85);
      p.vel.set(Math.cos(theta) * s, 2.8 + Math.random() * 4.2, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.48 + Math.random() * 0.4;
      p.scale = 1.15 + Math.random() * 0.9;
      p.gravity = -3.0;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
  }

  // 11. Gargan: True dense Dark Black/Charcoal Smoke + Purple Dark Gem magic
  public spawnDarkSmoke(origin: THREE.Vector3, count = 26, speed = 4.2, smokeScale = 1.0) {
    let spawned = 0;
    const colors = [0x09090b, 0x18181b, 0x27272a, 0x6b21a8, 0x9333ea, 0xa855f7];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.4));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.7);
      p.vel.set(Math.cos(theta) * s, 1.8 + Math.random() * 3.0, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.65 + Math.random() * 0.5;
      p.scale = 1.45 + Math.random() * 1.1;
      p.gravity = -1.6;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(3 * smokeScale));
      this.spawnSmokeCloud(
        origin,
        [0x09090b, 0x18181b, 0x27272a, 0x3b0764, 0x581c87],
        puffCount,
        1.8,
        0.26 * smokeScale,
        0.78 * smokeScale,
        -1.1,
        0.60,
        0.34,
        0,
      );
    }
  }

  // 12. Minea: 4 Combined Elements simultaneous blast (Fire + Water + Air Smoke + Brown/Green Earth Smoke)
  public spawnQuadElements(origin: THREE.Vector3, count = 36, speed = 5.8, smokeScale = 1.0) {
    let spawned = 0;
    const elColors = [
      0xef4444, // Fire (Ruby)
      0x06b6d4, // Water (Aqua)
      0xf8fafc, // Air (White Mist)
      0x22c55e, // Earth (Emerald)
    ];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.38, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.38));
      const elIdx = spawned % 4;
      const baseAngle = elIdx * (Math.PI / 2) + (Math.random() - 0.5) * 0.85;
      const s = speed * (0.65 + Math.random() * 0.8);
      p.vel.set(Math.cos(baseAngle) * s, 2.5 + Math.random() * 4.0, Math.sin(baseAngle) * s);
      p.age = 0;
      p.life = 0.45 + Math.random() * 0.38;
      p.scale = 1.18 + Math.random() * 0.9;
      p.gravity = elIdx === 3 ? 16.0 : elIdx === 1 ? 13.0 : elIdx === 0 ? -4.5 : -2.0;
      p.color.setHex(elIdx === 3 && spawned % 8 === 7 ? 0x78350f : elColors[elIdx]);
      spawned++;
    }
    if (smokeScale > 0) {
      const puffCount = Math.max(1, Math.round(2 * smokeScale));
      this.spawnSmokeCloud(origin, [0xffffff, 0xe0f2fe], puffCount, 1.6, 0.22 * smokeScale, 0.62 * smokeScale, -1.5, 0.50, 0.22, 0);
      this.spawnSmokeCloud(origin, [0x78350f, 0x6b4226], puffCount, 1.5, 0.22 * smokeScale, 0.64 * smokeScale, -0.8, 0.52, 0.24, 0);
    }
  }

  // 13. Cassiopea: True Lavender astral energy
  public spawnAstralPurpleGold(origin: THREE.Vector3, count = 26, speed = 5.2) {
    let spawned = 0;
    const colors = [0xc4b5fd, 0xa78bfa, 0xddd6fe, 0xede9fe, 0xf5f3ff];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.6 + Math.random() * 0.82);
      p.vel.set(Math.cos(theta) * s, 2.4 + Math.random() * 3.6, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.46 + Math.random() * 0.4;
      p.scale = 1.1 + Math.random() * 0.85;
      p.gravity = -2.0;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
  }

  // 14. Haliya: Real 3D Silver Cratered Moon + lunar starlight motes
  public spawnRealMoon(origin: THREE.Vector3, scale = 1.0, life = 1.15) {
    for (let i = 0; i < MAX_MOONS; i++) {
      const m = this.moons[i];
      if (m.active) continue;
      m.active = true;
      m.age = 0;
      m.life = life;
      m.baseScale = scale;
      m.group.position.set(origin.x, Math.max(origin.y + 1.55, 2.65), origin.z - 0.45);
      m.group.scale.setScalar(0.2);
      m.sphereMat.opacity = 0.92;
      m.haloMat.opacity = 0.42;
      m.group.visible = true;
      return;
    }
  }

  public spawnMoonlightLuminescence(origin: THREE.Vector3, count = 24, speed = 4.6) {
    let spawned = 0;
    const colors = [0xffffff, 0xe2e8f0, 0xcbd5e1, 0x93c5fd, 0xf8fafc];
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35));
      const theta = Math.random() * Math.PI * 2;
      const s = speed * (0.55 + Math.random() * 0.8);
      p.vel.set(Math.cos(theta) * s, 2.2 + Math.random() * 3.4, Math.sin(theta) * s);
      p.age = 0;
      p.life = 0.48 + Math.random() * 0.42;
      p.scale = 1.05 + Math.random() * 0.8;
      p.gravity = -1.2;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
  }

  private spawnPatternParticles(
    origin: THREE.Vector3,
    count: number,
    speed: number,
    colors: number[],
    shape:
      | 'snowflake6'
      | 'seismicFountain'
      | 'crownSplash'
      | 'galeSpiral'
      | 'phoenixV'
      | 'fourGemQuad'
      | 'astrolabeCross'
      | 'voidImplode'
      | 'soulHelix'
      | 'hexBurst'
      | 'venomCorkscrew'
      | 'sunCross12'
      | 'dragonCone'
      | 'lunarCrescent'
      | 'bubbleColumn'
      | 'fireflyZigzag'
      | 'sporeDome'
      | 'quillChevron'
      | 'coronaRing'
      | 'pressureHalo'
      | 'jadeOctagon'
      | 'auroraCurtain'
      | 'sonicRings'
      | 'chakramTwin',
    dirX: number,
    scaleMult = 1.0,
  ) {
    const sign = dirX >= 0 ? 1 : -1;
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.floating = false;
      p.floatSeed = spawned * 0.61 + Math.random() * 0.5;
      p.drag = 0.25;
      p.gravity = 2.0;
      p.life = 0.42 + Math.random() * 0.34;
      p.scale = (0.95 + Math.random() * 0.7) * scaleMult;
      p.color.setHex(colors[spawned % colors.length]);
      p.pos.copy(origin);

      const u = count > 1 ? spawned / count : 0;
      const a = u * Math.PI * 2;
      const jitter = (Math.random() - 0.5) * 0.45;

      switch (shape) {
        case 'snowflake6': {
          const arm = (spawned % 6) * (Math.PI / 3);
          const dist = 0.45 + ((spawned / 6) % 3) * 0.32 + Math.random() * 0.2;
          p.vel.set(Math.cos(arm) * speed * dist, Math.sin(arm) * speed * dist + 0.5, jitter * 1.4);
          p.gravity = 1.4;
          p.floating = true;
          p.drag = 2.2;
          p.life = 0.58 + Math.random() * 0.32;
          p.scale = (0.9 + Math.random() * 0.55) * scaleMult;
          break;
        }
        case 'seismicFountain': {
          const spread = (Math.random() - 0.5) * 2.2;
          p.pos.set(origin.x + Math.cos(a) * 0.65, origin.y - 0.55, origin.z + Math.sin(a) * 0.65);
          p.vel.set(Math.cos(a) * speed * (0.45 + Math.random() * 0.35), 4.2 + Math.random() * 3.8, Math.sin(a) * speed * 0.45 + spread * 0.2);
          p.gravity = 11.5;
          p.scale = (1.35 + Math.random() * 0.85) * scaleMult;
          break;
        }
        case 'crownSplash': {
          const tier = spawned % 2 === 0 ? 1.0 : 0.62;
          p.vel.set(Math.cos(a) * speed * tier * 0.82, 2.8 + (1 - tier) * 3.5 + Math.random() * 1.4, Math.sin(a) * speed * tier * 0.82);
          p.gravity = 9.2;
          p.life = 0.48 + Math.random() * 0.26;
          break;
        }
        case 'galeSpiral': {
          const twist = u * Math.PI * 5;
          p.vel.set(sign * speed * (0.85 + Math.random() * 0.45), Math.sin(twist) * speed * 0.42 + 0.4, Math.cos(twist) * speed * 0.48);
          p.gravity = -0.9;
          p.drag = 1.6;
          p.life = 0.42 + Math.random() * 0.24;
          break;
        }
        case 'phoenixV': {
          const wing = spawned % 2 === 0 ? 1 : -1;
          const reach = 0.35 + Math.random() * 0.8;
          p.vel.set(sign * speed * reach * 0.55, wing * speed * 0.38 + 2.4 + Math.random() * 1.6, wing * speed * (0.35 + reach * 0.45));
          p.gravity = -3.8;
          p.scale = (1.1 + Math.random() * 0.8) * scaleMult;
          break;
        }
        case 'fourGemQuad': {
          const q = spawned % 4;
          const qAng = q * (Math.PI / 2) + jitter * 0.25;
          p.color.setHex([0xef4444, 0x7dd3fc, 0x06b6d4, 0x22c55e][q]);
          p.vel.set(Math.cos(qAng) * speed * (0.72 + Math.random() * 0.4), Math.sin(qAng) * speed * (0.72 + Math.random() * 0.4) + 0.6, jitter * 1.5);
          p.gravity = 1.2;
          p.drag = 1.4;
          p.scale = (1.15 + Math.random() * 0.65) * scaleMult;
          break;
        }
        case 'astrolabeCross': {
          const ring = spawned % 2;
          const rVel = speed * (0.72 + Math.random() * 0.22);
          p.vel.set(
            Math.cos(a) * rVel,
            (ring === 0 ? Math.sin(a) : -Math.sin(a)) * rVel * 0.72,
            Math.sin(a) * rVel * (ring === 0 ? 0.5 : -0.5),
          );
          p.floating = true;
          p.gravity = -0.6;
          p.drag = 2.4;
          p.life = 0.62 + Math.random() * 0.32;
          break;
        }
        case 'voidImplode': {
          const rad = 1.15 + Math.random() * 0.45;
          p.pos.set(origin.x + Math.cos(a) * rad, origin.y + Math.sin(a) * rad * 0.65, origin.z + Math.sin(a * 2) * 0.5);
          p.vel.set(-Math.cos(a) * speed * 0.48, 0.8 + Math.random() * 1.8, -Math.sin(a) * speed * 0.35);
          p.gravity = -1.1;
          p.drag = 1.8;
          p.scale = (1.35 + Math.random() * 0.85) * scaleMult;
          p.life = 0.56 + Math.random() * 0.34;
          break;
        }
        case 'soulHelix': {
          const strand = spawned % 2 === 0 ? 1 : -1;
          const ang = u * Math.PI * 6 + strand * Math.PI;
          p.pos.set(origin.x + Math.cos(ang) * 0.55, origin.y - 0.6 + u * 0.6, origin.z + Math.sin(ang) * 0.55);
          p.vel.set(Math.cos(ang) * speed * 0.38, 2.8 + u * 3.4, Math.sin(ang) * speed * 0.38);
          p.floating = true;
          p.gravity = -2.4;
          p.drag = 1.5;
          p.life = 0.68 + Math.random() * 0.35;
          break;
        }
        case 'hexBurst': {
          const corner = Math.floor(u * 6) * (Math.PI / 3);
          const edge = (spawned % 4) / 4;
          const px = Math.cos(corner) * (0.4 + edge * 0.65);
          const py = Math.sin(corner) * (0.4 + edge * 0.65);
          p.vel.set(px * speed * 0.92, py * speed * 0.92 + 0.6, jitter * 1.6);
          p.gravity = -1.4;
          p.scale = (1.15 + Math.random() * 0.75) * scaleMult;
          break;
        }
        case 'venomCorkscrew': {
          const strand = spawned % 2 === 0 ? 1 : -1;
          const ang = u * Math.PI * 6 + (strand < 0 ? Math.PI : 0);
          p.vel.set(sign * speed * (0.72 + Math.random() * 0.42), Math.sin(ang) * speed * 0.36 + 0.4, Math.cos(ang) * speed * 0.36);
          p.gravity = 1.6;
          p.drag = 1.2;
          p.scale = (1.1 + Math.random() * 0.65) * scaleMult;
          break;
        }
        case 'sunCross12': {
          const ray = (spawned % 12) * (Math.PI / 6);
          const burst = 0.55 + (spawned % 3) * 0.25;
          p.vel.set(Math.cos(ray) * speed * burst, Math.sin(ray) * speed * burst + 0.8, jitter * 0.9);
          p.gravity = -1.2;
          p.drag = 2.0;
          p.life = 0.52 + Math.random() * 0.28;
          break;
        }
        case 'dragonCone': {
          const spreadY = (Math.random() - 0.35) * 4.2;
          const spreadZ = (Math.random() - 0.5) * 3.4;
          p.vel.set(sign * speed * (0.75 + Math.random() * 0.65), spreadY + 2.2, spreadZ);
          p.gravity = 3.2;
          p.scale = (1.35 + Math.random() * 0.9) * scaleMult;
          break;
        }
        case 'lunarCrescent': {
          const side = spawned % 2 === 0 ? 1 : -1;
          const arc = (u * Math.PI * 1.3 - Math.PI * 0.65) + side * 0.3;
          p.vel.set(Math.cos(arc) * speed * 0.6 * side, Math.sin(arc) * speed * 0.68 + 1.0, jitter * 0.9);
          p.floating = true;
          p.gravity = -1.4;
          p.drag = 2.5;
          p.life = 0.68 + Math.random() * 0.35;
          break;
        }
        case 'bubbleColumn': {
          const ang = u * Math.PI * 8;
          p.pos.set(origin.x + Math.cos(ang) * 0.52, origin.y - 0.55, origin.z + Math.sin(ang) * 0.52);
          p.vel.set(Math.cos(ang) * speed * 0.28, 3.6 + Math.random() * 3.6, Math.sin(ang) * speed * 0.28);
          p.floating = true;
          p.gravity = -2.2;
          p.drag = 1.6;
          p.scale = (1.1 + Math.random() * 0.75) * scaleMult;
          break;
        }
        case 'fireflyZigzag': {
          const rndA = Math.random() * Math.PI * 2;
          const rndP = (Math.random() - 0.35) * Math.PI;
          p.vel.set(Math.cos(rndA) * Math.cos(rndP) * speed * 1.05, Math.sin(rndP) * speed * 0.9 + 1.6, Math.sin(rndA) * Math.cos(rndP) * speed * 0.95);
          p.floating = true;
          p.gravity = -1.8;
          p.drag = 2.8;
          p.life = 0.45 + Math.random() * 0.36;
          break;
        }
        case 'sporeDome': {
          const theta = u * Math.PI * 2 * 3;
          const elev = 0.2 + u * 1.2;
          p.vel.set(Math.cos(theta) * Math.cos(elev) * speed * 0.75, Math.sin(elev) * speed * 0.72 + 1.2, Math.sin(theta) * Math.cos(elev) * speed * 0.75);
          p.floating = true;
          p.gravity = -1.6;
          p.drag = 2.6;
          p.life = 0.78 + Math.random() * 0.4;
          break;
        }
        case 'quillChevron': {
          const side = spawned % 2 === 0 ? 1 : -1;
          const row = (spawned % 6) / 6;
          p.vel.set(sign * speed * (1.05 - row * 0.35), (row - 0.3) * 3.8 + side * 0.9, side * row * speed * 0.48);
          p.gravity = -0.6;
          p.drag = 1.2;
          p.life = 0.4 + Math.random() * 0.22;
          break;
        }
        case 'coronaRing': {
          p.vel.set(Math.cos(a) * speed * 0.92, 1.8 + Math.sin(a * 4) * 1.6 + Math.random() * 1.2, Math.sin(a) * speed * 0.92);
          p.gravity = 7.4;
          p.scale = (1.25 + Math.random() * 0.75) * scaleMult;
          break;
        }
        case 'pressureHalo': {
          p.vel.set(Math.cos(a) * speed * 0.88, (Math.random() - 0.5) * 1.1, Math.sin(a) * speed * 0.88);
          p.floating = true;
          p.gravity = -0.4;
          p.drag = 2.4;
          p.life = 0.62 + Math.random() * 0.32;
          p.scale = (1.2 + Math.random() * 0.6) * scaleMult;
          break;
        }
        case 'jadeOctagon': {
          const oct = Math.floor(u * 8) * (Math.PI / 4);
          p.pos.set(origin.x + Math.cos(oct) * 0.9, origin.y - 0.6, origin.z + Math.sin(oct) * 0.9);
          p.vel.set(Math.cos(oct) * speed * 0.4, 3.6 + Math.random() * 3.2, Math.sin(oct) * speed * 0.4);
          p.gravity = 8.4;
          p.scale = (1.35 + Math.random() * 0.8) * scaleMult;
          break;
        }
        case 'auroraCurtain': {
          const xSpan = (u - 0.5) * 2.4;
          p.pos.set(origin.x + xSpan, origin.y - 0.4 + Math.sin(u * Math.PI * 3) * 0.6, origin.z + Math.cos(u * Math.PI * 2) * 0.35);
          p.vel.set(sign * 1.2 + Math.sin(u * Math.PI * 4) * 1.6, 2.2 + Math.random() * 2.2, Math.cos(u * Math.PI * 3) * 1.2);
          p.floating = true;
          p.gravity = -1.6;
          p.drag = 2.4;
          p.life = 0.72 + Math.random() * 0.34;
          break;
        }
        case 'sonicRings': {
          const ringTier = spawned % 3;
          const rSpd = speed * (0.45 + ringTier * 0.28);
          p.vel.set(Math.cos(a) * rSpd * 0.65, Math.sin(a) * rSpd * 0.85, Math.cos(a * 2) * 0.9);
          p.floating = true;
          p.gravity = -0.35;
          p.drag = 2.1;
          p.life = 0.52 + ringTier * 0.14;
          break;
        }
        case 'chakramTwin': {
          const tilt = spawned % 2 === 0 ? 0.55 : -0.55;
          p.vel.set(Math.cos(a) * speed * 0.92, Math.sin(a) * speed * tilt + 0.5, Math.sin(a) * speed * 0.75);
          p.gravity = 1.8;
          p.drag = 1.3;
          p.scale = (1.15 + Math.random() * 0.65) * scaleMult;
          break;
        }
      }
      spawned++;
    }
  }

  // Master dispatcher routing all 24 characters to their own distinct elemental particle burst shape & palette
  public spawnCharacterSignatureVfx(
    fighterId: FighterId,
    pos: THREE.Vector3,
    dirX: number,
    isSuper = false,
    kind: 'wave' | 'strike' | 'beam' | 'burst' | 'ult' | 'impact' = 'burst',
  ) {
    const mult = isSuper || kind === 'ult' ? 1.38 : kind === 'wave' ? 0.72 : kind === 'impact' ? 0.78 : 1.0;
    const baseCount = Math.round((kind === 'ult' ? 40 : kind === 'burst' ? 30 : kind === 'strike' ? 24 : kind === 'beam' ? 18 : 18) * mult);
    const speed = kind === 'ult' ? 7.6 : kind === 'burst' ? 6.4 : kind === 'strike' ? 5.8 : 5.2;
    const smokeScale = kind === 'beam' ? 0.35 : kind === 'impact' ? 0.4 : kind === 'wave' ? 0.35 : kind === 'ult' ? 0.95 : 0.7;
    const pScale = kind === 'ult' ? 1.25 : kind === 'wave' ? 0.88 : 1.02;

    switch (fighterId) {
      case 'mitena':
        this.spawnPatternParticles(pos, baseCount, speed, [0xffffff, 0xe0f2fe, 0x7dd3fc, 0x38bdf8], 'snowflake6', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0xe0f2fe, 0xbae6fd], Math.max(1, Math.round(2 * smokeScale)), 1.5, 0.2 * smokeScale, 0.56 * smokeScale, -0.9, 0.5, 0.2, 0);
        break;
      case 'danaya':
        this.spawnPatternParticles(pos, baseCount, speed, [0x22c55e, 0x86efac, 0x713f12, 0xca8a04], 'seismicFountain', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x6b4226, 0x78350f], Math.max(1, Math.round(2 * smokeScale)), 1.7, 0.2 * smokeScale, 0.58 * smokeScale, -0.8, 0.52, 0.24, dirX * 0.3);
        break;
      case 'alena':
        this.spawnPatternParticles(pos, baseCount, speed, [0xf0fdfa, 0x06b6d4, 0x38bdf8, 0x0284c7], 'crownSplash', dirX, pScale);
        break;
      case 'amihan':
        this.spawnPatternParticles(pos, baseCount, speed * 1.12, [0xffffff, 0xbae6fd, 0x93c5fd, 0x38bdf8], 'galeSpiral', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0xffffff, 0xe0f2fe], Math.max(1, Math.round(2 * smokeScale)), 1.9, 0.18 * smokeScale, 0.5 * smokeScale, -1.2, 0.44, 0.18, dirX);
        break;
      case 'pirena':
        this.spawnPatternParticles(pos, baseCount, speed * 1.06, [0xfffbeb, 0xff5a1f, 0xef4444, 0xb91c1c], 'phoenixV', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x7c2d12, 0x292524], Math.max(1, Math.round(2 * smokeScale)), 1.8, 0.2 * smokeScale, 0.54 * smokeScale, -1.8, 0.48, 0.2, dirX * 0.4);
        break;
      case 'minea':
        this.spawnPatternParticles(pos, Math.round(baseCount * 1.12), speed, [0xef4444, 0x7dd3fc, 0x06b6d4, 0x22c55e], 'fourGemQuad', dirX, pScale);
        break;
      case 'cassiopea':
        this.spawnPatternParticles(pos, baseCount, speed, [0xf5f3ff, 0xc4b5fd, 0xa78bfa, 0xfde047], 'astrolabeCross', dirX, pScale);
        break;
      case 'gargan':
        this.spawnPatternParticles(pos, baseCount, speed * 0.92, [0x09090b, 0x27272a, 0x7e22ce, 0xa855f7], 'voidImplode', dirX, pScale * 1.1);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x09090b, 0x2e1065, 0x581c87], Math.max(1, Math.round(3 * smokeScale)), 1.6, 0.24 * smokeScale, 0.66 * smokeScale, -1.2, 0.58, 0.28, 0);
        break;
      case 'adhara':
        this.spawnPatternParticles(pos, baseCount, speed * 0.94, [0xf3e8ff, 0xd946ef, 0x9333ea, 0x4c1d95], 'soulHelix', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x1e1b4b, 0x6b21a8], Math.max(1, Math.round(2 * smokeScale)), 1.6, 0.2 * smokeScale, 0.56 * smokeScale, -1.5, 0.52, 0.24, 0);
        break;
      case 'avria':
        this.spawnPatternParticles(pos, baseCount, speed, [0xf3e8ff, 0xa855f7, 0xe11d48, 0x581c87], 'hexBurst', dirX, pScale);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x18181b, 0x581c87, 0x7e22ce], Math.max(1, Math.round(2 * smokeScale)), 1.7, 0.2 * smokeScale, 0.58 * smokeScale, -1.3, 0.52, 0.24, 0);
        break;
      case 'ether':
        this.spawnPatternParticles(pos, baseCount, speed, [0x10b981, 0xa3e635, 0xecfccb, 0xa855f7], 'venomCorkscrew', dirX, pScale);
        break;
      case 'emre':
        this.spawnPatternParticles(pos, baseCount, speed * 1.08, [0xffffff, 0xfef08a, 0xfacc15, 0xeab308], 'sunCross12', dirX, pScale);
        break;
      case 'arde':
        this.spawnPatternParticles(pos, baseCount, speed * 1.12, [0xfef08a, 0xf97316, 0xea580c, 0x991b1b], 'dragonCone', dirX, pScale * 1.1);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x450a0a, 0x292524], Math.max(1, Math.round(2 * smokeScale)), 1.9, 0.22 * smokeScale, 0.62 * smokeScale, -1.9, 0.52, 0.24, dirX);
        break;
      case 'haliya':
        this.spawnPatternParticles(pos, baseCount, speed * 0.94, [0xffffff, 0xe2e8f0, 0x67e8f9, 0x93c5fd], 'lunarCrescent', dirX, pScale);
        if (kind === 'ult' && fighterId === 'haliya') {
          this.spawnRealMoon(pos, 1.35, 1.25);
        }
        break;
      case 'agua':
        this.spawnPatternParticles(pos, baseCount, speed, [0xe0f2fe, 0x7dd3fc, 0x0284c7, 0x38bdf8], 'bubbleColumn', dirX, pScale);
        break;
      case 'alipato':
        this.spawnPatternParticles(pos, baseCount, speed * 1.1, [0xffffff, 0xfef08a, 0xff6b00, 0xef4444], 'fireflyZigzag', dirX, pScale * 0.95);
        break;
      case 'sari_a':
        this.spawnPatternParticles(pos, baseCount, speed * 0.92, [0xfef3c7, 0x4ade80, 0x22c55e, 0xfde047], 'sporeDome', dirX, pScale);
        break;
      case 'avilan':
        this.spawnPatternParticles(pos, baseCount, speed * 1.15, [0xffffff, 0xbae6fd, 0x38bdf8, 0xfef08a], 'quillChevron', dirX, pScale);
        break;
      case 'lavanea':
        this.spawnPatternParticles(pos, baseCount, speed * 1.05, [0xfef08a, 0xfb923c, 0xf97316, 0xb91c1c], 'coronaRing', dirX, pScale * 1.08);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x7c2d12, 0x27272a], Math.max(1, Math.round(2 * smokeScale)), 1.6, 0.2 * smokeScale, 0.56 * smokeScale, -1.7, 0.48, 0.2, 0);
        break;
      case 'celebes':
        this.spawnPatternParticles(pos, baseCount, speed * 0.95, [0xa5f3fc, 0x0ea5e9, 0x0369a1, 0x4f46e5], 'pressureHalo', dirX, pScale);
        break;
      case 'harahem':
        this.spawnPatternParticles(pos, baseCount, speed, [0x22c55e, 0x16a34a, 0xfbbf24, 0x78350f], 'jadeOctagon', dirX, pScale * 1.08);
        if (smokeScale > 0) this.spawnSmokeCloud(pos, [0x78350f, 0x365314], Math.max(1, Math.round(2 * smokeScale)), 1.5, 0.2 * smokeScale, 0.54 * smokeScale, -0.7, 0.5, 0.22, 0);
        break;
      case 'erenea':
        this.spawnPatternParticles(pos, baseCount, speed * 0.95, [0xffffff, 0xe0f2fe, 0x7dd3fc, 0xa5f3fc], 'auroraCurtain', dirX, pScale);
        break;
      case 'lira':
        this.spawnPatternParticles(pos, baseCount, speed, [0xf0f9ff, 0x38bdf8, 0xfbbf24, 0xfde047], 'sonicRings', dirX, pScale);
        break;
      case 'mira':
        this.spawnPatternParticles(pos, baseCount, speed * 1.08, [0xfef08a, 0xef4444, 0xf97316, 0xfb7185], 'chakramTwin', dirX, pScale);
        break;
      default:
        this.spawnElementalBurst(pos, ELEMENT_OF_FIGHTER[fighterId] || 'fire', baseCount, 5.5);
        break;
    }
  }

  // Follow-through ("pa sunod effect") bursts for fire, water, air smoke, and brown earth smoke
  public spawnElementalFollowPulse(fighterId: FighterId, pos: THREE.Vector3, dirX: number) {
    if (fighterId === 'pirena' || fighterId === 'alipato' || fighterId === 'arde' || fighterId === 'lavanea' || fighterId === 'mira') {
      this.spawnElementalBurst(pos, 'fire', 8, 3.6, 0.95);
      this.spawnSmokeCloud(pos, [0x7c2d12, 0x292524], 1, 1.3, 0.16, 0.44, -2.0, 0.44, 0.18, dirX * 0.4);
    } else if (fighterId === 'alena' || fighterId === 'agua' || fighterId === 'celebes') {
      this.spawnElementalBurst(pos, 'water', 9, 4.0, 0.95);
      const splashGround = new THREE.Vector3(pos.x, groundHeightAt(pos.x, pos.z) + 0.06, pos.z);
      this.spawnSlashArc(splashGround, 0, 0, 0x38bdf8, 0.25, 1.25, 0.26);
    } else if (fighterId === 'amihan' || fighterId === 'avilan' || fighterId === 'erenea' || fighterId === 'lira') {
      this.spawnSmokeCloud(pos, [0xffffff, 0xe0f2fe, 0xcbd5e1], 2, 1.9, 0.18, 0.48, -1.4, 0.46, 0.22, dirX);
    } else if (fighterId === 'danaya' || fighterId === 'sari_a' || fighterId === 'harahem') {
      this.spawnSmokeCloud(pos, [0x6b4226, 0x854d27, 0x78350f], 2, 1.7, 0.18, 0.52, -0.75, 0.50, 0.26, dirX);
    }
  }

  public spawnSlashArc(
    pos: THREE.Vector3,
    yaw: number,
    tilt: number,
    colorHex: number,
    startScale = 0.85,
    endScale = 2.15,
    life = 0.22,
  ) {
    for (let i = 0; i < MAX_SLASH_RINGS; i++) {
      const r = this.slashRings[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.life = life;
        r.startScale = startScale;
        r.endScale = endScale;
        r.mat.color.setHex(colorHex);
        r.mat.opacity = 0.58;
        r.mesh.position.copy(pos);
        r.mesh.rotation.set(Math.PI / 2 + tilt, 0, -yaw - Math.PI * 0.35);
        r.mesh.scale.setScalar(startScale);
        r.mesh.visible = true;
        return;
      }
    }
  }

  public spawnGuardPulse(pos: THREE.Vector3, colorHex: number, perfect = false) {
    const wardPos = this._tmpPos.copy(pos);
    wardPos.y += 1.15;
    this.spawnSlashArc(
      wardPos,
      0,
      Math.PI / 2,
      perfect ? 0xfacc15 : colorHex,
      perfect ? 0.55 : 0.42,
      perfect ? 2.45 : 1.55,
      perfect ? 0.34 : 0.22,
    );
    if (perfect) {
      this.spawnSlashArc(wardPos, Math.PI / 2, 0.2, 0xffffff, 0.45, 2.2, 0.3);
      this.spawnBurst(wardPos, 0xfacc15, 22, 7.2, 4, 1.15);
    } else {
      this.spawnBurst(wardPos, colorHex, 6, 3.2, -1.5, 0.68);
    }
  }

  public spawnLandingDust(pos: THREE.Vector3, colorHex = 0xcbd5e1) {
    const gy = groundHeightAt(pos.x, pos.z) + 0.05;
    const groundPos = this._tmpPos.set(pos.x, gy, pos.z);
    this.spawnSlashArc(groundPos, 0, 0, colorHex, 0.4, 1.65, 0.26);
    this.spawnBurst(groundPos, colorHex, 10, 3.6, 5.5, 0.72);
  }

  // Keep spawnEnergyWave backwards-compatible alias delegating to spawnSignatureWave
  public spawnEnergyWave(
    origin: THREE.Vector3,
    dirX: number,
    dirZ: number,
    colorHex: number,
    isSuper = false,
    element: ElementKind = 'ice',
  ) {
    const fallbackId: FighterId =
      element === 'poison'
        ? 'ether'
        : element === 'lunar'
          ? 'haliya'
          : element === 'prism'
            ? 'minea'
            : 'mitena';
    this.spawnSignatureWave(origin, dirX, dirZ, fallbackId, isSuper);
    void colorHex;
  }

  // Slot 3 Beam (Unified 3D Beam architecture colored & sparkled per element)
  public spawnBeam(
    origin: THREE.Vector3,
    dirX: number,
    colorHex: number,
    length = 6.8,
    radiusScale = 1.0,
    element: ElementKind = 'ice',
  ) {
    for (let i = 0; i < MAX_BEAMS; i++) {
      const b = this.beams[i];
      if (!b.active) {
        b.active = true;
        b.age = 0;
        b.life = 0.58;
        b.length = length;
        b.radiusScale = radiusScale;
        b.dirX = dirX >= 0 ? 1 : -1;
        b.element = element;

        const isClearWater = element === 'water';
        const isPureDarkGargan =
          element === 'dark' &&
          (colorHex === FIGHTER_ACCENT_NUM.gargan || colorHex === 0x4c1d95 || colorHex === 0x3b0764);
        const isMedDarkAvria =
          element === 'dark' &&
          !isPureDarkGargan &&
          (colorHex === FIGHTER_ACCENT_NUM.avria || colorHex === 0x581c87 || colorHex === 0x6d28d9);
        const isLightPurpleCassiopea =
          element === 'lunar' &&
          (colorHex === FIGHTER_ACCENT_NUM.cassiopea || colorHex === 0xc084fc || colorHex === 0xd8b4fe);
        const darkTier: 0 | 1 | 2 = isPureDarkGargan ? 2 : isMedDarkAvria ? 1 : 0;
        const isDarkBeam = darkTier > 0;

        const resolvedOuterHex = isClearWater
          ? 0x2dd4bf
          : darkTier === 2
            ? 0x3b0764
            : darkTier === 1
              ? 0x581c87
              : isLightPurpleCassiopea
                ? 0xc084fc
                : colorHex;
        const resolvedSealHex = isClearWater
          ? 0x06b6d4
          : darkTier === 2
            ? 0x4c1d95
            : darkTier === 1
              ? 0x6b21a8
              : isLightPurpleCassiopea
                ? 0xd8b4fe
                : colorHex;
        const coreTint =
          isClearWater
            ? 0xe6fffb
            : darkTier === 2
              ? 0x581c87
              : darkTier === 1
                ? 0x9333ea
                : isLightPurpleCassiopea
                  ? 0xe9d5ff
                  : element === 'fire'
                    ? 0xfef08a
                    : element === 'poison'
                      ? 0xd9f99d
                      : element === 'dark'
                        ? 0xc084fc
                        : element === 'prism'
                          ? 0xfef9c3
                          : 0xffffff;

        b.colorHex = resolvedOuterHex;
        b.darkTier = darkTier;
        b.isClearWater = isClearWater;
        b.isLightPurple = isLightPurpleCassiopea;
        b.lightningTimer = 0;

        b.coreMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
        b.outerMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
        b.sealMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
        b.sealInnerMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;

        b.coreMat.color.setHex(coreTint);
        b.coreMat.opacity = darkTier === 2 ? 0.84 : darkTier === 1 ? 0.76 : isClearWater ? 0.42 : 0.50;
        b.outerMat.color.setHex(resolvedOuterHex);
        b.outerMat.opacity = darkTier === 2 ? 0.66 : darkTier === 1 ? 0.56 : isClearWater ? 0.28 : 0.36;
        b.sealMat.color.setHex(resolvedSealHex);
        b.sealMat.opacity = darkTier === 2 ? 0.78 : darkTier === 1 ? 0.72 : isClearWater ? 0.56 : 0.62;
        b.sealInnerMat.color.setHex(coreTint);
        b.sealInnerMat.opacity = darkTier === 2 ? 0.68 : darkTier === 1 ? 0.62 : isClearWater ? 0.48 : 0.52;
        b.gemMat.color.setHex(resolvedSealHex);
        b.gemMat.emissive.setHex(resolvedSealHex);

        b.group.position.copy(origin);
        b.group.rotation.y = dirX >= 0 ? 0 : Math.PI;
        b.shaftGroup.scale.set(length, radiusScale, radiusScale);
        b.muzzleMesh.scale.setScalar(radiusScale * 0.85);
        b.muzzleSeal.scale.setScalar(radiusScale);
        b.muzzleSealInner.scale.setScalar(radiusScale * 0.66);
        b.gemGroup.scale.setScalar(Math.min(1.12, Math.max(0.82, radiusScale * 0.88)));

        for (let r = 0; r < b.rings.length; r++) {
          b.rings[r].position.set(((r + 1) / 6.2) * length, 0, 0);
          b.rings[r].scale.setScalar(radiusScale * (0.95 + r * 0.14));
          b.ringMats[r].blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
          b.ringMats[r].color.setHex(element === 'prism' ? PRISM_RING_COLORS[r % PRISM_RING_COLORS.length] : resolvedSealHex);
          b.ringMats[r].opacity = darkTier === 2 ? 0.62 : darkTier === 1 ? 0.54 : isClearWater ? 0.36 : 0.44;
        }
        for (let s = 0; s < b.shards.length; s++) {
          b.shards[s].scale.setScalar(radiusScale * (element === 'earth' ? 1.45 : 1.15));
        }
        for (let h = 0; h < b.helixBeads.length; h++) {
          b.helixBeads[h].scale.setScalar(radiusScale * 1.1);
        }

        const isLightning = element === 'poison';
        for (let k = 0; k < b.lightningLines.length; k++) {
          b.lightningLines[k].visible = isLightning;
        }

        b.group.visible = true;
        if (element === 'prism') {
          this.spawnQuadElements(origin, 32, 6.4);
        } else if (isClearWater) {
          this.spawnBurst(origin, 0x5eead4, 28, 6.4, 4, 1.15 * radiusScale);
        } else if (darkTier === 2) {
          this.spawnBurst(origin, 0x4c1d95, 26, 6.0, 4, 1.12 * radiusScale);
        } else if (darkTier === 1) {
          this.spawnBurst(origin, 0x6b21a8, 26, 6.0, 4, 1.12 * radiusScale);
        } else if (isLightPurpleCassiopea) {
          this.spawnBurst(origin, 0xc084fc, 28, 6.2, 4, 1.12 * radiusScale);
        } else {
          this.spawnElementalBurst(origin, element, 32, 6.4, 1.18 * radiusScale);
        }
        return;
      }
    }
  }

  // Slot 4 Outburst (Unified Outburst architecture colored & sparkled per element)
  public spawnOutburst(
    origin: THREE.Vector3,
    colorHex: number,
    maxRadius = 3.6,
    element: ElementKind = 'ice',
  ) {
    for (let i = 0; i < MAX_OUTBURSTS; i++) {
      const ob = this.outbursts[i];
      if (!ob.active) {
        ob.active = true;
        ob.age = 0;
        ob.life = 0.62;
        ob.maxRadius = maxRadius;
        ob.element = element;
        ob.colorHex = colorHex;
        ob.domeMat.color.setHex(colorHex);
        ob.domeMat.opacity = 0.28;
        ob.ringMat.color.setHex(element === 'fire' ? 0xfacc15 : colorHex);
        ob.ringMat.opacity = 0.58;
        ob.sealMat.color.setHex(colorHex);
        ob.sealMat.opacity = 0.56;

        ob.group.position.copy(origin);
        ob.domeMesh.scale.setScalar(0.35);
        ob.columnMesh.scale.set(0.5, 0.25, 0.5);
        const groundOffset = groundHeightAt(origin.x, origin.z) - origin.y + 0.05;
        ob.magicSeal.position.y = groundOffset;
        ob.magicSeal.scale.setScalar(0.4);
        ob.ring1.scale.setScalar(0.45);
        ob.ring2.scale.setScalar(0.45);
        ob.ring3.scale.setScalar(0.45);

        for (let p = 0; p < ob.pillars.length; p++) {
          const ang = (p / ob.pillars.length) * Math.PI * 2;
          const pil = ob.pillars[p];
          pil.position.set(Math.cos(ang) * 0.9, groundOffset + 0.2, Math.sin(ang) * 0.9);
          pil.rotation.set(Math.sin(ang) * 0.24, 0, Math.cos(ang) * -0.24);
          pil.scale.set(1, 0.25, 1);
        }

        ob.group.visible = true;
        this.spawnElementalBurst(origin, element, 48, 8.2, 1.4);
        this.spawnBurst(origin, colorHex, 6, 5.6, 3, 0.9);
        return;
      }
    }
  }

  private spawnDecal(x: number, z: number, scale: number) {
    let target = this.decals.find((d) => !d.active);
    if (!target) {
      target = this.decals.reduce((oldest, curr) => (curr.age > oldest.age ? curr : oldest), this.decals[0]);
    }
    target.active = true;
    target.age = 0;
    target.life = 9.0;
    target.mesh.position.set(x, groundHeightAt(x, z) + 0.022, z);
    target.mesh.scale.setScalar(scale * (0.8 + Math.random() * 0.45));
    target.mesh.rotation.z = Math.random() * Math.PI * 2;
    target.mat.opacity = 0.72;
    target.mesh.visible = true;
  }

  public clearDecals() {
    for (const d of this.decals) {
      d.active = false;
      d.mesh.visible = false;
    }
    for (const bf of this.butterflies) {
      bf.active = false;
      bf.group.visible = false;
    }
    for (const er of this.eruptions) {
      er.active = false;
      er.group.visible = false;
    }
    for (const c of this.circles) {
      c.active = false;
      c.mesh.visible = false;
    }
    for (const m of this.meteors) {
      m.active = false;
      m.group.visible = false;
    }
    for (const s of this.snakes) {
      s.active = false;
      s.group.visible = false;
    }
    for (const v of this.vortexes) {
      v.active = false;
      v.group.visible = false;
    }
    for (const sp of this.smokePuffs) {
      sp.active = false;
      sp.mesh.visible = false;
    }
    for (const mn of this.moons) {
      mn.active = false;
      mn.group.visible = false;
    }
    for (const gc of this.groundCracks) {
      gc.active = false;
      gc.group.visible = false;
    }
    this.stopClashGroundCrack();
  }

  public update(dt: number) {
    let anyParticleDirty = false;
    let anyColorDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleDirty = true;
      const isFresh = p.age === 0;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.floating = false;
        p.drag = 0;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.instanced.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const t = p.age / p.life;
      let s: number;
      if (p.floating) {
        const dragFactor = Math.exp(-p.drag * dt);
        p.vel.multiplyScalar(dragFactor);
        p.vel.y -= p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.pos.x += Math.cos(p.age * 4.6 + p.floatSeed) * 0.72 * dt;
        p.pos.z += Math.sin(p.age * 3.9 + p.floatSeed * 1.3) * 0.72 * dt;
        const fadeIn = Math.min(1, t * 7);
        const fadeOut = 1 - Math.pow(t, 1.45);
        const pulse = 0.74 + 0.26 * Math.sin(p.age * 11 + p.floatSeed);
        s = p.scale * fadeIn * fadeOut * pulse;
        this.dummy.position.copy(p.pos);
        this.dummy.rotation.set(p.age * 3.2 + p.floatSeed, p.age * 2.6, p.age * 2.0);
      } else {
        p.vel.y -= p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        const ground = groundHeightAt(p.pos.x, p.pos.z) + 0.03;
        if (p.pos.y < ground && p.gravity > 0) {
          p.pos.y = ground;
          p.vel.y *= -0.25;
          p.vel.x *= 0.6;
          p.vel.z *= 0.6;
        }
        s = p.scale * (1 - t * 0.85);
        this.dummy.position.copy(p.pos);
        this.dummy.rotation.set(p.age * 9, p.age * 7, 0);
      }
      this.dummy.scale.setScalar(Math.max(0.0001, s));
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
      if (isFresh) {
        this.instanced.setColorAt(i, p.color);
        anyColorDirty = true;
      }
    }
    if (anyParticleDirty) {
      this.instanced.instanceMatrix.needsUpdate = true;
      if (anyColorDirty && this.instanced.instanceColor) {
        this.instanced.instanceColor.needsUpdate = true;
      }
    }

    for (const r of this.slashRings) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      const s = THREE.MathUtils.lerp(r.startScale, r.endScale, 1 - Math.pow(1 - t, 3));
      r.mesh.scale.setScalar(s);
      r.mat.opacity = 0.58 * (1 - t);
    }

    for (const d of this.decals) {
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.life) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      const fadeStart = d.life * 0.65;
      if (d.age > fadeStart) {
        d.mat.opacity = 0.72 * (1 - (d.age - fadeStart) / (d.life - fadeStart));
      }
    }

    // Energy Waves with custom hero shapes, arcs, ground-fissure huggers & multi-orb orbits
    for (const w of this.waves) {
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.life) {
        w.active = false;
        w.group.visible = false;
        continue;
      }
      if (w.gravity !== 0) {
        w.vel.y -= w.gravity * dt;
      }
      w.group.position.addScaledVector(w.vel, dt);
      if (w.groundHug) {
        w.group.position.y = groundHeightAt(w.group.position.x, w.group.position.z) + 0.42;
        w.crackTimer += dt;
        if (w.crackTimer >= 0.14) {
          w.crackTimer = 0;
          this.spawnGroundCrack(w.group.position, w.colorHex, 0.52, 0.65);
        }
      } else {
        const floorY = groundHeightAt(w.group.position.x, w.group.position.z) + 0.35;
        if (w.group.position.y < floorY) {
          w.group.position.y = floorY;
          if (w.vel.y < 0) w.vel.y *= -0.35;
        }
      }
      w.halo1.rotation.z += dt * 16;
      w.halo2.rotation.z -= dt * 13;
      w.crescentMesh.rotation.x += dt * 18;
      w.crescentMesh.rotation.z += dt * 9;
      const orbitA = w.age * 20;
      w.mote1.position.set(0.05, Math.sin(orbitA) * 0.42, Math.cos(orbitA) * 0.42);
      w.mote2.position.set(-0.08, Math.sin(orbitA + Math.PI) * 0.42, Math.cos(orbitA + Math.PI) * 0.42);
      if (w.mote3.visible) {
        w.mote3.position.set(0.12, Math.cos(orbitA) * 0.48, Math.sin(orbitA) * 0.48);
        w.mote4.position.set(-0.14, Math.cos(orbitA + Math.PI) * 0.48, Math.sin(orbitA + Math.PI) * 0.48);
      }
      const t = w.age / w.life;
      w.coreMat.opacity = 0.70 * (1 - t * 0.68);
      w.haloMat.opacity = 0.62 * (1 - t * 0.72);
      if (w.mote3.visible) {
        w.mote3Mat.opacity = 0.72 * (1 - t * 0.68);
        w.mote4Mat.opacity = 0.72 * (1 - t * 0.68);
      }
      if (Math.random() < 0.42) {
        this.spawnElementalBurst(w.group.position, w.element, 1, 2.8, 1.0);
      }
    }

    // Articulated 3D Slithering Snakes (Ether!)
    for (const s of this.snakes) {
      if (!s.active) continue;
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      if (!s.group.visible) {
        s.group.visible = true;
      }
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.group.visible = false;
        continue;
      }

      if (s.mode === 'charge') {
        s.group.position.addScaledVector(s.vel, dt);
      } else {
        const t = Math.min(1, s.age / Math.max(0.2, s.life * 0.55));
        const ease = 1 - Math.pow(1 - t, 3);
        this._tmpPos.lerpVectors(s.startPos, s.targetPos, ease);
        this._tmpPos.y += Math.sin(t * Math.PI) * 0.45;
        s.group.position.copy(this._tmpPos);
        s.group.lookAt(s.targetPos);
      }

      // Sinusoidal S-curve slither across all 9 articulated segments + striking head
      for (let idx = 0; idx < s.segments.length; idx++) {
        const wave = Math.sin(s.age * 24 - idx * 0.72 + s.phase) * 0.16;
        s.segments[idx].position.x = wave;
        s.segments[idx].position.y = Math.cos(s.age * 16 - idx * 0.5 + s.phase) * 0.04;
      }
      s.headGroup.position.x = Math.sin(s.age * 24 + s.phase) * 0.12;
      if (Math.random() < 0.75) {
        this.spawnElementalBurst(s.group.position, 'poison', 1, 2.5, 0.95);
      }
    }

    // 3D Wind Tornadoes & Ocean Whirlpools (Amihan & Alena!)
    for (const v of this.vortexes) {
      if (!v.active) continue;
      v.age += dt;
      if (v.age >= v.life) {
        v.active = false;
        v.group.visible = false;
        continue;
      }
      v.group.position.addScaledVector(v.vel, dt);
      const t = v.age / v.life;
      for (let r = 0; r < v.rings.length; r++) {
        const ring = v.rings[r];
        ring.rotation.z += dt * (14 + r * 3);
        ring.position.x = Math.sin(v.age * 14 + r * 0.9) * 0.12;
        v.ringMats[r].opacity = 0.58 * (1 - Math.pow(t, 1.5));
      }
      if (Math.random() < 0.85) {
        this._tmpPos.copy(v.group.position).setY(v.group.position.y + 0.95);
        this.spawnElementalBurst(this._tmpPos, v.element, 2, 4.4, 1.15);
      }
    }

    // Ground Eruption Chains
    for (const er of this.eruptions) {
      if (!er.active) continue;
      if (er.delay > 0) {
        er.delay -= dt;
        continue;
      }
      if (!er.group.visible) {
        er.group.visible = true;
      }
      if (!er.burstFired) {
        er.burstFired = true;
        this._tmpPos.copy(er.origin).setY(er.origin.y + 0.45);
        this.spawnElementalBurst(this._tmpPos, er.element, 14, 5.2, 1.15 * er.maxScale);
      }
      er.age += dt;
      if (er.age >= er.life) {
        er.active = false;
        er.group.visible = false;
        continue;
      }
      const t = er.age / er.life;
      const pop = t < 0.2 ? t / 0.2 : 1 - Math.pow((t - 0.2) / 0.8, 1.4);
      const heightScale = Math.max(0.04, pop * 1.35 * er.maxScale);
      er.group.scale.set(er.maxScale, heightScale, er.maxScale);
      er.baseRing.scale.setScalar(0.5 + t * 1.45);
      er.spireMat.opacity = Math.max(0, 0.68 * (1 - Math.pow(t, 1.6)));
      er.ringMat.opacity = Math.max(0, 0.60 * (1 - t));
    }

    // Elemental Beams (Slot 3)
    for (const b of this.beams) {
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life) {
        b.active = false;
        b.group.visible = false;
        for (let k = 0; k < b.lightningLines.length; k++) {
          b.lightningLines[k].visible = false;
        }
        continue;
      }
      const t = b.age / b.life;
      const pulse = 1 + Math.sin(b.age * 52) * 0.16;
      const widthFade = (t < 0.15 ? t / 0.15 : 1 - Math.pow((t - 0.15) / 0.85, 1.8)) * b.radiusScale * pulse;
      const safeW = Math.max(0.06, widthFade);
      b.shaftGroup.scale.set(b.length, safeW, safeW);
      b.muzzleMesh.scale.setScalar(safeW * 1.12);
      b.muzzleSeal.scale.setScalar(safeW * 1.38);
      b.muzzleSeal.rotation.x += dt * 4.5;
      b.muzzleSealInner.scale.setScalar(safeW * 0.92);
      b.muzzleSealInner.rotation.x -= dt * 6.2;
      b.gemGroup.rotation.x += dt * 2.2;

      for (let r = 0; r < b.rings.length; r++) {
        const ring = b.rings[r];
        const travel = ((b.age * 4.5 + r * (1 / b.rings.length)) % 1) * b.length;
        ring.position.set(travel, 0, 0);
        ring.scale.setScalar(safeW * (1.08 + (travel / b.length) * 0.5));
        ring.rotation.x += dt * 14;
        const ringOp = b.darkTier === 2 ? 0.60 : b.darkTier === 1 ? 0.54 : b.isClearWater ? 0.30 : 0.44;
        b.ringMats[r].opacity = ringOp * (1 - Math.pow(t, 1.6));
      }

      for (let s = 0; s < b.shards.length; s++) {
        const shard = b.shards[s];
        const dist = ((b.age * 6.0 + s * (1 / b.shards.length)) % 1) * b.length;
        const spin = b.age * 18 + s * 0.9;
        const spiralR = (b.element === 'air' || b.element === 'water' ? 0.24 : 0.18) * safeW;
        shard.position.set(dist, Math.sin(spin) * spiralR, Math.cos(spin) * spiralR);
        shard.rotation.x = spin;
      }

      for (let h = 0; h < b.helixBeads.length; h++) {
        const strand = h % 2 === 0 ? 1 : -1;
        const idx = Math.floor(h / 2);
        const dist = ((b.age * 3.8 + idx / 6) % 1) * b.length;
        const spin = dist * 2.1 - b.age * 18 + (strand > 0 ? 0 : Math.PI);
        const rad = 0.18 * safeW;
        b.helixBeads[h].position.set(dist, Math.sin(spin) * rad, Math.cos(spin) * rad);
      }

      if (b.element === 'poison') {
        b.lightningTimer -= dt;
        if (b.lightningTimer <= 0) {
          b.lightningTimer = 0.032 + Math.random() * 0.024;
          for (let k = 0; k < b.lightningLines.length; k++) {
            const line = b.lightningLines[k];
            line.visible = true;
            const pos = b.lightningPositions[k];
            const baseAng = Math.random() * Math.PI * 2;
            const twist = k % 2 === 0 ? 1 : -1;
            for (let s = 0; s < 20; s++) {
              const u = s / 19;
              const ang = baseAng + u * twist * (3.5 + k) + (Math.random() - 0.5) * 1.4;
              const rad = (0.24 + Math.random() * 0.36) * (0.4 + Math.sin(u * Math.PI) * 0.8);
              pos[s * 3] = 0.02 + u * 0.96;
              pos[s * 3 + 1] = Math.sin(ang) * rad;
              pos[s * 3 + 2] = Math.cos(ang) * rad;
            }
            (line.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
            b.lightningMats[k].opacity = Math.min(1.0, (0.78 + Math.random() * 0.22) * (1 - t * 0.65));
          }
        }
      }

      b.coreMat.opacity = (b.darkTier === 2 ? 0.84 : b.darkTier === 1 ? 0.76 : b.isClearWater ? 0.34 : 0.50) * (1 - Math.pow(t, 2));
      b.outerMat.opacity = (b.darkTier === 2 ? 0.66 : b.darkTier === 1 ? 0.56 : b.isClearWater ? 0.22 : 0.36) * (1 - Math.pow(t, 1.6));
      b.sealMat.opacity = (b.darkTier === 2 ? 0.78 : b.darkTier === 1 ? 0.72 : b.isClearWater ? 0.46 : 0.62) * (1 - Math.pow(t, 1.5));
      b.sealInnerMat.opacity = (b.darkTier === 2 ? 0.68 : b.darkTier === 1 ? 0.62 : b.isClearWater ? 0.40 : 0.52) * (1 - Math.pow(t, 1.5));

      if (t < 0.88) {
        const sampleAlong = Math.random() * b.length * 0.94;
        this._tmpPos.set(
          b.group.position.x + b.dirX * sampleAlong,
          b.group.position.y + (Math.random() - 0.5) * 0.4,
          b.group.position.z + (Math.random() - 0.5) * 0.4,
        );
        if (b.element === 'prism') {
          const quadEl: ElementKind[] = ['fire', 'water', 'air', 'earth'];
          const pick = quadEl[Math.floor(Math.random() * 4)];
          this.spawnElementalBurst(this._tmpPos, pick, 2, 3.8, 1.15 * b.radiusScale);
        } else if (b.isClearWater) {
          this.spawnBurst(this._tmpPos, 0x34d399, 2, 3.4, 2, 0.95 * b.radiusScale);
        } else if (b.darkTier === 2) {
          this.spawnBurst(this._tmpPos, 0x4c1d95, 2, 3.2, 2, 0.95 * b.radiusScale);
        } else if (b.darkTier === 1) {
          this.spawnBurst(this._tmpPos, 0x6b21a8, 2, 3.2, 2, 0.95 * b.radiusScale);
        } else if (b.isLightPurple) {
          this.spawnBurst(this._tmpPos, 0xc084fc, 2, 3.4, 2, 0.95 * b.radiusScale);
        } else {
          this.spawnElementalBurst(this._tmpPos, b.element, 2, 3.6, 1.1 * b.radiusScale);
        }
      }
    }

    // Elemental Domain Outbursts (Slot 4)
    for (const ob of this.outbursts) {
      if (!ob.active) continue;
      ob.age += dt;
      if (ob.age >= ob.life) {
        ob.active = false;
        ob.group.visible = false;
        continue;
      }
      const t = ob.age / ob.life;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const r = THREE.MathUtils.lerp(0.35, ob.maxRadius, easeOut);
      ob.domeMesh.scale.setScalar(r);
      ob.columnMesh.scale.set(r * 0.36, 1 + t * 0.65, r * 0.36);
      ob.magicSeal.scale.setScalar(r * 1.15);
      ob.magicSeal.rotation.y += dt * 3.2;

      ob.ring1.scale.setScalar(r * 1.12);
      ob.ring2.scale.setScalar(r * 1.0);
      ob.ring3.scale.setScalar(r * 0.92);
      ob.ring1.rotation.z += dt * 8;
      ob.ring2.rotation.y -= dt * 9;
      ob.ring3.rotation.x += dt * 7;

      const spireH = Math.sin(t * Math.PI) * 1.85;
      for (let p = 0; p < ob.pillars.length; p++) {
        const ang = (p / ob.pillars.length) * Math.PI * 2 + ob.age * 2.5;
        const rad = r * 0.68;
        ob.pillars[p].position.set(Math.cos(ang) * rad, spireH * 0.45 - 0.35, Math.sin(ang) * rad);
        ob.pillars[p].scale.set(1.18, Math.max(0.1, spireH), 1.18);
      }

      ob.domeMat.opacity = 0.28 * (1 - Math.pow(t, 1.4));
      ob.ringMat.opacity = 0.58 * (1 - Math.pow(t, 1.6));
      ob.sealMat.opacity = 0.56 * (1 - Math.pow(t, 1.5));
    }

    // Standalone & Descending Sang'gre Magic Circles
    for (const c of this.circles) {
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      const t = c.age / c.life;
      if (c.startY !== null && c.endY !== null) {
        // Hold briefly above head (0 -> 0.08), descend smoothly top-to-bottom (0.08 -> 0.90), then dissipate cleanly
        const sweepT = THREE.MathUtils.clamp((t - 0.06) / 0.84, 0, 1);
        c.mesh.position.y = THREE.MathUtils.lerp(c.startY, c.endY, sweepT);
        const expand = t < 0.12 ? 0.45 + 0.55 * (t / 0.12) : 1.0 + Math.sin(sweepT * Math.PI) * 0.14;
        c.mesh.scale.setScalar(c.maxRadius * expand);
        c.mesh.rotation.y += dt * c.spinSpeed;
        c.mat.opacity = 0.88 * (t < 0.10 ? t / 0.10 : t > 0.88 ? (1 - t) / 0.12 : 1);
      } else {
        const expand = t < 0.25 ? t / 0.25 : 1;
        c.mesh.scale.setScalar(c.maxRadius * (0.25 + 0.75 * expand));
        c.mesh.rotation.y += dt * c.spinSpeed;
        c.mat.opacity = 0.62 * (t < 0.15 ? t / 0.15 : 1 - Math.pow((t - 0.15) / 0.85, 1.5));
      }
    }

    // Sky Barrage Meteors / Spears
    for (const m of this.meteors) {
      if (!m.active) continue;
      if (m.delay > 0) {
        m.delay -= dt;
        continue;
      }
      if (!m.group.visible) {
        m.group.visible = true;
      }
      m.age += dt;
      const t = Math.min(1, m.age / m.life);
      this._tmpPos2.lerpVectors(m.startPos, m.targetPos, t);
      m.group.position.copy(this._tmpPos2);
      if (Math.random() < 0.8) {
        this.spawnElementalBurst(this._tmpPos2, m.element, 1, 2.2, 0.95);
      }
      if (t >= 1 && !m.impacted) {
        m.impacted = true;
        this.spawnSlashArc(m.targetPos, Math.random() * Math.PI, Math.PI / 2, m.colorHex, 0.35, 1.75, 0.24);
        this.spawnElementalBurst(m.targetPos, m.element, 18, 6.4, 1.25);
        m.active = false;
        m.group.visible = false;
      }
    }

    // Inward Pure White Butterflies descending onto the fallen character!
    for (const bf of this.butterflies) {
      if (!bf.active) continue;
      bf.age += dt;
      if (bf.age >= bf.life) {
        bf.active = false;
        bf.group.visible = false;
        continue;
      }
      const t = bf.age / bf.life;
      const ang = bf.phase + bf.age * bf.orbitSpeed;
      // Fly from wide/high sky radius inward straight onto the fallen character's body
      const rad = THREE.MathUtils.lerp(bf.startRadius, 0.15, Math.pow(t, 0.72));
      const bx = bf.targetOrigin.x + Math.cos(ang) * rad;
      const bz = bf.targetOrigin.z + Math.sin(ang) * rad;
      const by =
        THREE.MathUtils.lerp(bf.startY, bf.targetOrigin.y + 0.35, Math.pow(t, 0.82)) +
        Math.sin(bf.age * 6 + bf.phase) * 0.12 * (1 - t * 0.5);
      bf.group.position.set(bx, by, bz);
      // Point toward the fallen fighter as they fly in
      bf.group.rotation.y = Math.atan2(bf.targetOrigin.x - bx, bf.targetOrigin.z - bz);
      const flap = Math.sin(bf.age * 28 + bf.phase) * 0.95;
      bf.wingR.rotation.y = flap;
      bf.wingL.rotation.y = -flap;
      bf.mat.opacity = t < 0.18 ? t / 0.18 : t > 0.82 ? Math.max(0, 1 - (t - 0.82) / 0.18) : 0.94;
    }

    // 3D Billowing Smoke Clouds (Brown Earth Smoke, Swirling Smoke Air & Gargan Dark Smoke)
    for (const sp of this.smokePuffs) {
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      const t = sp.age / sp.life;
      sp.vel.y -= sp.gravity * dt;
      sp.vel.multiplyScalar(Math.max(0.86, 1 - dt * 1.4));
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.rotation.x += sp.rotSpeed * dt;
      sp.mesh.rotation.y += sp.rotSpeed * 0.8 * dt;
      const sc = THREE.MathUtils.lerp(sp.scaleStart, sp.scaleEnd, Math.sqrt(t));
      sp.mesh.scale.setScalar(sc);
      sp.mat.opacity = sp.baseOpacity * (1 - t * t);
    }

    // Real 3D Silver Cratered Moons (Haliya!)
    for (const mn of this.moons) {
      if (!mn.active) continue;
      mn.age += dt;
      if (mn.age >= mn.life) {
        mn.active = false;
        mn.group.visible = false;
        continue;
      }
      const t = mn.age / mn.life;
      const pop = t < 0.2 ? t / 0.2 : 1.0;
      const fade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1.0;
      mn.group.scale.setScalar(mn.baseScale * (0.25 + 0.75 * pop));
      mn.sphere.rotation.y += dt * 0.45;
      mn.halo.rotation.z -= dt * 1.1;
      mn.sphereMat.opacity = 0.92 * fade;
      mn.haloMat.opacity = 0.42 * fade;
    }

    // Animated Ground-Crack Fractures (fissure propagation + glowing energy fade)
    for (const gc of this.groundCracks) {
      if (!gc.active) continue;
      gc.age += dt;
      if (gc.age >= gc.life) {
        gc.active = false;
        gc.group.visible = false;
        continue;
      }
      const t = gc.age / gc.life;
      const spreadT = Math.min(1, t / 0.14);
      const easeSpread = 1 - Math.pow(1 - spreadT, 3);
      const tremor = t < 0.35 ? Math.sin(gc.age * 46) * 0.04 * gc.intensity * (1 - t / 0.35) : 0;
      const sc = THREE.MathUtils.lerp(gc.startScale, gc.endScale, easeSpread) + tremor;
      gc.group.scale.setScalar(Math.max(0.15, sc));

      const fade = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
      gc.darkMat.opacity = 0.90 * fade;
      const veinPulse = 0.72 + Math.sin(gc.age * 22) * 0.18;
      const veinFade = Math.max(0, 1 - Math.pow(t, 1.35));
      gc.glowMat.opacity = Math.min(0.95, (0.55 + gc.intensity * 0.35) * veinPulse * veinFade);
    }
  }

  public dispose() {
    this.magicCircleTex.dispose();
    this.moonTex.dispose();
    this.groundCrackDarkTex.dispose();
    this.groundCrackGlowTex.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.ringGeo.dispose();
    for (const r of this.slashRings) r.mat.dispose();
    this.decalGeo.dispose();
    for (const d of this.decals) d.mat.dispose();

    this.waveCoreGeo.dispose();
    this.waveSpearGeo.dispose();
    this.waveCrescentGeo.dispose();
    this.waveHaloGeo.dispose();
    this.waveMoteGeo.dispose();
    for (const w of this.waves) {
      w.coreMat.dispose();
      w.haloMat.dispose();
      w.mote3Mat.dispose();
      w.mote4Mat.dispose();
    }

    this.eruptionSpireGeo.dispose();
    this.eruptionRingGeo.dispose();
    for (const er of this.eruptions) {
      er.spireMat.dispose();
      er.ringMat.dispose();
    }

    this.beamCoreGeo.dispose();
    this.beamOuterGeo.dispose();
    this.beamMuzzleGeo.dispose();
    this.beamSealGeo.dispose();
    this.beamGemGeo.dispose();
    this.beamBezelGeo.dispose();
    this.beamRingGeo.dispose();
    this.beamShardGeo.dispose();
    this.beamHelixGeo.dispose();
    for (const b of this.beams) {
      b.coreMat.dispose();
      b.outerMat.dispose();
      b.sealMat.dispose();
      b.sealInnerMat.dispose();
      b.gemMat.dispose();
      b.bezelMat.dispose();
      for (const m of b.ringMats) m.dispose();
      for (const line of b.lightningLines) line.geometry.dispose();
      for (const lm of b.lightningMats) lm.dispose();
    }

    this.outburstDomeGeo.dispose();
    this.outburstColumnGeo.dispose();
    this.outburstRingGeo.dispose();
    this.outburstPillarGeo.dispose();
    for (const ob of this.outbursts) {
      ob.domeMat.dispose();
      ob.ringMat.dispose();
      ob.sealMat.dispose();
    }

    this.circleGeo.dispose();
    for (const c of this.circles) c.mat.dispose();

    this.meteorCoreGeo.dispose();
    this.meteorShellGeo.dispose();
    for (const m of this.meteors) {
      m.mat.dispose();
      m.coreMat.dispose();
    }

    this.snakeSegGeo.dispose();
    this.snakeHeadGeo.dispose();
    this.snakeHoodGeo.dispose();
    this.snakeFangGeo.dispose();
    this.snakeEyeGeo.dispose();
    this.snakeFangMat.dispose();
    this.snakeEyeMat.dispose();
    for (const s of this.snakes) {
      s.bodyMat.dispose();
      s.bellyMat.dispose();
    }

    this.vortexRingGeo.dispose();
    for (const v of this.vortexes) {
      for (const m of v.ringMats) m.dispose();
    }

    this.butterflyWingGeo.dispose();
    for (const bf of this.butterflies) {
      bf.mat.dispose();
    }

    this.smokePuffGeo.dispose();
    for (const sp of this.smokePuffs) {
      sp.mat.dispose();
    }

    this.moonSphereGeo.dispose();
    this.moonHaloGeo.dispose();
    for (const mn of this.moons) {
      mn.sphereMat.dispose();
      mn.haloMat.dispose();
    }

    this.groundCrackGeo.dispose();
    this.clashCrackDarkMat.dispose();
    this.clashCrackGlowMat.dispose();
    for (const gc of this.groundCracks) {
      gc.darkMat.dispose();
      gc.glowMat.dispose();
    }
  }
}

export class EncantadiaParticleShaderController {
  public static getElementGlowMultiplier(element: ElementKind): number {
    switch (element) {
      case 'fire':
        return 2.5; // Roaring intense flame glow for Pirena & Alipato
      case 'lunar':
        return 2.2; // Luminous moonlit radiance for Haliya & Cassiopea
      case 'water':
        return 2.1; // Crystal water refraction glow for Alena & Agua
      case 'divine':
        return 2.6; // Blinding Devas golden radiance for Emre
      case 'dark':
        return 2.2; // Abyssal void glow for Gargan, Adhara, Avria
      case 'earth':
        return 1.9; // Crystalline earth density for Danaya, Alivan, Sari-a
      case 'poison':
        return 2.2; // Toxic basilisk glow for Ether
      case 'ice':
        return 2.3; // Absolute zero frost glow for Mitena
      case 'air':
        return 2.0; // Tempest wind glow for Amihan
      default:
        return 2.0;
    }
  }

  public static getElementPalette(element: ElementKind): { colors: number[]; gravity: number } {
    return ELEMENT_PALETTES[element] || ELEMENT_PALETTES.fire;
  }
}

