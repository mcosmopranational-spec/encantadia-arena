import * as THREE from 'three';
import { MaterialLibrary } from './materials';
import { ArenaId } from './types';
import { createArenaWeather } from './weather';

export const ARENA_PLAYABLE_RADIUS = 4.65;
export const DAIS_RADIUS = 4.2;
export const DAIS_TOP_Y = 0.16;
export const FLOOR_TOP_Y = 0.0;

export function groundHeightAt(x: number, z: number): number {
  const distSq = x * x + z * z;
  if (distSq <= DAIS_RADIUS * DAIS_RADIUS) {
    return DAIS_TOP_Y;
  }
  return FLOOR_TOP_Y;
}

export interface ArenaLightingSpec {
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimCool: number;
  rimWarm: number;
}

export interface ArenaInstance {
  arenaId: ArenaId;
  group: THREE.Group;
  lighting: ArenaLightingSpec;
  update: (elapsed: number, intensityBoost: number, dt?: number) => void;
  dispose: () => void;
}

type ChasmKind = 'lava' | 'water' | 'clouds' | 'ice';

interface RealmPalette {
  abyss: [number, number, number];
  horizon: [number, number, number];
  midSky: [number, number, number];
  zenith: [number, number, number];
  riftGlow: [number, number, number];
  floorColor: number;
  floorRoughness: number;
  cliffColor: number;
  daisColor: number;
  daisEmissive: number;
  runeColor: number;
  trimColor: number;
  spikeColor: number;
  spikeEmissive: number;
  chasmKind: ChasmKind;
  chasmColor: number;
  chasmEmissive: number;
  brazierColor: number;
  particleColor: number;
  particleFall: boolean;
  lighting: ArenaLightingSpec;
}

