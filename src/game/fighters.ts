import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { FIGHTER_POWER_COLORS, FIGHTER_ROSTER, FighterActionState, FighterId } from './types';

export interface FighterBones {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  upperArmL: THREE.Group;
  forearmL: THREE.Group;
  handL: THREE.Group;
  upperArmR: THREE.Group;
  forearmR: THREE.Group;
  handR: THREE.Group;
  thighL: THREE.Group;
  shinL: THREE.Group;
  footL: THREE.Group;
  thighR: THREE.Group;
  shinR: THREE.Group;
  footR: THREE.Group;
}

export type BrutalityMode =
  | 'none'
  | 'holdHeart'
  | 'holdHead'
  | 'victimHeartless'
  | 'victimSplit'
  | 'victimDecap'
  | 'victimFrozen'
  | 'victimShattered';

export interface FighterRig {
  id: FighterId;
  group: THREE.Group;
  bones: FighterBones;
  rightPalmSocket?: THREE.Group;
  leftPalmSocket?: THREE.Group;
  weaponTip: THREE.Object3D;
  weaponBase: THREE.Object3D;
  orbGroup?: THREE.Group;
  contactShadow: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  setPose: (
    state: FighterActionState,
    progress: number,
    elapsed: number,
    moveSpeedRatio: number,
    dt: number,
    attackerId?: FighterId,
  ) => void;
  setBrutalityEffect: (mode: BrutalityMode, progress: number, elapsed: number) => void;
  attachSeveredHead: (victimHead: THREE.Group) => void;
  resetBrutality: () => void;
  setHitFlash: (amount: number) => void;
  setTransformationGlow: (amount: number, colorHex: number) => void;
  setWarriorMode: (active: boolean) => void;
  setTransformSweep: (sweepHeight: number | null, toWarrior: boolean) => void;
  dispose: () => void;
}

function bVec(bx: number, by: number, bz: number): THREE.Vector3 {
  return new THREE.Vector3(bx, bz, -by);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.75)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.36)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeveledCubeGeometry(w: number, h: number, d: number, bevel = 0.03): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.35, h * 0.35, d * 0.35);
  const hw = Math.max(0.004, w / 2 - b);
  const hh = Math.max(0.004, h / 2 - b);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.006, d - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

function createArmorPlateGeometry(
  topW: number,
  botW: number,
  height: number,
  depth: number,
  bevel = 0.022,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-botW / 2, -height / 2);
  shape.lineTo(botW / 2, -height / 2);
  shape.lineTo(topW / 2, height / 2);
  shape.lineTo(0, height / 2 + bevel * 1.45);
  shape.lineTo(-topW / 2, height / 2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

/**
 * Blender-grade curved pleated 3D fabric / battle-skirt / royal train lofted mesh.
 * Angle 0 = forward (-Z), ±PI/2 = sides (±X), PI = back (+Z).
 */
function createDrapedSkirtArcGeometry(
  rTop: number,
  rBot: number,
  height: number,
  thetaStart: number,
  thetaLength: number,
  radialSegs = 22,
  heightSegs = 8,
  pleatCount = 7,
  pleatDepth = 0.022,
  hemPointFactor = 0.14,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = top waist, 1 = bottom hem
    // Organic S-curve silk gown silhouette (tapers gently at upper hip, billows naturally toward floor hem)
    const flareCurve = Math.pow(v, 0.74) + Math.sin(v * Math.PI) * 0.085;
    const baseR = THREE.MathUtils.lerp(rTop, rBot, flareCurve);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = thetaStart + u * thetaLength;
      const pleatPrimary = Math.sin(u * Math.PI * pleatCount * 2) * pleatDepth * Math.pow(v, 0.75);
      const pleatSecondary = Math.sin(u * Math.PI * pleatCount * 4 + v * 1.6) * (pleatDepth * 0.28) * v;
      const centerDip = Math.cos((u - 0.5) * Math.PI) * hemPointFactor * height * Math.pow(v, 1.3);
      const r = baseR + pleatPrimary + pleatSecondary;

      const x = r * Math.sin(theta);
      const z = -r * Math.cos(theta);
      const y = -v * height - centerDip;

      positions.push(x, y, z);
      uvs.push(u * 2, v * 2);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLatheLimbGeometry(profile: Array<[number, number]>, segments = 24): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared anatomical sculpting helper applied to both the 3D head mesh and its matching face overlay
 * so painted features (eyes, brows, nose shading, sculpted lips) conform flush to real 3D geometry.
 * +Z faces forward toward the camera.
 */
function sculptHeroHeadPoint(
  x: number,
  y: number,
  z: number,
  r: number,
  isFemale: boolean,
): [number, number, number] {
  let sx = x;
  let sy = y;
  let sz = z * 0.94;

  const frontMask = Math.max(0, Math.min(1, sz / Math.max(0.04, r * 0.85)));
  const nx = Math.abs(sx) / Math.max(0.04, r);

  // 1. Refined jawline & chin taper below cheekbone line
  if (sy < 0.01) {
    const jawT = Math.min(1, (0.01 - sy) / 0.175);
    const taper = isFemale ? 1.0 - Math.pow(jawT, 1.55) * 0.24 : 1.0 - Math.pow(jawT, 1.9) * 0.14;
    sx *= taper;
    // Slight graceful forward chin projection
    if (frontMask > 0.2 && sy < -0.07) {
      const chinMask = Math.exp(-Math.pow((sy + 0.118) / 0.048, 2)) * Math.exp(-Math.pow(nx / 0.42, 2));
      sz += chinMask * (isFemale ? 0.013 : 0.017) * frontMask;
    }
  }

  // 2. Sculpted cheekbones & subtle temple planes
  const cheekMask =
    Math.exp(-Math.pow((sy + 0.012) / 0.044, 2)) *
    Math.exp(-Math.pow((nx - 0.56) / 0.28, 2)) *
    frontMask;
  sx += Math.sign(x) * cheekMask * (isFemale ? 0.008 : 0.010);
  sz += cheekMask * (isFemale ? 0.010 : 0.011);

  const templeFlatten =
    Math.exp(-Math.pow((sy - 0.055) / 0.05, 2)) *
    Math.exp(-Math.pow((nx - 0.86) / 0.22, 2));
  sx *= 1.0 - templeFlatten * 0.045;

  // 3. Subtle brow ridge & recessed eye sockets for natural shadow depth
  const browMask =
    Math.exp(-Math.pow((sy - 0.056) / 0.022, 2)) *
    Math.exp(-Math.pow(nx / 0.62, 2)) *
    frontMask;
  sz += browMask * (isFemale ? 0.007 : 0.012);

  const socketMask =
    Math.exp(-Math.pow((sy - 0.016) / 0.026, 2)) *
    Math.exp(-Math.pow((nx - 0.42) / 0.21, 2)) *
    Math.pow(frontMask, 1.4);
  sz -= socketMask * (isFemale ? 0.010 : 0.012);

  // 4. Sculpted 3D nose bridge & refined nose tip
  const noseCenterX = Math.exp(-Math.pow(nx / (isFemale ? 0.135 : 0.155), 2));
  if (sy > -0.042 && sy < 0.062 && frontMask > 0.35) {
    const bridgeT = (0.055 - sy) / 0.078; // 0 at brows -> 1 near tip
    const bridgeEnv = Math.sin(Math.max(0, Math.min(1, bridgeT)) * Math.PI);
    const tipBump = Math.exp(-Math.pow((sy + 0.017) / 0.018, 2));
    sz += (bridgeEnv * 0.015 + tipBump * 0.018) * noseCenterX * Math.pow(frontMask, 1.5);
  }

  // 5. Gentle sculpted lip pillow contour
  if (sy > -0.075 && sy < -0.032 && frontMask > 0.4) {
    const lipMask =
      Math.exp(-Math.pow((sy + 0.052) / 0.016, 2)) *
      Math.exp(-Math.pow(nx / 0.26, 2)) *
      frontMask;
    sz += lipMask * (isFemale ? 0.008 : 0.006);
  }

  return [sx, sy, sz];
}

/**
 * High-resolution sculpted 3D fantasy hero head geometry (replaces flat cylinder head).
 */
function createHumanHeadGeometry(isFemale: boolean): THREE.BufferGeometry {
  const r = isFemale ? 0.162 : 0.172;
  const geo = createLatheLimbGeometry(
    [
      [0.002, -0.172],
      [r * 0.36, -0.166],
      [r * 0.64, -0.150],
      [r * 0.84, -0.124],
      [r * 0.94, -0.092],
      [r * 0.985, -0.052],
      [r * 1.01, -0.012],
      [r * 1.015, 0.025],
      [r * 1.005, 0.068],
      [r * 0.96, 0.108],
      [r * 0.86, 0.140],
      [r * 0.66, 0.166],
      [r * 0.38, 0.180],
      [0.002, 0.186],
    ],
    44,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [sx, sy, sz] = sculptHeroHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i), r, isFemale);
    pos.setXYZ(i, sx, sy, sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Matching sculpted face-decal shell conforming seamlessly over createHumanHeadGeometry.
 */
function createFaceOverlayGeometry(isFemale: boolean, headW: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(headW + 0.0028, headW + 0.0028, 0.268, 36, 18, true, -0.66, 1.32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const rawY = pos.getY(i);
    const rawZ = pos.getZ(i);
    // Match lathe radius taper subtly at bottom jaw & upper forehead
    const hT = Math.abs(rawY) / 0.134;
    const radScale = rawY < 0
      ? THREE.MathUtils.lerp(1.01, 0.80, Math.pow(Math.min(1, hT), 1.65))
      : THREE.MathUtils.lerp(1.01, 0.92, Math.pow(Math.min(1, hT), 1.8));
    const [sx, sy, sz] = sculptHeroHeadPoint(rawX * radScale, rawY, rawZ * radScale, headW, isFemale);
    pos.setXYZ(i, sx, sy, sz + 0.0032);
  }
  geo.computeVertexNormals();
  return geo;
}

const FIGHTER_IRIS_HEX: Record<FighterId, string> = {
  mitena: '#0284c7',
  danaya: '#16a34a',
  alena: '#06b6d4',
  amihan: '#3b82f6',
  pirena: '#5c2d16',
  minea: '#d97706',
  cassiopea: '#9333ea',
  gargan: '#a855f7',
  adhara: '#14b8a6',
  avria: '#e11d48',
  ether: '#eab308',
  emre: '#eab308',
  arde: '#f97316',
  haliya: '#6f4222',
  agua: '#0284c7',
  alipato: '#ff4500',
  sari_a: '#b45309',
  avilan: '#38bdf8',
  lavanea: '#f97316',
  celebes: '#0ea5e9',
  harahem: '#22c55e',
  erenea: '#7dd3fc',
  lira: '#38bdf8',
  mira: '#ef4444',
};

const FIGHTER_LIP_HEX: Record<FighterId, string> = {
  mitena: '#9f1d3a',
  danaya: '#b84a48',
  alena: '#c2515a',
  amihan: '#b84b59',
  pirena: '#9b2b36',
  minea: '#a83645',
  cassiopea: '#882756',
  gargan: '#5a3630',
  adhara: '#91384f',
  avria: '#881337',
  ether: '#1a1019',
  emre: '#8a5244',
  arde: '#6e342b',
  haliya: '#a84c47',
  agua: '#be4d5c',
  alipato: '#78382e',
  sari_a: '#b3554b',
  avilan: '#824b3f',
  lavanea: '#a62639',
  celebes: '#b84359',
  harahem: '#734438',
  erenea: '#ad4c62',
  lira: '#c45463',
  mira: '#a92536',
};

/**
 * Generates a crisp 1024x1024 AAA painterly-realistic fantasy hero face texture (transparent background so PBR skin shows through).
 * Includes soft ambient occlusion, cheekbone blush & highlights, individual feathery brow hairs,
 * radial fibrous elemental irises with dark limbal ring & studio catchlights, sculpted nose shading, and glossy lips.
 */
function createRobloxFaceTexture(id: FighterId, isFemale: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const irisHex = FIGHTER_IRIS_HEX[id] ?? '#2563eb';
  const lipHex = FIGHTER_LIP_HEX[id] ?? '#a83645';

  // --- 1. Painterly Face Ambient Occlusion, Warm Blush & Studio Highlights ---
  // Soft brow/temple shading
  const topShade = ctx.createRadialGradient(512, 220, 60, 512, 280, 380);
  topShade.addColorStop(0, 'rgba(92, 46, 36, 0.10)');
  topShade.addColorStop(1, 'rgba(92, 46, 36, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, size, 480);

  // Warm rosy subsurface blush + delicate cheekbone highlight
  for (const s of [-1, 1]) {
    const cx = 512 + s * 218;
    const cy = 582;
    const blush = ctx.createRadialGradient(cx, cy, 10, cx, cy, 104);
    blush.addColorStop(0, isFemale ? 'rgba(222, 92, 96, 0.30)' : 'rgba(195, 96, 78, 0.16)');
    blush.addColorStop(0.6, isFemale ? 'rgba(214, 108, 102, 0.12)' : 'rgba(190, 104, 88, 0.05)');
    blush.addColorStop(1, 'rgba(214, 108, 102, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, cy, 104, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cheekbone sheen highlight
    const hi = ctx.createRadialGradient(cx - s * 26, cy - 38, 4, cx - s * 26, cy - 38, 46);
    hi.addColorStop(0, isFemale ? 'rgba(255, 244, 236, 0.32)' : 'rgba(255, 240, 228, 0.18)');
    hi.addColorStop(1, 'rgba(255, 244, 236, 0)');
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(cx - s * 26, cy - 38, 46, 0, Math.PI * 2);
    ctx.fill();

    // Soft eye-socket ambient occlusion beneath brow
    const sock = ctx.createRadialGradient(512 + s * 148, 444, 16, 512 + s * 148, 444, 96);
    sock.addColorStop(0, 'rgba(104, 52, 42, 0.22)');
    sock.addColorStop(1, 'rgba(104, 52, 42, 0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.ellipse(512 + s * 148, 438, 98, 66, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sculpted jawline & under-chin shadow
  const chinHi = ctx.createRadialGradient(512, 816, 8, 512, 816, 56);
  chinHi.addColorStop(0, 'rgba(255, 242, 230, 0.26)');
  chinHi.addColorStop(1, 'rgba(255, 242, 230, 0)');
  ctx.fillStyle = chinHi;
  ctx.beginPath();
  ctx.ellipse(512, 816, 52, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- 2. Feathery Individual Eyebrow Hairs ---
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const startX = 512 + s * 76;
    const midX = 512 + s * 154;
    const endX = 512 + s * 238;
    const baseY = isFemale ? 346 : 342;
    const archY = isFemale ? 300 : 316;
    const endY = isFemale ? 334 : 332;

    // Soft brow shadow bed
    ctx.strokeStyle = 'rgba(28, 16, 20, 0.42)';
    ctx.lineWidth = isFemale ? 20 : 28;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.quadraticCurveTo(midX, archY, endX, endY);
    ctx.stroke();

    // Individual painted brow hairs
    const hairs = isFemale ? 26 : 32;
    for (let h = 0; h < hairs; h++) {
      const t = h / (hairs - 1);
      const u = 1 - t;
      const bx = u * u * startX + 2 * u * t * midX + t * t * endX;
      const by = u * u * baseY + 2 * u * t * archY + t * t * endY;
      const thickness = isFemale ? (1 - t * 0.65) * 4.2 : (1 - t * 0.5) * 5.2;
      const slantY = isFemale ? -13 + t * 18 : -10 + t * 14;
      const slantX = s * (8 + t * 14);
      ctx.strokeStyle = h % 3 === 0 ? 'rgba(42, 26, 28, 0.85)' : 'rgba(18, 11, 16, 0.92)';
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(bx, by + (isFemale ? 7 : 10));
      ctx.lineTo(bx + slantX, by + slantY);
      ctx.stroke();
    }
  }

  // --- 3. Sculpted Nose Bridge Highlight & Soft Nostril Shading ---
  const bridgeGrad = ctx.createLinearGradient(512, 396, 512, 588);
  bridgeGrad.addColorStop(0, 'rgba(255, 245, 236, 0)');
  bridgeGrad.addColorStop(0.5, 'rgba(255, 245, 236, 0.28)');
  bridgeGrad.addColorStop(0.88, 'rgba(255, 248, 240, 0.42)');
  bridgeGrad.addColorStop(1, 'rgba(255, 245, 236, 0)');
  ctx.fillStyle = bridgeGrad;
  ctx.beginPath();
  ctx.ellipse(512, 496, isFemale ? 14 : 18, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const s of [-1, 1]) {
    const sideShade = ctx.createLinearGradient(512 + s * 14, 470, 512 + s * 48, 470);
    sideShade.addColorStop(0, 'rgba(116, 62, 48, 0.22)');
    sideShade.addColorStop(1, 'rgba(116, 62, 48, 0)');
    ctx.fillStyle = sideShade;
    ctx.fillRect(s < 0 ? 454 : 526, 405, 44, 155);

    // Delicate nostril shadow dot
    ctx.fillStyle = 'rgba(84, 38, 30, 0.56)';
    ctx.beginPath();
    ctx.ellipse(512 + s * 22, 582, 11, 5.2, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(110, 58, 44, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(486, 582);
  ctx.quadraticCurveTo(512, 598, 538, 582);
  ctx.stroke();

  // --- 4. Hyper-Detailed Fibrous Elemental Eyes ---
  for (const s of [-1, 1]) {
    const cx = 512 + s * 148;
    const cy = 456;
    const rx = isFemale ? 76 : 70;
    const ry = isFemale ? 50 : 42;

    // Upper eyelid crease line (gives true 3D depth)
    ctx.strokeStyle = 'rgba(72, 34, 30, 0.48)';
    ctx.lineWidth = isFemale ? 4.5 : 5;
    ctx.beginPath();
    ctx.moveTo(cx - s * (rx * 0.85), cy - ry * 0.52);
    ctx.quadraticCurveTo(cx, cy - ry * 1.48, cx + s * (rx * 0.92), cy - ry * 0.36);
    ctx.stroke();

    // Almond Eye Clipping Path
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - s * rx, cy + 4);
    ctx.bezierCurveTo(cx - s * rx * 0.45, cy - ry * 1.18, cx + s * rx * 0.45, cy - ry * 1.18, cx + s * rx, cy - 2);
    ctx.bezierCurveTo(cx + s * rx * 0.45, cy + ry * 1.05, cx - s * rx * 0.45, cy + ry * 1.08, cx - s * rx, cy + 4);
    ctx.closePath();

    // Off-white glossy sclera with subtle warm inner-corner shading
    const scleraGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, rx);
    scleraGrad.addColorStop(0, '#fcfdff');
    scleraGrad.addColorStop(0.75, '#eef1f6');
    scleraGrad.addColorStop(1, '#d8c5c4');
    ctx.fillStyle = scleraGrad;
    ctx.fill();
    ctx.clip();

    // Warm tear-duct pink tint at inner corner
    const ductX = cx - s * (rx - 10);
    const duct = ctx.createRadialGradient(ductX, cy + 4, 2, ductX, cy + 4, 22);
    duct.addColorStop(0, 'rgba(214, 118, 120, 0.65)');
    duct.addColorStop(1, 'rgba(214, 118, 120, 0)');
    ctx.fillStyle = duct;
    ctx.beginPath();
    ctx.arc(ductX, cy + 4, 22, 0, Math.PI * 2);
    ctx.fill();

    // Colored Iris with dark limbal ring
    const irisR = isFemale ? 42 : 37;
    const irisGrad = ctx.createRadialGradient(cx, cy + 6, irisR * 0.18, cx, cy, irisR);
    irisGrad.addColorStop(0, '#070a12');
    irisGrad.addColorStop(0.42, irisHex);
    irisGrad.addColorStop(0.84, irisHex);
    irisGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Lower crescent elemental inner glow
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy + irisR * 0.42, irisR * 0.52, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    ctx.restore();

    // 32 Fine Radial Iris Fibers for realistic jewel-like eye detail
    ctx.save();
    ctx.translate(cx, cy + 2);
    for (let f = 0; f < 32; f++) {
      const ang = (f / 32) * Math.PI * 2;
      ctx.strokeStyle = f % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(10,14,24,0.34)';
      ctx.lineWidth = f % 3 === 0 ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * (irisR * 0.4), Math.sin(ang) * (irisR * 0.4));
      ctx.lineTo(Math.cos(ang) * (irisR * 0.9), Math.sin(ang) * (irisR * 0.9));
      ctx.stroke();
    }
    ctx.restore();

    // Deep glossy pupil
    ctx.fillStyle = '#05070d';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, irisR * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper lash drop shadow across sclera & iris
    const lidShadow = ctx.createLinearGradient(cx, cy - ry, cx, cy - 2);
    lidShadow.addColorStop(0, 'rgba(18, 12, 22, 0.52)');
    lidShadow.addColorStop(1, 'rgba(18, 12, 22, 0)');
    ctx.fillStyle = lidShadow;
    ctx.fillRect(cx - rx, cy - ry - 4, rx * 2, ry + 8);

    // Dual Crisp Studio Window Catchlights + Tiny Rim Sparkle
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.ellipse(cx - 15, cy - 14, 12, 8.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + 15, cy + 14, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 240, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(cx - 6, cy + 20, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Tapered Eyeliner & Multi-Lash Outer Wing
    ctx.strokeStyle = '#0d0910';
    ctx.lineWidth = isFemale ? 11.5 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - s * (rx + 1), cy + 5);
    ctx.bezierCurveTo(cx - s * rx * 0.45, cy - ry * 1.18, cx + s * rx * 0.45, cy - ry * 1.18, cx + s * (rx + 14), cy - 9);
    ctx.stroke();

    if (isFemale) {
      ctx.lineWidth = 5.5;
      for (const [ox, oy, lx, ly] of [
        [rx * 0.72, -ry * 0.46, rx + 26, -24],
        [rx * 0.88, -ry * 0.16, rx + 24, -10],
        [rx * 0.94, ry * 0.08, rx + 18, 4],
      ]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * ox, cy + oy);
        ctx.lineTo(cx + s * lx, cy + ly);
        ctx.stroke();
      }
    }

    // Subtle delicate lower lash contour
    ctx.strokeStyle = 'rgba(24, 15, 22, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - s * rx * 0.65, cy + ry * 0.82);
    ctx.quadraticCurveTo(cx, cy + ry * 1.04, cx + s * rx * 0.86, cy + ry * 0.58);
    ctx.stroke();
  }

  // --- 5. Sculpted 3D-Shaded Lips / Mouth ---
  // Soft philtrum highlight above cupid's bow
  const philtrum = ctx.createRadialGradient(512, 656, 3, 512, 656, 26);
  philtrum.addColorStop(0, 'rgba(255, 240, 230, 0.34)');
  philtrum.addColorStop(1, 'rgba(255, 240, 230, 0)');
  ctx.fillStyle = philtrum;
  ctx.beginPath();
  ctx.arc(512, 656, 26, 0, Math.PI * 2);
  ctx.fill();

  if (isFemale) {
    // Upper sculpted lip
    const upperGrad = ctx.createLinearGradient(512, 672, 512, 708);
    upperGrad.addColorStop(0, lipHex);
    upperGrad.addColorStop(1, 'rgba(56, 12, 22, 0.88)');
    ctx.fillStyle = upperGrad;
    ctx.beginPath();
    ctx.moveTo(426, 704);
    ctx.quadraticCurveTo(472, 668, 512, 686);
    ctx.quadraticCurveTo(552, 668, 598, 704);
    ctx.quadraticCurveTo(512, 718, 426, 704);
    ctx.closePath();
    ctx.fill();

    // Lower full shaded lip
    const lowerGrad = ctx.createLinearGradient(512, 704, 512, 760);
    lowerGrad.addColorStop(0, 'rgba(92, 20, 32, 0.72)');
    lowerGrad.addColorStop(0.45, lipHex);
    lowerGrad.addColorStop(1, 'rgba(130, 38, 48, 0.82)');
    ctx.fillStyle = lowerGrad;
    ctx.beginPath();
    ctx.moveTo(436, 706);
    ctx.quadraticCurveTo(512, 762, 588, 706);
    ctx.quadraticCurveTo(512, 716, 436, 706);
    ctx.closePath();
    ctx.fill();

    // Soft glossy lip-balm highlight on lower lip
    const gloss = ctx.createRadialGradient(512, 728, 3, 512, 728, 34);
    gloss.addColorStop(0, 'rgba(255, 232, 240, 0.56)');
    gloss.addColorStop(1, 'rgba(255, 232, 240, 0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.ellipse(512, 728, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Parted mouth seam & subtle smile corner shadows
    ctx.strokeStyle = 'rgba(48, 10, 18, 0.82)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(422, 704);
    ctx.quadraticCurveTo(512, 718, 602, 704);
    ctx.stroke();

    // Soft under-lip shadow
    const underLip = ctx.createRadialGradient(512, 766, 4, 512, 766, 48);
    underLip.addColorStop(0, 'rgba(84, 36, 32, 0.28)');
    underLip.addColorStop(1, 'rgba(84, 36, 32, 0)');
    ctx.fillStyle = underLip;
    ctx.beginPath();
    ctx.ellipse(512, 766, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Confident heroic sculpted male lips
    ctx.fillStyle = 'rgba(130, 68, 56, 0.42)';
    ctx.beginPath();
    ctx.moveTo(436, 708);
    ctx.quadraticCurveTo(512, 690, 588, 704);
    ctx.quadraticCurveTo(512, 738, 436, 708);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3d1c17';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(434, 708);
    ctx.quadraticCurveTo(516, 724, 592, 698);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 224, 210, 0.22)';
    ctx.beginPath();
    ctx.ellipse(512, 726, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const underLip = ctx.createRadialGradient(512, 756, 4, 512, 756, 46);
    underLip.addColorStop(0, 'rgba(72, 30, 26, 0.34)');
    underLip.addColorStop(1, 'rgba(72, 30, 26, 0)');
    ctx.fillStyle = underLip;
    ctx.beginPath();
    ctx.ellipse(512, 756, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createLayeredPauldronGeometry(radius = 0.19): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
  geo.scale(1.22, 0.78, 1.08);
  return geo;
}

function createCurvedTubeGeometry(
  points: Array<[number, number, number]>,
  radiusStart: number,
  radiusEnd: number,
  radialSegs = 12,
  tubularSegs = 24,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radiusStart, radialSegs, false);

  const pos = geo.attributes.position;
  const ringCount = tubularSegs + 1;
  const vertsPerRing = radialSegs + 1;
  const center = new THREE.Vector3();
  const vert = new THREE.Vector3();

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    const scale = THREE.MathUtils.lerp(1.0, radiusEnd / Math.max(0.001, radiusStart), t);
    for (let j = 0; j < vertsPerRing; j++) {
      const idx = i * vertsPerRing + j;
      vert.fromBufferAttribute(pos, idx);
      vert.sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(idx, vert.x, vert.y, vert.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createDiamondBladeGeometry(
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  thickness = 0.022,
): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const unit = dir.clone().normalize();

  let side = new THREE.Vector3().crossVectors(unit, new THREE.Vector3(0, 0, 1));
  if (side.lengthSq() < 0.001) {
    side = new THREE.Vector3().crossVectors(unit, new THREE.Vector3(1, 0, 0));
  }
  side.normalize();
  const thickDir = new THREE.Vector3().crossVectors(unit, side).normalize();

  const shoulder = start.clone().addScaledVector(unit, len * 0.14);
  const mid = start.clone().addScaledVector(unit, len * 0.56);

  const v: number[] = [];
  const pushV = (p: THREE.Vector3) => {
    v.push(p.x, p.y, p.z);
  };

  pushV(start);
  pushV(shoulder.clone().addScaledVector(side, width * 0.48));
  pushV(shoulder.clone().addScaledVector(thickDir, thickness));
  pushV(shoulder.clone().addScaledVector(side, -width * 0.48));
  pushV(shoulder.clone().addScaledVector(thickDir, -thickness));
  pushV(mid.clone().addScaledVector(side, width * 0.54));
  pushV(mid.clone().addScaledVector(thickDir, thickness * 0.85));
  pushV(mid.clone().addScaledVector(side, -width * 0.54));
  pushV(mid.clone().addScaledVector(thickDir, -thickness * 0.85));
  pushV(end);

  const indices = [
    0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 8, 3, 8, 4,
    4, 8, 5, 4, 5, 1,
    5, 9, 6, 6, 9, 7, 7, 9, 8, 8, 9, 5,
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildFighterRig(id: FighterId, mats: MaterialLibrary): FighterRig {
  const group = new THREE.Group();
  group.name = `FIGHTER_${id.toUpperCase()}`;

  const geometries: THREE.BufferGeometry[] = [];
  const localTextures: THREE.Texture[] = [];
  const clonedMaterials = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    localTextures.push(t);
    return t;
  };
  const getMat = (base: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial): THREE.MeshStandardMaterial => {
    let cloned = clonedMaterials.get(base);
    if (!cloned) {
      cloned = base.clone();
      cloned.userData.baseEmissive = cloned.emissive.clone();
      cloned.userData.baseEmissiveIntensity = cloned.emissiveIntensity;
      clonedMaterials.set(base, cloned);
    }
    return cloned;
  };

  const shadowTex = createContactShadowTexture();
  const shadowGeo = track(new THREE.PlaneGeometry(1.75, 1.75));
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  group.add(contactShadow);

  const ringColors: Record<FighterId, number> = {
    mitena: 0x38bdf8,
    danaya: 0xa16207,
    alena: 0x10b981,
    amihan: 0x93c5fd,
    pirena: 0xef4444,
    minea: 0xf59e0b,
    cassiopea: 0xc084fc,
    gargan: 0x9333ea,
    adhara: 0x14b8a6,
    avria: 0xe11d48,
    ether: 0xa855f7,
    emre: 0xfacc15,
    arde: 0xf97316,
    haliya: 0x67e8f9,
    agua: 0x0284c7,
    alipato: 0xff4500,
    sari_a: 0xb45309,
    avilan: 0x38bdf8,
    lavanea: 0xf97316,
    celebes: 0x0ea5e9,
    harahem: 0x22c55e,
    erenea: 0x7dd3fc,
    lira: 0x38bdf8,
    mira: 0xef4444,
  };
  const ringGeo = track(new THREE.RingGeometry(0.72, 0.92, 40));
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColors[id],
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.025;
  group.add(telegraphRing);

  // Sacred glowing Brilyante elemental foot sigil beneath every fighter — uniquely tailored to each character's skills
  const powerColors = FIGHTER_POWER_COLORS[id];
  const sigilCanvas = document.createElement('canvas');
  sigilCanvas.width = 512;
  sigilCanvas.height = 512;
  const sctx = sigilCanvas.getContext('2d')!;
  const scx = 256;
  const scy = 256;
  sctx.clearRect(0, 0, 512, 512);
  const sGrad = sctx.createRadialGradient(scx, scy, 32, scx, scy, 248);
  sGrad.addColorStop(0, 'rgba(0,0,0,0)');
  sGrad.addColorStop(0.55, `${powerColors.glow}26`);
  sGrad.addColorStop(0.84, `${powerColors.core}77`);
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = sGrad;
  sctx.beginPath();
  sctx.arc(scx, scy, 248, 0, Math.PI * 2);
  sctx.fill();

  sctx.strokeStyle = powerColors.core;
  sctx.lineWidth = 4;
  sctx.beginPath();
  sctx.arc(scx, scy, 206, 0, Math.PI * 2);
  sctx.stroke();

  sctx.save();
  sctx.translate(scx, scy);
  sctx.lineCap = 'round';
  sctx.lineJoin = 'round';

  const drawPolygon = (sides: number, outerR: number, innerR: number, stroke: string, width = 3, offset = 0) => {
    sctx.strokeStyle = stroke;
    sctx.lineWidth = width;
    sctx.beginPath();
    const total = sides * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = offset + (i / total) * Math.PI * 2;
      if (i === 0) sctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else sctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    sctx.closePath();
    sctx.stroke();
  };

  switch (id) {
    case 'mitena':
      // 6-point crystalline cryo snowflake
      sctx.strokeStyle = powerColors.core;
      sctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        sctx.beginPath();
        sctx.moveTo(0, 0);
        sctx.lineTo(Math.cos(a) * 198, Math.sin(a) * 198);
        const bx = Math.cos(a) * 128;
        const by = Math.sin(a) * 128;
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(a + 0.6) * 46, by + Math.sin(a + 0.6) * 46);
        sctx.moveTo(bx, by);
        sctx.lineTo(bx + Math.cos(a - 0.6) * 46, by + Math.sin(a - 0.6) * 46);
        sctx.stroke();
      }
      drawPolygon(6, 108, 72, powerColors.rim, 3);
      break;
    case 'danaya':
      // Earthen monolith square compass + vine arcs
      sctx.strokeStyle = powerColors.glow;
      sctx.lineWidth = 4;
      sctx.strokeRect(-126, -126, 252, 252);
      sctx.rotate(Math.PI / 4);
      sctx.strokeStyle = powerColors.core;
      sctx.strokeRect(-126, -126, 252, 252);
      sctx.rotate(-Math.PI / 4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        sctx.strokeStyle = powerColors.rim;
        sctx.beginPath();
        sctx.arc(Math.cos(a) * 138, Math.sin(a) * 138, 34, a - 1.1, a + 1.1);
        sctx.stroke();
      }
      break;
    case 'alena':
      // Concentric rippling ocean tide crests
      for (let r = 68; r <= 186; r += 38) {
        sctx.strokeStyle = r % 76 === 0 ? powerColors.core : powerColors.glow;
        sctx.lineWidth = 3.5;
        sctx.beginPath();
        for (let s = 0; s <= 72; s++) {
          const a = (s / 72) * Math.PI * 2;
          const wr = r + Math.sin(a * 6 + r * 0.04) * 10;
          if (s === 0) sctx.moveTo(Math.cos(a) * wr, Math.sin(a) * wr);
          else sctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr);
        }
        sctx.closePath();
        sctx.stroke();
      }
      break;
    case 'amihan':
      // Swept gale pinwheel spirals
      for (let i = 0; i < 6; i++) {
        const base = (i / 6) * Math.PI * 2;
        sctx.strokeStyle = i % 2 === 0 ? powerColors.core : powerColors.glow;
        sctx.lineWidth = 4;
        sctx.beginPath();
        for (let t = 0; t <= 24; t++) {
          const p = t / 24;
          const a = base + p * 1.45;
          const r = 34 + p * 160;
          if (t === 0) sctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else sctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        sctx.stroke();
      }
      break;
    case 'pirena':
      // Twin phoenix flame triangles + fiery corona
      drawPolygon(3, 198, 108, powerColors.core, 4, -Math.PI / 2);
      drawPolygon(3, 198, 108, powerColors.glow, 4, Math.PI / 2);
      drawPolygon(12, 168, 128, powerColors.rim, 2.5);
      break;
    case 'minea': {
      // Four-Gem Mother Brilyante mandala (4 distinct elemental corners!)
      const gemHex = ['#ef4444', '#7dd3fc', '#06b6d4', '#22c55e'];
      sctx.strokeStyle = '#fef08a';
      sctx.lineWidth = 3.5;
      sctx.beginPath();
      sctx.arc(0, 0, 146, 0, Math.PI * 2);
      sctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
        const gx = Math.cos(a) * 146;
        const gy = Math.sin(a) * 146;
        sctx.fillStyle = gemHex[i];
        sctx.beginPath();
        sctx.moveTo(gx, gy - 30);
        sctx.lineTo(gx + 22, gy);
        sctx.lineTo(gx, gy + 30);
        sctx.lineTo(gx - 22, gy);
        sctx.closePath();
        sctx.fill();
      }
      drawPolygon(8, 106, 70, '#fef9c3', 3);
      break;
    }
    case 'cassiopea':
      // Astrolabe Eye of the Mata + crescent
      sctx.strokeStyle = powerColors.glow;
      sctx.lineWidth = 3.5;
      sctx.beginPath();
      sctx.ellipse(0, 0, 184, 96, 0, 0, Math.PI * 2);
      sctx.stroke();
      sctx.strokeStyle = '#fde047';
      sctx.beginPath();
      sctx.arc(0, 0, 64, 0, Math.PI * 2);
      sctx.stroke();
      sctx.fillStyle = powerColors.core;
      sctx.beginPath();
      sctx.arc(0, 0, 22, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = powerColors.rim;
      sctx.setLineDash([10, 14]);
      sctx.beginPath();
      sctx.arc(0, 0, 166, 0, Math.PI * 2);
      sctx.stroke();
      break;
    case 'adhara':
      // Inverted cursed violet pentagram seal
      sctx.strokeStyle = '#d946ef';
      sctx.lineWidth = 4;
      sctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const a = Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5);
        const px = Math.cos(a) * 186;
        const py = Math.sin(a) * 186;
        if (i === 0) sctx.moveTo(px, py);
        else sctx.lineTo(px, py);
      }
      sctx.stroke();
      sctx.strokeStyle = powerColors.core;
      sctx.beginPath();
      sctx.arc(0, 0, 128, 0, Math.PI * 2);
      sctx.stroke();
      break;
    case 'emre':
      // 12-ray radiant Devas sun-halo cross-star
      drawPolygon(12, 202, 118, '#fef08a', 4);
      sctx.strokeStyle = '#ffffff';
      sctx.lineWidth = 5;
      sctx.beginPath();
      sctx.moveTo(-190, 0); sctx.lineTo(190, 0);
      sctx.moveTo(0, -190); sctx.lineTo(0, 190);
      sctx.stroke();
      break;
    case 'arde':
      // Jagged volcanic dragon-tooth maw ring
      drawPolygon(12, 202, 140, '#f97316', 4.5);
      drawPolygon(6, 134, 88, '#fef08a', 3);
      break;
    case 'haliya':
      // Twin interlocking silver crescent moons
      sctx.strokeStyle = '#e0f2fe';
      sctx.lineWidth = 4.5;
      sctx.beginPath();
      sctx.arc(-34, 0, 120, Math.PI * 0.3, Math.PI * 1.7);
      sctx.stroke();
      sctx.beginPath();
      sctx.arc(34, 0, 120, -Math.PI * 0.7, Math.PI * 0.7);
      sctx.stroke();
      sctx.strokeStyle = '#93c5fd';
      sctx.beginPath();
      sctx.arc(0, 0, 168, 0, Math.PI * 2);
      sctx.stroke();
      break;
    case 'ether':
      // Ouroboros coiled serpent rings + venom fangs
      sctx.strokeStyle = '#10b981';
      sctx.lineWidth = 5;
      sctx.beginPath();
      sctx.arc(0, 0, 164, 0.25, Math.PI * 2 - 0.15);
      sctx.stroke();
      sctx.strokeStyle = '#a3e635';
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.arc(0, 0, 122, -Math.PI * 0.8, Math.PI * 0.9);
      sctx.stroke();
      drawPolygon(2, 192, 92, '#c084fc', 3, Math.PI / 2);
      break;
    case 'lira':
      // Musical harmonic sine rings + golden treble diamond
      sctx.strokeStyle = '#38bdf8';
      sctx.lineWidth = 3;
      for (let r = 80; r <= 176; r += 32) {
        sctx.beginPath();
        sctx.arc(0, 0, r, 0, Math.PI * 2);
        sctx.stroke();
      }
      drawPolygon(4, 150, 56, '#fbbf24', 3.5, Math.PI / 4);
      break;
    case 'mira':
      // Saw-tooth spinning flame chakram
      sctx.strokeStyle = '#ef4444';
      sctx.lineWidth = 4;
      sctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a1 = (i / 16) * Math.PI * 2;
        const a2 = ((i + 0.65) / 16) * Math.PI * 2;
        sctx.lineTo(Math.cos(a1) * 194, Math.sin(a1) * 194);
        sctx.lineTo(Math.cos(a2) * 136, Math.sin(a2) * 136);
      }
      sctx.closePath();
      sctx.stroke();
      drawPolygon(6, 108, 64, '#fef08a', 3);
      break;
    case 'lavanea':
      // 12-point primordial solar corona wheel
      drawPolygon(12, 200, 102, '#fb923c', 4);
      sctx.strokeStyle = '#fef08a';
      sctx.lineWidth = 3.5;
      sctx.beginPath();
      sctx.arc(0, 0, 114, 0, Math.PI * 2);
      sctx.stroke();
      break;
    case 'alipato':
      // 8-point flying spark-dart star
      drawPolygon(8, 202, 82, '#ff6b00', 4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        sctx.fillStyle = '#ffffff';
        sctx.beginPath();
        sctx.arc(Math.cos(a) * 168, Math.sin(a) * 168, 9, 0, Math.PI * 2);
        sctx.fill();
      }
      break;
    case 'avilan':
      // Winged Mulawin V-crest pinions
      sctx.strokeStyle = '#38bdf8';
      sctx.lineWidth = 4;
      for (let k = 0; k < 5; k++) {
        const spread = 56 + k * 28;
        sctx.beginPath();
        sctx.moveTo(0, -140 + k * 22);
        sctx.lineTo(-spread, 80 - k * 14);
        sctx.moveTo(0, -140 + k * 22);
        sctx.lineTo(spread, 80 - k * 14);
        sctx.stroke();
      }
      drawPolygon(4, 100, 42, '#fef08a', 3);
      break;
    case 'erenea': {
      // Tilted constellation star map
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const r = i % 2 === 0 ? 176 : 122;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      sctx.strokeStyle = '#bae6fd';
      sctx.lineWidth = 3;
      sctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? sctx.moveTo(x, y) : sctx.lineTo(x, y)));
      sctx.closePath();
      sctx.stroke();
      pts.forEach(([x, y]) => {
        sctx.fillStyle = '#ffffff';
        sctx.beginPath();
        sctx.arc(x, y, 10, 0, Math.PI * 2);
        sctx.fill();
      });
      break;
    }
    case 'agua':
      // Scalloped nacreous seashell rosette + trident points
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
        sctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#ffffff';
        sctx.lineWidth = 3.5;
        sctx.beginPath();
        sctx.arc(Math.cos(a) * 112, Math.sin(a) * 112, 68, a - 1.2, a + 1.2);
        sctx.stroke();
      }
      drawPolygon(3, 140, 52, '#0284c7', 3.5, -Math.PI / 2);
      break;
    case 'celebes':
      // Abyssal deep-sea pressure waves + bioluminescent dots
      sctx.strokeStyle = '#0ea5e9';
      sctx.lineWidth = 4;
      sctx.beginPath();
      sctx.arc(0, 0, 148, 0, Math.PI * 2);
      sctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        sctx.fillStyle = '#a5f3fc';
        sctx.beginPath();
        sctx.arc(Math.cos(a) * 182, Math.sin(a) * 182, 8, 0, Math.PI * 2);
        sctx.fill();
      }
      break;
    case 'harahem':
      // Octagonal mossy-jade sanctuary seal + gold ring
      drawPolygon(8, 192, 168, '#22c55e', 4.5);
      sctx.strokeStyle = '#fbbf24';
      sctx.lineWidth = 4;
      sctx.beginPath();
      sctx.arc(0, 0, 118, 0, Math.PI * 2);
      sctx.stroke();
      break;
    case 'sari_a':
      // Blooming 8-petal emerald lotus blossom
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        sctx.save();
        sctx.rotate(a);
        sctx.strokeStyle = i % 2 === 0 ? '#4ade80' : '#fef08a';
        sctx.lineWidth = 3.5;
        sctx.beginPath();
        sctx.ellipse(0, -112, 34, 72, 0, 0, Math.PI * 2);
        sctx.stroke();
        sctx.restore();
      }
      break;
    case 'gargan':
      // Cracked void eclipse ring + claymore cross blades
      sctx.strokeStyle = '#7e22ce';
      sctx.lineWidth = 6;
      sctx.beginPath();
      sctx.arc(0, 0, 178, 0, Math.PI * 2);
      sctx.stroke();
      sctx.strokeStyle = '#c084fc';
      sctx.lineWidth = 3;
      drawPolygon(4, 206, 86, '#a855f7', 4, Math.PI / 4);
      sctx.fillStyle = '#09090b';
      sctx.beginPath();
      sctx.arc(0, 0, 88, 0, Math.PI * 2);
      sctx.fill();
      break;
    case 'avria':
      // Spiked imperial Etheria hex-crown seal
      drawPolygon(6, 198, 128, '#e11d48', 4, -Math.PI / 2);
      sctx.strokeStyle = '#fde047';
      sctx.lineWidth = 3.5;
      sctx.beginPath();
      sctx.arc(0, 0, 128, 0, Math.PI * 2);
      sctx.stroke();
      drawPolygon(6, 124, 92, '#a855f7', 3);
      break;
    default:
      sctx.setLineDash([22, 16]);
      sctx.strokeStyle = powerColors.glow;
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.arc(0, 0, 184, 0, Math.PI * 2);
      sctx.stroke();
      sctx.setLineDash([]);
      drawPolygon(8, 206, 138, `${powerColors.core}bb`, 2.5);
      break;
  }
  sctx.restore();

  const sigilTex = trackTex(new THREE.CanvasTexture(sigilCanvas));
  sigilTex.colorSpace = THREE.SRGBColorSpace;
  sigilTex.anisotropy = 4;
  const sigilGeo = track(new THREE.PlaneGeometry(1.92, 1.92));
  const sigilMat = new THREE.MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const elementalSigil = new THREE.Mesh(sigilGeo, sigilMat);
  elementalSigil.rotation.x = -Math.PI / 2;
  elementalSigil.position.y = 0.021;
  group.add(elementalSigil);

  const brilyanteGemMats: THREE.MeshPhysicalMaterial[] = [];

  const boneWorldPositions: Record<keyof FighterBones, THREE.Vector3> = {
    root: new THREE.Vector3(0, 0, 0),
    pelvis: new THREE.Vector3(0, 0.96, 0),
    spine: new THREE.Vector3(0, 1.16, 0),
    chest: new THREE.Vector3(0, 1.48, 0),
    neck: new THREE.Vector3(0, 1.77, 0),
    head: new THREE.Vector3(0, 1.92, 0),
    upperArmL: new THREE.Vector3(-0.34, 1.69, 0),
    forearmL: new THREE.Vector3(-0.46, 1.38, 0),
    handL: new THREE.Vector3(-0.47, 1.08, 0),
    upperArmR: new THREE.Vector3(0.34, 1.69, 0),
    forearmR: new THREE.Vector3(0.46, 1.38, 0),
    handR: new THREE.Vector3(0.47, 1.08, 0),
    thighL: new THREE.Vector3(-0.15, 1.02, 0),
    shinL: new THREE.Vector3(-0.18, 0.62, 0),
    footL: new THREE.Vector3(-0.18, 0.24, 0),
    thighR: new THREE.Vector3(0.15, 1.02, 0),
    shinR: new THREE.Vector3(0.18, 0.62, 0),
    footR: new THREE.Vector3(0.18, 0.24, 0),
  };

  const makeBone = (name: keyof FighterBones, parent: THREE.Object3D, parentName?: keyof FighterBones) => {
    const b = new THREE.Group();
    b.name = name;
    const wp = boneWorldPositions[name];
    if (parentName) {
      b.position.copy(wp).sub(boneWorldPositions[parentName]);
    } else {
      b.position.copy(wp);
    }
    parent.add(b);
    return b;
  };

  const root = new THREE.Group();
  root.name = 'root';
  root.position.y = -0.055;
  group.add(root);

  const pelvis = makeBone('pelvis', root, 'root');
  const spine = makeBone('spine', pelvis, 'pelvis');
  const chest = makeBone('chest', spine, 'spine');
  const neck = makeBone('neck', chest, 'chest');
  const head = makeBone('head', neck, 'neck');

  const upperArmL = makeBone('upperArmL', chest, 'chest');
  const forearmL = makeBone('forearmL', upperArmL, 'upperArmL');
  const handL = makeBone('handL', forearmL, 'forearmL');

  const upperArmR = makeBone('upperArmR', chest, 'chest');
  const forearmR = makeBone('forearmR', upperArmR, 'upperArmR');
  const handR = makeBone('handR', forearmR, 'forearmR');

  const thighL = makeBone('thighL', pelvis, 'pelvis');
  const shinL = makeBone('shinL', thighL, 'thighL');
  const footL = makeBone('footL', shinL, 'shinL');

  const thighR = makeBone('thighR', pelvis, 'pelvis');
  const shinR = makeBone('shinR', thighR, 'thighR');
  const footR = makeBone('footR', shinR, 'shinR');

  const bones: FighterBones = {
    root, pelvis, spine, chest, neck, head,
    upperArmL, forearmL, handL, upperArmR, forearmR, handR,
    thighL, shinL, footL, thighR, shinR, footR,
  };

  // Back-mounted skill-matched elemental crest halo framing the character cleanly behind the shoulders
  const skillBackHaloGeo = track(new THREE.PlaneGeometry(1.18, 1.18));
  const skillBackHaloMat = new THREE.MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const skillBackHalo = new THREE.Mesh(skillBackHaloGeo, skillBackHaloMat);
  skillBackHalo.name = `${id.toUpperCase()}_SkillBackHalo`;
  skillBackHalo.position.set(0, 0.14, -0.26);
  skillBackHalo.castShadow = false;
  skillBackHalo.receiveShadow = false;
  bones.chest.add(skillBackHalo);

  // Dedicated Palm Sockets: Exactly located at the palm center where fingers grasp
  const rightPalmSocket = new THREE.Group();
  rightPalmSocket.name = `${id.toUpperCase()}_RightPalmSocket`;
  rightPalmSocket.position.copy(bVec(0.47, -0.04, 1.08)).sub(boneWorldPositions.handR);
  bones.handR.add(rightPalmSocket);

  const leftPalmSocket = new THREE.Group();
  leftPalmSocket.name = `${id.toUpperCase()}_LeftPalmSocket`;
  leftPalmSocket.position.copy(bVec(-0.47, -0.04, 1.08)).sub(boneWorldPositions.handL);
  bones.handL.add(leftPalmSocket);

  // Wand / weapon attachment logic: Direct physical anchoring into the right palm socket
  const wandRod = (
    name: string,
    y1: number,
    y2: number,
    radius: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    segs = 14,
    radius2?: number,
  ) => {
    const len = Math.max(0.01, Math.abs(y2 - y1));
    const midY = (y1 + y2) * 0.5;
    const geo = track(new THREE.CylinderGeometry(radius2 ?? radius, radius, len, segs));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.position.set(0, midY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rightPalmSocket.add(mesh);
    return mesh;
  };

  const wandBlade = (
    name: string,
    start: [number, number, number],
    end: [number, number, number],
    width: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    thickness = 0.022,
  ) => {
    const va = new THREE.Vector3(...start);
    const vb = new THREE.Vector3(...end);
    const geo = track(createDiamondBladeGeometry(va, vb, width, thickness));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rightPalmSocket.add(mesh);
    return mesh;
  };

  const wandTorus = (
    name: string,
    y: number,
    major: number,
    minor: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    rot: [number, number, number] = [Math.PI / 2, 0, 0],
    x = 0,
    z = 0,
  ) => {
    const geo = track(new THREE.TorusGeometry(major, minor, 14, 36));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.set(...rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rightPalmSocket.add(mesh);
    return mesh;
  };

  const wandTube = (
    name: string,
    pts: Array<[number, number, number]>,
    rStart: number,
    rEnd: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  ) => {
    const geo = track(createCurvedTubeGeometry(pts, rStart, rEnd));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rightPalmSocket.add(mesh);
    return mesh;
  };

  const wandUv = (
    name: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    segs = 18,
    rings = 14,
  ) => {
    const geo = track(new THREE.SphereGeometry(1, segs, rings));
    geo.scale(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rightPalmSocket.add(mesh);
    return mesh;
  };

  const attachLocal = (
    mesh: THREE.Object3D,
    bone: keyof FighterBones,
    worldCenter: THREE.Vector3,
    rot?: [number, number, number],
    partHeight?: number,
  ) => {
    mesh.position.copy(worldCenter).sub(boneWorldPositions[bone]);
    if (rot) mesh.rotation.set(...rot);
    mesh.userData.partHeight = partHeight ?? worldCenter.y;
    mesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    bones[bone].add(mesh);
    return mesh;
  };

  const uv = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
    segs = 22,
    rings = 16,
  ) => {
    const geo = track(new THREE.SphereGeometry(1, segs, rings));
    geo.scale(sx, sz, sy);
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    return attachLocal(mesh, bone, bVec(bx, by, bz));
  };

  const cube = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bevel = 0.03,
    bone: keyof FighterBones,
    rot?: [number, number, number],
  ) => {
    const geo = track(createBeveledCubeGeometry(sx, sz, sy, bevel));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    return attachLocal(mesh, bone, bVec(bx, by, bz), rot);
  };

  const armorPlate = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    topW: number,
    botW: number,
    h: number,
    depth: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
    rot?: [number, number, number],
  ) => {
    const geo = track(createArmorPlateGeometry(topW, botW, h, depth, Math.min(0.024, depth * 0.45)));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    return attachLocal(mesh, bone, bVec(bx, by, bz), rot);
  };

  const drapedCloth = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    rTop: number,
    rBot: number,
    height: number,
    thetaStart: number,
    thetaLength: number,
    pleatCount: number,
    pleatDepth: number,
    hemPoint: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
    rot?: [number, number, number],
  ) => {
    const geo = track(
      createDrapedSkirtArcGeometry(rTop, rBot, height, thetaStart, thetaLength, 32, 12, pleatCount, pleatDepth, hemPoint),
    );
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    return attachLocal(mesh, bone, bVec(bx, by, bz), rot);
  };

  const rod = (
    name: string,
    a: [number, number, number],
    b: [number, number, number],
    radius: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
    segs = 14,
    radius2?: number,
  ) => {
    const va = bVec(a[0], a[1], a[2]).sub(boneWorldPositions[bone]);
    const vb = bVec(b[0], b[1], b[2]).sub(boneWorldPositions[bone]);
    const diff = new THREE.Vector3().subVectors(vb, va);
    const len = Math.max(0.01, diff.length());
    const geo = track(new THREE.CylinderGeometry(radius2 ?? radius, radius, len, segs));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
    mesh.userData.partHeight = (a[2] + b[2]) * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bones[bone].add(mesh);
    return mesh;
  };

  const torus = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    major: number,
    minor: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    rot: [number, number, number],
    bone: keyof FighterBones,
  ) => {
    const geo = track(new THREE.TorusGeometry(major, minor, 14, 36));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    return attachLocal(mesh, bone, bVec(bx, by, bz), rot, bz);
  };

  const blade = (
    name: string,
    start: [number, number, number],
    end: [number, number, number],
    width: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
    thickness = 0.022,
  ) => {
    const va = bVec(start[0], start[1], start[2]).sub(boneWorldPositions[bone]);
    const vb = bVec(end[0], end[1], end[2]).sub(boneWorldPositions[bone]);
    const geo = track(createDiamondBladeGeometry(va, vb, width, thickness));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.userData.partHeight = (start[2] + end[2]) * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bones[bone].add(mesh);
    return mesh;
  };

  const tube = (
    name: string,
    ptsBlender: Array<[number, number, number]>,
    rStart: number,
    rEnd: number,
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    bone: keyof FighterBones,
  ) => {
    const localPts = ptsBlender.map((p): [number, number, number] => {
      const v = bVec(p[0], p[1], p[2]).sub(boneWorldPositions[bone]);
      return [v.x, v.y, v.z];
    });
    const geo = track(createCurvedTubeGeometry(localPts, rStart, rEnd));
    const mesh = new THREE.Mesh(geo, getMat(mat));
    mesh.name = name;
    mesh.userData.partHeight =
      ptsBlender.reduce((sum, p) => sum + p[2], 0) / Math.max(1, ptsBlender.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bones[bone].add(mesh);
    return mesh;
  };

  let updateFingerGripCurl: ((tightness: number) => void) | undefined;

  // Procedural sculpted 5-finger articulated hand with realistic cylindrical weapon grip
  const buildSculptedHand = (
    prefix: string,
    side: 'L' | 'R',
    x: number,
    skin: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    trim: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    haBone: 'handL' | 'handR',
    isGrip = side === 'R',
  ) => {
    const handGroup = new THREE.Group();
    // Anchor hand group directly at wrist/palm center in alignment with weapon shaft
    handGroup.position.copy(bVec(x, -0.04, 1.08)).sub(boneWorldPositions[haBone]);

    const sign = side === 'L' ? 1 : -1;
    const outerSign = -sign; // For R: outerSign = +1 (right/outer side with knuckles)

    if (isGrip) {
      // PROCEDURAL CYLINDRICAL FINGER-GRIP:
      // In handGroup local space, the vertical weapon shaft cylinder passes through (0, y, 0).
      // The palm rests snugly against the posterior surface (-Z) of the shaft.
      const palm = new THREE.Mesh(track(createBeveledCubeGeometry(0.082, 0.086, 0.026, 0.010)), getMat(skin));
      palm.position.set(sign * -0.005, 0, -0.022);
      palm.castShadow = true;
      handGroup.add(palm);

      // Fleshy thenar eminence (inner thumb mound)
      const thenarGeo = track(new THREE.SphereGeometry(0.018, 12, 10));
      thenarGeo.scale(1.15, 1.45, 1.1);
      const thenarMesh = new THREE.Mesh(thenarGeo, getMat(skin));
      thenarMesh.position.set(sign * 0.026, -0.018, -0.012);
      thenarMesh.castShadow = true;
      handGroup.add(thenarMesh);

      // Armored knuckle guard plate across dorsal back of hand
      const guard = new THREE.Mesh(track(createBeveledCubeGeometry(0.086, 0.076, 0.014, 0.006)), getMat(trim));
      guard.position.set(0, -0.004, -0.034);
      guard.castShadow = true;
      handGroup.add(guard);

      // Procedural Articulated 4-Finger Grip (Index, Middle, Ring, Pinky)
      const fingerYs = [0.026, 0.009, -0.008, -0.024];
      const fingerRadii = [0.0068, 0.0070, 0.0066, 0.0060];
      const knuckleGeo = track(new THREE.SphereGeometry(0.0072, 10, 8));
      const pipJointGeo = track(new THREE.SphereGeometry(0.0062, 8, 8));
      const dipJointGeo = track(new THREE.SphereGeometry(0.0055, 8, 8));
      const tipGeo = track(new THREE.SphereGeometry(0.0050, 8, 8));

      const fingerChains: Array<{
        mcp: THREE.Group;
        pip: THREE.Group;
        dip: THREE.Group;
      }> = [];

      for (let f = 0; f < 4; f++) {
        const fy = fingerYs[f];
        const fr = fingerRadii[f];

        // MCP Knuckle joint on the outer palm side
        const mcp = new THREE.Group();
        mcp.position.set(outerSign * 0.024, fy, -0.012);
        const knuckleMesh = new THREE.Mesh(knuckleGeo, getMat(skin));
        knuckleMesh.castShadow = true;
        mcp.add(knuckleMesh);

        // Proximal phalanx: curves along outer lateral surface of cylinder
        const proxPts: Array<[number, number, number]> = [
          [0, 0, 0],
          [outerSign * 0.003, 0, 0.010],
          [outerSign * 0.002, 0.001, 0.020],
        ];
        const proxGeo = track(createCurvedTubeGeometry(proxPts, fr, fr * 0.9, 8, 10));
        const proxMesh = new THREE.Mesh(proxGeo, getMat(skin));
        proxMesh.castShadow = true;
        mcp.add(proxMesh);

        // PIP Joint pivot group
        const pip = new THREE.Group();
        pip.position.set(outerSign * 0.002, 0.001, 0.020);
        const pipMesh = new THREE.Mesh(pipJointGeo, getMat(skin));
        pipMesh.castShadow = true;
        pip.add(pipMesh);

        // Intermediate phalanx: wraps across front face of the shaft
        const midPts: Array<[number, number, number]> = [
          [0, 0, 0],
          [-outerSign * 0.010, 0.001, 0.007],
          [-outerSign * 0.019, 0.001, 0.001],
        ];
        const midGeo = track(createCurvedTubeGeometry(midPts, fr * 0.9, fr * 0.8, 8, 10));
        const midMesh = new THREE.Mesh(midGeo, getMat(skin));
        midMesh.castShadow = true;
        pip.add(midMesh);

        // DIP Joint pivot group
        const dip = new THREE.Group();
        dip.position.set(-outerSign * 0.019, 0.001, 0.001);
        const dipMesh = new THREE.Mesh(dipJointGeo, getMat(skin));
        dipMesh.castShadow = true;
        dip.add(dipMesh);

        // Distal phalanx & fingertip: curls inward toward the palm, locking the cylinder
        const distPts: Array<[number, number, number]> = [
          [0, 0, 0],
          [-outerSign * 0.006, 0, -0.006],
          [-outerSign * 0.007, -0.001, -0.014],
        ];
        const distGeo = track(createCurvedTubeGeometry(distPts, fr * 0.8, fr * 0.7, 8, 10));
        const distMesh = new THREE.Mesh(distGeo, getMat(skin));
        distMesh.castShadow = true;
        dip.add(distMesh);

        const tip = new THREE.Mesh(tipGeo, getMat(skin));
        tip.position.set(-outerSign * 0.007, -0.001, -0.014);
        tip.castShadow = true;
        dip.add(tip);

        pip.add(dip);
        mcp.add(pip);
        handGroup.add(mcp);

        fingerChains.push({ mcp, pip, dip });
      }

      // Opposing Thumb with procedural articulation
      const thumbMcp = new THREE.Group();
      thumbMcp.position.set(sign * 0.026, -0.022, -0.012);
      const thumbKnuckle = new THREE.Mesh(track(new THREE.SphereGeometry(0.0080, 10, 8)), getMat(skin));
      thumbKnuckle.castShadow = true;
      thumbMcp.add(thumbKnuckle);

      // Thumb proximal segment sweeps forward and upward around inner quadrant of shaft
      const thumbProxPts: Array<[number, number, number]> = [
        [0, 0, 0],
        [sign * 0.004, 0.016, 0.016],
        [-sign * 0.006, 0.032, 0.034],
      ];
      const thumbProxGeo = track(createCurvedTubeGeometry(thumbProxPts, 0.0084, 0.0072, 8, 10));
      const thumbProxMesh = new THREE.Mesh(thumbProxGeo, getMat(skin));
      thumbProxMesh.castShadow = true;
      thumbMcp.add(thumbProxMesh);

      // Thumb IP Joint
      const thumbIp = new THREE.Group();
      thumbIp.position.set(-sign * 0.006, 0.032, 0.034);
      const thumbIpMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.0070, 8, 8)), getMat(skin));
      thumbIpMesh.castShadow = true;
      thumbIp.add(thumbIpMesh);

      // Thumb distal segment clamps across front of shaft and locks over fingers
      const thumbDistPts: Array<[number, number, number]> = [
        [0, 0, 0],
        [-sign * 0.014, 0.006, 0.002],
        [-sign * 0.022, 0.002, -0.008],
      ];
      const thumbDistGeo = track(createCurvedTubeGeometry(thumbDistPts, 0.0072, 0.0058, 8, 10));
      const thumbDistMesh = new THREE.Mesh(thumbDistGeo, getMat(skin));
      thumbDistMesh.castShadow = true;
      thumbIp.add(thumbDistMesh);

      const thumbTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.0058, 8, 8)), getMat(skin));
      thumbTip.position.set(-sign * 0.022, 0.002, -0.008);
      thumbTip.castShadow = true;
      thumbIp.add(thumbTip);

      thumbMcp.add(thumbIp);
      handGroup.add(thumbMcp);

      if (haBone === 'handR') {
        updateFingerGripCurl = (tightness: number) => {
          const delta = tightness - 1.0;
          for (const chain of fingerChains) {
            chain.mcp.rotation.y = outerSign * (delta * 0.35);
            chain.pip.rotation.y = outerSign * (delta * 0.45);
            chain.dip.rotation.y = outerSign * (delta * 0.50);
          }
          thumbMcp.rotation.z = -sign * (delta * 0.30);
          thumbIp.rotation.y = -sign * (delta * 0.40);
        };
      }
    } else {
      // Natural relaxed open hand for non-weapon hand
      const palm = new THREE.Mesh(track(createBeveledCubeGeometry(0.082, 0.088, 0.038, 0.012)), getMat(skin));
      palm.position.set(0, -0.01, 0.004);
      palm.castShadow = true;
      handGroup.add(palm);

      const guard = new THREE.Mesh(track(createBeveledCubeGeometry(0.088, 0.038, 0.046, 0.008)), getMat(trim));
      guard.position.set(0, -0.022, 0.004);
      guard.castShadow = true;
      handGroup.add(guard);

      for (let f = 0; f < 4; f++) {
        const fx = sign * (-0.028 + f * 0.019);
        const fPts: Array<[number, number, number]> = [
          [fx, -0.04, 0.006],
          [fx, -0.07, 0.014],
          [fx, -0.095, 0.022],
        ];
        const fGeo = track(createCurvedTubeGeometry(fPts, 0.0072, 0.0054, 8, 12));
        const fMesh = new THREE.Mesh(fGeo, getMat(skin));
        fMesh.castShadow = true;
        handGroup.add(fMesh);
      }

      const tPts: Array<[number, number, number]> = [
        [sign * 0.036, -0.02, 0.008],
        [sign * 0.048, -0.045, 0.018],
        [sign * 0.044, -0.07, 0.024],
      ];
      const tGeo = track(createCurvedTubeGeometry(tPts, 0.0084, 0.0062, 8, 12));
      const tMesh = new THREE.Mesh(tGeo, getMat(skin));
      tMesh.castShadow = true;
      handGroup.add(tMesh);
    }

    handGroup.name = `${prefix}_${side}_SculptedHand`;
    bones[haBone].add(handGroup);
  };

  // Dynamic secondary-motion & living ornament references
  const canTransform = FIGHTER_ROSTER[id].canTransform;
  const capePanels: THREE.Object3D[] = [];
  const wingGroups: Array<{ mesh: THREE.Object3D; side: number; baseRotZ: number }> = [];
  const frontChestArmor: THREE.Object3D[] = [];
  const gownParts: THREE.Object3D[] = [];
  const warriorParts: THREE.Object3D[] = [];
  let isWarriorMode = false;
  let isHeartlessBrutality = false;
  const rotatingHalos: Array<{ mesh: THREE.Object3D; speed: number; axis: 'z' | 'y' }> = [];
  const orbiters: Array<{ mesh: THREE.Object3D; baseY: number; speed: number }> = [];

  const markWarrior = <T extends THREE.Object3D>(obj: T): T => {
    if (!canTransform) {
      // Bathaluman & Kambal-diwa wear their full divine/elemental armor permanently (no transform toggle)
      return obj;
    }
    obj.userData.warriorOnly = true;
    warriorParts.push(obj);
    return obj;
  };
  const markGown = <T extends THREE.Object3D>(obj: T): T => {
    if (!canTransform) {
      return obj;
    }
    gownParts.push(obj);
    return obj;
  };

  type OutfitStyle = 'queenGown' | 'sanggreSkirt' | 'oracleDrape' | 'warcoat' | 'serpentDress' | 'divineVestment';

  const buildSculptedBody = (
    prefix: string,
    skin: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    armor: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    trim: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    cloth: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    _eyeGlow: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    gender: 'female' | 'male' = 'female',
    scaleBulk = 1.0,
    capeMode: 'full' | 'split' | 'none' = 'full',
    outfitStyle: OutfitStyle = 'sanggreSkirt',
  ) => {
    const isFemale = gender === 'female';
    const waistW = isFemale ? 0.165 * scaleBulk : 0.222 * scaleBulk;
    const chestW = isFemale ? 0.264 * scaleBulk : 0.338 * scaleBulk;
    const depthScale = isFemale ? 0.72 : 0.80;

    // 1. Sculpted 3D Human Torso Core (Encantadia Fitted Diwata Bodice / Royal Tunic)
    const torsoGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [isFemale ? 0.222 * scaleBulk : 0.236 * scaleBulk, -0.31],
          [waistW, -0.13],
          [isFemale ? 0.232 * scaleBulk : 0.275 * scaleBulk, 0.05],
          [chestW, 0.22],
          [isFemale ? 0.175 * scaleBulk : 0.22 * scaleBulk, 0.31],
          [0.102, 0.345],
        ],
        28,
      ),
    );
    torsoGeo.scale(1.12, 1.0, depthScale);
    const torsoMesh = new THREE.Mesh(torsoGeo, getMat(cloth));
    torsoMesh.name = `${prefix}_EncantadiaBodice`;
    attachLocal(torsoMesh, 'chest', bVec(0, 0, 1.48));

    // Exposed V-neck / Royal Sweetheart Skin Collarbone (authentic Encantadia Diwata bodice neckline)
    armorPlate(`${prefix}_SkinCollarV`, 0, -0.170, 1.715, 0.20 * scaleBulk, 0.036, 0.155, 0.018, skin, 'chest', [0.13, 0, 0]);

    // 2. ENCANATADIA DIWATA / ROYAL CLOTH (Gown Form — shown by default on transformable Sang'gres & Royals)
    if (canTransform) {
      // Layered Golden V-Bodice Filigree
      for (const s of [-1, 1]) {
        // Sculpted golden filigree chest ribbons framing bodice (replaces plain robe lapels)
        markGown(
          tube(
            `${prefix}_DiwataBodiceFiligree_${s}`,
            [
              [s * 0.17 * scaleBulk, -0.165, 1.72],
              [s * 0.11 * scaleBulk, -0.198, 1.54],
              [s * 0.045 * scaleBulk, -0.185, 1.32],
            ],
            0.022,
            0.014,
            trim,
            'chest',
          ),
        );
        // Off-shoulder draped Diwata silk shoulder-straps & jewel clasps
        markGown(
          uv(
            `${prefix}_DiwataShoulderClasp_${s}`,
            s * 0.22 * scaleBulk,
            -0.12,
            1.72,
            0.038,
            0.028,
            0.038,
            mats.gold,
            'chest',
            12,
            10,
          ),
        );
      }

      // Diagonal Encantadia Royal Sash sweeping across torso from left shoulder to right hip
      markGown(
        tube(
          `${prefix}_DiwataDiagonalSash`,
          [
            [-0.215 * scaleBulk, -0.145, 1.73],
            [0.0, -0.205, 1.49],
            [0.195 * scaleBulk, -0.162, 1.24],
          ],
          0.038,
          0.032,
          trim,
          'chest',
        ),
      );

      // Fitted Diwata Satin Waist Obi + Central Crest
      markGown(
        torus(
          `${prefix}_DiwataWaistObi`,
          0,
          -0.008,
          1.22,
          (isFemale ? 0.188 : 0.225) * scaleBulk,
          0.038,
          trim,
          [Math.PI / 2, 0, 0],
          'spine',
        ),
      );
    }

    // 3. PANG-DIGMAAN WARRIOR ARMOR ("Baluti ng Sang'gre" — Full Battle Cuirass, Gorget & Layered Plates)
    // Shown during Transformation for transformable fighters, and PERMANENT on Bathaluman & Kambal-diwa!
    frontChestArmor.push(
      markWarrior(
        armorPlate(
          `${prefix}_WarriorBreastplate`,
          0,
          -0.178,
          1.56,
          0.49 * scaleBulk,
          isFemale ? 0.25 * scaleBulk : 0.34 * scaleBulk,
          0.31,
          0.056,
          armor,
          'chest',
          [0.09, 0, 0],
        ),
      ),
    );
    // Central raised V-keel armor ridge down the sternum + faceted glowing Brilyante core gem
    frontChestArmor.push(
      markWarrior(
        armorPlate(
          `${prefix}_WarriorSternumKeel`,
          0,
          -0.212,
          1.54,
          0.11 * scaleBulk,
          0.045 * scaleBulk,
          0.34,
          0.028,
          trim,
          'chest',
          [0.09, 0, 0],
        ),
      ),
    );
    const brilyanteGemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(powerColors.core),
      emissive: new THREE.Color(powerColors.glow),
      emissiveIntensity: 1.35,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.5,
    });
    brilyanteGemMat.userData.baseEmissive = brilyanteGemMat.emissive.clone();
    brilyanteGemMat.userData.baseEmissiveIntensity = brilyanteGemMat.emissiveIntensity;
    clonedMaterials.set(brilyanteGemMat, brilyanteGemMat);
    brilyanteGemMats.push(brilyanteGemMat);
    const brilyanteGemGeo = track(new THREE.OctahedronGeometry(0.044 * scaleBulk, 0));
    brilyanteGemGeo.scale(0.82, 1.24, 0.55);
    const brilyanteChestGem = new THREE.Mesh(brilyanteGemGeo, brilyanteGemMat);
    brilyanteChestGem.name = `${prefix}_BrilyanteChestGem`;
    attachLocal(brilyanteChestGem, 'chest', bVec(0, -0.228, 1.565));
    frontChestArmor.push(brilyanteChestGem);
    const brilyanteBezel = torus(
      `${prefix}_BrilyanteBezel`,
      0,
      -0.222,
      1.565,
      0.048 * scaleBulk,
      0.0085,
      mats.gold,
      [0.09, 0, 0],
      'chest',
    );
    frontChestArmor.push(brilyanteBezel);

    if (isFemale) {
      for (const s of [-1, 1]) {
        frontChestArmor.push(
          markWarrior(
            uv(
              `${prefix}_WarriorBustPlate_${s}`,
              s * 0.105 * scaleBulk,
              -0.172,
              1.585,
              0.096 * scaleBulk,
              0.076,
              0.084,
              armor,
              'chest',
              18,
              14,
            ),
          ),
        );
        frontChestArmor.push(
          markWarrior(
            uv(
              `${prefix}_WarriorBustFiligree_${s}`,
              s * 0.105 * scaleBulk,
              -0.184,
              1.615,
              0.072 * scaleBulk,
              0.044,
              0.032,
              trim,
              'chest',
              14,
              10,
            ),
          ),
        );
      }
    } else {
      for (const s of [-1, 1]) {
        frontChestArmor.push(
          markWarrior(
            uv(
              `${prefix}_WarriorPecPlate_${s}`,
              s * 0.134 * scaleBulk,
              -0.186,
              1.59,
              0.128 * scaleBulk,
              0.072,
              0.098,
              armor,
              'chest',
              16,
              12,
            ),
          ),
        );
      }
    }

    // Ribbed Side Cuirass Plates
    for (const s of [-1, 1]) {
      markWarrior(
        armorPlate(
          `${prefix}_WarriorSideRib_${s}`,
          s * 0.215 * scaleBulk,
          -0.06,
          1.46,
          0.11 * scaleBulk,
          0.09 * scaleBulk,
          0.26,
          0.028,
          armor,
          'chest',
          [0, s * 0.72, 0],
        ),
      );
      markWarrior(uv(`${prefix}_CapeClasp_${s}`, s * 0.22 * scaleBulk, -0.145, 1.72, 0.046, 0.032, 0.046, trim, 'chest', 14, 10));
      markWarrior(uv(`${prefix}_ArmorRivet_${s}`, s * 0.15 * scaleBulk, -0.19, 1.46, 0.022, 0.018, 0.022, mats.gold, 'chest', 10, 8));
    }
    markWarrior(
      armorPlate(`${prefix}_WarriorBackplate`, 0, 0.158, 1.55, 0.47 * scaleBulk, 0.30 * scaleBulk, 0.35, 0.048, armor, 'chest', [-0.08, 0, 0]),
    );
    markWarrior(
      armorPlate(`${prefix}_WarriorBackRidge`, 0, 0.184, 1.55, 0.09 * scaleBulk, 0.045 * scaleBulk, 0.34, 0.024, trim, 'chest', [-0.08, 0, 0]),
    );
    // Heavy Armored Battle Baldric Strap across Cuirass
    frontChestArmor.push(
      markWarrior(
        tube(
          `${prefix}_WarriorBaldric`,
          [
            [-0.24 * scaleBulk, -0.17, 1.73],
            [0, -0.215, 1.48],
            [0.21 * scaleBulk, -0.17, 1.24],
          ],
          0.040,
          0.036,
          trim,
          'chest',
        ),
      ),
    );

    // Sculpted Ribbed Armored Abdomen Corset
    const corsetGeo = track(
      createLatheLimbGeometry(
        [
          [waistW * 1.18, -0.14],
          [waistW * 1.03, -0.02],
          [waistW * 1.15, 0.11],
        ],
        24,
      ),
    );
    corsetGeo.scale(1.12, 1.0, depthScale * 1.04);
    const corsetMesh = new THREE.Mesh(corsetGeo, getMat(armor));
    corsetMesh.name = `${prefix}_WarriorAbCorset`;
    markWarrior(attachLocal(corsetMesh, 'spine', bVec(0, 0, 1.29), undefined, 1.29));
    for (let cBtn = 0; cBtn < 3; cBtn++) {
      markWarrior(
        uv(
          `${prefix}_CorsetRivet_${cBtn}`,
          0,
          -(waistW * depthScale * 1.14) - 0.010,
          1.35 - cBtn * 0.055,
          0.017,
          0.015,
          0.017,
          mats.gold,
          'spine',
          10,
          8,
        ),
      );
    }

    // Clean unobstructed human neck (no collars, rings, or neck wraps)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [isFemale ? 0.088 : 0.104, -0.08],
          [isFemale ? 0.082 : 0.098, 0.02],
          [isFemale ? 0.084 : 0.100, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    // 4. ROBLOX 3D HUMAN HEAD + STYLIZED FACE + WARRIOR BATTLE HELM FINS
    const headGeo = track(createHumanHeadGeometry(isFemale));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = isFemale ? 0.162 : 0.172;
    const faceTex = trackTex(createRobloxFaceTexture(id, isFemale));
    const faceGeo = track(createFaceOverlayGeometry(isFemale, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.32,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
      if (isFemale) {
        uv(`${prefix}_EarCuff_${s}`, s * (headW + 0.012), -0.002, 2.012, 0.01, 0.01, 0.01, trim, 'head', 10, 8);
      }
      // Dramatic Sweeping Encantadia Warrior Battle Crest / Cheek Fins (ignite first in top-down sweep!)
      markWarrior(
        blade(
          `${prefix}_WarriorBattleCrest_${s}`,
          [s * (headW + 0.010), -0.015, 2.05],
          [s * (headW + 0.115), 0.07, 2.40],
          0.082,
          trim,
          'head',
          0.014,
        ),
      );
      markWarrior(
        blade(
          `${prefix}_WarriorTempleWing_${s}`,
          [s * (headW + 0.010), 0.02, 2.13],
          [s * (headW + 0.145), 0.12, 2.30],
          0.058,
          armor,
          'head',
          0.010,
        ),
      );
    }

    // 5. PELVIS, ENCANATADIA PETAL SKIRTS & PANG-DIGMAAN BATTLE WAR-KILT / TASSETS
    uv(`${prefix}_pelvis`, 0, 0, 1.0, (isFemale ? 0.242 : 0.258) * scaleBulk, 0.18 * scaleBulk, 0.188, cloth, 'pelvis');

    if (canTransform) {
      markGown(torus(`${prefix}_SilkObiWaist`, 0, -0.01, 1.155, (isFemale ? 0.205 : 0.238) * scaleBulk, 0.044, trim, [Math.PI / 2, 0, 0], 'pelvis'));
      markGown(uv(`${prefix}_GownWaistBrooch`, 0, -0.228, 1.155, 0.046, 0.024, 0.052, mats.gold, 'pelvis', 12, 10));
    }

    // Heavy Warrior War Belt + Sculpted Brilyante Crest Buckle
    markWarrior(torus(`${prefix}_WarBelt`, 0, -0.01, 1.145, (isFemale ? 0.225 : 0.258) * scaleBulk, 0.036, mats.leather, [Math.PI / 2, 0, 0], 'pelvis'));
    markWarrior(armorPlate(`${prefix}_BeltBuckle`, 0, -0.195, 1.148, 0.165, 0.115, 0.135, 0.030, trim, 'pelvis'));
    for (const bx of [-0.14, -0.075, 0, 0.075, 0.14]) {
      markWarrior(uv(`${prefix}_BeltRivet_${bx}`, bx * scaleBulk, -0.205 + Math.abs(bx) * 0.28, 1.148, 0.018, 0.016, 0.018, mats.gold, 'pelvis', 10, 8));
    }

    const rTop = (isFemale ? 0.245 : 0.275) * scaleBulk;
    const isLongRegaliaPermanent = !canTransform && outfitStyle !== 'warcoat';

    // ENCANATADIA GOWN LOWER LAYER (Graceful Petal-Slit Overskirts + Tapered Royal Loincloth)
    if (canTransform || isLongRegaliaPermanent) {
      const gownTabardLen =
        outfitStyle === 'queenGown' || outfitStyle === 'oracleDrape' || outfitStyle === 'divineVestment'
          ? 0.84
          : 0.72;
      const frontSashPanel = drapedCloth(
        `${prefix}_EncantadiaFrontPanel`,
        0,
        0,
        1.15,
        0.155 * scaleBulk,
        0.24 * scaleBulk,
        gownTabardLen,
        -Math.PI * 0.17,
        Math.PI * 0.34,
        4,
        0.018,
        0.22,
        cloth,
        'pelvis',
      );
      if (canTransform) markGown(frontSashPanel);
      frontSashPanel.userData.clothSway = 'front';
      capePanels.push(frontSashPanel);

      const frontPanelFiligree = armorPlate(
        `${prefix}_EncantadiaPanelTrim`,
        0,
        -0.222,
        1.03 - (gownTabardLen - 0.5) * 0.38,
        0.068,
        0.032,
        gownTabardLen * 0.78,
        0.012,
        trim,
        'pelvis',
        [-0.12, 0, 0],
      );
      if (canTransform) markGown(frontPanelFiligree);

      // Slit Side Hip Silk Ribbons & Petal Overskirts (authentic high-slit Diwata silhouette)
      const skirtHeight = outfitStyle === 'queenGown' || outfitStyle === 'divineVestment' ? 0.90 : 0.82;
      const rBot = (outfitStyle === 'queenGown' ? 0.58 : 0.50) * scaleBulk;

      for (const [side, tStart] of [
        ['L', -Math.PI * 0.96],
        ['R', Math.PI * 0.24],
      ] as const) {
        const petalSkirt = drapedCloth(
          `${prefix}_EncantadiaPetalSkirt_${side}`,
          0,
          0,
          1.15,
          rTop,
          rBot,
          skirtHeight,
          tStart,
          Math.PI * 0.72,
          7,
          0.036,
          0.19,
          cloth,
          'pelvis',
        );
        if (canTransform) markGown(petalSkirt);
        petalSkirt.userData.clothSway = 'side';
        capePanels.push(petalSkirt);

        // Golden / Elemental Scalloped Petal Hem Trim
        const petalTrim = drapedCloth(
          `${prefix}_EncantadiaHemTrim_${side}`,
          0,
          0,
          1.148,
          rTop * 1.01,
          rBot * 1.018,
          skirtHeight + 0.028,
          tStart + 0.04,
          Math.PI * 0.64,
          7,
          0.032,
          0.20,
          trim,
          'pelvis',
        );
        if (canTransform) markGown(petalTrim);
        petalTrim.userData.clothSway = 'side';
        capePanels.push(petalTrim);

        // Upper Sculpted Hip Petal Layer (adds authentic multi-layered Encantadia couture depth!)
        const upperPetal = drapedCloth(
          `${prefix}_EncantadiaHipPetal_${side}`,
          0,
          0,
          1.16,
          rTop * 1.04,
          rTop * 1.62,
          0.36,
          side === 'L' ? -Math.PI * 0.88 : Math.PI * 0.24,
          Math.PI * 0.64,
          5,
          0.024,
          0.18,
          trim,
          'pelvis',
        );
        if (canTransform) markGown(upperPetal);
        upperPetal.userData.clothSway = 'side';
        capePanels.push(upperPetal);
      }

      const backTrain = drapedCloth(
        `${prefix}_EncantadiaBackTrain`,
        0,
        0,
        1.15,
        0.23 * scaleBulk,
        0.50 * scaleBulk,
        0.92,
        Math.PI * 0.68,
        Math.PI * 0.64,
        6,
        0.028,
        0.18,
        cloth,
        'pelvis',
      );
      if (canTransform) markGown(backTrain);
      backTrain.userData.clothSway = 'side';
      capePanels.push(backTrain);
    }

    // WARRIOR MODE ("Pang-Digmaan"): Multi-Tiered Battle Fauld, Winged Hip Tassets & Short War-Kilt
    const buildWarriorSkirtLayers = canTransform || !isLongRegaliaPermanent;
    if (buildWarriorSkirtLayers) {
      const peplumL = markWarrior(
        drapedCloth(
          `${prefix}_WarriorPeplum_L`,
          0,
          0,
          1.155,
          rTop * 1.04,
          rTop * 1.56,
          0.38,
          -Math.PI * 0.92,
          Math.PI * 0.68,
          6,
          0.026,
          0.16,
          armor,
          'pelvis',
        ),
      );
      peplumL.userData.clothSway = 'side';
      capePanels.push(peplumL);

      const peplumR = markWarrior(
        drapedCloth(
          `${prefix}_WarriorPeplum_R`,
          0,
          0,
          1.155,
          rTop * 1.04,
          rTop * 1.56,
          0.38,
          Math.PI * 0.24,
          Math.PI * 0.68,
          6,
          0.026,
          0.16,
          armor,
          'pelvis',
        ),
      );
      peplumR.userData.clothSway = 'side';
      capePanels.push(peplumR);

      const battleTabard = markWarrior(
        drapedCloth(
          `${prefix}_WarriorBattleTabard`,
          0,
          0,
          1.15,
          0.16 * scaleBulk,
          0.22 * scaleBulk,
          0.44,
          -Math.PI * 0.17,
          Math.PI * 0.34,
          4,
          0.018,
          0.20,
          cloth,
          'pelvis',
        ),
      );
      battleTabard.userData.clothSway = 'front';
      capePanels.push(battleTabard);

      const battleBackKilt = markWarrior(
        drapedCloth(
          `${prefix}_WarriorBattleBackKilt`,
          0,
          0,
          1.15,
          0.21 * scaleBulk,
          0.34 * scaleBulk,
          0.46,
          Math.PI * 0.72,
          Math.PI * 0.56,
          5,
          0.022,
          0.16,
          cloth,
          'pelvis',
        ),
      );
      battleBackKilt.userData.clothSway = 'side';
      capePanels.push(battleBackKilt);
    }

    for (const side of [-1, 1]) {
      markWarrior(uv(`${prefix}_HipCrest_${side}`, side * 0.255 * scaleBulk, -0.04, 1.14, 0.046, 0.046, 0.046, trim, 'pelvis', 12, 10));
    }

    // 6. FULL ARMORED WARRIOR LEGS & GREAVES vs GRACEFUL DIWATA BOOTS
    const thighProfile: Array<[number, number]> = isFemale
      ? [
          [0.105 * scaleBulk, -0.22],
          [0.128 * scaleBulk, -0.05],
          [0.148 * scaleBulk, 0.12],
          [0.132 * scaleBulk, 0.22],
        ]
      : [
          [0.120 * scaleBulk, -0.22],
          [0.142 * scaleBulk, -0.05],
          [0.165 * scaleBulk, 0.12],
          [0.148 * scaleBulk, 0.22],
        ];
    const thighGeo = track(createLatheLimbGeometry(thighProfile));
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.095 * scaleBulk, -0.2],
        [0.116 * scaleBulk, 0.03],
        [0.110 * scaleBulk, 0.18],
      ]),
    );
    const shinGreaveGeo = track(
      createLatheLimbGeometry([
        [0.108 * scaleBulk, -0.19],
        [0.130 * scaleBulk, 0.03],
        [0.124 * scaleBulk, 0.17],
      ]),
    );

    const thighMat = outfitStyle === 'warcoat' ? mats.leather : isFemale ? skin : cloth;

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      const thighMesh = new THREE.Mesh(thighGeo, getMat(thighMat));
      attachLocal(thighMesh, thighBone, bVec(x, 0, 0.84), undefined, 0.84);

      // Warrior Armored Thigh Cuisses + Hip Tasset Wing Plates
      markWarrior(torus(`${prefix}_${side}_ThighStrap`, x, 0, 0.84, (isFemale ? 0.132 : 0.150) * scaleBulk, 0.020, mats.leather, [Math.PI / 2, 0, 0], thighBone));
      markWarrior(armorPlate(`${prefix}_${side}_ThighGuard`, x + sxSign * 0.055 * scaleBulk, -0.095, 0.86, 0.13, 0.105, 0.22, 0.026, armor, thighBone, [0.06, sxSign * 0.28, 0]));
      markWarrior(armorPlate(`${prefix}_${side}_ThighTrim`, x + sxSign * 0.062 * scaleBulk, -0.112, 0.86, 0.045, 0.028, 0.19, 0.014, trim, thighBone, [0.06, sxSign * 0.28, 0]));
      markWarrior(armorPlate(`${prefix}_${side}_TassetUpper`, x * 1.18, -0.145, 1.02, 0.19, 0.145, 0.28, 0.032, armor, 'pelvis', [-0.15, sxSign * 0.26, 0]));
      markWarrior(armorPlate(`${prefix}_${side}_TassetLower`, x * 1.24, -0.135, 0.89, 0.145, 0.105, 0.18, 0.024, trim, 'pelvis', [-0.18, sxSign * 0.28, 0]));

      // Base Leather/Cloth Shin + Full Metallic Warrior Greave Shell
      const shinMesh = new THREE.Mesh(shinGeo, getMat(mats.leather));
      attachLocal(shinMesh, shinBone, bVec(x, 0, 0.48), undefined, 0.48);

      const greaveShell = new THREE.Mesh(shinGreaveGeo, getMat(armor));
      markWarrior(attachLocal(greaveShell, shinBone, bVec(x, 0, 0.48), undefined, 0.48));
      markWarrior(armorPlate(`${prefix}_${side}_KneeCop`, x, -0.125, 0.66, 0.145, 0.095, 0.145, 0.034, trim, thighBone, [0.12, 0, 0]));
      markWarrior(blade(`${prefix}_${side}_KneeWing`, [x + sxSign * 0.06, -0.04, 0.66], [x + sxSign * 0.14, 0.04, 0.78], 0.055, armor, thighBone, 0.010));
      markWarrior(armorPlate(`${prefix}_${side}_GreaveTrim`, x, -0.132, 0.45, 0.055, 0.034, 0.25, 0.018, trim, shinBone));
      markWarrior(blade(`${prefix}_${side}_AnkleWing`, [x + sxSign * 0.075, 0.02, 0.22], [x + sxSign * 0.165, 0.12, 0.36], 0.054, trim, shinBone, 0.010));

      // Boots + Warrior Armored Sabaton Cap
      cube(`${prefix}_${side}_RobloxBoot`, x, -0.055, 0.125, 0.165, 0.24, 0.11, mats.leather, 0.034, footBone);
      uv(`${prefix}_${side}_BootToe`, x, -0.145, 0.12, 0.074, 0.072, 0.05, trim, footBone, 14, 10);
      markWarrior(armorPlate(`${prefix}_${side}_SabatonPlate`, x, -0.095, 0.165, 0.145, 0.165, 0.115, 0.026, armor, footBone, [-0.55, 0, 0]));
    }

    // 7. ENCANATADIA DIWATA ARMS (Bare + Coiled Armlets & Silk Cuffs in Gown -> Winged Pauldrons & Full Vambraces in Warrior!)
    const armR = isFemale ? 0.092 : 0.112;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const warriorUpperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 1.15 * scaleBulk, 0.0],
        [armR * 1.08 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.08 * scaleBulk, -0.15],
        [armR * 1.00 * scaleBulk, 0.0],
        [armR * 0.90 * scaleBulk, 0.14],
      ]),
    );
    const warriorForearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.14 * scaleBulk, -0.15],
        [armR * 1.18 * scaleBulk, 0.02],
        [armR * 1.04 * scaleBulk, 0.14],
      ]),
    );
    const pauldronGeo = track(createLayeredPauldronGeometry((isFemale ? 0.195 : 0.245) * scaleBulk));
    const pauldronTrimGeo = track(createLayeredPauldronGeometry((isFemale ? 0.21 : 0.26) * scaleBulk));

    const bareUpperArmsInGown = isFemale && outfitStyle !== 'warcoat';

    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const tilt = side === 'L' ? 0.48 : -0.48;
      const sxSign = side === 'L' ? -1 : 1;

      // Multi-Tiered Winged Encantadia Warrior Pauldrons (3 sculpted overlapping layers + soaring shoulder blades!)
      const pOuter = new THREE.Mesh(pauldronGeo, getMat(armor));
      pOuter.rotation.z = tilt;
      markWarrior(attachLocal(pOuter, uaBone, bVec(x * 0.93, 0, 1.67), undefined, 1.67));

      const pMid = new THREE.Mesh(pauldronTrimGeo, getMat(trim));
      pMid.scale.set(1.06, 0.44, 1.06);
      pMid.rotation.z = tilt * 1.14;
      markWarrior(attachLocal(pMid, uaBone, bVec(x * 0.96, 0, 1.715), undefined, 1.715));

      const pTop = new THREE.Mesh(pauldronGeo, getMat(armor));
      pTop.scale.set(0.78, 0.78, 0.78);
      pTop.rotation.z = tilt * 1.25;
      markWarrior(attachLocal(pTop, uaBone, bVec(x * 0.89, 0, 1.755), undefined, 1.755));

      markWarrior(
        blade(
          `${prefix}_${side}_ShoulderWingFin`,
          [x * 0.94, 0.02, 1.71],
          [x * 1.38 + sxSign * 0.07, 0.09, 1.92],
          0.125,
          trim,
          uaBone,
          0.016,
        ),
      );
      markWarrior(
        blade(
          `${prefix}_${side}_WarriorPauldronCrest`,
          [x * 0.86, -0.02, 1.73],
          [x * 1.22 + sxSign * 0.10, 0.03, 2.02],
          0.088,
          armor,
          uaBone,
          0.014,
        ),
      );
      markWarrior(uv(`${prefix}_${side}_PauldronGem`, x * 0.98, -0.055, 1.69, 0.032, 0.024, 0.032, trim, uaBone, 12, 10));

      // Gown / Default Upper Arm vs Warrior Armored Bicep Shell
      if (canTransform) {
        const gownUpperMat = bareUpperArmsInGown ? skin : cloth;
        const upperArmGownMesh = new THREE.Mesh(upperArmGeo, getMat(gownUpperMat));
        markGown(attachLocal(upperArmGownMesh, uaBone, bVec(x, 0, 1.51), undefined, 1.51));
        if (bareUpperArmsInGown) {
          // Iconic Encantadia Coiled Golden Upper-Arm Armlets + Off-Shoulder Silk Drape
          markGown(torus(`${prefix}_${side}_DiwataArmletA`, x, 0, 1.57, armR * 1.08, 0.014, mats.gold, [Math.PI / 2 + 0.15, 0, 0], uaBone));
          markGown(torus(`${prefix}_${side}_DiwataArmletB`, x, 0, 1.50, armR * 1.06, 0.013, trim, [Math.PI / 2 - 0.15, 0, 0], uaBone));
          markGown(uv(`${prefix}_${side}_DiwataShoulderSilk`, x * 0.96, 0, 1.67, armR * 1.18, armR * 1.18, armR * 0.72, cloth, uaBone, 14, 10));
        } else {
          markGown(torus(`${prefix}_${side}_RoyalArmBand`, x, 0, 1.41, armR * 1.08, 0.018, trim, [Math.PI / 2, 0, 0], uaBone));
        }
      }

      const warriorUpperMesh = new THREE.Mesh(warriorUpperArmGeo, getMat(armor));
      markWarrior(attachLocal(warriorUpperMesh, uaBone, bVec(x, 0, 1.51), undefined, 1.51));
      markWarrior(armorPlate(`${prefix}_${side}_BicepGuard`, x + sxSign * 0.045, -0.03, 1.50, 0.095, 0.082, 0.17, 0.022, trim, uaBone, [0, sxSign * 0.25, 0]));

      // Forearm: Gown Fitted Silk Cuff vs Warrior Full Sculpted Vambrace Gauntlet
      if (canTransform) {
        const forearmGownMesh = new THREE.Mesh(forearmGeo, getMat(cloth));
        markGown(attachLocal(forearmGownMesh, faBone, bVec(x, 0, 1.23), undefined, 1.23));
        markGown(torus(`${prefix}_${side}_DiwataElbowRing`, x, 0, 1.35, armR * 1.04, 0.015, mats.gold, [Math.PI / 2, 0, 0], faBone));
        markGown(torus(`${prefix}_${side}_DiwataWristCuff`, x, 0, 1.12, armR * 1.12, 0.018, trim, [Math.PI / 2, 0, 0], faBone));
      }

      const warriorForearmMesh = new THREE.Mesh(warriorForearmGeo, getMat(armor));
      markWarrior(attachLocal(warriorForearmMesh, faBone, bVec(x, 0, 1.23), undefined, 1.23));
      markWarrior(torus(`${prefix}_${side}_WristArmorGuard`, x, 0, 1.13, armR * 1.18, 0.024, trim, [Math.PI / 2, 0, 0], faBone));
      markWarrior(armorPlate(`${prefix}_${side}_WarriorVambrace`, x + sxSign * 0.055, -0.045, 1.22, 0.11, 0.088, 0.24, 0.024, armor, faBone, [0, sxSign * 0.25, 0]));
      markWarrior(blade(`${prefix}_${side}_BracerWingFin`, [x + sxSign * 0.08, 0.02, 1.18], [x + sxSign * 0.19, 0.10, 1.43], 0.078, trim, faBone, 0.012));

      buildSculptedHand(prefix, side, sxSign * 0.47, skin, trim, haBone, false);
    }

    // 8. ENCANATADIA FLOWING CAPE -> SPLIT WARRIOR BATTLE STREAMERS
    if (capeMode === 'full') {
      const mainCape = drapedCloth(
        `${prefix}_EncantadiaRoyalCape`,
        0,
        0.08,
        1.72,
        0.25 * scaleBulk,
        0.56 * scaleBulk,
        1.32,
        Math.PI * 0.56,
        Math.PI * 0.88,
        6,
        0.03,
        0.18,
        cloth,
        'chest',
        [-0.14, 0, 0],
      );
      if (canTransform) markGown(mainCape);
      capePanels.push(mainCape);
      if (canTransform) {
        for (const s of [-1, 1]) {
          const warTail = markWarrior(
            drapedCloth(
              `${prefix}_WarriorBattleCape_${s}`,
              s * 0.08,
              0.08,
              1.70,
              0.15 * scaleBulk,
              0.28 * scaleBulk,
              0.92,
              s < 0 ? Math.PI * 0.62 : Math.PI * 1.06,
              Math.PI * 0.32,
              3,
              0.022,
              0.16,
              cloth,
              'chest',
              [-0.16, 0, 0],
            ),
          );
          capePanels.push(warTail);
        }
      }
    } else if (capeMode === 'split') {
      for (const s of [-1, 1]) {
        const tail = drapedCloth(
          `${prefix}_EncantadiaSplitMantle_${s}`,
          s * 0.08,
          0.08,
          1.70,
          0.17 * scaleBulk,
          0.34 * scaleBulk,
          1.14,
          s < 0 ? Math.PI * 0.6 : Math.PI * 1.04,
          Math.PI * 0.36,
          3,
          0.024,
          0.16,
          cloth,
          'chest',
          [-0.16, 0, 0],
        );
        if (canTransform) markGown(tail);
        capePanels.push(tail);
        if (canTransform) {
          const warStreamer = markWarrior(
            drapedCloth(
              `${prefix}_WarriorBattleStreamer_${s}`,
              s * 0.10,
              0.08,
              1.70,
              0.12 * scaleBulk,
              0.20 * scaleBulk,
              0.78,
              s < 0 ? Math.PI * 0.65 : Math.PI * 1.08,
              Math.PI * 0.28,
              3,
              0.018,
              0.14,
              trim,
              'chest',
              [-0.18, 0, 0],
            ),
          );
          capePanels.push(warStreamer);
        }
      }
    }
  };

  // Bespoke 100%-faithful Haliya costume builder matching her Moon Goddess concept regalia
  const buildHaliyaCostume = () => {
    const prefix = 'HALIYA';
    const skin = mats.skin2;
    const ivory = mats.haliyaIvory;
    const goldLace = mats.haliyaGoldLace;
    const tealMetal = mats.haliyaTealMetal;
    const tealGem = mats.haliyaTealGem;
    const oliveMail = mats.haliyaOliveMail;
    const scaleBulk = 0.92;
    const waistW = 0.152 * scaleBulk;
    const chestW = 0.252 * scaleBulk;
    const depthScale = 0.72;

    // 1. Bare Female Skin Torso & Pelvis Base (enables true bare side-waist cutouts & plunging V)
    const torsoGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.214 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.222 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.168 * scaleBulk, 0.31],
          [0.098, 0.345],
        ],
        28,
      ),
    );
    torsoGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    // Bare abdomen/waist connector on spine bone so torso twists stay seamless
    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.195 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.185 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriff`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Upper Chest Ivory-Gold Filigree Lace V-Plastron (seated cleanly below bare neck)
    armorPlate(`${prefix}_ChestLaceBib`, 0, -0.158, 1.675, 0.215, 0.055, 0.165, 0.014, ivory, 'chest', [0.16, 0, 0]);
    armorPlate(`${prefix}_ChestLaceOverlay`, 0, -0.164, 1.682, 0.185, 0.038, 0.135, 0.010, goldLace, 'chest', [0.16, 0, 0]);
    for (const s of [-1, 1]) {
      tube(
        `${prefix}_BibFiligreeEdge_${s}`,
        [
          [s * 0.095, -0.135, 1.745],
          [s * 0.055, -0.172, 1.675],
          [0, -0.182, 1.595],
        ],
        0.008,
        0.006,
        goldLace,
        'chest',
      );
    }

    // Draped Ivory Silk Bust Cups & Teal-Silver V-Collar Shoulder Lapels
    for (const s of [-1, 1]) {
      uv(`${prefix}_IvoryBust_${s}`, s * 0.098, -0.135, 1.575, 0.105, 0.072, 0.092, ivory, 'chest', 18, 14);
      tube(
        `${prefix}_BustDrapeFoldA_${s}`,
        [
          [s * 0.215, -0.055, 1.635],
          [s * 0.125, -0.175, 1.585],
          [s * 0.025, -0.195, 1.545],
        ],
        0.022,
        0.015,
        ivory,
        'chest',
      );
      tube(
        `${prefix}_BustDrapeFoldB_${s}`,
        [
          [s * 0.205, -0.045, 1.535],
          [s * 0.115, -0.168, 1.525],
          [s * 0.025, -0.192, 1.538],
        ],
        0.020,
        0.014,
        ivory,
        'chest',
      );

      // Swept Teal-Silver Shoulder Lapel Arching from Back Shoulder down to Center Medallion
      tube(
        `${prefix}_TealLapelOuter_${s}`,
        [
          [s * 0.215, 0.075, 1.735],
          [s * 0.255, -0.055, 1.745],
          [s * 0.195, -0.135, 1.675],
          [s * 0.032, -0.202, 1.552],
        ],
        0.024,
        0.018,
        tealMetal,
        'chest',
      );
      tube(
        `${prefix}_TealLapelRim_${s}`,
        [
          [s * 0.228, 0.065, 1.742],
          [s * 0.268, -0.058, 1.752],
          [s * 0.208, -0.142, 1.682],
          [s * 0.042, -0.208, 1.555],
        ],
        0.008,
        0.006,
        goldLace,
        'chest',
      );
      tube(
        `${prefix}_UnderbustTrim_${s}`,
        [
          [0, -0.202, 1.535],
          [s * 0.115, -0.172, 1.475],
          [s * 0.202, -0.085, 1.435],
        ],
        0.010,
        0.008,
        ivory,
        'chest',
      );
    }

    // Center Circular Teal-Silver Chest Medallion Clasp
    torus(`${prefix}_ChestMedallionRing`, 0, -0.208, 1.548, 0.034, 0.009, tealMetal, [0.12, 0, 0], 'chest');
    uv(`${prefix}_ChestMedallionPlate`, 0, -0.204, 1.548, 0.030, 0.010, 0.030, tealMetal, 'chest', 14, 10);
    uv(`${prefix}_ChestMedallionGem`, 0, -0.213, 1.548, 0.018, 0.010, 0.018, tealGem, 'chest', 12, 10);
    frontChestArmor.push(
      armorPlate(`${prefix}_ChestMedallionMarker`, 0, -0.206, 1.548, 0.056, 0.056, 0.056, 0.012, tealMetal, 'chest'),
    );

    // Narrow Hourglass Ivory-Gold Filigree Central Corset Panel (leaves left & right waist flanks bare!)
    armorPlate(`${prefix}_CorsetCenterTop`, 0, -0.168, 1.42, 0.145, 0.102, 0.165, 0.016, ivory, 'chest', [-0.06, 0, 0]);
    armorPlate(`${prefix}_CorsetCenterMid`, 0, -0.148, 1.24, 0.102, 0.125, 0.22, 0.018, ivory, 'spine', [0.06, 0, 0]);
    armorPlate(`${prefix}_CorsetGoldLaceTop`, 0, -0.174, 1.42, 0.095, 0.062, 0.15, 0.010, goldLace, 'chest', [-0.06, 0, 0]);
    armorPlate(`${prefix}_CorsetGoldLaceMid`, 0, -0.154, 1.24, 0.064, 0.088, 0.20, 0.010, goldLace, 'spine', [0.06, 0, 0]);
    armorPlate(`${prefix}_CorsetBackStrip`, 0, 0.132, 1.38, 0.175, 0.125, 0.34, 0.016, ivory, 'chest', [0.06, 0, 0]);

    // 3 Draped Gold Catenary Waist Chains sweeping across the bare side-waist cutouts
    for (let ci = 0; ci < 3; ci++) {
      const zAttach = 1.435 - ci * 0.032;
      const zDip = 1.365 - ci * 0.042;
      const yDip = -0.168 + ci * 0.004;
      tube(
        `${prefix}_WaistChain_${ci}`,
        [
          [-0.165, -0.095, zAttach],
          [-0.088, -0.148, zDip + 0.018],
          [0, yDip, zDip],
          [0.088, -0.148, zDip + 0.018],
          [0.165, -0.095, zAttach],
        ],
        0.0042,
        0.0042,
        goldLace,
        'spine',
      );
    }

    // 2. Clean Unobstructed Skin Neck (zero rings or chokers!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.086, -0.08],
          [0.080, 0.02],
          [0.082, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    // 3. Head, Face, Sleek Parted Hair, Iconic Fan-Crescent Headdress, Brow Wave & Teal Tassel Earrings
    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    // Sleek Center-Parted Dark Hair (crown + smooth parted temple curtains + long flowing back sheet)
    uv(`${prefix}_HairCap`, 0, 0.026, 2.13, 0.178, 0.180, 0.120, mats.hairDark, 'head', 26, 18);
    for (const s of [-1, 1]) {
      uv(`${prefix}_HairPartCrown_${s}`, s * 0.062, -0.052, 2.168, 0.095, 0.098, 0.068, mats.hairDark, 'head', 16, 12);
      tube(
        `${prefix}_HairTemplePart_${s}`,
        [
          [s * 0.015, -0.115, 2.212],
          [s * 0.115, -0.105, 2.165],
          [s * 0.162, -0.015, 2.065],
          [s * 0.155, 0.065, 1.945],
        ],
        0.026,
        0.018,
        mats.hairDark,
        'head',
      );
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
      uv(`${prefix}_EarCuff_${s}`, s * (headW + 0.012), -0.002, 2.012, 0.013, 0.011, 0.016, tealMetal, 'head', 10, 8);
      tube(
        `${prefix}_TealTasselStem_${s}`,
        [
          [s * (headW + 0.015), -0.012, 2.002],
          [s * (headW + 0.010), -0.032, 1.915],
          [s * (headW + 0.005), -0.048, 1.825],
        ],
        0.010,
        0.015,
        tealMetal,
        'head',
      );
      uv(`${prefix}_TealTasselGem_${s}`, s * (headW + 0.013), -0.018, 1.975, 0.010, 0.009, 0.014, tealGem, 'head', 10, 8);
    }

    // Long Back Hair Waterfall strictly at -Z (theta centered at 0)
    drapedCloth(
      `${prefix}_BackHairSheet`,
      0,
      0.035,
      2.11,
      0.165,
      0.225,
      0.58,
      -Math.PI * 0.42,
      Math.PI * 0.84,
      7,
      0.016,
      0.10,
      mats.hairDark,
      'head',
      [0.08, 0, 0],
    );

    // Wavy Teal-Silver Forehead Brow Band + Center Teardrop Gem
    tube(
      `${prefix}_BrowBand`,
      [
        [-0.168, 0.005, 2.035],
        [-0.155, -0.068, 2.112],
        [-0.072, -0.148, 2.152],
        [0, -0.164, 2.132],
        [0.072, -0.148, 2.152],
        [0.155, -0.068, 2.112],
        [0.168, 0.005, 2.035],
      ],
      0.014,
      0.014,
      tealMetal,
      'head',
    );
    uv(`${prefix}_BrowCenterSetting`, 0, -0.167, 2.132, 0.022, 0.010, 0.028, goldLace, 'head', 12, 10);
    uv(`${prefix}_BrowCenterGem`, 0, -0.171, 2.132, 0.015, 0.010, 0.022, tealGem, 'head', 12, 10);

    // Iconic Upright Crescent Fan-Disc Moon Headdress studded with 7 Oval Seafoam Cabochon Gems
    const crestCenter = bVec(0, 0.025, 2.255);
    const crestGroup = new THREE.Group();
    crestGroup.name = `${prefix}_CrescentFanCrest`;
    crestGroup.position.copy(crestCenter).sub(boneWorldPositions.head);
    crestGroup.rotation.x = -0.14;

    const outerFanRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.245, 0.022, 12, 34, Math.PI * 1.14)),
      getMat(tealMetal),
    );
    outerFanRim.rotation.z = -Math.PI * 0.07;
    crestGroup.add(outerFanRim);

    const midGoldRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.222, 0.008, 10, 32, Math.PI * 1.10)),
      getMat(goldLace),
    );
    midGoldRim.rotation.z = -Math.PI * 0.05;
    crestGroup.add(midGoldRim);

    const innerFanRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.152, 0.014, 10, 28, Math.PI * 1.06)),
      getMat(tealMetal),
    );
    innerFanRim.rotation.z = -Math.PI * 0.03;
    crestGroup.add(innerFanRim);

    const fanWebGeo = track(new THREE.RingGeometry(0.152, 0.242, 30, 1, -0.06, Math.PI + 0.12));
    const fanWeb = new THREE.Mesh(fanWebGeo, getMat(tealMetal));
    crestGroup.add(fanWeb);

    for (let gi = 0; gi < 7; gi++) {
      const a = Math.PI * 0.10 + (gi / 6) * Math.PI * 0.80;
      const gx = Math.cos(a) * 0.196;
      const gy = Math.sin(a) * 0.196;

      const bezel = new THREE.Mesh(track(new THREE.SphereGeometry(1, 10, 8)), getMat(goldLace));
      bezel.scale.set(0.022, 0.030, 0.015);
      bezel.position.set(gx, gy, 0.004);
      bezel.rotation.z = a - Math.PI / 2;
      crestGroup.add(bezel);

      const cab = new THREE.Mesh(track(new THREE.SphereGeometry(1, 12, 10)), getMat(tealGem));
      cab.scale.set(0.017, 0.024, 0.016);
      cab.position.set(gx, gy, 0.008);
      cab.rotation.z = a - Math.PI / 2;
      crestGroup.add(cab);

      if (gi < 6) {
        const spokeA = a + (Math.PI * 0.80) / 12;
        const spoke = new THREE.Mesh(track(new THREE.CylinderGeometry(0.005, 0.005, 0.088, 6)), getMat(goldLace));
        spoke.position.set(Math.cos(spokeA) * 0.196, Math.sin(spokeA) * 0.196, 0.002);
        spoke.rotation.z = spokeA - Math.PI / 2;
        crestGroup.add(spoke);
      }
    }
    crestGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    bones.head.add(crestGroup);

    // 4. Deep V-Belt, Oval Buckle, Hip Chains, Olive Chainmail Shorts, High-Slit Ivory Skirt & Front Loincloth
    uv(`${prefix}_pelvisSkin`, 0, 0, 1.0, 0.228 * scaleBulk, 0.168 * scaleBulk, 0.178, skin, 'pelvis');
    uv(`${prefix}_OliveChainmailPelvis`, 0, 0, 0.99, 0.236 * scaleBulk, 0.175 * scaleBulk, 0.172, oliveMail, 'pelvis');

    for (const s of [-1, 1]) {
      tube(
        `${prefix}_VBeltFront_${s}`,
        [
          [0, -0.198, 1.065],
          [s * 0.125, -0.155, 1.125],
          [s * 0.222, -0.025, 1.185],
          [s * 0.185, 0.125, 1.185],
          [0, 0.165, 1.175],
        ],
        0.024,
        0.022,
        tealMetal,
        'pelvis',
      );
      tube(
        `${prefix}_VBeltTrim_${s}`,
        [
          [0, -0.205, 1.088],
          [s * 0.128, -0.162, 1.148],
          [s * 0.228, -0.025, 1.204],
        ],
        0.008,
        0.008,
        goldLace,
        'pelvis',
      );
      tube(
        `${prefix}_HipChainA_${s}`,
        [
          [s * 0.068, -0.192, 1.078],
          [s * 0.178, -0.115, 1.025],
          [s * 0.235, 0.015, 1.095],
        ],
        0.0045,
        0.0045,
        tealMetal,
        'pelvis',
      );
      tube(
        `${prefix}_HipChainB_${s}`,
        [
          [s * 0.088, -0.182, 1.098],
          [s * 0.192, -0.105, 1.062],
          [s * 0.238, 0.025, 1.125],
        ],
        0.004,
        0.004,
        goldLace,
        'pelvis',
      );
    }

    const buckleRing = torus(`${prefix}_VBeltBuckle`, 0, -0.204, 1.068, 0.042, 0.011, tealMetal, [0.15, 0, 0], 'pelvis');
    buckleRing.scale.set(1.25, 0.85, 1.0);
    uv(`${prefix}_VBeltBucklePlate`, 0, -0.200, 1.068, 0.048, 0.012, 0.032, goldLace, 'pelvis', 14, 10);
    uv(`${prefix}_VBeltBuckleGem`, 0, -0.211, 1.068, 0.026, 0.012, 0.018, tealGem, 'pelvis', 12, 10);

    // Center-Front Draped Ivory Loincloth Panel Group (+Z = theta PI)
    const frontLoinGroup = new THREE.Group();
    frontLoinGroup.name = `${prefix}_FrontLoinclothGroup`;
    const frontLoinGeo = track(
      createDrapedSkirtArcGeometry(0.118, 0.158, 0.66, Math.PI * 0.88, Math.PI * 0.24, 24, 12, 4, 0.014, 0.26),
    );
    const frontLoinMesh = new THREE.Mesh(frontLoinGeo, getMat(ivory));
    const frontLoinTrimGeo = track(createArmorPlateGeometry(0.056, 0.018, 0.48, 0.010, 0.005));
    const frontLoinTrim = new THREE.Mesh(frontLoinTrimGeo, getMat(goldLace));
    frontLoinTrim.position.set(0, -0.29, 0.152);
    frontLoinTrim.rotation.x = -0.08;
    frontLoinGroup.add(frontLoinMesh, frontLoinTrim);
    attachLocal(frontLoinGroup, 'pelvis', bVec(0, 0, 1.07));
    frontLoinGroup.userData.clothSway = 'front';
    capePanels.push(frontLoinGroup);

    // Sweeping High-Slit Side & Back Ivory Skirt Panels (grouped with front slit trim)
    for (const [side, tStart, sxSign] of [
      ['L', -Math.PI * 0.64, -1],
      ['R', -Math.PI * 0.04, 1],
    ] as const) {
      const skirtGroup = new THREE.Group();
      skirtGroup.name = `${prefix}_HighSlitSkirt_${side}`;
      const skirtGeo = track(
        createDrapedSkirtArcGeometry(0.232 * scaleBulk, 0.44 * scaleBulk, 0.84, tStart, Math.PI * 0.68, 28, 12, 6, 0.028, 0.14),
      );
      const skirtMesh = new THREE.Mesh(skirtGeo, getMat(ivory));
      const slitTrimGeo = track(
        createCurvedTubeGeometry(
          [
            [sxSign * 0.193, -0.01, 0.091],
            [sxSign * 0.295, -0.40, 0.138],
            [sxSign * 0.365, -0.82, 0.172],
          ],
          0.012,
          0.008,
        ),
      );
      const slitTrimMesh = new THREE.Mesh(slitTrimGeo, getMat(goldLace));
      skirtGroup.add(skirtMesh, slitTrimMesh);
      attachLocal(skirtGroup, 'pelvis', bVec(0, 0, 1.14));
      skirtGroup.userData.clothSway = 'side';
      capePanels.push(skirtGroup);
    }

    // 5. Bare Thighs with Olive Chainmail Peeks, Diagonal Thigh Garter Straps, Bare Knees & Tall Ivory Lace Gladiator Sandals
    const thighGeo = track(
      createLatheLimbGeometry([
        [0.098 * scaleBulk, -0.22],
        [0.122 * scaleBulk, -0.05],
        [0.142 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinSkinGeo = track(
      createLatheLimbGeometry([
        [0.088 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.105 * scaleBulk, 0.18],
      ]),
    );
    const shinLaceGeo = track(
      createLatheLimbGeometry([
        [0.092 * scaleBulk, -0.19],
        [0.114 * scaleBulk, 0.0],
        [0.112 * scaleBulk, 0.115],
      ]),
    );

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      const thighMesh = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(thighMesh, thighBone, bVec(x, 0, 0.84), undefined, 0.84);

      uv(`${prefix}_${side}_OliveMailCuff`, x, 0, 0.99, 0.132 * scaleBulk, 0.132 * scaleBulk, 0.085, oliveMail, thighBone, 16, 12);
      torus(`${prefix}_${side}_ThighGarterA`, x, 0, 0.89, 0.124 * scaleBulk, 0.0085, ivory, [Math.PI / 2 + 0.30, sxSign * 0.22, 0], thighBone);
      torus(`${prefix}_${side}_ThighGarterB`, x, 0, 0.845, 0.122 * scaleBulk, 0.0075, tealMetal, [Math.PI / 2 - 0.18, -sxSign * 0.18, 0], thighBone);

      const shinSkinMesh = new THREE.Mesh(shinSkinGeo, getMat(skin));
      attachLocal(shinSkinMesh, shinBone, bVec(x, 0, 0.48), undefined, 0.48);

      const laceWrapMesh = new THREE.Mesh(shinLaceGeo, getMat(ivory));
      attachLocal(laceWrapMesh, shinBone, bVec(x, 0, 0.41), undefined, 0.41);
      for (let li = 0; li < 4; li++) {
        const lz = 0.26 + li * 0.082;
        const lr = (0.095 + li * 0.005) * scaleBulk;
        torus(`${prefix}_${side}_LaceCrossA_${li}`, x, 0, lz, lr, 0.007, goldLace, [Math.PI / 2 + 0.32, sxSign * 0.24, 0], shinBone);
        torus(`${prefix}_${side}_LaceCrossB_${li}`, x, 0, lz + 0.025, lr, 0.0065, ivory, [Math.PI / 2 - 0.32, -sxSign * 0.24, 0], shinBone);
      }
      armorPlate(`${prefix}_${side}_LaceShinTongue`, x, -0.105, 0.43, 0.072, 0.042, 0.32, 0.012, goldLace, shinBone);

      // Open-Toe Ivory Strapped Sandal Foot
      cube(`${prefix}_${side}_SandalSole`, x, -0.055, 0.088, 0.145, 0.23, 0.024, ivory, 0.008, footBone);
      cube(`${prefix}_${side}_BareFoot`, x, -0.05, 0.124, 0.132, 0.20, 0.058, skin, 0.024, footBone);
      for (let ti = 0; ti < 4; ti++) {
        const tx = x + (ti - 1.5) * 0.025;
        uv(`${prefix}_${side}_Toe_${ti}`, tx, -0.152, 0.112, 0.013, 0.020, 0.014, skin, footBone, 8, 6);
      }
      torus(`${prefix}_${side}_SandalAnkleStrap`, x, -0.015, 0.185, 0.085, 0.009, goldLace, [Math.PI / 2 + 0.25, 0, 0], footBone);
      torus(`${prefix}_${side}_SandalInstepStrap`, x, -0.078, 0.142, 0.072, 0.008, ivory, [Math.PI / 2 + 0.52, 0, 0], footBone);
    }

    // 6. Draped Ivory Shoulder Caps, Bare Upper Arms, Teal Armlets, Ivory Lace Forearms & Teal Wrist Cuffs
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.92 * scaleBulk, -0.15],
        [armR * 1.00 * scaleBulk, 0.0],
        [armR * 0.94 * scaleBulk, 0.14],
      ]),
    );
    const forearmSkinGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    const forearmLaceGeo = track(
      createLatheLimbGeometry([
        [armR * 0.90 * scaleBulk, -0.11],
        [armR * 0.98 * scaleBulk, -0.01],
        [armR * 1.03 * scaleBulk, 0.085],
      ]),
    );

    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      uv(`${prefix}_${side}_ShoulderCapSilk`, x * 0.92, 0.01, 1.69, 0.112, 0.115, 0.068, ivory, uaBone, 16, 12);
      torus(`${prefix}_${side}_ShoulderCapTrim`, x * 0.93, 0.01, 1.648, 0.098, 0.010, goldLace, [Math.PI / 2, sxSign * 0.28, 0], uaBone);

      const upperArmMesh = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(upperArmMesh, uaBone, bVec(x, 0, 1.51), undefined, 1.51);
      torus(`${prefix}_${side}_TealArmletA`, x, 0, 1.555, armR * 1.03 * scaleBulk, 0.011, tealMetal, [Math.PI / 2 + 0.14, 0, 0], uaBone);
      torus(`${prefix}_${side}_TealArmletB`, x, 0, 1.525, armR * 1.01 * scaleBulk, 0.008, goldLace, [Math.PI / 2 - 0.12, 0, 0], uaBone);
      uv(`${prefix}_${side}_ArmletMedallion`, x + sxSign * 0.084, -0.015, 1.54, 0.014, 0.022, 0.024, tealGem, uaBone, 10, 8);

      const forearmSkinMesh = new THREE.Mesh(forearmSkinGeo, getMat(skin));
      attachLocal(forearmSkinMesh, faBone, bVec(x, 0, 1.23), undefined, 1.23);

      const forearmLaceMesh = new THREE.Mesh(forearmLaceGeo, getMat(ivory));
      attachLocal(forearmLaceMesh, faBone, bVec(x, 0, 1.21), undefined, 1.21);
      for (let fi = 0; fi < 3; fi++) {
        torus(`${prefix}_${side}_ForearmLaceBand_${fi}`, x, 0, 1.18 + fi * 0.048, armR * (0.94 + fi * 0.04) * scaleBulk, 0.0065, goldLace, [Math.PI / 2 + 0.22, sxSign * 0.18, 0], faBone);
      }

      torus(`${prefix}_${side}_TealWristCuff`, x, 0, 1.125, armR * 0.99 * scaleBulk, 0.016, tealMetal, [Math.PI / 2, 0, 0], faBone);
      torus(`${prefix}_${side}_TealWristGoldRim`, x, 0, 1.142, armR * 1.01 * scaleBulk, 0.007, goldLace, [Math.PI / 2, 0, 0], faBone);
      uv(`${prefix}_${side}_WristGem`, x + sxSign * 0.082, -0.01, 1.125, 0.012, 0.016, 0.018, tealGem, faBone, 10, 8);

      buildSculptedHand(prefix, side, sxSign * 0.47, skin, tealMetal, haBone, false);
    }

    // 7. Wide Floor-Length Billowing Cape Group: Pearl-Ivory Outer + Muted Olive-Taupe Inner Lining (-Z = theta 0!)
    const capeOuterMat = ivory.clone();
    capeOuterMat.side = THREE.BackSide;
    capeOuterMat.userData.baseEmissive = capeOuterMat.emissive.clone();
    capeOuterMat.userData.baseEmissiveIntensity = capeOuterMat.emissiveIntensity;
    clonedMaterials.set(capeOuterMat, capeOuterMat);

    const capeInnerMat = mats.haliyaCapeLining.clone();
    capeInnerMat.side = THREE.FrontSide;
    capeInnerMat.userData.baseEmissive = capeInnerMat.emissive.clone();
    capeInnerMat.userData.baseEmissiveIntensity = capeInnerMat.emissiveIntensity;
    clonedMaterials.set(capeInnerMat, capeInnerMat);

    const capeGroup = new THREE.Group();
    capeGroup.name = `${prefix}_TwoToneCapeGroup`;

    const capeOuterGeo = track(
      createDrapedSkirtArcGeometry(0.246, 0.695, 1.56, -Math.PI * 0.45, Math.PI * 0.90, 34, 14, 7, 0.026, 0.06),
    );
    const capeOuter = new THREE.Mesh(capeOuterGeo, capeOuterMat);

    const capeInnerGeo = track(
      createDrapedSkirtArcGeometry(0.232, 0.674, 1.55, -Math.PI * 0.45, Math.PI * 0.90, 34, 14, 7, 0.024, 0.06),
    );
    const capeInner = new THREE.Mesh(capeInnerGeo, capeInnerMat);
    capeInner.position.set(0, -0.004, 0.006);

    capeGroup.add(capeOuter, capeInner);
    for (const s of [-1, 1]) {
      const edgeGeo = track(
        createCurvedTubeGeometry(
          [
            [s * 0.242, 0, -0.035],
            [s * 0.44, -0.57, -0.07],
            [s * 0.60, -1.16, -0.10],
            [s * 0.68, -1.56, -0.12],
          ],
          0.015,
          0.018,
        ),
      );
      capeGroup.add(new THREE.Mesh(edgeGeo, getMat(ivory)));
    }
    attachLocal(capeGroup, 'chest', bVec(0, 0.055, 1.73));
    capePanels.push(capeGroup);
  };

  // Bespoke 100%-faithful Pirena Dual Costume Builder:
  // - Dress Form (markGown): 2025 Royal Crimson Brocade Dress + Striped Black-Red Over-Cape + Rose-Red Bob + Gold Tiara
  // - Warrior Form (markWarrior): Sleeveless Crimson-Gold Crop Cuirass + Bare Midriff + Flame Crown + Steel Brow Guard + Studded Thigh Tassets
  const buildPirenaCostume = () => {
    const prefix = 'PIRENA';
    const skin = mats.skin2;
    const crimsonSilk = mats.pirenaCrimsonSilk;
    const stripedCape = mats.pirenaStripedCape;
    const sheerBlack = mats.pirenaSheerBlack;
    const crimsonArmor = mats.pirenaCrimsonArmor;
    const antiqueGold = mats.pirenaAntiqueGold;
    const steel = mats.steel;
    const black = mats.black;
    const rubyGem = mats.pirenaRubyGem;
    const scaleBulk = 0.93;
    const waistW = 0.156 * scaleBulk;
    const chestW = 0.256 * scaleBulk;
    const depthScale = 0.72;

    // -------------------------------------------------------------------------
    // SHARED ANATOMICAL BASE (Bare Neck, Face, Skin Torso/Midriff & Bare Limbs)
    // -------------------------------------------------------------------------
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.214 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.222 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.168 * scaleBulk, 0.31],
          [0.098, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.195 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.185 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Clean unobstructed human neck (no chokers/neck rings)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.088, -0.08],
          [0.082, 0.02],
          [0.084, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    uv(`${prefix}_pelvisCloth`, 0, 0, 1.0, 0.236 * scaleBulk, 0.176 * scaleBulk, 0.184, crimsonArmor, 'pelvis');

    // Bare Skin Legs & Arms Base
    const armR = 0.090;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51), undefined, 1.51);
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23), undefined, 1.23);
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, antiqueGold, haBone, false);
    }

    const thighGeo = track(
      createLatheLimbGeometry([
        [0.102 * scaleBulk, -0.22],
        [0.126 * scaleBulk, -0.05],
        [0.146 * scaleBulk, 0.12],
        [0.130 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.092 * scaleBulk, -0.20],
        [0.112 * scaleBulk, 0.03],
        [0.106 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84), undefined, 0.84);
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48), undefined, 0.48);
    }

    // -------------------------------------------------------------------------
    // FORM 1: PIRENA ROYAL DRESS (markGown — Pirena_Dress_2025_8235baca.webp)
    // -------------------------------------------------------------------------
    // 1A. Rose-Red Sleek Center-Parted Bob Hair + Gold Filigree Tiara + Ruby Earrings
    const dressHairCrown = uv(`${prefix}_DressHairCap`, 0, 0.025, 2.13, 0.180, 0.182, 0.122, mats.pirenaHairPinkRed, 'head', 26, 18);
    dressHairCrown.userData.partHeight = 2.18;
    markGown(dressHairCrown);

    for (const s of [-1, 1]) {
      const bump = uv(`${prefix}_DressHairPart_${s}`, s * 0.062, -0.048, 2.168, 0.096, 0.098, 0.068, mats.pirenaHairPinkRed, 'head', 16, 12);
      bump.userData.partHeight = 2.18;
      markGown(bump);

      // Sleek chin-length bob locks curving gracefully inward around jaw
      const bobSide = tube(
        `${prefix}_DressBobLock_${s}`,
        [
          [s * 0.015, -0.115, 2.21],
          [s * 0.132, -0.095, 2.155],
          [s * 0.182, -0.015, 2.025],
          [s * 0.165, 0.025, 1.885],
        ],
        0.032,
        0.026,
        mats.pirenaHairPinkRed,
        'head',
      );
      bobSide.userData.partHeight = 2.15;
      markGown(bobSide);

      // Dangling Teardrop Ruby Earrings
      const earring = uv(`${prefix}_DressRubyEarring_${s}`, s * (headW + 0.012), -0.006, 1.988, 0.011, 0.010, 0.018, rubyGem, 'head', 10, 8);
      earring.userData.partHeight = 2.12;
      markGown(earring);
    }

    const bobBack = drapedCloth(
      `${prefix}_DressBobBack`,
      0,
      0.032,
      2.11,
      0.168,
      0.195,
      0.26,
      -Math.PI * 0.44,
      Math.PI * 0.88,
      6,
      0.012,
      0.06,
      mats.pirenaHairPinkRed,
      'head',
      [0.08, 0, 0],
    );
    bobBack.userData.partHeight = 2.14;
    markGown(bobBack);

    // Delicate Gold Filigree Tiara Crown
    const tiaraGroup = new THREE.Group();
    tiaraGroup.name = `${prefix}_DressGoldTiara`;
    const tiaraBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.168, 0.010, 10, 28, Math.PI * 0.92)),
      getMat(antiqueGold),
    );
    tiaraBand.rotation.set(Math.PI / 2 - 0.18, 0, Math.PI * 0.04);
    tiaraGroup.add(tiaraBand);
    for (let ti = -3; ti <= 3; ti++) {
      const ang = (ti / 3) * 0.72;
      const px = Math.sin(ang) * 0.155;
      const pz = Math.cos(ang) * 0.155;
      const peakH = 0.045 + (3 - Math.abs(ti)) * 0.014;
      const peak = new THREE.Mesh(track(new THREE.ConeGeometry(0.010, peakH, 6)), getMat(antiqueGold));
      peak.position.set(px, peakH * 0.45, pz);
      tiaraGroup.add(peak);
      if (Math.abs(ti) % 2 === 0) {
        const gem = new THREE.Mesh(track(new THREE.SphereGeometry(0.009, 8, 8)), getMat(rubyGem));
        gem.position.set(px, 0.02, pz + 0.006);
        tiaraGroup.add(gem);
      }
    }
    attachLocal(tiaraGroup, 'head', bVec(0, -0.02, 2.20), undefined, 2.22);
    markGown(tiaraGroup);

    // 1B. Full Crimson Brocade Dress Bodice & Beaded V-Neckline (chest & spine)
    const dressBodiceGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.220 * scaleBulk, -0.31],
          [waistW * 1.06, -0.13],
          [0.228 * scaleBulk, 0.05],
          [chestW * 1.03, 0.22],
          [0.174 * scaleBulk, 0.305],
          [0.102, 0.335],
        ],
        28,
      ),
    );
    dressBodiceGeo.scale(1.11, 1.0, depthScale * 1.03);
    const dressBodice = new THREE.Mesh(dressBodiceGeo, getMat(crimsonSilk));
    dressBodice.name = `${prefix}_DressBodice`;
    attachLocal(dressBodice, 'chest', bVec(0, 0, 1.48), undefined, 1.50);
    markGown(dressBodice);

    const dressAbGeo = track(
      createLatheLimbGeometry(
        [
          [0.205 * scaleBulk, -0.15],
          [waistW * 1.08, -0.01],
          [0.195 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    dressAbGeo.scale(1.10, 1.0, depthScale * 1.03);
    const dressAb = new THREE.Mesh(dressAbGeo, getMat(crimsonSilk));
    dressAb.name = `${prefix}_DressAbdomen`;
    attachLocal(dressAb, 'spine', bVec(0, 0, 1.24), undefined, 1.26);
    markGown(dressAb);

    // Plunging Skin Collar V + Black Trim + Ruby-Gold Beaded V-Garland & Teardrop Pendant
    const dressCollarV = armorPlate(`${prefix}_DressCollarSkinV`, 0, -0.168, 1.715, 0.145, 0.022, 0.145, 0.018, skin, 'chest', [0.14, 0, 0]);
    dressCollarV.userData.partHeight = 1.62;
    markGown(dressCollarV);

    for (const s of [-1, 1]) {
      const neckTrim = tube(
        `${prefix}_DressVNeckPipe_${s}`,
        [
          [s * 0.098, -0.132, 1.775],
          [s * 0.052, -0.175, 1.685],
          [0, -0.195, 1.605],
        ],
        0.011,
        0.009,
        black,
        'chest',
      );
      neckTrim.userData.partHeight = 1.62;
      markGown(neckTrim);

      for (let bi = 0; bi < 4; bi++) {
        const f = bi / 4;
        const bx = s * (0.088 * (1 - f));
        const by = -0.138 - f * 0.055;
        const bz = 1.76 - f * 0.15;
        const bead = uv(`${prefix}_DressBead_${s}_${bi}`, bx, by, bz, 0.011, 0.011, 0.011, bi % 2 === 0 ? rubyGem : antiqueGold, 'chest', 8, 6);
        bead.userData.partHeight = 1.60;
        markGown(bead);
      }
    }
    const dressPendant = uv(`${prefix}_DressRubyPendant`, 0, -0.204, 1.595, 0.020, 0.012, 0.028, rubyGem, 'chest', 12, 10);
    dressPendant.userData.partHeight = 1.58;
    markGown(dressPendant);
    frontChestArmor.push(dressPendant);

    // 1C. Sheer Black Bell Sleeves + Silver-Gold Wrist Bangle
    const sheerSleeveUA = track(
      createLatheLimbGeometry([
        [armR * 1.02 * scaleBulk, -0.15],
        [armR * 1.12 * scaleBulk, 0.0],
        [armR * 1.05 * scaleBulk, 0.14],
      ]),
    );
    const sheerSleeveFA = track(
      createLatheLimbGeometry([
        [armR * 1.48 * scaleBulk, -0.15],
        [armR * 1.16 * scaleBulk, 0.0],
        [armR * 1.04 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const slUA = new THREE.Mesh(sheerSleeveUA, getMat(sheerBlack));
      attachLocal(slUA, uaBone, bVec(x, 0, 1.51), undefined, 1.51);
      markGown(slUA);
      const slFA = new THREE.Mesh(sheerSleeveFA, getMat(sheerBlack));
      attachLocal(slFA, faBone, bVec(x, 0, 1.23), undefined, 1.23);
      markGown(slFA);
      if (side === 'R') {
        const bangle = torus(`${prefix}_DressWristBangle`, x, 0, 1.115, armR * 1.04 * scaleBulk, 0.010, steel, [Math.PI / 2, 0, 0], faBone);
        bangle.userData.partHeight = 1.12;
        markGown(bangle);
      }
    }

    // 1D. Black & Crimson-Gold Brocade Belt + Oval Garnet Buckle + Beaded Garlands
    const dressBeltGroup = new THREE.Group();
    dressBeltGroup.name = `${prefix}_DressBeltGroup`;
    const beltBlackBase = new THREE.Mesh(track(new THREE.TorusGeometry(0.195, 0.044, 12, 32)), getMat(black));
    beltBlackBase.rotation.x = Math.PI / 2;
    const beltCrimsonBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.198, 0.032, 12, 32)), getMat(crimsonSilk));
    beltCrimsonBand.rotation.x = Math.PI / 2;
    const beltGoldTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.200, 0.012, 10, 32)), getMat(antiqueGold));
    beltGoldTrim.rotation.x = Math.PI / 2;
    const dressBuckleRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.044, 0.011, 10, 22)), getMat(antiqueGold));
    dressBuckleRim.position.set(0, -0.01, 0.208);
    dressBuckleRim.scale.set(0.85, 1.25, 1.0);
    const dressBuckleGem = new THREE.Mesh(track(new THREE.SphereGeometry(1, 12, 10)), getMat(black));
    dressBuckleGem.scale.set(0.034, 0.048, 0.016);
    dressBuckleGem.position.set(0, -0.01, 0.212);
    dressBeltGroup.add(beltBlackBase, beltCrimsonBand, beltGoldTrim, dressBuckleRim, dressBuckleGem);
    // Looping black beaded chain garlands hanging from belt
    for (const s of [-1, 1]) {
      const chainGeo = track(
        createCurvedTubeGeometry(
          [
            [s * 0.075, -0.01, 0.198],
            [s * 0.115, -0.19, 0.185],
            [s * 0.045, -0.28, 0.192],
            [0, -0.06, 0.205],
          ],
          0.008,
          0.008,
        ),
      );
      dressBeltGroup.add(new THREE.Mesh(chainGeo, getMat(black)));
    }
    attachLocal(dressBeltGroup, 'pelvis', bVec(0, 0, 1.175), undefined, 1.15);
    markGown(dressBeltGroup);

    // 1E. Layered Pointed Crimson Peplum + Full Crimson Brocade Maxi Skirt + Dress Shoes
    const dressSkirtGroup = new THREE.Group();
    dressSkirtGroup.name = `${prefix}_DressSkirtGroup`;
    const peplumGeo = track(createDrapedSkirtArcGeometry(0.248 * scaleBulk, 0.355 * scaleBulk, 0.36, 0, Math.PI * 2, 32, 8, 6, 0.022, 0.22));
    const peplumMesh = new THREE.Mesh(peplumGeo, getMat(crimsonSilk));
    const maxiSkirtGeo = track(createDrapedSkirtArcGeometry(0.240 * scaleBulk, 0.47 * scaleBulk, 0.96, 0, Math.PI * 2, 36, 14, 10, 0.032, 0.06));
    const maxiSkirtMesh = new THREE.Mesh(maxiSkirtGeo, getMat(crimsonSilk));
    maxiSkirtMesh.position.y = -0.02;
    dressSkirtGroup.add(peplumMesh, maxiSkirtMesh);
    attachLocal(dressSkirtGroup, 'pelvis', bVec(0, 0, 1.14), undefined, 0.86);
    dressSkirtGroup.userData.clothSway = 'side';
    capePanels.push(dressSkirtGroup);
    markGown(dressSkirtGroup);

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const footBone = side === 'L' ? 'footL' : 'footR';
      const shoe = cube(`${prefix}_${side}_DressShoe`, x, -0.055, 0.125, 0.155, 0.23, 0.105, black, 0.032, footBone);
      shoe.userData.partHeight = 0.24;
      markGown(shoe);
    }

    // 1F. Iconic Black & Crimson-Striped Over-Cape with Raised Mantle Collar & Gold Clasp Front Lapels
    const dressCapeGroup = new THREE.Group();
    dressCapeGroup.name = `${prefix}_DressStripedCapeGroup`;
    // High stand-up black collar framing shoulders/nape (open in front!)
    const collarGeo = track(createDrapedSkirtArcGeometry(0.185, 0.215, 0.16, -Math.PI * 0.62, Math.PI * 1.24, 24, 6, 2, 0.008, 0.0));
    const collarMesh = new THREE.Mesh(collarGeo, getMat(black));
    collarMesh.position.set(0, 0.11, -0.04);
    dressCapeGroup.add(collarMesh);
    // Textured dark shoulder mantle caps
    for (const s of [-1, 1]) {
      const capGeo = track(new THREE.SphereGeometry(1, 14, 10));
      capGeo.scale(0.165, 0.095, 0.175);
      const cap = new THREE.Mesh(capGeo, getMat(black));
      cap.position.set(s * 0.245, -0.03, -0.02);
      dressCapeGroup.add(cap);

      // Solid black front lapel drape + gold rectangular clasp studs
      const lapelGeo = track(
        createCurvedTubeGeometry(
          [
            [s * 0.18, 0.04, 0.09],
            [s * 0.25, -0.25, 0.13],
            [s * 0.27, -0.82, 0.12],
            [s * 0.29, -1.36, 0.08],
          ],
          0.036,
          0.028,
        ),
      );
      dressCapeGroup.add(new THREE.Mesh(lapelGeo, getMat(black)));
      for (let ci = 0; ci < 9; ci++) {
        const f = ci / 8;
        const stud = new THREE.Mesh(track(createBeveledCubeGeometry(0.026, 0.012, 0.018, 0.003)), getMat(antiqueGold));
        stud.position.set(s * (0.215 + f * 0.055), -0.08 - f * 1.15, 0.145 - f * 0.035);
        dressCapeGroup.add(stud);
      }
    }
    // Striped Black & Crimson Outer Royal Cape (-Z back sweeping wide past shoulders)
    const stripedCapeGeo = track(
      createDrapedSkirtArcGeometry(0.255, 0.615, 1.50, -Math.PI * 0.56, Math.PI * 1.12, 34, 14, 7, 0.028, 0.08),
    );
    const stripedCapeMesh = new THREE.Mesh(stripedCapeGeo, getMat(stripedCape));
    dressCapeGroup.add(stripedCapeMesh);
    attachLocal(dressCapeGroup, 'chest', bVec(0, 0.04, 1.73), undefined, 1.65);
    capePanels.push(dressCapeGroup);
    markGown(dressCapeGroup);

    // -------------------------------------------------------------------------
    // FORM 2: PIRENA WARRIOR ARMOR (markWarrior — images__8__22e35bca.jpeg)
    // -------------------------------------------------------------------------
    // 2A. Deep Crimson Warrior Hair + 7-Prong Flame Crown + Silver Chevron Brow Guard
    const wHairGroup = new THREE.Group();
    wHairGroup.name = `${prefix}_WarriorHeadAndCrownGroup`;
    const wHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(mats.hairCrimson));
    wHairCap.scale.set(0.180, 0.122, 0.182);
    wHairCap.position.set(0, 0.085, -0.026);
    wHairGroup.add(wHairCap);
    for (const s of [-1, 1]) {
      const partB = new THREE.Mesh(track(new THREE.SphereGeometry(1, 14, 10)), getMat(mats.hairCrimson));
      partB.scale.set(0.095, 0.068, 0.098);
      partB.position.set(s * 0.062, 0.123, 0.048);
      wHairGroup.add(partB);

      const lockGeo = track(
        createCurvedTubeGeometry(
          [
            [s * 0.015, 0.165, 0.115],
            [s * 0.135, 0.110, 0.092],
            [s * 0.182, -0.02, 0.022],
            [s * 0.195, -0.19, -0.045],
          ],
          0.032,
          0.024,
        ),
      );
      wHairGroup.add(new THREE.Mesh(lockGeo, getMat(mats.hairCrimson)));
    }
    const wBackHair = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.168, 0.225, 0.34, -Math.PI * 0.44, Math.PI * 0.88, 22, 8, 6, 0.016, 0.10)),
      getMat(mats.hairCrimson),
    );
    wBackHair.position.set(0, 0.065, -0.032);
    wHairGroup.add(wBackHair);

    // Silver-Steel Winged V-Brow Circlet + Temple Cheek Fins
    const browPts: Array<[number, number, number]> = [
      [-0.168, -0.015, 0.005],
      [-0.148, 0.055, 0.085],
      [-0.075, 0.095, 0.152],
      [0, 0.065, 0.172],
      [0.075, 0.095, 0.152],
      [0.148, 0.055, 0.085],
      [0.168, -0.015, 0.005],
    ];
    wHairGroup.add(new THREE.Mesh(track(createCurvedTubeGeometry(browPts, 0.014, 0.014)), getMat(steel)));
    for (const s of [-1, 1]) {
      const cheekFin = new THREE.Mesh(
        track(createCurvedTubeGeometry([[s * 0.162, 0.055, 0.055], [s * 0.172, -0.015, 0.025], [s * 0.165, -0.075, 0.025]], 0.014, 0.008)),
        getMat(steel),
      );
      wHairGroup.add(cheekFin);
    }

    // 7-Pronged Crimson & Antique-Gold Flame Crown Crest
    const flameProngs: Array<{ pts: Array<[number, number, number]>; r0: number; mat: THREE.Material }> = [
      { pts: [[0, 0.16, 0.02], [-0.015, 0.36, -0.02], [-0.035, 0.56, -0.06]], r0: 0.034, mat: crimsonArmor },
      { pts: [[0.012, 0.16, 0.02], [0.038, 0.35, -0.02], [0.055, 0.52, -0.05]], r0: 0.028, mat: antiqueGold },
      { pts: [[-0.085, 0.14, 0.01], [-0.155, 0.30, -0.02], [-0.145, 0.46, -0.04]], r0: 0.026, mat: crimsonArmor },
      { pts: [[0.085, 0.14, 0.01], [0.155, 0.30, -0.02], [0.145, 0.46, -0.04]], r0: 0.026, mat: crimsonArmor },
      { pts: [[-0.145, 0.09, 0.0], [-0.215, 0.22, -0.02], [-0.205, 0.35, -0.03]], r0: 0.022, mat: antiqueGold },
      { pts: [[0.145, 0.09, 0.0], [0.215, 0.22, -0.02], [0.205, 0.35, -0.03]], r0: 0.022, mat: antiqueGold },
    ];
    for (const pr of flameProngs) {
      wHairGroup.add(new THREE.Mesh(track(createCurvedTubeGeometry(pr.pts, pr.r0, 0.005)), getMat(pr.mat as THREE.MeshStandardMaterial)));
    }
    attachLocal(wHairGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markWarrior(wHairGroup);

    // 2B. Sleeveless Crimson & Antique-Gold Armored Crop-Cuirass (exposes bare midriff below z=1.37!)
    const wVestGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.105],
          [0.212 * scaleBulk, -0.095],
          [0.228 * scaleBulk, 0.05],
          [chestW * 1.04, 0.215],
          [0.175 * scaleBulk, 0.305],
          [0.102, 0.335],
        ],
        28,
      ),
    );
    wVestGeo.scale(1.11, 1.0, depthScale * 1.04);
    const wVestMesh = new THREE.Mesh(wVestGeo, getMat(crimsonArmor));
    wVestMesh.name = `${prefix}_WarriorCropCuirass`;
    attachLocal(wVestMesh, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
    markWarrior(wVestMesh);
    frontChestArmor.push(wVestMesh);

    const wVestSkinV = armorPlate(`${prefix}_WarriorNeckSkinV`, 0, -0.168, 1.715, 0.145, 0.025, 0.145, 0.018, skin, 'chest', [0.14, 0, 0]);
    wVestSkinV.userData.partHeight = 1.60;
    markWarrior(wVestSkinV);

    const wVestRim = torus(`${prefix}_WarriorVestLowerTrim`, 0, 0, 1.375, 0.202 * scaleBulk, 0.014, antiqueGold, [Math.PI / 2, 0, 0], 'chest');
    wVestRim.scale.set(1.08, 0.74, 1.0);
    wVestRim.userData.partHeight = 1.38;
    markWarrior(wVestRim);

    for (const s of [-1, 1]) {
      const strap = tube(
        `${prefix}_WarriorArmorStrap_${s}`,
        [
          [s * 0.185, 0.11, 1.74],
          [s * 0.215, -0.04, 1.75],
          [s * 0.145, -0.175, 1.66],
          [s * 0.028, -0.205, 1.50],
        ],
        0.026,
        0.018,
        antiqueGold,
        'chest',
      );
      strap.userData.partHeight = 1.62;
      markWarrior(strap);

      const collarRidge = tube(
        `${prefix}_WarriorNeckCollar_${s}`,
        [
          [0, 0.125, 1.815],
          [s * 0.115, 0.065, 1.805],
          [s * 0.145, -0.075, 1.765],
        ],
        0.022,
        0.014,
        crimsonArmor,
        'chest',
      );
      collarRidge.userData.partHeight = 1.72;
      markWarrior(collarRidge);
    }
    const wCenterCrest = uv(`${prefix}_WarriorChestCrest`, 0, -0.208, 1.54, 0.032, 0.016, 0.052, antiqueGold, 'chest', 12, 10);
    wCenterCrest.userData.partHeight = 1.54;
    markWarrior(wCenterCrest);
    frontChestArmor.push(wCenterCrest);

    // 2C. Bare Upper Arms + Crimson Ruched Elbow Sleeves + Brushed Steel Forearm Bracers
    const elbowRuffleGeo = track(
      createLatheLimbGeometry([
        [armR * 1.18 * scaleBulk, -0.045],
        [armR * 1.34 * scaleBulk, 0.0],
        [armR * 1.12 * scaleBulk, 0.055],
      ]),
    );
    const bracerGeo = track(
      createLatheLimbGeometry([
        [armR * 1.06 * scaleBulk, -0.095],
        [armR * 1.16 * scaleBulk, 0.0],
        [armR * 1.12 * scaleBulk, 0.085],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const ruffle = new THREE.Mesh(elbowRuffleGeo, getMat(crimsonSilk));
      attachLocal(ruffle, faBone, bVec(x, 0, 1.325), undefined, 1.32);
      markWarrior(ruffle);

      const bracer = new THREE.Mesh(bracerGeo, getMat(steel));
      attachLocal(bracer, faBone, bVec(x, 0, 1.195), undefined, 1.20);
      markWarrior(bracer);

      const cuffTrim = torus(`${prefix}_${side}_WarriorBracerTrim`, x, 0, 1.125, armR * 1.12 * scaleBulk, 0.012, antiqueGold, [Math.PI / 2, 0, 0], faBone);
      cuffTrim.userData.partHeight = 1.14;
      markWarrior(cuffTrim);
    }

    // 2D. Silver-Piped Crimson V-Belt, Studded Segmented Thigh Tassets & Silver-Framed Pointed Front Tabard
    const wBeltGroup = new THREE.Group();
    wBeltGroup.name = `${prefix}_WarriorVBeltGroup`;
    for (const s of [-1, 1]) {
      const bMain = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.04, 0.202],
              [s * 0.135, 0.01, 0.158],
              [s * 0.228, 0.03, 0.025],
              [s * 0.185, 0.03, -0.125],
              [0, 0.03, -0.165],
            ],
            0.030,
            0.028,
          ),
        ),
        getMat(crimsonArmor),
      );
      const bPipeTop = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.015, 0.208],
              [s * 0.138, 0.032, 0.162],
              [s * 0.232, 0.052, 0.025],
            ],
            0.009,
            0.009,
          ),
        ),
        getMat(steel),
      );
      const bPipeBot = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.065, 0.205],
              [s * 0.135, -0.012, 0.160],
              [s * 0.230, 0.008, 0.025],
            ],
            0.009,
            0.009,
          ),
        ),
        getMat(steel),
      );
      wBeltGroup.add(bMain, bPipeTop, bPipeBot);
    }
    const wBuckle = new THREE.Mesh(track(new THREE.TorusGeometry(0.036, 0.011, 10, 22)), getMat(steel));
    wBuckle.position.set(0, -0.04, 0.212);
    wBeltGroup.add(wBuckle);
    attachLocal(wBeltGroup, 'pelvis', bVec(0, 0, 1.15), undefined, 1.12);
    markWarrior(wBeltGroup);

    // Full-Coverage Pleated Crimson Battle Kilt (wraps pelvis & upper thighs cleanly!)
    const wUnderKilt = drapedCloth(
      `${prefix}_WarriorPleatedKilt`,
      0,
      0,
      1.13,
      0.248 * scaleBulk,
      0.365 * scaleBulk,
      0.44,
      0,
      Math.PI * 2,
      14,
      0.022,
      0.06,
      mats.crimson,
      'pelvis',
    );
    wUnderKilt.userData.partHeight = 0.90;
    wUnderKilt.userData.clothSway = 'side';
    capePanels.push(wUnderKilt);
    markWarrior(wUnderKilt);

    // Center-Front Silver-Framed Pointed Tabard (+Z front)
    const wFrontTabardGroup = new THREE.Group();
    wFrontTabardGroup.name = `${prefix}_WarriorFrontTabardGroup`;
    const tabardGeo = track(
      createDrapedSkirtArcGeometry(0.145, 0.175, 0.68, Math.PI * 0.85, Math.PI * 0.30, 20, 10, 3, 0.012, 0.26),
    );
    const tabardMesh = new THREE.Mesh(tabardGeo, getMat(crimsonArmor));
    const tabardSteelRim = new THREE.Mesh(
      track(createArmorPlateGeometry(0.148, 0.028, 0.68, 0.012, 0.006)),
      getMat(steel),
    );
    tabardSteelRim.position.set(0, -0.34, 0.148);
    tabardSteelRim.rotation.x = -0.04;
    wFrontTabardGroup.add(tabardMesh, tabardSteelRim);
    attachLocal(wFrontTabardGroup, 'pelvis', bVec(0, 0, 1.12), undefined, 0.84);
    wFrontTabardGroup.userData.clothSway = 'front';
    capePanels.push(wFrontTabardGroup);
    markWarrior(wFrontTabardGroup);

    // Sweeping Side & Back Crimson Battle Skirt Panels (-Z back & flanks)
    const wBackBattleSkirt = drapedCloth(
      `${prefix}_WarriorBattleBackSkirt`,
      0,
      0,
      1.13,
      0.252 * scaleBulk,
      0.455 * scaleBulk,
      0.78,
      -Math.PI * 0.72,
      Math.PI * 1.44,
      10,
      0.028,
      0.16,
      crimsonSilk,
      'pelvis',
    );
    wBackBattleSkirt.userData.partHeight = 0.86;
    capePanels.push(wBackBattleSkirt);
    markWarrior(wBackBattleSkirt);

    // Layered Studded Segmented Hip/Thigh Tassets, Upper-Thigh War-Shorts & Knee-High Crimson Warrior Boots
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      // Dark crimson war-shorts sleeve covering upper thigh cleanly under kilt/tassets
      const thighShorts = uv(`${prefix}_${side}_WarriorThighShorts`, x, 0, 0.96, 0.142 * scaleBulk, 0.142 * scaleBulk, 0.115, mats.crimson, thighBone, 16, 12);
      thighShorts.userData.partHeight = 0.94;
      markWarrior(thighShorts);

      // Bold Front-Outer Segmented Studded Crimson Thigh Tassets (facing 3/4 forward!)
      const tassetGroup = new THREE.Group();
      tassetGroup.name = `${prefix}_${side}_WarriorStuddedTasset`;
      for (let ti = 0; ti < 4; ti++) {
        const yOff = 0.12 - ti * 0.082;
        const plateW = 0.255 - ti * 0.020;
        const plate = new THREE.Mesh(track(createArmorPlateGeometry(plateW, plateW * 0.92, 0.078, 0.026, 0.008)), getMat(crimsonArmor));
        plate.position.set(sxSign * 0.095, yOff, 0.088);
        plate.rotation.y = sxSign * 0.62;
        plate.rotation.x = -0.08;
        tassetGroup.add(plate);
        const rim = new THREE.Mesh(track(createArmorPlateGeometry(plateW * 0.96, plateW * 0.90, 0.014, 0.030, 0.004)), getMat(steel));
        rim.position.set(sxSign * 0.098, yOff - 0.036, 0.092);
        rim.rotation.y = sxSign * 0.62;
        rim.rotation.x = -0.08;
        tassetGroup.add(rim);
        for (const rOff of [-plateW * 0.36, 0, plateW * 0.36]) {
          const rivet = new THREE.Mesh(track(new THREE.SphereGeometry(0.009, 8, 6)), getMat(steel));
          rivet.position.set(
            sxSign * 0.105 + Math.cos(sxSign * 0.62) * rOff,
            yOff,
            0.104 - Math.sin(sxSign * 0.62) * rOff,
          );
          tassetGroup.add(rivet);
        }
      }
      attachLocal(tassetGroup, thighBone, bVec(x, 0, 0.94), undefined, 0.90);
      markWarrior(tassetGroup);

      // Crimson & Gold-Trimmed Warrior Greave Boot (bare knees stay exposed above bz=0.61!)
      const bootShellGeo = track(
        createLatheLimbGeometry([
          [0.098 * scaleBulk, -0.19],
          [0.120 * scaleBulk, 0.02],
          [0.116 * scaleBulk, 0.155],
        ]),
      );
      const bootShell = new THREE.Mesh(bootShellGeo, getMat(crimsonArmor));
      attachLocal(bootShell, shinBone, bVec(x, 0, 0.44), undefined, 0.44);
      markWarrior(bootShell);

      const kneeCuff = torus(`${prefix}_${side}_WarriorBootCuff`, x, 0, 0.59, 0.118 * scaleBulk, 0.012, steel, [Math.PI / 2, 0, 0], shinBone);
      kneeCuff.userData.partHeight = 0.54;
      markWarrior(kneeCuff);

      const shinGoldTrim = armorPlate(`${prefix}_${side}_WarriorShinRidge`, x, -0.118, 0.44, 0.042, 0.026, 0.28, 0.012, antiqueGold, shinBone);
      shinGoldTrim.userData.partHeight = 0.44;
      markWarrior(shinGoldTrim);

      const wBootFoot = cube(`${prefix}_${side}_WarriorBoot`, x, -0.055, 0.125, 0.165, 0.24, 0.11, crimsonArmor, 0.032, footBone);
      wBootFoot.userData.partHeight = 0.24;
      markWarrior(wBootFoot);

      const wBootToe = uv(`${prefix}_${side}_WarriorBootToe`, x, -0.145, 0.12, 0.072, 0.070, 0.048, steel, footBone, 14, 10);
      wBootToe.userData.partHeight = 0.24;
      markWarrior(wBootToe);
    }
  };

  // Bespoke 100%-faithful Amihan Dual Costume Builder:
  // - Dress Form (markGown): Oatmeal-Ivory & Cobalt-Blue Royal Skirt + Blue Swirling Filigree Bust Bodice + Midriff V-Cutout + Sage Shoulder Drapes + Gold Leaf Crown
  // - Warrior Form (markWarrior): Silver Winged Valkyrie Circlet + Wing-Feather Silver Bustier + Feathered Pauldrons + Wing-Blade Tassets + Striped Gold Tabard + Ice-Blue Chiffon Skirt + Full Silver Greaves
  const buildAmihanCostume = () => {
    const prefix = 'AMIHAN';
    const skin = mats.skin;
    const ivory = mats.amihanIvory;
    const royalBlue = mats.amihanRoyalBlue;
    const sageDrape = mats.amihanSageDrape;
    const filigree = mats.amihanBodiceFiligree;
    const silver = mats.amihanSilverArmor;
    const sapphire = mats.amihanSapphireBlue;
    const iceChiffon = mats.amihanIceChiffon;
    const goldTabard = mats.amihanGoldTabard;
    const gold = mats.gold;
    const black = mats.black;
    const hairMat = mats.hairBrown;
    const scaleBulk = 0.91;
    const waistW = 0.150 * scaleBulk;
    const chestW = 0.248 * scaleBulk;
    const depthScale = 0.71;

    // -------------------------------------------------------------------------
    // SHARED ANATOMICAL BASE (100% Bare Neck, Face, Skin Torso/Midriff & Limbs)
    // -------------------------------------------------------------------------
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.208 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.218 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.165 * scaleBulk, 0.31],
          [0.096, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.190 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.180 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Clean unobstructed bare human neck (no collar/choker around neck!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.086, -0.08],
          [0.080, 0.02],
          [0.082, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // Sleek dark-brown long hair shared seamlessly across Dress & Warrior forms
    uv(`${prefix}_HairCap`, 0, 0.026, 2.13, 0.180, 0.182, 0.122, hairMat, 'head', 26, 18);
    for (const s of [-1, 1]) {
      uv(`${prefix}_HairPartBump_${s}`, s * 0.062, -0.048, 2.168, 0.095, 0.098, 0.066, hairMat, 'head', 16, 12);
      tube(
        `${prefix}_SideHairLock_${s}`,
        [
          [s * 0.015, -0.11, 2.21],
          [s * 0.135, -0.09, 2.15],
          [s * 0.182, -0.01, 2.02],
          [s * 0.175, 0.055, 1.78],
        ],
        0.028,
        0.018,
        hairMat,
        'head',
      );
    }
    drapedCloth(
      `${prefix}_BackHairCascade`,
      0,
      0.032,
      2.11,
      0.168,
      0.245,
      0.56,
      -Math.PI * 0.45,
      Math.PI * 0.90,
      8,
      0.016,
      0.08,
      hairMat,
      'head',
      [0.08, 0, 0],
    );

    // Clothed pelvis base (dark royal blue so lower anatomy is always cleanly covered)
    uv(`${prefix}_pelvisCloth`, 0, 0, 1.0, 0.228 * scaleBulk, 0.170 * scaleBulk, 0.180, royalBlue, 'pelvis');

    // Bare Arms & Legs Anatomy
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51), undefined, 1.51);
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23), undefined, 1.23);
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, silver, haBone, false);
    }

    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.090 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.104 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84), undefined, 0.84);
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48), undefined, 0.48);
    }

    // -------------------------------------------------------------------------
    // FORM 1: AMIHAN ROYAL DRESS (markGown — 7a22ad05eacb1855e3bb057fb0e1b885_30baecb7.jpg)
    // -------------------------------------------------------------------------
    // 1A. Golden Floral-Leaf Filigree Tiara Crown
    const dressCrownGroup = new THREE.Group();
    dressCrownGroup.name = `${prefix}_DressGoldLeafCrown`;
    const dCrownBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.168, 0.011, 10, 28, Math.PI * 0.96)),
      getMat(gold),
    );
    dCrownBand.rotation.set(Math.PI / 2 - 0.14, 0, Math.PI * 0.02);
    dressCrownGroup.add(dCrownBand);
    for (let li = -4; li <= 4; li++) {
      const ang = (li / 4) * 0.95;
      const px = Math.sin(ang) * 0.158;
      const pz = Math.cos(ang) * 0.158;
      const leafH = 0.042 + (4 - Math.abs(li)) * 0.008;
      const leaf = new THREE.Mesh(track(createBeveledCubeGeometry(0.024, leafH, 0.010, 0.004)), getMat(li % 2 === 0 ? gold : ivory));
      leaf.position.set(px, leafH * 0.42, pz);
      leaf.rotation.set(-0.18, -ang, (li / 4) * -0.22);
      dressCrownGroup.add(leaf);
    }
    attachLocal(dressCrownGroup, 'head', bVec(0, -0.01, 2.19), undefined, 2.22);
    markGown(dressCrownGroup);

    // 1B. Sculpted Blue Swirling Filigree Bust Bodice + Inverted-V Midriff Cutout + Curved Ivory-Blue Waist Corset
    const dBodiceGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.06],
          [0.218 * scaleBulk, -0.05],
          [0.226 * scaleBulk, 0.06],
          [chestW * 1.04, 0.215],
          [0.172 * scaleBulk, 0.305],
          [0.100, 0.335],
        ],
        28,
      ),
    );
    dBodiceGeo.scale(1.11, 1.0, depthScale * 1.03);
    const dBodice = new THREE.Mesh(dBodiceGeo, getMat(filigree));
    dBodice.name = `${prefix}_DressFiligreeBodice`;
    attachLocal(dBodice, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
    markGown(dBodice);

    // Inverted-V bare midriff skin diamond framed below bust + sculpted curved cerulean piping whorls
    for (const s of [-1, 1]) {
      const bustSwirlOuter = tube(
        `${prefix}_DressBustSwirlOuter_${s}`,
        [
          [0, -0.198, 1.47],
          [s * 0.105, -0.195, 1.53],
          [s * 0.175, -0.155, 1.66],
          [s * 0.145, -0.105, 1.76],
        ],
        0.015,
        0.011,
        royalBlue,
        'chest',
      );
      bustSwirlOuter.userData.partHeight = 1.58;
      markGown(bustSwirlOuter);

      const bustSwirlInner = tube(
        `${prefix}_DressBustSwirlInner_${s}`,
        [
          [s * 0.032, -0.202, 1.52],
          [s * 0.108, -0.186, 1.61],
          [s * 0.075, -0.165, 1.71],
        ],
        0.011,
        0.008,
        sapphire,
        'chest',
      );
      bustSwirlInner.userData.partHeight = 1.60;
      markGown(bustSwirlInner);

      // Curved oatmeal-ivory waist corset wing panels curving down to center waist buckle (leaving center midriff triangle bare!)
      const waistWing = armorPlate(
        `${prefix}_DressWaistCorsetWing_${s}`,
        s * 0.118,
        -0.142,
        1.255,
        0.135,
        0.055,
        0.22,
        0.016,
        ivory,
        'spine',
        [0.05, s * 0.44, s * -0.28],
      );
      waistWing.userData.partHeight = 1.30;
      markGown(waistWing);

      const waistBlueTrim = tube(
        `${prefix}_DressWaistFiligreeRim_${s}`,
        [
          [s * 0.185, -0.075, 1.365],
          [s * 0.115, -0.155, 1.295],
          [0, -0.192, 1.185],
        ],
        0.013,
        0.011,
        royalBlue,
        'spine',
      );
      waistBlueTrim.userData.partHeight = 1.30;
      markGown(waistBlueTrim);

      // Looped silver-blue filigree shoulder feather hoops
      for (let li = 0; li < 2; li++) {
        const hoop = torus(
          `${prefix}_DressShoulderHoop_${s}_${li}`,
          s * (0.255 + li * 0.045),
          0.0,
          1.70 - li * 0.038,
          0.048 - li * 0.008,
          0.010,
          sapphire,
          [Math.PI / 2, s * 0.45, 0],
          'chest',
        );
        hoop.userData.partHeight = 1.68;
        markGown(hoop);
      }

      // Long Flowing Sage-Grey Gossamer Arm-Drapes cascading from shoulders down to floor
      const sageSleeve = drapedCloth(
        `${prefix}_DressSageDrape_${s}`,
        s * 0.275,
        0.015,
        1.70,
        0.095,
        0.235,
        1.42,
        s < 0 ? -Math.PI * 0.72 : Math.PI * 0.18,
        Math.PI * 0.54,
        7,
        0.018,
        0.08,
        sageDrape,
        'chest',
        [0, 0, s * 0.05],
      );
      sageSleeve.userData.partHeight = 1.62;
      sageSleeve.userData.clothSway = 'side';
      capePanels.push(sageSleeve);
      markGown(sageSleeve);
    }

    // Center waist silver-blue scroll clasp medallion
    const waistClasp = uv(`${prefix}_DressWaistScroll`, 0, -0.196, 1.185, 0.028, 0.015, 0.036, silver, 'spine', 12, 10);
    waistClasp.userData.partHeight = 1.22;
    markGown(waistClasp);
    frontChestArmor.push(waistClasp);

    // Dark-Navy & Silver Striped Wrist Cuffs on bare forearms
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const wristNavy = torus(`${prefix}_${side}_DressWristNavy`, x, 0, 1.125, armR * 1.05 * scaleBulk, 0.022, black, [Math.PI / 2, 0, 0], faBone);
      wristNavy.userData.partHeight = 1.14;
      markGown(wristNavy);
      const wristSilver = torus(`${prefix}_${side}_DressWristSilver`, x, 0, 1.125, armR * 1.11 * scaleBulk, 0.009, silver, [Math.PI / 2, 0, 0], faBone);
      wristSilver.userData.partHeight = 1.14;
      markGown(wristSilver);
    }

    // 1C. Full-Length Champagne-Ivory Pleated Skirt + Prominent Royal Cobalt-Blue Front Wedge & Back Train
    const dressSkirtGroup = new THREE.Group();
    dressSkirtGroup.name = `${prefix}_DressRoyalSkirtGroup`;
    const ivorySkirtGeo = track(createDrapedSkirtArcGeometry(0.236 * scaleBulk, 0.475 * scaleBulk, 1.00, 0, Math.PI * 2, 36, 14, 12, 0.030, 0.05));
    const ivorySkirtMesh = new THREE.Mesh(ivorySkirtGeo, getMat(ivory));

    // Centered at +Z front (theta = Math.PI): Cobalt-Blue center pleated wedge widening gracefully to the floor!
    const blueWedgeGeo = track(
      createDrapedSkirtArcGeometry(0.242 * scaleBulk, 0.515 * scaleBulk, 1.01, Math.PI * 0.87, Math.PI * 0.26, 18, 12, 5, 0.024, 0.04),
    );
    const blueWedgeMesh = new THREE.Mesh(blueWedgeGeo, getMat(royalBlue));

    // Wide Cobalt-Blue side/back royal floor train (-Z back)
    const blueTrainGeo = track(
      createDrapedSkirtArcGeometry(0.240 * scaleBulk, 0.57 * scaleBulk, 1.06, -Math.PI * 0.44, Math.PI * 0.88, 28, 14, 7, 0.032, 0.08),
    );
    const blueTrainMesh = new THREE.Mesh(blueTrainGeo, getMat(royalBlue));

    dressSkirtGroup.add(ivorySkirtMesh, blueWedgeMesh, blueTrainMesh);
    attachLocal(dressSkirtGroup, 'pelvis', bVec(0, 0, 1.14), undefined, 0.86);
    dressSkirtGroup.userData.clothSway = 'side';
    capePanels.push(dressSkirtGroup);
    markGown(dressSkirtGroup);

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const footBone = side === 'L' ? 'footL' : 'footR';
      const slipper = cube(`${prefix}_${side}_DressSlipper`, x, -0.055, 0.125, 0.155, 0.23, 0.105, royalBlue, 0.032, footBone);
      slipper.userData.partHeight = 0.24;
      markGown(slipper);
    }

    // -------------------------------------------------------------------------
    // FORM 2: AMIHAN WARRIOR ARMOR (markWarrior — noel-flores-amihanideal_2b7cfce8.jpg)
    // -------------------------------------------------------------------------
    // 2A. Iconic Brushed-Silver Valkyrie Winged Circlet + Sapphire Center Gem + Cheek Guards
    const wHelmGroup = new THREE.Group();
    wHelmGroup.name = `${prefix}_WarriorWingedCirclet`;
    const helmBrowPts: Array<[number, number, number]> = [
      [-0.168, 0.0, 0.015],
      [-0.145, 0.062, 0.095],
      [-0.072, 0.092, 0.156],
      [0, 0.074, 0.172],
      [0.072, 0.092, 0.156],
      [0.145, 0.062, 0.095],
      [0.168, 0.0, 0.015],
    ];
    wHelmGroup.add(new THREE.Mesh(track(createCurvedTubeGeometry(helmBrowPts, 0.016, 0.016)), getMat(silver)));
    const helmGem = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 12, 10)), getMat(sapphire));
    helmGem.scale.set(1.0, 1.0, 0.55);
    helmGem.position.set(0, 0.076, 0.178);
    wHelmGroup.add(helmGem);

    for (const s of [-1, 1]) {
      // Swept upright Valkyrie wing-crest blade on each temple
      const wingBladeGeo = track(
        createDiamondBladeGeometry(
          new THREE.Vector3(s * 0.162, 0.035, 0.055),
          new THREE.Vector3(s * 0.215, 0.285, -0.025),
          0.078,
          0.014,
        ),
      );
      wHelmGroup.add(new THREE.Mesh(wingBladeGeo, getMat(silver)));

      // Curved silver temple & cheek guards framing face cleanly
      const cheekGuard = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.162, 0.045, 0.045],
              [s * 0.170, -0.035, 0.025],
              [s * 0.152, -0.105, 0.032],
            ],
            0.018,
            0.010,
          ),
        ),
        getMat(silver),
      );
      wHelmGroup.add(cheekGuard);
    }
    attachLocal(wHelmGroup, 'head', bVec(0, 0, 2.045), undefined, 2.22);
    markWarrior(wHelmGroup);

    // 2B. Sculpted Silver Wing-Feather Bustier Armor + Lower-Collarbone Halter Straps (Neck 100% Bare!)
    const wBustGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.095],
          [0.208 * scaleBulk, -0.088],
          [0.224 * scaleBulk, 0.045],
          [chestW * 0.98, 0.165],
          [0.145 * scaleBulk, 0.205],
          [0.01, 0.21],
        ],
        28,
      ),
    );
    wBustGeo.scale(1.10, 1.0, depthScale * 1.04);
    const wBustMesh = new THREE.Mesh(wBustGeo, getMat(silver));
    wBustMesh.name = `${prefix}_WarriorSilverBustier`;
    attachLocal(wBustMesh, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
    markWarrior(wBustMesh);
    frontChestArmor.push(wBustMesh);

    // Lower chest sapphire-silver belt rim & neckline piping (sits strictly at chest z <= 1.72, neck stays bare!)
    const wBustBottomRim = torus(`${prefix}_WarriorBustLowerRim`, 0, 0, 1.39, 0.198 * scaleBulk, 0.013, silver, [Math.PI / 2, 0, 0], 'chest');
    wBustBottomRim.scale.set(1.08, 0.74, 1.0);
    wBustBottomRim.userData.partHeight = 1.40;
    markWarrior(wBustBottomRim);

    for (const s of [-1, 1]) {
      // Sapphire & silver curved halter ribbon connecting upper chest strap down to bustier cups
      const halterBlue = tube(
        `${prefix}_WarriorChestHalter_${s}`,
        [
          [s * 0.175, 0.04, 1.725],
          [s * 0.115, -0.145, 1.705],
          [s * 0.082, -0.188, 1.625],
          [s * 0.024, -0.208, 1.505],
        ],
        0.019,
        0.014,
        sapphire,
        'chest',
      );
      halterBlue.userData.partHeight = 1.64;
      markWarrior(halterBlue);

      const cupTrim = tube(
        `${prefix}_WarriorBustCupPiping_${s}`,
        [
          [0, -0.202, 1.49],
          [s * 0.095, -0.204, 1.565],
          [s * 0.188, -0.155, 1.595],
        ],
        0.013,
        0.011,
        sapphire,
        'chest',
      );
      cupTrim.userData.partHeight = 1.54;
      markWarrior(cupTrim);
    }

    // Sapphire medallion brooch sitting cleanly below collarbones (on chest, never neck!)
    const wSternumGem = uv(`${prefix}_WarriorChestSapphire`, 0, -0.178, 1.695, 0.022, 0.012, 0.024, sapphire, 'chest', 12, 10);
    wSternumGem.userData.partHeight = 1.66;
    markWarrior(wSternumGem);
    frontChestArmor.push(wSternumGem);

    // 2C. 4-Tier Feathered Silver Shoulder Pauldrons + Royal-Blue Short Sleeves + Forearm Wraps & Silver Bracers
    const shortSleeveGeo = track(
      createLatheLimbGeometry([
        [armR * 1.12 * scaleBulk, -0.055],
        [armR * 1.18 * scaleBulk, 0.0],
        [armR * 1.14 * scaleBulk, 0.09],
      ]),
    );
    const blueWrapGeo = track(
      createLatheLimbGeometry([
        [armR * 1.02 * scaleBulk, -0.145],
        [armR * 1.08 * scaleBulk, 0.0],
        [armR * 1.06 * scaleBulk, 0.115],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const sxSign = side === 'L' ? -1 : 1;

      const sleeve = new THREE.Mesh(shortSleeveGeo, getMat(royalBlue));
      attachLocal(sleeve, uaBone, bVec(x, 0, 1.56), undefined, 1.58);
      markWarrior(sleeve);

      // 4-Tier Overlapping Feathered Silver Shoulder Pauldron
      const pauldronGroup = new THREE.Group();
      pauldronGroup.name = `${prefix}_${side}_WarriorFeatheredPauldron`;
      for (let pi = 0; pi < 4; pi++) {
        const tierPlate = new THREE.Mesh(
          track(createArmorPlateGeometry(0.155 - pi * 0.016, 0.145 - pi * 0.014, 0.058, 0.032, 0.008)),
          getMat(silver),
        );
        tierPlate.position.set(sxSign * (0.045 + pi * 0.010), 0.08 - pi * 0.048, 0);
        tierPlate.rotation.z = sxSign * (-0.36 - pi * 0.14);
        pauldronGroup.add(tierPlate);
      }
      attachLocal(pauldronGroup, uaBone, bVec(x, 0, 1.66), undefined, 1.68);
      markWarrior(pauldronGroup);

      // Royal-blue forearm wrap sleeve + brushed-silver half-vambrace bracer
      const armWrap = new THREE.Mesh(blueWrapGeo, getMat(royalBlue));
      attachLocal(armWrap, faBone, bVec(x, 0, 1.23), undefined, 1.24);
      markWarrior(armWrap);

      const vambrace = armorPlate(
        `${prefix}_${side}_WarriorVambrace`,
        x + sxSign * 0.048,
        -0.045,
        1.22,
        0.096,
        0.096,
        0.21,
        0.016,
        silver,
        faBone,
        [0, 0, sxSign * 0.12],
      );
      vambrace.userData.partHeight = 1.22;
      markWarrior(vambrace);
    }

    // 2D. Contoured Silver & Sapphire Belt, Center Striped Tabard, Layered Wing-Blade Tassets & Flowing Ice-Blue Chiffon Skirt
    const wBeltGroup = new THREE.Group();
    wBeltGroup.name = `${prefix}_WarriorSilverBeltGroup`;
    for (const s of [-1, 1]) {
      const beltArc = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.042, 0.200],
              [s * 0.132, 0.012, 0.156],
              [s * 0.224, 0.032, 0.025],
              [s * 0.182, 0.032, -0.125],
              [0, 0.032, -0.162],
            ],
            0.028,
            0.026,
          ),
        ),
        getMat(silver),
      );
      const beltPiping = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.042, 0.208],
              [s * 0.134, 0.012, 0.163],
              [s * 0.228, 0.032, 0.025],
            ],
            0.008,
            0.008,
          ),
        ),
        getMat(sapphire),
      );
      wBeltGroup.add(beltArc, beltPiping);
    }
    const wBeltCenterPlate = new THREE.Mesh(track(createBeveledCubeGeometry(0.064, 0.068, 0.026, 0.008)), getMat(sapphire));
    wBeltCenterPlate.position.set(0, -0.042, 0.208);
    wBeltGroup.add(wBeltCenterPlate);
    attachLocal(wBeltGroup, 'pelvis', bVec(0, 0, 1.15), undefined, 1.12);
    markWarrior(wBeltGroup);

    // Center-front vertical Navy & Champagne-Gold striped battle tabard (+Z front!)
    const wFrontTabard = drapedCloth(
      `${prefix}_WarriorStripedTabard`,
      0,
      0,
      1.13,
      0.236 * scaleBulk,
      0.268 * scaleBulk,
      0.44,
      Math.PI * 0.87,
      Math.PI * 0.26,
      8,
      0.010,
      0.14,
      goldTabard,
      'pelvis',
    );
    wFrontTabard.userData.partHeight = 0.90;
    wFrontTabard.userData.clothSway = 'front';
    capePanels.push(wFrontTabard);
    markWarrior(wFrontTabard);

    // Long Flowing Translucent Ice-Blue Chiffon Skirt Panels (Sweeping sides & back down behind legs!)
    const wIceChiffonSkirt = drapedCloth(
      `${prefix}_WarriorIceChiffonSkirt`,
      0,
      0,
      1.13,
      0.238 * scaleBulk,
      0.495 * scaleBulk,
      0.92,
      -Math.PI * 0.72,
      Math.PI * 1.44,
      12,
      0.034,
      0.16,
      iceChiffon,
      'pelvis',
    );
    wIceChiffonSkirt.userData.partHeight = 0.84;
    capePanels.push(wIceChiffonSkirt);
    markWarrior(wIceChiffonSkirt);

    // Navy War-Shorts + Layered Metallic Silver Wing-Blade Hip Tassets + Full Silver Greaves
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      const warShorts = uv(`${prefix}_${side}_WarriorWarShorts`, x, 0, 0.96, 0.140 * scaleBulk, 0.140 * scaleBulk, 0.115, royalBlue, thighBone, 16, 12);
      warShorts.userData.partHeight = 0.94;
      markWarrior(warShorts);

      // 3 Fanned Layered Metallic Silver Wing-Blade Hip/Thigh Tassets angled 3/4 forward
      const wingTassetGroup = new THREE.Group();
      wingTassetGroup.name = `${prefix}_${side}_WarriorWingTassets`;
      for (let ti = 0; ti < 3; ti++) {
        const featherLen = 0.44 - ti * 0.055;
        const tBlade = new THREE.Mesh(
          track(
            createDiamondBladeGeometry(
              new THREE.Vector3(sxSign * (0.045 + ti * 0.028), 0.14, 0.112 - ti * 0.036),
              new THREE.Vector3(sxSign * (0.122 + ti * 0.048), 0.14 - featherLen, 0.102 - ti * 0.056),
              0.088 - ti * 0.012,
              0.014,
            ),
          ),
          getMat(ti === 1 ? sapphire : silver),
        );
        wingTassetGroup.add(tBlade);
      }
      attachLocal(wingTassetGroup, thighBone, bVec(x, 0, 0.95), undefined, 0.90);
      markWarrior(wingTassetGroup);

      // Royal-blue leg wrap backing on shin + full brushed-silver kneecap-to-ankle greave armor
      const shinWrapGeo = track(
        createLatheLimbGeometry([
          [0.096 * scaleBulk, -0.19],
          [0.116 * scaleBulk, 0.02],
          [0.112 * scaleBulk, 0.155],
        ]),
      );
      const shinWrap = new THREE.Mesh(shinWrapGeo, getMat(royalBlue));
      attachLocal(shinWrap, shinBone, bVec(x, 0, 0.44), undefined, 0.44);
      markWarrior(shinWrap);

      const frontGreave = armorPlate(
        `${prefix}_${side}_WarriorSilverGreave`,
        x,
        -0.108,
        0.445,
        0.132,
        0.046,
        0.33,
        0.022,
        silver,
        shinBone,
      );
      frontGreave.userData.partHeight = 0.46;
      markWarrior(frontGreave);

      const greaveSapphireTrim = armorPlate(
        `${prefix}_${side}_WarriorGreaveTrim`,
        x + sxSign * 0.044,
        -0.102,
        0.445,
        0.022,
        0.020,
        0.30,
        0.008,
        sapphire,
        shinBone,
      );
      greaveSapphireTrim.userData.partHeight = 0.46;
      markWarrior(greaveSapphireTrim);

      const kneeGuard = armorPlate(
        `${prefix}_${side}_WarriorKneeGuard`,
        x,
        -0.122,
        0.625,
        0.132,
        0.044,
        0.118,
        0.024,
        silver,
        shinBone,
      );
      kneeGuard.userData.partHeight = 0.56;
      markWarrior(kneeGuard);

      const kneeSlit = uv(`${prefix}_${side}_WarriorKneeGem`, x, -0.145, 0.625, 0.018, 0.010, 0.022, sapphire, shinBone, 10, 8);
      kneeSlit.userData.partHeight = 0.56;
      markWarrior(kneeSlit);

      const wBootFoot = cube(`${prefix}_${side}_WarriorSabatonFoot`, x, -0.055, 0.125, 0.162, 0.24, 0.108, silver, 0.032, footBone);
      wBootFoot.userData.partHeight = 0.24;
      markWarrior(wBootFoot);

      const wBootToe = uv(`${prefix}_${side}_WarriorSabatonToe`, x, -0.142, 0.12, 0.072, 0.070, 0.046, silver, footBone, 14, 10);
      wBootToe.userData.partHeight = 0.24;
      markWarrior(wBootToe);
    }
  };

  // Bespoke 100%-faithful Agua Kambal-Diwa Costume Builder (Normal Gown vs Hydro Warrior Armor — Open Hands, No Tails):
  // - Normal Form (markGown): Gold-pearl forehead circlet, bare neck with flaring pearl shell-fan collar & spiral medallion,
  //   off-shoulder pleated iridescent green-blue-violet fin ruffle, jagged crop bodice, shell-ring hip belt, high-slit fin skirt & pale sea-mist cape
  // - Warrior Form (markWarrior): Sapphire-pearl Hydro Battle Diadem + Rotating Water Halo, Aqua-Silver Battle Cuirass & Brilyante Core,
  //   Multi-Tiered Wave Pauldrons, Full Vambraces, Armored Tassets/Greaves/Sabatons & Split Hydro War Streamers
  const buildAguaCostume = () => {
    const prefix = 'AGUA';
    const skin = mats.skin;
    const finIridescent = mats.aguaFinIridescent;
    const pearlFan = mats.aguaPearlFan;
    const mistCape = mats.aguaSeaMistCape;
    const bronzeBelt = mats.aguaBronzeBelt;
    const jade = mats.aguaJadeGreen;
    const gold = mats.gold;
    const hairMat = mats.hairBrown;
    const scaleBulk = 0.90;
    const waistW = 0.148 * scaleBulk;
    const chestW = 0.246 * scaleBulk;
    const depthScale = 0.71;

    // -------------------------------------------------------------------------
    // SHARED ANATOMICAL BASE (100% Bare Throat/Neck, Face, Bare Midriff & Limbs)
    // -------------------------------------------------------------------------
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.206 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.216 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.164 * scaleBulk, 0.31],
          [0.096, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.188 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.178 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Completely bare, unobstructed human neck
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.085, -0.08],
          [0.079, 0.02],
          [0.081, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // Dark Olive-Brown Hair + Loose Cheek-Framing Tendrils + Pale-Green Hair Ribbons
    uv(`${prefix}_HairCap`, 0, 0.026, 2.13, 0.180, 0.182, 0.122, hairMat, 'head', 26, 18);
    for (const s of [-1, 1]) {
      uv(`${prefix}_HairPartBump_${s}`, s * 0.062, -0.048, 2.168, 0.095, 0.098, 0.066, hairMat, 'head', 16, 12);
      // Wavy front cheek-framing tendril
      tube(
        `${prefix}_WavyTendril_${s}`,
        [
          [s * 0.02, -0.11, 2.21],
          [s * 0.132, -0.10, 2.15],
          [s * 0.155, -0.095, 2.03],
          [s * 0.138, -0.105, 1.88],
        ],
        0.016,
        0.007,
        hairMat,
        'head',
      );
      // Pale sea-green dangling hair ribbon behind ear (Normal gown mode)
      markGown(
        tube(
          `${prefix}_HairRibbon_${s}`,
          [
            [s * 0.172, 0.02, 2.10],
            [s * 0.185, 0.04, 1.94],
            [s * 0.195, 0.06, 1.78],
          ],
          0.008,
          0.005,
          mats.clothAlenaGreen,
          'head',
        ),
      );
    }
    drapedCloth(
      `${prefix}_BackHairSheet`,
      0,
      0.032,
      2.11,
      0.168,
      0.240,
      0.52,
      -Math.PI * 0.45,
      Math.PI * 0.90,
      8,
      0.016,
      0.08,
      hairMat,
      'head',
      [0.08, 0, 0],
    );

    // Gold & Sea-Pearl V-Forehead Crown + Temple Combs (Normal gown mode)
    const crownGroup = new THREE.Group();
    crownGroup.name = `${prefix}_SeaPearlCrownGroup`;
    const vPts: Array<[number, number, number]> = [
      [-0.168, 0.01, 0.01],
      [-0.145, 0.055, 0.092],
      [-0.072, 0.086, 0.156],
      [0, 0.054, 0.174],
      [0.072, 0.086, 0.156],
      [0.145, 0.055, 0.092],
      [0.168, 0.01, 0.01],
    ];
    crownGroup.add(new THREE.Mesh(track(createCurvedTubeGeometry(vPts, 0.013, 0.013)), getMat(jade)));
    for (let bi = -4; bi <= 4; bi++) {
      const f = bi / 4;
      const bx = f * 0.145;
      const by = 0.068 + (1 - Math.abs(f)) * -0.014;
      const bz = 0.172 - Math.abs(f) * 0.082;
      const pearl = new THREE.Mesh(track(new THREE.SphereGeometry(0.012, 8, 8)), getMat(pearlFan));
      pearl.position.set(bx, by, bz);
      crownGroup.add(pearl);
    }
    for (const s of [-1, 1]) {
      const combBand = new THREE.Mesh(
        track(createCurvedTubeGeometry([[s * 0.07, 0.12, 0.13], [s * 0.155, 0.10, 0.06], [s * 0.175, 0.04, -0.02]], 0.016, 0.012)),
        getMat(gold),
      );
      crownGroup.add(combBand);
    }
    markGown(attachLocal(crownGroup, 'head', bVec(0, 0, 2.045), undefined, 2.18));

    // Bare Limbs + Dark Sea-Jade Brief Base (clean coverage under high-slit loincloth!)
    uv(`${prefix}_pelvisCloth`, 0, 0, 1.0, 0.228 * scaleBulk, 0.170 * scaleBulk, 0.180, jade, 'pelvis');

    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, gold, haBone, false);

      // Criss-cross dark sea-blue/green upper-arm ribbons & openwork sea-jade wrist gauntlets (Normal gown mode)
      markGown(torus(`${prefix}_${side}_ArmRibbonA`, x, 0, 1.52, armR * 1.05 * scaleBulk, 0.011, jade, [Math.PI / 2 + 0.22, 0, 0], uaBone));
      markGown(torus(`${prefix}_${side}_ArmRibbonB`, x, 0, 1.48, armR * 1.04 * scaleBulk, 0.010, jade, [Math.PI / 2 - 0.22, 0, 0], uaBone));

      const wristLaceGeo = track(
        createLatheLimbGeometry([
          [armR * 1.12 * scaleBulk, -0.075],
          [armR * 1.08 * scaleBulk, 0.0],
          [armR * 1.16 * scaleBulk, 0.075],
        ]),
      );
      const wristLace = new THREE.Mesh(wristLaceGeo, getMat(jade));
      markGown(attachLocal(wristLace, faBone, bVec(x, 0, 1.15), undefined, 1.15));
    }

    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.090 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.104 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48));

      // Deep emerald-cobalt base war-shorts covering upper thigh cleanly under high slits
      uv(`${prefix}_${side}_SeaShorts`, x, 0, 0.945, 0.146 * scaleBulk, 0.146 * scaleBulk, 0.138, finIridescent, thighBone, 18, 12);

      // Sculpted pearl & emerald spiral sea-vine ankle/calf wraps + strapped sea-nymph sandals (Normal gown mode)
      for (const zWrap of [0.24, 0.31, 0.38]) {
        const rWrap = (0.094 + (zWrap - 0.24) * 0.08) * scaleBulk;
        markGown(torus(`${prefix}_${side}_ShinVine_${zWrap}`, x, 0, zWrap, rWrap, 0.011, jade, [Math.PI / 2 + 0.16, 0, 0], shinBone));
      }
      markGown(uv(`${prefix}_${side}_AnklePearl`, x, -0.095, 0.25, 0.016, 0.012, 0.016, pearlFan, shinBone, 10, 8));
      markGown(cube(`${prefix}_${side}_SeaSandalSole`, x, -0.055, 0.098, 0.154, 0.228, 0.062, bronzeBelt, 0.020, footBone));
      markGown(torus(`${prefix}_${side}_SeaSandalStrap`, x, -0.082, 0.145, 0.064, 0.012, jade, [Math.PI / 2 - 0.35, 0, 0], footBone));
    }

    // -------------------------------------------------------------------------
    // FORM 1 (NORMAL GOWN): OFF-SHOULDER PLEATED IRIDESCENT SEA-FIN TOP + PEARL SHELL-FAN COLLAR
    // -------------------------------------------------------------------------
    const cropCorsetGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.12],
          [0.208 * scaleBulk, -0.10],
          [0.224 * scaleBulk, 0.04],
          [chestW * 1.01, 0.19],
          [0.155 * scaleBulk, 0.25],
          [0.01, 0.26],
        ],
        28,
      ),
    );
    cropCorsetGeo.scale(1.10, 1.0, depthScale * 1.04);
    const cropCorset = new THREE.Mesh(cropCorsetGeo, getMat(finIridescent));
    cropCorset.name = `${prefix}_IridescentFinCorset`;
    markGown(attachLocal(cropCorset, 'chest', bVec(0, 0, 1.48), undefined, 1.48));
    frontChestArmor.push(cropCorset);

    // Jagged lower-V coral-fin tip pointing down over upper abdomen
    const cropTip = markGown(armorPlate(`${prefix}_FinCorsetVTip`, 0, -0.195, 1.355, 0.155, 0.036, 0.145, 0.014, finIridescent, 'chest', [0.12, 0, 0]));
    frontChestArmor.push(cropTip);

    // Dramatic Off-Shoulder Pleated Iridescent Fin Ruffle across chest & upper arms
    const finRuffle = markGown(
      drapedCloth(
        `${prefix}_OffShoulderFinRuffle`,
        0,
        0,
        1.70,
        0.245 * scaleBulk,
        0.348 * scaleBulk,
        0.21,
        0,
        Math.PI * 2,
        18,
        0.028,
        0.22,
        finIridescent,
        'chest',
      ),
    );
    finRuffle.userData.clothSway = 'side';
    capePanels.push(finRuffle);

    // Flared Back-Shoulder Ivory Pearl Fan Collar curving down to chest Spiral Shell Medallion
    for (const s of [-1, 1]) {
      markGown(
        tube(
          `${prefix}_ShoulderStrap_${s}`,
          [
            [s * 0.14, 0.06, 1.78],
            [s * 0.135, -0.05, 1.80],
            [s * 0.13, -0.14, 1.72],
          ],
          0.014,
          0.012,
          jade,
          'chest',
        ),
      );
      markGown(
        tube(
          `${prefix}_PearlFanCollar_${s}`,
          [
            [s * 0.125, 0.075, 1.88],
            [s * 0.148, -0.015, 1.84],
            [s * 0.115, -0.155, 1.70],
            [0, -0.215, 1.54],
          ],
          0.024,
          0.014,
          pearlFan,
          'chest',
        ),
      );
    }
    const shellMedallion = markGown(uv(`${prefix}_SpiralShellMedallion`, 0, -0.220, 1.535, 0.044, 0.016, 0.044, pearlFan, 'chest', 16, 12));
    const shellRing = markGown(torus(`${prefix}_SpiralShellRing`, 0, -0.228, 1.535, 0.032, 0.008, jade, [0, 0, 0], 'chest'));
    frontChestArmor.push(shellMedallion, shellRing);

    // Wide Flowing Translucent Sea-Mist Cape cascading behind shoulders to calves
    const seaMistCape = markGown(
      drapedCloth(
        `${prefix}_SeaMistBackCape`,
        0,
        0.03,
        1.74,
        0.255,
        0.61,
        1.48,
        -Math.PI * 0.56,
        Math.PI * 1.12,
        10,
        0.030,
        0.10,
        mistCape,
        'chest',
      ),
    );
    capePanels.push(seaMistCape);

    // V-DIPPED SHELL-RING BELT, HIP YOKE & HIGH-SLIT FIN SKIRT (Normal gown mode)
    const beltGroup = new THREE.Group();
    beltGroup.name = `${prefix}_ShellRingBeltGroup`;
    for (const s of [-1, 1]) {
      const beltStrand = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.055, 0.188],
              [s * 0.132, -0.005, 0.152],
              [s * 0.222, 0.032, 0.022],
              [s * 0.182, 0.038, -0.118],
              [0, 0.042, -0.156],
            ],
            0.024,
            0.022,
          ),
        ),
        getMat(bronzeBelt),
      );
      beltGroup.add(beltStrand);

      const ringAnchors: Array<[number, number, number, number]> = [
        [s * 0.052, -0.040, 0.194, s * 0.28],
        [s * 0.125, -0.008, 0.164, s * 0.68],
        [s * 0.192, 0.018, 0.096, s * 1.12],
        [s * 0.226, 0.032, 0.012, s * 1.56],
        [s * 0.175, 0.036, -0.115, s * 2.38],
      ];
      for (const [rx, ry, rz, rotY] of ringAnchors) {
        const ringOuter = new THREE.Mesh(track(new THREE.TorusGeometry(0.026, 0.008, 8, 16)), getMat(jade));
        ringOuter.position.set(rx, ry, rz);
        ringOuter.rotation.y = rotY;
        const ringCenter = new THREE.Mesh(track(new THREE.SphereGeometry(0.012, 8, 8)), getMat(pearlFan));
        ringCenter.position.copy(ringOuter.position);
        beltGroup.add(ringOuter, ringCenter);
      }
    }
    const centerShell = new THREE.Mesh(track(new THREE.TorusGeometry(0.030, 0.010, 10, 18)), getMat(jade));
    centerShell.position.set(0, -0.056, 0.198);
    const centerPearl = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 10, 8)), getMat(pearlFan));
    centerPearl.position.copy(centerShell.position);
    beltGroup.add(centerShell, centerPearl);

    for (const cOff of [-0.018, 0.0, 0.018]) {
      const cord = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0.196, -0.002, 0.088 + cOff],
              [0.232, -0.20, 0.075 + cOff],
              [0.246, -0.40, 0.062 + cOff],
            ],
            0.006,
            0.004,
          ),
        ),
        getMat(bronzeBelt),
      );
      beltGroup.add(cord);
    }
    markGown(attachLocal(beltGroup, 'pelvis', bVec(0, 0, 1.155), undefined, 1.155));

    const hipYoke = markGown(
      drapedCloth(
        `${prefix}_IridescentHipYoke`,
        0,
        0,
        1.135,
        0.248 * scaleBulk,
        0.310 * scaleBulk,
        0.22,
        0,
        Math.PI * 2,
        14,
        0.016,
        0.14,
        finIridescent,
        'pelvis',
      ),
    );
    hipYoke.userData.clothSway = 'side';
    capePanels.push(hipYoke);

    const frontLoinSkirt = markGown(
      drapedCloth(
        `${prefix}_FrontHighSlitFinSkirt`,
        0,
        0,
        1.125,
        0.256 * scaleBulk,
        0.435 * scaleBulk,
        0.92,
        Math.PI * 0.74,
        Math.PI * 0.52,
        12,
        0.026,
        0.16,
        finIridescent,
        'pelvis',
      ),
    );
    frontLoinSkirt.userData.clothSway = 'front';
    capePanels.push(frontLoinSkirt);

    const backLoinSkirt = markGown(
      drapedCloth(
        `${prefix}_BackHighSlitFinSkirt`,
        0,
        0,
        1.125,
        0.254 * scaleBulk,
        0.525 * scaleBulk,
        0.96,
        -Math.PI * 0.50,
        Math.PI * 1.00,
        14,
        0.030,
        0.14,
        finIridescent,
        'pelvis',
      ),
    );
    capePanels.push(backLoinSkirt);

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const sxSign = side === 'L' ? -1 : 1;
      const finFlap = new THREE.Mesh(
        track(
          createDiamondBladeGeometry(
            new THREE.Vector3(sxSign * 0.065, 0.14, 0.03),
            new THREE.Vector3(sxSign * 0.155, -0.26, -0.02),
            0.095,
            0.015,
          ),
        ),
        getMat(finIridescent),
      );
      markGown(attachLocal(finFlap, thighBone, bVec(x, 0, 0.95), undefined, 0.95));
    }

    // -------------------------------------------------------------------------
    // FORM 2 (WARRIOR ARMOR — `markWarrior`): HYDRO GUARDIAN BATTLE REGALIA
    // -------------------------------------------------------------------------
    const hydroPlate = mats.celebesWarriorPlate;
    const hydroGlow = mats.water;
    const silverTrim = mats.amihanSilverArmor;

    // 2A. Sapphire-Pearl Winged Battle Diadem + Rotating Hydro Halo + Forehead Brilyante
    markWarrior(torus(`${prefix}_WarriorTiaraBand`, 0, -0.02, 2.19, 0.180, 0.018, silverTrim, [Math.PI / 2 - 0.12, 0, 0], 'head'));
    markWarrior(addBrilyante(`${prefix}_WarriorTiaraGem`, 0, -0.178, 2.21, hydroGlow, 'head', 0.54));
    for (const s of [-1, 1]) {
      markWarrior(blade(`${prefix}_WarriorWaveFin_${s}`, [s * 0.15, 0.0, 2.19], [s * 0.31, 0.13, 2.48], 0.082, hydroGlow, 'head', 0.013));
      markWarrior(blade(`${prefix}_WarriorTempleFin_${s}`, [s * 0.165, 0.02, 2.12], [s * 0.29, 0.10, 2.34], 0.056, hydroPlate, 'head', 0.010));
    }
    const aguaHalo = markWarrior(torus(`${prefix}_WarriorHydroHalo`, 0, 0.12, 2.26, 0.36, 0.018, hydroGlow, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: aguaHalo, speed: -2.0, axis: 'z' });

    // 2B. Sculpted Aqua-Scale Battle Cuirass, Sternum Keel, Abdomen Corset & Brilyante Core
    frontChestArmor.push(
      markWarrior(
        armorPlate(`${prefix}_WarriorBreastplate`, 0, -0.176, 1.56, 0.45 * scaleBulk, 0.24 * scaleBulk, 0.30, 0.052, hydroPlate, 'chest', [0.09, 0, 0]),
      ),
    );
    frontChestArmor.push(
      markWarrior(
        armorPlate(`${prefix}_WarriorSternumKeel`, 0, -0.210, 1.54, 0.10 * scaleBulk, 0.044 * scaleBulk, 0.32, 0.026, gold, 'chest', [0.09, 0, 0]),
      ),
    );
    for (const s of [-1, 1]) {
      frontChestArmor.push(
        markWarrior(uv(`${prefix}_WarriorBustPlate_${s}`, s * 0.102 * scaleBulk, -0.172, 1.585, 0.092 * scaleBulk, 0.072, 0.080, hydroPlate, 'chest', 18, 14)),
      );
      frontChestArmor.push(
        markWarrior(uv(`${prefix}_WarriorBustFiligree_${s}`, s * 0.102 * scaleBulk, -0.184, 1.615, 0.068 * scaleBulk, 0.040, 0.030, gold, 'chest', 14, 10)),
      );
      markWarrior(armorPlate(`${prefix}_WarriorSideRib_${s}`, s * 0.21 * scaleBulk, -0.06, 1.46, 0.105 * scaleBulk, 0.085 * scaleBulk, 0.25, 0.026, hydroPlate, 'chest', [0, s * 0.72, 0]));
    }
    markWarrior(armorPlate(`${prefix}_WarriorBackplate`, 0, 0.156, 1.55, 0.44 * scaleBulk, 0.28 * scaleBulk, 0.34, 0.046, hydroPlate, 'chest', [-0.08, 0, 0]));
    frontChestArmor.push(markWarrior(addBrilyante(`${prefix}_WarriorWaterCore`, 0, -0.242, 1.56, hydroGlow, 'chest', 1.28)));

    const aguaWarCorsetGeo = track(
      createLatheLimbGeometry(
        [
          [waistW * 1.18, -0.14],
          [waistW * 1.03, -0.02],
          [waistW * 1.15, 0.11],
        ],
        24,
      ),
    );
    aguaWarCorsetGeo.scale(1.10, 1.0, depthScale * 1.04);
    const aguaWarCorset = new THREE.Mesh(aguaWarCorsetGeo, getMat(hydroPlate));
    aguaWarCorset.name = `${prefix}_WarriorAbCorset`;
    markWarrior(attachLocal(aguaWarCorset, 'spine', bVec(0, 0, 1.29), undefined, 1.29));

    // 2C. Multi-Tiered Winged Wave Pauldrons & Full Sculpted Vambraces (Arms remain 100% open hands!)
    const aguaPauldronGeo = track(createLayeredPauldronGeometry(0.19 * scaleBulk));
    const aguaPauldronTrimGeo = track(createLayeredPauldronGeometry(0.205 * scaleBulk));
    const aguaWarriorForearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.12 * scaleBulk, -0.15],
        [armR * 1.16 * scaleBulk, 0.02],
        [armR * 1.02 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const tilt = side === 'L' ? 0.48 : -0.48;
      const sxSign = side === 'L' ? -1 : 1;

      const pOuter = new THREE.Mesh(aguaPauldronGeo, getMat(hydroPlate));
      pOuter.rotation.z = tilt;
      markWarrior(attachLocal(pOuter, uaBone, bVec(x * 0.93, 0, 1.67), undefined, 1.67));

      const pMid = new THREE.Mesh(aguaPauldronTrimGeo, getMat(hydroGlow));
      pMid.scale.set(1.05, 0.44, 1.05);
      pMid.rotation.z = tilt * 1.14;
      markWarrior(attachLocal(pMid, uaBone, bVec(x * 0.96, 0, 1.715), undefined, 1.715));

      markWarrior(blade(`${prefix}_${side}_WarriorWavePauldron`, [x * 0.92, 0.02, 1.71], [x * 1.38 + sxSign * 0.08, 0.09, 1.96], 0.125, hydroGlow, uaBone, 0.016));
      markWarrior(armorPlate(`${prefix}_${side}_WarriorBicepGuard`, x + sxSign * 0.042, -0.03, 1.50, 0.09, 0.078, 0.16, 0.020, gold, uaBone, [0, sxSign * 0.25, 0]));

      const vambrace = new THREE.Mesh(aguaWarriorForearmGeo, getMat(hydroPlate));
      markWarrior(attachLocal(vambrace, faBone, bVec(x, 0, 1.23), undefined, 1.23));
      markWarrior(blade(`${prefix}_${side}_WarriorBracerFin`, [x + sxSign * 0.075, 0.02, 1.18], [x + sxSign * 0.18, 0.10, 1.44], 0.074, hydroGlow, faBone, 0.012));
    }

    // 2D. War Belt, Hip Wave Tassets, Hydro Battle Kilt, Greaves & Sabatons
    markWarrior(torus(`${prefix}_WarriorBelt`, 0, -0.01, 1.145, 0.220 * scaleBulk, 0.034, bronzeBelt, [Math.PI / 2, 0, 0], 'pelvis'));
    markWarrior(armorPlate(`${prefix}_WarriorBeltBuckle`, 0, -0.192, 1.148, 0.155, 0.108, 0.130, 0.028, gold, 'pelvis'));

    const warPeplumL = markWarrior(
      drapedCloth(`${prefix}_WarriorPeplum_L`, 0, 0, 1.155, 0.23 * scaleBulk, 0.36 * scaleBulk, 0.38, -Math.PI * 0.92, Math.PI * 0.68, 6, 0.024, 0.16, hydroPlate, 'pelvis'),
    );
    warPeplumL.userData.clothSway = 'side';
    capePanels.push(warPeplumL);

    const warPeplumR = markWarrior(
      drapedCloth(`${prefix}_WarriorPeplum_R`, 0, 0, 1.155, 0.23 * scaleBulk, 0.36 * scaleBulk, 0.38, Math.PI * 0.24, Math.PI * 0.68, 6, 0.024, 0.16, hydroPlate, 'pelvis'),
    );
    warPeplumR.userData.clothSway = 'side';
    capePanels.push(warPeplumR);

    const warTabard = markWarrior(
      drapedCloth(`${prefix}_WarriorHydroTabard`, 0, 0, 1.15, 0.15 * scaleBulk, 0.21 * scaleBulk, 0.46, -Math.PI * 0.17, Math.PI * 0.34, 4, 0.018, 0.20, finIridescent, 'pelvis'),
    );
    warTabard.userData.clothSway = 'front';
    capePanels.push(warTabard);

    const warBackKilt = markWarrior(
      drapedCloth(`${prefix}_WarriorHydroBackKilt`, 0, 0, 1.15, 0.20 * scaleBulk, 0.32 * scaleBulk, 0.48, Math.PI * 0.72, Math.PI * 0.56, 5, 0.022, 0.16, finIridescent, 'pelvis'),
    );
    warBackKilt.userData.clothSway = 'side';
    capePanels.push(warBackKilt);

    const aguaGreaveGeo = track(
      createLatheLimbGeometry([
        [0.104 * scaleBulk, -0.19],
        [0.125 * scaleBulk, 0.03],
        [0.118 * scaleBulk, 0.17],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      markWarrior(armorPlate(`${prefix}_${side}_WarriorTasset`, x * 1.18, -0.145, 1.02, 0.18, 0.135, 0.26, 0.028, hydroPlate, 'pelvis', [-0.15, sxSign * 0.26, 0]));
      markWarrior(armorPlate(`${prefix}_${side}_WarriorThighGuard`, x + sxSign * 0.052 * scaleBulk, -0.095, 0.86, 0.125, 0.100, 0.21, 0.024, hydroPlate, thighBone, [0.06, sxSign * 0.28, 0]));
      markWarrior(armorPlate(`${prefix}_${side}_WarriorKneeCop`, x, -0.122, 0.66, 0.140, 0.092, 0.140, 0.030, gold, thighBone, [0.12, 0, 0]));

      const greaveMesh = new THREE.Mesh(aguaGreaveGeo, getMat(hydroPlate));
      markWarrior(attachLocal(greaveMesh, shinBone, bVec(x, 0, 0.48), undefined, 0.48));
      markWarrior(blade(`${prefix}_${side}_WarriorAnkleFin`, [x + sxSign * 0.072, 0.02, 0.22], [x + sxSign * 0.16, 0.12, 0.36], 0.052, hydroGlow, shinBone, 0.010));

      markWarrior(cube(`${prefix}_${side}_WarriorSabatonBoot`, x, -0.055, 0.125, 0.162, 0.236, 0.108, hydroPlate, 0.032, footBone));
      markWarrior(armorPlate(`${prefix}_${side}_WarriorSabatonPlate`, x, -0.092, 0.165, 0.140, 0.160, 0.110, 0.024, silverTrim, footBone, [-0.55, 0, 0]));
    }

    // 2E. Split Flowing Hydro Battle Streamers
    for (const s of [-1, 1]) {
      const warStreamer = markWarrior(
        drapedCloth(
          `${prefix}_WarriorHydroStreamer_${s}`,
          s * 0.10,
          0.08,
          1.70,
          0.12 * scaleBulk,
          0.20 * scaleBulk,
          0.86,
          s < 0 ? Math.PI * 0.65 : Math.PI * 1.08,
          Math.PI * 0.28,
          3,
          0.018,
          0.14,
          hydroGlow,
          'chest',
          [-0.18, 0, 0],
        ),
      );
      capePanels.push(warStreamer);
    }
  };

  // Bespoke 100%-faithful Alena Dual Costume Builder:
  // - Dress Form (markGown): Deep Pine-Emerald Filigree Gown + Criss-Cross Chest Straps + Keyhole Midriff + Forest Chiffon Arm Drapes + Gold-Pearl Coral Crown
  // - Warrior Form (markWarrior): Silver Winged Sea-Shell Circlet + Wavy Chestnut Hair + Asymmetric Silver Wave Shoulder Armor + Emerald Scale Crop Cuirass + Sea-Mesh & Chiffon Ruffle Skirt + Gold-Trimmed Tabard
  const buildAlenaCostume = () => {
    const prefix = 'ALENA';
    const skin = mats.skin;
    const pineSilk = mats.alenaPineSilk;
    const filigree = mats.alenaEmeraldFiligree;
    const chiffon = mats.alenaForestChiffon;
    const seaMesh = mats.alenaSeaMesh;
    const emeraldArmor = mats.alenaEmeraldArmor;
    const emeraldGem = mats.alenaEmeraldGem;
    const silver = mats.amihanSilverArmor;
    const gold = mats.gold;
    const pearl = mats.aguaPearlFan;
    const black = mats.black;
    const scaleBulk = 0.90;
    const waistW = 0.148 * scaleBulk;
    const chestW = 0.246 * scaleBulk;
    const depthScale = 0.71;

    // -------------------------------------------------------------------------
    // SHARED ANATOMICAL BASE (100% Bare Throat/Neck, Face, Bare Midriff & Limbs)
    // -------------------------------------------------------------------------
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.206 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.216 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.164 * scaleBulk, 0.31],
          [0.096, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.188 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.178 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Completely unobstructed human neck (zero chokers or neck collars!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.085, -0.08],
          [0.079, 0.02],
          [0.081, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // Clothed deep pine-emerald pelvis base
    uv(`${prefix}_pelvisCloth`, 0, 0, 1.0, 0.228 * scaleBulk, 0.170 * scaleBulk, 0.180, pineSilk, 'pelvis');

    // Bare Limbs
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, silver, haBone, false);
    }

    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.090 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.104 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48));
    }

    // -------------------------------------------------------------------------
    // FORM 1: ALENA ROYAL DRESS (markGown — 3552b80b925844f29b2add35d61ebf27_be2aeca9.jpg)
    // -------------------------------------------------------------------------
    // 1A. Sleek Dark-Brown Hair Updo + Ornate Gold & Pearl Floral Crown with Hanging Temple Drops
    const dHairGroup = new THREE.Group();
    dHairGroup.name = `${prefix}_DressUpdoCrownGroup`;
    const dHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(mats.hairDark));
    dHairCap.scale.set(0.178, 0.120, 0.180);
    dHairCap.position.set(0, 0.084, -0.024);
    dHairGroup.add(dHairCap);
    const dBun = new THREE.Mesh(track(new THREE.SphereGeometry(0.088, 16, 12)), getMat(mats.hairDark));
    dBun.position.set(0, 0.06, -0.185);
    dHairGroup.add(dBun);

    const dCrownBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.168, 0.011, 10, 28, Math.PI * 0.96)), getMat(gold));
    dCrownBand.rotation.set(Math.PI / 2 - 0.16, 0, Math.PI * 0.02);
    dCrownBand.position.set(0, 0.142, 0.005);
    dHairGroup.add(dCrownBand);

    for (let pi = -4; pi <= 4; pi++) {
      const ang = (pi / 4) * 0.92;
      const px = Math.sin(ang) * 0.158;
      const pz = Math.cos(ang) * 0.158;
      const flower = new THREE.Mesh(track(new THREE.SphereGeometry(0.015, 8, 8)), getMat(pi % 2 === 0 ? gold : pearl));
      flower.position.set(px, 0.162 + (4 - Math.abs(pi)) * 0.005, pz);
      dHairGroup.add(flower);
    }
    for (const s of [-1, 1]) {
      const drop = new THREE.Mesh(
        track(createCurvedTubeGeometry([[s * 0.162, 0.085, 0.03], [s * 0.174, 0.015, 0.02], [s * 0.172, -0.045, 0.02]], 0.008, 0.006)),
        getMat(pearl),
      );
      dHairGroup.add(drop);
    }
    attachLocal(dHairGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markGown(dHairGroup);

    // 1B. Deep Pine Filigree Sleeveless Bodice + Embroidered Criss-Cross X Chest Bands + Keyhole Cutout
    for (const s of [-1, 1]) {
      // Sculpted pine filigree bust/side bodice wings framing central keyhole skin strip cleanly
      const bodiceSide = armorPlate(
        `${prefix}_DressBodiceWing_${s}`,
        s * 0.118,
        -0.115,
        1.52,
        0.165,
        0.135,
        0.34,
        0.020,
        filigree,
        'chest',
        [0, s * 0.35, 0],
      );
      bodiceSide.userData.partHeight = 1.54;
      markGown(bodiceSide);

      // Embroidered emerald criss-cross X chest bands (anchored cleanly below neck z<=1.75!)
      const xBand = tube(
        `${prefix}_DressCrissCrossBand_${s}`,
        [
          [s * 0.088, -0.145, 1.745],
          [0, -0.198, 1.665],
          [s * -0.115, -0.195, 1.505],
          [s * -0.155, -0.145, 1.385],
        ],
        0.024,
        0.020,
        filigree,
        'chest',
      );
      xBand.userData.partHeight = 1.62;
      markGown(xBand);

      // Forest-emerald shoulder filigree petals + pearl accents
      const shoulderCoral = armorPlate(`${prefix}_DressShoulderCoral_${s}`, s * 0.205, -0.02, 1.715, 0.115, 0.135, 0.075, 0.014, filigree, 'chest');
      shoulderCoral.userData.partHeight = 1.68;
      markGown(shoulderCoral);

      const pearlCluster = uv(`${prefix}_DressChestPearl_${s}`, s * 0.095, -0.192, 1.55, 0.015, 0.012, 0.015, pearl, 'chest', 8, 8);
      pearlCluster.userData.partHeight = 1.55;
      markGown(pearlCluster);

      // Sweeping Forest-Emerald Chiffon Draped Arm-Swag & Floor Train
      const armDrape = drapedCloth(
        `${prefix}_DressChiffonDrape_${s}`,
        s * 0.255,
        0.01,
        1.71,
        0.095,
        0.245,
        1.48,
        s < 0 ? -Math.PI * 0.72 : Math.PI * 0.18,
        Math.PI * 0.54,
        8,
        0.020,
        0.08,
        chiffon,
        'chest',
        [0, 0, s * 0.06],
      );
      armDrape.userData.partHeight = 1.58;
      armDrape.userData.clothSway = 'side';
      capePanels.push(armDrape);
      markGown(armDrape);
    }

    // Back bodice panel closing upper back cleanly
    const backBodice = armorPlate(`${prefix}_DressBackBodice`, 0, 0.105, 1.52, 0.275, 0.075, 0.34, 0.018, filigree, 'chest');
    backBodice.userData.partHeight = 1.54;
    markGown(backBodice);

    // Waist filigree corset framing bottom of keyhole + subtle gold-emerald center jewel
    const waistJoin = armorPlate(`${prefix}_DressWaistJoin`, 0, -0.145, 1.24, 0.265, 0.075, 0.16, 0.018, filigree, 'spine');
    waistJoin.userData.partHeight = 1.26;
    markGown(waistJoin);
    const dressGem = uv(`${prefix}_DressCenterPearl`, 0, -0.195, 1.33, 0.020, 0.012, 0.022, gold, 'chest', 10, 8);
    dressGem.userData.partHeight = 1.36;
    markGown(dressGem);
    frontChestArmor.push(dressGem);

    // 1C. Full-Length Pine-Emerald Pleated Maxi Gown + Emerald Slippers
    const dSkirtGroup = new THREE.Group();
    dSkirtGroup.name = `${prefix}_DressPineGownGroup`;
    const dGownGeo = track(createDrapedSkirtArcGeometry(0.236 * scaleBulk, 0.53 * scaleBulk, 1.04, 0, Math.PI * 2, 36, 14, 10, 0.032, 0.06));
    const dGownMesh = new THREE.Mesh(dGownGeo, getMat(pineSilk));
    const dPeplumGeo = track(createDrapedSkirtArcGeometry(0.242 * scaleBulk, 0.34 * scaleBulk, 0.38, 0, Math.PI * 2, 32, 8, 8, 0.022, 0.16));
    const dPeplumMesh = new THREE.Mesh(dPeplumGeo, getMat(filigree));
    dSkirtGroup.add(dGownMesh, dPeplumMesh);
    attachLocal(dSkirtGroup, 'pelvis', bVec(0, 0, 1.14), undefined, 0.86);
    dSkirtGroup.userData.clothSway = 'side';
    capePanels.push(dSkirtGroup);
    markGown(dSkirtGroup);

    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const footBone = side === 'L' ? 'footL' : 'footR';
      const slipper = cube(`${prefix}_${side}_DressSlipper`, x, -0.055, 0.125, 0.155, 0.23, 0.105, pineSilk, 0.032, footBone);
      slipper.userData.partHeight = 0.24;
      markGown(slipper);
    }

    // -------------------------------------------------------------------------
    // FORM 2: ALENA WARRIOR ARMOR (markWarrior — images__11__f7805945.jpeg)
    // -------------------------------------------------------------------------
    // 2A. Voluminous Wavy Golden-Brown Hair + Sculpted Silver Sea-Shell Diadem Crown with Emerald Cabochon
    const wHeadGroup = new THREE.Group();
    wHeadGroup.name = `${prefix}_WarriorHairAndShellCrown`;
    const wHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(mats.hairBrown));
    wHairCap.scale.set(0.184, 0.124, 0.184);
    wHairCap.position.set(0, 0.086, -0.028);
    wHeadGroup.add(wHairCap);
    for (const s of [-1, 1]) {
      const partB = new THREE.Mesh(track(new THREE.SphereGeometry(1, 14, 10)), getMat(mats.hairBrown));
      partB.scale.set(0.095, 0.068, 0.096);
      partB.position.set(s * 0.068, 0.125, 0.042);
      wHeadGroup.add(partB);

      // Voluminous wavy chestnut curls tumbling generously over shoulders & back
      const waveLock = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.04, 0.15, 0.095],
              [s * 0.162, 0.08, 0.072],
              [s * 0.205, -0.09, 0.020],
              [s * 0.228, -0.32, -0.025],
              [s * 0.208, -0.54, -0.045],
            ],
            0.038,
            0.022,
          ),
        ),
        getMat(mats.hairBrown),
      );
      wHeadGroup.add(waveLock);
    }
    const wBackWaves = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.174, 0.285, 0.64, -Math.PI * 0.45, Math.PI * 0.90, 24, 10, 8, 0.024, 0.10)),
      getMat(mats.hairBrown),
    );
    wBackWaves.position.set(0, 0.065, -0.034);
    wHeadGroup.add(wBackWaves);

    // Sculpted Brushed-Silver Winged Sea-Shell Diadem sitting cleanly in FRONT of hairline (zero hair clipping!)
    const wCircletBand = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [-0.174, -0.005, 0.015],
            [-0.156, 0.062, 0.098],
            [-0.082, 0.096, 0.162],
            [0, 0.082, 0.180],
            [0.082, 0.096, 0.162],
            [0.156, 0.062, 0.098],
            [0.174, -0.005, 0.015],
          ],
          0.018,
          0.018,
        ),
      ),
      getMat(silver),
    );
    wHeadGroup.add(wCircletBand);

    // Center flared 5-ray sea-shell crest fan + glowing faceted emerald cabochon
    for (let fi = -2; fi <= 2; fi++) {
      const fAng = fi * 0.26;
      const fanRay = new THREE.Mesh(
        track(
          createDiamondBladeGeometry(
            new THREE.Vector3(Math.sin(fAng) * 0.032, 0.082, 0.172),
            new THREE.Vector3(Math.sin(fAng) * 0.095, 0.175 - Math.abs(fi) * 0.018, 0.145 - Math.abs(fi) * 0.012),
            0.026,
            0.010,
          ),
        ),
        getMat(silver),
      );
      wHeadGroup.add(fanRay);
    }
    for (const s of [-1, 1]) {
      const templeFin = new THREE.Mesh(
        track(
          createDiamondBladeGeometry(
            new THREE.Vector3(s * 0.148, 0.072, 0.105),
            new THREE.Vector3(s * 0.188, 0.165, 0.045),
            0.036,
            0.012,
          ),
        ),
        getMat(silver),
      );
      wHeadGroup.add(templeFin);

      const cheekWing = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.168, 0.055, 0.055],
              [s * 0.176, -0.022, 0.035],
              [s * 0.160, -0.095, 0.036],
            ],
            0.018,
            0.009,
          ),
        ),
        getMat(silver),
      );
      wHeadGroup.add(cheekWing);
    }
    const wCrownGem = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 12, 10)), getMat(emeraldGem));
    wCrownGem.scale.set(0.82, 1.18, 0.58);
    wCrownGem.position.set(0, 0.096, 0.188);
    wHeadGroup.add(wCrownGem);

    attachLocal(wHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markWarrior(wHeadGroup);

    // 2B. Sweetheart-Neckline Emerald Scale Crop Cuirass + Silver Princess Seams + Asymmetric 3-Tier Silver Wave Pauldron
    const wCuirassGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.095],
          [0.208 * scaleBulk, -0.088],
          [0.224 * scaleBulk, 0.045],
          [chestW * 0.99, 0.175],
          [0.155 * scaleBulk, 0.225],
          [0.01, 0.235],
        ],
        28,
      ),
    );
    wCuirassGeo.scale(1.10, 1.0, depthScale * 1.04);
    const wCuirass = new THREE.Mesh(wCuirassGeo, getMat(emeraldArmor));
    wCuirass.name = `${prefix}_WarriorEmeraldCuirass`;
    attachLocal(wCuirass, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
    markWarrior(wCuirass);
    frontChestArmor.push(wCuirass);

    // Silver-piped lower rib rim + sweetheart neckline piping & vertical sculpted silver corset ribs (bare midriff z < 1.38!)
    const wRibTrim = torus(`${prefix}_WarriorRibSilverRim`, 0, 0, 1.39, 0.198 * scaleBulk, 0.012, silver, [Math.PI / 2, 0, 0], 'chest');
    wRibTrim.scale.set(1.08, 0.74, 1.0);
    wRibTrim.userData.partHeight = 1.40;
    markWarrior(wRibTrim);

    for (const s of [-1, 1]) {
      // Sculpted silver princess-seam rib arc & neckline shell piping
      const princessSeam = tube(
        `${prefix}_WarriorPrincessSeam_${s}`,
        [
          [s * 0.095, -0.202, 1.59],
          [s * 0.098, -0.208, 1.48],
          [s * 0.092, -0.192, 1.39],
        ],
        0.010,
        0.009,
        silver,
        'chest',
      );
      princessSeam.userData.partHeight = 1.48;
      markWarrior(princessSeam);

      const cupArch = tube(
        `${prefix}_WarriorCupArch_${s}`,
        [
          [0, -0.202, 1.53],
          [s * 0.092, -0.205, 1.61],
          [s * 0.185, -0.145, 1.63],
        ],
        0.012,
        0.010,
        silver,
        'chest',
      );
      cupArch.userData.partHeight = 1.56;
      markWarrior(cupArch);
    }

    // Asymmetric Sculpted 3-Tier Silver Wave Pauldron on Right Shoulder (+X, upperArmR) sweeping across upper chest
    const wPauldronGroup = new THREE.Group();
    wPauldronGroup.name = `${prefix}_WarriorSilverWavePauldron`;
    for (let pi = 0; pi < 3; pi++) {
      const wavePlate = new THREE.Mesh(
        track(createArmorPlateGeometry(0.165 - pi * 0.018, 0.155 - pi * 0.015, 0.056, 0.028, 0.008)),
        getMat(silver),
      );
      wavePlate.position.set(0.045 + pi * 0.012, 0.075 - pi * 0.046, 0);
      wavePlate.rotation.z = -0.34 - pi * 0.14;
      wPauldronGroup.add(wavePlate);
    }
    attachLocal(wPauldronGroup, 'upperArmR', bVec(0.43, 0, 1.66), undefined, 1.66);
    markWarrior(wPauldronGroup);

    // Sweeping brushed-silver wave strap curving from right shoulder across upper chest to center bust shell crest
    const wSilverWaveStrap = tube(
      `${prefix}_WarriorSilverWaveCrest`,
      [
        [0.34, 0.0, 1.71],
        [0.24, -0.09, 1.74],
        [0.10, -0.185, 1.65],
        [0.0, -0.208, 1.54],
      ],
      0.032,
      0.020,
      silver,
      'chest',
    );
    wSilverWaveStrap.userData.partHeight = 1.62;
    markWarrior(wSilverWaveStrap);
    frontChestArmor.push(wSilverWaveStrap);

    // Sculpted silver center-chest shell crest (clean center anchor, zero lopsided bust blob!)
    const wChestShell = uv(`${prefix}_WarriorSilverShellCrest`, 0, -0.214, 1.535, 0.046, 0.018, 0.052, silver, 'chest', 14, 12);
    wChestShell.userData.partHeight = 1.54;
    markWarrior(wChestShell);
    frontChestArmor.push(wChestShell);

    // Dark leather bicep strap + dark pine-emerald strapped gauntlets with silver knuckle plates
    const bicepBand = torus(`${prefix}_R_WarriorBicepBand`, 0.43, 0, 1.48, armR * 1.04 * scaleBulk, 0.012, black, [Math.PI / 2, 0, 0], 'upperArmR');
    bicepBand.userData.partHeight = 1.48;
    markWarrior(bicepBand);

    const wBracerGeo = track(
      createLatheLimbGeometry([
        [armR * 1.06 * scaleBulk, -0.105],
        [armR * 1.15 * scaleBulk, 0.0],
        [armR * 1.12 * scaleBulk, 0.095],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const bracer = new THREE.Mesh(wBracerGeo, getMat(emeraldArmor));
      attachLocal(bracer, faBone, bVec(x, 0, 1.20), undefined, 1.20);
      markWarrior(bracer);

      for (const zStrap of [1.15, 1.24]) {
        const strapRing = torus(`${prefix}_${side}_BracerStrap_${zStrap}`, x, 0, zStrap, armR * 1.14 * scaleBulk, 0.008, black, [Math.PI / 2, 0, 0], faBone);
        strapRing.userData.partHeight = 1.20;
        markWarrior(strapRing);
      }

      const cuffSilver = torus(`${prefix}_${side}_WarriorBracerTrim`, x, 0, 1.12, armR * 1.12 * scaleBulk, 0.011, silver, [Math.PI / 2, 0, 0], faBone);
      cuffSilver.userData.partHeight = 1.14;
      markWarrior(cuffSilver);

      const knucklePlate = armorPlate(
        `${prefix}_${side}_KnuckleGuard`,
        x + sxSign * 0.03,
        -0.02,
        1.04,
        0.042,
        0.048,
        0.042,
        0.010,
        silver,
        haBone,
      );
      knucklePlate.userData.partHeight = 1.05;
      markWarrior(knucklePlate);
    }

    // 2C. Double-Banded Silver V-Belt, Amber-Pearl Hip Charm, Full Sea-Mesh & Chiffon Skirt, Silver-Piped Tabard & Greaves
    const wBeltGroup = new THREE.Group();
    wBeltGroup.name = `${prefix}_WarriorSilverSeaBelt`;
    for (const s of [-1, 1]) {
      const bMain = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.052, 0.194],
              [s * 0.132, 0.006, 0.155],
              [s * 0.226, 0.034, 0.022],
              [s * 0.184, 0.036, -0.122],
              [0, 0.036, -0.160],
            ],
            0.028,
            0.026,
          ),
        ),
        getMat(emeraldArmor),
      );
      const bSilverRim = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.032, 0.200],
              [s * 0.134, 0.024, 0.160],
              [s * 0.230, 0.052, 0.022],
            ],
            0.010,
            0.010,
          ),
        ),
        getMat(silver),
      );
      const bLowerRim = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0, -0.072, 0.198],
              [s * 0.134, -0.014, 0.158],
              [s * 0.230, 0.014, 0.022],
            ],
            0.009,
            0.009,
          ),
        ),
        getMat(silver),
      );
      const hipRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.034, 0.010, 10, 18)), getMat(silver));
      hipRing.position.set(s * 0.232, 0.032, 0.032);
      hipRing.rotation.y = s * (Math.PI / 2);
      wBeltGroup.add(bMain, bSilverRim, bLowerRim, hipRing);
    }
    const wBuckle = new THREE.Mesh(track(new THREE.TorusGeometry(0.032, 0.011, 10, 20)), getMat(silver));
    wBuckle.position.set(0.052, -0.038, 0.198);
    wBeltGroup.add(wBuckle);

    // Signature dangling amber-gold orb & white-pearl sea charm strands on front-right hip
    const amberOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 12, 10)), getMat(gold));
    amberOrb.position.set(-0.072, -0.115, 0.186);
    for (const pOff of [-0.018, 0.018]) {
      const pearlStrand = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [-0.072 + pOff, -0.055, 0.188],
              [-0.082 + pOff, -0.18, 0.186],
              [-0.088 + pOff, -0.30, 0.182],
            ],
            0.008,
            0.005,
          ),
        ),
        getMat(pearl),
      );
      wBeltGroup.add(pearlStrand);
    }
    wBeltGroup.add(amberOrb);
    attachLocal(wBeltGroup, 'pelvis', bVec(0, 0, 1.15), undefined, 1.12);
    markWarrior(wBeltGroup);

    // Sleek Silver-Piped & Gold-Trimmed Emerald Front Battle Tabard (+Z front-left) with faceted emerald jewel
    const wTabardGroup = new THREE.Group();
    wTabardGroup.name = `${prefix}_WarriorFrontTabardGroup`;
    const wTabardCloth = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.244 * scaleBulk, 0.278 * scaleBulk, 0.62, Math.PI * 0.85, Math.PI * 0.26, 16, 10, 4, 0.012, 0.22)),
      getMat(emeraldArmor),
    );
    const wTabardGem = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 8)), getMat(emeraldGem));
    wTabardGem.scale.set(0.9, 1.2, 0.6);
    wTabardGem.position.set(0.018, -0.44, 0.242);
    for (const edgeOff of [-0.082, 0.082]) {
      const edgePiping = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [0.018 + edgeOff * 0.85, -0.02, 0.220],
              [0.018 + edgeOff, -0.30, 0.232],
              [0.018 + edgeOff * 0.65, -0.58, 0.244],
            ],
            0.009,
            0.008,
          ),
        ),
        getMat(silver),
      );
      wTabardGroup.add(edgePiping);
    }
    const bottomVTrim = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [0.018 - 0.054, -0.58, 0.244],
            [0.018, -0.64, 0.248],
            [0.018 + 0.054, -0.58, 0.244],
          ],
          0.009,
          0.009,
        ),
      ),
      getMat(gold),
    );
    wTabardGroup.add(wTabardCloth, bottomVTrim, wTabardGem);
    attachLocal(wTabardGroup, 'pelvis', bVec(0, 0, 1.13), undefined, 0.88);
    wTabardGroup.userData.clothSway = 'front';
    capePanels.push(wTabardGroup);
    markWarrior(wTabardGroup);

    // Full Sea-Mesh Netting Hip Skirt + Tiered Pleated Forest-Emerald Chiffon Ruffle Underskirt (leaves crisp single thigh slit!)
    const wMeshSkirtGroup = new THREE.Group();
    wMeshSkirtGroup.name = `${prefix}_WarriorSeaMeshSkirtGroup`;
    const wRuffleMesh = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.236 * scaleBulk, 0.455 * scaleBulk, 0.78, -Math.PI * 0.68, Math.PI * 1.56, 32, 12, 18, 0.028, 0.12)),
      getMat(chiffon),
    );
    const wNettingMesh = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.244 * scaleBulk, 0.425 * scaleBulk, 0.62, -Math.PI * 0.68, Math.PI * 1.56, 30, 10, 8, 0.022, 0.10)),
      getMat(seaMesh),
    );
    wMeshSkirtGroup.add(wRuffleMesh, wNettingMesh);
    attachLocal(wMeshSkirtGroup, 'pelvis', bVec(0, 0, 1.13), undefined, 0.86);
    wMeshSkirtGroup.userData.clothSway = 'side';
    capePanels.push(wMeshSkirtGroup);
    markWarrior(wMeshSkirtGroup);

    // Pine-Emerald War-Shorts + Dark Emerald & Silver-Rimmed Warrior Greaves/Boots
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';

      const wShorts = uv(`${prefix}_${side}_WarriorShorts`, x, 0, 0.955, 0.145 * scaleBulk, 0.145 * scaleBulk, 0.135, pineSilk, thighBone, 16, 12);
      wShorts.userData.partHeight = 0.94;
      markWarrior(wShorts);

      const greaveGeo = track(
        createLatheLimbGeometry([
          [0.096 * scaleBulk, -0.19],
          [0.118 * scaleBulk, 0.02],
          [0.114 * scaleBulk, 0.155],
        ]),
      );
      const greave = new THREE.Mesh(greaveGeo, getMat(emeraldArmor));
      attachLocal(greave, shinBone, bVec(x, 0, 0.44), undefined, 0.44);
      markWarrior(greave);

      const shinSilverRidge = armorPlate(`${prefix}_${side}_WarriorShinRidge`, x, -0.115, 0.44, 0.036, 0.024, 0.28, 0.010, silver, shinBone);
      shinSilverRidge.userData.partHeight = 0.44;
      markWarrior(shinSilverRidge);

      const kneeRim = torus(`${prefix}_${side}_WarriorBootRim`, x, 0, 0.59, 0.116 * scaleBulk, 0.012, silver, [Math.PI / 2, 0, 0], shinBone);
      kneeRim.userData.partHeight = 0.54;
      markWarrior(kneeRim);

      const bootFoot = cube(`${prefix}_${side}_WarriorBootFoot`, x, -0.055, 0.125, 0.162, 0.24, 0.108, emeraldArmor, 0.032, footBone);
      bootFoot.userData.partHeight = 0.24;
      markWarrior(bootFoot);

      const bootToe = uv(`${prefix}_${side}_WarriorBootToe`, x, -0.142, 0.12, 0.070, 0.068, 0.044, silver, footBone, 12, 8);
      bootToe.userData.partHeight = 0.24;
      markWarrior(bootToe);
    }
  };

  // =========================================================================
  // CASSIOPEA: First Queen & Seer of Encantadia (images__14__bf2bc62e.jpeg)
  // - Diwata pointed ears & flowing chestnut-brown hair + gold tiara with forehead amber drop gem & turquoise studs
  // - 100% BARE and unobstructed neck
  // - Pleated royal blue crop bustier + Egyptian/Diwata winged pectoral collar with turquoise, red, and blue enamels
  // - Segmented gold fluted rib girdle with circular sun medallions and boss studs + BARE MIDRIFF
  // - Winged gold hip belt with turquoise/red enamel feather side tassets + Royal blue velvet shorts
  // - Hanging royal blue front tabard loincloth with cream/silver border
  // - Segmented gold pauldrons + Floor-length oatmeal linen cape streamers (added to capePanels)
  // - Gold bicep bands & heavy ornate gold gauntlets
  // - Bare thighs + Winged gold knee-cops + Tall cream-and-gold gladiator boots with organic swirling vine scrollwork
  // - Transformation support: Gown mode adds full royal blue Diwata skirt panel + floating Mata Halo;
  //   Warrior mode displays the full combat shorts & gladiator boots silhouette!
  // =========================================================================
  // =========================================================================
  // CASSIOPEA: First Queen & Seer of Encantadia (images__14__bf2bc62e.jpeg)
  // - Diwata pointed ears & flowing chestnut-brown hair + gold tiara with forehead amber drop gem & turquoise studs
  // - 100% BARE and unobstructed neck
  // - Pleated royal blue crop bustier + Egyptian/Diwata winged pectoral collar with turquoise, red, and blue enamels
  // - Segmented gold fluted rib girdle with circular sun medallions and boss studs + BARE MIDRIFF
  // - Winged gold hip belt with turquoise/red enamel feather side tassets + Royal blue velvet shorts
  // - Hanging royal blue front tabard loincloth with cream/silver border
  // - Segmented gold pauldrons + Floor-length oatmeal linen cape streamers (added to capePanels)
  // - Gold bicep bands & heavy ornate gold gauntlets
  // - Bare thighs + Winged gold knee-cops + Tall cream-and-gold gladiator boots with organic swirling vine scrollwork
  // - Transformation support: Gown mode adds full royal blue Diwata skirt panel + floating Mata Halo;
  //   Warrior mode displays the full combat shorts & gladiator boots silhouette!
  // =========================================================================
  const buildCassiopeaCostume = () => {
    const prefix = 'CASSIOPEA';
    const skin = mats.skin;
    const hairBrown = mats.hairBrown;
    const blueSilk = mats.cassiopeaBlueSilk;
    const goldArmor = mats.cassiopeaGoldArmor;
    const sheerCape = mats.cassiopeaSheerCape;
    const enamelTurquoise = mats.cassiopeaEnamelTurquoise;
    const enamelRed = mats.cassiopeaEnamelRed;
    const gladiatorCream = mats.cassiopeaGladiatorCream;
    const gold = mats.gold;
    const scaleBulk = 0.91;
    const waistW = 0.150 * scaleBulk;
    const chestW = 0.248 * scaleBulk;
    const depthScale = 0.71;

    // 1. Anatomical Skin Core: Torso, Bare Midriff & Bare Neck
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.208 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.218 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.165 * scaleBulk, 0.31],
          [0.096, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.188 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.178 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Completely unobstructed human neck (zero neck chokers!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.086, -0.08],
          [0.080, 0.02],
          [0.082, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    // 2. Head, Face & Dedicated Head Group (Tiara, Gem & Diwata Pointed Ears)
    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // Flowing chestnut brown hair
    addFlowingHair(prefix, hairBrown, 1.54);

    // Dedicated Cassiopea Head Group (Brow Tiara, Center Drop Gem, Turquoise Studs & Diwata Ears)
    const cHeadGroup = new THREE.Group();
    cHeadGroup.name = `${prefix}_HeadAdornmentsGroup`;

    // Diwata Pointed Royal Ears (curving upward and back past hairline)
    for (const s of [-1, 1]) {
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * (headW + 0.004), 0.008, 0.015),
        new THREE.Vector3(s * (headW + 0.038), 0.024, -0.015),
        new THREE.Vector3(s * (headW + 0.076), 0.054, -0.045),
        new THREE.Vector3(s * (headW + 0.112), 0.088, -0.075),
      ]);
      const earGeo = track(new THREE.TubeGeometry(earCurve, 16, 0.014, 8, false));
      earGeo.scale(1.0, 0.48, 1.0);
      const earMesh = new THREE.Mesh(earGeo, getMat(skin));
      cHeadGroup.add(earMesh);
    }

    // Ornate Diwata Brow Tiara (curving right across forehead)
    const browTiara = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [-0.155, 0.02, 0.04],
            [-0.138, 0.04, 0.115],
            [-0.072, 0.05, 0.168],
            [0, 0.052, 0.178],
            [0.072, 0.05, 0.168],
            [0.138, 0.04, 0.115],
            [0.155, 0.02, 0.04],
          ],
          0.012,
          0.012,
        ),
      ),
      getMat(goldArmor),
    );
    cHeadGroup.add(browTiara);

    // Center forehead drop jewel (amber-ruby teardrop cone pointing downward)
    const dropGem = new THREE.Mesh(track(new THREE.ConeGeometry(0.016, 0.042, 8)), getMat(enamelRed));
    dropGem.rotation.x = Math.PI;
    dropGem.position.set(0, 0.024, 0.180);
    cHeadGroup.add(dropGem);

    // Turquoise gem studs along the tiara band
    for (const tx of [-0.10, -0.05, 0.05, 0.10]) {
      const tStud = new THREE.Mesh(track(new THREE.SphereGeometry(0.010, 8, 6)), getMat(enamelTurquoise));
      tStud.position.set(tx, 0.042, 0.172);
      cHeadGroup.add(tStud);
    }
    attachLocal(cHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);

    // 3. Limbs & Sculpted Hands
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, goldArmor, haBone, false);

      // Upper arm bicep band: Gold with red enamel panel
      torus(`${prefix}_${side}_BicepBand`, x, 0, 1.56, armR * 1.02 * scaleBulk, 0.012, goldArmor, [Math.PI / 2, 0, 0], uaBone);
      uv(`${prefix}_${side}_BicepRedGem`, x + sxSign * 0.078, -0.01, 1.56, 0.012, 0.016, 0.014, enamelRed, uaBone, 10, 8);

      // Heavy ornate gold gauntlets with sculpted filigree ribs
      const gauntletGeo = track(
        createLatheLimbGeometry([
          [armR * 1.10 * scaleBulk, -0.14],
          [armR * 1.15 * scaleBulk, 0.0],
          [armR * 1.12 * scaleBulk, 0.12],
        ]),
      );
      const gauntletMesh = new THREE.Mesh(gauntletGeo, getMat(goldArmor));
      attachLocal(gauntletMesh, faBone, bVec(x, 0, 1.22));
      for (const ribY of [-0.08, 0.0, 0.08]) {
        torus(`${prefix}_${side}_GauntletRib_${ribY}`, x, 0, 1.22 + ribY, armR * 1.16 * scaleBulk, 0.007, goldArmor, [Math.PI / 2, 0, 0], faBone);
      }
    }

    // Bare Thighs & Shins Base
    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const sxSign = side === 'L' ? -1 : 1;

      // Bare Thigh
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));

      // Winged Gold Knee-Cop Armor
      armorPlate(
        `${prefix}_${side}_KneeCop`,
        x,
        -0.142,
        0.69,
        0.135,
        0.115,
        0.125,
        0.052,
        goldArmor,
        thighBone,
      );
      uv(`${prefix}_${side}_KneeTurquoise`, x, -0.154, 0.69, 0.014, 0.014, 0.014, enamelTurquoise, thighBone, 10, 8);

      // Tall Cream Gladiator Boots (cream leather shaft with swirling gold vines)
      const bootGeo = track(
        createLatheLimbGeometry([
          [0.092 * scaleBulk, -0.20],
          [0.114 * scaleBulk, 0.03],
          [0.108 * scaleBulk, 0.18],
        ]),
      );
      const bootMesh = new THREE.Mesh(bootGeo, getMat(gladiatorCream));
      attachLocal(bootMesh, shinBone, bVec(x, 0, 0.48));

      // Organic Swirling Gold Vine Scrollwork climbing up the shins
      for (const [vIdx, vineZ] of [0.36, 0.44, 0.52, 0.60].entries()) {
        const vRadius = (0.112 + (vIdx % 2) * 0.008) * scaleBulk;
        torus(
          `${prefix}_${side}_Vine_${vIdx}`,
          x,
          0,
          vineZ,
          vRadius,
          0.008,
          goldArmor,
          [Math.PI / 2 + 0.15 * sxSign, 0.12 * (vIdx % 2 ? 1 : -1), 0],
          shinBone,
        );
      }

      // Gold pointed toe cap & heel guard
      cube(`${prefix}_${side}_ToeCap`, x, -0.11, 0.12, 0.105, 0.13, 0.065, goldArmor, 0.015, shinBone);
    }

    // 4. Winged Egyptian/Diwata Pectoral Collar (images__14__bf2bc62e.jpeg)
    // Sits gracefully on the upper chest below the bare neck
    const collarFrame = armorPlate(
      `${prefix}_PectoralCollarFrame`,
      0,
      -0.165,
      1.63,
      0.38,
      0.30,
      0.13,
      0.045,
      goldArmor,
      'chest',
      [0.18, 0, 0],
    );
    frontChestArmor.push(collarFrame);

    // Multi-color enameled feather wings inlaid across the pectoral plate
    for (const s of [-1, 1]) {
      // Turquoise wing bands
      tube(
        `${prefix}_PectoralTurq_${s}`,
        [
          [s * 0.04, -0.168, 1.66],
          [s * 0.11, -0.158, 1.65],
          [s * 0.17, -0.138, 1.63],
        ],
        0.012,
        0.006,
        enamelTurquoise,
        'chest',
      );
      // Red enamel feather accents
      tube(
        `${prefix}_PectoralRed_${s}`,
        [
          [s * 0.045, -0.172, 1.63],
          [s * 0.10, -0.164, 1.62],
          [s * 0.155, -0.146, 1.60],
        ],
        0.010,
        0.005,
        enamelRed,
        'chest',
      );
    }
    // Central golden Eye of Mata cartouche medallion on collar
    uv(`${prefix}_CollarMedallion`, 0, -0.184, 1.63, 0.038, 0.028, 0.018, goldArmor, 'chest', 14, 10);
    uv(`${prefix}_CollarEyePupil`, 0, -0.188, 1.63, 0.016, 0.016, 0.016, enamelTurquoise, 'chest', 10, 8);

    // 5. Pleated Royal Blue Crop Bustier
    const bustierGeo = track(
      createLatheLimbGeometry(
        [
          [0.182 * scaleBulk, -0.06],
          [0.218 * scaleBulk, 0.08],
          [chestW * 1.02, 0.22],
          [0.165 * scaleBulk, 0.30],
        ],
        28,
      ),
    );
    bustierGeo.scale(1.12, 1.0, depthScale);
    const bustierMesh = new THREE.Mesh(bustierGeo, getMat(blueSilk));
    attachLocal(bustierMesh, 'chest', bVec(0, 0, 1.48));
    frontChestArmor.push(bustierMesh);

    // Sweetheart bustier gold border cords
    for (const s of [-1, 1]) {
      tube(
        `${prefix}_BustierRim_${s}`,
        [
          [0, -0.182, 1.54],
          [s * 0.08, -0.212, 1.57],
          [s * 0.16, -0.182, 1.56],
        ],
        0.008,
        0.006,
        goldArmor,
        'chest',
      );
    }

    // 6. Fluted Gold Rib Girdle (under bust, leaving midriff below completely bare!)
    const ribGirdle = armorPlate(
      `${prefix}_GoldRibGirdle`,
      0,
      -0.162,
      1.38,
      0.33,
      0.30,
      0.09,
      0.038,
      goldArmor,
      'chest',
      [0.10, 0, 0],
    );
    frontChestArmor.push(ribGirdle);
    // Concentric gold sun-disc boss studs on rib girdle
    for (const gx of [-0.09, 0, 0.09]) {
      torus(`${prefix}_GirdleDisc_${gx}`, gx, -0.170, 1.38, 0.024, 0.005, goldArmor, [0, 0, 0], 'chest');
    }

    // 7. Winged Gold Hip Belt (with turquoise and red enamel feathers spreading across hips)
    torus(`${prefix}_HipBeltBand`, 0, -0.01, 1.15, 0.226 * scaleBulk, 0.026, goldArmor, [Math.PI / 2, 0, 0], 'pelvis');
    uv(`${prefix}_BeltSunMedallion`, 0, -0.228, 1.15, 0.042, 0.034, 0.020, goldArmor, 'pelvis', 14, 10);
    uv(`${prefix}_BeltEyeTurq`, 0, -0.234, 1.15, 0.018, 0.018, 0.018, enamelTurquoise, 'pelvis', 10, 8);

    // Winged side tassets flaring over the hips
    for (const s of [-1, 1]) {
      armorPlate(
        `${prefix}_HipWing_${s}`,
        s * 0.175 * scaleBulk,
        -0.05,
        1.12,
        0.18,
        0.12,
        0.12,
        0.035,
        goldArmor,
        'pelvis',
        [0, 0, s * -0.25],
      );

      tube(
        `${prefix}_BeltWingTurq_${s}`,
        [
          [s * 0.08, -0.20, 1.14],
          [s * 0.16, -0.14, 1.12],
          [s * 0.22, -0.06, 1.09],
        ],
        0.011,
        0.005,
        enamelTurquoise,
        'pelvis',
      );
      tube(
        `${prefix}_BeltWingRed_${s}`,
        [
          [s * 0.07, -0.19, 1.12],
          [s * 0.15, -0.13, 1.10],
          [s * 0.20, -0.05, 1.07],
        ],
        0.009,
        0.005,
        enamelRed,
        'pelvis',
      );
    }

    // 8. Royal Blue Velvet Shorts & Hanging Front Tabard Loincloth
    const shortsGeo = track(
      createLatheLimbGeometry(
        [
          [0.188 * scaleBulk, -0.20],
          [0.218 * scaleBulk, -0.02],
          [0.228 * scaleBulk, 0.10],
        ],
        24,
      ),
    );
    shortsGeo.scale(1.12, 1.0, depthScale * 1.05);
    const shortsMesh = new THREE.Mesh(shortsGeo, getMat(blueSilk));
    attachLocal(shortsMesh, 'pelvis', bVec(0, 0, 1.14));

    // Hanging front tabard loincloth (royal blue with pale silver/cream border)
    armorPlate(`${prefix}_TabardMesh`, 0, -0.195, 0.88, 0.16, 0.14, 0.46, 0.02, blueSilk, 'pelvis');
    // Silver/cream border along front tabard
    for (const s of [-1, 1]) {
      rod(
        `${prefix}_TabardBorder_${s}`,
        [s * 0.078, -0.198, 1.11],
        [s * 0.078, -0.198, 0.65],
        0.006,
        sheerCape,
        'pelvis',
        8,
        0,
      );
    }

    // 9. Segmented Gold Pauldrons & Floor-Length Oatmeal Cape Streamers
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const sxSign = side === 'L' ? -1 : 1;
      const pauldronGroup = new THREE.Group();
      pauldronGroup.name = `${prefix}_${side}_PauldronGroup`;
      const pauldron = new THREE.Mesh(
        track(createArmorPlateGeometry(0.20, 0.18, 0.08, 0.04, 0.014)),
        getMat(goldArmor),
      );
      pauldron.position.set(sxSign * 0.05, 0.08, 0);
      pauldron.rotation.z = sxSign * -0.42;
      pauldronGroup.add(pauldron);
      attachLocal(pauldronGroup, uaBone, bVec(x, 0, 1.66), undefined, 1.66);
    }

    // Long oatmeal/cream linen cape streamers hanging from behind shoulders down to floor!
    for (const [side, sx] of [
      ['L', -0.22],
      ['R', 0.22],
    ] as const) {
      const capeStreamer = drapedCloth(
        `${prefix}_OatmealStreamer_${side}`,
        sx,
        0.10,
        1.66,
        0.13,
        0.28,
        1.42,
        Math.PI * 0.50,
        Math.PI * 0.70,
        10,
        0.022,
        0.14,
        sheerCape,
        'chest',
        [-0.08, 0, 0],
      );
      capePanels.push(capeStreamer);
    }

    // 10. Dual Mode: Gown form adds full royal blue Diwata skirt panel; Warrior mode displays shorts
    const gownSkirt = drapedCloth(
      `${prefix}_DiwataGownSkirt`,
      0,
      0,
      1.14,
      0.24 * scaleBulk,
      0.52 * scaleBulk,
      0.96,
      0,
      Math.PI * 2,
      24,
      0.03,
      0.10,
      blueSilk,
      'pelvis',
    );
    capePanels.push(gownSkirt);
    markGown(gownSkirt);

    const mHalo = torus(`${prefix}_MataHalo`, 0, 0.12, 2.28, 0.34, 0.018, gold, [Math.PI / 2, 0, 0], 'head');
    markGown(mHalo);
    rotatingHalos.push({ mesh: mHalo, speed: 1.4, axis: 'z' });
  };

  // =========================================================================
  // AVRIA: Empress of Etheria Dual Costume Builder
  // - Gown Form (markGown — Avria20167_7eb08222.webp):
  //   Long dark wavy hair + dark amethyst beaded chain circlet with hanging drops +
  //   Deep plum lipstick + 100% BARE throat with dark cabochon brooch nestled at sternum +
  //   Sleeveless midnight velvet / dark plum V-neck gown + antique bronze interlocking ring belt with flared peplum +
  //   Flowing midnight velvet floor-length gown skirt + dark leather/bronze wristbands
  // - Warrior Armor Form (markWarrior — images__15__115aeb2a.jpeg):
  //   Iconic metallic magenta/royal purple crescent battle helmet with high crescent wings & gold crest +
  //   Strawberry blonde / auburn wavy hair flowing beneath helm + 100% BARE scoop neckline +
  //   Metallic magenta cuirass with sculpted fluted antique gold wave ribs down bust & sternum +
  //   Tiered metallic magenta shell pauldrons with gold fluted ribs + heavy Etherian warrior gauntlets +
  //   Dark battle kilt with metallic magenta hip tassets edged in gold + magenta/gold greaves and sabatons +
  //   Flowing battle cape
  // =========================================================================
  const buildAvriaCostume = () => {
    const prefix = 'AVRIA';
    const skin = mats.skin;
    const silk = mats.avriaImperialSilk;
    const armor = mats.avriaImperialArmor;
    const avGold = mats.avriaGold;
    const avGem = mats.avriaGem;
    const hairDark = mats.hairDark;
    const hairAuburn = mats.avriaHairAuburn;
    const black = mats.black;
    const leather = mats.leather;
    const scaleBulk = 0.92;
    const waistW = 0.150 * scaleBulk;
    const chestW = 0.250 * scaleBulk;
    const depthScale = 0.72;

    // 1. Anatomical Skin Core: Torso & 100% Bare Neck
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.21 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.22 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.168 * scaleBulk, 0.31],
          [0.098, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    // Completely unobstructed human neck (zero neck chokers!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.086, -0.08],
          [0.080, 0.02],
          [0.082, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    // 2. Head, Face & Facial Textures
    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // 3. GOWN FORM HEAD GROUP: Dark Hair + Amethyst Beaded Circlet (Avria20167_7eb08222.webp)
    const gHeadGroup = new THREE.Group();
    gHeadGroup.name = `${prefix}_GownHeadGroup`;

    // Swag beaded chains across brow
    const browChain = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [-0.155, 0.02, 0.04],
            [-0.138, 0.04, 0.11],
            [-0.075, 0.05, 0.166],
            [0, 0.045, 0.174],
            [0.075, 0.05, 0.166],
            [0.138, 0.04, 0.11],
            [0.155, 0.02, 0.04],
          ],
          0.009,
          0.009,
        ),
      ),
      getMat(avGold),
    );
    gHeadGroup.add(browChain);

    // Hanging dark amethyst teardrop beads
    for (const bx of [-0.08, -0.04, 0, 0.04, 0.08]) {
      const dropBead = new THREE.Mesh(track(new THREE.SphereGeometry(0.012, 10, 8)), getMat(avGem));
      dropBead.scale.set(0.8, 1.4, 0.8);
      dropBead.position.set(bx, 0.025 - Math.abs(bx) * 0.08, 0.178);
      gHeadGroup.add(dropBead);
    }

    attachLocal(gHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markGown(gHeadGroup);

    // Dark flowing hair for Gown Mode
    const beforeDarkHairCount = bones.head.children.length;
    addFlowingHair(`${prefix}_DarkHair`, hairDark, 1.54);
    for (let i = beforeDarkHairCount; i < bones.head.children.length; i++) {
      markGown(bones.head.children[i]);
    }

    // 4. WARRIOR FORM HEAD GROUP: Iconic Crescent Battle Helmet + Auburn Hair (images__15__115aeb2a.jpeg)
    const wHeadGroup = new THREE.Group();
    wHeadGroup.name = `${prefix}_WarriorHeadGroup`;

    // High arching crescent horns / crown soaring above head in an unmistakable crescent arch
    const crescentCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.14, 0.08),
      new THREE.Vector3(-0.18, 0.22, 0.05),
      new THREE.Vector3(-0.24, 0.32, 0.02),
      new THREE.Vector3(-0.21, 0.42, -0.01),
      new THREE.Vector3(-0.13, 0.47, -0.03),
    ]);
    const crescentCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.14, 0.08),
      new THREE.Vector3(0.18, 0.22, 0.05),
      new THREE.Vector3(0.24, 0.32, 0.02),
      new THREE.Vector3(0.21, 0.42, -0.01),
      new THREE.Vector3(0.13, 0.47, -0.03),
    ]);
    const helmWingL = new THREE.Mesh(track(new THREE.TubeGeometry(crescentCurveL, 24, 0.038, 10, false)), getMat(armor));
    const helmWingR = new THREE.Mesh(track(new THREE.TubeGeometry(crescentCurveR, 24, 0.038, 10, false)), getMat(armor));
    wHeadGroup.add(helmWingL, helmWingR);

    // Crescent central forehead crest with antique gold filigree
    const helmCrest = new THREE.Mesh(
      track(createArmorPlateGeometry(0.12, 0.06, 0.18, 0.025, 0.008)),
      getMat(armor),
    );
    helmCrest.position.set(0, 0.11, 0.155);
    helmCrest.rotation.x = -0.22;
    wHeadGroup.add(helmCrest);

    const goldFiligree = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [0, 0.03, 0.174],
            [0, 0.12, 0.170],
            [0, 0.20, 0.142],
            [0, 0.28, 0.095],
          ],
          0.014,
          0.008,
        ),
      ),
      getMat(avGold),
    );
    wHeadGroup.add(goldFiligree);

    // Scalloped cheek and ear guards framing jawline
    for (const s of [-1, 1]) {
      const cheekCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.152, 0.06, 0.06),
        new THREE.Vector3(s * 0.165, -0.01, 0.10),
        new THREE.Vector3(s * 0.148, -0.07, 0.11),
        new THREE.Vector3(s * 0.118, -0.11, 0.09),
      ]);
      const cheekMesh = new THREE.Mesh(track(new THREE.TubeGeometry(cheekCurve, 16, 0.016, 8, false)), getMat(armor));
      wHeadGroup.add(cheekMesh);

      const cheekGold = new THREE.Mesh(track(new THREE.TubeGeometry(cheekCurve, 16, 0.008, 8, false)), getMat(avGold));
      cheekGold.scale.set(1.04, 1.04, 1.04);
      wHeadGroup.add(cheekGold);
    }

    // Sculpted auburn wavy locks cascading over shoulders in warrior mode
    for (const s of [-1, 1]) {
      const strandCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.12, 0.02, 0.02),
        new THREE.Vector3(s * 0.15, -0.08, 0.06),
        new THREE.Vector3(s * 0.16, -0.20, 0.08),
        new THREE.Vector3(s * 0.13, -0.34, 0.04),
      ]);
      const strand = new THREE.Mesh(track(new THREE.TubeGeometry(strandCurve, 18, 0.022, 8, false)), getMat(hairAuburn));
      wHeadGroup.add(strand);
    }

    attachLocal(wHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markWarrior(wHeadGroup);

    // 5. Limbs & Hands
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, avGold, haBone, false);

      // Gown Form: Dark leather/bronze wristbands
      const gWrist = torus(`${prefix}_${side}_GownWristBand`, x, 0, 1.15, armR * 1.02 * scaleBulk, 0.012, leather, [Math.PI / 2, 0, 0], faBone);
      markGown(gWrist);

      // Warrior Form: Heavy Etherian gauntlets with magenta armor plate & gold knuckle ribs
      const wGauntletGeo = track(
        createLatheLimbGeometry([
          [armR * 1.10 * scaleBulk, -0.14],
          [armR * 1.16 * scaleBulk, 0.0],
          [armR * 1.14 * scaleBulk, 0.12],
        ]),
      );
      const wGauntlet = new THREE.Mesh(wGauntletGeo, getMat(armor));
      attachLocal(wGauntlet, faBone, bVec(x, 0, 1.22));
      markWarrior(wGauntlet);

      const wGauntRib = torus(`${prefix}_${side}_GauntRib`, x, 0, 1.22, armR * 1.18 * scaleBulk, 0.008, avGold, [Math.PI / 2, 0, 0], faBone);
      markWarrior(wGauntRib);

      // Warrior Form: Tiered metallic magenta shell pauldrons
      const pauldronGroup = new THREE.Group();
      pauldronGroup.name = `${prefix}_${side}_WarriorPauldronGroup`;
      const pauldron = new THREE.Mesh(
        track(createArmorPlateGeometry(0.20, 0.18, 0.08, 0.038, 0.012)),
        getMat(armor),
      );
      pauldron.position.set(sxSign * 0.05, 0.08, 0);
      pauldron.rotation.z = sxSign * -0.38;
      pauldronGroup.add(pauldron);
      attachLocal(pauldronGroup, uaBone, bVec(x, 0, 1.66), undefined, 1.66);
      markWarrior(pauldronGroup);

      // Gold fluted ribs on pauldron
      const pauldRib = tube(
        `${prefix}_${side}_PauldRib`,
        [
          [x + sxSign * 0.02, -0.06, 1.69],
          [x + sxSign * 0.08, 0.0, 1.72],
          [x + sxSign * 0.14, 0.06, 1.68],
        ],
        0.010,
        0.006,
        avGold,
        uaBone,
      );
      markWarrior(pauldRib);
    }

    // Bare Thighs & Shins Base
    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.090 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.104 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';

      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48));

      // Warrior Form: Magenta armored greaves & gold sabatons
      markWarrior(
        armorPlate(
          `${prefix}_${side}_Greave`,
          x,
          -0.11,
          0.48,
          0.13,
          0.11,
          0.34,
          0.05,
          armor,
          shinBone,
        ),
      );

      const toeArmor = cube(`${prefix}_${side}_ToeArmor`, x, -0.11, 0.12, 0.10, 0.13, 0.065, armor, 0.015, shinBone);
      markWarrior(toeArmor);
    }

    // 6. GOWN FORM: Sleeveless Midnight Velvet V-Neck Bodice & Sternum Brooch
    const gownBodiceGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.216 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.226 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.170 * scaleBulk, 0.31],
          [0.098, 0.345],
        ],
        28,
      ),
    );
    gownBodiceGeo.scale(1.12, 1.0, depthScale);
    const gownBodice = new THREE.Mesh(gownBodiceGeo, getMat(silk));
    attachLocal(gownBodice, 'chest', bVec(0, 0, 1.48));
    markGown(gownBodice);
    frontChestArmor.push(gownBodice);

    // Plunging V-Neckline trim in dark velvet/bronze
    for (const s of [-1, 1]) {
      const vTrim = tube(
        `${prefix}_GownVTrim_${s}`,
        [
          [s * 0.14 * scaleBulk, -0.165, 1.72],
          [s * 0.05 * scaleBulk, -0.198, 1.56],
          [0, -0.212, 1.48],
        ],
        0.008,
        0.006,
        avGold,
        'chest',
      );
      markGown(vTrim);
    }

    // Dark cabochon brooch nestled at sternum notch (leaving throat 100% bare!)
    const sternumBrooch = uv(`${prefix}_SternumBrooch`, 0, -0.205, 1.62, 0.026, 0.034, 0.018, avGem, 'chest', 12, 10);
    const broochBezel = torus(`${prefix}_BroochBezel`, 0, -0.202, 1.62, 0.032, 0.006, avGold, [0, 0, 0], 'chest');
    markGown(sternumBrooch);
    markGown(broochBezel);

    // Antique bronze interlocking ring belt around waist
    const ringBeltBand = torus(`${prefix}_GownRingBeltBand`, 0, -0.01, 1.15, 0.226 * scaleBulk, 0.022, avGold, [Math.PI / 2, 0, 0], 'pelvis');
    markGown(ringBeltBand);
    for (const angle of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, (5 * Math.PI) / 4, (3 * Math.PI) / 2, (7 * Math.PI) / 4]) {
      const rx = Math.sin(angle) * 0.226 * scaleBulk;
      const ry = -Math.cos(angle) * 0.165 * scaleBulk;
      const loop = torus(`${prefix}_RingLoop_${angle}`, rx, ry, 1.15, 0.024, 0.005, avGold, [0, 0, angle], 'pelvis');
      markGown(loop);
    }

    // Midnight velvet floor-length gown skirt
    const gownSkirt = drapedCloth(
      `${prefix}_VelvetGownSkirt`,
      0,
      0,
      1.14,
      0.24 * scaleBulk,
      0.54 * scaleBulk,
      0.96,
      0,
      Math.PI * 2,
      24,
      0.03,
      0.10,
      silk,
      'pelvis',
    );
    capePanels.push(gownSkirt);
    markGown(gownSkirt);

    // 7. WARRIOR FORM: Metallic Magenta Cuirass with Fluted Gold Wave Ribs (images__15__115aeb2a.jpeg)
    const cuirassGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.218 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.230 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.174 * scaleBulk, 0.31],
          [0.10, 0.345],
        ],
        28,
      ),
    );
    cuirassGeo.scale(1.12, 1.0, depthScale);
    const warriorCuirass = new THREE.Mesh(cuirassGeo, getMat(armor));
    attachLocal(warriorCuirass, 'chest', bVec(0, 0, 1.48));
    markWarrior(warriorCuirass);
    frontChestArmor.push(warriorCuirass);

    // Sweetheart scooped neckline in antique gold
    for (const s of [-1, 1]) {
      const sweetRim = tube(
        `${prefix}_SweetheartRim_${s}`,
        [
          [0, -0.190, 1.58],
          [s * 0.09, -0.215, 1.63],
          [s * 0.18, -0.175, 1.61],
        ],
        0.010,
        0.007,
        avGold,
        'chest',
      );
      markWarrior(sweetRim);
    }

    // Sculpted Fluted Antique Gold Wave Ribs cascading vertically down the bust & sternum (exact match to images__15__115aeb2a.jpeg)
    for (const s of [-1, 1]) {
      for (const [wIdx, wSpread] of [0.03, 0.065, 0.10, 0.135].entries()) {
        const waveRib = tube(
          `${prefix}_WaveRib_${s}_${wIdx}`,
          [
            [s * (wSpread * 0.7), -0.208, 1.61 - wIdx * 0.02],
            [s * wSpread, -0.222 + (wIdx % 2) * 0.008, 1.50],
            [s * (wSpread * 0.9), -0.198, 1.38],
            [s * (wSpread * 0.6), -0.178, 1.28],
          ],
          0.009,
          0.005,
          avGold,
          'chest',
        );
        markWarrior(waveRib);
      }
    }

    // Lower ribcage dark armor underlayer with curved gold bottom rim
    const lowerRibRim = torus(
      `${prefix}_LowerRibRim`,
      0,
      -0.17,
      1.28,
      0.16 * scaleBulk,
      0.012,
      avGold,
      [Math.PI / 2, 0, 0],
      'chest',
    );
    markWarrior(lowerRibRim);

    // Warrior battle kilt with metallic magenta hip tassets
    const warriorKilt = drapedCloth(
      `${prefix}_WarriorKilt`,
      0,
      0,
      1.14,
      0.24 * scaleBulk,
      0.38 * scaleBulk,
      0.65,
      0,
      Math.PI * 2,
      18,
      0.024,
      0.16,
      black,
      'pelvis',
    );
    capePanels.push(warriorKilt);
    markWarrior(warriorKilt);

    for (const s of [-1, 1]) {
      markWarrior(
        armorPlate(
          `${prefix}_HipTasset_${s}`,
          s * 0.19 * scaleBulk,
          -0.04,
          1.02,
          0.16,
          0.12,
          0.28,
          0.035,
          armor,
          'pelvis',
          [0, 0, s * -0.22],
        ),
      );
    }

    // Flowing battle cape
    const battleCape = drapedCloth(
      `${prefix}_BattleCape`,
      0,
      0.08,
      1.70,
      0.25 * scaleBulk,
      0.54 * scaleBulk,
      1.35,
      Math.PI * 0.52,
      Math.PI * 0.88,
      8,
      0.028,
      0.18,
      silk,
      'chest',
      [-0.12, 0, 0],
    );
    capePanels.push(battleCape);
    markWarrior(battleCape);
  };

  // Bespoke 100%-faithful Mitena Dual Costume Builder:
  // - Gown Form (markGown — images__13__e31dc3d5.jpeg & HHz7zUAa0AYwqkr_06ad0695.webp):
  //   Champagne-Platinum Hair with Twin Front Braids + Spiked Pewter Icicle Crown w/ Obsidian Gem +
  //   Translucent Shoulder Crystal Shards + Sheer Lilac-Pearl Cape + Sequined Champagne High-Slit Gown + Gold Boots
  // - Dress / Frost Armor Form (markWarrior — GpoGJgNbIAA3Ml8_40cc87fd.webp):
  //   Frosted Silver Wavy Hair + Wide V Spiked Frost Shoulder Mantle (Neck 100% Bare) + Layered Frost-Scale Pauldrons +
  //   Cracked Silver-Ice Bustier & Dark Ribbed Leather Waist Corset + Jagged Flower Waist Crest & Front Loincloth +
  //   Layered Hip Tassets over Black Shorts + Sheer Sparkling White Rear Train + Frost Greaves
  const buildMitenaCostume = () => {
    const prefix = 'MITENA';
    const skin = mats.skin;
    const hairBlonde = mats.mitenaHairChampagne;
    const hairSilver = mats.hairSilver;
    const sequin = mats.mitenaPearlSequin;
    const lilacCape = mats.mitenaLilacCape;
    const crystal = mats.mitenaCrystalShard;
    const goldBoot = mats.mitenaGoldBoot;
    const frostScale = mats.mitenaFrostScale;
    const pewter = mats.mitenaPewterCrown;
    const black = mats.black;
    const leather = mats.leather;
    const pearl = mats.aguaPearlFan;
    const lunar = mats.lunar;
    const scaleBulk = 0.90;
    const waistW = 0.148 * scaleBulk;
    const chestW = 0.246 * scaleBulk;
    const depthScale = 0.71;

    // -------------------------------------------------------------------------
    // SHARED ANATOMICAL BASE (100% Bare Throat/Neck, Face, Bare Shoulders & Limbs)
    // -------------------------------------------------------------------------
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.206 * scaleBulk, -0.31],
          [waistW, -0.13],
          [0.216 * scaleBulk, 0.05],
          [chestW, 0.22],
          [0.164 * scaleBulk, 0.31],
          [0.096, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.188 * scaleBulk, -0.15],
          [waistW * 1.02, -0.01],
          [0.178 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
    abSkinMesh.name = `${prefix}_BareMidriffSkin`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

    // Completely unobstructed human neck (zero neck chokers!)
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.084, -0.08],
          [0.078, 0.02],
          [0.080, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(skin));
    headMesh.name = `${prefix}_RobloxHumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const headW = 0.162;
    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_RobloxFace`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
    }

    // Bare Limbs + Articulated Sculpted Hands
    const armR = 0.088;
    const upperArmGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94 * scaleBulk, -0.15],
        [armR * 1.02 * scaleBulk, 0.0],
        [armR * 0.96 * scaleBulk, 0.14],
      ]),
    );
    const forearmGeo = track(
      createLatheLimbGeometry([
        [armR * 1.04 * scaleBulk, -0.15],
        [armR * 0.96 * scaleBulk, 0.0],
        [armR * 0.86 * scaleBulk, 0.14],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
      const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
      buildSculptedHand(prefix, side, sxSign * 0.47, skin, pewter, haBone, false);
    }

    const thighGeo = track(
      createLatheLimbGeometry([
        [0.100 * scaleBulk, -0.22],
        [0.124 * scaleBulk, -0.05],
        [0.144 * scaleBulk, 0.12],
        [0.128 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.090 * scaleBulk, -0.20],
        [0.110 * scaleBulk, 0.03],
        [0.104 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));
      const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48));
    }

    // Helper: Iconic Spiked Pewter Icicle Diadem Crown (shared silhouette across both Gown & Frost Dress)
    const buildMitenaIcicleCrown = (groupName: string) => {
      const crownGrp = new THREE.Group();
      crownGrp.name = groupName;

      // Brow V-dipped curved pewter-silver circlet band cleanly forward of hairline
      const browBand = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [-0.170, 0.012, 0.025],
              [-0.152, 0.072, 0.105],
              [-0.078, 0.098, 0.165],
              [0, 0.068, 0.184],
              [0.078, 0.098, 0.165],
              [0.152, 0.072, 0.105],
              [0.170, 0.012, 0.025],
            ],
            0.016,
            0.016,
          ),
        ),
        getMat(pewter),
      );
      crownGrp.add(browBand);

      // 7 Sharp jagged icicle spires curving upward around the diadem arch
      const spireSpecs: Array<[number, number, number]> = [
        [0, 0.186, 0.305],
        [-0.044, 0.174, 0.285],
        [0.044, 0.174, 0.285],
        [-0.092, 0.148, 0.258],
        [0.092, 0.148, 0.258],
        [-0.138, 0.102, 0.228],
        [0.138, 0.102, 0.228],
      ];
      for (const [sx, zPos, tipH] of spireSpecs) {
        const baseY = 0.088 + (0.14 - Math.abs(sx)) * 0.06;
        const spire = new THREE.Mesh(
          track(
            createDiamondBladeGeometry(
              new THREE.Vector3(sx, baseY, zPos),
              new THREE.Vector3(sx * 1.15, tipH, zPos - 0.022),
              0.022,
              0.010,
            ),
          ),
          getMat(pewter),
        );
        crownGrp.add(spire);
      }

      // Sculpted temple cheek-guards framing both sides of forehead/jawline
      for (const s of [-1, 1]) {
        const cheekGuard = new THREE.Mesh(
          track(
            createCurvedTubeGeometry(
              [
                [s * 0.162, 0.062, 0.062],
                [s * 0.172, -0.018, 0.042],
                [s * 0.156, -0.092, 0.044],
              ],
              0.016,
              0.008,
            ),
          ),
          getMat(pewter),
        );
        crownGrp.add(cheekGuard);
      }

      // Faceted dark obsidian diamond centerpiece inside the brow V-peak
      const centerGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.022, 0)), getMat(black));
      centerGem.scale.set(0.75, 1.35, 0.55);
      centerGem.position.set(0, 0.084, 0.192);
      crownGrp.add(centerGem);

      return crownGrp;
    };

    // -------------------------------------------------------------------------
    // FORM 1: MITENA ROYAL GOWN (markGown — images__13__e31dc3d5.jpeg & HHz7zUAa0AYwqkr_06ad0695.webp)
    // -------------------------------------------------------------------------
    // 1A. Long Straight Champagne-Platinum Hair + Twin Straight Front Chest Braids + Spiked Icicle Crown
    const gHeadGroup = new THREE.Group();
    gHeadGroup.name = `${prefix}_GownHairAndCrownGroup`;

    const gHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(hairBlonde));
    gHairCap.scale.set(0.178, 0.122, 0.182);
    gHairCap.position.set(0, 0.084, -0.024);
    gHeadGroup.add(gHairCap);

    // Long straight sleek champagne hair curtain down back (-Z, theta -0.46π..+0.46π)
    const gBackHair = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.172, 0.255, 0.80, -Math.PI * 0.46, Math.PI * 0.92, 24, 10, 6, 0.012, 0.04)),
      getMat(hairBlonde),
    );
    gBackHair.position.set(0, 0.065, -0.030);
    gHeadGroup.add(gBackHair);

    // Iconic twin sleek straight front braids/locks framing chest cleanly
    for (const s of [-1, 1]) {
      const partBump = new THREE.Mesh(track(new THREE.SphereGeometry(1, 14, 10)), getMat(hairBlonde));
      partBump.scale.set(0.088, 0.060, 0.092);
      partBump.position.set(s * 0.064, 0.120, 0.036);
      gHeadGroup.add(partBump);

      const frontBraid = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.045, 0.135, 0.095],
              [s * 0.148, 0.055, 0.088],
              [s * 0.142, -0.185, 0.138],
              [s * 0.132, -0.440, 0.165],
              [s * 0.126, -0.660, 0.155],
            ],
            0.024,
            0.012,
          ),
        ),
        getMat(hairBlonde),
      );
      gHeadGroup.add(frontBraid);
    }

    gHeadGroup.add(buildMitenaIcicleCrown(`${prefix}_GownCrown`));
    attachLocal(gHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markGown(gHeadGroup);

    // 1B. Translucent Shoulder Crystal Shard Clusters + Champagne-Ivory Sequined High-Slit Gown + Lilac Sheer Cape
    const gBodiceGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.214 * scaleBulk, -0.31],
          [waistW * 1.02, -0.13],
          [0.222 * scaleBulk, 0.05],
          [chestW * 1.02, 0.215],
          [0.160 * scaleBulk, 0.255],
          [0.01, 0.265],
        ],
        28,
      ),
    );
    gBodiceGeo.scale(1.10, 1.0, depthScale * 1.05);
    const gBodice = new THREE.Mesh(gBodiceGeo, getMat(sequin));
    gBodice.name = `${prefix}_GownSequinBodice`;
    attachLocal(gBodice, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
    markGown(gBodice);
    frontChestArmor.push(gBodice);

    // Sequin midriff connector (spine bone) & high-cut sequined pelvis bodysuit
    const gMidriffGeo = track(
      createLatheLimbGeometry(
        [
          [0.194 * scaleBulk, -0.15],
          [waistW * 1.05, -0.01],
          [0.186 * scaleBulk, 0.13],
        ],
        24,
      ),
    );
    gMidriffGeo.scale(1.08, 1.0, depthScale * 1.02);
    const gMidriff = new THREE.Mesh(gMidriffGeo, getMat(sequin));
    gMidriff.name = `${prefix}_GownSequinMidriff`;
    attachLocal(gMidriff, 'spine', bVec(0, 0, 1.24), undefined, 1.26);
    markGown(gMidriff);

    const gPelvisSuit = uv(`${prefix}_GownPelvisSuit`, 0, 0, 1.02, 0.226 * scaleBulk, 0.168 * scaleBulk, 0.165, sequin, 'pelvis', 20, 14);
    gPelvisSuit.userData.partHeight = 1.02;
    markGown(gPelvisSuit);

    // Silver-crystal plunge neckline V-trim & center bust clasp
    for (const s of [-1, 1]) {
      const gNeckPiping = tube(
        `${prefix}_GownNeckPiping_${s}`,
        [
          [s * 0.165, -0.08, 1.72],
          [s * 0.088, -0.185, 1.63],
          [0, -0.210, 1.53],
        ],
        0.010,
        0.008,
        crystal,
        'chest',
      );
      gNeckPiping.userData.partHeight = 1.62;
      markGown(gNeckPiping);

      // Shoulder crystal clusters sprouting cleanly upward/outward on both shoulders (matching HHz7zUAa0AYwqkr_06ad0695.webp!)
      const shardSpecs: Array<[number, number, number, number, number]> = [
        [s * 0.24, -0.01, 1.71, s * 0.30, 1.88],
        [s * 0.27, 0.02, 1.70, s * 0.36, 1.85],
        [s * 0.22, -0.04, 1.72, s * 0.27, 1.92],
        [s * 0.29, 0.00, 1.68, s * 0.39, 1.79],
      ];
      for (let si = 0; si < shardSpecs.length; si++) {
        const [bx, by, bz, tx, tz] = shardSpecs[si];
        const shard = blade(`${prefix}_GownShoulderCrystal_${s}_${si}`, [bx, by, bz], [tx, by + 0.02, tz], 0.036, crystal, 'chest', 0.020);
        shard.userData.partHeight = 1.76;
        markGown(shard);
      }

      // Sequined forearm sleevelets
      const gForearmSleeve = new THREE.Mesh(
        track(
          createLatheLimbGeometry([
            [armR * 1.08 * scaleBulk, -0.12],
            [armR * 1.02 * scaleBulk, 0.0],
            [armR * 0.94 * scaleBulk, 0.12],
          ]),
        ),
        getMat(sequin),
      );
      attachLocal(gForearmSleeve, s === -1 ? 'forearmL' : 'forearmR', bVec(s * 0.43, 0, 1.22), undefined, 1.22);
      markGown(gForearmSleeve);
    }

    // Flowing Sheer Lavender-Pearl Iridescent Floor Cape (-Z BACK + outer sides -0.46π..+0.46π)
    const gCape = drapedCloth(
      `${prefix}_GownLilacFloorCape`,
      0,
      0.06,
      1.71,
      0.24 * scaleBulk,
      0.58 * scaleBulk,
      1.54,
      -Math.PI * 0.46,
      Math.PI * 0.92,
      10,
      0.032,
      0.08,
      lilacCape,
      'chest',
      [-0.10, 0, 0],
    );
    gCape.userData.partHeight = 1.48;
    gCape.userData.clothSway = 'side';
    capePanels.push(gCape);
    markGown(gCape);

    // Asymmetrical Jagged Sequined High-Slit Front Center Loin-Drape (+Z FRONT: Math.PI*0.86..1.14) + Pearl Hip Chains
    const gFrontDrapeGroup = new THREE.Group();
    gFrontDrapeGroup.name = `${prefix}_GownFrontDrapeGroup`;
    const gFrontPanel = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.224 * scaleBulk, 0.255 * scaleBulk, 0.80, Math.PI * 0.85, Math.PI * 0.30, 18, 12, 4, 0.014, 0.24)),
      getMat(sequin),
    );
    gFrontDrapeGroup.add(gFrontPanel);

    // Drooping pearl-crystal bead loops swinging across both open high thigh slits
    for (const s of [-1, 1]) {
      const beadChain = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.215, -0.02, 0.085],
              [s * 0.205, -0.28, 0.155],
              [s * 0.145, -0.52, 0.210],
              [s * 0.055, -0.74, 0.228],
            ],
            0.008,
            0.006,
          ),
        ),
        getMat(pearl),
      );
      gFrontDrapeGroup.add(beadChain);
    }
    attachLocal(gFrontDrapeGroup, 'pelvis', bVec(0, 0, 1.12), undefined, 0.84);
    gFrontDrapeGroup.userData.clothSway = 'front';
    capePanels.push(gFrontDrapeGroup);
    markGown(gFrontDrapeGroup);

    // Mid-calf Champagne-Gold Metallic Laced Boots
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';

      const gBootGeo = track(
        createLatheLimbGeometry([
          [0.095 * scaleBulk, -0.19],
          [0.114 * scaleBulk, 0.02],
          [0.110 * scaleBulk, 0.135],
        ]),
      );
      const gBootShin = new THREE.Mesh(gBootGeo, getMat(goldBoot));
      attachLocal(gBootShin, shinBone, bVec(x, 0, 0.42), undefined, 0.42);
      markGown(gBootShin);

      const gBootFoot = cube(`${prefix}_${side}_GownGoldBootFoot`, x, -0.055, 0.125, 0.158, 0.236, 0.106, goldBoot, 0.032, footBone);
      gBootFoot.userData.partHeight = 0.24;
      markGown(gBootFoot);
    }

    // -------------------------------------------------------------------------
    // FORM 2: MITENA DRESS / FROST-SCALE ARMOR (markWarrior — GpoGJgNbIAA3Ml8_40cc87fd.webp)
    // -------------------------------------------------------------------------
    // 2A. Frosted Silver Wavy Hair + Spiked Pewter Icicle Crown
    const wHeadGroup = new THREE.Group();
    wHeadGroup.name = `${prefix}_WarriorHairAndCrownGroup`;

    const wHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(hairSilver));
    wHairCap.scale.set(0.180, 0.124, 0.184);
    wHairCap.position.set(0, 0.084, -0.024);
    wHeadGroup.add(wHairCap);

    const wBackHair = new THREE.Mesh(
      track(createDrapedSkirtArcGeometry(0.174, 0.290, 0.72, -Math.PI * 0.46, Math.PI * 0.92, 24, 10, 8, 0.024, 0.08)),
      getMat(hairSilver),
    );
    wBackHair.position.set(0, 0.065, -0.032);
    wHeadGroup.add(wBackHair);

    for (const s of [-1, 1]) {
      const sideWave = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [s * 0.145, 0.06, 0.04],
              [s * 0.195, -0.10, -0.01],
              [s * 0.215, -0.32, -0.05],
              [s * 0.190, -0.52, -0.06],
            ],
            0.034,
            0.018,
          ),
        ),
        getMat(hairSilver),
      );
      wHeadGroup.add(sideWave);
    }

    wHeadGroup.add(buildMitenaIcicleCrown(`${prefix}_WarriorCrown`));
    attachLocal(wHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
    markWarrior(wHeadGroup);

    // 2B. Wide Spiked Frost Shoulder Mantle (Neck 100% Bare!), Cracked-Ice V-Bustier, Ribbed Black Corset & Layered Frost Pauldrons
    // Wide open V-collar resting squarely on collarbones/trapezius (z = 1.66..1.73, x >= 0.095 so center throat stays 100% bare!)
    for (const s of [-1, 1]) {
      const collarWing = tube(
        `${prefix}_WarriorIceCollarWing_${s}`,
        [
          [0, -0.178, 1.665],
          [s * 0.105, -0.148, 1.710],
          [s * 0.205, -0.045, 1.738],
          [s * 0.225, 0.075, 1.735],
        ],
        0.024,
        0.028,
        frostScale,
        'chest',
      );
      collarWing.userData.partHeight = 1.71;
      markWarrior(collarWing);

      // Swept-back tall jagged ice collar spikes off both shoulders (matching photo silhouette!)
      const collarSpikes: Array<[number, number, number, number, number, number]> = [
        [s * 0.165, -0.04, 1.73, s * 0.26, 0.03, 1.92],
        [s * 0.205, 0.01, 1.73, s * 0.32, 0.07, 1.98],
        [s * 0.220, 0.05, 1.72, s * 0.35, 0.10, 1.89],
      ];
      for (let ci = 0; ci < collarSpikes.length; ci++) {
        const [bx, by, bz, tx, ty, tz] = collarSpikes[ci];
        const spike = blade(`${prefix}_WarriorCollarSpike_${s}_${ci}`, [bx, by, bz], [tx, ty, tz], 0.042, frostScale, 'chest', 0.012);
        spike.userData.partHeight = 1.82;
        markWarrior(spike);
      }
    }

    // Molded Cracked Silver-Ice Sweetheart/Plunge V-Bustier
    const wBustGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.075],
          [0.204 * scaleBulk, -0.068],
          [0.222 * scaleBulk, 0.045],
          [chestW * 0.99, 0.165],
          [0.148 * scaleBulk, 0.205],
          [0.01, 0.212],
        ],
        28,
      ),
    );
    wBustGeo.scale(1.10, 1.0, depthScale * 1.05);
    const wBust = new THREE.Mesh(wBustGeo, getMat(frostScale));
    wBust.name = `${prefix}_WarriorFrostBustier`;
    attachLocal(wBust, 'chest', bVec(0, 0, 1.49), undefined, 1.54);
    markWarrior(wBust);
    frontChestArmor.push(wBust);

    // Dark side bra strap edging + plunging V pewter trim
    for (const s of [-1, 1]) {
      const plungeTrim = tube(
        `${prefix}_WarriorBustPlungeTrim_${s}`,
        [
          [s * 0.155, -0.105, 1.66],
          [s * 0.088, -0.195, 1.57],
          [0, -0.202, 1.46],
        ],
        0.011,
        0.009,
        black,
        'chest',
      );
      plungeTrim.userData.partHeight = 1.56;
      markWarrior(plungeTrim);
    }

    // Ribbed Dark Charcoal Leather Midriff Corset (spine bone z = 1.15..1.38)
    const wCorsetGeo = track(
      createLatheLimbGeometry(
        [
          [0.192 * scaleBulk, -0.135],
          [waistW * 1.04, -0.01],
          [0.184 * scaleBulk, 0.115],
        ],
        24,
      ),
    );
    wCorsetGeo.scale(1.09, 1.0, depthScale * 1.02);
    const wCorset = new THREE.Mesh(wCorsetGeo, getMat(leather));
    wCorset.name = `${prefix}_WarriorDarkCorset`;
    attachLocal(wCorset, 'spine', bVec(0, 0, 1.25), undefined, 1.26);
    markWarrior(wCorset);

    for (const zBand of [1.18, 1.24, 1.30, 1.35]) {
      const strap = torus(`${prefix}_WarriorCorsetRib_${zBand}`, 0, 0, zBand, waistW * 1.18, 0.008, black, [Math.PI / 2, 0, 0], 'spine');
      strap.scale.set(1.06, 0.72, 1.0);
      strap.userData.partHeight = zBand;
      markWarrior(strap);
    }

    // Layered Cracked-Ice Shoulder Pauldrons, Bicep Straps, Frosted Forearm Bracers & Knuckle Armor
    const wBracerGeo = track(
      createLatheLimbGeometry([
        [armR * 1.06 * scaleBulk, -0.105],
        [armR * 1.15 * scaleBulk, 0.0],
        [armR * 1.12 * scaleBulk, 0.098],
      ]),
    );
    for (const [side, x] of [
      ['L', -0.43],
      ['R', 0.43],
    ] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;

      const pauldronGrp = new THREE.Group();
      pauldronGrp.name = `${prefix}_${side}_WarriorFrostPauldron`;
      for (let pi = 0; pi < 3; pi++) {
        const tier = new THREE.Mesh(
          track(createArmorPlateGeometry(0.155 - pi * 0.018, 0.145 - pi * 0.015, 0.058, 0.028, 0.008)),
          getMat(frostScale),
        );
        tier.position.set(sxSign * (0.042 + pi * 0.012), 0.072 - pi * 0.046, 0);
        tier.rotation.z = sxSign * (-0.34 - pi * 0.14);
        pauldronGrp.add(tier);
      }
      const pSpine = new THREE.Mesh(
        track(createDiamondBladeGeometry(new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(sxSign * 0.08, 0.19, -0.02), 0.032, 0.012)),
        getMat(frostScale),
      );
      pauldronGrp.add(pSpine);
      attachLocal(pauldronGrp, uaBone, bVec(x, 0, 1.66), undefined, 1.66);
      markWarrior(pauldronGrp);

      // Thin black leather bicep straps below pauldron
      for (const zArm of [1.54, 1.48]) {
        const aStrap = torus(`${prefix}_${side}_ArmStrap_${zArm}`, x, 0, zArm, armR * 1.03 * scaleBulk, 0.008, black, [Math.PI / 2, 0, 0], uaBone);
        aStrap.userData.partHeight = zArm;
        markWarrior(aStrap);
      }

      // Cracked silver-ice forearm bracer + sharp wrist peak + knuckle guard
      const bracer = new THREE.Mesh(wBracerGeo, getMat(frostScale));
      attachLocal(bracer, faBone, bVec(x, 0, 1.20), undefined, 1.20);
      markWarrior(bracer);

      const bracerPeak = blade(`${prefix}_${side}_BracerIcePeak`, [x + sxSign * 0.05, -0.02, 1.18], [x + sxSign * 0.11, -0.03, 1.35], 0.036, frostScale, faBone, 0.010);
      bracerPeak.userData.partHeight = 1.24;
      markWarrior(bracerPeak);

      const knuckle = armorPlate(`${prefix}_${side}_FrostKnuckle`, x + sxSign * 0.03, -0.02, 1.04, 0.046, 0.050, 0.044, 0.012, frostScale, haBone);
      knuckle.userData.partHeight = 1.05;
      markWarrior(knuckle);
    }

    // 2C. Center Flower-Shard Waist Crest, Tapered Jagged Front Loincloth, Layered Hip Tassets, Black Shorts & Sheer Rear Train
    const wPelvisShorts = uv(`${prefix}_WarriorBlackPelvis`, 0, 0, 1.02, 0.222 * scaleBulk, 0.165 * scaleBulk, 0.160, black, 'pelvis', 18, 12);
    wPelvisShorts.userData.partHeight = 1.02;
    markWarrior(wPelvisShorts);

    // Center layered flower-shard frost crest at front beltline
    const wCrestGroup = new THREE.Group();
    wCrestGroup.name = `${prefix}_WarriorWaistFlowerCrest`;
    for (let ci = -2; ci <= 2; ci++) {
      const ang = ci * 0.34;
      const petal = new THREE.Mesh(
        track(
          createDiamondBladeGeometry(
            new THREE.Vector3(0, -0.02, 0.185),
            new THREE.Vector3(Math.sin(ang) * 0.078, 0.105 - Math.abs(ci) * 0.016, 0.205 - Math.abs(ci) * 0.010),
            0.030,
            0.012,
          ),
        ),
        getMat(frostScale),
      );
      wCrestGroup.add(petal);
    }
    const wBeltBand = new THREE.Mesh(
      track(
        createCurvedTubeGeometry(
          [
            [-0.22, 0.01, 0.02],
            [-0.14, 0.0, 0.155],
            [0, -0.02, 0.190],
            [0.14, 0.0, 0.155],
            [0.22, 0.01, 0.02],
            [0.17, 0.01, -0.12],
            [0, 0.01, -0.155],
            [-0.17, 0.01, -0.12],
            [-0.22, 0.01, 0.02],
          ],
          0.020,
          0.020,
        ),
      ),
      getMat(black),
    );
    wCrestGroup.add(wBeltBand);
    attachLocal(wCrestGroup, 'pelvis', bVec(0, 0, 1.13), undefined, 1.12);
    markWarrior(wCrestGroup);

    // Sharp tapered jagged frosted-silver front center loincloth (+Z FRONT: Math.PI*0.91..1.09)
    const wLoincloth = drapedCloth(
      `${prefix}_WarriorFrontLoincloth`,
      0,
      0,
      1.12,
      0.215 * scaleBulk,
      0.165 * scaleBulk,
      0.56,
      Math.PI * 0.91,
      Math.PI * 0.18,
      4,
      0.016,
      0.32,
      frostScale,
      'pelvis',
    );
    wLoincloth.userData.partHeight = 0.88;
    wLoincloth.userData.clothSway = 'front';
    capePanels.push(wLoincloth);
    markWarrior(wLoincloth);

    // Layered jagged cracked-ice hip tassets over fitted black shorts
    for (const [side, x] of [
      ['L', -0.17],
      ['R', 0.17],
    ] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const sxSign = side === 'L' ? -1 : 1;

      const bShorts = uv(`${prefix}_${side}_WarriorBlackShorts`, x, 0, 0.955, 0.146 * scaleBulk, 0.146 * scaleBulk, 0.132, black, thighBone, 16, 12);
      bShorts.userData.partHeight = 0.94;
      markWarrior(bShorts);

      // 3 overlapping jagged frost hip tasset plates on each outer thigh
      for (let ti = 0; ti < 3; ti++) {
        const tz = 1.07 - ti * 0.075;
        const tasset = blade(
          `${prefix}_${side}_HipTasset_${ti}`,
          [x + sxSign * 0.075, -0.055 + ti * 0.015, tz + 0.05],
          [x + sxSign * (0.145 - ti * 0.012), -0.095 + ti * 0.018, tz - 0.14],
          0.075 - ti * 0.010,
          frostScale,
          'pelvis',
          0.014,
        );
        tasset.userData.partHeight = 0.96;
        markWarrior(tasset);
      }

      // Frosted-silver & dark pewter combat greaves + boots
      const wGreaveGeo = track(
        createLatheLimbGeometry([
          [0.096 * scaleBulk, -0.19],
          [0.118 * scaleBulk, 0.02],
          [0.114 * scaleBulk, 0.155],
        ]),
      );
      const wGreave = new THREE.Mesh(wGreaveGeo, getMat(frostScale));
      attachLocal(wGreave, shinBone, bVec(x, 0, 0.44), undefined, 0.44);
      markWarrior(wGreave);

      const bootFoot = cube(`${prefix}_${side}_WarriorFrostBoot`, x, -0.055, 0.125, 0.162, 0.24, 0.108, frostScale, 0.032, footBone);
      bootFoot.userData.partHeight = 0.24;
      markWarrior(bootFoot);
    }

    // Flowing sheer sparkling icy-white rear skirt train (-Z BACK: -0.38π..+0.38π)
    const wRearTrain = drapedCloth(
      `${prefix}_WarriorFrostRearTrain`,
      0,
      0.01,
      1.13,
      0.222 * scaleBulk,
      0.460 * scaleBulk,
      0.94,
      -Math.PI * 0.38,
      Math.PI * 0.76,
      8,
      0.026,
      0.16,
      lilacCape,
      'pelvis',
    );
    wRearTrain.userData.partHeight = 0.80;
    wRearTrain.userData.clothSway = 'side';
    capePanels.push(wRearTrain);
    markWarrior(wRearTrain);
  };


  // Voluminous Roblox 3D Human Hair: fitted domed hair cap + parted front locks + lush wavy/curly shoulder locks (or sleek heroic male locks)
  const addFlowingHair = (
    prefix: string,
    hairMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    lengthZ = 1.54,
  ) => {
    const isShort = lengthZ >= 1.68;
    // Fitted Roblox hair crown cap hugging top & back of cylindrical head
    uv(`${prefix}_HairCap`, 0, 0.028, 2.13, 0.184, 0.186, 0.124, hairMat, 'head', 26, 18);
    // Volumetric parted crown cushion above forehead
    for (const s of [-1, 1]) {
      uv(`${prefix}_HairPartBump_${s}`, s * 0.068, -0.05, 2.172, 0.102, 0.105, 0.072, hairMat, 'head', 16, 12);
    }

    const backLen = Math.max(0.28, 2.08 - lengthZ);
    drapedCloth(
      `${prefix}_BackHairSheet`,
      0,
      0.025,
      2.10,
      0.175,
      isShort ? 0.205 : 0.265,
      backLen,
      Math.PI * 0.50,
      Math.PI * 1.0,
      8,
      0.018,
      0.11,
      hairMat,
      'head',
      [-0.12, 0, 0],
    );

    if (isShort) {
      // Heroic Male Roblox Stylized 3D Hair: layered swept locks & sideburns framing jawline cleanly
      for (const s of [-1, 1]) {
        tube(
          `${prefix}_FrontBang_${s}`,
          [
            [0, -0.085, 2.21],
            [s * 0.095, -0.145, 2.175],
            [s * 0.168, -0.095, 2.06],
          ],
          0.036,
          0.01,
          hairMat,
          'head',
        );
        tube(
          `${prefix}_SideLock_${s}`,
          [
            [s * 0.14, -0.03, 2.12],
            [s * 0.182, -0.065, 2.01],
            [s * 0.172, -0.045, 1.91],
          ],
          0.032,
          0.008,
          hairMat,
          'head',
        );
      }
      // Subtle swept top hair crest
      tube(
        `${prefix}_HeroHairCrest`,
        [
          [0, -0.11, 2.19],
          [0.03, -0.02, 2.24],
          [0, 0.12, 2.20],
        ],
        0.044,
        0.022,
        hairMat,
        'head',
      );
    } else {
      // Long Voluminous Wavy Roblox 3D Shoulder Locks (mirroring lush wavy curls in reference image!)
      for (const s of [-1, 1]) {
        tube(
          `${prefix}_FrontBang_${s}`,
          [
            [0, -0.085, 2.205],
            [s * 0.105, -0.145, 2.165],
            [s * 0.175, -0.095, 2.02],
          ],
          0.036,
          0.014,
          hairMat,
          'head',
        );
        // Sculpted cascading wavy shoulder locks framing both sides of the face & draping down chest/shoulders
        tube(
          `${prefix}_WavySideLock_${s}`,
          [
            [s * 0.145, -0.04, 2.12],
            [s * 0.195, -0.075, 1.98],
            [s * 0.182, -0.035, 1.84],
            [s * 0.215, -0.082, 1.69],
          ],
          0.042,
          0.022,
          hairMat,
          'head',
        );
        // Volumetric shoulder curls along each lock for rich 3D Roblox wavy silhouette
        for (let c = 0; c < 4; c++) {
          const cz = 2.03 - c * 0.105;
          const cx = s * (0.182 + (c % 2 === 0 ? 0.016 : -0.006));
          const cy = c % 2 === 0 ? -0.068 : -0.038;
          uv(`${prefix}_HairCurl_${s}_${c}`, cx, cy, cz, 0.048, 0.046, 0.064, hairMat, 'head', 14, 10);
        }
      }
    }
  };

  const weaponBase = new THREE.Object3D();
  const weaponTip = new THREE.Object3D();
  let orbGroup: THREE.Group | undefined;

  const addBrilyante = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
    bone: keyof FighterBones,
    scale = 1.0,
  ) => {
    const gemGroup = new THREE.Group();
    gemGroup.position.copy(bVec(bx, by, bz)).sub(boneWorldPositions[bone]);
    const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.085 * scale, 0)), getMat(mat));
    core.scale.set(0.86, 1.38, 0.74);
    const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.118 * scale, 0.012 * scale, 8, 24)), getMat(mats.gold));
    halo.rotation.x = Math.PI / 2;
    gemGroup.name = name;
    gemGroup.add(core, halo);
    bones[bone].add(gemGroup);
    return gemGroup;
  };

  if (id === 'mitena') {
    // MITENA: Ice Queen of Mine-a-ve — Sequined Champagne Gown -> Cracked-Ice Frost Battle Dress (Open Elemental Hands)
    buildMitenaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'danaya') {
    // DANAYA: Sang'gre of Earth — Warm Bronze-Brown Brocade Gown -> Gold Leaf-Armor & Twin Earth Sabers
    const buildDanayaCostume = () => {
      const prefix = 'DANAYA';
      const skin = mats.skin;
      const brocadeCloth = mats.danayaLeatherBrocade;
      const goldArmor = mats.danayaGoldArmor;
      const greenGem = mats.danayaGreenGem;
      const hairBrown = mats.danayaBrownHair;
      const gold = mats.gold;
      const scaleBulk = 0.90;
      const waistW = 0.148 * scaleBulk;
      const chestW = 0.246 * scaleBulk;
      const depthScale = 0.71;

      const torsoSkinGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.35],
            [0.206 * scaleBulk, -0.31],
            [waistW, -0.13],
            [0.216 * scaleBulk, 0.05],
            [chestW, 0.22],
            [0.164 * scaleBulk, 0.31],
            [0.096, 0.345],
          ],
          28,
        ),
      );
      torsoSkinGeo.scale(1.1, 1.0, depthScale);
      const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
      torsoSkinMesh.name = `${prefix}_SkinTorso`;
      attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

      const abSkinGeo = track(
        createLatheLimbGeometry(
          [
            [0.188 * scaleBulk, -0.15],
            [waistW * 1.02, -0.01],
            [0.178 * scaleBulk, 0.13],
          ],
          24,
        ),
      );
      abSkinGeo.scale(1.08, 1.0, depthScale * 0.98);
      const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(skin));
      abSkinMesh.name = `${prefix}_BareMidriffSkin`;
      attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.24));

      const neckGeo = track(
        createLatheLimbGeometry(
          [
            [0.084, -0.08],
            [0.078, 0.02],
            [0.080, 0.11],
          ],
          20,
        ),
      );
      const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
      neckMesh.name = `${prefix}_neck`;
      attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

      const headGeo = track(createHumanHeadGeometry(true));
      const headMesh = new THREE.Mesh(headGeo, getMat(skin));
      headMesh.name = `${prefix}_RobloxHumanHead`;
      attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

      const headW = 0.162;
      const faceTex = trackTex(createRobloxFaceTexture(id, true));
      const faceGeo = track(createFaceOverlayGeometry(true, headW));
      const faceMat = new THREE.MeshPhysicalMaterial({
        map: faceTex,
        transparent: true,
        alphaTest: 0.06,
        roughness: 0.32,
        metalness: 0.0,
        clearcoat: 0.16,
        clearcoatRoughness: 0.30,
        depthWrite: false,
      });
      faceMat.userData.baseEmissive = faceMat.emissive.clone();
      faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
      clonedMaterials.set(faceMat, faceMat);
      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.name = `${prefix}_RobloxFace`;
      attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

      for (const s of [-1, 1]) {
        uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
      }

      const armR = 0.088;
      const upperArmGeo = track(
        createLatheLimbGeometry([
          [armR * 0.94 * scaleBulk, -0.15],
          [armR * 1.02 * scaleBulk, 0.0],
          [armR * 0.96 * scaleBulk, 0.14],
        ]),
      );
      const forearmGeo = track(
        createLatheLimbGeometry([
          [armR * 1.04 * scaleBulk, -0.15],
          [armR * 0.96 * scaleBulk, 0.0],
          [armR * 0.86 * scaleBulk, 0.14],
        ]),
      );
      for (const [side, x] of [
        ['L', -0.43],
        ['R', 0.43],
      ] as const) {
        const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
        const faBone = side === 'L' ? 'forearmL' : 'forearmR';
        const haBone = side === 'L' ? 'handL' : 'handR';
        const sxSign = side === 'L' ? -1 : 1;

        const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
        attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
        const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
        attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
        buildSculptedHand(prefix, side, sxSign * 0.47, skin, gold, haBone, false);
      }

      const thighGeo = track(
        createLatheLimbGeometry([
          [0.100 * scaleBulk, -0.22],
          [0.124 * scaleBulk, -0.05],
          [0.144 * scaleBulk, 0.12],
          [0.128 * scaleBulk, 0.22],
        ]),
      );
      const shinGeo = track(
        createLatheLimbGeometry([
          [0.090 * scaleBulk, -0.20],
          [0.110 * scaleBulk, 0.03],
          [0.104 * scaleBulk, 0.18],
        ]),
      );
      for (const [side, x] of [
        ['L', -0.17],
        ['R', 0.17],
      ] as const) {
        const thighBone = side === 'L' ? 'thighL' : 'thighR';
        const shinBone = side === 'L' ? 'shinL' : 'shinR';
        const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
        attachLocal(tSkin, thighBone, bVec(x, 0, 0.84));
        const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
        attachLocal(sSkin, shinBone, bVec(x, 0, 0.48));
      }

      // FORM 1: DANAYA ROYAL DRESS
      const dHeadGroup = new THREE.Group();
      dHeadGroup.name = `${prefix}_DressHairCrownGroup`;
      const dHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(hairBrown));
      dHairCap.scale.set(0.180, 0.122, 0.182);
      dHairCap.position.set(0, 0.084, -0.024);
      dHeadGroup.add(dHairCap);

      const dBackHair = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.174, 0.280, 0.75, -Math.PI * 0.46, Math.PI * 0.92, 24, 10, 8, 0.022, 0.06)),
        getMat(hairBrown),
      );
      dBackHair.position.set(0, 0.065, -0.030);
      dHeadGroup.add(dBackHair);

      const dCirclet = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [-0.170, 0.012, 0.025],
              [-0.152, 0.072, 0.105],
              [0, 0.082, 0.184],
              [0.152, 0.072, 0.105],
              [0.170, 0.012, 0.025],
            ],
            0.016,
            0.016,
          ),
        ),
        getMat(gold),
      );
      dHeadGroup.add(dCirclet);

      for (const s of [-1, 1]) {
        const leafSpike = new THREE.Mesh(
          track(createDiamondBladeGeometry(new THREE.Vector3(s * 0.13, 0.06, 0.12), new THREE.Vector3(s * 0.22, 0.15, 0.15), 0.042, 0.012)),
          getMat(gold),
        );
        dHeadGroup.add(leafSpike);
      }
      const dGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.024, 0)), getMat(greenGem));
      dGem.scale.set(0.75, 1.35, 0.55);
      dGem.position.set(0, 0.092, 0.190);
      dHeadGroup.add(dGem);

      attachLocal(dHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
      markGown(dHeadGroup);

      const dBodiceGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.35],
            [0.214 * scaleBulk, -0.31],
            [waistW * 1.02, -0.13],
            [0.222 * scaleBulk, 0.05],
            [chestW * 1.02, 0.215],
            [0.160 * scaleBulk, 0.255],
            [0.01, 0.265],
          ],
          28,
        ),
      );
      dBodiceGeo.scale(1.10, 1.0, depthScale * 1.05);
      const dBodice = new THREE.Mesh(dBodiceGeo, getMat(brocadeCloth));
      dBodice.name = `${prefix}_DressBrocadeBodice`;
      attachLocal(dBodice, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
      markGown(dBodice);
      frontChestArmor.push(dBodice);

      for (const s of [-1, 1]) {
        const xStrap = tube(
          `${prefix}_DressGoldXStrap_${s}`,
          [
            [s * 0.095, -0.145, 1.745],
            [0, -0.198, 1.665],
            [s * -0.115, -0.195, 1.505],
          ],
          0.022,
          0.018,
          gold,
          'chest',
        );
        xStrap.userData.partHeight = 1.62;
        markGown(xStrap);
      }

      const dSkirtGroup = new THREE.Group();
      dSkirtGroup.name = `${prefix}_DressBrocadeSkirtGroup`;
      const dGownMesh = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.236 * scaleBulk, 0.54 * scaleBulk, 1.06, 0, Math.PI * 2, 36, 14, 10, 0.032, 0.06)),
        getMat(brocadeCloth),
      );
      dSkirtGroup.add(dGownMesh);
      attachLocal(dSkirtGroup, 'pelvis', bVec(0, 0, 1.14), undefined, 0.86);
      dSkirtGroup.userData.clothSway = 'side';
      capePanels.push(dSkirtGroup);
      markGown(dSkirtGroup);

      // FORM 2: DANAYA WARRIOR ARMOR
      const wHeadGroup = new THREE.Group();
      wHeadGroup.name = `${prefix}_WarriorHeadCrownGroup`;
      const wHairCap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 24, 16)), getMat(hairBrown));
      wHairCap.scale.set(0.180, 0.124, 0.184);
      wHairCap.position.set(0, 0.084, -0.024);
      wHeadGroup.add(wHairCap);

      const wBackHair = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.174, 0.290, 0.72, -Math.PI * 0.46, Math.PI * 0.92, 24, 10, 8, 0.024, 0.08)),
        getMat(hairBrown),
      );
      wBackHair.position.set(0, 0.065, -0.032);
      wHeadGroup.add(wBackHair);

      wHeadGroup.add(dCirclet.clone());
      const wGem = dGem.clone();
      wHeadGroup.add(wGem);
      attachLocal(wHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
      markWarrior(wHeadGroup);

      const wCuirassGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.095],
            [0.208 * scaleBulk, -0.088],
            [0.224 * scaleBulk, 0.045],
            [chestW * 0.99, 0.175],
            [0.155 * scaleBulk, 0.225],
            [0.01, 0.235],
          ],
          28,
        ),
      );
      wCuirassGeo.scale(1.10, 1.0, depthScale * 1.04);
      const wCuirass = new THREE.Mesh(wCuirassGeo, getMat(goldArmor));
      wCuirass.name = `${prefix}_WarriorGoldCuirass`;
      attachLocal(wCuirass, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
      markWarrior(wCuirass);
      frontChestArmor.push(wCuirass);

      const brilyanteLupa = addBrilyante(`${prefix}_WarriorBrilyanteLupa`, 0, -0.24, 1.56, greenGem, 'chest', 1.25);
      markWarrior(brilyanteLupa);
      frontChestArmor.push(brilyanteLupa);

      for (const [side, x] of [
        ['L', -0.43],
        ['R', 0.43],
      ] as const) {
        const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
        const sxSign = side === 'L' ? -1 : 1;
        const pauldronGroup = new THREE.Group();
        pauldronGroup.name = `${prefix}_WarriorPauldronGroup_${side}`;
        const pauldron = new THREE.Mesh(track(createArmorPlateGeometry(0.16, 0.14, 0.06, 0.03, 0.01)), getMat(goldArmor));
        pauldron.position.set(sxSign * 0.04, 0.07, 0);
        pauldron.rotation.z = sxSign * -0.35;
        pauldronGroup.add(pauldron);
        attachLocal(pauldronGroup, uaBone, bVec(x, 0, 1.66), undefined, 1.66);
        markWarrior(pauldronGroup);
      }

      const wKiltGroup = new THREE.Group();
      wKiltGroup.name = `${prefix}_WarriorBattleKilt`;
      const wKilt = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.238 * scaleBulk, 0.31 * scaleBulk, 0.62, 0, Math.PI * 2, 32, 12, 10, 0.024, 0.15)),
        getMat(brocadeCloth),
      );
      wKiltGroup.add(wKilt);
      attachLocal(wKiltGroup, 'pelvis', bVec(0, 0, 1.13), undefined, 0.88);
      wKiltGroup.userData.clothSway = 'side';
      capePanels.push(wKiltGroup);
      markWarrior(wKiltGroup);
    };

    buildDanayaCostume();
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'alena') {
    // ALENA: Sang'gre of Water — Deep Pine-Emerald Filigree Gown -> Silver Wave-Shoulder Sea-Mesh Warrior Armor
    buildAlenaCostume();
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'amihan') {
    // AMIHAN: Sang'gre of Air — Royal Ivory-Blue Filigree Gown -> Silver Winged-Circlet Warrior Armor
    buildAmihanCostume();
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'pirena') {
    // PIRENA: Sang'gre of Fire — Royal Crimson & Striped-Cape Dress -> Sleeveless Flame-Crown Warrior Armor
    buildPirenaCostume();
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'minea') {
    // MINEA: Ynang Reyna — Sovereign Emerald-Gold Gown with Crown & Crimson-Gold Warrior Armor, holding 4 Brilyantes (Tubig Green, Apoy Red, Lupa Brown/Yellow, Hangin Blue)
    const makeGemMat = (colorHex: number, emissiveHex: number, emissiveInt = 1.25) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: new THREE.Color(emissiveHex),
        emissiveIntensity: emissiveInt,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
      });
      m.userData.baseEmissive = m.emissive.clone();
      m.userData.baseEmissiveIntensity = m.emissiveIntensity;
      clonedMaterials.set(m, m);
      return m;
    };

    const brilyanteTubigGreen = makeGemMat(0x10b981, 0x059669, 1.25);
    const brilyanteApoyRed = makeGemMat(0xef4444, 0xdc2626, 1.30);
    const brilyanteLupaBrown = makeGemMat(0x854d0e, 0xa16207, 0.95);
    const brilyanteLupaYellow = makeGemMat(0xfacc15, 0xeab308, 1.35);
    const brilyanteHanginBlue = makeGemMat(0x38bdf8, 0x0284c7, 1.25);

    const buildMineaCostume = () => {
      const prefix = 'MINEA';
      const skin = mats.skin;
      const gold = mats.sunGold;
      const royalSilk = mats.clothRoyal;
      const crimsonArmor = mats.pirenaCrimsonArmor;
      const hairBrown = mats.hairBrown;
      const scaleBulk = 0.94;
      const waistW = 0.160 * scaleBulk;
      const chestW = 0.256 * scaleBulk;
      const depthScale = 0.72;

      // 1. Anatomical Skin Core: Torso, Exposed Neckline Collarbone & 100% Bare Neck
      const torsoSkinGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.35],
            [0.214 * scaleBulk, -0.31],
            [waistW, -0.13],
            [0.232 * scaleBulk, 0.05],
            [chestW, 0.22],
            [0.172 * scaleBulk, 0.31],
            [0.100, 0.345],
          ],
          28,
        ),
      );
      torsoSkinGeo.scale(1.1, 1.0, depthScale);
      const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(skin));
      torsoSkinMesh.name = `${prefix}_SkinTorso`;
      attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

      armorPlate(`${prefix}_SkinCollarV`, 0, -0.168, 1.715, 0.19 * scaleBulk, 0.036, 0.15, 0.018, skin, 'chest', [0.13, 0, 0]);

      const neckGeo = track(createLatheLimbGeometry([[0.086, -0.08], [0.080, 0.02], [0.082, 0.11]], 20));
      const neckMesh = new THREE.Mesh(neckGeo, getMat(skin));
      neckMesh.name = `${prefix}_neck`;
      attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

      // Head & Expressive Face
      const headGeo = track(createHumanHeadGeometry(true));
      const headMesh = new THREE.Mesh(headGeo, getMat(skin));
      headMesh.name = `${prefix}_RobloxHumanHead`;
      attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

      const headW = 0.162;
      const faceTex = trackTex(createRobloxFaceTexture(id, true));
      const faceGeo = track(createFaceOverlayGeometry(true, headW));
      const faceMat = new THREE.MeshPhysicalMaterial({
        map: faceTex,
        transparent: true,
        alphaTest: 0.06,
        roughness: 0.32,
        metalness: 0.0,
        clearcoat: 0.16,
        clearcoatRoughness: 0.30,
        depthWrite: false,
      });
      faceMat.userData.baseEmissive = faceMat.emissive.clone();
      faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
      clonedMaterials.set(faceMat, faceMat);
      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.name = `${prefix}_RobloxFace`;
      attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

      for (const s of [-1, 1]) {
        uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, skin, 'head', 14, 12);
        uv(`${prefix}_EarJewel_${s}`, s * (headW + 0.012), -0.002, 2.012, 0.011, 0.011, 0.014, gold, 'head', 10, 8);
      }

      // Shared Flowing Brown Hair for Both Queen Gown & Warrior Forms
      addFlowingHair(`${prefix}_Hair`, hairBrown, 1.54);

      // Helper to add the 4 colored Brilyantes (Tubig Green, Apoy Red, Lupa Brown+Yellow, Hangin Blue) onto a crown group
      const populateCrownBrilyantes = (parent: THREE.Group, baseY: number, baseZ: number, gemScale = 1.0) => {
        const crownSpecs = [
          { mat: brilyanteTubigGreen, secondMat: null, x: -0.066, y: baseY - 0.004, z: baseZ - 0.012 }, // Tubig (Green)
          { mat: brilyanteApoyRed, secondMat: null, x: -0.022, y: baseY + 0.006, z: baseZ },              // Apoy (Red)
          { mat: brilyanteLupaBrown, secondMat: brilyanteLupaYellow, x: 0.022, y: baseY + 0.006, z: baseZ }, // Lupa (Brown/Yellow combine)
          { mat: brilyanteHanginBlue, secondMat: null, x: 0.066, y: baseY - 0.004, z: baseZ - 0.012 },  // Hangin (Blue)
        ];
        for (const spec of crownSpecs) {
          const g = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.016 * gemScale, 0)), spec.mat);
          g.scale.set(0.8, 1.3, 0.65);
          g.position.set(spec.x, spec.y, spec.z);
          parent.add(g);
          if (spec.secondMat) {
            const innerY = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.013 * gemScale, 0)), spec.secondMat);
            innerY.scale.set(1.15, 0.85, 0.85);
            innerY.position.set(spec.x, spec.y, spec.z + 0.003);
            parent.add(innerY);
          }
        }
      };

      // FORM 1: GOWN ROYAL CROWN & SOVEREIGN EMERALD-GOLD DRESS
      const gHeadGroup = new THREE.Group();
      gHeadGroup.name = `${prefix}_GownHeadCrown`;
      const gDiadem = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [-0.172, 0.016, 0.02],
              [-0.152, 0.088, 0.105],
              [0, 0.104, 0.184],
              [0.152, 0.088, 0.105],
              [0.172, 0.016, 0.02],
            ],
            0.018,
            0.015,
          ),
        ),
        getMat(gold),
      );
      const gBackBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.174, 0.012, 10, 32)), getMat(gold));
      gBackBand.rotation.set(Math.PI / 2 - 0.08, 0, 0);
      gBackBand.position.set(0, 0.065, -0.01);
      gHeadGroup.add(gDiadem, gBackBand);

      // Graduated Sunburst Crown Spires
      const gSpireDefs: Array<[number, number, number, number, number]> = [
        [0, 0.165, 0.175, 0.13, 0],
        [-0.065, 0.145, 0.158, 0.095, -0.16],
        [0.065, 0.145, 0.158, 0.095, 0.16],
        [-0.125, 0.115, 0.122, 0.072, -0.32],
        [0.125, 0.115, 0.122, 0.072, 0.32],
      ];
      for (const [sx, sy, sz, h, rz] of gSpireDefs) {
        const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.016, h, 5)), getMat(gold));
        spire.position.set(sx, sy, sz);
        spire.rotation.set(-0.14, 0, -rz);
        gHeadGroup.add(spire);
      }
      for (const s of [-1, 1]) {
        const templeCrest = new THREE.Mesh(
          track(createDiamondBladeGeometry(new THREE.Vector3(s * 0.15, 0.06, 0.08), new THREE.Vector3(s * 0.24, 0.16, 0.11), 0.044, 0.012)),
          getMat(gold),
        );
        gHeadGroup.add(templeCrest);
      }
      populateCrownBrilyantes(gHeadGroup, 0.105, 0.194, 1.05);
      attachLocal(gHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
      markGown(gHeadGroup);

      // Gown Fitted Emerald-Jade Silk Bodice + Golden V-Filigree & Royal Sash
      const gBodiceGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.35],
            [0.214 * scaleBulk, -0.31],
            [waistW * 1.02, -0.13],
            [0.232 * scaleBulk, 0.05],
            [chestW * 1.02, 0.215],
            [0.168 * scaleBulk, 0.265],
            [0.01, 0.275],
          ],
          28,
        ),
      );
      gBodiceGeo.scale(1.12, 1.0, depthScale * 1.04);
      const gBodice = new THREE.Mesh(gBodiceGeo, getMat(royalSilk));
      gBodice.name = `${prefix}_GownBodice`;
      attachLocal(gBodice, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
      markGown(gBodice);
      frontChestArmor.push(gBodice);

      for (const s of [-1, 1]) {
        const gVTrim = tube(
          `${prefix}_GownBodiceFiligree_${s}`,
          [
            [s * 0.16 * scaleBulk, -0.165, 1.71],
            [s * 0.10 * scaleBulk, -0.196, 1.54],
            [s * 0.04 * scaleBulk, -0.182, 1.32],
          ],
          0.020,
          0.013,
          gold,
          'chest',
        );
        gVTrim.userData.partHeight = 1.55;
        markGown(gVTrim);
        frontChestArmor.push(gVTrim);
      }

      const gSash = tube(
        `${prefix}_GownRoyalSash`,
        [
          [-0.205 * scaleBulk, -0.145, 1.72],
          [0, -0.202, 1.49],
          [0.185 * scaleBulk, -0.160, 1.24],
        ],
        0.036,
        0.030,
        gold,
        'chest',
      );
      gSash.userData.partHeight = 1.52;
      markGown(gSash);
      frontChestArmor.push(gSash);

      const gBrooch = uv(`${prefix}_GownChestBrooch`, 0, -0.208, 1.58, 0.044, 0.022, 0.050, gold, 'chest', 14, 10);
      markGown(gBrooch);
      frontChestArmor.push(gBrooch);

      markGown(torus(`${prefix}_GownWaistObi`, 0, -0.01, 1.155, 0.198 * scaleBulk, 0.042, gold, [Math.PI / 2, 0, 0], 'pelvis'));
      markGown(uv(`${prefix}_GownWaistJewel`, 0, -0.215, 1.155, 0.044, 0.022, 0.048, brilyanteTubigGreen, 'pelvis', 12, 10));

      // Pleated Emerald-Jade Gown Skirt + Gold Petal Overskirt Trim + Flowing Royal Cape
      const gSkirtGroup = new THREE.Group();
      gSkirtGroup.name = `${prefix}_GownSkirtGroup`;
      const gSkirt = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.23 * scaleBulk, 0.54 * scaleBulk, 1.04, 0, Math.PI * 2, 36, 14, 10, 0.032, 0.06)),
        getMat(royalSilk),
      );
      const gOverskirtL = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.245 * scaleBulk, 0.51 * scaleBulk, 0.82, -Math.PI * 0.94, Math.PI * 0.72, 22, 10, 6, 0.028, 0.16)),
        getMat(gold),
      );
      const gOverskirtR = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.245 * scaleBulk, 0.51 * scaleBulk, 0.82, Math.PI * 0.22, Math.PI * 0.72, 22, 10, 6, 0.028, 0.16)),
        getMat(gold),
      );
      const gFrontTabard = new THREE.Mesh(
        track(createDrapedSkirtArcGeometry(0.155 * scaleBulk, 0.245 * scaleBulk, 0.88, -Math.PI * 0.16, Math.PI * 0.32, 10, 8, 4, 0.016, 0.20)),
        getMat(gold),
      );
      gSkirtGroup.add(gSkirt, gOverskirtL, gOverskirtR, gFrontTabard);
      attachLocal(gSkirtGroup, 'pelvis', bVec(0, 0, 1.14), undefined, 0.86);
      gSkirtGroup.userData.clothSway = 'side';
      capePanels.push(gSkirtGroup);
      markGown(gSkirtGroup);

      const gRoyalCape = drapedCloth(
        `${prefix}_GownRoyalCape`,
        0,
        0.04,
        1.72,
        0.24 * scaleBulk,
        0.58 * scaleBulk,
        1.28,
        Math.PI * 0.64,
        Math.PI * 0.72,
        10,
        0.034,
        0.16,
        royalSilk,
        'chest',
      );
      capePanels.push(gRoyalCape);
      markGown(gRoyalCape);

      // FORM 2: WARRIOR ARMOR CROWN, CRIMSON-GOLD CUIRASS & BATTLE CAPE
      const wHeadGroup = new THREE.Group();
      wHeadGroup.name = `${prefix}_WarriorHeadGroup`;
      const wBand = new THREE.Mesh(
        track(
          createCurvedTubeGeometry(
            [
              [-0.172, 0.015, 0.02],
              [-0.152, 0.088, 0.105],
              [0, 0.106, 0.184],
              [0.152, 0.088, 0.105],
              [0.172, 0.015, 0.02],
            ],
            0.020,
            0.016,
          ),
        ),
        getMat(gold),
      );
      const wBackBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.174, 0.014, 10, 32)), getMat(gold));
      wBackBand.rotation.set(Math.PI / 2 - 0.06, 0, 0);
      wBackBand.position.set(0, 0.068, -0.01);
      const wCenterSpire = new THREE.Mesh(track(new THREE.ConeGeometry(0.024, 0.17, 5)), getMat(gold));
      wCenterSpire.position.set(0, 0.185, 0.17);
      wCenterSpire.rotation.x = -0.15;
      wHeadGroup.add(wBand, wBackBand, wCenterSpire);

      for (const s of [-1, 1]) {
        const wWingA = new THREE.Mesh(
          track(createDiamondBladeGeometry(new THREE.Vector3(s * 0.15, 0.04, 0.06), new THREE.Vector3(s * 0.28, 0.26, 0.14), 0.062, 0.014)),
          getMat(gold),
        );
        const wWingB = new THREE.Mesh(
          track(createDiamondBladeGeometry(new THREE.Vector3(s * 0.13, 0.07, 0.11), new THREE.Vector3(s * 0.21, 0.22, 0.17), 0.044, 0.012)),
          getMat(crimsonArmor),
        );
        wHeadGroup.add(wWingA, wWingB);
      }
      populateCrownBrilyantes(wHeadGroup, 0.106, 0.194, 1.05);
      attachLocal(wHeadGroup, 'head', bVec(0, 0, 2.045), undefined, 2.20);
      markWarrior(wHeadGroup);

      // Warrior Crimson-Gold Cuirass & Armored Corset
      const wCuirassGeo = track(
        createLatheLimbGeometry(
          [
            [0.01, -0.095],
            [0.208 * scaleBulk, -0.088],
            [0.226 * scaleBulk, 0.045],
            [chestW * 1.01, 0.175],
            [0.158 * scaleBulk, 0.228],
            [0.01, 0.238],
          ],
          28,
        ),
      );
      wCuirassGeo.scale(1.10, 1.0, depthScale * 1.05);
      const wCuirass = new THREE.Mesh(wCuirassGeo, getMat(crimsonArmor));
      wCuirass.name = `${prefix}_WarriorCuirass`;
      attachLocal(wCuirass, 'chest', bVec(0, 0, 1.48), undefined, 1.54);
      markWarrior(wCuirass);
      frontChestArmor.push(wCuirass);

      const wBreastplate = armorPlate(`${prefix}_WarriorGoldPlate`, 0, -0.180, 1.56, 0.44 * scaleBulk, 0.22 * scaleBulk, 0.29, 0.050, gold, 'chest', [0.09, 0, 0]);
      markWarrior(wBreastplate);
      frontChestArmor.push(wBreastplate);

      const wKeel = armorPlate(`${prefix}_WarriorKeel`, 0, -0.214, 1.54, 0.09 * scaleBulk, 0.04 * scaleBulk, 0.31, 0.024, gold, 'chest', [0.09, 0, 0]);
      markWarrior(wKeel);
      frontChestArmor.push(wKeel);

      const motherGem = addBrilyante(`${prefix}_MotherGem`, 0, -0.242, 1.57, brilyanteLupaYellow, 'chest', 1.25);
      markWarrior(motherGem);
      frontChestArmor.push(motherGem);

      const wCorsetGeo = track(
        createLatheLimbGeometry(
          [
            [waistW * 1.18, -0.14],
            [waistW * 1.03, -0.02],
            [waistW * 1.15, 0.11],
          ],
          24,
        ),
      );
      wCorsetGeo.scale(1.12, 1.0, depthScale * 1.04);
      const wCorset = new THREE.Mesh(wCorsetGeo, getMat(crimsonArmor));
      wCorset.name = `${prefix}_WarriorCorset`;
      markWarrior(attachLocal(wCorset, 'spine', bVec(0, 0, 1.29), undefined, 1.29));

      markWarrior(torus(`${prefix}_WarriorBelt`, 0, -0.01, 1.145, 0.220 * scaleBulk, 0.036, gold, [Math.PI / 2, 0, 0], 'pelvis'));
      markWarrior(armorPlate(`${prefix}_WarriorBeltBuckle`, 0, -0.195, 1.148, 0.155, 0.105, 0.130, 0.028, crimsonArmor, 'pelvis'));

      // Warrior Battle Peplum, Tabard, Kilt & Crimson Cape
      const wTabard = markWarrior(
        drapedCloth(`${prefix}_WarriorTabard`, 0, 0, 1.15, 0.155 * scaleBulk, 0.215 * scaleBulk, 0.46, -Math.PI * 0.17, Math.PI * 0.34, 4, 0.018, 0.20, crimsonArmor, 'pelvis'),
      );
      wTabard.userData.clothSway = 'front';
      capePanels.push(wTabard);

      for (const [side, tStart] of [['L', -Math.PI * 0.92], ['R', Math.PI * 0.24]] as const) {
        const wPeplum = markWarrior(
          drapedCloth(`${prefix}_WarriorPeplum_${side}`, 0, 0, 1.155, 0.245 * scaleBulk, 0.38 * scaleBulk, 0.40, tStart, Math.PI * 0.68, 6, 0.026, 0.16, gold, 'pelvis'),
        );
        wPeplum.userData.clothSway = 'side';
        capePanels.push(wPeplum);
      }

      const wBackKilt = markWarrior(
        drapedCloth(`${prefix}_WarriorBackKilt`, 0, 0, 1.15, 0.21 * scaleBulk, 0.34 * scaleBulk, 0.48, Math.PI * 0.72, Math.PI * 0.56, 5, 0.022, 0.16, crimsonArmor, 'pelvis'),
      );
      wBackKilt.userData.clothSway = 'side';
      capePanels.push(wBackKilt);

      const wCape = markWarrior(
        drapedCloth(`${prefix}_WarriorBattleCape`, 0, 0.04, 1.72, 0.24 * scaleBulk, 0.52 * scaleBulk, 0.96, Math.PI * 0.64, Math.PI * 0.72, 10, 0.030, 0.16, crimsonArmor, 'chest'),
      );
      capePanels.push(wCape);

      // Sculpted Limbs: Arms, Hands, Pauldrons, Legs & Footwear
      const armR = 0.090;
      const upperArmGeo = track(
        createLatheLimbGeometry([
          [armR * 0.94 * scaleBulk, -0.15],
          [armR * 1.02 * scaleBulk, 0.0],
          [armR * 0.96 * scaleBulk, 0.14],
        ]),
      );
      const forearmGeo = track(
        createLatheLimbGeometry([
          [armR * 1.04 * scaleBulk, -0.15],
          [armR * 0.96 * scaleBulk, 0.0],
          [armR * 0.86 * scaleBulk, 0.14],
        ]),
      );
      const pauldronGeo = track(createLayeredPauldronGeometry(0.19 * scaleBulk));

      for (const [side, x] of [['L', -0.43], ['R', 0.43]] as const) {
        const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
        const faBone = side === 'L' ? 'forearmL' : 'forearmR';
        const haBone = side === 'L' ? 'handL' : 'handR';
        const sxSign = side === 'L' ? -1 : 1;
        const tilt = side === 'L' ? 0.48 : -0.48;

        const uaSkin = new THREE.Mesh(upperArmGeo, getMat(skin));
        attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51));
        const faSkin = new THREE.Mesh(forearmGeo, getMat(skin));
        attachLocal(faSkin, faBone, bVec(x, 0, 1.23));
        buildSculptedHand(prefix, side, sxSign * 0.47, skin, gold, haBone, false);

        // Gown armlets & silk wrist cuffs
        markGown(torus(`${prefix}_${side}_GownArmlet`, x, 0, 1.56, armR * 1.07 * scaleBulk, 0.013, gold, [Math.PI / 2 + 0.14, 0, 0], uaBone));
        markGown(uv(`${prefix}_${side}_GownShoulderSilk`, x * 0.96, 0, 1.67, armR * 1.16 * scaleBulk, armR * 1.16 * scaleBulk, armR * 0.70, royalSilk, uaBone, 14, 10));
        markGown(torus(`${prefix}_${side}_GownWristCuff`, x, 0, 1.17, armR * 0.98 * scaleBulk, 0.015, gold, [Math.PI / 2, 0, 0], faBone));

        // Warrior Pauldrons, Bicep Guard & Forearm Vambraces
        const pauldronGroup = new THREE.Group();
        pauldronGroup.name = `${prefix}_WarriorPauldron_${side}`;
        const pMain = new THREE.Mesh(pauldronGeo, getMat(crimsonArmor));
        pMain.rotation.z = tilt;
        const pRim = new THREE.Mesh(pauldronGeo, getMat(gold));
        pRim.scale.set(1.06, 0.46, 1.06);
        pRim.position.y = 0.04;
        pRim.rotation.z = tilt * 1.12;
        const pWing = new THREE.Mesh(
          track(createDiamondBladeGeometry(new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(sxSign * 0.14, 0.22, -0.04), 0.095, 0.014)),
          getMat(gold),
        );
        pauldronGroup.add(pMain, pRim, pWing);
        attachLocal(pauldronGroup, uaBone, bVec(x * 0.93, 0, 1.68), undefined, 1.68);
        markWarrior(pauldronGroup);

        markWarrior(armorPlate(`${prefix}_${side}_BicepGuard`, x + sxSign * 0.042, -0.028, 1.50, 0.088, 0.076, 0.16, 0.020, gold, uaBone, [0, sxSign * 0.25, 0]));
        markWarrior(armorPlate(`${prefix}_${side}_Vambrace`, x + sxSign * 0.036, -0.028, 1.23, 0.092, 0.076, 0.22, 0.022, crimsonArmor, faBone, [0, sxSign * 0.2, 0]));
        markWarrior(torus(`${prefix}_${side}_VambraceGoldRim`, x, 0, 1.16, armR * 1.04 * scaleBulk, 0.014, gold, [Math.PI / 2, 0, 0], faBone));
      }

      const thighGeo = track(
        createLatheLimbGeometry([
          [0.100 * scaleBulk, -0.22],
          [0.124 * scaleBulk, -0.05],
          [0.144 * scaleBulk, 0.12],
          [0.128 * scaleBulk, 0.22],
        ]),
      );
      const shinGeo = track(
        createLatheLimbGeometry([
          [0.090 * scaleBulk, -0.20],
          [0.110 * scaleBulk, 0.03],
          [0.104 * scaleBulk, 0.18],
        ]),
      );
      const shinGreaveGeo = track(
        createLatheLimbGeometry([
          [0.104 * scaleBulk, -0.19],
          [0.124 * scaleBulk, 0.03],
          [0.118 * scaleBulk, 0.17],
        ]),
      );

      for (const [side, x] of [['L', -0.17], ['R', 0.17]] as const) {
        const thighBone = side === 'L' ? 'thighL' : 'thighR';
        const shinBone = side === 'L' ? 'shinL' : 'shinR';
        const footBone = side === 'L' ? 'footL' : 'footR';
        const sxSign = side === 'L' ? -1 : 1;

        const tSkin = new THREE.Mesh(thighGeo, getMat(skin));
        attachLocal(tSkin, thighBone, bVec(x, 0, 0.84), undefined, 0.84);
        const sSkin = new THREE.Mesh(shinGeo, getMat(skin));
        attachLocal(sSkin, shinBone, bVec(x, 0, 0.48), undefined, 0.48);

        // Gown Royal Emerald-Gold Slippers
        markGown(cube(`${prefix}_${side}_GownShoe`, x, -0.048, 0.125, 0.150, 0.220, 0.095, royalSilk, 0.028, footBone));
        markGown(uv(`${prefix}_${side}_GownShoeGem`, x, -0.135, 0.132, 0.034, 0.024, 0.030, gold, footBone, 12, 8));

        // Warrior Crimson-Gold Greaves, Thigh Tassets & Sabatons
        markWarrior(armorPlate(`${prefix}_${side}_ThighGuard`, x + sxSign * 0.052, -0.090, 0.86, 0.12, 0.095, 0.21, 0.024, crimsonArmor, thighBone, [0.06, sxSign * 0.26, 0]));
        const greave = new THREE.Mesh(shinGreaveGeo, getMat(crimsonArmor));
        markWarrior(attachLocal(greave, shinBone, bVec(x, 0, 0.48), undefined, 0.48));
        markWarrior(armorPlate(`${prefix}_${side}_KneeCop`, x, -0.120, 0.66, 0.135, 0.090, 0.135, 0.030, gold, thighBone, [0.12, 0, 0]));
        markWarrior(armorPlate(`${prefix}_${side}_GreaveTrim`, x, -0.128, 0.45, 0.048, 0.030, 0.24, 0.016, gold, shinBone));
        markWarrior(cube(`${prefix}_${side}_WarriorBoot`, x, -0.052, 0.125, 0.160, 0.235, 0.105, crimsonArmor, 0.030, footBone));
        markWarrior(armorPlate(`${prefix}_${side}_SabatonCap`, x, -0.092, 0.162, 0.135, 0.155, 0.110, 0.024, gold, footBone, [-0.55, 0, 0]));
      }
    };

    buildMineaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'cassiopea') {
    // CASSIOPEA: First Queen & Seer — Royal Blue Diwata Regalia (Open Elemental Hands)
    buildCassiopeaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'gargan') {
    // GARGAN: Wielder of the Dark Gem — Human Dark Warlord with Open-Face Horned Crown (Open Hands)
    buildSculptedBody('GARGAN', mats.skin2, mats.black, mats.violet, mats.clothVoid, mats.irisViolet, 'male', 1.10, 'full', 'warcoat');
    addFlowingHair('GARGAN', mats.hairDark, 1.80);
    torus('GARGAN_WarCirclet', 0, -0.01, 2.19, 0.186, 0.018, mats.black, [Math.PI / 2 - 0.1, 0, 0], 'head');
    for (const x of [-0.155, 0.155]) {
      tube(`GARGAN_VoidHorn_${x}`, [[x, 0.01, 2.19], [x * 2.0, 0.06, 2.40], [x * 1.6, -0.06, 2.64]], 0.052, 0.007, mats.violet, 'head');
    }
    frontChestArmor.push(addBrilyante('GARGAN_DarkGem', 0, -0.245, 1.56, mats.violet, 'chest', 1.28));
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'adhara') {
    // ADHARA: Soul Keeper — Spectral Teal Shroud, Forehead Crown (Open Hands)
    buildSculptedBody('ADHARA', mats.skin, mats.black, mats.storm, mats.clothSoul, mats.irisBlue, 'female', 0.92, 'split', 'oracleDrape');
    addFlowingHair('ADHARA', mats.hairDark, 1.54);
    torus('ADHARA_SoulCirclet', 0, -0.02, 2.19, 0.178, 0.016, mats.storm, [Math.PI / 2 - 0.1, 0, 0], 'head');
    for (const s of [-1, 1]) {
      tube(`ADHARA_CrownHorn_${s}`, [[s * 0.145, -0.04, 2.19], [s * 0.26, 0.02, 2.38], [s * 0.18, 0.1, 2.52]], 0.032, 0.005, mats.storm, 'head');
    }
    frontChestArmor.push(addBrilyante('ADHARA_SoulVessel', 0, -0.24, 1.56, mats.storm, 'chest', 1.2));

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'avria') {
    // AVRIA: Supreme Hara of Etheria — Velvet Gown / Crescent-Helm Battle Armor (Open Hands)
    buildAvriaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'ether') {
    // =========================================================================
    // ETHER: Serpent Goddess of Etheria (Dual-Costume System — Unarmed, No Tail)
    // 1. ETHER NORMAL OUTFIT (Bathaluman Ceremonial Robes)
    // 2. ETHER WARRIOR OUTFIT (Biomechanical Battle Armor)
    // =========================================================================
    const prefix = 'ETHER';
    const scaleBulk = 0.89;
    const waistW = 0.152 * scaleBulk;
    const chestW = 0.252 * scaleBulk;
    const depthScale = 0.72;

    // 1. Anatomical Skin Core: Chest, Midriff, Pelvis, Neck, Head & Face
    const torsoSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.14],
          [0.195 * scaleBulk, -0.12],
          [0.218 * scaleBulk, 0.04],
          [chestW, 0.22],
          [0.168 * scaleBulk, 0.31],
          [0.098, 0.345],
        ],
        28,
      ),
    );
    torsoSkinGeo.scale(1.1, 1.0, depthScale);
    const torsoSkinMesh = new THREE.Mesh(torsoSkinGeo, getMat(mats.skin));
    torsoSkinMesh.name = `${prefix}_SkinTorso`;
    attachLocal(torsoSkinMesh, 'chest', bVec(0, 0, 1.48));

    // Toned bare midriff skin on spine (visible between Warrior cuirass & belt)
    const abSkinGeo = track(
      createLatheLimbGeometry(
        [
          [0.175 * scaleBulk, -0.14],
          [waistW, -0.02],
          [0.195 * scaleBulk, 0.11],
        ],
        24,
      ),
    );
    abSkinGeo.scale(1.1, 1.0, depthScale);
    const abSkinMesh = new THREE.Mesh(abSkinGeo, getMat(mats.skin));
    abSkinMesh.name = `${prefix}_SkinMidriff`;
    attachLocal(abSkinMesh, 'spine', bVec(0, 0, 1.29), undefined, 1.29);

    uv(`${prefix}_pelvis`, 0, 0, 1.0, 0.232 * scaleBulk, 0.172 * scaleBulk, 0.18, mats.etherWarriorUnderSuit, 'pelvis');

    // Neck
    const neckGeo = track(
      createLatheLimbGeometry(
        [
          [0.086, -0.08],
          [0.080, 0.02],
          [0.082, 0.11],
        ],
        20,
      ),
    );
    const neckMesh = new THREE.Mesh(neckGeo, getMat(mats.skin));
    neckMesh.name = `${prefix}_neck`;
    attachLocal(neckMesh, 'neck', bVec(0, 0, 1.84));

    // Head + Stylized Face Texture + Ears (properly anchored to head bone)
    const headW = 0.162;
    const headGeo = track(createHumanHeadGeometry(true));
    const headMesh = new THREE.Mesh(headGeo, getMat(mats.skin));
    headMesh.name = `${prefix}_HumanHead`;
    attachLocal(headMesh, 'head', bVec(0, 0, 2.045));

    const faceTex = trackTex(createRobloxFaceTexture(id, true));
    const faceGeo = track(createFaceOverlayGeometry(true, headW));
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.30,
      depthWrite: false,
    });
    faceMat.userData.baseEmissive = faceMat.emissive.clone();
    faceMat.userData.baseEmissiveIntensity = faceMat.emissiveIntensity;
    clonedMaterials.set(faceMat, faceMat);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = `${prefix}_Face`;
    attachLocal(faceMesh, 'head', bVec(0, 0, 2.042));

    for (const s of [-1, 1]) {
      uv(`${prefix}_HumanEar_${s}`, s * (headW + 0.004), 0.002, 2.045, 0.015, 0.024, 0.032, mats.skin, 'head', 14, 12);
    }

    // Bare Thighs, Shins & Boots Base (aligned with thigh/shin/foot bones)
    const thighGeo = track(
      createLatheLimbGeometry([
        [0.104 * scaleBulk, -0.22],
        [0.128 * scaleBulk, -0.05],
        [0.148 * scaleBulk, 0.12],
        [0.132 * scaleBulk, 0.22],
      ]),
    );
    const shinGeo = track(
      createLatheLimbGeometry([
        [0.092 * scaleBulk, -0.20],
        [0.114 * scaleBulk, 0.03],
        [0.108 * scaleBulk, 0.18],
      ]),
    );
    for (const [side, x] of [['L', -0.17], ['R', 0.17]] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      const tSkin = new THREE.Mesh(thighGeo, getMat(mats.skin));
      attachLocal(tSkin, thighBone, bVec(x, 0, 0.84), undefined, 0.84);
      const sSkin = new THREE.Mesh(shinGeo, getMat(mats.skin));
      attachLocal(sSkin, shinBone, bVec(x, 0, 0.48), undefined, 0.48);

      // Boots + Toe caps
      cube(`${prefix}_${side}_Boot`, x, -0.055, 0.125, 0.155, 0.225, 0.105, mats.etherWarriorUnderSuit, 0.032, footBone);
      uv(`${prefix}_${side}_BootToe`, x, -0.142, 0.12, 0.068, 0.068, 0.048, mats.etherHornBronze, footBone, 14, 10);
    }

    // Bare Arms & Open Sculpted Hands (aligned with upperArm/forearm/hand bones at x = ±0.43)
    const armR = 0.088 * scaleBulk;
    const uaGeo = track(
      createLatheLimbGeometry([
        [armR * 0.94, -0.15],
        [armR * 1.02, 0.0],
        [armR * 0.96, 0.14],
      ]),
    );
    const faGeo = track(
      createLatheLimbGeometry([
        [armR * 1.06, -0.15],
        [armR * 0.98, 0.0],
        [armR * 0.88, 0.14],
      ]),
    );
    for (const [side, x] of [['L', -0.43], ['R', 0.43]] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const haBone = side === 'L' ? 'handL' : 'handR';
      const sxSign = side === 'L' ? -1 : 1;
      const uaSkin = new THREE.Mesh(uaGeo, getMat(mats.skin));
      attachLocal(uaSkin, uaBone, bVec(x, 0, 1.51), undefined, 1.51);
      const faSkin = new THREE.Mesh(faGeo, getMat(mats.skin));
      attachLocal(faSkin, faBone, bVec(x, 0, 1.23), undefined, 1.23);
      buildSculptedHand(prefix, side, sxSign * 0.47, mats.skin, mats.etherRobeGoldBrocade, haBone, false);
    }

    // -------------------------------------------------------------------------
    // 2. NORMAL OUTFIT: BATHALUMAN CEREMONIAL ROBES (Anchored directly to bones)
    // -------------------------------------------------------------------------
    for (const [s, x] of [[-1, -0.09], [1, 0.09]] as const) {
      markGown(
        tube(
          `${prefix}_GownHorn_${s}`,
          [
            [x * 1.15, -0.03, 2.17],
            [x * 2.15, 0.04, 2.36],
            [x * 1.70, 0.13, 2.57],
            [x * 1.22, 0.17, 2.70],
          ],
          0.038,
          0.008,
          mats.etherHornBronze,
          'head',
        ),
      );
      markGown(torus(`${prefix}_HornBase_${s}`, x * 1.15, -0.03, 2.17, 0.042, 0.010, mats.etherHornBronze, [0.3, s * 0.4, 0], 'head'));

      // Side veils framing cheeks down to shoulders (centered outward ±X)
      const sideVeil = markGown(
        drapedCloth(
          `${prefix}_GownSideVeil_${s}`,
          x * 1.82,
          0.0,
          2.14,
          0.036,
          0.078,
          0.42,
          s < 0 ? -Math.PI * 0.72 : Math.PI * 0.28,
          Math.PI * 0.44,
          5,
          0.012,
          0.10,
          mats.etherSideVeil,
          'head',
        ),
      );
      capePanels.push(sideVeil);
    }

    markGown(armorPlate(`${prefix}_GownDiadem`, 0, -0.172, 2.19, 0.16, 0.05, 0.03, 0.015, mats.etherHornBronze, 'head', [-0.15, 0, 0]));
    markGown(uv(`${prefix}_GownCrownGem`, 0, -0.178, 2.19, 0.024, 0.024, 0.024, mats.etherVenomGreen, 'head', 10, 8));
    markGown(uv(`${prefix}_GownHairCap`, 0, 0.022, 2.12, 0.180, 0.182, 0.120, mats.hairDark, 'head', 24, 16));
    const gBackHair = markGown(
      drapedCloth(
        `${prefix}_GownBackHair`,
        0,
        0.022,
        2.09,
        0.165,
        0.24,
        0.72,
        -Math.PI * 0.42,
        Math.PI * 0.84,
        6,
        0.018,
        0.10,
        mats.hairDark,
        'head',
      ),
    );
    capePanels.push(gBackHair);

    // Glossy black cuirass vest (scaled slightly outside skin, sweetheart collar reveal above 1.66)
    const gBodiceGeo = track(
      createLatheLimbGeometry(
        [
          [0.01, -0.35],
          [0.214 * scaleBulk, -0.31],
          [waistW * 1.06, -0.13],
          [0.228 * scaleBulk, 0.05],
          [chestW * 1.045, 0.18],
          [0.145 * scaleBulk, 0.24],
        ],
        28,
      ),
    );
    gBodiceGeo.scale(1.13, 1.0, depthScale * 1.06);
    const gBodice = new THREE.Mesh(gBodiceGeo, getMat(mats.etherGlossyBlackCuirass));
    gBodice.name = `${prefix}_GownCuirass`;
    attachLocal(gBodice, 'chest', bVec(0, 0, 1.48));
    markGown(gBodice);
    frontChestArmor.push(gBodice);

    // Crimson cross-hatched filigree & central chest brooch on glossy black cuirass
    for (const s of [-1, 1]) {
      markGown(
        tube(
          `${prefix}_ChestFiligree_${s}`,
          [
            [s * 0.14, -0.175, 1.66],
            [s * 0.06, -0.195, 1.50],
            [0, -0.20, 1.34],
          ],
          0.013,
          0.008,
          mats.etherRobeCrimson,
          'chest',
        ),
      );
      markGown(
        tube(
          `${prefix}_ChestFiligreeLower_${s}`,
          [
            [0, -0.20, 1.56],
            [s * 0.12, -0.185, 1.44],
            [s * 0.16, -0.14, 1.30],
          ],
          0.011,
          0.007,
          mats.etherRobeGoldBrocade,
          'chest',
        ),
      );
      markGown(
        tube(
          `${prefix}_MantleTrim_${s}`,
          [
            [s * 0.10, -0.15, 1.73],
            [s * 0.23, -0.06, 1.70],
            [s * 0.20, 0.09, 1.69],
          ],
          0.024,
          0.014,
          mats.etherRobeGoldBrocade,
          'chest',
        ),
      );
    }
    markGown(uv(`${prefix}_GownChestBrooch`, 0, -0.205, 1.54, 0.032, 0.020, 0.038, mats.etherVenomGreen, 'chest', 12, 10));

    // Royal ceremonial crimson back mantle cape (-Z BACK via theta centered at 0!)
    const gCape = markGown(
      drapedCloth(
        `${prefix}_BathalumanCape`,
        0,
        0.08,
        1.70,
        0.26 * scaleBulk,
        0.58 * scaleBulk,
        1.42,
        -Math.PI * 0.45,
        Math.PI * 0.90,
        10,
        0.028,
        0.14,
        mats.etherRobeCrimson,
        'chest',
        [0.08, 0, 0],
      ),
    );
    capePanels.push(gCape);

    // Wide flowing crimson & gold-brocade bell sleeves aligned at x = ±0.43
    for (const [side, x] of [['L', -0.43], ['R', 0.43]] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const sxSign = side === 'L' ? -1 : 1;

      markGown(rod(`${prefix}_GownUpperSleeve_${side}`, [x, 0, 1.66], [x, 0, 1.38], 0.096, mats.etherRobeCrimson, uaBone, 14, 0.090));

      const gBellSleeveOuter = markGown(
        drapedCloth(
          `${prefix}_BellSleeveOuter_${side}`,
          x,
          0,
          1.38,
          0.096,
          0.22,
          0.38,
          sxSign < 0 ? -Math.PI * 0.85 : Math.PI * 0.15,
          Math.PI * 0.70,
          6,
          0.022,
          0.12,
          mats.etherRobeCrimson,
          faBone,
        ),
      );
      capePanels.push(gBellSleeveOuter);

      const gBellSleeveInner = markGown(
        drapedCloth(
          `${prefix}_BellSleeveInner_${side}`,
          x,
          0,
          1.378,
          0.092,
          0.212,
          0.375,
          sxSign < 0 ? -Math.PI * 0.82 : Math.PI * 0.18,
          Math.PI * 0.64,
          6,
          0.020,
          0.12,
          mats.etherRobeGoldBrocade,
          faBone,
        ),
      );
      capePanels.push(gBellSleeveInner);

      markGown(torus(`${prefix}_GownWristCoil_${side}`, x, 0, 1.15, 0.088, 0.014, mats.etherRobeGoldBrocade, [Math.PI / 2 + 0.12, 0, 0], faBone));
    }

    // Regal Ceremonial Gown Skirt & Front Tabard (NO serpent tail!)
    markGown(torus(`${prefix}_GownObi`, 0, -0.01, 1.15, 0.22 * scaleBulk, 0.036, mats.etherRobeGoldBrocade, [Math.PI / 2, 0, 0], 'pelvis'));
    markGown(uv(`${prefix}_GownObiGem`, 0, -0.228, 1.15, 0.036, 0.022, 0.042, mats.etherVenomGreen, 'pelvis', 12, 10));

    const gSkirt = markGown(
      drapedCloth(
        `${prefix}_BathalumanSkirt`,
        0,
        0,
        1.14,
        0.225 * scaleBulk,
        0.52 * scaleBulk,
        0.96,
        0,
        Math.PI * 2,
        24,
        0.028,
        0.10,
        mats.etherRobeCrimson,
        'pelvis',
      ),
    );
    capePanels.push(gSkirt);

    // Front ceremonial black/gold tabard centered at +Z FRONT (theta = Math.PI) OUTSIDE skirt radius!
    const gFrontTabard = markGown(
      drapedCloth(
        `${prefix}_GownFrontTabard`,
        0,
        0,
        1.15,
        0.236 * scaleBulk,
        0.46 * scaleBulk,
        0.88,
        Math.PI * 0.85,
        Math.PI * 0.30,
        5,
        0.018,
        0.20,
        mats.etherGlossyBlackCuirass,
        'pelvis',
      ),
    );
    gFrontTabard.userData.clothSway = 'front';
    capePanels.push(gFrontTabard);

    const gFrontTabardGold = markGown(
      drapedCloth(
        `${prefix}_GownFrontTabardGold`,
        0,
        0,
        1.148,
        0.242 * scaleBulk,
        0.475 * scaleBulk,
        0.89,
        Math.PI * 0.90,
        Math.PI * 0.20,
        3,
        0.014,
        0.22,
        mats.etherRobeGoldBrocade,
        'pelvis',
      ),
    );
    gFrontTabardGold.userData.clothSway = 'front';
    capePanels.push(gFrontTabardGold);

    // -------------------------------------------------------------------------
    // 3. WARRIOR OUTFIT: BIOMECHANICAL BATTLE ARMOR (Anchored directly to bones)
    // -------------------------------------------------------------------------
    for (const [idx, zPos, hLen] of [[0, 2.21, 0.14], [1, 2.25, 0.20], [2, 2.27, 0.16], [3, 2.25, 0.12]] as const) {
      markWarrior(
        blade(
          `${prefix}_WarriorSpine_${idx}`,
          [0, -0.10 + idx * 0.055, zPos],
          [0, -0.04 + idx * 0.075, zPos + hLen],
          0.036,
          mats.etherWarriorSpine,
          'head',
          0.012,
        ),
      );
    }
    for (const [s, x] of [[-1, -0.168], [1, 0.168]] as const) {
      markWarrior(
        blade(
          `${prefix}_WarriorEarWing_${s}`,
          [x, -0.04, 2.11],
          [x * 1.48, 0.08, 2.26],
          0.062,
          mats.etherWarriorSpine,
          'head',
          0.014,
        ),
      );
      if (s > 0) {
        for (const [dy, dz, scaleSz] of [[-0.07, 2.04, 0.015], [-0.04, 2.08, 0.013], [-0.01, 2.12, 0.011], [-0.06, 2.09, 0.012]] as const) {
          markWarrior(uv(`${prefix}_CheekScale_${dy}`, x * 0.96, dy, dz, scaleSz, scaleSz * 1.4, 0.006, mats.crimson, 'head', 8, 6));
        }
      }
    }

    markWarrior(uv(`${prefix}_WarriorHairCap`, 0, 0.022, 2.12, 0.178, 0.180, 0.118, mats.hairDark, 'head', 24, 16));
    const wBackMane = markWarrior(
      drapedCloth(
        `${prefix}_WarriorMane`,
        0,
        0.024,
        2.09,
        0.155,
        0.21,
        0.84,
        -Math.PI * 0.36,
        Math.PI * 0.72,
        6,
        0.020,
        0.12,
        mats.hairDark,
        'head',
      ),
    );
    capePanels.push(wBackMane);

    // Sculpted Biomechanical Upper Chest Cuirass (z = 1.38..1.68 — exposes bare collarbones above & bare midriff below!)
    const wCuirassGeo = track(
      createLatheLimbGeometry(
        [
          [waistW * 1.12, -0.10],
          [0.228 * scaleBulk, 0.03],
          [chestW * 1.05, 0.16],
          [0.188 * scaleBulk, 0.23],
        ],
        28,
      ),
    );
    wCuirassGeo.scale(1.13, 1.0, depthScale * 1.06);
    const wCuirass = new THREE.Mesh(wCuirassGeo, getMat(mats.etherWarriorCuirass));
    wCuirass.name = `${prefix}_WarriorCuirass`;
    attachLocal(wCuirass, 'chest', bVec(0, 0, 1.48));
    markWarrior(wCuirass);
    frontChestArmor.push(wCuirass);

    for (const s of [-1, 1]) {
      markWarrior(
        armorPlate(
          `${prefix}_WarriorChestPlate_${s}`,
          s * 0.112 * scaleBulk,
          -0.188,
          1.56,
          0.15 * scaleBulk,
          0.138 * scaleBulk,
          0.036,
          0.022,
          mats.etherWarriorCuirass,
          'chest',
          [0.18, s * 0.18, s * -0.12],
        ),
      );
      markWarrior(
        tube(
          `${prefix}_WarriorFlutedRidge_${s}`,
          [
            [s * 0.03 * scaleBulk, -0.21, 1.64],
            [s * 0.12 * scaleBulk, -0.20, 1.54],
            [s * 0.18 * scaleBulk, -0.16, 1.44],
          ],
          0.015,
          0.009,
          mats.etherWarriorTrim,
          'chest',
        ),
      );
      markWarrior(
        tube(
          `${prefix}_WarriorUnderBustRib_${s}`,
          [
            [0, -0.20, 1.42],
            [s * 0.11 * scaleBulk, -0.18, 1.39],
            [s * 0.17 * scaleBulk, -0.12, 1.37],
          ],
          0.014,
          0.008,
          mats.etherWarriorTrim,
          'chest',
        ),
      );
    }

    markWarrior(blade(`${prefix}_WarriorSternumCrest`, [0, -0.21, 1.40], [0, -0.22, 1.67], 0.046, mats.etherWarriorTrim, 'chest', 0.018));
    frontChestArmor.push(markWarrior(addBrilyante(`${prefix}_EtherVenomCore`, 0, -0.23, 1.55, mats.etherVenomGreen, 'chest', 1.15)));

    // Pauldrons, Bicep Serpent Armlets & Forearm Gauntlets (aligned at x = ±0.43)
    for (const [side, x] of [['L', -0.43], ['R', 0.43]] as const) {
      const uaBone = side === 'L' ? 'upperArmL' : 'upperArmR';
      const faBone = side === 'L' ? 'forearmL' : 'forearmR';
      const sxSign = side === 'L' ? -1 : 1;

      const pauldronGroup = new THREE.Group();
      pauldronGroup.name = `${prefix}_WarriorPauldronGroup_${side}`;
      const pauldron = new THREE.Mesh(
        track(createArmorPlateGeometry(0.19, 0.16, 0.08, 0.036, 0.014)),
        getMat(mats.etherWarriorCuirass),
      );
      pauldron.position.set(sxSign * 0.03, 0.04, 0);
      pauldron.rotation.z = sxSign * -0.38;
      pauldronGroup.add(pauldron);
      attachLocal(pauldronGroup, uaBone, bVec(x, 0, 1.66), undefined, 1.66);
      markWarrior(pauldronGroup);

      for (const rOffset of [-0.035, 0.02]) {
        markWarrior(
          tube(
            `${prefix}_PauldRib_${side}_${rOffset}`,
            [
              [x + sxSign * 0.01, -0.05 + rOffset, 1.69],
              [x + sxSign * 0.07, 0.0 + rOffset, 1.72],
              [x + sxSign * 0.13, 0.05 + rOffset, 1.68],
            ],
            0.010,
            0.006,
            mats.etherWarriorTrim,
            uaBone,
          ),
        );
      }

      markWarrior(torus(`${prefix}_WarriorBicepCoil_${side}`, x, 0, 1.50, armR * 1.12, 0.013, mats.etherWarriorTrim, [Math.PI / 2 + 0.14, 0, 0], uaBone));
      markWarrior(armorPlate(`${prefix}_WarriorGauntlet_${side}`, x + sxSign * 0.048, -0.042, 1.22, 0.102, 0.084, 0.22, 0.022, mats.etherWarriorCuirass, faBone, [0, sxSign * 0.24, 0]));
      markWarrior(torus(`${prefix}_WarriorWristCoil_${side}`, x, 0, 1.14, armR * 1.16, 0.015, mats.etherWarriorTrim, [Math.PI / 2 + 0.14, 0, 0], faBone));
    }

    // Warrior War Belt, Hip Tassets, High-Slit Battle Kilt & Greaves
    markWarrior(torus(`${prefix}_WarriorBelt`, 0, -0.01, 1.15, 0.222 * scaleBulk, 0.034, mats.etherWarriorTrim, [Math.PI / 2, 0, 0], 'pelvis'));
    markWarrior(armorPlate(`${prefix}_WarriorBeltBuckle`, 0, -0.195, 1.15, 0.13, 0.09, 0.11, 0.026, mats.etherHornBronze, 'pelvis'));

    for (const s of [-1, 1]) {
      markWarrior(
        armorPlate(
          `${prefix}_WarriorTasset_${s}`,
          s * 0.21 * scaleBulk,
          -0.04,
          1.03,
          0.148,
          0.110,
          0.26,
          0.030,
          mats.etherWarriorCuirass,
          'pelvis',
          [0, s * 0.25, s * -0.18],
        ),
      );
    }

    const wBattleKilt = markWarrior(
      drapedCloth(
        `${prefix}_WarriorBattleKilt`,
        0,
        0,
        1.14,
        0.23 * scaleBulk,
        0.38 * scaleBulk,
        0.58,
        -Math.PI * 0.80,
        Math.PI * 1.60,
        14,
        0.020,
        0.14,
        mats.etherWarriorUnderSuit,
        'pelvis',
      ),
    );
    capePanels.push(wBattleKilt);

    for (const [side, x] of [['L', -0.17], ['R', 0.17]] as const) {
      const thighBone = side === 'L' ? 'thighL' : 'thighR';
      const shinBone = side === 'L' ? 'shinL' : 'shinR';
      const footBone = side === 'L' ? 'footL' : 'footR';
      markWarrior(armorPlate(`${prefix}_WarriorGreave_${side}`, x, -0.095, 0.48, 0.125, 0.102, 0.34, 0.042, mats.etherWarriorCuirass, shinBone));
      markWarrior(uv(`${prefix}_WarriorKneeCop_${side}`, x, -0.118, 0.66, 0.046, 0.046, 0.032, mats.etherWarriorTrim, thighBone, 10, 8));
      markWarrior(armorPlate(`${prefix}_WarriorSabaton_${side}`, x, -0.092, 0.165, 0.135, 0.155, 0.105, 0.024, mats.etherWarriorCuirass, footBone, [-0.55, 0, 0]));
    }

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'emre') {
    // EMRE: Supreme Bathala of Devas — Radiant White-Gold Vestments, Dual Sun Halos & Seraph Wings (Unarmed)
    buildSculptedBody('EMRE', mats.skin, mats.gold, mats.sunGold, mats.clothDivine, mats.irisAmber, 'male', 1.05, 'full', 'divineVestment');
    addFlowingHair('EMRE', mats.hairGold, 1.65);
    const emHalo1 = torus('EMRE_DivineHalo', 0, 0.14, 2.30, 0.40, 0.026, mats.sunGold, [Math.PI / 2, 0, 0], 'head');
    const emHalo2 = torus('EMRE_InnerHalo', 0, 0.14, 2.30, 0.26, 0.016, mats.lunar, [Math.PI / 2, 0, 0], 'head');
    rotatingHalos.push({ mesh: emHalo1, speed: 1.5, axis: 'z' });
    rotatingHalos.push({ mesh: emHalo2, speed: -2.3, axis: 'z' });
    for (const x of [-0.15, 0, 0.15]) {
      rod('EMRE_CrownRay', [x, -0.05, 2.21], [x * 1.4, -0.07, 2.58], 0.028, mats.sunGold, 'head', 8, 0.002);
    }
    frontChestArmor.push(addBrilyante('EMRE_DevasHeart', 0, -0.255, 1.56, mats.sunGold, 'chest', 1.28));
    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.copy(bVec(s * 0.22, 0.16, 1.68)).sub(boneWorldPositions.chest);
      chest.add(wingGroup);
      for (let f = 0; f < 5; f++) {
        const featherGeo = track(
          createDiamondBladeGeometry(
            new THREE.Vector3(0, -f * 0.05, 0),
            new THREE.Vector3(s * (0.76 + f * 0.14), 0.74 - f * 0.23, -0.18 - f * 0.04),
            0.14 - f * 0.014,
            0.016,
          ),
        );
        const feather = new THREE.Mesh(featherGeo, getMat(f % 2 === 0 ? mats.sunGold : mats.clothDivine));
        feather.castShadow = true;
        wingGroup.add(feather);
      }
      wingGroups.push({ mesh: wingGroup, side: s, baseRotZ: 0 });
    }
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'arde') {
    // ARDE: Dragon God of Balaak — Open-Face Dragon Crown & Wyrm Wings (Unarmed, No Tail)
    buildSculptedBody('ARDE', mats.skin2, mats.black, mats.ember, mats.clothDragon, mats.irisAmber, 'male', 1.12, 'none', 'warcoat');
    addFlowingHair('ARDE', mats.hairCrimson, 1.80);
    torus('ARDE_DragonCirclet', 0, -0.01, 2.19, 0.186, 0.018, mats.ember, [Math.PI / 2 - 0.1, 0, 0], 'head');
    for (const x of [-0.145, 0.145]) {
      tube(`ARDE_DragonHorn_${x}`, [[x * 1.25, -0.02, 2.20], [x * 2.5, 0.08, 2.42], [x * 2.0, 0.25, 2.64]], 0.054, 0.007, mats.ember, 'head');
    }
    frontChestArmor.push(addBrilyante('ARDE_BalaakCore', 0, -0.245, 1.56, mats.ember, 'chest', 1.28));
    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.copy(bVec(s * 0.24, 0.18, 1.68)).sub(boneWorldPositions.chest);
      chest.add(wingGroup);
      for (let f = 0; f < 5; f++) {
        const featherGeo = track(
          createDiamondBladeGeometry(
            new THREE.Vector3(0, -f * 0.05, 0),
            new THREE.Vector3(s * (0.76 + f * 0.15), 0.64 - f * 0.24, -0.22 - f * 0.04),
            0.15 - f * 0.014,
            0.018,
          ),
        );
        const feather = new THREE.Mesh(featherGeo, getMat(f % 2 === 0 ? mats.ember : mats.clothDragon));
        feather.castShadow = true;
        wingGroup.add(feather);
      }
      wingGroups.push({ mesh: wingGroup, side: s, baseRotZ: 0 });
    }
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'haliya') {
    // HALIYA: Moon Goddess — Bespoke Pearl-Ivory, Olive-Taupe & Teal-Silver Filigree Regalia (Open Hands)
    buildHaliyaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'agua') {
    // AGUA: Kambal-diwa ng Tubig — Iridescent Sea-Fin Bustier, Pearl Shell Fan Collar & High-Slit Fin Skirt (Open Hands)
    buildAguaCostume();

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'alipato') {
    // ALIPATO: Kambal-diwa ng Apoy — Ember Spirit Silk Regalia -> Volcanic Pyre Battle Armor (Unarmed)
    buildSculptedBody('ALIPATO', mats.skin2, mats.black, mats.ember, mats.clothFire, mats.irisAmber, 'male', 1.0, 'split', 'warcoat');
    addFlowingHair('ALIPATO', mats.hairCrimson, 1.76);

    // --- NORMAL SPIRIT REGALIA (`markGown`) ---
    markGown(torus('ALIPATO_NormalCirclet', 0, -0.02, 2.19, 0.184, 0.015, mats.gold, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    markGown(addBrilyante('ALIPATO_NormalHeadSpark', 0, -0.178, 2.21, mats.ember, 'head', 0.44));
    frontChestArmor.push(markGown(addBrilyante('ALIPATO_NormalEmberCore', 0, -0.236, 1.55, mats.sunGold, 'chest', 1.02)));
    for (const s of [-1, 1]) {
      markGown(uv(`ALIPATO_NormalShoulderClasp_${s}`, s * 0.24, -0.11, 1.71, 0.042, 0.032, 0.042, mats.gold, 'chest', 12, 10));
    }

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    markWarrior(torus('ALIPATO_WarCrown', 0, -0.02, 2.20, 0.188, 0.020, mats.black, [Math.PI / 2 - 0.12, 0, 0], 'head'));
    for (const x of [-0.14, 0.14]) {
      markWarrior(tube(`ALIPATO_FlameCrown_${x}`, [[x, -0.03, 2.20], [x * 1.9, 0.04, 2.46], [x * 1.35, 0.12, 2.62]], 0.038, 0.005, mats.ember, 'head'));
    }
    markWarrior(addBrilyante('ALIPATO_HeadFlame', 0, -0.178, 2.21, mats.ember, 'head', 0.56));
    const alipatoHalo = markWarrior(torus('ALIPATO_WarriorPyreHalo', 0, 0.12, 2.26, 0.36, 0.018, mats.ember, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: alipatoHalo, speed: 2.3, axis: 'z' });
    frontChestArmor.push(markWarrior(addBrilyante('ALIPATO_FireSpiritCore', 0, -0.245, 1.56, mats.ember, 'chest', 1.32)));
    for (const s of [-1, 1]) {
      markWarrior(tube(`ALIPATO_ShoulderFlameA_${s}`, [[s * 0.34, 0.04, 1.72], [s * 0.50, 0.14, 1.98], [s * 0.42, 0.24, 2.18]], 0.052, 0.006, mats.ember, 'chest'));
      markWarrior(blade(`ALIPATO_ShoulderFlameB_${s}`, [s * 0.28, 0.08, 1.66], [s * 0.56, 0.28, 2.04], 0.12, mats.crimson, 'chest', 0.015));
      markWarrior(blade(`ALIPATO_WarriorFlameWing_${s}`, [s * 0.22, 0.15, 1.68], [s * 0.58, 0.34, 2.12], 0.14, mats.ember, 'chest', 0.016));
      markWarrior(blade(`ALIPATO_HipFlame_${s}`, [s * 0.22, 0.02, 1.16], [s * 0.44, 0.18, 1.44], 0.085, mats.ember, 'pelvis', 0.012));
    }
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'sari_a') {
    // SARI-A: Kambal-diwa ng Gubat — Earth Forest Guardian Gown -> Gaia Armored Battle Regalia (Unarmed)
    buildSculptedBody('SARI_A', mats.skin, mats.leather, mats.gold, mats.clothBrown, mats.irisHazel, 'female', 0.92, 'split', 'sanggreSkirt');
    addFlowingHair('SARI_A', mats.hairBrown, 1.54);

    // --- NORMAL FOREST GOWN MODE (`markGown`) ---
    markGown(torus('SARI_A_VineCirclet', 0, -0.02, 2.19, 0.178, 0.016, mats.gold, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    for (const s of [-1, 1]) {
      markGown(blade(`SARI_A_ForestLeaf_${s}`, [s * 0.15, -0.02, 2.19], [s * 0.27, 0.08, 2.40], 0.072, mats.gold, 'head', 0.012));
      markGown(uv(`SARI_A_ForestBlossom_${s}`, s * 0.21, -0.11, 1.71, 0.036, 0.026, 0.036, mats.green, 'chest', 12, 10));
    }
    markGown(addBrilyante('SARI_A_HeadGem', 0, -0.178, 2.20, mats.sunGold, 'head', 0.50));
    frontChestArmor.push(markGown(addBrilyante('SARI_A_NormalBlossomCore', 0, -0.236, 1.55, mats.sunGold, 'chest', 1.02)));

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    markWarrior(torus('SARI_A_WarriorGaiaCrown', 0, -0.02, 2.20, 0.184, 0.020, mats.green, [Math.PI / 2 - 0.12, 0, 0], 'head'));
    for (const s of [-1, 1]) {
      markWarrior(tube(`SARI_A_GaiaAntler_${s}`, [[s * 0.14, -0.01, 2.20], [s * 0.28, 0.07, 2.44], [s * 0.22, 0.16, 2.62]], 0.036, 0.008, mats.gold, 'head'));
      markWarrior(blade(`SARI_A_WarriorCrownLeaf_${s}`, [s * 0.16, 0.0, 2.19], [s * 0.34, 0.14, 2.46], 0.085, mats.green, 'head', 0.014));
      markWarrior(blade(`SARI_A_WarriorShoulderThorn_${s}`, [s * 0.24, 0.06, 1.72], [s * 0.50, 0.22, 2.02], 0.115, mats.green, 'chest', 0.016));
      markWarrior(blade(`SARI_A_WarriorLeafWing_${s}`, [s * 0.20, 0.16, 1.66], [s * 0.52, 0.30, 1.98], 0.12, mats.gold, 'chest', 0.014));
    }
    markWarrior(addBrilyante('SARI_A_WarriorHeadGem', 0, -0.178, 2.21, mats.green, 'head', 0.56));
    const sariaHalo = markWarrior(torus('SARI_A_NatureHalo', 0, 0.12, 2.26, 0.36, 0.018, mats.green, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: sariaHalo, speed: 1.9, axis: 'z' });
    frontChestArmor.push(markWarrior(addBrilyante('SARI_A_GaiaCore', 0, -0.242, 1.56, mats.green, 'chest', 1.28)));
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'lavanea') {
    // LAVANEA: Sinaunang Kambal-Diwa ng Apoy (Unarmed)
    buildSculptedBody('LAVANEA', mats.skin, mats.lavaneaSolarBodice, mats.lavaneaSunCrown, mats.lavaneaMagmaSkirt, mats.irisAmber, 'female', 0.94, 'none', 'sanggreSkirt');
    addFlowingHair('LAVANEA', mats.hairDark, 1.54);

    // --- NORMAL OUTFIT / GOWN MODE ---
    for (const [idx, x] of [-0.18, -0.12, -0.06, 0, 0.06, 0.12, 0.18].entries()) {
      const rayLen = 0.32 - Math.abs(x) * 0.85;
      markGown(blade(`LAVANEA_SunRay_${idx}`, [x, -0.05, 2.20], [x * 1.55, -0.04, 2.20 + rayLen], 0.045, mats.lavaneaSunCrown, 'head', 0.012));
    }
    markGown(torus('LAVANEA_SunCrownCirclet', 0, -0.02, 2.19, 0.182, 0.016, mats.lavaneaSunCrown, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    markGown(uv('LAVANEA_SunForeheadJewel', 0, -0.178, 2.21, 0.038, 0.024, 0.045, mats.ember, 'head'));

    markGown(uv('LAVANEA_SolarCoreDisc', 0, -0.23, 1.54, 0.075, 0.030, 0.075, mats.sunGold, 'chest'));
    markGown(uv('LAVANEA_SolarCoreEmber', 0, -0.245, 1.54, 0.052, 0.025, 0.052, mats.ember, 'chest'));
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.10;
      const rz = Math.sin(ang) * 0.10;
      markGown(blade(`LAVANEA_SolarRay_${a}`, [0, -0.23, 1.54], [rx, -0.23, 1.54 + rz], 0.028, mats.lavaneaSunCrown, 'chest', 0.008));
    }

    for (const [side, s, armBone] of [
      ['L', -1, 'forearmL'],
      ['R', 1, 'forearmR'],
    ] as const) {
      markGown(rod(`LAVANEA_FlameBracer_${side}`, [s * 0.43, -0.04, 1.16], [s * 0.43, -0.04, 1.32], 0.065, mats.lavaneaFlameBracer, armBone, 12));
      markGown(
        tube(
          `LAVANEA_ArmFlameRibbon_${side}`,
          [
            [s * 0.28, 0.02, 1.70],
            [s * 0.48, 0.12, 1.60],
            [s * 0.54, 0.22, 1.30],
            [s * 0.46, 0.30, 0.95],
          ],
          0.045,
          0.012,
          mats.lavaneaFlameTrain,
          'chest',
        ),
      );
    }

    markGown(
      drapedCloth(
        'LAVANEA_MagmaGownBack',
        0,
        0.04,
        1.15,
        0.22,
        0.46,
        1.08,
        Math.PI * 0.15,
        Math.PI * 1.70,
        10,
        0.025,
        0.12,
        mats.lavaneaMagmaSkirt,
        'pelvis',
      ),
    );
    markGown(uv('LAVANEA_WaistSunBuckle', 0, -0.21, 1.16, 0.068, 0.028, 0.068, mats.lavaneaSunCrown, 'pelvis'));
    markGown(uv('LAVANEA_WaistSunEmber', 0, -0.22, 1.16, 0.045, 0.022, 0.045, mats.ember, 'pelvis'));

    for (const s of [-1, 1]) {
      markGown(
        tube(
          `LAVANEA_FlameTrain_${s}`,
          [
            [s * 0.16, 0.12, 1.12],
            [s * 0.28, 0.28, 0.70],
            [s * 0.38, 0.42, 0.30],
            [s * 0.44, 0.54, 0.05],
          ],
          0.065,
          0.020,
          mats.lavaneaFlameTrain,
          'pelvis',
        ),
      );
    }

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    markWarrior(torus('LAVANEA_WarCrown', 0, -0.02, 2.20, 0.188, 0.022, mats.lavaneaWarriorObsidian, [Math.PI / 2 - 0.12, 0, 0], 'head'));
    for (const x of [-0.15, -0.075, 0, 0.075, 0.15]) {
      markWarrior(blade('LAVANEA_WarCrownSpike', [x, -0.05, 2.20], [x * 1.45, -0.03, 2.56 - Math.abs(x) * 0.55], 0.058, mats.ember, 'head', 0.014));
    }
    const lvHalo = markWarrior(torus('LAVANEA_EmberHalo', 0, 0.12, 2.26, 0.36, 0.018, mats.sunGold, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: lvHalo, speed: 2.1, axis: 'z' });
    for (const s of [-1, 1]) {
      markWarrior(blade(`LAVANEA_ShoulderEmber_${s}`, [s * 0.24, 0.06, 1.72], [s * 0.50, 0.22, 2.04], 0.11, mats.lavaneaWarriorObsidian, 'chest', 0.018));
      markWarrior(blade(`LAVANEA_ShoulderFlame_${s}`, [s * 0.28, 0.08, 1.74], [s * 0.54, 0.24, 2.10], 0.08, mats.ember, 'chest', 0.012));
    }
    frontChestArmor.push(markWarrior(addBrilyante('LAVANEA_AncientFireCore', 0, -0.245, 1.56, mats.ember, 'chest', 1.28)));

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'celebes') {
    // CELEBES: Sinaunang Kambal-Diwa ng Tubig (Unarmed)
    buildSculptedBody('CELEBES', mats.skin, mats.celebesIridescentBodice, mats.celebesWaterOrganza, mats.celebesDeepSeaChoker, mats.irisBlue, 'female', 0.93, 'none', 'queenGown');
    addFlowingHair('CELEBES', mats.hairDark, 1.48);

    // --- NORMAL OUTFIT / GOWN MODE ---
    markGown(uv('CELEBES_PearlCoifCap', 0, 0.025, 2.18, 0.184, 0.186, 0.125, mats.celebesPearlCoif, 'head', 26, 20));
    markGown(torus('CELEBES_PearlCoifRim', 0, -0.02, 2.19, 0.180, 0.016, mats.celebesPearlCoif, [Math.PI / 2 - 0.10, 0, 0], 'head'));
    markGown(uv('CELEBES_CoifForeheadDrop', 0, -0.176, 2.19, 0.026, 0.018, 0.036, mats.water, 'head'));

    markGown(torus('CELEBES_DeepSeaChoker', 0, -0.018, 1.94, 0.092, 0.020, mats.celebesDeepSeaChoker, [Math.PI / 2, 0, 0], 'head'));
    markGown(uv('CELEBES_ChokerBrooch', 0, -0.115, 1.94, 0.024, 0.016, 0.024, mats.lunar, 'head'));

    for (const [side, s, armBone] of [
      ['L', -1, 'upperArmL'],
      ['R', 1, 'upperArmR'],
    ] as const) {
      markGown(
        drapedCloth(
          `CELEBES_BellSleeve_${side}`,
          s * 0.43,
          -0.02,
          1.52,
          0.11,
          0.24,
          0.46,
          0,
          Math.PI * 2,
          10,
          0.022,
          0.08,
          mats.celebesWaterOrganza,
          armBone,
        ),
      );
      markGown(
        tube(
          `CELEBES_WaterVeilRibbon_${side}`,
          [
            [s * 0.22, -0.04, 1.72],
            [s * 0.42, 0.06, 1.58],
            [s * 0.52, 0.18, 1.32],
            [s * 0.45, 0.26, 0.98],
          ],
          0.045,
          0.012,
          mats.celebesWaterOrganza,
          'chest',
        ),
      );
    }

    markGown(
      drapedCloth(
        'CELEBES_WaterGownOuter',
        0,
        0.02,
        1.15,
        0.22,
        0.52,
        1.12,
        0,
        Math.PI * 2,
        14,
        0.035,
        0.18,
        mats.celebesWaterOrganza,
        'pelvis',
      ),
    );
    markGown(
      drapedCloth(
        'CELEBES_WaterGownInner',
        0,
        0.01,
        1.15,
        0.21,
        0.48,
        1.10,
        0,
        Math.PI * 2,
        10,
        0.020,
        0.14,
        mats.clothWater,
        'pelvis',
      ),
    );

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    markWarrior(torus('CELEBES_PearlTiara', 0, -0.02, 2.19, 0.180, 0.018, mats.lunar, [Math.PI / 2 - 0.12, 0, 0], 'head'));
    for (const s of [-1, 1]) {
      markWarrior(blade(`CELEBES_WaveFin_${s}`, [s * 0.15, 0.0, 2.19], [s * 0.31, 0.14, 2.48], 0.078, mats.water, 'head', 0.012));
      markWarrior(blade(`CELEBES_ShoulderFin_${s}`, [s * 0.24, 0.06, 1.72], [s * 0.48, 0.18, 1.98], 0.095, mats.celebesWarriorPlate, 'chest', 0.016));
    }
    const clHalo = markWarrior(torus('CELEBES_TideHalo', 0, 0.12, 2.26, 0.36, 0.018, mats.water, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: clHalo, speed: -1.9, axis: 'z' });
    markWarrior(addBrilyante('CELEBES_CrownPearl', 0, -0.178, 2.21, mats.lunar, 'head', 0.54));
    frontChestArmor.push(markWarrior(addBrilyante('CELEBES_AncientWaterCore', 0, -0.245, 1.56, mats.water, 'chest', 1.28)));

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'harahem') {
    // HARAHEM: Sinaunang Kambal-Diwa ng Lupa (Unarmed)
    buildSculptedBody('HARAHEM', mats.skin2, mats.harahemHornBronze, mats.harahemGoldStole, mats.harahemIvoryGown, mats.irisGreen, 'female', 0.95, 'none', 'queenGown');
    addFlowingHair('HARAHEM', mats.hairBrown, 1.55);

    // --- NORMAL OUTFIT / GOWN MODE ---
    markGown(
      tube(
        'HARAHEM_HornL',
        [
          [-0.14, -0.01, 2.22],
          [-0.26, 0.05, 2.38],
          [-0.30, 0.16, 2.48],
          [-0.20, 0.22, 2.54],
        ],
        0.046,
        0.014,
        mats.harahemHornBronze,
        'head',
      ),
    );
    markGown(
      tube(
        'HARAHEM_HornR',
        [
          [0.14, -0.01, 2.22],
          [0.26, 0.05, 2.38],
          [0.30, 0.16, 2.48],
          [0.20, 0.22, 2.54],
        ],
        0.046,
        0.014,
        mats.harahemHornBronze,
        'head',
      ),
    );
    markGown(torus('HARAHEM_HornCirclet', 0, -0.02, 2.20, 0.182, 0.018, mats.gold, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    markGown(
      tube(
        'HARAHEM_SideBraid',
        [
          [0.11, -0.06, 2.14],
          [0.15, -0.14, 1.95],
          [0.13, -0.18, 1.74],
          [0.10, -0.17, 1.52],
        ],
        0.032,
        0.018,
        mats.hairBrown,
        'head',
      ),
    );

    markGown(
      drapedCloth(
        'HARAHEM_IvoryGownSkirt',
        0,
        0.01,
        1.15,
        0.22,
        0.48,
        1.10,
        0,
        Math.PI * 2,
        12,
        0.026,
        0.12,
        mats.harahemIvoryGown,
        'pelvis',
      ),
    );
    markGown(
      drapedCloth(
        'HARAHEM_OliveHemBorder',
        0,
        0.01,
        0.18,
        0.44,
        0.50,
        0.18,
        0,
        Math.PI * 2,
        12,
        0.020,
        0.08,
        mats.harahemHemOlive,
        'pelvis',
      ),
    );

    markGown(cube('HARAHEM_GoldStoleChest', 0, -0.198, 1.52, 0.14, 0.022, 0.38, mats.harahemGoldStole, 0.005, 'chest'));
    markGown(cube('HARAHEM_GoldStoleSkirt', 0, -0.21, 0.72, 0.16, 0.024, 0.82, mats.harahemGoldStole, 0.005, 'pelvis'));

    // Deep Terracotta Back Mantle / Cape (-Z BACK via theta centered at 0)
    markGown(
      drapedCloth(
        'HARAHEM_TerracottaMantle',
        0,
        0.14,
        1.68,
        0.28,
        0.46,
        1.55,
        -Math.PI * 0.45,
        Math.PI * 0.90,
        12,
        0.024,
        0.14,
        mats.harahemTerracottaCape,
        'chest',
        [0.08, 0, 0],
      ),
    );

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    markWarrior(torus('HARAHEM_EarthCrown', 0, -0.01, 2.19, 0.186, 0.020, mats.gold, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    for (const x of [-0.145, 0.145]) {
      markWarrior(tube(`HARAHEM_GaiaHorn_${x}`, [[x * 1.15, -0.02, 2.20], [x * 2.2, 0.06, 2.42], [x * 1.8, 0.18, 2.62]], 0.048, 0.008, mats.green, 'head'));
      markWarrior(blade(`HARAHEM_ShoulderJade_${x}`, [x * 1.6, 0.06, 1.72], [x * 3.2, 0.20, 2.02], 0.11, mats.harahemWarriorJade, 'chest', 0.018));
    }
    const hrHalo = markWarrior(torus('HARAHEM_EarthHalo', 0, 0.12, 2.26, 0.36, 0.018, mats.green, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: hrHalo, speed: 1.8, axis: 'z' });
    frontChestArmor.push(markWarrior(addBrilyante('HARAHEM_AncientEarthCore', 0, -0.25, 1.56, mats.green, 'chest', 1.30)));

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'erenea') {
    // ERENEA: Sinaunang Kambal-Diwa ng Hangin (Unarmed)
    buildSculptedBody('ERENEA', mats.skin, mats.ereneaCyanBralette, mats.lunar, mats.ereneaSlitSkirt, mats.irisBlue, 'female', 0.92, 'none', 'sanggreSkirt');
    addFlowingHair('ERENEA', mats.hairDark, 1.52);

    // --- NORMAL OUTFIT / GOWN MODE ---
    for (const s of [-1, 1] as const) {
      for (let p = 0; p < 3; p++) {
        markGown(
          blade(
            `ERENEA_CrownPlume_${s}_${p}`,
            [s * 0.12, -0.02, 2.20],
            [s * (0.24 + p * 0.08), 0.10 + p * 0.06, 2.45 + p * 0.08],
            0.075 - p * 0.012,
            mats.ereneaWingCrown,
            'head',
            0.012,
          ),
        );
      }
    }
    markGown(torus('ERENEA_CrownBand', 0, -0.02, 2.20, 0.180, 0.016, mats.lunar, [Math.PI / 2 - 0.1, 0, 0], 'head'));
    markGown(uv('ERENEA_ForeheadStarGem', 0, -0.178, 2.22, 0.036, 0.024, 0.046, mats.ereneaStarGem, 'head'));

    markGown(torus('ERENEA_GoldBeadChoker', 0, -0.015, 1.94, 0.088, 0.012, mats.gold, [Math.PI / 2, 0, 0], 'head'));
    markGown(uv('ERENEA_ChokerCyanDrop', 0, -0.105, 1.93, 0.022, 0.014, 0.032, mats.ereneaStarGem, 'head'));

    markGown(uv('ERENEA_WindCoreGem', 0, -0.22, 1.52, 0.052, 0.026, 0.052, mats.ereneaStarGem, 'chest'));
    markGown(torus('ERENEA_WindCoreBezel', 0, -0.215, 1.52, 0.062, 0.010, mats.lunar, [0, 0, 0], 'chest'));

    // Star-Dusted Wind Mantle / Cape (-Z BACK via theta centered at 0)
    markGown(
      drapedCloth(
        'ERENEA_StarMantleCenter',
        0,
        0.16,
        1.68,
        0.32,
        0.56,
        1.52,
        -Math.PI * 0.47,
        Math.PI * 0.94,
        14,
        0.028,
        0.22,
        mats.ereneaStarCape,
        'chest',
        [0.10, 0, 0],
      ),
    );
    for (const s of [-1, 1]) {
      markGown(
        tube(
          `ERENEA_WindRibbon_${s}`,
          [
            [s * 0.22, 0.08, 1.70],
            [s * 0.46, 0.18, 1.55],
            [s * 0.58, 0.32, 1.25],
            [s * 0.50, 0.42, 0.90],
          ],
          0.048,
          0.014,
          mats.ereneaStarCape,
          'chest',
        ),
      );
    }

    markGown(
      drapedCloth(
        'ERENEA_SlitWindSkirt',
        0,
        0.04,
        1.15,
        0.21,
        0.44,
        1.08,
        Math.PI * 0.20,
        Math.PI * 1.65,
        10,
        0.022,
        0.14,
        mats.ereneaSlitSkirt,
        'pelvis',
      ),
    );
    markGown(torus('ERENEA_AnkletL', -0.16, 0, 0.28, 0.065, 0.012, mats.ereneaStarGem, [Math.PI / 2, 0, 0], 'shinL'));
    markGown(torus('ERENEA_AnkletR', 0.16, 0, 0.28, 0.065, 0.012, mats.ereneaStarGem, [Math.PI / 2, 0, 0], 'shinR'));

    // --- WARRIOR ARMOR MODE (`markWarrior`) ---
    for (const x of [-0.16, 0.16]) {
      markWarrior(blade(`ERENEA_GaleCrown_${x}`, [x, 0.01, 2.18], [x * 2.3, 0.20, 2.52], 0.095, mats.ereneaWarriorArmor, 'head', 0.014));
    }
    const erHalo = markWarrior(torus('ERENEA_WindHalo', 0, 0.12, 2.28, 0.36, 0.016, mats.lunar, [Math.PI / 2, 0, 0], 'head'));
    rotatingHalos.push({ mesh: erHalo, speed: 2.5, axis: 'z' });
    frontChestArmor.push(markWarrior(addBrilyante('ERENEA_AncientAirCore', 0, -0.24, 1.56, mats.air, 'chest', 1.26)));
    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.copy(bVec(s * 0.22, 0.16, 1.68)).sub(boneWorldPositions.chest);
      chest.add(wingGroup);
      for (let f = 0; f < 5; f++) {
        const featherGeo = track(
          createDiamondBladeGeometry(
            new THREE.Vector3(0, -f * 0.05, 0),
            new THREE.Vector3(s * (0.76 + f * 0.14), 0.74 - f * 0.23, -0.18 - f * 0.04),
            0.13 - f * 0.014,
            0.015,
          ),
        );
        const feather = new THREE.Mesh(featherGeo, getMat(f % 2 === 0 ? mats.lunar : mats.ereneaWarriorArmor));
        feather.castShadow = true;
        wingGroup.add(feather);
      }
      wingGroups.push({ mesh: wingGroup, side: s, baseRotZ: 0 });
      markWarrior(wingGroup);
    }

    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'lira') {
    // LIRA: Sang'gre ng Hangin (Anak ni Amihan) — Sky-Blue & Silver-Gold Lirean Battle Skirt & Winged Circlet (Unarmed)
    buildSculptedBody('LIRA', mats.skin, mats.gold, mats.air, mats.clothAir, mats.irisBlue, 'female', 0.89, 'split', 'sanggreSkirt');
    addFlowingHair('LIRA', mats.hairDark, 1.56);
    torus('LIRA_LireanCirclet', 0, -0.02, 2.19, 0.178, 0.016, mats.gold, [Math.PI / 2 - 0.1, 0, 0], 'head');
    for (const x of [-0.16, 0.16]) {
      blade(`LIRA_WingTiara_${x}`, [x, 0.0, 2.18], [x * 2.2, 0.16, 2.42], 0.085, mats.air, 'head', 0.012);
    }
    addBrilyante('LIRA_TiaraGem', 0, -0.178, 2.21, mats.air, 'head', 0.52);
    frontChestArmor.push(addBrilyante('LIRA_BrilyanteHangin', 0, -0.24, 1.56, mats.air, 'chest', 1.24));
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else if (id === 'mira') {
    // MIRA: Sang'gre ng Apoy (Anak ni Pirena) — Crimson-Red & Flame-Gold Hathorian-Lirean Regalia & Flame Diadem (Unarmed)
    buildSculptedBody('MIRA', mats.skin, mats.gold, mats.ember, mats.clothFire, mats.irisAmber, 'female', 0.90, 'split', 'sanggreSkirt');
    addFlowingHair('MIRA', mats.hairCrimson, 1.54);
    for (const x of [-0.135, 0, 0.135]) {
      blade('MIRA_FlameDiadem', [x, -0.05, 2.19], [x * 1.4, -0.05, 2.49 - Math.abs(x) * 0.45], 0.055, mats.crimson, 'head', 0.012);
    }
    addBrilyante('MIRA_TiaraGem', 0, -0.178, 2.21, mats.ember, 'head', 0.52);
    frontChestArmor.push(addBrilyante('MIRA_BrilyanteApoy', 0, -0.24, 1.56, mats.ember, 'chest', 1.24));
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  } else {
    // AVILAN: Mulawin Sky Warrior — Sapphire Blue Armor, Feathered Avian Crest & Human-Bird Wings (Unarmed)
    buildSculptedBody('AVILAN', mats.skin2, mats.steel, mats.air, mats.clothAvianBlue, mats.irisBlue, 'male', 1.0, 'none', 'warcoat');
    addFlowingHair('AVILAN', mats.hairDark, 1.76);
    torus('AVILAN_AvianCirclet', 0, -0.02, 2.19, 0.184, 0.016, mats.air, [Math.PI / 2 - 0.1, 0, 0], 'head');
    for (const s of [-1, 1]) {
      blade(`AVILAN_HelmFeatherA_${s}`, [s * 0.165, 0.01, 2.18], [s * 0.38, 0.24, 2.50], 0.10, mats.air, 'head', 0.014);
      blade(`AVILAN_HelmFeatherB_${s}`, [s * 0.155, 0.05, 2.14], [s * 0.34, 0.26, 2.38], 0.08, mats.clothAvianBlue, 'head', 0.012);
      const uaBone = s < 0 ? 'upperArmL' : 'upperArmR';
      blade(`AVILAN_ArmFeather_${s}`, [s * 0.44, 0.02, 1.58], [s * 0.62, 0.16, 1.78], 0.075, mats.air, uaBone, 0.01);
    }
    frontChestArmor.push(addBrilyante('AVILAN_MulawinCore', 0, -0.245, 1.56, mats.air, 'chest', 1.24));
    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.copy(bVec(s * 0.20, 0.17, 1.68)).sub(boneWorldPositions.chest);
      chest.add(wingGroup);
      for (let f = 0; f < 7; f++) {
        const lenX = 0.88 + f * 0.15 - (f > 3 ? (f - 3) * 0.16 : 0);
        const dropY = 0.86 - f * 0.24;
        const featherGeo = track(
          createDiamondBladeGeometry(
            new THREE.Vector3(0, -f * 0.045, 0),
            new THREE.Vector3(s * lenX, dropY, -0.20 - f * 0.04),
            0.16 - f * 0.011,
            0.016,
          ),
        );
        const fMat = f % 3 === 0 ? mats.clothAvianBlue : f % 3 === 1 ? mats.air : mats.bone;
        const feather = new THREE.Mesh(featherGeo, getMat(fMat));
        feather.castShadow = true;
        wingGroup.add(feather);
      }
      for (let c = 0; c < 4; c++) {
        const covertGeo = track(
          createDiamondBladeGeometry(
            new THREE.Vector3(s * 0.04, -0.05 - c * 0.06, 0.03),
            new THREE.Vector3(s * (0.46 + c * 0.08), 0.42 - c * 0.2, -0.12 - c * 0.03),
            0.12,
            0.014,
          ),
        );
        const covert = new THREE.Mesh(covertGeo, getMat(c % 2 === 0 ? mats.clothAvianBlue : mats.air));
        covert.castShadow = true;
        wingGroup.add(covert);
      }
      wingGroups.push({ mesh: wingGroup, side: s, baseRotZ: 0 });
    }
    weaponBase.position.set(0, 0, 0);
    weaponTip.position.set(0, 0.14, 0.06);
    rightPalmSocket.add(weaponBase, weaponTip);
  }

  for (const fc of frontChestArmor) {
    if (fc.name.includes('Core') || fc.name.includes('Gem') || fc.name.includes('Brilyante') || fc.name.includes('Heart') || fc.name.includes('Vessel')) {
      orbiters.push({ mesh: fc, baseY: fc.position.y, speed: 2.6 });
    }
  }

  // Brutality Gore Props (pulsing heart, exposed 3D ribcage, spine vertebrae stumps, glacial freeze shell)
  const goreMat = new THREE.MeshStandardMaterial({
    color: 0x5c030c,
    roughness: 0.24,
    metalness: 0.08,
    emissive: 0x991b1b,
    emissiveIntensity: 0.72,
  });
  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x220105,
    roughness: 0.45,
    metalness: 0.05,
    emissive: 0x450a0a,
    emissiveIntensity: 0.4,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    roughness: 0.48,
    metalness: 0.05,
  });

  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, -0.02, 0.1);
  const heartMain = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 14, 12)), goreMat);
  heartMain.scale.set(0.95, 1.28, 0.85);
  const aorta = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.045, 0.11, 10)), goreMat);
  aorta.position.set(0.02, 0.13, 0);
  aorta.rotation.z = -0.25;
  const ventricle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.035, 0.09, 8)), goreMat);
  ventricle.position.set(-0.04, 0.11, 0.02);
  ventricle.rotation.z = 0.32;
  heartGroup.add(heartMain, aorta, ventricle);
  heartGroup.visible = false;
  handL.add(heartGroup);

  const chestWoundGroup = new THREE.Group();
  chestWoundGroup.position.set(0, 0.08, 0.12);
  const chestHollow = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.12, 0.11, 14)), darkCavityMat);
  chestHollow.rotation.x = Math.PI / 2;
  chestWoundGroup.add(chestHollow);
  const chestFleshRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.032, 10, 18)), goreMat);
  chestFleshRim.position.z = 0.05;
  chestWoundGroup.add(chestFleshRim);
  for (const sx of [-0.035, 0.035]) {
    const stump = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.024, 0.07, 8)), goreMat);
    stump.position.set(sx, 0.05, 0.04);
    stump.rotation.x = 0.6;
    chestWoundGroup.add(stump);
  }
  for (let r = 0; r < 4; r++) {
    const ry = 0.09 - r * 0.06;
    for (const side of [-1, 1]) {
      const ribPts = [
        new THREE.Vector3(side * 0.17, ry, -0.05),
        new THREE.Vector3(side * 0.18, ry - 0.01, 0.03),
        new THREE.Vector3(side * 0.075, ry - 0.02, 0.085),
      ];
      const ribGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 8, 0.013, 6, false));
      const ribMesh = new THREE.Mesh(ribGeo, boneMat);
      chestWoundGroup.add(ribMesh);
    }
  }
  chestWoundGroup.visible = false;
  chest.add(chestWoundGroup);

  const waistCapLower = new THREE.Group();
  waistCapLower.position.set(0, 0.19, 0);
  const waistFleshL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.215, 0.215, 0.045, 16)), goreMat);
  const waistCoreL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14)), darkCavityMat);
  const lumbarSpineL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.054, 0.11, 10)), boneMat);
  lumbarSpineL.position.set(0, 0.04, -0.06);
  const discL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10)), boneMat);
  discL.position.set(0, 0.08, -0.06);
  waistCapLower.add(waistFleshL, waistCoreL, lumbarSpineL, discL);
  waistCapLower.visible = false;
  pelvis.add(waistCapLower);

  const waistCapUpper = new THREE.Group();
  waistCapUpper.position.set(0, -0.02, 0);
  const waistFleshU = new THREE.Mesh(track(new THREE.CylinderGeometry(0.215, 0.215, 0.045, 16)), goreMat);
  const waistCoreU = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14)), darkCavityMat);
  const lumbarSpineU = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.054, 0.1, 10)), boneMat);
  lumbarSpineU.position.set(0, -0.04, -0.06);
  waistCapUpper.add(waistFleshU, waistCoreU, lumbarSpineU);
  waistCapUpper.visible = false;
  spine.add(waistCapUpper);

  const neckCap = new THREE.Group();
  neckCap.position.set(0, 0.14, 0);
  const neckFlesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.098, 0.105, 0.045, 14)), goreMat);
  const neckTrachea = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.055, 10)), darkCavityMat);
  neckTrachea.position.set(0, 0.01, 0.03);
  const neckSpine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.038, 0.095, 10)), boneMat);
  neckSpine.position.set(0, 0.04, -0.025);
  neckCap.add(neckFlesh, neckTrachea, neckSpine);
  neckCap.visible = false;
  neck.add(neckCap);

  const iceShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.58,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
  });
  const iceShell = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.88, 1)), iceShellMat);
  iceShell.scale.set(0.75, 1.35, 0.68);
  iceShell.position.set(0, 1.15, 0);
  iceShell.visible = false;
  root.add(iceShell);

  const defaultHeadLocalPos = boneWorldPositions.head.clone().sub(boneWorldPositions.neck);
  const defaultSpineLocalPos = boneWorldPositions.spine.clone().sub(boneWorldPositions.pelvis);

  const targetRot = new Map<THREE.Object3D, THREE.Euler>();
  const allBones: THREE.Object3D[] = Object.values(bones);
  for (const b of allBones) targetRot.set(b, new THREE.Euler());

  const setBoneTarget = (b: THREE.Object3D, x: number, y: number, z: number) => {
    targetRot.get(b)!.set(x, y, z);
  };

  let currentPelvisOffsetY = 0;

  const setPose = (
    state: FighterActionState,
    progress: number,
    elapsed: number,
    moveSpeedRatio: number,
    dt: number,
    attackerId?: FighterId,
  ) => {
    for (const b of allBones) targetRot.get(b)!.set(0, 0, 0);
    let targetPelvisY = 0;

    const breath = Math.sin(elapsed * 3.1);
    setBoneTarget(pelvis, 0, 0.12, 0);
    setBoneTarget(chest, 0.06 + breath * 0.035, -0.12, 0);
    setBoneTarget(head, -0.04, 0.04, 0);
    setBoneTarget(upperArmR, -0.45, 0.16, -0.22);
    setBoneTarget(forearmR, -0.68, 0, 0.15);
    setBoneTarget(upperArmL, -0.58, -0.26, 0.25);
    setBoneTarget(forearmL, -0.88, 0, -0.2);

    if (state === 'move') {
      const stride = Math.sin(elapsed * 11.5) * 0.56 * moveSpeedRatio;
      targetPelvisY = Math.abs(Math.sin(elapsed * 11.5)) * 0.05 * moveSpeedRatio;
      setBoneTarget(chest, 0.22 * moveSpeedRatio, stride * 0.18, 0);
      setBoneTarget(thighL, stride, 0, 0);
      setBoneTarget(shinL, Math.max(0, -stride * 0.85), 0, 0);
      setBoneTarget(thighR, -stride, 0, 0);
      setBoneTarget(shinR, Math.max(0, stride * 0.85), 0, 0);
      setBoneTarget(upperArmL, -0.35 - stride * 0.65, -0.15, 0.24);
      setBoneTarget(forearmL, -0.75, 0, -0.1);
      setBoneTarget(upperArmR, -0.35 + stride * 0.45, 0.15, -0.26);
      setBoneTarget(forearmR, -0.55, 0, 0.1);
    } else if (state === 'light1') {
      const swing =
        progress < 0.32
          ? THREE.MathUtils.lerp(0, -1.1, progress / 0.32)
          : progress < 0.68
            ? THREE.MathUtils.lerp(-1.1, 1.35, (progress - 0.32) / 0.36)
            : THREE.MathUtils.lerp(1.35, 0, (progress - 0.68) / 0.32);
      setBoneTarget(pelvis, 0.05, swing * 0.35, 0);
      setBoneTarget(chest, 0.18, swing * 0.6, 0);
      setBoneTarget(upperArmR, -1.35, swing * 0.9, -0.55);
      setBoneTarget(forearmR, -0.35, 0, 0.25);
      setBoneTarget(upperArmL, -0.4, -0.5 - swing * 0.3, 0.45);
    } else if (state === 'light2') {
      const swing =
        progress < 0.28
          ? THREE.MathUtils.lerp(0, 1.15, progress / 0.28)
          : progress < 0.65
            ? THREE.MathUtils.lerp(1.15, -1.3, (progress - 0.28) / 0.37)
            : THREE.MathUtils.lerp(-1.3, 0, (progress - 0.65) / 0.35);
      setBoneTarget(chest, 0.2, swing * 0.55, 0);
      setBoneTarget(upperArmR, -1.1, swing * 0.95, -0.75);
      setBoneTarget(forearmR, -0.25, 0, 0.15);
      setBoneTarget(upperArmL, -1.0, -0.4, 0.55);
    } else if (state === 'light3') {
      const arc =
        progress < 0.36
          ? THREE.MathUtils.lerp(0, -1.8, progress / 0.36)
          : progress < 0.7
            ? THREE.MathUtils.lerp(-1.8, 1.05, (progress - 0.36) / 0.34)
            : THREE.MathUtils.lerp(1.05, 0, (progress - 0.7) / 0.3);
      targetPelvisY = progress > 0.38 && progress < 0.75 ? -0.14 : 0;
      setBoneTarget(chest, 0.15 + arc * 0.22, 0.1, 0);
      setBoneTarget(upperArmR, arc - 0.6, 0.15, -0.18);
      setBoneTarget(forearmR, -0.25, 0, 0);
      setBoneTarget(upperArmL, arc * 0.6 - 0.4, -0.2, 0.25);
      setBoneTarget(thighL, -0.35, 0, 0);
      setBoneTarget(thighR, 0.25, 0, 0);
    } else if (state === 'heavy') {
      const t = progress;
      const wind = t < 0.45 ? t / 0.45 : t < 0.72 ? 1 - (t - 0.45) / 0.27 : 0;
      const follow = t >= 0.45 && t < 0.72 ? (t - 0.45) / 0.27 : t >= 0.72 ? 1 - (t - 0.72) / 0.28 : 0;
      setBoneTarget(pelvis, 0.08, -wind * 0.7 + follow * 0.8, 0);
      setBoneTarget(chest, -0.15 * wind + 0.35 * follow, -wind * 0.85 + follow * 0.95, 0);
      setBoneTarget(upperArmR, -1.6 * wind + 0.8 * follow - 0.5, -0.8 * wind + 1.1 * follow, -0.45);
      setBoneTarget(forearmR, -0.2, 0, 0.1);
      setBoneTarget(upperArmL, -0.9 * wind + 0.2 * follow, -0.4, 0.4);
      targetPelvisY = follow * -0.12;
    } else if (state === 'special' || state === 'ability1') {
      const t = Math.sin(progress * Math.PI);
      const snap = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7;
      if (id === 'mitena' || id === 'minea') {
        // Imperial one-hand wand/scepter point with proud chin lift
        setBoneTarget(pelvis, 0.04 * t, -0.34 * t, 0);
        setBoneTarget(chest, -0.14 * t, -0.4 * t, 0);
        setBoneTarget(head, -0.18 * t, 0.25 * t, 0);
        setBoneTarget(upperArmR, -1.58 * t - 0.22, -0.15 * t, id === 'mitena' ? -0.18 : -0.38);
        setBoneTarget(forearmR, -0.06, 0, 0);
        setBoneTarget(upperArmL, -0.45 * t, -0.25, 0.58 * t);
      } else if (id === 'pirena' || id === 'mira' || id === 'alipato') {
        // Fierce X-cross dual-blade forward slash snap
        const swing = progress < 0.42 ? -1 : 1;
        setBoneTarget(pelvis, 0.14 * t, swing * 0.42 * snap, 0);
        setBoneTarget(chest, 0.32 * t, swing * 0.52 * snap, 0);
        setBoneTarget(upperArmR, -1.45 * t, 0.55 * swing * t, -0.45 * t);
        setBoneTarget(upperArmL, -1.45 * t, -0.55 * swing * t, 0.45 * t);
        setBoneTarget(thighL, -0.42 * t, 0, 0);
        setBoneTarget(shinL, 0.55 * t, 0, 0);
      } else if (id === 'danaya' || id === 'harahem') {
        // Low martial stomp & double-palm earth thrust
        targetPelvisY = -0.22 * t;
        setBoneTarget(pelvis, 0.2 * t, 0, 0);
        setBoneTarget(chest, 0.38 * t, 0, 0);
        setBoneTarget(upperArmR, -1.4 * t, -0.18 * t, -0.15);
        setBoneTarget(upperArmL, -1.4 * t, 0.18 * t, 0.15);
        setBoneTarget(thighL, -0.55 * t, 0, 0.12);
        setBoneTarget(thighR, -0.55 * t, 0, -0.12);
        setBoneTarget(shinL, 0.85 * t, 0, 0);
        setBoneTarget(shinR, 0.85 * t, 0, 0);
      } else if (id === 'alena' || id === 'agua' || id === 'celebes') {
        // Flowing sweeping wave-arc arm cast with graceful twist
        const sway = Math.sin(progress * Math.PI * 2);
        setBoneTarget(pelvis, 0.05 * t, sway * 0.35, 0);
        setBoneTarget(chest, 0.12 * t, sway * 0.55, sway * 0.14);
        setBoneTarget(upperArmR, -1.35 * t, 0.45 * sway, -0.55 * t);
        setBoneTarget(upperArmL, -0.95 * t, -0.45 * sway, 0.65 * t);
        targetPelvisY = 0.08 * t;
      } else if (id === 'amihan' || id === 'avilan' || id === 'erenea' || id === 'lira') {
        // Swift sideways wind-draw & soaring crescent flick
        setBoneTarget(pelvis, 0.08 * t, -0.52 * t, 0);
        setBoneTarget(chest, 0.18 * t, 0.62 * snap, -0.18 * t);
        setBoneTarget(upperArmR, -1.62 * t, -0.75 * snap + 0.5, -0.62 * t);
        setBoneTarget(upperArmL, -0.75 * t, 0.35, 0.72 * t);
        targetPelvisY = 0.18 * t;
      } else if (id === 'haliya' || id === 'cassiopea') {
        // Hypnotic lunar/oracle one-hand flick with hovering grace
        targetPelvisY = 0.22 * t;
        setBoneTarget(chest, -0.12 * t, 0.36 * t, 0.14 * t);
        setBoneTarget(head, 0.06 * t, -0.22 * t, 0);
        setBoneTarget(upperArmR, -1.78 * t, 0.25 * t, -0.35 * t);
        setBoneTarget(upperArmL, -0.82 * t, -0.55 * t, 0.48 * t);
      } else if (id === 'ether' || id === 'adhara' || id === 'avria') {
        // Sinuous coiled dark-magic snap with venomous lean
        const coil = progress < 0.35 ? -progress / 0.35 : (progress - 0.35) / 0.65;
        setBoneTarget(chest, 0.25 * t, coil * 0.58, coil * 0.2);
        setBoneTarget(upperArmR, -1.65 * t, coil * 0.35, -0.3 * t);
        setBoneTarget(upperArmL, -1.1 * t, -coil * 0.35, 0.5 * t);
        setBoneTarget(head, 0.14 * t, -coil * 0.28, 0);
      } else if (id === 'emre' || id === 'lavanea') {
        // Radiant open-palm heavenly javelin cast
        targetPelvisY = 0.16 * t;
        setBoneTarget(chest, -0.2 * t, -0.2 * t, 0);
        setBoneTarget(upperArmR, -2.0 * t, 0.18, -0.28);
        setBoneTarget(upperArmL, -0.95 * t, -0.35, 0.68 * t);
      } else {
        // Arde, Gargan, Sari-a: heavy roaring forward heave
        setBoneTarget(pelvis, 0.14 * t, -0.26 * t, 0);
        setBoneTarget(chest, 0.34 * t, 0.4 * snap, 0);
        setBoneTarget(upperArmR, -1.52 * t, 0.3, -0.42);
        setBoneTarget(upperArmL, -1.35 * t, -0.3, 0.42);
      }
    } else if (state === 'ability2') {
      const burst = Math.sin(progress * Math.PI);
      if (id === 'mitena' || id === 'cassiopea' || id === 'haliya') {
        // Graceful aerial half-turn & sweeping arcane decree
        targetPelvisY = burst * 0.48;
        setBoneTarget(root, 0, Math.sin(progress * Math.PI) * Math.PI, 0);
        setBoneTarget(chest, -0.24 * burst, 0.25 * burst, 0);
        setBoneTarget(upperArmR, -2.05 * burst, 0.2, -0.82 * burst);
        setBoneTarget(upperArmL, -1.35 * burst, -0.25, 0.72 * burst);
      } else if (id === 'danaya' || id === 'harahem' || id === 'gargan' || id === 'arde') {
        // Heavy overhead leap-and-SLAM into the ground!
        const slam = progress < 0.45 ? progress / 0.45 : 1 - (progress - 0.45) / 0.55;
        targetPelvisY = progress < 0.45 ? 0.42 * slam : -0.26 * (1 - slam);
        setBoneTarget(chest, progress < 0.45 ? -0.32 * slam : 0.68 * (1 - slam), 0, 0);
        setBoneTarget(upperArmR, progress < 0.45 ? -2.45 * slam : -0.65, 0.12, -0.28);
        setBoneTarget(upperArmL, progress < 0.45 ? -2.45 * slam : -0.65, -0.12, 0.28);
        setBoneTarget(thighL, -0.58 * (1 - slam), 0, 0);
        setBoneTarget(shinL, 0.92 * (1 - slam), 0, 0);
      } else if (id === 'pirena' || id === 'mira' || id === 'alipato' || id === 'amihan' || id === 'avilan') {
        // Fast full-360° tornado spin strike
        targetPelvisY = burst * 0.38;
        setBoneTarget(root, 0, progress * Math.PI * 2, id === 'avilan' ? 0.22 * burst : 0);
        setBoneTarget(chest, 0.32 * burst, 0.25 * burst, 0);
        setBoneTarget(upperArmR, -1.65 * burst, 0.5, -0.75 * burst);
        setBoneTarget(upperArmL, -1.55 * burst, -0.5, 0.75 * burst);
        setBoneTarget(thighL, -0.45 * burst, 0, 0);
        setBoneTarget(shinL, 0.78 * burst, 0, 0);
      } else if (id === 'alena' || id === 'agua' || id === 'celebes' || id === 'erenea' || id === 'lira') {
        // Undulating graceful crescent pirouette
        targetPelvisY = burst * 0.34;
        setBoneTarget(root, 0, progress * Math.PI * 1.5, 0);
        setBoneTarget(chest, -0.18 * burst, Math.sin(progress * Math.PI * 2) * 0.35, 0.16 * burst);
        setBoneTarget(upperArmR, -1.85 * burst, -0.35, -0.85 * burst);
        setBoneTarget(upperArmL, -1.25 * burst, 0.35, 0.85 * burst);
      } else {
        // Minea, Emre, Ether, Adhara, Avria, Lavanea, Sari-a: surging command thrust
        targetPelvisY = burst * 0.26;
        setBoneTarget(pelvis, 0.12 * burst, -0.35 * burst, 0);
        setBoneTarget(chest, 0.24 * burst, 0.55 * burst, 0);
        setBoneTarget(upperArmR, -1.9 * burst, 0.2, -0.42 * burst);
        setBoneTarget(upperArmL, -1.45 * burst, -0.3, 0.55 * burst);
      }
    } else if (state === 'beam') {
      const aim = progress < 0.14 ? progress / 0.14 : progress < 0.86 ? 1 : 1 - (progress - 0.86) / 0.14;
      setBoneTarget(pelvis, 0.08 * aim, -0.14 * aim, 0);
      setBoneTarget(chest, 0.14 * aim, 0.16 * aim, 0);
      setBoneTarget(upperArmR, -1.52 * aim, 0.06 * aim, -0.22 * aim);
      setBoneTarget(forearmR, -0.08 * aim, 0, 0);
      setBoneTarget(upperArmL, -1.48 * aim, -0.06 * aim, 0.22 * aim);
      setBoneTarget(forearmL, -0.10 * aim, 0, 0);
      setBoneTarget(thighL, -0.28 * aim, 0, 0);
      setBoneTarget(thighR, 0.3 * aim, 0, 0);
    } else if (state === 'outburst') {
      const charge = progress < 0.28 ? progress / 0.28 : 0;
      const explode = progress >= 0.28 ? Math.sin(Math.min(1, (progress - 0.28) / 0.72) * Math.PI) : 0;
      if (id === 'emre' || id === 'minea' || id === 'sari_a' || id === 'lira') {
        // Serene lotus-opening ascension burst
        targetPelvisY = 0.56 * explode;
        setBoneTarget(chest, -0.26 * explode, explode * 0.25, 0);
        setBoneTarget(head, -0.32 * explode, 0, 0);
        setBoneTarget(upperArmR, -0.95 * charge - 1.95 * explode, 0.3, -1.25 * explode);
        setBoneTarget(upperArmL, -0.95 * charge - 1.95 * explode, -0.3, 1.25 * explode);
      } else if (id === 'danaya' || id === 'harahem' || id === 'arde' || id === 'lavanea' || id === 'gargan') {
        // Deep volcanic/tectonic kneel -> explosive slam erupting outward
        targetPelvisY = -0.36 * charge + 0.16 * explode;
        setBoneTarget(chest, 0.62 * charge - 0.24 * explode, 0, 0);
        setBoneTarget(upperArmR, -0.25 * charge - 1.85 * explode, 0.2, -1.15 * explode);
        setBoneTarget(upperArmL, -0.25 * charge - 1.85 * explode, -0.2, 1.15 * explode);
        setBoneTarget(thighL, -0.65 * charge, 0, 0);
        setBoneTarget(shinL, 1.05 * charge, 0, 0);
        setBoneTarget(thighR, -0.65 * charge, 0, 0);
        setBoneTarget(shinR, 1.05 * charge, 0, 0);
      } else if (id === 'amihan' || id === 'avilan' || id === 'erenea' || id === 'pirena' || id === 'mira') {
        // Spinning cyclone/phoenix wing expansion burst
        targetPelvisY = -0.18 * charge + 0.52 * explode;
        setBoneTarget(root, 0, explode * Math.PI * 2, 0);
        setBoneTarget(chest, 0.35 * charge - 0.32 * explode, 0, 0);
        setBoneTarget(upperArmR, -0.45 * charge - 2.1 * explode, 0.25, -1.25 * explode);
        setBoneTarget(upperArmL, -0.45 * charge - 2.1 * explode, -0.25, 1.25 * explode);
      } else {
        // Classic regal coil -> radial power release (Mitena, Alena, Cassiopea, Adhara, Avria, Ether, Haliya, Agua, Celebes, Alipato)
        targetPelvisY = -0.22 * charge + 0.44 * explode;
        setBoneTarget(chest, 0.4 * charge - 0.3 * explode, 0, 0);
        setBoneTarget(head, 0.22 * charge - 0.38 * explode, 0, 0);
        setBoneTarget(upperArmR, -0.35 * charge - 2.05 * explode, 0.22, -1.05 * explode);
        setBoneTarget(upperArmL, -0.35 * charge - 2.05 * explode, -0.22, 1.05 * explode);
        setBoneTarget(thighL, -0.45 * charge, 0, 0);
        setBoneTarget(shinL, 0.85 * charge, 0, 0);
      }
    } else if (state === 'ultimate') {
      const lev = Math.sin(progress * Math.PI);
      const ascend = progress < 0.32 ? progress / 0.32 : 1;
      if (id === 'minea' || id === 'emre' || id === 'cassiopea' || id === 'haliya') {
        // Sovereign celestial slow 360° hover with divine wide arms
        targetPelvisY = 0.88 * lev;
        setBoneTarget(root, 0, progress * Math.PI * 2, 0);
        setBoneTarget(chest, -0.26 * lev, 0, 0);
        setBoneTarget(head, -0.32 * lev, 0, 0);
        setBoneTarget(upperArmR, -2.18 * lev, 0.25, -1.18 * lev);
        setBoneTarget(upperArmL, -2.18 * lev, -0.25, 1.18 * lev);
      } else if (id === 'danaya' || id === 'harahem' || id === 'arde' || id === 'gargan') {
        // Colossal high leap -> earth-shattering meteor drop slam
        const rise = progress < 0.5 ? Math.sin(progress * Math.PI) : 1 - (progress - 0.5) * 2;
        targetPelvisY = 0.92 * rise;
        setBoneTarget(chest, progress < 0.5 ? -0.34 * lev : 0.72 * lev, 0, 0);
        setBoneTarget(upperArmR, progress < 0.5 ? -2.55 * lev : -0.85 * lev, 0.22, -0.45 * lev);
        setBoneTarget(upperArmL, progress < 0.5 ? -2.55 * lev : -0.85 * lev, -0.22, 0.45 * lev);
      } else if (id === 'pirena' || id === 'lavanea' || id === 'alipato' || id === 'mira') {
        // Blazing crossed-arms eruption into soaring phoenix spread
        targetPelvisY = 0.76 * lev;
        setBoneTarget(chest, progress < 0.35 ? 0.32 * ascend : -0.38 * lev, 0, 0);
        setBoneTarget(upperArmR, progress < 0.35 ? -1.4 * ascend : -2.35 * lev, progress < 0.35 ? 0.65 : 0.15, progress < 0.35 ? 0.35 : -1.25 * lev);
        setBoneTarget(upperArmL, progress < 0.35 ? -1.4 * ascend : -2.35 * lev, progress < 0.35 ? -0.65 : -0.15, progress < 0.35 ? -0.35 : 1.25 * lev);
      } else {
        // Sovereign high levitation cast (Mitena, Alena, Amihan, Adhara, Avria, Ether, Agua, Celebes, Erenea, Avilan, Lira, Sari-a)
        targetPelvisY = 0.72 * lev;
        setBoneTarget(chest, -0.22 * lev, ascend * 0.35, 0);
        setBoneTarget(head, -0.28 * lev, 0, 0);
        setBoneTarget(upperArmR, -2.25 * lev, 0.22, -0.75 * lev);
        setBoneTarget(upperArmL, -2.25 * lev, -0.22, 0.75 * lev);
        setBoneTarget(thighL, -0.25 * lev, 0, 0);
        setBoneTarget(shinL, 0.45 * lev, 0, 0);
      }
    } else if (state === 'transform') {
      const t = Math.min(1, progress);
      if (t < 0.34) {
        const g = t / 0.34;
        targetPelvisY = -0.18 * g;
        setBoneTarget(pelvis, 0.14 * g, 0, 0);
        setBoneTarget(chest, 0.32 * g, 0, 0);
        setBoneTarget(head, 0.25 * g, 0, 0);
        setBoneTarget(upperArmR, -1.15 * g, 0.55 * g, 0.25 * g);
        setBoneTarget(forearmR, -1.35 * g, 0, 0);
        setBoneTarget(upperArmL, -1.15 * g, -0.55 * g, -0.25 * g);
        setBoneTarget(forearmL, -1.35 * g, 0, 0);
        setBoneTarget(thighL, -0.42 * g, 0, 0.12 * g);
        setBoneTarget(shinL, 0.78 * g, 0, 0);
        setBoneTarget(thighR, -0.42 * g, 0, -0.12 * g);
        setBoneTarget(shinR, 0.78 * g, 0, 0);
      } else if (t < 0.84) {
        const erupt = Math.sin(Math.min(1, (t - 0.34) / 0.5) * Math.PI);
        const spin = id === 'pirena' || id === 'amihan' || id === 'alena' ? Math.sin(Math.min(1, (t - 0.34) / 0.45) * Math.PI) * 0.45 : 0;
        targetPelvisY = 0.28 * erupt;
        setBoneTarget(pelvis, -0.08 * erupt, spin, 0);
        setBoneTarget(chest, -0.34 * erupt, -spin * 0.5, 0);
        setBoneTarget(head, -0.42 * erupt, 0, 0);
        setBoneTarget(upperArmR, -2.15 * erupt, 0.28, -1.05 * erupt);
        setBoneTarget(forearmR, -0.22 * erupt, 0, 0);
        setBoneTarget(upperArmL, -2.15 * erupt, -0.28, 1.05 * erupt);
        setBoneTarget(forearmL, -0.22 * erupt, 0, 0);
        setBoneTarget(thighL, -0.22 * erupt, 0, 0.16 * erupt);
        setBoneTarget(shinL, 0.38 * erupt, 0, 0);
        setBoneTarget(thighR, 0.18 * erupt, 0, -0.16 * erupt);
      }
    } else if (state === 'dash') {
      targetPelvisY = -0.14;
      setBoneTarget(chest, 0.58, 0, 0);
      setBoneTarget(head, -0.35, 0, 0);
      setBoneTarget(upperArmL, 0.75, 0, 0.35);
      setBoneTarget(upperArmR, 0.75, 0, -0.35);
      setBoneTarget(thighL, -0.55, 0, 0);
      setBoneTarget(thighR, 0.55, 0, 0);
    } else if (state === 'guard') {
      targetPelvisY = -0.08;
      setBoneTarget(chest, 0.12, -0.38, 0);
      setBoneTarget(upperArmR, -1.25, -0.55, -0.3);
      setBoneTarget(forearmR, -1.1, 0, 0.45);
      setBoneTarget(upperArmL, -1.3, 0.65, 0.25);
      setBoneTarget(forearmL, -1.0, 0, -0.35);
      setBoneTarget(thighL, -0.25, 0, 0);
      setBoneTarget(thighR, 0.25, 0, 0);
    } else if (state === 'hitstun') {
      const recoil = Math.sin(progress * Math.PI);
      setBoneTarget(chest, -0.42 * recoil, 0.25 * recoil, 0.12 * recoil);
      setBoneTarget(head, -0.45 * recoil, -0.2 * recoil, 0);
      setBoneTarget(upperArmL, -0.2, -0.3, 0.65 * recoil);
      setBoneTarget(upperArmR, -0.2, 0.3, -0.65 * recoil);
    } else if (state === 'dizzy') {
      const sway = Math.sin(elapsed * 4.8);
      const bob = Math.abs(Math.sin(elapsed * 2.4)) * 0.04;
      targetPelvisY = -0.28 - bob;
      setBoneTarget(pelvis, 0.08, sway * 0.14, sway * 0.12);
      setBoneTarget(chest, 0.42 + Math.sin(elapsed * 3.1) * 0.08, -sway * 0.18, sway * 0.16);
      setBoneTarget(head, 0.52, sway * 0.28, -sway * 0.22);
      setBoneTarget(thighL, -0.62, 0, -0.1);
      setBoneTarget(shinL, 1.12, 0, 0);
      setBoneTarget(thighR, -0.56, 0, 0.1);
      setBoneTarget(shinR, 1.04, 0, 0);
      setBoneTarget(upperArmL, 0.25, -0.2, 0.42 + sway * 0.1);
      setBoneTarget(forearmL, -0.45, 0, 0);
      setBoneTarget(upperArmR, 0.25, 0.2, -0.42 + sway * 0.1);
      setBoneTarget(forearmR, -0.45, 0, 0);
    } else if (state === 'knockdown') {
      const p = Math.min(1, progress);
      const isFalling = p < 0.42;
      const fall = isFalling ? Math.sin((p / 0.42) * (Math.PI / 2)) : 1 - (p - 0.42) / 0.58;
      targetPelvisY = -0.72 * fall;
      const riseFactor = 1 - fall;
      setBoneTarget(pelvis, -1.25 * fall + riseFactor * 0.2, riseFactor * 0.45, 0.18 * fall);
      setBoneTarget(chest, riseFactor * 0.4, -0.2 * fall + riseFactor * 0.12, 0.25 * fall);
      setBoneTarget(head, -0.3 * fall + riseFactor * 0.15, 0, 0);
      setBoneTarget(thighL, -0.5 * fall + riseFactor * 0.2, 0, 0);
      setBoneTarget(thighR, -0.6 * fall + riseFactor * 0.2, 0, 0);
      setBoneTarget(upperArmL, -0.6 * fall - riseFactor * 0.9, 0, 0.7 * fall);
      setBoneTarget(upperArmR, -0.4 * fall - riseFactor * 0.9, 0, -0.7 * fall);
    } else if (state === 'defeat') {
      const s1 = Math.min(1, progress / 0.38);
      const s2 = Math.max(0, Math.min(1, (progress - 0.34) / 0.46));
      targetPelvisY = -0.34 * s1 - 0.52 * s2;
      setBoneTarget(pelvis, 0.18 * s1 + 1.32 * s2, 0, 0.26 * s2);
      setBoneTarget(chest, 0.48 * s1 - 0.28 * s2, 0.14 * s2, 0.18 * s2);
      setBoneTarget(head, 0.45 * s1 - 0.2 * s2, -0.28 * s2, 0);
      setBoneTarget(thighL, -0.78 * s1 + 0.58 * s2, 0, -0.16 * s2);
      setBoneTarget(shinL, 1.38 * s1 - 1.05 * s2, 0, 0);
      setBoneTarget(thighR, -0.72 * s1 + 0.52 * s2, 0, 0.18 * s2);
      setBoneTarget(shinR, 1.28 * s1 - 0.96 * s2, 0, 0);
      setBoneTarget(upperArmL, -0.25 * s1 - 0.9 * s2, -0.2, 0.85 * s2);
      setBoneTarget(forearmL, -0.4, 0, 0);
      setBoneTarget(upperArmR, -0.2 * s1 - 0.8 * s2, 0.2, -0.95 * s2);
      setBoneTarget(forearmR, -0.35, 0, 0);
    } else if (state === 'finisherExec') {
      const p = progress;
      const fType = FIGHTER_ROSTER[id].finisherType;
      if (fType === 'heart') {
        const plunge = p < 0.32 ? p / 0.32 : p < 0.54 ? 1 - (p - 0.32) / 0.22 : 0;
        const raise = p >= 0.48 ? Math.min(1, (p - 0.48) / 0.24) : 0;
        setBoneTarget(chest, 0.34 * plunge - 0.12 * raise, -0.38 * plunge, 0);
        setBoneTarget(upperArmL, -1.42 * plunge - 2.55 * raise, 0.28 * plunge, 0.22);
        setBoneTarget(forearmL, -0.28 * raise, 0, 0);
        setBoneTarget(upperArmR, 0.38, 0.2, -0.48);
      } else if (fType === 'split') {
        targetPelvisY = Math.sin(Math.min(1, p * 1.45) * Math.PI) * 0.88;
        const slam = p < 0.44 ? -2.4 : THREE.MathUtils.lerp(-2.4, 1.32, Math.min(1, (p - 0.44) / 0.15));
        setBoneTarget(chest, p < 0.44 ? -0.35 : 0.6, 0, 0);
        setBoneTarget(upperArmR, slam, 0.08, -0.1);
        setBoneTarget(upperArmL, slam * 0.88, -0.1, 0.12);
      } else if (fType === 'shatter') {
        targetPelvisY = Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.42;
        const snap = p > 0.58 ? Math.min(1, (p - 0.58) / 0.18) : 0;
        setBoneTarget(chest, -0.12, 0, 0);
        setBoneTarget(upperArmR, -1.45, 0.2 + snap * 1.1, -0.3 - snap * 0.8);
        setBoneTarget(upperArmL, -1.45, -0.2 - snap * 1.1, 0.3 + snap * 0.8);
      } else {
        const cross = p < 0.36 ? -1.25 : THREE.MathUtils.lerp(-1.25, 1.5, Math.min(1, (p - 0.36) / 0.16));
        const hoist = p >= 0.52 ? Math.min(1, (p - 0.52) / 0.24) : 0;
        targetPelvisY = p > 0.34 && p < 0.54 ? -0.16 : 0;
        setBoneTarget(chest, 0.26 * (1 - hoist) - 0.1 * hoist, cross * 0.4 * (1 - hoist), 0);
        setBoneTarget(upperArmR, -1.25 * (1 - hoist) + 0.35 * hoist, cross * 0.95 * (1 - hoist), -0.65);
        setBoneTarget(upperArmL, -1.25 * (1 - hoist) - 2.55 * hoist, -cross * 0.95 * (1 - hoist), 0.65 * (1 - hoist) + 0.25 * hoist);
        setBoneTarget(forearmL, -0.25 * hoist, 0, 0);
      }
    } else if (state === 'finisherVictim') {
      const isShatter = attackerId ? FIGHTER_ROSTER[attackerId].finisherType === 'shatter' : false;
      if (isShatter) {
        targetPelvisY = 0;
        setBoneTarget(chest, -0.05, 0, 0);
        setBoneTarget(upperArmL, -0.45, -0.2, 0.55);
        setBoneTarget(upperArmR, -0.45, 0.2, -0.55);
      } else {
        const drop = Math.max(0, Math.min(1, (progress - 0.54) / 0.38));
        targetPelvisY = -0.32 - drop * 0.54;
        setBoneTarget(pelvis, 0.1 + drop * 1.38, 0, drop * 0.24);
        setBoneTarget(chest, 0.42 - drop * 0.22, 0, drop * 0.18);
        setBoneTarget(head, 0.52 - drop * 0.25, 0, 0);
        setBoneTarget(thighL, -0.72 + drop * 0.56, 0, -0.12);
        setBoneTarget(shinL, 1.32 - drop * 1.0, 0, 0);
        setBoneTarget(thighR, -0.72 + drop * 0.56, 0, 0.12);
        setBoneTarget(shinR, 1.32 - drop * 1.0, 0, 0);
        setBoneTarget(upperArmL, -0.35 * drop, -0.2, 0.55 + drop * 0.4);
        setBoneTarget(upperArmR, -0.35 * drop, 0.2, -0.55 - drop * 0.4);
      }
    } else if (state === 'victory') {
      const p = Math.min(1, progress * 1.8);
      const sway = Math.sin(elapsed * 2.4);

      if (id === 'pirena') {
        // Twin Hathor saber X-cross salute overhead with fierce war stance
        setBoneTarget(pelvis, 0, 0.1, 0);
        setBoneTarget(chest, 0.12 * p, 0, 0);
        setBoneTarget(head, -0.18 * p, 0, 0);
        setBoneTarget(upperArmR, -2.4 * p, 0.3, -0.6 * p);
        setBoneTarget(forearmR, -0.45 * p, 0, 0);
        setBoneTarget(upperArmL, -2.4 * p, -0.3, 0.6 * p);
        setBoneTarget(forearmL, -0.45 * p, 0, 0);
        setBoneTarget(thighL, -0.25 * p, 0, 0.15);
        setBoneTarget(thighR, 0.2 * p, 0, -0.15);
      } else if (id === 'amihan') {
        // Queen of Air: Gentle levitation floating in wind with crossed royal arms
        targetPelvisY = (0.28 + sway * 0.06) * p;
        setBoneTarget(chest, -0.1 * p, sway * 0.08, 0);
        setBoneTarget(head, -0.12 * p, 0, 0);
        setBoneTarget(upperArmR, -1.25 * p, 0.35 * p, -0.45 * p);
        setBoneTarget(forearmR, -1.4 * p, 0, -0.2);
        setBoneTarget(upperArmL, -1.25 * p, -0.35 * p, 0.45 * p);
        setBoneTarget(forearmL, -1.4 * p, 0, 0.2);
        setBoneTarget(thighL, 0.18 * p, 0, 0.1);
        setBoneTarget(shinL, -0.25 * p, 0, 0);
        setBoneTarget(thighR, -0.12 * p, 0, -0.1);
        setBoneTarget(shinR, 0.3 * p, 0, 0);
      } else if (id === 'danaya') {
        // Earth Guardian: Kneels in a grounded warrior fist-plant vow into the terra
        targetPelvisY = -0.45 * p;
        setBoneTarget(pelvis, 0.35 * p, 0, 0);
        setBoneTarget(chest, 0.42 * p, 0, 0);
        setBoneTarget(head, 0.22 * p, 0, 0);
        setBoneTarget(thighL, -1.15 * p, 0, 0);
        setBoneTarget(shinL, 1.45 * p, 0, 0);
        setBoneTarget(thighR, -0.4 * p, 0, 0.2);
        setBoneTarget(shinR, 0.7 * p, 0, 0);
        setBoneTarget(upperArmR, -0.75 * p, 0, -0.2);
        setBoneTarget(forearmR, -0.8 * p, 0, 0);
        setBoneTarget(upperArmL, -0.35 * p, -0.2, 0.3);
      } else if (id === 'alena') {
        // Water Keeper: Serene hydro prayer pose with hands brought together in tranquil reverence
        setBoneTarget(pelvis, 0, 0, 0);
        setBoneTarget(chest, 0.05 * p, 0, 0);
        setBoneTarget(head, 0.18 * p, 0, 0);
        setBoneTarget(upperArmR, -1.35 * p, 0.25 * p, -0.3 * p);
        setBoneTarget(forearmR, -1.45 * p, 0, -0.15);
        setBoneTarget(upperArmL, -1.35 * p, -0.25 * p, 0.3 * p);
        setBoneTarget(forearmL, -1.45 * p, 0, 0.15);
      } else if (id === 'mitena') {
        // Ice Queen: Esperanto crystal spear staff held upright with proud royal posture
        setBoneTarget(pelvis, 0, -0.15 * p, 0);
        setBoneTarget(chest, -0.12 * p, 0.15 * p, 0);
        setBoneTarget(head, -0.18 * p, -0.1 * p, 0);
        setBoneTarget(upperArmR, -0.55 * p, 0.18 * p, -0.22 * p);
        setBoneTarget(forearmR, -0.78 * p, 0, 0.14);
        setBoneTarget(upperArmL, 0.15 * p, -0.25 * p, 0.45 * p);
        setBoneTarget(forearmL, -1.05 * p, 0, 0);
      } else if (id === 'minea') {
        // Ynang Reyna: Extends right palm presenting the 4 floating Brilyantes in royal decree
        setBoneTarget(pelvis, 0, 0.14 * p, 0);
        setBoneTarget(chest, -0.12 * p, -0.10 * p, 0);
        setBoneTarget(head, -0.10 * p, 0.08 * p, 0);
        setBoneTarget(upperArmR, -1.38 * p, 0.22 * p, -0.18 * p);
        setBoneTarget(forearmR, -0.28 * p, 0, 0.12);
        setBoneTarget(upperArmL, -0.42 * p, -0.28 * p, 0.35 * p);
        setBoneTarget(forearmL, -0.82 * p, 0, -0.18);
      } else if (id === 'cassiopea') {
        // Mata of Encantadia: Sword resting in left arm, right hand conducting floating Seer Orb
        setBoneTarget(pelvis, 0, 0.15 * p, 0);
        setBoneTarget(chest, -0.08 * p, 0, 0);
        setBoneTarget(head, -0.15 * p, 0.12 * p, 0);
        setBoneTarget(upperArmR, -1.65 * p, 0.45 * p, -0.25);
        setBoneTarget(forearmR, -0.35 * p, 0, 0);
        setBoneTarget(upperArmL, -0.85 * p, -0.25, 0.45);
        setBoneTarget(forearmL, -1.15 * p, 0, 0);
        if (orbGroup) {
          orbGroup.position.set(0.35, 1.8 + Math.sin(elapsed * 3) * 0.12, 0.45);
        }
      } else if (id === 'gargan') {
        // Dark Gem Master: Impales claymore into ground, resting both hands on pommel
        setBoneTarget(pelvis, 0, 0, 0);
        setBoneTarget(chest, 0.15 * p, 0, 0);
        setBoneTarget(head, 0.05 * p, 0, 0);
        setBoneTarget(upperArmR, -0.95 * p, 0.25, -0.2);
        setBoneTarget(forearmR, -0.95 * p, 0, 0);
        setBoneTarget(upperArmL, -0.95 * p, -0.25, 0.2);
        setBoneTarget(forearmL, -0.95 * p, 0, 0);
        setBoneTarget(thighL, -0.2 * p, 0, 0.25);
        setBoneTarget(thighR, -0.2 * p, 0, -0.25);
      } else if (id === 'adhara') {
        // Soul Keeper: Scepter held upright with glowing soul gem shining proud
        setBoneTarget(chest, -0.08 * p, 0.12 * p, 0);
        setBoneTarget(head, -0.08 * p, -0.1 * p, 0);
        setBoneTarget(upperArmR, -0.52 * p, 0.16 * p, -0.20 * p);
        setBoneTarget(forearmR, -0.76 * p, 0, 0.14);
        setBoneTarget(upperArmL, -1.35 * p, -0.32, 0.42);
        setBoneTarget(forearmL, -1.10 * p, 0, 0);
      } else if (id === 'avria') {
        // Empress of Etheria: Scepter leveled horizontally forward in sovereign mandate
        setBoneTarget(chest, -0.14 * p, 0, 0);
        setBoneTarget(head, -0.18 * p, 0, 0);
        setBoneTarget(upperArmR, -1.55 * p, 0.15, -0.15);
        setBoneTarget(forearmR, -0.15 * p, 0, 0);
        setBoneTarget(upperArmL, 0.35 * p, -0.2, 0.45);
        setBoneTarget(forearmL, -1.15 * p, 0, 0);
      } else if (id === 'ether') {
        // Serpent Goddess: Venom staff held upright with flared cobra hood
        targetPelvisY = -0.08 * p;
        setBoneTarget(pelvis, 0, 0.20 * p, -0.10 * p);
        setBoneTarget(chest, 0.10 * p, -0.12 * p, 0.12 * p);
        setBoneTarget(head, -0.08 * p, 0.08 * p, -0.06 * p);
        setBoneTarget(upperArmR, -0.54 * p, 0.18 * p, -0.22 * p);
        setBoneTarget(forearmR, -0.78 * p, 0, 0.16);
        setBoneTarget(upperArmL, -0.32 * p, -0.42 * p, 0.50 * p);
        setBoneTarget(forearmL, -1.10 * p, 0, 0);
      } else if (id === 'emre') {
        // Bathala of Devas: Ascended golden posture with celestial spear pointing up to Devas
        targetPelvisY = (0.22 + sway * 0.05) * p;
        setBoneTarget(chest, -0.18 * p, 0, 0);
        setBoneTarget(head, -0.32 * p, 0, 0);
        setBoneTarget(upperArmR, -2.75 * p, 0.15, -0.25);
        setBoneTarget(forearmR, -0.15, 0, 0);
        setBoneTarget(upperArmL, -1.25 * p, -0.4, 0.65);
        setBoneTarget(forearmL, -0.35, 0, 0);
      } else if (id === 'arde') {
        // Dragon God of Balaak: Greataxe slung back, dragon wings flare wide with a roar
        setBoneTarget(pelvis, 0.2 * p, 0, 0);
        setBoneTarget(chest, -0.28 * p, 0, 0);
        setBoneTarget(head, -0.42 * p, 0, 0);
        setBoneTarget(upperArmR, -2.15 * p, 0.45, -0.75);
        setBoneTarget(forearmR, -0.65, 0, 0);
        setBoneTarget(upperArmL, -1.45 * p, -0.55, 0.85);
        setBoneTarget(forearmL, -0.55, 0, 0);
        setBoneTarget(thighL, -0.35 * p, 0, 0.25);
        setBoneTarget(thighR, -0.35 * p, 0, -0.25);
      } else if (id === 'haliya') {
        // Moon Keeper: Crescent chakram held across face in mysterious lunar eclipse salute
        setBoneTarget(chest, -0.08 * p, 0.2 * p, 0);
        setBoneTarget(head, 0.05 * p, -0.15 * p, 0);
        setBoneTarget(upperArmR, -1.85 * p, 0.35 * p, -0.55 * p);
        setBoneTarget(forearmR, -1.45 * p, 0, 0.15);
        setBoneTarget(upperArmL, -0.45 * p, -0.25, 0.45);
        setBoneTarget(forearmL, -0.85 * p, 0, 0);
      } else if (id === 'agua') {
        // Kambal-diwa ng Tubig: Trident held with two hands raised high summoning ocean tides
        setBoneTarget(chest, -0.15 * p, 0, 0);
        setBoneTarget(head, -0.22 * p, 0, 0);
        setBoneTarget(upperArmR, -2.55 * p, 0.2, -0.3);
        setBoneTarget(forearmR, -0.35 * p, 0, 0);
        setBoneTarget(upperArmL, -2.45 * p, -0.2, 0.3);
        setBoneTarget(forearmL, -0.45 * p, 0, 0);
      } else if (id === 'alipato') {
        // Kambal-diwa ng Apoy: Twin daggers crossed low then swept into acrobatic fire salute
        setBoneTarget(pelvis, 0.1 * p, 0, 0);
        setBoneTarget(chest, 0.25 * p, 0, 0);
        setBoneTarget(head, -0.15 * p, 0, 0);
        setBoneTarget(upperArmR, -2.25 * p, 0.35, -0.55);
        setBoneTarget(forearmR, -0.45 * p, 0, 0);
        setBoneTarget(upperArmL, -1.25 * p, -0.35, 0.75);
        setBoneTarget(forearmL, -0.95 * p, 0, 0);
      } else if (id === 'avilan' || id === 'erenea') {
        // Mulawin / Erenea Wind Spirit: Soaring airborne hover with wide-flared wings & skyward weapon salute
        targetPelvisY = (0.34 + sway * 0.06) * p;
        setBoneTarget(chest, -0.14 * p, 0.1 * p, 0);
        setBoneTarget(head, -0.22 * p, 0, 0);
        setBoneTarget(upperArmR, -2.5 * p, 0.25, -0.45);
        setBoneTarget(forearmR, -0.25 * p, 0, 0);
        setBoneTarget(upperArmL, -0.95 * p, -0.45, 0.75);
        setBoneTarget(forearmL, -0.35 * p, 0, 0);
        setBoneTarget(thighL, -0.22 * p, 0, 0.14);
        setBoneTarget(shinL, 0.48 * p, 0, 0);
        setBoneTarget(thighR, 0.16 * p, 0, -0.14);
      } else if (id === 'lavanea' || id === 'celebes' || id === 'harahem') {
        // Ancient Primordial Kambal-Diwa: Floating sovereign stance with raised trident / spear / hammer
        targetPelvisY = (0.28 + sway * 0.06) * p;
        setBoneTarget(chest, -0.1 * p, 0.18 * p, 0);
        setBoneTarget(head, -0.16 * p, -0.1 * p, 0);
        setBoneTarget(upperArmR, -2.55 * p, 0.22, -0.35);
        setBoneTarget(forearmR, -0.22 * p, 0, 0);
        setBoneTarget(upperArmL, -0.8 * p, -0.35, 0.55);
        setBoneTarget(forearmL, -0.65 * p, 0, 0);
      } else if (id === 'lira' || id === 'mira') {
        // Lirean-Hathorian Sang'gre Heirs: Proud blade salute
        setBoneTarget(chest, -0.08 * p, 0.22 * p, 0);
        setBoneTarget(head, -0.12 * p, -0.14 * p, 0);
        setBoneTarget(upperArmR, -2.45 * p, 0.28, -0.38);
        setBoneTarget(forearmR, -0.22 * p, 0, 0);
        setBoneTarget(upperArmL, -0.75 * p, -0.35, 0.52);
        setBoneTarget(forearmL, -0.65 * p, 0, 0);
      } else {
        // Sari-a: Gaia nature scepter held aloft while roots bloom
        setBoneTarget(chest, -0.12 * p, 0.12 * p, 0);
        setBoneTarget(head, -0.18 * p, -0.08 * p, 0);
        setBoneTarget(upperArmR, -2.6 * p, 0.2, -0.3);
        setBoneTarget(forearmR, -0.2 * p, 0, 0);
        setBoneTarget(upperArmL, -0.65 * p, -0.35, 0.45);
        setBoneTarget(forearmL, -0.75 * p, 0, 0);
      }

      // If victor is holding a severed head or ripped heart from Brutality, raise the trophy arm high
      if (heartGroup.visible) {
        setBoneTarget(upperArmL, -2.65 * p, 0.15, 0.25);
        setBoneTarget(forearmL, -0.25 * p, 0, 0);
      }
    }

    const lambda =
      state === 'hitstun' || state === 'light1' || state === 'light2' || state === 'light3' || state === 'beam'
        ? 24
        : 16;
    for (const b of allBones) {
      if (b === head && head.parent !== neck) continue;
      const t = targetRot.get(b)!;
      b.rotation.x = THREE.MathUtils.damp(b.rotation.x, t.x, lambda, dt);
      b.rotation.y = THREE.MathUtils.damp(b.rotation.y, t.y, lambda, dt);
      b.rotation.z = THREE.MathUtils.damp(b.rotation.z, t.z, lambda, dt);
    }
    currentPelvisOffsetY = THREE.MathUtils.damp(currentPelvisOffsetY, targetPelvisY, 15, dt);
    pelvis.position.y = boneWorldPositions.pelvis.y + currentPelvisOffsetY;

    const windBoost =
      state === 'dash'
        ? 0.55
        : state === 'outburst' || state === 'ultimate' || state === 'transform'
          ? 0.95
          : state === 'move'
            ? 0.28 * moveSpeedRatio
            : 0.08;
    for (let i = 0; i < capePanels.length; i++) {
      const panel = capePanels[i];
      const swayType = panel.userData.clothSway as 'front' | 'side' | undefined;
      const wave = Math.sin(elapsed * 4.5 + i * 0.9) * 0.055;
      if (swayType === 'front') {
        panel.rotation.x = -0.08 - windBoost * 0.24 + wave * 0.4;
      } else if (swayType === 'side') {
        panel.rotation.x = 0.04 + windBoost * 0.14 + wave * 0.4;
      } else {
        panel.rotation.x = 0.12 + windBoost * 0.65 + wave;
      }
    }
    for (const w of wingGroups) {
      const flare = state === 'outburst' || state === 'ultimate' || state === 'transform' ? 0.62 : 0;
      const flapFreq = state === 'transform' || state === 'victory' ? 7.5 : 3.0;
      const flapAmp = state === 'transform' || state === 'victory' ? 0.18 : 0.09;
      w.mesh.rotation.y = w.side * (0.18 + Math.sin(elapsed * flapFreq) * flapAmp + flare);
    }

    for (const h of rotatingHalos) {
      if (h.axis === 'z') h.mesh.rotation.z = elapsed * h.speed;
      else h.mesh.rotation.y = elapsed * h.speed;
    }

    for (const ob of orbiters) {
      ob.mesh.position.y = ob.baseY + Math.sin(elapsed * ob.speed) * 0.012;
      ob.mesh.rotation.y = Math.sin(elapsed * ob.speed * 0.6) * 0.15;
    }

    if (orbGroup) {
      orbGroup.rotation.y = elapsed * 2.8;
      orbGroup.rotation.x = Math.sin(elapsed * 2.2) * 0.35;
    }

    const isWindup =
      (state === 'heavy' && progress < 0.45) ||
      ((state === 'outburst' || state === 'ultimate') && progress < 0.35);
    if (isWindup) {
      ringMat.opacity = 0.62 + Math.sin(elapsed * 24) * 0.3;
      const s = 0.92 + progress * 0.72;
      telegraphRing.scale.set(s, s, 1);
    } else {
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 14, dt);
    }

    // Rotate & breathe the unique skill-matched foot sigil, back halo crest, and Brilyante chest gem
    const isCastingSkill =
      state === 'special' ||
      state === 'ability1' ||
      state === 'ability2' ||
      state === 'transform' ||
      state === 'ultimate' ||
      state === 'outburst' ||
      state === 'beam';
    const powerBurst =
      state === 'ultimate' || state === 'transform'
        ? 1.15
        : state === 'outburst' || state === 'beam'
          ? 0.95
          : isCastingSkill
            ? 0.72
            : isWarriorMode
              ? 0.45
              : 0;
    elementalSigil.rotation.z = elapsed * (0.44 + powerBurst * 1.35);
    const sigilScale = 0.92 + Math.sin(elapsed * 2.4) * 0.04 + powerBurst * 0.24;
    elementalSigil.scale.set(sigilScale, sigilScale, 1);
    sigilMat.opacity = THREE.MathUtils.damp(
      sigilMat.opacity,
      0.32 + Math.sin(elapsed * 2.4) * 0.06 + powerBurst * 0.42,
      8,
      dt,
    );

    skillBackHalo.rotation.z = -elapsed * (0.28 + powerBurst * 1.65);
    const haloScale = 0.9 + Math.sin(elapsed * 2.2) * 0.04 + powerBurst * 0.34;
    skillBackHalo.scale.set(haloScale, haloScale, 1);
    skillBackHaloMat.opacity = THREE.MathUtils.damp(
      skillBackHaloMat.opacity,
      0.14 + Math.sin(elapsed * 2.2) * 0.04 + powerBurst * 0.58,
      9,
      dt,
    );

    const gemTarget = 1.35 + Math.sin(elapsed * 3.0) * 0.18 + powerBurst * 2.75;
    for (let i = 0; i < brilyanteGemMats.length; i++) {
      brilyanteGemMats[i].emissiveIntensity = THREE.MathUtils.damp(
        brilyanteGemMats[i].emissiveIntensity,
        gemTarget,
        10,
        dt,
      );
    }

    if (updateFingerGripCurl) {
      const breath = Math.sin(elapsed * 3.1);
      const curlStrength =
        state === 'beam'
          ? 1.15
          : state === 'outburst' || state === 'ultimate'
            ? 1.18
            : state === 'hitstun' || state === 'dizzy'
              ? 0.94
              : 1.0 + breath * 0.025;
      updateFingerGripCurl(curlStrength);
    }
  };

  const setHitFlash = (amount: number) => {
    clonedMaterials.forEach((mat) => {
      if (!mat.userData.baseEmissive) {
        mat.userData.baseEmissive = mat.emissive.clone();
        mat.userData.baseEmissiveIntensity = mat.emissiveIntensity;
      }
      const baseEm: THREE.Color = mat.userData.baseEmissive;
      const baseInt: number = mat.userData.baseEmissiveIntensity;
      if (amount > 0.01) {
        mat.emissive.copy(baseEm).lerp(new THREE.Color(0xff4422), amount);
        mat.emissiveIntensity = baseInt + amount * 2.4;
      } else {
        mat.emissive.copy(baseEm);
        mat.emissiveIntensity = baseInt;
      }
    });
  };

  const setTransformationGlow = (amount: number, colorHex: number) => {
    const glowCol = new THREE.Color(colorHex);
    clonedMaterials.forEach((mat) => {
      if (!mat.userData.baseEmissive) {
        mat.userData.baseEmissive = mat.emissive.clone();
        mat.userData.baseEmissiveIntensity = mat.emissiveIntensity;
      }
      const baseEm: THREE.Color = mat.userData.baseEmissive;
      const baseInt: number = mat.userData.baseEmissiveIntensity;
      if (amount > 0.01) {
        mat.emissive.copy(baseEm).lerp(glowCol, Math.min(1, amount * 0.9));
        mat.emissiveIntensity = baseInt + amount * 2.6;
      } else {
        mat.emissive.copy(baseEm);
        mat.emissiveIntensity = baseInt;
      }
    });
  };

  const setWarriorMode = (active: boolean) => {
    if (!canTransform) {
      isWarriorMode = false;
      return;
    }
    isWarriorMode = active;
    for (const part of gownParts) {
      part.visible = !active;
    }
    for (const part of warriorParts) {
      if (isHeartlessBrutality && frontChestArmor.includes(part)) {
        part.visible = false;
      } else {
        part.visible = active;
      }
    }
    for (const plate of frontChestArmor) {
      if (plate.userData.warriorOnly) {
        plate.visible = active && !isHeartlessBrutality;
      } else if (gownParts.includes(plate)) {
        plate.visible = !active && !isHeartlessBrutality;
      } else {
        plate.visible = !isHeartlessBrutality;
      }
    }
  };

  // Gradual top-to-bottom reveal during 4-Sang'gre Magic Circle transformation
  const setTransformSweep = (sweepHeight: number | null, toWarrior: boolean) => {
    if (!canTransform) return;
    if (sweepHeight === null) {
      setWarriorMode(toWarrior);
      return;
    }
    isWarriorMode = toWarrior;
    for (const part of gownParts) {
      const h = typeof part.userData.partHeight === 'number' ? (part.userData.partHeight as number) : 1.2;
      part.visible = toWarrior ? h < sweepHeight : h >= sweepHeight;
    }
    for (const part of warriorParts) {
      if (isHeartlessBrutality && frontChestArmor.includes(part)) {
        part.visible = false;
      } else {
        const h = typeof part.userData.partHeight === 'number' ? (part.userData.partHeight as number) : 1.2;
        part.visible = toWarrior ? h >= sweepHeight : h < sweepHeight;
      }
    }
    for (const plate of frontChestArmor) {
      const h = typeof plate.userData.partHeight === 'number' ? (plate.userData.partHeight as number) : 1.2;
      if (plate.userData.warriorOnly) {
        plate.visible = !isHeartlessBrutality && (toWarrior ? h >= sweepHeight : h < sweepHeight);
      } else if (gownParts.includes(plate)) {
        plate.visible = !isHeartlessBrutality && (toWarrior ? h < sweepHeight : h >= sweepHeight);
      } else {
        plate.visible = !isHeartlessBrutality;
      }
    }
  };

  setWarriorMode(false);

  const attachSeveredHead = (victimHead: THREE.Group) => {
    if (victimHead.parent !== handL) {
      handL.add(victimHead);
    }
    victimHead.position.set(0.02, 0.13, 0.14);
    victimHead.rotation.set(-0.22, 0.35, 0.08);
  };

  const setBrutalityEffect = (mode: BrutalityMode, progress: number, elapsed: number) => {
    heartGroup.visible = mode === 'holdHeart';
    if (mode === 'holdHeart') {
      const beat = 1 + Math.sin(elapsed * 14) * 0.16;
      heartGroup.scale.setScalar(beat);
    }

    const heartless = mode === 'victimHeartless';
    isHeartlessBrutality = heartless;
    chestWoundGroup.visible = heartless;
    for (const plate of frontChestArmor) {
      if (plate.userData.warriorOnly) {
        plate.visible = !heartless && isWarriorMode;
      } else if (gownParts.includes(plate)) {
        plate.visible = !heartless && !isWarriorMode;
      } else {
        plate.visible = !heartless;
      }
    }

    if (mode === 'victimSplit') {
      waistCapLower.visible = true;
      waistCapUpper.visible = true;
      const t = Math.min(1, progress);
      const slide = Math.min(1, t / 0.4);
      const drop = Math.max(0, (t - 0.25) / 0.75);
      spine.position.set(
        defaultSpineLocalPos.x + slide * 0.38 + drop * 0.58,
        defaultSpineLocalPos.y + Math.sin(t * Math.PI) * 0.22 - drop * 0.94,
        defaultSpineLocalPos.z + drop * 0.32,
      );
      spine.rotation.set(drop * 1.28, slide * 0.35 + drop * 0.45, -slide * 0.48 - drop * 0.95);
    } else {
      waistCapLower.visible = false;
      waistCapUpper.visible = false;
      spine.position.copy(defaultSpineLocalPos);
      spine.rotation.set(0, 0, 0);
    }

    if (mode === 'victimDecap') {
      neckCap.visible = true;
      if (head.parent === neck) {
        const t = Math.min(1, progress);
        head.position.set(
          defaultHeadLocalPos.x + t * 0.25,
          defaultHeadLocalPos.y + Math.sin(t * Math.PI) * 0.42,
          defaultHeadLocalPos.z - t * 0.12,
        );
        head.rotation.set(t * 2.4, t * 1.2, t * 0.9);
      }
    } else {
      neckCap.visible = false;
      if (head.parent === neck) {
        head.position.copy(defaultHeadLocalPos);
      }
    }

    if (mode === 'victimFrozen') {
      iceShell.visible = true;
      iceShell.scale.set(
        0.75 * Math.min(1, progress * 1.6),
        1.35 * Math.min(1, progress * 1.6),
        0.68 * Math.min(1, progress * 1.6),
      );
      root.visible = true;
    } else if (mode === 'victimShattered') {
      iceShell.visible = false;
      root.visible = false;
      contactShadow.visible = false;
    } else {
      iceShell.visible = false;
      root.visible = true;
      contactShadow.visible = true;
    }
  };

  const resetBrutality = () => {
    if (head.parent !== neck) {
      neck.add(head);
    }
    head.position.copy(defaultHeadLocalPos);
    head.rotation.set(0, 0, 0);
    setBrutalityEffect('none', 0, 0);
  };

  return {
    id,
    group,
    bones,
    weaponTip,
    weaponBase,
    rightPalmSocket,
    leftPalmSocket,
    orbGroup,
    contactShadow,
    telegraphRing,
    setPose,
    setBrutalityEffect,
    attachSeveredHead,
    resetBrutality,
    setHitFlash,
    setTransformationGlow,
    setWarriorMode,
    setTransformSweep,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      clonedMaterials.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
      goreMat.dispose();
      darkCavityMat.dispose();
      boneMat.dispose();
      iceShellMat.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      ringMat.dispose();
      sigilMat.dispose();
      skillBackHaloMat.dispose();
    },
  };
}