const REALM_PALETTES: Record<ArenaId, RealmPalette> = {
  lireo: {
    abyss: [0.03, 0.08, 0.22],
    horizon: [0.12, 0.32, 0.72],
    midSky: [0.08, 0.22, 0.52],
    zenith: [0.03, 0.11, 0.28],
    riftGlow: [0.3, 0.7, 1.0],
    floorColor: 0xf8fafc,
    floorRoughness: 0.22,
    cliffColor: 0x1e3a8a,
    daisColor: 0x1d4ed8,
    daisEmissive: 0xfbbf24,
    runeColor: 0x38bdf8,
    trimColor: 0xfbbf24,
    spikeColor: 0xfde047,
    spikeEmissive: 0xd97706,
    chasmKind: 'water',
    chasmColor: 0x1e40af,
    chasmEmissive: 0x3b82f6,
    brazierColor: 0xfbbf24,
    particleColor: 0x93c5fd,
    particleFall: false,
    lighting: {
      bgHex: 0x0f172a,
      fogHex: 0x1e293b,
      fogDensity: 0.009,
      hemiSky: 0xf0fdf4,
      hemiGround: 0x1e3a8a,
      hemiIntensity: 1.2,
      rimCool: 0x38bdf8,
      rimWarm: 0xfbbf24,
    },
  },
  devas: {
    abyss: [0.16, 0.12, 0.06],
    horizon: [0.68, 0.52, 0.25],
    midSky: [0.24, 0.38, 0.65],
    zenith: [0.09, 0.18, 0.42],
    riftGlow: [1.0, 0.85, 0.35],
    floorColor: 0xf3ecd8,
    floorRoughness: 0.3,
    cliffColor: 0xd6c7a1,
    daisColor: 0xdfd3b4,
    daisEmissive: 0xf59e0b,
    runeColor: 0xfacc15,
    trimColor: 0xfef08a,
    spikeColor: 0xfde68a,
    spikeEmissive: 0xd97706,
    chasmKind: 'clouds',
    chasmColor: 0xfef3c7,
    chasmEmissive: 0xf59e0b,
    brazierColor: 0xfacc15,
    particleColor: 0xfef08a,
    particleFall: false,
    lighting: {
      bgHex: 0x26345c,
      fogHex: 0x453b27,
      fogDensity: 0.0095,
      hemiSky: 0xfef9c3,
      hemiGround: 0x785a28,
      hemiIntensity: 1.25,
      rimCool: 0x93c5fd,
      rimWarm: 0xfacc15,
    },
  },
  balaak: {
    abyss: [0.02, 0.014, 0.025],
    horizon: [0.25, 0.035, 0.045],
    midSky: [0.06, 0.04, 0.09],
    zenith: [0.015, 0.015, 0.035],
    riftGlow: [0.72, 0.12, 0.06],
    floorColor: 0x262834,
    floorRoughness: 0.68,
    cliffColor: 0x1b171d,
    daisColor: 0x2f3444,
    daisEmissive: 0xdc2626,
    runeColor: 0xef4444,
    trimColor: 0xd4a147,
    spikeColor: 0x17141c,
    spikeEmissive: 0x7f1d1d,
    chasmKind: 'lava',
    chasmColor: 0xff3b0f,
    chasmEmissive: 0xdc2626,
    brazierColor: 0xff4216,
    particleColor: 0xff5a22,
    particleFall: false,
    lighting: {
      bgHex: 0x07060d,
      fogHex: 0x14070b,
      fogDensity: 0.0135,
      hemiSky: 0x6b7fd7,
      hemiGround: 0x3b0f0a,
      hemiIntensity: 0.85,
      rimCool: 0x6366f1,
      rimWarm: 0xff5522,
    },
  },
  isla_cassiopea: {
    abyss: [0.02, 0.02, 0.07],
    horizon: [0.16, 0.09, 0.34],
    midSky: [0.07, 0.06, 0.22],
    zenith: [0.02, 0.02, 0.09],
    riftGlow: [0.76, 0.52, 1.0],
    floorColor: 0x352e52,
    floorRoughness: 0.4,
    cliffColor: 0x25203b,
    daisColor: 0x413666,
    daisEmissive: 0xa855f7,
    runeColor: 0xc084fc,
    trimColor: 0xfde047,
    spikeColor: 0xa855f7,
    spikeEmissive: 0x6b21a8,
    chasmKind: 'water',
    chasmColor: 0x312e81,
    chasmEmissive: 0x7e22ce,
    brazierColor: 0xc084fc,
    particleColor: 0xe9d5ff,
    particleFall: false,
    lighting: {
      bgHex: 0x0b0820,
      fogHex: 0x160f30,
      fogDensity: 0.012,
      hemiSky: 0xd8b4fe,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 0.98,
      rimCool: 0xc084fc,
      rimWarm: 0x67e8f9,
    },
  },
  sapiro: {
    abyss: [0.08, 0.06, 0.04],
    horizon: [0.36, 0.24, 0.12],
    midSky: [0.14, 0.16, 0.24],
    zenith: [0.04, 0.06, 0.14],
    riftGlow: [0.95, 0.65, 0.22],
    floorColor: 0x6f5b43,
    floorRoughness: 0.65,
    cliffColor: 0x4a3b2a,
    daisColor: 0x7c6548,
    daisEmissive: 0xd97706,
    runeColor: 0xf59e0b,
    trimColor: 0xfbbf24,
    spikeColor: 0x574635,
    spikeEmissive: 0x92400e,
    chasmKind: 'clouds',
    chasmColor: 0x927248,
    chasmEmissive: 0xb45309,
    brazierColor: 0xf59e0b,
    particleColor: 0xfcd34d,
    particleFall: false,
    lighting: {
      bgHex: 0x1a1510,
      fogHex: 0x261d14,
      fogDensity: 0.0115,
      hemiSky: 0xfde68a,
      hemiGround: 0x3b2c1d,
      hemiIntensity: 1.0,
      rimCool: 0x93c5fd,
      rimWarm: 0xf59e0b,
    },
  },
  adamya: {
    abyss: [0.01, 0.07, 0.09],
    horizon: [0.06, 0.36, 0.42],
    midSky: [0.04, 0.19, 0.29],
    zenith: [0.02, 0.08, 0.16],
    riftGlow: [0.15, 0.85, 0.95],
    floorColor: 0x29535c,
    floorRoughness: 0.46,
    cliffColor: 0x1f3d42,
    daisColor: 0x326b73,
    daisEmissive: 0x06b6d4,
    runeColor: 0x22d3ee,
    trimColor: 0x5eead4,
    spikeColor: 0x2dd4bf,
    spikeEmissive: 0x0e7490,
    chasmKind: 'water',
    chasmColor: 0x0891b2,
    chasmEmissive: 0x06b6d4,
    brazierColor: 0x22d3ee,
    particleColor: 0x5eead4,
    particleFall: false,
    lighting: {
      bgHex: 0x062026,
      fogHex: 0x092c33,
      fogDensity: 0.0115,
      hemiSky: 0xa5f3fc,
      hemiGround: 0x134e4a,
      hemiIntensity: 1.05,
      rimCool: 0x22d3ee,
      rimWarm: 0x34d399,
    },
  },
  hathoria: {
    abyss: [0.03, 0.01, 0.01],
    horizon: [0.42, 0.09, 0.02],
    midSky: [0.14, 0.04, 0.03],
    zenith: [0.04, 0.015, 0.02],
    riftGlow: [1.0, 0.38, 0.06],
    floorColor: 0x2c2224,
    floorRoughness: 0.6,
    cliffColor: 0x1f1718,
    daisColor: 0x3b2826,
    daisEmissive: 0xf97316,
    runeColor: 0xf97316,
    trimColor: 0xfbbf24,
    spikeColor: 0x221818,
    spikeEmissive: 0xc2410c,
    chasmKind: 'lava',
    chasmColor: 0xf97316,
    chasmEmissive: 0xea580c,
    brazierColor: 0xf97316,
    particleColor: 0xfb923c,
    particleFall: false,
    lighting: {
      bgHex: 0x140705,
      fogHex: 0x1f0a06,
      fogDensity: 0.0125,
      hemiSky: 0xfdba74,
      hemiGround: 0x431407,
      hemiIntensity: 0.92,
      rimCool: 0xfb7185,
      rimWarm: 0xf97316,
    },
  },
  mineave: {
    abyss: [0.04, 0.1, 0.18],
    horizon: [0.22, 0.48, 0.72],
    midSky: [0.09, 0.22, 0.42],
    zenith: [0.03, 0.08, 0.2],
    riftGlow: [0.55, 0.9, 1.0],
    floorColor: 0xdbeafe,
    floorRoughness: 0.22,
    cliffColor: 0x64748b,
    daisColor: 0xbae6fd,
    daisEmissive: 0x0284c7,
    runeColor: 0x38bdf8,
    trimColor: 0xe0f2fe,
    spikeColor: 0x7dd3fc,
    spikeEmissive: 0x0369a1,
    chasmKind: 'ice',
    chasmColor: 0x0ea5e9,
    chasmEmissive: 0x38bdf8,
    brazierColor: 0x38bdf8,
    particleColor: 0xf0f9ff,
    particleFall: true,
    lighting: {
      bgHex: 0x0b1f38,
      fogHex: 0x112a47,
      fogDensity: 0.0105,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x1e3a5f,
      hemiIntensity: 1.18,
      rimCool: 0x38bdf8,
      rimWarm: 0xc084fc,
    },
  },
};

function createBeveledBox(w: number, h: number, d: number, bevel = 0.08): THREE.BufferGeometry {
  const hw = Math.max(0.01, w / 2 - bevel);
  const hh = Math.max(0.01, h / 2 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

function createLandscapeGeometry(arenaId: ArenaId): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(8.8, 62, 84, 18);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const cliffStep = r < 11.2 ? THREE.MathUtils.lerp(-2.5, 0.2, (r - 8.8) / 2.4) : 0.2;
    pos.setY(i, cliffStep);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRealmDaisTextures(
  pal: RealmPalette,
  arenaId: ArenaId,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rctx = r.getContext('2d')!;

  const e = document.createElement('canvas');
  e.width = size;
  e.height = size;
  const ectx = e.getContext('2d')!;

  const baseCol = new THREE.Color(pal.daisColor);
  const trimCol = new THREE.Color(pal.trimColor);
  const runeCol = new THREE.Color(pal.runeColor);
  const darkCol = baseCol.clone().multiplyScalar(0.55);
  const lightCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.22);

  const cx = size / 2;
  const cy = size / 2;

  // 1. Base polished radial marble / carved stone gradient
  const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
  grad.addColorStop(0, `#${lightCol.getHexString()}`);
  grad.addColorStop(0.58, `#${baseCol.getHexString()}`);
  grad.addColorStop(0.92, `#${darkCol.getHexString()}`);
  grad.addColorStop(1, `#${darkCol.clone().multiplyScalar(0.75).getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#8a8a8a';
  bctx.fillRect(0, 0, size, size);

  const baseRoughHex = arenaId === 'mineave' || arenaId === 'lireo' ? '#3d3d3d' : '#6c6c6c';
  rctx.fillStyle = baseRoughHex;
  rctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // 2. Subtle organic marble / mineral veins (deterministic PRNG so realms look consistent)
  let seed = 1337 + arenaId.length * 91 + pal.daisColor;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let v = 0; v < 46; v++) {
    let x = rand() * size;
    let y = rand() * size;
    const isGold = v % 7 === 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    bctx.beginPath();
    bctx.moveTo(x, y);
    const steps = 10 + Math.floor(rand() * 14);
    let ang = rand() * Math.PI * 2;
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.8;
      x += Math.cos(ang) * (18 + rand() * 34);
      y += Math.sin(ang) * (18 + rand() * 34);
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.strokeStyle = isGold
      ? `rgba(${Math.round(trimCol.r * 255)},${Math.round(trimCol.g * 255)},${Math.round(trimCol.b * 255)},0.16)`
      : `rgba(255,255,255,${0.04 + rand() * 0.08})`;
    ctx.lineWidth = isGold ? 1.8 : 0.8 + rand() * 2.2;
    ctx.stroke();

    bctx.strokeStyle = isGold ? '#b2b2b2' : '#707070';
    bctx.lineWidth = isGold ? 1.5 : 1.0;
    bctx.stroke();
  }

  // 3. Carved radial marble slab joints (16 grand wedge tiles)
  ctx.save();
  bctx.save();
  rctx.save();
  ctx.translate(cx, cy);
  bctx.translate(cx, cy);
  rctx.translate(cx, cy);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14);
    ctx.lineTo(Math.cos(a) * size * 0.495, Math.sin(a) * size * 0.495);
    ctx.stroke();

    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 4;
    bctx.beginPath();
    bctx.moveTo(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14);
    bctx.lineTo(Math.cos(a) * size * 0.495, Math.sin(a) * size * 0.495);
    bctx.stroke();

    rctx.strokeStyle = '#b8b8b8';
    rctx.lineWidth = 4;
    rctx.beginPath();
    rctx.moveTo(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14);
    rctx.lineTo(Math.cos(a) * size * 0.495, Math.sin(a) * size * 0.495);
    rctx.stroke();
  }
  ctx.restore();
  bctx.restore();
  rctx.restore();

  // 4. Concentric antique gold inlay rings & glowing rune circle
  const drawRing = (
    target: CanvasRenderingContext2D,
    rad: number,
    width: number,
    stroke: string,
    dashed = false,
  ) => {
    target.save();
    target.beginPath();
    if (dashed) target.setLineDash([18, 12]);
    target.arc(cx, cy, rad, 0, Math.PI * 2);
    target.strokeStyle = stroke;
    target.lineWidth = width;
    target.stroke();
    target.restore();
  };

  const trimHex = `#${trimCol.getHexString()}`;
  const runeHex = `#${runeCol.getHexString()}`;

  // Metallic gold inlaid geometry
  drawRing(ctx, size * 0.46, 10, trimHex);
  drawRing(ctx, size * 0.425, 4, trimHex, true);
  drawRing(ctx, size * 0.315, 7, trimHex);
  drawRing(ctx, size * 0.285, 3, runeHex);
  drawRing(ctx, size * 0.14, 6, trimHex);

  // Subtle metallic shine in roughness map
  drawRing(rctx, size * 0.46, 12, '#1f1f1f');
  drawRing(rctx, size * 0.315, 9, '#1f1f1f');
  drawRing(rctx, size * 0.14, 8, '#1f1f1f');

  // Bump raised bevels on gold inlays
  drawRing(bctx, size * 0.46, 10, '#dedede');
  drawRing(bctx, size * 0.315, 8, '#d4d4d4');
  drawRing(bctx, size * 0.14, 7, '#dedede');

  // Emissive rune mask (soft inner sigil glow)
  drawRing(ectx, size * 0.46, 5, runeHex);
  drawRing(ectx, size * 0.285, 5, runeHex);
  drawRing(ectx, size * 0.14, 4, runeHex);

  // 5. Sacred 8-point Encantadia Brilyante Star Medallion at center
  const drawStar = (
    target: CanvasRenderingContext2D,
    points: number,
    outerR: number,
    innerR: number,
    stroke: string,
    fill: string | null,
    lineW: number,
    rot = -Math.PI / 2,
  ) => {
    target.save();
    target.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rr = i % 2 === 0 ? outerR : innerR;
      const a = rot + (i / (points * 2)) * Math.PI * 2;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
    if (fill) {
      target.fillStyle = fill;
      target.fill();
    }
    target.strokeStyle = stroke;
    target.lineWidth = lineW;
    target.stroke();
    target.restore();
  };

  drawStar(ctx, 8, size * 0.31, size * 0.165, trimHex, `rgba(${Math.round(darkCol.r * 255)},${Math.round(darkCol.g * 255)},${Math.round(darkCol.b * 255)},0.35)`, 5);
  drawStar(ctx, 4, size * 0.135, size * 0.048, trimHex, `rgba(${Math.round(runeCol.r * 255)},${Math.round(runeCol.g * 255)},${Math.round(runeCol.b * 255)},0.45)`, 4, Math.PI / 4);
  drawStar(bctx, 8, size * 0.31, size * 0.165, '#dcdcdc', null, 5);
  drawStar(ectx, 8, size * 0.31, size * 0.165, runeHex, null, 3);
  drawStar(ectx, 4, size * 0.135, size * 0.048, runeHex, runeHex, 2, Math.PI / 4);

  // Subtle decorative compass dots around outer border
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const dx = cx + Math.cos(a) * size * 0.375;
    const dy = cy + Math.sin(a) * size * 0.375;
    const big = i % 4 === 0;
    ctx.beginPath();
    ctx.arc(dx, dy, big ? 7 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = big ? runeHex : trimHex;
    ctx.fill();
    if (big) {
      ectx.beginPath();
      ectx.arc(dx, dy, 6.5, 0, Math.PI * 2);
      ectx.fillStyle = runeHex;
      ectx.fill();
    }
  }

  const mkTex = (canvas: HTMLCanvasElement, isSrgb: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  return {
    map: mkTex(c, true),
    bumpMap: mkTex(b, false),
    roughnessMap: mkTex(r, false),
    emissiveMap: mkTex(e, true),
  };
}

function createRealmStoneSlabTextures(pal: RealmPalette): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;

  const baseCol = new THREE.Color(pal.floorColor);
  const darkCol = baseCol.clone().multiplyScalar(0.8);
  ctx.fillStyle = `#${baseCol.getHexString()}`;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  const cells = 4;
  const step = size / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const offset = row % 2 === 1 ? step * 0.5 : 0;
      const x = ((col * step + offset) % size);
      const y = row * step;
      const tint = 0.92 + ((row * 7 + col * 13) % 5) * 0.035;
      const tileCol = baseCol.clone().multiplyScalar(tint);
      ctx.fillStyle = `#${tileCol.getHexString()}`;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      if (x + step > size) {
        ctx.fillRect(0, y + 3, x + step - size - 3, step - 6);
      }

      ctx.strokeStyle = `#${darkCol.getHexString()}`;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
      bctx.strokeStyle = '#383838';
      bctx.lineWidth = 5;
      bctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  // Fine stone grain stipple
  for (let i = 0; i < 650; i++) {
    const px = (i * 197) % size;
    const py = (i * 313 + Math.floor(i / 5) * 17) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(px, py, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#a4a4a4' : '#767676';
    bctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

export function buildEncantadiaArena(mats: MaterialLibrary, arenaId: ArenaId = 'lireo'): ArenaInstance {
  const pal = REALM_PALETTES[arenaId];
  const group = new THREE.Group();
  group.name = `ENCANTADIA_ARENA_${arenaId.toUpperCase()}`;
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];
  const localTextures: THREE.Texture[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    localTextures.push(t);
    return t;
  };

  // Procedural realm PBR floor & engraved Brilyante dais maps
  const daisTex = createRealmDaisTextures(pal, arenaId);
  trackTex(daisTex.map);
  trackTex(daisTex.bumpMap);
  trackTex(daisTex.roughnessMap);
  trackTex(daisTex.emissiveMap);

  const floorTex = createRealmStoneSlabTextures(pal);
  trackTex(floorTex.map);
  trackTex(floorTex.bumpMap);

  // Realm-specific materials (so swapping realms never pollutes shared MaterialLibrary)
  const floorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.035,
      roughness: pal.floorRoughness,
      metalness: arenaId === 'mineave' ? 0.24 : 0.18,
      clearcoat: arenaId === 'mineave' || arenaId === 'lireo' ? 0.32 : 0.12,
      clearcoatRoughness: 0.28,
    }),
  );
  const cliffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.cliffColor,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );
  const daisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: daisTex.map,
      bumpMap: daisTex.bumpMap,
      bumpScale: 0.042,
      roughnessMap: daisTex.roughnessMap,
      roughness: 0.55,
      metalness: 0.34,
      emissive: 0xffffff,
      emissiveMap: daisTex.emissiveMap,
      emissiveIntensity: 0.72,
      clearcoat: arenaId === 'mineave' || arenaId === 'lireo' ? 0.42 : 0.2,
      clearcoatRoughness: 0.22,
    }),
  );
  const runeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.runeColor,
      emissive: pal.runeColor,
      emissiveIntensity: 2.2,
      roughness: 0.22,
      metalness: 0.2,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.trimColor,
      roughness: 0.2,
      metalness: 0.92,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    }),
  );
  const daisHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: pal.runeColor,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Chasm Floor Material (Lava / Water / Clouds / Frozen Lake)
  const chasmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.chasmColor,
      emissive: pal.chasmEmissive,
      emissiveIntensity: pal.chasmKind === 'lava' ? 1.45 : pal.chasmKind === 'clouds' ? 0.65 : 0.78,
      roughness: pal.chasmKind === 'water' || pal.chasmKind === 'ice' ? 0.18 : 0.75,
      metalness: pal.chasmKind === 'water' || pal.chasmKind === 'ice' ? 0.35 : 0.05,
      map: pal.chasmKind === 'lava' ? mats.lava.map : null,
      emissiveMap: pal.chasmKind === 'lava' ? mats.lava.emissiveMap : null,
    }),
  );

  // 1. Dynamic Realm Sky Dome (aurora ribbons + twinkling starlight, zero clutter)
  const skyGeo = track(new THREE.SphereGeometry(78, 36, 22));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBoost: { value: 0 },
        uAbyss: { value: new THREE.Vector3(...pal.abyss) },
        uHorizon: { value: new THREE.Vector3(...pal.horizon) },
        uMidSky: { value: new THREE.Vector3(...pal.midSky) },
        uZenith: { value: new THREE.Vector3(...pal.zenith) },
        uRiftGlow: { value: new THREE.Vector3(...pal.riftGlow) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform float uTime;
        uniform float uBoost;
        uniform vec3 uAbyss;
        uniform vec3 uHorizon;
        uniform vec3 uMidSky;
        uniform vec3 uZenith;
        uniform vec3 uRiftGlow;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec3 dir = length(vWorldPos) > 0.0001 ? normalize(vWorldPos) : vec3(0.0, 1.0, 0.0);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 horizonBoosted = uHorizon + uRiftGlow * (uBoost * 0.18);
          vec3 col = mix(uAbyss, horizonBoosted, smoothstep(0.32, 0.49, h));
          col = mix(col, uMidSky, smoothstep(0.49, 0.68, h));
          col = mix(col, uZenith, smoothstep(0.68, 0.96, h));

          // Subtle celestial aurora wave across upper sky
          vec3 flatDir = vec3(dir.x, 0.0, dir.z);
          vec3 safeFlatDir = length(flatDir) > 0.0001 ? normalize(flatDir) : vec3(0.0, 0.0, -1.0);
          float riftDir = max(0.0001, dot(safeFlatDir, vec3(0.0, 0.0, -1.0)));
          float wave = sin(dir.x * 5.0 + uTime * 0.42) * 0.04 + sin(dir.z * 3.8 - uTime * 0.28) * 0.03;
          float aurora = smoothstep(0.50, 0.64, h + wave) * smoothstep(0.90, 0.62, h + wave);
          col += uRiftGlow * aurora * (0.14 + 0.08 * sin(dir.x * 9.0 + uTime * 0.7)) * (0.65 + uBoost * 0.5);

          float riftBand = pow(riftDir, 4.0) * smoothstep(0.42, 0.58, h) * smoothstep(0.88, 0.55, h);
          col += uRiftGlow * riftBand * 0.48 * (0.78 + 0.22 * sin(uTime * 1.2));

          // Delicate twinkling starfield on upper dome
          if (h > 0.54) {
            vec2 uvStar = vec2(atan(dir.z, dir.x) * 42.0, dir.y * 84.0);
            vec2 cell = floor(uvStar);
            float rnd = hash(cell);
            if (rnd > 0.986) {
              vec2 f = fract(uvStar) - 0.5;
              float dist = length(f);
              float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.0) + rnd * 62.8);
              float star = smoothstep(0.26, 0.02, dist) * twinkle * smoothstep(0.54, 0.74, h);
              col += mix(vec3(0.92, 0.96, 1.0), uRiftGlow, 0.3) * star * 0.95;
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Main Combat Platform + Plinth + Chasm Sea
  const floorGeo = track(createBeveledBox(18, 0.4, 12, 0.14));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, -0.2, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const plinthGeo = track(new THREE.CylinderGeometry(8.6, 10.5, 2.8, 32));
  const plinthMesh = new THREE.Mesh(plinthGeo, cliffMat);
  plinthMesh.position.set(0, -1.75, 0);
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  const chasmGeo = track(new THREE.CircleGeometry(42, 48));
  chasmGeo.rotateX(-Math.PI / 2);
  const chasmMesh = new THREE.Mesh(chasmGeo, chasmMat);
  chasmMesh.position.set(0, -2.25, 0);
  group.add(chasmMesh);

  // Surrounding terrain ring
  const landscapeGeo = track(createLandscapeGeometry(arenaId));
  const landscapeMesh = new THREE.Mesh(landscapeGeo, cliffMat);
  landscapeMesh.receiveShadow = true;
  group.add(landscapeMesh);

  // Causeway bridges
  const bridgeGeo = track(createBeveledBox(5.5, 0.36, 2.8, 0.08));
  for (const side of [-1, 1]) {
    const bridge = new THREE.Mesh(bridgeGeo, floorMat);
    bridge.position.set(side * 10.6, -0.28, 0);
    bridge.rotation.z = side * -0.05;
    bridge.receiveShadow = true;
    bridge.castShadow = true;
    group.add(bridge);
  }

  // 3. Realm-Specific Landmark Horizon (-Z backdrop)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -25);
  group.add(archGroup);

  const animatedRings: Array<{ mesh: THREE.Object3D; speed: number; axis: 'z' | 'y' }> = [];

  if (arenaId === 'lireo') {
    // Royal Throne Room Backdrop Image only (zero spikes or pillars)
    const throneGeo = track(new THREE.PlaneGeometry(38, 20));
    const throneMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      }),
    );
    const throneMesh = new THREE.Mesh(throneGeo, throneMat);
    throneMesh.position.set(0, 7.2, -3);
    archGroup.add(throneMesh);

    new THREE.TextureLoader().load(
      '/assets/aistudio/b1d27a90-ca68-458b-9aad-ef7114c5c853_3de7c109.png',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        throneMat.map = tex;
        throneMat.needsUpdate = true;
      },
      undefined,
      () => {
        throneMat.color.setHex(0x1e3a8a);
        throneMat.needsUpdate = true;
      }
    );
  }

  // 4. Central Circular Combat Dais (top y = 0.16)
  const daisGeo = track(new THREE.CylinderGeometry(4.06, 4.26, 0.28, 72));
  const daisMesh = new THREE.Mesh(daisGeo, daisMat);
  daisMesh.position.set(0, 0.02, 0);
  daisMesh.receiveShadow = true;
  group.add(daisMesh);

  const daisRim = new THREE.Mesh(track(new THREE.TorusGeometry(4.14, 0.075, 14, 72)), trimMat);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.set(0, 0.12, 0);
  daisRim.receiveShadow = true;
  group.add(daisRim);

  const daisGoldTrim = new THREE.Mesh(track(new THREE.TorusGeometry(4.02, 0.032, 12, 72)), trimMat);
  daisGoldTrim.rotation.x = Math.PI / 2;
  daisGoldTrim.position.set(0, 0.162, 0);
  group.add(daisGoldTrim);

  const outerRune = new THREE.Mesh(track(new THREE.TorusGeometry(3.75, 0.045, 12, 64)), runeMat);
  outerRune.rotation.x = Math.PI / 2;
  outerRune.position.set(0, 0.175, 0);
  group.add(outerRune);

  const innerRune = new THREE.Mesh(track(new THREE.TorusGeometry(2.6, 0.026, 12, 64)), trimMat);
  innerRune.rotation.x = Math.PI / 2;
  innerRune.position.set(0, 0.172, 0);
  group.add(innerRune);

  // Soft additive halo ring hugging the lower dais perimeter
  const daisHalo = new THREE.Mesh(track(new THREE.RingGeometry(4.18, 4.88, 72)), daisHaloMat);
  daisHalo.rotation.x = -Math.PI / 2;
  daisHalo.position.set(0, 0.015, 0);
  group.add(daisHalo);

  // 8. Dynamic Arena Weather System (wind-slanted rain + splashes, glowing embers, fluttering wind leaves, or snow)
  const weather = createArenaWeather(arenaId, groundHeightAt);
  group.add(weather.group);

  return {
    arenaId,
    group,
    lighting: pal.lighting,
    update: (elapsed: number, intensityBoost: number, dt = 0.016) => {
      skyMat.uniforms.uTime.value = elapsed;
      skyMat.uniforms.uBoost.value = intensityBoost;

      runeMat.emissiveIntensity = 2.1 + Math.sin(elapsed * 2.6) * 0.45 + intensityBoost * 2.6;
      daisMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.4) * 0.18 + intensityBoost * 1.15;
      daisHaloMat.opacity = 0.18 + Math.sin(elapsed * 2.1) * 0.06 + intensityBoost * 0.28;
      chasmMat.emissiveIntensity =
        (pal.chasmKind === 'lava' ? 1.45 : 0.72) + Math.sin(elapsed * 1.7) * 0.22 + intensityBoost * 0.8;

      if (chasmMat.map && chasmMat.emissiveMap) {
        chasmMat.map.offset.x = (elapsed * 0.015) % 1;
        chasmMat.emissiveMap.offset.x = (elapsed * 0.015) % 1;
      }

      for (const r of animatedRings) {
        if (r.axis === 'z') r.mesh.rotation.z = elapsed * r.speed;
        else r.mesh.rotation.y = elapsed * r.speed;
      }

      weather.update(dt, elapsed, intensityBoost);
    },
    dispose: () => {
      weather.dispose();
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
      localTextures.forEach((t) => t.dispose());
    },
  };
}

export function buildDarkFantasyArena(mats: MaterialLibrary): ArenaInstance {
  return buildEncantadiaArena(mats, 'balaak');
}
