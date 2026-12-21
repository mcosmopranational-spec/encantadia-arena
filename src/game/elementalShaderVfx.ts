import * as THREE from 'three';
import { groundHeightAt } from './arena';
import { ELEMENT_OF_FIGHTER, ElementKind, FighterId, hasSanggreMagicCircle } from './types';

export interface FighterShaderPreset {
  mode: number;
  core: number;
  glow: number;
  rim: number;
  shimmerSpeed: number;
  sparkleIntensity: number;
  wiggleAmp: number;
  wiggleFreq: number;
  riseRate: number;
}

const ELEMENT_MODE_INDEX: Record<ElementKind, number> = {
  fire: 0,
  water: 1,
  ice: 2,
  air: 3,
  earth: 4,
  prism: 5,
  lunar: 6,
  dark: 7,
  poison: 8,
  divine: 9,
};

export const FIGHTER_SHADER_PRESETS: Record<FighterId, FighterShaderPreset> = {
  mitena: {
    mode: ELEMENT_MODE_INDEX.ice,
    core: 0xffffff,
    glow: 0xe0f2fe,
    rim: 0x7dd3fc,
    shimmerSpeed: 8.5,
    sparkleIntensity: 1.25,
    wiggleAmp: 0.055,
    wiggleFreq: 12.0,
    riseRate: -1.4,
  },
  danaya: {
    mode: ELEMENT_MODE_INDEX.earth,
    core: 0xfef3c7,
    glow: 0x22c55e,
    rim: 0x854d0e,
    shimmerSpeed: 6.8,
    sparkleIntensity: 1.05,
    wiggleAmp: 0.065,
    wiggleFreq: 9.0,
    riseRate: 0.75,
  },
  alena: {
    mode: ELEMENT_MODE_INDEX.water,
    core: 0xe0f2fe,
    glow: 0x06b6d4,
    rim: 0x0284c7,
    shimmerSpeed: 9.2,
    sparkleIntensity: 1.2,
    wiggleAmp: 0.11,
    wiggleFreq: 11.0,
    riseRate: -2.8,
  },
  amihan: {
    mode: ELEMENT_MODE_INDEX.air,
    core: 0xf8fafc,
    glow: 0xdbeafe,
    rim: 0x93c5fd,
    shimmerSpeed: 12.5,
    sparkleIntensity: 1.05,
    wiggleAmp: 0.125,
    wiggleFreq: 13.5,
    riseRate: 1.1,
  },
  pirena: {
    mode: ELEMENT_MODE_INDEX.fire,
    core: 0xfef08a,
    glow: 0xff5a1f,
    rim: 0xb91c1c,
    shimmerSpeed: 13.0,
    sparkleIntensity: 1.45,
    wiggleAmp: 0.125,
    wiggleFreq: 12.5,
    riseRate: 2.4,
  },
  minea: {
    mode: ELEMENT_MODE_INDEX.prism,
    core: 0xfef9c3,
    glow: 0xf59e0b,
    rim: 0x06b6d4,
    shimmerSpeed: 8.5,
    sparkleIntensity: 1.35,
    wiggleAmp: 0.08,
    wiggleFreq: 10.0,
    riseRate: 0.42,
  },
  cassiopea: {
    mode: ELEMENT_MODE_INDEX.lunar,
    core: 0xf5f3ff,
    glow: 0xc4b5fd,
    rim: 0xa78bfa,
    shimmerSpeed: 7.8,
    sparkleIntensity: 1.18,
    wiggleAmp: 0.08,
    wiggleFreq: 10.0,
    riseRate: 0.38,
  },
  gargan: {
    mode: ELEMENT_MODE_INDEX.dark,
    core: 0xd8b4fe,
    glow: 0x6b21a8,
    rim: 0x1e1b4b,
    shimmerSpeed: 9.5,
    sparkleIntensity: 1.1,
    wiggleAmp: 0.095,
    wiggleFreq: 12.5,
    riseRate: 0.52,
  },
  adhara: {
    mode: ELEMENT_MODE_INDEX.dark,
    core: 0xe9d5ff,
    glow: 0x7e22ce,
    rim: 0x3b0764,
    shimmerSpeed: 9.2,
    sparkleIntensity: 1.15,
    wiggleAmp: 0.09,
    wiggleFreq: 11.5,
    riseRate: 0.48,
  },
  avria: {
    mode: ELEMENT_MODE_INDEX.dark,
    core: 0xe9d5ff,
    glow: 0x9333ea,
    rim: 0x4c1d95,
    shimmerSpeed: 9.6,
    sparkleIntensity: 1.18,
    wiggleAmp: 0.09,
    wiggleFreq: 12.0,
    riseRate: 0.55,
  },
  ether: {
    mode: ELEMENT_MODE_INDEX.poison,
    core: 0xecfccb,
    glow: 0x10b981,
    rim: 0x84cc16,
    shimmerSpeed: 8.8,
    sparkleIntensity: 1.15,
    wiggleAmp: 0.1,
    wiggleFreq: 11.0,
    riseRate: 0.42,
  },
  emre: {
    mode: ELEMENT_MODE_INDEX.divine,
    core: 0xfef9c3,
    glow: 0xfacc15,
    rim: 0xeab308,
    shimmerSpeed: 8.8,
    sparkleIntensity: 1.42,
    wiggleAmp: 0.075,
    wiggleFreq: 10.0,
    riseRate: 0.85,
  },
  arde: {
    mode: ELEMENT_MODE_INDEX.fire,
    core: 0xfef08a,
    glow: 0xf97316,
    rim: 0x991b1b,
    shimmerSpeed: 12.5,
    sparkleIntensity: 1.42,
    wiggleAmp: 0.13,
    wiggleFreq: 11.5,
    riseRate: 2.2,
  },
  haliya: {
    mode: ELEMENT_MODE_INDEX.lunar,
    core: 0xffffff,
    glow: 0xe2e8f0,
    rim: 0x93c5fd,
    shimmerSpeed: 7.5,
    sparkleIntensity: 1.15,
    wiggleAmp: 0.08,
    wiggleFreq: 10.0,
    riseRate: 0.35,
  },
  agua: {
    mode: ELEMENT_MODE_INDEX.water,
    core: 0xe0f2fe,
    glow: 0x0284c7,
    rim: 0x38bdf8,
    shimmerSpeed: 9.4,
    sparkleIntensity: 1.22,
    wiggleAmp: 0.11,
    wiggleFreq: 11.5,
    riseRate: -2.8,
  },
  alipato: {
    mode: ELEMENT_MODE_INDEX.fire,
    core: 0xfef08a,
    glow: 0xff6b00,
    rim: 0xdc2626,
    shimmerSpeed: 13.4,
    sparkleIntensity: 1.48,
    wiggleAmp: 0.125,
    wiggleFreq: 13.0,
    riseRate: 2.5,
  },
  sari_a: {
    mode: ELEMENT_MODE_INDEX.earth,
    core: 0xfef3c7,
    glow: 0x22c55e,
    rim: 0x78350f,
    shimmerSpeed: 7.2,
    sparkleIntensity: 1.08,
    wiggleAmp: 0.07,
    wiggleFreq: 9.5,
    riseRate: 0.8,
  },
  avilan: {
    mode: ELEMENT_MODE_INDEX.air,
    core: 0xf8fafc,
    glow: 0xbae6fd,
    rim: 0x7dd3fc,
    shimmerSpeed: 13.0,
    sparkleIntensity: 1.12,
    wiggleAmp: 0.125,
    wiggleFreq: 14.0,
    riseRate: 1.15,
  },
  lavanea: {
    mode: ELEMENT_MODE_INDEX.fire,
    core: 0xfef08a,
    glow: 0xf97316,
    rim: 0xc2410c,
    shimmerSpeed: 13.2,
    sparkleIntensity: 1.38,
    wiggleAmp: 0.12,
    wiggleFreq: 12.8,
    riseRate: 2.35,
  },
  celebes: {
    mode: ELEMENT_MODE_INDEX.water,
    core: 0xe0f2fe,
    glow: 0x0ea5e9,
    rim: 0x0369a1,
    shimmerSpeed: 9.5,
    sparkleIntensity: 1.22,
    wiggleAmp: 0.11,
    wiggleFreq: 11.4,
    riseRate: -2.6,
  },
  harahem: {
    mode: ELEMENT_MODE_INDEX.earth,
    core: 0xfef3c7,
    glow: 0x22c55e,
    rim: 0x713f12,
    shimmerSpeed: 7.0,
    sparkleIntensity: 1.08,
    wiggleAmp: 0.068,
    wiggleFreq: 9.2,
    riseRate: 0.78,
  },
  erenea: {
    mode: ELEMENT_MODE_INDEX.air,
    core: 0xf8fafc,
    glow: 0xbae6fd,
    rim: 0x7dd3fc,
    shimmerSpeed: 12.8,
    sparkleIntensity: 1.1,
    wiggleAmp: 0.125,
    wiggleFreq: 13.8,
    riseRate: 1.12,
  },
  lira: {
    mode: ELEMENT_MODE_INDEX.air,
    core: 0xf8fafc,
    glow: 0x38bdf8,
    rim: 0xfacc15,
    shimmerSpeed: 12.4,
    sparkleIntensity: 1.15,
    wiggleAmp: 0.12,
    wiggleFreq: 13.2,
    riseRate: 1.08,
  },
  mira: {
    mode: ELEMENT_MODE_INDEX.fire,
    core: 0xfef08a,
    glow: 0xef4444,
    rim: 0xf97316,
    shimmerSpeed: 13.0,
    sparkleIntensity: 1.4,
    wiggleAmp: 0.12,
    wiggleFreq: 12.6,
    riseRate: 2.35,
  },
};

/**
 * uMaskMode meanings:
 *   0.0 = Closed round geometry (Ring, Torus, Sphere) — seamless organic flow, zero UV seams/boxes
 *   1.0 = Ribbon plane (PlaneGeometry) — tapered elliptical fade along both X and Y axes
 *   2.0 = Camera-billboarded Radial Star-Flare Sparkle — spherical billboard + smooth 4-point star falloff (0 alpha at edges -> ZERO rectangles)
 *   3.0 = Seamless Cylinder Beam / Plume — vUv.x wraps 2*PI around circumference (0 seam), vUv.y fades smoothly at muzzle and tip + Fresnel edge softness
 */
const ELEMENTAL_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vViewDir;

uniform float uTime;
uniform float uWiggleAmp;
uniform float uWiggleFreq;
uniform float uExpansion;
uniform float uMaskMode;
uniform float uElementMode;
uniform float uIsBeam;

void main() {
  vUv = uv;

  // Mode 2.0: Spherical camera-aligned billboard for floating starlight flares/sparkles
  if (uMaskMode > 1.5 && uMaskMode < 2.5) {
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
    float sy = length(vec3(modelMatrix[1][0], modelMatrix[1][1], modelMatrix[1][2]));
    mvCenter.xy += position.xy * vec2(sx, sy);
    vec4 wp = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vWorldPos = wp.xyz;
    vec3 safeUp = normalMatrix * vec3(0.0, 0.0, 1.0);
    vNormal = length(safeUp) > 0.0001 ? normalize(safeUp) : vec3(0.0, 0.0, 1.0);
    vec3 bbView = cameraPosition - wp.xyz;
    vViewDir = length(bbView) > 0.0001 ? normalize(bbView) : vec3(0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * mvCenter;
    return;
  }

  vec3 xformNorm = normalMatrix * normal;
  vNormal = length(xformNorm) > 0.0001 ? normalize(xformNorm) : vec3(0.0, 1.0, 0.0);

  float isFire  = 1.0 - step(0.5, uElementMode);
  float isWater = step(0.5, uElementMode) * (1.0 - step(1.5, uElementMode));
  float isAir   = step(2.5, uElementMode) * (1.0 - step(3.5, uElementMode));
  float isEarth = step(3.5, uElementMode) * (1.0 - step(4.5, uElementMode));
  float isDark  = step(6.5, uElementMode) * (1.0 - step(7.5, uElementMode));

  float speed = mix(6.5, 11.5, isAir);

  // Seamless angular coordinate when wrapping around a cylinder or torus
  float ang = uv.x * 6.2831853;
  float waveCoord = uMaskMode > 2.5 ? ang * 2.0 + uv.y * uWiggleFreq : uv.x * uWiggleFreq;
  float waveA = sin(waveCoord - uTime * (speed + isFire * 4.2 + isWater * 2.1)) * uWiggleAmp;
  float waveB = cos(uv.y * 8.0 + ang - uTime * 7.8) * (uWiggleAmp * 0.52 * (isFire + isWater + isAir + isEarth + isDark));

  // Taper displacement toward ends on cylinder beams so muzzle seal meets cleanly
  float tipDamp = uMaskMode > 2.5 ? sin(clamp(uv.y, 0.0, 1.0) * 3.1415926) : 1.0;
  vec3 displaced = position + normal * ((waveA + waveB) * tipDamp + uExpansion);

  // Specialized 3D turbulent torrent displacement when firing core elemental beams
  if (uIsBeam > 0.5 && uMaskMode > 2.5) {
    if (isWater > 0.5) {
      float jetFlare = smoothstep(0.0, 0.22, uv.y) * (0.45 + uv.y * 0.95);
      float surgeA = sin(uv.y * 19.0 - uTime * 24.0 + ang * 2.0);
      float surgeB = cos(uv.y * 31.0 - uTime * 32.0 - ang * 3.0);
      float surgeC = sin(uv.y * 11.0 - uTime * 16.0 + sin(ang * 2.0));
      float waterChop = (surgeA * 0.48 + surgeB * 0.30 + surgeC * 0.36) * uWiggleAmp * 1.45 * jetFlare;
      displaced = position + normal * (waterChop + uExpansion);
      displaced.y += surgeC * 0.055 * jetFlare;
      displaced.z += cos(uv.y * 15.0 - uTime * 19.0 + ang) * 0.045 * jetFlare;
    } else if (isFire > 0.5) {
      float fireFlare = smoothstep(0.0, 0.18, uv.y) * (0.38 + uv.y * 1.12);
      float billowA = sin(uv.y * 11.0 - uTime * 19.0 + ang * 2.0);
      float billowB = cos(uv.y * 21.0 - uTime * 28.0 - ang * 3.0);
      float billowC = sin(uv.y * 7.5 - uTime * 14.0 + cos(ang * 2.0));
      float fireBillow = (billowA * 0.54 + billowB * 0.36 + billowC * 0.28 + 0.14) * uWiggleAmp * 1.72 * fireFlare;
      displaced = position + normal * (fireBillow + uExpansion);
      displaced.y += (billowC * 0.075 + 0.02) * fireFlare;
      displaced.z += cos(uv.y * 13.0 - uTime * 17.0 + ang) * 0.055 * fireFlare;
    } else if (isAir > 0.5) {
      float windFlare = smoothstep(0.0, 0.12, uv.y) * (0.62 + uv.y * 0.56);
      float puffA = sin(uv.y * 14.0 - uTime * 27.0 + ang * 2.0);
      float puffB = cos(uv.y * 24.0 - uTime * 36.0 - ang * 3.0);
      float airPuff = (puffA * 0.52 + puffB * 0.34) * uWiggleAmp * 1.32 * windFlare;
      displaced = position + normal * (airPuff + uExpansion);
      displaced.y += sin(uv.y * 12.0 - uTime * 22.0 + ang) * 0.045 * windFlare;
    } else if (isEarth > 0.5) {
      float earthFlare = smoothstep(0.0, 0.16, uv.y) * (0.45 + uv.y * 0.95);
      float quakeA = abs(sin(uv.y * 15.0 - uTime * 20.0 + ang * 3.0)) - 0.32;
      float quakeB = cos(uv.y * 26.0 - uTime * 29.0 - ang * 2.0);
      float earthRidge = (quakeA * 0.62 + quakeB * 0.36) * uWiggleAmp * 1.48 * earthFlare;
      displaced = position + normal * (earthRidge + uExpansion);
      displaced.y += quakeA * 0.055 * earthFlare;
      displaced.z += sin(uv.y * 12.0 - uTime * 18.0 + ang) * 0.045 * earthFlare;
    }
  } else {
    displaced.y += isFire * tipDamp * (abs(sin(uv.y * 8.0 + ang - uTime * 11.0)) * uWiggleAmp * 0.65);
    displaced.y += isWater * tipDamp * (sin(uv.y * 6.5 + ang - uTime * 7.5) * uWiggleAmp * 0.50);
  }

  vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
  vWorldPos = worldPosition.xyz;
  vec3 toCam = cameraPosition - worldPosition.xyz;
  vViewDir = length(toCam) > 0.0001 ? normalize(toCam) : vec3(0.0, 0.0, 1.0);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const ELEMENTAL_FRAGMENT_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vViewDir;

uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorCore;
uniform vec3 uColorGlow;
uniform vec3 uColorRim;
uniform float uShimmerSpeed;
uniform float uSparkleIntensity;
uniform float uMaskMode;
uniform float uElementMode;
uniform float uIsBeam;
uniform float uPureDark;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  v += 0.55 * vnoise(p);
  v += 0.30 * vnoise(p * 2.07 + vec2(3.1, -1.7));
  v += 0.15 * vnoise(p * 4.13 - vec2(1.4, 2.8));
  return v;
}

void main() {
  // Element selector masks
  float mFire   = 1.0 - step(0.5, uElementMode);
  float mWater  = step(0.5, uElementMode) * (1.0 - step(1.5, uElementMode));
  float mIce    = step(1.5, uElementMode) * (1.0 - step(2.5, uElementMode));
  float mAir    = step(2.5, uElementMode) * (1.0 - step(3.5, uElementMode));
  float mEarth  = step(3.5, uElementMode) * (1.0 - step(4.5, uElementMode));
  float mPrism  = step(4.5, uElementMode) * (1.0 - step(5.5, uElementMode));
  float mLunar  = step(5.5, uElementMode) * (1.0 - step(6.5, uElementMode));
  float mDark   = step(6.5, uElementMode) * (1.0 - step(7.5, uElementMode));
  float mPoison = step(7.5, uElementMode) * (1.0 - step(8.5, uElementMode));
  float mDivine = step(8.5, uElementMode);

  // Mode 2.0: Radial Star-Flare Sparkle — pure circular orb + 4-point star glint, ZERO quad edges or boxes!
  if (uMaskMode > 1.5 && uMaskMode < 2.5) {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r >= 0.98) discard;

    float radialCore = exp(-r * r * 7.2);
    float outerHalo = smoothstep(0.96, 0.08, r);
    // Crisp soft 4-point star rays fading smoothly inside radius < 0.92
    float starRays = exp(-abs(centered.x) * 9.5) * exp(-abs(centered.y) * 2.2)
                   + exp(-abs(centered.y) * 9.5) * exp(-abs(centered.x) * 2.2);
    starRays *= smoothstep(0.92, 0.15, r) * 0.55;

    float twinkle = 0.78 + 0.22 * sin(uTime * uShimmerSpeed + vWorldPos.x * 5.0 + vWorldPos.y * 7.0);
    float shape = clamp((radialCore + outerHalo * 0.42 + starRays) * twinkle, 0.0, 1.0);
    float edgeMask = smoothstep(0.98, 0.42, r);

    vec3 spCol = mix(uColorGlow, uColorCore, clamp(radialCore + starRays * 0.6, 0.0, 1.0));
    spCol += uColorRim * (outerHalo * (1.0 - radialCore) * 0.55);
    float spAlpha = shape * edgeMask * uOpacity;
    if (spAlpha < 0.008) discard;
    gl_FragColor = vec4(spCol * 0.92, clamp(spAlpha * 0.78, 0.0, 0.72));
    return;
  }

  // Build seamless flow coordinates:
  // For Cylinder Beams/Plumes (mode 3.0): flow axis is vUv.y, circumference wraps smoothly via sin/cos of 2*PI*vUv.x!
  // For Ribbons / Rings / Spheres (mode 0.0 & 1.0): flow axis is vUv.x, cross-profile is vUv.y.
  float isCyl = step(2.5, uMaskMode);
  float isRibbon = step(0.5, uMaskMode) * (1.0 - isCyl);

  float theta = vUv.x * 6.2831853;
  vec2 flowUv = isCyl > 0.5
    ? vec2(vUv.y * 1.35, sin(theta) * 0.5 + cos(theta) * 0.35 + 0.5)
    : vUv;

  float shapeMask = 1.0;
  float crossDist = abs(vUv.y - 0.5) * 2.0;

  vec3 safeViewDir = length(vViewDir) > 0.0001 ? normalize(vViewDir) : vec3(0.0, 0.0, 1.0);
  vec3 safeNorm = length(vNormal) > 0.0001 ? normalize(vNormal) : vec3(0.0, 1.0, 0.0);

  if (isRibbon > 0.5) {
    // Ribbon plane: smooth fade at both X tips and top/bottom edges
    float fadeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.25, vUv.x);
    float fadeY = smoothstep(1.0, 0.18, crossDist);
    shapeMask = fadeX * fadeY;
  } else if (isCyl > 0.5) {
    // Seamless beam/plume: fade cleanly into muzzle (vUv.y ~ 0) and feather smoothly at tip (vUv.y ~ 1)
    float muzzleFade = smoothstep(0.0, 0.07, vUv.y);
    float tipFade = smoothstep(1.0, 0.62, vUv.y);
    // Volumetric Fresnel edge softness so beam walls look like radiant plasma/water/wind instead of a hard tube
    float facing = abs(dot(safeViewDir, safeNorm));
    float softWall = pow(max(0.0001, clamp(facing, 0.0, 1.0)), 0.78);
    shapeMask = muzzleFade * tipFade * mix(0.28, 1.0, softWall);
    // Spine concentrates energy along facing silhouette center
    crossDist = 1.0 - facing;
  } else {
    // Mode 0.0 (Ring / Torus / Sphere): smooth radial center profile without hard borders
    crossDist = abs(vUv.y - 0.5) * 2.0;
  }

  // Continuous organic FBM fields (ZERO floor() pixel blocks!)
  float fireSpeed = mix(4.6, 9.2, uIsBeam);
  float flameFbm = fbm(vec2(flowUv.x * mix(5.8, 7.2, uIsBeam) - uTime * fireSpeed, flowUv.y * 4.4 + sin(flowUv.x * 6.0 - uTime * 5.2) * (0.42 * uIsBeam) - uTime * 2.1));
  float flameFbmDetail = fbm(vec2(flowUv.x * mix(11.2, 13.5, uIsBeam) - uTime * (fireSpeed * 1.45), flowUv.y * 6.5 - uTime * 3.4));
  float waterSpeed = mix(3.6, 8.8, uIsBeam);
  float waterFlow = fbm(vec2(flowUv.x * mix(4.4, 6.8, uIsBeam) - uTime * waterSpeed, flowUv.y * 5.6 + sin(flowUv.x * 7.0 - uTime * 5.5) * 0.65));
  float waterChop = fbm(vec2(flowUv.x * 12.5 - uTime * (waterSpeed * 1.45), flowUv.y * 9.5 - uTime * 3.2));
  float airSpeed = mix(4.8, 11.4, uIsBeam);
  float airSmokeFbm = fbm(vec2(flowUv.x * mix(3.0, 4.6, uIsBeam) - uTime * airSpeed, flowUv.y * 4.6 + sin(flowUv.x * 5.0 - uTime * 7.2) * 0.55));
  float earthSpeed = mix(2.8, 7.2, uIsBeam);
  float earthSmokeFbm = fbm(vec2(flowUv.x * mix(4.2, 6.0, uIsBeam) - uTime * earthSpeed, flowUv.y * 4.2 + cos(flowUv.x * 5.0 - uTime * 3.6) * 0.35));

  float edgeWarp = mFire * (flameFbm - 0.44) * mix(0.56, 0.72, uIsBeam)
                 + mWater * ((waterFlow * 0.65 + waterChop * 0.35) - 0.46) * mix(0.38, 0.62, uIsBeam)
                 + mAir * (airSmokeFbm - 0.45) * mix(0.48, 0.66, uIsBeam)
                 + mEarth * (earthSmokeFbm - 0.45) * mix(0.42, 0.60, uIsBeam);
  float effectiveDist = clamp(crossDist - edgeWarp * (1.0 - isCyl * 0.45), 0.0, 1.0);

  float spine = max(0.0001, clamp(1.0 - effectiveDist, 0.0, 1.0));
  float coreGlow = pow(spine, mix(3.1, 2.25, mFire + mDivine + mAir * uIsBeam * 0.6));
  float softGlow = pow(spine, mix(1.25, 0.88, mFire + mAir + mWater + mEarth * uIsBeam * 0.6));
  float rimGlow = pow(max(0.0001, effectiveDist), 1.85) * softGlow;

  // High-frequency smooth undulating wave shimmer (completely continuous, never blocky)
  float shimmerA = sin(flowUv.x * 32.0 - uTime * uShimmerSpeed) * cos(flowUv.y * 20.0 + uTime * 4.2);
  float shimmerB = sin(flowUv.x * 54.0 + flowUv.y * 28.0 - uTime * (uShimmerSpeed * 1.35));
  float combinedShimmer = (shimmerA + shimmerB) * 0.25 + 0.5;

  // Element-specific physical texture synthesis
  float fireFlicker = smoothstep(mix(0.24, 0.18, uIsBeam), 0.84, flameFbm * 0.68 + flameFbmDetail * 0.38 + spine * 0.38);
  float wc1 = vnoise(vec2(flowUv.x * mix(7.5, 11.5, uIsBeam) - uTime * mix(3.2, 7.6, uIsBeam), flowUv.y * 7.2 + uTime * 2.0));
  float wc2 = vnoise(vec2(flowUv.x * mix(11.0, 16.5, uIsBeam) - uTime * mix(4.1, 9.8, uIsBeam), flowUv.y * 9.8 - uTime * 2.8));
  float caustic = pow(max(0.0001, clamp(1.0 - abs(wc1 - wc2) * 2.6, 0.0, 1.0)), 2.2);
  float seaFoam = smoothstep(0.48, 0.84, waterFlow * 0.56 + waterChop * 0.44 + caustic * 0.42);
  float waterSprayMask = smoothstep(0.32, 0.86, waterChop + caustic * 0.35);

  float iceFacet = pow(max(0.0001, abs(sin((flowUv.x * 18.0 + flowUv.y * 12.0) - uTime * 2.4) * cos((flowUv.x * 14.0 - flowUv.y * 16.0) + uTime * 1.8))), 2.0);
  float snowField = fbm(vec2(flowUv.x * 9.5 - uTime * 2.8, flowUv.y * 9.5 + uTime * 3.1));
  float snowFlecks = smoothstep(0.60, 0.82, snowField);
  float windStreak = smoothstep(0.24, 0.82, fbm(vec2(flowUv.x * mix(2.0, 3.2, uIsBeam) - uTime * mix(6.4, 12.8, uIsBeam), flowUv.y * 11.5)));
  float airSmokeSwirl = smoothstep(mix(0.30, 0.22, uIsBeam), 0.78, airSmokeFbm);

  float veinNoise = fbm(vec2(flowUv.x * mix(6.4, 9.2, uIsBeam) - uTime * mix(2.6, 7.4, uIsBeam), flowUv.y * 5.2));
  float tendril = pow(max(0.0001, clamp(1.0 - abs(veinNoise - 0.5) * 3.8, 0.0, 1.0)), 2.2);
  float earthSmokeCloud = smoothstep(mix(0.28, 0.22, uIsBeam), 0.82, earthSmokeFbm);
  float acidBubble = smoothstep(0.56, 0.88, fbm(vec2(flowUv.x * 8.5 - uTime * 3.2, flowUv.y * 7.5 + sin(uTime * 2.0))));

  // Continuous smooth starlight glints along the energy flow
  float glintField = vnoise(vec2(flowUv.x * 18.0 - uTime * mix(4.0, 7.2, mFire + mAir + mWater * uIsBeam + mEarth * uIsBeam), flowUv.y * 10.0 + sin(flowUv.x * 8.0) * 0.6));
  float sparkle = pow(max(0.0001, smoothstep(0.58, 0.96, glintField)), 3.0) * uSparkleIntensity;

  float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(safeViewDir, safeNorm))), 2.2);

  // Base elemental color synthesis
  vec3 glowCol = uColorGlow;
  if (mPrism > 0.5) {
    float quadPhase = fract(flowUv.x * 2.2 + flowUv.y * 1.4 - uTime * 1.35);
    vec3 cFire  = vec3(0.95, 0.24, 0.06);
    vec3 cWater = vec3(0.05, 0.68, 0.94);
    vec3 cAir   = vec3(0.90, 0.96, 1.00);
    vec3 cEarth = mix(vec3(0.14, 0.72, 0.30), vec3(0.52, 0.32, 0.14), veinNoise);
    vec3 quadCol = cFire;
    if (quadPhase < 0.25) quadCol = mix(cFire, cWater, smoothstep(0.18, 0.25, quadPhase));
    else if (quadPhase < 0.50) quadCol = mix(cWater, cAir, smoothstep(0.43, 0.50, quadPhase));
    else if (quadPhase < 0.75) quadCol = mix(cAir, cEarth, smoothstep(0.68, 0.75, quadPhase));
    else quadCol = mix(cEarth, cFire, smoothstep(0.93, 1.00, quadPhase));
    glowCol = quadCol;
  } else if (mFire > 0.5) {
    vec3 stdFire = mix(vec3(0.85, 0.10, 0.02), vec3(1.0, 0.45, 0.05), fireFlicker);
    vec3 jetFire = mix(vec3(0.82, 0.07, 0.01), mix(vec3(1.0, 0.42, 0.02), vec3(1.0, 0.92, 0.35), spine * fireFlicker), fireFlicker);
    glowCol = mix(stdFire, jetFire, uIsBeam);
  } else if (mWater > 0.5) {
    vec3 blueWater = mix(vec3(0.01, 0.42, 0.82), vec3(0.08, 0.78, 0.94), waterFlow);
    vec3 jetWater = mix(vec3(0.04, 0.56, 0.58), vec3(0.24, 0.94, 0.86), clamp(waterFlow * 0.6 + waterChop * 0.5, 0.0, 1.0));
    glowCol = mix(blueWater, jetWater, uIsBeam);
  } else if (mAir > 0.5) {
    vec3 stdAir = mix(vec3(0.70, 0.84, 0.96), vec3(0.95, 0.98, 1.0), airSmokeSwirl);
    vec3 jetAir = mix(vec3(0.44, 0.78, 0.98), vec3(0.96, 0.99, 1.0), clamp(airSmokeSwirl * 0.72 + windStreak * 0.28, 0.0, 1.0));
    glowCol = mix(stdAir, jetAir, uIsBeam);
  } else if (mEarth > 0.5) {
    vec3 stdEarth = mix(vec3(0.52, 0.32, 0.16), uColorGlow, tendril * 0.55);
    vec3 jetEarth = mix(vec3(0.56, 0.30, 0.08), mix(vec3(0.92, 0.58, 0.12), vec3(0.20, 0.88, 0.42), tendril), clamp(earthSmokeCloud * 0.62 + tendril * 0.55, 0.0, 1.0));
    glowCol = mix(stdEarth, jetEarth, uIsBeam);
  } else if (mIce > 0.5) {
    glowCol = mix(vec3(0.28, 0.76, 0.96), vec3(0.98, 0.99, 1.0), snowFlecks);
  } else if (mDark > 0.5) {
    vec3 stdDark = mix(vec3(0.12, 0.04, 0.22), uColorGlow, tendril * 0.75 + 0.25);
    vec3 garganDark = mix(vec3(0.10, 0.01, 0.22), vec3(0.32, 0.04, 0.54), tendril * 0.7 + 0.3);
    glowCol = mix(stdDark, garganDark, uPureDark);
  }

  float electricArc = 0.0;
  if (mPoison > 0.5 && uIsBeam > 0.5) {
    float boltWaveA = abs(sin(flowUv.x * 16.0 - uTime * 28.0 + fbm(vec2(flowUv.x * 6.5 - uTime * 11.0, flowUv.y * 5.0)) * 6.2));
    float boltWaveB = abs(cos(flowUv.x * 23.0 - uTime * 34.0 - fbm(vec2(flowUv.x * 9.0 + uTime * 9.0, flowUv.y * 7.0)) * 5.4));
    float arcA = pow(max(0.0001, clamp(1.0 - boltWaveA * 3.8, 0.0, 1.0)), 2.2);
    float arcB = pow(max(0.0001, clamp(1.0 - boltWaveB * 4.2, 0.0, 1.0)), 2.4);
    electricArc = clamp(arcA + arcB * 0.85, 0.0, 1.0);
  }

  vec3 col = mix(glowCol, uColorCore, coreGlow * mix(0.48, 0.34, uPureDark));
  col += uColorRim * (rimGlow * 0.48 + fresnel * 0.24 * (1.0 - isCyl * 0.45));

  // Blazing incandescent plasma core along center spine for beams
  if (uIsBeam > 0.5) {
    float plasmaCore = pow(max(0.0001, spine), 4.2);
    vec3 hotWhite = mix(vec3(1.0, 1.0, 1.0), uColorCore, 0.22);
    col = mix(col, hotWhite, plasmaCore * mix(0.85, 0.38, uPureDark));

    // High-speed energetic shock compression waves traveling along beam cylinder
    if (isCyl > 0.5) {
      float shockWave = sin(flowUv.x * 24.0 - uTime * 22.0) * 0.5 + 0.5;
      col += uColorCore * (shockWave * 0.22 * (1.0 - uPureDark * 0.5));
    }
  }

  col += mix(vec3(0.95, 0.34, 0.04), vec3(1.0, 0.90, 0.48), fireFlicker * spine) * (mFire * fireFlicker * mix(0.56, 0.78, uIsBeam));
  vec3 waterHighlight = mix(vec3(0.76, 0.93, 1.0), vec3(0.84, 1.0, 0.96), uIsBeam);
  col += waterHighlight * (mWater * (caustic * mix(0.44, 0.72, uIsBeam) + seaFoam * mix(0.42, 0.74, uIsBeam)));
  col += vec3(0.90, 0.96, 1.0) * (mIce * (iceFacet * 0.40 + snowFlecks * 0.48));
  col += mix(vec3(0.84, 0.93, 1.0), vec3(0.96, 0.99, 1.0), uIsBeam) * (mAir * (windStreak * mix(0.32, 0.56, uIsBeam) + airSmokeSwirl * mix(0.36, 0.62, uIsBeam)));
  col += mix(vec3(0.54, 0.34, 0.16), mix(uColorCore, vec3(0.24, 0.92, 0.48), 0.42 * uIsBeam), tendril) * (mEarth * (earthSmokeCloud * mix(0.46, 0.62, uIsBeam) + tendril * mix(0.48, 0.66, uIsBeam)));
  col += mix(uColorCore, vec3(0.36, 0.05, 0.60), uPureDark) * (mDark * tendril * mix(0.46, 0.32, uPureDark));
  col += uColorRim * (mPoison * acidBubble * 0.48);
  col += vec3(0.88, 1.0, 0.68) * (electricArc * 0.95);
  col += uColorCore * (mDivine * combinedShimmer * 0.38);

  vec3 baseSparkTint = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.72, 0.24), mFire * 0.55);
  baseSparkTint = mix(baseSparkTint, uColorCore, mLunar * uIsBeam * 0.72);
  vec3 sparkTint = mix(baseSparkTint, vec3(0.42, 0.08, 0.68), uPureDark);
  col += sparkTint * (sparkle * mix(0.32, 0.18, uPureDark) + combinedShimmer * mix(0.14, 0.08, uPureDark) * coreGlow);

  // Tapered frothy water spray & rolling flame/cloud/earth plume bloom toward tip
  float waterEndBloom = (mWater * uIsBeam * isCyl) * smoothstep(0.62, 0.99, vUv.y) * (seaFoam * 0.55 + 0.32);
  float detailAlpha = mFire * fireFlicker * mix(0.38, 0.56, uIsBeam)
                    + mWater * (caustic * mix(0.26, 0.62, uIsBeam) + seaFoam * mix(0.24, 0.66, uIsBeam) + waterSprayMask * uIsBeam * 0.22)
                    + mIce * snowFlecks * 0.26
                    + mAir * (airSmokeSwirl * mix(0.28, 0.52, uIsBeam) + windStreak * mix(0.18, 0.34, uIsBeam))
                    + mEarth * (earthSmokeCloud * mix(0.28, 0.46, uIsBeam) + tendril * mix(0.20, 0.40, uIsBeam))
                    + mDark * tendril * 0.22
                    + electricArc * 0.34
                    + waterEndBloom;
  float alpha = (softGlow * 0.64 + coreGlow * 0.28 + sparkle * 0.24 + detailAlpha) * shapeMask * uOpacity;
  // Let frothy crests pop cleanly on water beams while keeping watery troughs dark & translucent
  float waterFoamWeight = clamp(seaFoam * 0.85 + caustic * 0.72, 0.0, 1.0);
  vec3 waterDeepCol = mix(vec3(0.03, 0.30, 0.36), vec3(0.14, 0.66, 0.70), waterFlow);
  vec3 waterCrestCol = mix(vec3(0.76, 0.98, 0.96), vec3(0.96, 1.0, 1.0), caustic);
  col = mix(col, mix(waterDeepCol, waterCrestCol, waterFoamWeight), mWater * uIsBeam * isCyl);
  float waterTroughAlpha = mix(0.32, 1.18, waterFoamWeight);
  alpha *= mix(1.0, waterTroughAlpha, mWater * uIsBeam);
  if (alpha < 0.008) discard;

  float beamGainBoost = uIsBeam * (mWater * seaFoam * 0.22 + mFire * fireFlicker * 0.16 + mAir * airSmokeSwirl * 0.14 + mEarth * tendril * 0.16);
  float outGain = mix(0.60 + sparkle * 0.14 + mFire * fireFlicker * 0.12 + electricArc * 0.28 + beamGainBoost, 0.88, uPureDark);
  outGain = mix(outGain, 1.02, mWater * uIsBeam * isCyl);
  float outAlpha = mix(clamp(alpha * 0.68, 0.0, 0.80), clamp(alpha * 1.15, 0.0, 0.88), uPureDark);
  outAlpha = mix(outAlpha, clamp(alpha * 0.92, 0.0, 0.94), mWater * uIsBeam * isCyl);
  gl_FragColor = vec4(col * outGain, outAlpha);
}
`;

const VOLUMETRIC_PUFF_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float sx = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
  float sy = length(vec3(modelMatrix[1][0], modelMatrix[1][1], modelMatrix[1][2]));
  mvCenter.xy += position.xy * vec2(sx, sy);
  gl_Position = projectionMatrix * mvCenter;
}
`;

const VOLUMETRIC_PUFF_FRAGMENT_SHADER = /* glsl */ `
varying vec2 vUv;

uniform float uTime;
uniform float uOpacity;
uniform float uKind;
uniform float uSeed;
uniform float uRot;
uniform float uProgress;

float puffHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float puffNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = puffHash(i);
  float b = puffHash(i + vec2(1.0, 0.0));
  float c = puffHash(i + vec2(0.0, 1.0));
  float d = puffHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float puffFbm(vec2 p) {
  float v = 0.0;
  v += 0.54 * puffNoise(p);
  v += 0.30 * puffNoise(p * 2.08 + vec2(4.7, -2.3));
  v += 0.16 * puffNoise(p * 4.19 - vec2(1.9, 3.6));
  return v;
}

void main() {
  vec2 centered = (vUv - 0.5) * 2.0;
  float r = length(centered);
  if (r >= 0.96) discard;

  float c = cos(uRot);
  float s = sin(uRot);
  vec2 rotUv = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c);

  vec2 p = rotUv * 2.25 + vec2(uSeed * 17.3 - uTime * 1.15, uSeed * 9.7 + uTime * 0.65);
  float fA = puffFbm(p);
  float fB = puffFbm(p * 2.15 - vec2(uTime * 1.75, uSeed * 6.4));
  float lump = fA * 0.68 + fB * 0.32;

  float edgeFade = smoothstep(0.96, 0.48, r);
  float billowMask = smoothstep(0.88, 0.20, r - (lump - 0.5) * 0.46) * edgeFade;
  if (billowMask < 0.01) discard;

  // Height derivative along top-left light vector for real volumetric cloud/explosion shading
  vec2 pLight = p + vec2(-0.14, 0.22);
  float fUpA = puffFbm(pLight);
  float fUpB = puffFbm(pLight * 2.15 - vec2(uTime * 1.75, uSeed * 6.4));
  float lumpUp = fUpA * 0.68 + fUpB * 0.32;
  float lightSlope = clamp(0.54 + (lump - lumpUp) * 3.6 + centered.y * 0.26, 0.0, 1.0);

  vec3 col = vec3(1.0);
  float alpha = billowMask * uOpacity;

  if (uKind < 0.5) {
    // FIRE (Apoy): pyroclastic dark crimson outer curls -> orange -> incandescent yellow-white core
    float heat = clamp((1.0 - r * 0.78) * 0.52 + lump * 0.54 + lightSlope * 0.16 - uProgress * 0.24, 0.0, 1.0);
    vec3 cChar = vec3(0.30, 0.02, 0.01);
    vec3 cRed = vec3(0.84, 0.07, 0.01);
    vec3 cOrange = vec3(1.0, 0.39, 0.02);
    vec3 cGold = vec3(1.0, 0.80, 0.14);
    vec3 cCore = vec3(1.0, 0.97, 0.76);
    col = mix(cChar, cRed, smoothstep(0.05, 0.32, heat));
    col = mix(col, cOrange, smoothstep(0.30, 0.58, heat));
    col = mix(col, cGold, smoothstep(0.56, 0.80, heat));
    col = mix(col, cCore, smoothstep(0.78, 0.96, heat));
    alpha *= (0.82 + heat * 0.18);
  } else if (uKind < 1.5) {
    // WATER (Tubig): high-contrast translucent deep aqua-teal troughs + sharp frothy white crests
    float w1 = puffFbm(p * 1.45 - vec2(uTime * 2.6, 0.0));
    float w2 = puffFbm(p * 2.40 + vec2(uTime * 1.9, uSeed * 4.3));
    float ridge = pow(max(0.0001, clamp(1.0 - abs(w1 - w2) * 3.5, 0.0, 1.0)), 1.55);
    float foam = smoothstep(0.42, 0.78, ridge * 0.74 + fB * 0.44);
    vec3 cDeep = mix(vec3(0.03, 0.32, 0.38), vec3(0.14, 0.68, 0.72), lump);
    vec3 cFoam = vec3(0.92, 1.0, 0.99);
    col = mix(cDeep, cFoam, foam);
    alpha *= mix(0.28, 0.95, foam);
  } else if (uKind < 2.5) {
    // AIR (Hangin): thick sunlit white cumulus clouds with cool steel-blue shaded undersides
    float cloudLit = clamp(0.44 + (lump - lumpUp) * 4.0 + centered.y * 0.32 + (1.0 - r) * 0.24, 0.0, 1.0);
    vec3 cShadow = vec3(0.32, 0.57, 0.80);
    vec3 cMid = vec3(0.74, 0.90, 0.99);
    vec3 cLit = vec3(0.98, 0.99, 1.0);
    col = mix(cShadow, cMid, smoothstep(0.15, 0.58, cloudLit));
    col = mix(col, cLit, smoothstep(0.55, 0.86, cloudLit));
    alpha *= (0.76 + cloudLit * 0.20);
  } else {
    // EARTH (Lupa): rich brown loam & golden-ochre dust clouds veined with emerald/amber energy
    float dustLit = clamp(0.42 + (lump - lumpUp) * 3.2 + centered.y * 0.24 + (1.0 - r) * 0.18, 0.0, 1.0);
    vec3 cLoam = vec3(0.20, 0.10, 0.03);
    vec3 cOchre = vec3(0.58, 0.34, 0.10);
    vec3 cGold = vec3(0.90, 0.64, 0.22);
    vec3 dust = mix(cLoam, cOchre, smoothstep(0.18, 0.58, dustLit));
    dust = mix(dust, cGold, smoothstep(0.56, 0.88, dustLit));
    float vein = pow(max(0.0001, clamp(1.0 - abs(fB - 0.5) * 4.4, 0.0, 1.0)), 2.3);
    vec3 veinCol = mix(vec3(0.16, 0.86, 0.42), vec3(1.0, 0.86, 0.28), fA);
    col = mix(dust, veinCol, vein * 0.58);
    alpha *= (0.80 + vein * 0.18);
  }

  alpha = clamp(alpha, 0.0, 0.95);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

function createVolumetricPuffMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedTimeUniform,
      uOpacity: { value: 1.0 },
      uKind: { value: 2.0 },
      uSeed: { value: 0.0 },
      uRot: { value: 0.0 },
      uProgress: { value: 0.0 },
    },
    vertexShader: VOLUMETRIC_PUFF_VERTEX_SHADER,
    fragmentShader: VOLUMETRIC_PUFF_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

const sharedTimeUniform = { value: 0 };

function createElementalMaterial(
  maskMode = 1.0,
  shimmerSpeed = 7.5,
  sparkleIntensity = 1.8,
  isBeam = 0.0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedTimeUniform,
      uOpacity: { value: 1.0 },
      uColorCore: { value: new THREE.Color(0xf8fafc) },
      uColorGlow: { value: new THREE.Color(0x67e8f9) },
      uColorRim: { value: new THREE.Color(0xc084fc) },
      uShimmerSpeed: { value: shimmerSpeed },
      uSparkleIntensity: { value: sparkleIntensity },
      uWiggleAmp: { value: 0.08 },
      uWiggleFreq: { value: 10.0 },
      uExpansion: { value: 0.0 },
      uMaskMode: { value: maskMode },
      uElementMode: { value: 6.0 },
      uIsBeam: { value: isBeam },
      uPureDark: { value: 0.0 },
    },
    vertexShader: ELEMENTAL_VERTEX_SHADER,
    fragmentShader: ELEMENTAL_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function applyPresetToMaterial(
  mat: THREE.ShaderMaterial,
  preset: FighterShaderPreset,
  ampScale = 1.0,
  darkLevel = 0,
) {
  mat.uniforms.uElementMode.value = preset.mode;
  (mat.uniforms.uColorCore.value as THREE.Color).setHex(preset.core);
  (mat.uniforms.uColorGlow.value as THREE.Color).setHex(preset.glow);
  (mat.uniforms.uColorRim.value as THREE.Color).setHex(preset.rim);
  mat.uniforms.uShimmerSpeed.value = preset.shimmerSpeed;
  mat.uniforms.uSparkleIntensity.value = preset.sparkleIntensity;
  mat.uniforms.uWiggleAmp.value = preset.wiggleAmp * ampScale;
  mat.uniforms.uWiggleFreq.value = preset.wiggleFreq;
  mat.uniforms.uPureDark.value = darkLevel;
  mat.blending = darkLevel >= 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
}

const WATER_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.water,
  core: 0xe6fffb,
  glow: 0x2dd4bf,
  rim: 0x06b6d4,
  shimmerSpeed: 12.2,
  sparkleIntensity: 1.45,
  wiggleAmp: 0.14,
  wiggleFreq: 13.5,
  riseRate: -2.2,
};

const FIRE_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.fire,
  core: 0xfff8c2,
  glow: 0xff5e0e,
  rim: 0xdc2626,
  shimmerSpeed: 14.5,
  sparkleIntensity: 1.55,
  wiggleAmp: 0.155,
  wiggleFreq: 13.0,
  riseRate: 2.6,
};

const AIR_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.air,
  core: 0xffffff,
  glow: 0xbae6fd,
  rim: 0x38bdf8,
  shimmerSpeed: 15.0,
  sparkleIntensity: 1.35,
  wiggleAmp: 0.13,
  wiggleFreq: 14.5,
  riseRate: 1.35,
};

const EARTH_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.earth,
  core: 0xfef08a,
  glow: 0xd97706,
  rim: 0x22c55e,
  shimmerSpeed: 10.5,
  sparkleIntensity: 1.38,
  wiggleAmp: 0.135,
  wiggleFreq: 11.5,
  riseRate: 0.9,
};

const CASSIOPEA_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.lunar,
  core: 0xe9d5ff,
  glow: 0xc084fc,
  rim: 0xa855f7,
  shimmerSpeed: 8.2,
  sparkleIntensity: 0.95,
  wiggleAmp: 0.08,
  wiggleFreq: 10.5,
  riseRate: 0.38,
};

const AVRIA_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.dark,
  core: 0x9333ea,
  glow: 0x6b21a8,
  rim: 0x4c1d95,
  shimmerSpeed: 9.6,
  sparkleIntensity: 0.82,
  wiggleAmp: 0.09,
  wiggleFreq: 12.0,
  riseRate: 0.55,
};

const GARGAN_BEAM_PRESET: FighterShaderPreset = {
  mode: ELEMENT_MODE_INDEX.dark,
  core: 0x6b21a8,
  glow: 0x4c1d95,
  rim: 0x2e054e,
  shimmerSpeed: 9.8,
  sparkleIntensity: 0.65,
  wiggleAmp: 0.095,
  wiggleFreq: 12.5,
  riseRate: 0.52,
};

const ETHER_LIGHTNING_COLORS = [0xecfccb, 0xbef264, 0x4ade80];
const BEAM_LIGHTNING_SEGMENTS = 24;

type ElementalBeamKind = 'standard' | 'water' | 'fire' | 'air' | 'earth';

function getBeamPreset(fighterId: FighterId): {
  preset: FighterShaderPreset;
  darkLevel: number;
  hasLightning: boolean;
  isClearWater: boolean;
  beamKind: ElementalBeamKind;
} {
  if (fighterId === 'gargan') {
    return { preset: GARGAN_BEAM_PRESET, darkLevel: 1.0, hasLightning: false, isClearWater: false, beamKind: 'standard' };
  }
  if (fighterId === 'avria') {
    return { preset: AVRIA_BEAM_PRESET, darkLevel: 0.62, hasLightning: false, isClearWater: false, beamKind: 'standard' };
  }
  if (fighterId === 'cassiopea') {
    return { preset: CASSIOPEA_BEAM_PRESET, darkLevel: 0, hasLightning: false, isClearWater: false, beamKind: 'standard' };
  }
  if (fighterId === 'alena' || fighterId === 'agua' || fighterId === 'celebes') {
    return { preset: WATER_BEAM_PRESET, darkLevel: 0, hasLightning: false, isClearWater: true, beamKind: 'water' };
  }
  if (fighterId === 'pirena' || fighterId === 'arde' || fighterId === 'alipato' || fighterId === 'lavanea' || fighterId === 'mira') {
    return { preset: FIRE_BEAM_PRESET, darkLevel: 0, hasLightning: false, isClearWater: false, beamKind: 'fire' };
  }
  if (fighterId === 'amihan' || fighterId === 'avilan' || fighterId === 'erenea' || fighterId === 'lira') {
    return { preset: AIR_BEAM_PRESET, darkLevel: 0, hasLightning: false, isClearWater: false, beamKind: 'air' };
  }
  if (fighterId === 'danaya' || fighterId === 'sari_a' || fighterId === 'harahem') {
    return { preset: EARTH_BEAM_PRESET, darkLevel: 0, hasLightning: false, isClearWater: false, beamKind: 'earth' };
  }
  return {
    preset: FIGHTER_SHADER_PRESETS[fighterId],
    darkLevel: 0,
    hasLightning: fighterId === 'ether',
    isClearWater: false,
    beamKind: 'standard',
  };
}

function createBrilyanteSealTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
  grad.addColorStop(0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.86, 'rgba(255,255,255,0.34)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 94 : 103;
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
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
  ctx.lineWidth = 2.4;
  drawDiamond(0, 98);
  drawDiamond(Math.PI / 4, 98);

  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62, i % 2 === 0 ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFireSealTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 16, cx, cy, 122);
  grad.addColorStop(0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.55, 'rgba(255,235,200,0.16)');
  grad.addColorStop(0.84, 'rgba(255,190,120,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Curved solar flame hooks around rim (matching fiery solar magic seal)
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x0 = cx + Math.cos(a) * 94;
    const y0 = cy + Math.sin(a) * 94;
    const xMid = cx + Math.cos(a + 0.14) * 112;
    const yMid = cy + Math.sin(a + 0.14) * 112;
    const xTip = cx + Math.cos(a + 0.34) * 122;
    const yTip = cy + Math.sin(a + 0.34) * 122;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(xMid, yMid, xTip, yTip);
    ctx.stroke();
  }

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    ctx.lineTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEarthSealTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 122);
  grad.addColorStop(0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.60, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.88, 'rgba(255,255,255,0.38)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  const drawPoly = (sides: number, rot: number, rad: number, lw: number) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  drawPoly(8, 0, 112, 4);
  drawPoly(8, Math.PI / 8, 96, 2.5);
  drawPoly(4, 0, 76, 2.6);
  drawPoly(4, Math.PI / 4, 76, 2.6);

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface ActiveShaderRibbon {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  scaleStart: number;
  scaleEnd: number;
}

interface ActiveShaderBeam {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  gemGroup: THREE.Group;
  gemCoreMat: THREE.MeshStandardMaterial;
  magicCircleOuter: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  magicCircleInner: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  circleOuterMat: THREE.MeshBasicMaterial;
  circleInnerMat: THREE.MeshBasicMaterial;
  coreMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  helix1: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  helix2: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  waterJetMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  waterMistMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  muzzleOrbMesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  tipSplashMesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  tipRing: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  lightningLines: THREE.Line[];
  lightningPositions: Float32Array[];
  lightningMats: THREE.LineBasicMaterial[];
  hasLightning: boolean;
  lightningTimer: number;
  sprayTimer: number;
  darkLevel: number;
  isClearWater: boolean;
  beamKind: ElementalBeamKind;
  sprayPreset: FighterShaderPreset;
  fighterId: FighterId | null;
  active: boolean;
  age: number;
  life: number;
  dirX: number;
  length: number;
  sizeMul: number;
  materials: THREE.ShaderMaterial[];
}

interface ActiveVolumetricPuff {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  scaleStartX: number;
  scaleStartY: number;
  scaleEndX: number;
  scaleEndY: number;
  rot: number;
  rotVel: number;
  gravity: number;
  maxOp: number;
}

interface ActiveRockShard {
  mesh: THREE.Mesh<THREE.DodecahedronGeometry, THREE.MeshStandardMaterial>;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  baseScale: THREE.Vector3;
}

interface ActiveShaderRing {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  maxRadius: number;
}

interface ActiveShaderSlash {
  mesh: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  rotVel: number;
}

interface ActiveShaderPlume {
  mesh: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  active: boolean;
  delay: number;
  age: number;
  life: number;
  baseRadius: number;
  maxHeight: number;
  spinSpeed: number;
}

interface ActiveShaderOrb {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  coreMesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  active: boolean;
  age: number;
  life: number;
  scale: number;
  growEnd: number;
}

interface ActiveImpactTorus {
  mesh: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
  spinVel: THREE.Vector3;
}

interface ActiveImpactPulse {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
}

interface ActiveShaderSparkle {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
  riseRate: number;
}

const _scratchOffset = new THREE.Vector3();
const _scratchInwardVel = new THREE.Vector3();
const _scratchVel = new THREE.Vector3();
const _scratchPos = new THREE.Vector3();

export class ElementalShaderController {
  public group = new THREE.Group();
  private magicCircleTex: THREE.CanvasTexture;
  private fireSealTex: THREE.CanvasTexture;
  private earthSealTex: THREE.CanvasTexture;
  private ribbons: ActiveShaderRibbon[] = [];
  private beams: ActiveShaderBeam[] = [];
  private rings: ActiveShaderRing[] = [];
  private slashes: ActiveShaderSlash[] = [];
  private plumes: ActiveShaderPlume[] = [];
  private orbs: ActiveShaderOrb[] = [];
  private impactToruses: ActiveImpactTorus[] = [];
  private impactPulses: ActiveImpactPulse[] = [];
  private sparkles: ActiveShaderSparkle[] = [];
  private puffs: ActiveVolumetricPuff[] = [];
  private rockShards: ActiveRockShard[] = [];
  private allMaterials: THREE.ShaderMaterial[] = [];
  private allBasicMaterials: THREE.MeshBasicMaterial[] = [];
  private allStandardMaterials: THREE.MeshStandardMaterial[] = [];
  private allLineMaterials: THREE.LineBasicMaterial[] = [];
  private allGeometries: THREE.BufferGeometry[] = [];

  private clashBeamA!: ActiveShaderBeam;
  private clashBeamB!: ActiveShaderBeam;
  private clashCoreMesh!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private clashRingMesh!: THREE.Mesh<THREE.TorusGeometry, THREE.ShaderMaterial>;
  private clashActive = false;
  private _clashPoint = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.group.name = 'ElementalShaderVFX';
    scene.add(this.group);
    this.magicCircleTex = createBrilyanteSealTexture();
    this.fireSealTex = createFireSealTexture();
    this.earthSealTex = createEarthSealTexture();

    // 1. Ribbon Pool (48 ribbons for projectile wakes, sky lances, flames, and dash ghosts)
    const ribbonGeo = new THREE.PlaneGeometry(1.65, 0.48, 16, 1);
    this.allGeometries.push(ribbonGeo);
    for (let i = 0; i < 48; i++) {
      const mat = createElementalMaterial(1.0, 8.5, 2.0);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(ribbonGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.ribbons.push({
        mesh,
        active: false,
        age: 0,
        life: 0.4,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        scaleStart: 1.0,
        scaleEnd: 0.2,
      });
    }

    // 2. Beam Pool (6 seamless tapered beams + double helix + 3D Brilyante gem + dual Magic Circles + tip shock torus)
    // Open-ended tapered cylinders extending from x=0 (hand muzzle) to x=8.2 (beam tip)
    // Top radius = 0.055 (at x = 8.2 after rotateZ(-PI/2)), Bottom radius = 0.115 (at x = 0 muzzle)
    const beamCoreGeo = new THREE.CylinderGeometry(0.048, 0.095, 8.2, 20, 12, true);
    beamCoreGeo.rotateZ(-Math.PI / 2);
    beamCoreGeo.translate(4.1, 0, 0);
    this.allGeometries.push(beamCoreGeo);

    const helixGeo = new THREE.CylinderGeometry(0.088, 0.16, 8.2, 16, 16, true);
    helixGeo.rotateZ(-Math.PI / 2);
    helixGeo.translate(4.1, 0, 0);
    this.allGeometries.push(helixGeo);

    const beamTipRingGeo = new THREE.TorusGeometry(0.26, 0.032, 10, 28);
    beamTipRingGeo.rotateY(Math.PI / 2);
    this.allGeometries.push(beamTipRingGeo);

    // Flaring hydro-jet cones: tight nozzle at x=0 (bottom) expanding to a roaring turbulent plume at x=8.2 (top)
    const waterJetGeo = new THREE.CylinderGeometry(0.46, 0.075, 8.2, 28, 36, true);
    waterJetGeo.rotateZ(-Math.PI / 2);
    waterJetGeo.translate(4.1, 0, 0);
    const waterMistGeo = new THREE.CylinderGeometry(0.78, 0.13, 8.2, 24, 24, true);
    waterMistGeo.rotateZ(-Math.PI / 2);
    waterMistGeo.translate(4.1, 0, 0);
    this.allGeometries.push(waterJetGeo, waterMistGeo);

    const gemCoreGeo = new THREE.OctahedronGeometry(0.075, 0);
    gemCoreGeo.scale(0.85, 1.35, 0.78);
    const gemBezelGeo = new THREE.TorusGeometry(0.105, 0.012, 8, 24);
    gemBezelGeo.rotateY(Math.PI / 2);
    const magicSealOuterGeo = new THREE.PlaneGeometry(0.56, 0.56);
    magicSealOuterGeo.rotateY(Math.PI / 2);
    const magicSealInnerGeo = new THREE.PlaneGeometry(0.36, 0.36);
    magicSealInnerGeo.rotateY(Math.PI / 2);
    const muzzleOrbGeo = new THREE.SphereGeometry(0.18, 16, 12);
    const tipSplashGeo = new THREE.SphereGeometry(0.42, 16, 12);
    this.allGeometries.push(gemCoreGeo, gemBezelGeo, magicSealOuterGeo, magicSealInnerGeo, muzzleOrbGeo, tipSplashGeo);

    const goldBezelMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
    });
    this.allStandardMaterials.push(goldBezelMat);

    const createBeamSlot = (coreSpeed: number, h1Speed: number, h2Speed: number): ActiveShaderBeam => {
      const bGroup = new THREE.Group();
      bGroup.rotation.order = 'YXZ';
      bGroup.visible = false;

      const bodyGroup = new THREE.Group();
      const coreMat = createElementalMaterial(3.0, coreSpeed, 2.0, 1.0);
      const coreMesh = new THREE.Mesh(beamCoreGeo, coreMat);
      const h1Mat = createElementalMaterial(3.0, h1Speed, 1.6, 1.0);
      const helix1 = new THREE.Mesh(helixGeo, h1Mat);
      const h2Mat = createElementalMaterial(3.0, h2Speed, 1.5, 1.0);
      const helix2 = new THREE.Mesh(helixGeo, h2Mat);
      const waterJetMat = createElementalMaterial(3.0, coreSpeed * 1.15, 2.2, 1.0);
      const waterJetMesh = new THREE.Mesh(waterJetGeo, waterJetMat);
      waterJetMesh.visible = false;
      waterJetMesh.renderOrder = 2;
      const waterMistMat = createElementalMaterial(3.0, coreSpeed * 0.9, 1.8, 1.0);
      const waterMistMesh = new THREE.Mesh(waterMistGeo, waterMistMat);
      waterMistMesh.visible = false;
      const tipMat = createElementalMaterial(0.0, coreSpeed * 1.1, 2.2, 1.0);
      const tipRing = new THREE.Mesh(beamTipRingGeo, tipMat);
      tipRing.position.x = 7.85;
      const tipSplashMat = createElementalMaterial(0.0, coreSpeed * 1.35, 2.6, 1.0);
      const tipSplashMesh = new THREE.Mesh(tipSplashGeo, tipSplashMat);
      tipSplashMesh.position.x = 7.95;
      tipSplashMesh.visible = false;
      tipSplashMesh.renderOrder = 5;
      bodyGroup.add(coreMesh, helix1, helix2, waterJetMesh, waterMistMesh, tipRing, tipSplashMesh);

      const lightningLines: THREE.Line[] = [];
      const lightningPositions: Float32Array[] = [];
      const lightningMats: THREE.LineBasicMaterial[] = [];
      for (let k = 0; k < 3; k++) {
        const positions = new Float32Array(BEAM_LIGHTNING_SEGMENTS * 3);
        const lGeo = new THREE.BufferGeometry();
        lGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.allGeometries.push(lGeo);
        const lMat = new THREE.LineBasicMaterial({
          color: ETHER_LIGHTNING_COLORS[k % ETHER_LIGHTNING_COLORS.length],
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.allLineMaterials.push(lMat);
        const line = new THREE.Line(lGeo, lMat);
        line.visible = false;
        bodyGroup.add(line);
        lightningLines.push(line);
        lightningPositions.push(positions);
        lightningMats.push(lMat);
      }

      const gemGroup = new THREE.Group();
      const gemCoreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.05,
        roughness: 0.16,
        metalness: 0.25,
      });
      this.allStandardMaterials.push(gemCoreMat);
      const gemMesh = new THREE.Mesh(gemCoreGeo, gemCoreMat);
      gemMesh.position.x = 0.02;
      gemMesh.visible = false;
      const bezelMesh = new THREE.Mesh(gemBezelGeo, goldBezelMat);
      bezelMesh.position.x = 0.02;
      bezelMesh.visible = false;

      const circleOuterMat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const circleInnerMat = new THREE.MeshBasicMaterial({
        map: this.magicCircleTex,
        color: 0xfef08a,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.allBasicMaterials.push(circleOuterMat, circleInnerMat);

      const magicCircleOuter = new THREE.Mesh(magicSealOuterGeo, circleOuterMat);
      magicCircleOuter.position.x = 0.07;
      magicCircleOuter.visible = false;
      const magicCircleInner = new THREE.Mesh(magicSealInnerGeo, circleInnerMat);
      magicCircleInner.position.x = 0.14;
      magicCircleInner.visible = false;

      const muzzleOrbMat = createElementalMaterial(0.0, coreSpeed * 1.2, 2.4, 1.0);
      const muzzleOrbMesh = new THREE.Mesh(muzzleOrbGeo, muzzleOrbMat);
      muzzleOrbMesh.position.x = 0.02;
      muzzleOrbMesh.visible = false;
      muzzleOrbMesh.renderOrder = 4;

      gemGroup.add(gemMesh, bezelMesh, magicCircleOuter, magicCircleInner, muzzleOrbMesh);
      bGroup.add(bodyGroup, gemGroup);
      this.group.add(bGroup);

      const mats = [coreMat, h1Mat, h2Mat, tipMat, waterJetMat, waterMistMat, muzzleOrbMat, tipSplashMat];
      this.allMaterials.push(...mats);

      return {
        group: bGroup,
        bodyGroup,
        gemGroup,
        gemCoreMat,
        magicCircleOuter,
        magicCircleInner,
        circleOuterMat,
        circleInnerMat,
        coreMesh,
        helix1,
        helix2,
        waterJetMesh,
        waterMistMesh,
        muzzleOrbMesh,
        tipSplashMesh,
        tipRing,
        lightningLines,
        lightningPositions,
        lightningMats,
        hasLightning: false,
        lightningTimer: 0,
        sprayTimer: 0,
        darkLevel: 0,
        isClearWater: false,
        beamKind: 'standard',
        sprayPreset: WATER_BEAM_PRESET,
        fighterId: null,
        active: false,
        age: 0,
        life: 0.55,
        dirX: 1,
        length: 8.2,
        sizeMul: 1.0,
        materials: mats,
      };
    };

    for (let i = 0; i < 6; i++) {
      this.beams.push(createBeamSlot(14.0, 11.0, 9.5));
    }

    // 2b. Dedicated Live Beam-Clash Tug-of-War Pair + Collision Orb
    this.clashBeamA = createBeamSlot(16.0, 13.0, 11.0);
    this.clashBeamA.life = 99;
    this.clashBeamB = createBeamSlot(16.0, 13.0, 11.0);
    this.clashBeamB.life = 99;

    const clashSphereGeo = new THREE.SphereGeometry(0.18, 20, 14);
    this.allGeometries.push(clashSphereGeo);
    const clashSphereMat = createElementalMaterial(0.0, 15.0, 2.4);
    this.allMaterials.push(clashSphereMat);
    this.clashCoreMesh = new THREE.Mesh(clashSphereGeo, clashSphereMat);
    this.clashCoreMesh.visible = false;
    this.group.add(this.clashCoreMesh);

    const clashRingGeo = new THREE.TorusGeometry(0.30, 0.038, 10, 32);
    this.allGeometries.push(clashRingGeo);
    const clashRingMat = createElementalMaterial(0.0, 14.0, 3.0);
    this.allMaterials.push(clashRingMat);
    this.clashRingMesh = new THREE.Mesh(clashRingGeo, clashRingMat);
    this.clashRingMesh.visible = false;
    this.group.add(this.clashRingMesh);

    // 3. Outburst Shock Ring Pool (14 expanding elemental rings)
    const ringGeo = new THREE.RingGeometry(0.15, 2.4, 36, 4);
    ringGeo.rotateX(-Math.PI / 2);
    this.allGeometries.push(ringGeo);
    for (let i = 0; i < 14; i++) {
      const mat = createElementalMaterial(0.0, 6.0, 2.2);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({
        mesh,
        active: false,
        age: 0,
        life: 0.65,
        maxRadius: 3.8,
      });
    }

    // 4. Slash Arc Pool (14 crescent slash arcs)
    const slashGeo = new THREE.TorusGeometry(1.4, 0.23, 8, 32, Math.PI * 0.78);
    this.allGeometries.push(slashGeo);
    for (let i = 0; i < 14; i++) {
      const mat = createElementalMaterial(1.0, 9.5, 2.4);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(slashGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.slashes.push({
        mesh,
        active: false,
        age: 0,
        life: 0.38,
        rotVel: 5.5,
      });
    }

    // 5. Towering Elemental Plume Pool (16 rising flame columns / geysers / cyclones / energy pillars)
    const plumeGeo = new THREE.CylinderGeometry(0.28, 0.72, 2.6, 18, 8, true);
    plumeGeo.translate(0, 1.3, 0);
    this.allGeometries.push(plumeGeo);
    for (let i = 0; i < 16; i++) {
      const mat = createElementalMaterial(3.0, 10.0, 2.4);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(plumeGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.plumes.push({
        mesh,
        active: false,
        delay: 0,
        age: 0,
        life: 0.6,
        baseRadius: 1.0,
        maxHeight: 1.2,
        spinSpeed: 4.5,
      });
    }

    // 6. Volumetric Shader Projectile & Charge Orbs (18 fiery/water/void/frost spheres with rotating white-hot core)
    const orbGeo = new THREE.SphereGeometry(0.30, 16, 12);
    const coreOrbGeo = new THREE.SphereGeometry(0.11, 10, 8);
    this.allGeometries.push(orbGeo, coreOrbGeo);
    for (let i = 0; i < 18; i++) {
      const mat = createElementalMaterial(0.0, 11.0, 2.5);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.allMaterials.push(mat);
      this.allBasicMaterials.push(coreMat);
      const mesh = new THREE.Mesh(orbGeo, mat);
      const coreMesh = new THREE.Mesh(coreOrbGeo, coreMat);
      mesh.add(coreMesh);
      mesh.visible = false;
      this.group.add(mesh);
      this.orbs.push({
        mesh,
        coreMesh,
        active: false,
        age: 0,
        life: 0.12,
        scale: 1.0,
        growEnd: 0.65,
      });
    }

    // 6b. 3D Tilted Torus Shockwaves (12 expanding dimensional rings on hit)
    const torusGeo = new THREE.TorusGeometry(0.28, 0.055, 10, 28);
    this.allGeometries.push(torusGeo);
    for (let i = 0; i < 12; i++) {
      const mat = createElementalMaterial(0.0, 10.5, 2.5);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(torusGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.impactToruses.push({
        mesh,
        active: false,
        age: 0,
        life: 0.36,
        maxScale: 2.5,
        spinVel: new THREE.Vector3(),
      });
    }

    // 6c. Expanding Elemental Light Pulses (12 rapid hit flash domes)
    const pulseGeo = new THREE.SphereGeometry(0.32, 16, 12);
    this.allGeometries.push(pulseGeo);
    for (let i = 0; i < 12; i++) {
      const mat = createElementalMaterial(0.0, 12.0, 2.8);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(pulseGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.impactPulses.push({
        mesh,
        active: false,
        age: 0,
        life: 0.30,
        maxScale: 2.2,
      });
    }

    // 7. Camera-Billboarded Radial Star-Flare Sparkle Pool (96 glowing orbs/droplets — ZERO rectangular edges!)
    const sparkleGeo = new THREE.PlaneGeometry(0.32, 0.32);
    this.allGeometries.push(sparkleGeo);
    for (let i = 0; i < 96; i++) {
      const mat = createElementalMaterial(2.0, 12.0, 3.0);
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(sparkleGeo, mat);
      mesh.renderOrder = 4;
      mesh.visible = false;
      this.group.add(mesh);
      this.sparkles.push({
        mesh,
        active: false,
        age: 0,
        life: 0.45,
        vel: new THREE.Vector3(),
        riseRate: 0.4,
      });
    }

    // 8. Volumetric Procedural Cloud / Pyroclastic Fireball / Seafoam / Dust Puff Pool (144 alpha-blended billboards)
    const puffGeo = new THREE.PlaneGeometry(1.0, 1.0);
    this.allGeometries.push(puffGeo);
    for (let i = 0; i < 144; i++) {
      const mat = createVolumetricPuffMaterial();
      this.allMaterials.push(mat);
      const mesh = new THREE.Mesh(puffGeo, mat);
      mesh.renderOrder = 3;
      mesh.visible = false;
      this.group.add(mesh);
      this.puffs.push({
        mesh,
        active: false,
        age: 0,
        life: 0.36,
        vel: new THREE.Vector3(),
        scaleStartX: 0.5,
        scaleStartY: 0.5,
        scaleEndX: 1.4,
        scaleEndY: 1.2,
        rot: 0,
        rotVel: 2.0,
        gravity: 0,
        maxOp: 0.9,
      });
    }

    // 9. 3D Earth Rock & Emerald Mineral Shards Pool (32 tumbling jagged fragments for Lupa beam)
    const rockGeo = new THREE.DodecahedronGeometry(0.15, 0);
    this.allGeometries.push(rockGeo);
    const rockPalette = [
      { color: 0x5c3a21, emissive: 0x1c0f06, ei: 0.15, rough: 0.88 },
      { color: 0x854d0e, emissive: 0x451a03, ei: 0.25, rough: 0.80 },
      { color: 0xd97706, emissive: 0xb45309, ei: 0.42, rough: 0.55 },
      { color: 0x22c55e, emissive: 0x15803d, ei: 0.65, rough: 0.35 },
    ];
    for (let i = 0; i < 32; i++) {
      const spec = rockPalette[i % rockPalette.length];
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: spec.ei,
        roughness: spec.rough,
        metalness: i % 4 === 3 ? 0.35 : 0.08,
      });
      this.allStandardMaterials.push(mat);
      const mesh = new THREE.Mesh(rockGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rockShards.push({
        mesh,
        active: false,
        age: 0,
        life: 0.42,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    }
  }

  public update(dt: number, elapsed: number) {
    sharedTimeUniform.value = elapsed;

    for (let i = 0; i < this.ribbons.length; i++) {
      const r = this.ribbons[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const progress = r.age / r.life;
      r.mesh.position.addScaledVector(r.vel, dt);
      r.mesh.rotation.x += r.rotVel.x * dt;
      r.mesh.rotation.y += r.rotVel.y * dt;
      r.mesh.rotation.z += r.rotVel.z * dt;
      const s = THREE.MathUtils.lerp(r.scaleStart, r.scaleEnd, progress);
      r.mesh.scale.set(s, s * 0.86, s);
      r.mesh.material.uniforms.uOpacity.value = (1.0 - progress * progress) * 0.68;
    }

    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life) {
        b.active = false;
        b.fighterId = null;
        b.isClearWater = false;
        b.beamKind = 'standard';
        b.hasLightning = false;
        b.group.visible = false;
        b.waterJetMesh.visible = false;
        b.waterMistMesh.visible = false;
        b.muzzleOrbMesh.visible = false;
        b.tipSplashMesh.visible = false;
        for (let k = 0; k < b.lightningLines.length; k++) {
          b.lightningLines[k].visible = false;
        }
        continue;
      }
      const progress = b.age / b.life;
      const env = Math.sin(progress * Math.PI);
      const isTorrent = b.beamKind !== 'standard';
      const maxOp = b.darkLevel >= 0.9 ? 0.88 : b.darkLevel >= 0.5 ? 0.78 : b.beamKind === 'water' ? 0.92 : isTorrent ? 0.82 : 0.58;
      const op = env * maxOp;
      for (let m = 0; m < b.materials.length; m++) {
        b.materials[m].uniforms.uOpacity.value = Math.min(maxOp, op);
      }
      if (isTorrent) {
        b.materials[0].uniforms.uOpacity.value = Math.min(0.78, op * 0.82);
        b.materials[4].uniforms.uOpacity.value = Math.min(0.95, op * 1.08);
        b.materials[5].uniforms.uOpacity.value = Math.min(0.46, op * 0.44);
        b.materials[6].uniforms.uOpacity.value = Math.min(0.95, env * 1.15);
        b.materials[7].uniforms.uOpacity.value = b.beamKind === 'water' ? Math.min(0.95, env * 1.18) : 0;
        if (b.beamKind === 'water') {
          const splashPulse = (1.02 + Math.sin(elapsed * 28.0) * 0.14) * b.sizeMul;
          b.tipSplashMesh.scale.setScalar(splashPulse);
          b.tipSplashMesh.rotation.y += dt * 9.0;
        }
        b.muzzleOrbMesh.rotation.y += dt * 7.5;
        b.muzzleOrbMesh.rotation.z += dt * 5.0;
        const jetSpin = b.beamKind === 'earth' ? 4.8 : 7.8;
        b.waterJetMesh.rotation.x += dt * jetSpin;
        b.waterMistMesh.rotation.x -= dt * (jetSpin * 0.65);
        b.sprayTimer += dt;
        const emitInterval = b.beamKind === 'air' || b.beamKind === 'fire' ? 0.017 : 0.024;
        if (b.sprayTimer >= emitInterval && progress < 0.88) {
          b.sprayTimer = 0;
          this.emitElementalBeamSpray(b.group.position, b.dirX, 0, 0, b.length, b.beamKind, b.sprayPreset, false, env, b.sizeMul);
        }
      }
      b.circleOuterMat.opacity = 0;
      b.circleInnerMat.opacity = 0;
      b.helix1.rotation.x += dt * 10.5;
      b.helix2.rotation.x -= dt * 9.0;
      if (b.hasLightning) {
        this.updateBeamLightning(b, dt, env);
      }
    }

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (!ring.active) continue;
      ring.age += dt;
      if (ring.age >= ring.life) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }
      if (ring.age < 0) continue;
      const progress = ring.age / ring.life;
      const curScale = THREE.MathUtils.lerp(0.2, ring.maxRadius, Math.sqrt(progress));
      ring.mesh.scale.set(curScale, 1, curScale);
      ring.mesh.material.uniforms.uOpacity.value = (1.0 - progress) * 0.68;
      ring.mesh.material.uniforms.uExpansion.value = progress * 0.25;
    }

    for (let i = 0; i < this.slashes.length; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const progress = s.age / s.life;
      s.mesh.rotation.z += s.rotVel * dt;
      const sc = 1.0 + progress * 0.45;
      s.mesh.scale.set(sc, sc, sc);
      s.mesh.material.uniforms.uOpacity.value = (1.0 - Math.pow(progress, 2.0)) * 0.72;
    }

    for (let i = 0; i < this.plumes.length; i++) {
      const p = this.plumes[i];
      if (!p.active) continue;
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      if (!p.mesh.visible) p.mesh.visible = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      const pop = t < 0.22 ? t / 0.22 : 1.0 - Math.pow((t - 0.22) / 0.78, 1.5);
      const rad = p.baseRadius * (0.65 + t * 0.65);
      p.mesh.scale.set(rad, Math.max(0.08, pop * p.maxHeight), rad);
      p.mesh.rotation.y += p.spinSpeed * dt;
      p.mesh.material.uniforms.uOpacity.value = Math.max(0, (1.0 - t * t) * 0.66);
    }

    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      o.age += dt;
      if (o.age >= o.life) {
        o.active = false;
        o.mesh.visible = false;
        continue;
      }
      const t = o.age / o.life;
      const sc = THREE.MathUtils.lerp(o.scale, o.growEnd, t);
      o.mesh.scale.setScalar(sc);
      o.mesh.rotation.y += dt * 11;
      o.mesh.rotation.z += dt * 6.5;
      o.coreMesh.rotation.x += dt * 15;
      o.coreMesh.material.opacity = (1.0 - t * t) * 0.62;
      o.mesh.material.uniforms.uOpacity.value = (1.0 - t * t) * 0.70;
    }

    for (let i = 0; i < this.impactToruses.length; i++) {
      const tRing = this.impactToruses[i];
      if (!tRing.active) continue;
      tRing.age += dt;
      if (tRing.age >= tRing.life) {
        tRing.active = false;
        tRing.mesh.visible = false;
        continue;
      }
      const p = tRing.age / tRing.life;
      const eased = 1.0 - Math.pow(1.0 - p, 2.4);
      const sc = THREE.MathUtils.lerp(0.28, tRing.maxScale, eased);
      tRing.mesh.scale.setScalar(sc);
      tRing.mesh.rotation.x += tRing.spinVel.x * dt;
      tRing.mesh.rotation.y += tRing.spinVel.y * dt;
      tRing.mesh.rotation.z += tRing.spinVel.z * dt;
      tRing.mesh.material.uniforms.uOpacity.value = (1.0 - p * p) * 0.68;
    }

    for (let i = 0; i < this.impactPulses.length; i++) {
      const pulse = this.impactPulses[i];
      if (!pulse.active) continue;
      pulse.age += dt;
      if (pulse.age >= pulse.life) {
        pulse.active = false;
        pulse.mesh.visible = false;
        continue;
      }
      const p = pulse.age / pulse.life;
      const sc = THREE.MathUtils.lerp(0.24, pulse.maxScale, Math.sqrt(p));
      pulse.mesh.scale.setScalar(sc);
      pulse.mesh.rotation.y += dt * 8.0;
      pulse.mesh.material.uniforms.uOpacity.value = Math.pow(1.0 - p, 1.5) * 0.56;
    }

    for (let i = 0; i < this.sparkles.length; i++) {
      const sp = this.sparkles[i];
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      const progress = sp.age / sp.life;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.vel.y += dt * sp.riseRate;
      const sc = Math.max(0.08, (1.0 - progress) * 1.15);
      sp.mesh.scale.set(sc, sc, sc);
      sp.mesh.material.uniforms.uOpacity.value = (1.0 - progress) * 0.72;
    }

    for (let i = 0; i < this.puffs.length; i++) {
      const pf = this.puffs[i];
      if (!pf.active) continue;
      pf.age += dt;
      if (pf.age >= pf.life) {
        pf.active = false;
        pf.mesh.visible = false;
        continue;
      }
      const p = pf.age / pf.life;
      pf.mesh.position.addScaledVector(pf.vel, dt);
      pf.vel.y += pf.gravity * dt;
      pf.rot += pf.rotVel * dt;
      const sx = THREE.MathUtils.lerp(pf.scaleStartX, pf.scaleEndX, Math.pow(p, 0.72));
      const sy = THREE.MathUtils.lerp(pf.scaleStartY, pf.scaleEndY, Math.pow(p, 0.72));
      pf.mesh.scale.set(sx, sy, 1);
      const fadeIn = Math.min(1.0, p * 7.5);
      const fadeOut = p > 0.62 ? 1.0 - Math.pow((p - 0.62) / 0.38, 1.4) : 1.0;
      pf.mesh.material.uniforms.uOpacity.value = pf.maxOp * fadeIn * Math.max(0, fadeOut);
      pf.mesh.material.uniforms.uRot.value = pf.rot;
      pf.mesh.material.uniforms.uProgress.value = p;
    }

    for (let i = 0; i < this.rockShards.length; i++) {
      const rk = this.rockShards[i];
      if (!rk.active) continue;
      rk.age += dt;
      if (rk.age >= rk.life) {
        rk.active = false;
        rk.mesh.visible = false;
        continue;
      }
      const p = rk.age / rk.life;
      rk.mesh.position.addScaledVector(rk.vel, dt);
      rk.vel.y -= 4.2 * dt;
      rk.mesh.rotation.x += rk.rotVel.x * dt;
      rk.mesh.rotation.y += rk.rotVel.y * dt;
      rk.mesh.rotation.z += rk.rotVel.z * dt;
      const shrink = p > 0.7 ? 1.0 - (p - 0.7) / 0.3 : Math.min(1.0, p * 8.0);
      rk.mesh.scale.set(
        rk.baseScale.x * shrink,
        rk.baseScale.y * shrink,
        rk.baseScale.z * shrink,
      );
    }
  }

  private updateBeamLightning(b: ActiveShaderBeam, dt: number, env = 1.0) {
    b.lightningTimer -= dt;
    if (b.lightningTimer > 0) {
      for (let k = 0; k < b.lightningMats.length; k++) {
        b.lightningMats[k].opacity = Math.min(1.0, (0.68 + Math.random() * 0.32) * Math.max(0.35, env));
      }
      return;
    }
    b.lightningTimer = 0.032 + Math.random() * 0.024;
    for (let k = 0; k < b.lightningLines.length; k++) {
      const line = b.lightningLines[k];
      line.visible = true;
      const pos = b.lightningPositions[k];
      const baseAngle = Math.random() * Math.PI * 2;
      const twistDir = k % 2 === 0 ? 1 : -1;
      for (let s = 0; s < BEAM_LIGHTNING_SEGMENTS; s++) {
        const u = s / (BEAM_LIGHTNING_SEGMENTS - 1);
        const x = 0.14 + u * 7.82;
        const endTaper = Math.sin(u * Math.PI);
        const angle = baseAngle + u * twistDir * (3.6 + k * 1.2) + (Math.random() - 0.5) * 1.4;
        const radial = (0.14 + Math.random() * 0.36) * (0.35 + endTaper * 0.85);
        const spike = s > 1 && s < BEAM_LIGHTNING_SEGMENTS - 2 && Math.random() < 0.28 ? 1.55 : 1.0;
        pos[s * 3] = x;
        pos[s * 3 + 1] = Math.sin(angle) * radial * spike + (Math.random() - 0.5) * 0.08;
        pos[s * 3 + 2] = Math.cos(angle) * radial * spike + (Math.random() - 0.5) * 0.08;
      }
      const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
      b.lightningMats[k].opacity = Math.min(1.0, (0.76 + Math.random() * 0.24) * Math.max(0.4, env));
    }
  }

  private spawnSparkle(
    fighterId: FighterId,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    life = 0.42,
    presetOverride?: FighterShaderPreset,
    darkLevel = 0,
  ) {
    const preset = presetOverride ?? FIGHTER_SHADER_PRESETS[fighterId];
    for (let i = 0; i < this.sparkles.length; i++) {
      const sp = this.sparkles[i];
      if (!sp.active) {
        sp.active = true;
        sp.age = 0;
        sp.life = life;
        sp.riseRate = preset.riseRate;
        sp.mesh.position.copy(pos);
        sp.vel.copy(vel);
        applyPresetToMaterial(sp.mesh.material, preset, 1.0, darkLevel);
        sp.mesh.material.uniforms.uOpacity.value = darkLevel >= 0.5 ? 0.82 : 0.72;
        sp.mesh.visible = true;
        return;
      }
    }
  }

  private spawnVolumetricPuff(
    kindNum: number,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    life: number,
    scaleStartX: number,
    scaleStartY: number,
    scaleEndX: number,
    scaleEndY: number,
    rotVel: number,
    gravity: number,
    maxOp: number,
  ) {
    for (let i = 0; i < this.puffs.length; i++) {
      const pf = this.puffs[i];
      if (!pf.active) {
        pf.active = true;
        pf.age = 0;
        pf.life = life;
        pf.mesh.position.copy(pos);
        pf.vel.copy(vel);
        pf.scaleStartX = scaleStartX;
        pf.scaleStartY = scaleStartY;
        pf.scaleEndX = scaleEndX;
        pf.scaleEndY = scaleEndY;
        pf.rot = Math.random() * Math.PI * 2;
        pf.rotVel = rotVel;
        pf.gravity = gravity;
        pf.maxOp = maxOp;
        pf.mesh.scale.set(scaleStartX, scaleStartY, 1);
        pf.mesh.material.uniforms.uKind.value = kindNum;
        pf.mesh.material.uniforms.uSeed.value = Math.random() * 100.0;
        pf.mesh.material.uniforms.uRot.value = pf.rot;
        pf.mesh.material.uniforms.uProgress.value = 0;
        pf.mesh.material.uniforms.uOpacity.value = maxOp * 0.65;
        pf.mesh.visible = true;
        return;
      }
    }
  }

  private spawnRockShard(pos: THREE.Vector3, vel: THREE.Vector3, scaleScalar: number) {
    for (let i = 0; i < this.rockShards.length; i++) {
      const rk = this.rockShards[i];
      if (!rk.active) {
        rk.active = true;
        rk.age = 0;
        rk.life = 0.34 + Math.random() * 0.16;
        rk.mesh.position.copy(pos);
        rk.vel.copy(vel);
        rk.rotVel.set(
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
        );
        rk.baseScale.set(
          scaleScalar * (0.75 + Math.random() * 0.65),
          scaleScalar * (0.65 + Math.random() * 0.55),
          scaleScalar * (0.75 + Math.random() * 0.65),
        );
        rk.mesh.scale.copy(rk.baseScale);
        rk.mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        rk.mesh.visible = true;
        return;
      }
    }
  }

  private applyBeamKindLayout(b: ActiveShaderBeam, beamKind: ElementalBeamKind, isClash = false) {
    b.waterJetMesh.rotation.x = 0;
    b.waterMistMesh.rotation.x = 0;

    if (beamKind === 'fire') {
      b.coreMesh.visible = true;
      b.coreMesh.scale.set(1, 0.90, 0.90);
      b.helix1.visible = false;
      b.helix2.visible = false;
      b.waterJetMesh.visible = true;
      b.waterJetMesh.scale.set(1, 1.08, 1.08);
      b.waterMistMesh.visible = true;
      b.waterMistMesh.scale.set(1, 0.80, 0.80);
      b.tipRing.visible = false;
      b.tipSplashMesh.visible = false;
      b.muzzleOrbMesh.visible = true;
      b.muzzleOrbMesh.scale.setScalar(1.06);
      b.magicCircleOuter.scale.setScalar(1.62);
      b.magicCircleInner.scale.setScalar(1.34);
      b.circleOuterMat.map = this.fireSealTex;
      b.circleInnerMat.map = this.fireSealTex;
    } else if (beamKind === 'air') {
      b.coreMesh.visible = true;
      b.coreMesh.scale.set(1, 0.82, 0.82);
      b.helix1.visible = false;
      b.helix2.visible = false;
      b.waterJetMesh.visible = true;
      b.waterJetMesh.scale.set(1, 1.04, 1.04);
      b.waterMistMesh.visible = true;
      b.waterMistMesh.scale.set(1, 0.78, 0.78);
      b.tipRing.visible = false;
      b.tipSplashMesh.visible = false;
      b.muzzleOrbMesh.visible = true;
      b.muzzleOrbMesh.scale.setScalar(1.08);
      b.magicCircleOuter.scale.setScalar(1.58);
      b.magicCircleInner.scale.setScalar(1.32);
      b.circleOuterMat.map = this.magicCircleTex;
      b.circleInnerMat.map = this.magicCircleTex;
    } else if (beamKind === 'water') {
      b.coreMesh.visible = true;
      b.coreMesh.scale.set(1, 0.98, 0.98);
      b.helix1.visible = false;
      b.helix2.visible = false;
      b.waterJetMesh.visible = true;
      b.waterJetMesh.scale.set(1, 1.16, 1.16);
      b.waterMistMesh.visible = true;
      b.waterMistMesh.scale.set(1, 0.82, 0.82);
      b.tipRing.visible = false;
      b.muzzleOrbMesh.visible = true;
      b.muzzleOrbMesh.scale.setScalar(1.02);
      b.tipSplashMesh.visible = !isClash;
      b.tipSplashMesh.scale.setScalar(1.12);
      b.magicCircleOuter.scale.setScalar(0.88);
      b.magicCircleInner.scale.setScalar(0.72);
      b.circleOuterMat.map = this.magicCircleTex;
      b.circleInnerMat.map = this.magicCircleTex;
    } else if (beamKind === 'earth') {
      b.coreMesh.visible = true;
      b.coreMesh.scale.set(1, 0.86, 0.86);
      b.helix1.visible = false;
      b.helix2.visible = false;
      b.waterJetMesh.visible = true;
      b.waterJetMesh.scale.set(1, 1.10, 1.10);
      b.waterMistMesh.visible = true;
      b.waterMistMesh.scale.set(1, 0.78, 0.78);
      b.tipRing.visible = false;
      b.tipSplashMesh.visible = false;
      b.muzzleOrbMesh.visible = true;
      b.muzzleOrbMesh.scale.setScalar(1.06);
      b.magicCircleOuter.scale.setScalar(1.52);
      b.magicCircleInner.scale.setScalar(1.26);
      b.circleOuterMat.map = this.earthSealTex;
      b.circleInnerMat.map = this.earthSealTex;
    } else {
      b.coreMesh.visible = true;
      b.coreMesh.scale.set(1, 1.25, 1.25);
      b.helix1.visible = true;
      b.helix2.visible = true;
      b.waterJetMesh.visible = false;
      b.waterMistMesh.visible = false;
      b.tipRing.visible = false;
      b.muzzleOrbMesh.visible = true;
      b.muzzleOrbMesh.scale.setScalar(0.76);
      b.tipSplashMesh.visible = false;
      b.magicCircleOuter.scale.setScalar(1.0);
      b.magicCircleInner.scale.setScalar(1.0);
      b.circleOuterMat.map = this.magicCircleTex;
      b.circleInnerMat.map = this.magicCircleTex;
    }
    b.magicCircleOuter.visible = false;
    b.magicCircleInner.visible = false;
    b.circleOuterMat.needsUpdate = true;
    b.circleInnerMat.needsUpdate = true;
  }

  private emitElementalBeamSpray(
    origin: THREE.Vector3,
    dirX: number,
    dirY: number,
    dirZ: number,
    length: number,
    beamKind: ElementalBeamKind,
    preset: FighterShaderPreset,
    isClashTip: boolean,
    env = 1.0,
    sizeMul = 1.0,
  ) {
    const kindNum = beamKind === 'fire' ? 0.0 : beamKind === 'water' ? 1.0 : beamKind === 'air' ? 2.0 : 3.0;
    const clashScale = isClashTip ? 0.92 : 1.0;
    const sm = sizeMul * clashScale;
    const puffOpMul = isClashTip ? 0.86 : 0.94;

    if (beamKind === 'fire') {
      // Bold battle-proportioned billowing fireballs erupting directly from the hands
      for (let k = 0; k < 2; k++) {
        const muzzleDist = k * 0.16 + Math.random() * 0.08;
        const spread = (0.05 + Math.random() * 0.10) * sm;
        const ang = Math.random() * Math.PI * 2;
        _scratchPos.set(
          origin.x + dirX * muzzleDist,
          origin.y + dirY * muzzleDist + Math.sin(ang) * spread,
          origin.z + dirZ * muzzleDist + Math.cos(ang) * spread,
        );
        const spd = (14.5 + Math.random() * 4.5) * Math.max(0.55, length / 7.2);
        _scratchVel.set(
          dirX * spd,
          dirY * spd + (Math.random() - 0.35) * 1.15 * sm,
          dirZ * spd + (Math.random() - 0.5) * 0.88 * sm,
        );
        const life = Math.min(0.42, (length / Math.max(8.0, spd)) * 0.95);
        this.spawnVolumetricPuff(
          kindNum,
          _scratchPos,
          _scratchVel,
          Math.max(0.16, life),
          (0.48 + Math.random() * 0.12) * sm,
          (0.46 + Math.random() * 0.12) * sm,
          (1.08 + Math.random() * 0.28) * sm,
          (1.00 + Math.random() * 0.26) * sm,
          (Math.random() - 0.5) * 5.0,
          0.95,
          Math.min(0.94, puffOpMul * Math.max(0.70, env)),
        );
      }
      // Rising fiery embers
      for (let k = 0; k < 2; k++) {
        const t = 0.06 + Math.random() * 0.86;
        const dist = t * length;
        const rCone = (0.10 + t * 0.44) * sm;
        const ang = Math.random() * Math.PI * 2;
        _scratchPos.set(
          origin.x + dirX * dist,
          origin.y + dirY * dist + Math.sin(ang) * rCone,
          origin.z + dirZ * dist + Math.cos(ang) * rCone,
        );
        _scratchVel.set(dirX * (4.5 + Math.random() * 3.5), 1.0 + Math.random() * 1.4, (Math.random() - 0.5) * 0.9);
        this.spawnSparkle('pirena', _scratchPos, _scratchVel, 0.22 + Math.random() * 0.12, preset, 0);
      }
    } else if (beamKind === 'air') {
      // Bold sunlit white-and-blue cumulus vapor stream directly from hands
      for (let k = 0; k < 2; k++) {
        const muzzleDist = k * 0.16 + Math.random() * 0.08;
        const ang = Math.random() * Math.PI * 2;
        const spread = (0.04 + Math.random() * 0.09) * sm;
        _scratchPos.set(
          origin.x + dirX * muzzleDist,
          origin.y + dirY * muzzleDist + Math.sin(ang) * spread,
          origin.z + dirZ * muzzleDist + Math.cos(ang) * spread,
        );
        const spd = (17.0 + Math.random() * 5.0) * Math.max(0.55, length / 7.2);
        _scratchVel.set(
          dirX * spd,
          dirY * spd + (Math.random() - 0.5) * 0.72 * sm,
          dirZ * spd + (Math.random() - 0.5) * 0.62 * sm,
        );
        const life = Math.min(0.38, (length / Math.max(9.0, spd)) * 0.96);
        const baseY = (0.44 + Math.random() * 0.12) * sm;
        const endY = (0.92 + Math.random() * 0.26) * sm;
        this.spawnVolumetricPuff(
          kindNum,
          _scratchPos,
          _scratchVel,
          Math.max(0.15, life),
          baseY * 1.45,
          baseY,
          endY * 1.50,
          endY,
          (Math.random() - 0.5) * 3.8,
          0.12,
          Math.min(0.92, (isClashTip ? 0.80 : 0.90) * Math.max(0.70, env)),
        );
      }
    } else if (beamKind === 'water') {
      // Bold seafoam & churning water puffs hugging the hydro jet + droplets
      for (let k = 0; k < 2; k++) {
        const t = k === 0 ? 0.02 + Math.random() * 0.18 : 0.35 + Math.random() * 0.52;
        const dist = t * length;
        const coneRad = (0.06 + t * 0.30) * sm;
        const ang = Math.random() * Math.PI * 2;
        _scratchPos.set(
          origin.x + dirX * dist,
          origin.y + dirY * dist + Math.sin(ang) * coneRad,
          origin.z + dirZ * dist + Math.cos(ang) * coneRad,
        );
        const spd = (14.5 + Math.random() * 4.5) * Math.max(0.55, length / 7.2);
        _scratchVel.set(
          dirX * spd,
          dirY * spd + Math.sin(ang) * (0.78 + t * 1.15) * sm,
          dirZ * spd + Math.cos(ang) * (0.78 + t * 1.15) * sm,
        );
        this.spawnVolumetricPuff(
          kindNum,
          _scratchPos,
          _scratchVel,
          0.18 + Math.random() * 0.10,
          (0.36 + t * 0.18) * sm,
          (0.34 + t * 0.16) * sm,
          (0.76 + t * 0.36) * sm,
          (0.68 + t * 0.32) * sm,
          (Math.random() - 0.5) * 6.5,
          -1.2,
          Math.min(0.92, puffOpMul * Math.max(0.70, env)),
        );
      }
      // Crisp mist & water spray droplets + end splash burst
      const dropCount = isClashTip ? 2 : 3;
      for (let k = 0; k < dropCount; k++) {
        const t = k === 0 ? 0.92 + Math.random() * 0.08 : 0.18 + Math.random() * 0.78;
        const dist = t * length;
        const coneRad = (0.09 + t * 0.40) * sm;
        const ang = Math.random() * Math.PI * 2;
        _scratchPos.set(
          origin.x + dirX * dist,
          origin.y + dirY * dist + Math.sin(ang) * coneRad,
          origin.z + dirZ * dist + Math.cos(ang) * coneRad,
        );
        _scratchVel.set(
          dirX * (k === 0 ? (isClashTip ? -0.6 : 1.8) : 5.0 + Math.random() * 2.8),
          Math.sin(ang) * (1.2 + Math.random() * 1.4) + 0.45,
          Math.cos(ang) * (1.2 + Math.random() * 1.4),
        );
        this.spawnSparkle('alena', _scratchPos, _scratchVel, 0.22 + Math.random() * 0.12, preset, 0);
      }
    } else if (beamKind === 'earth') {
      // Bold battle-sized brown/gold/emerald earthen dust puffs + tumbling 3D rocks & emerald crystals
      for (let k = 0; k < 2; k++) {
        const muzzleDist = k * 0.16 + Math.random() * 0.08;
        const ang = Math.random() * Math.PI * 2;
        const spread = (0.05 + Math.random() * 0.10) * sm;
        _scratchPos.set(
          origin.x + dirX * muzzleDist,
          origin.y + dirY * muzzleDist + Math.sin(ang) * spread,
          origin.z + dirZ * muzzleDist + Math.cos(ang) * spread,
        );
        const spd = (13.5 + Math.random() * 4.0) * Math.max(0.55, length / 7.2);
        _scratchVel.set(
          dirX * spd,
          dirY * spd + (Math.random() - 0.45) * 1.05 * sm,
          dirZ * spd + (Math.random() - 0.5) * 0.85 * sm,
        );
        const life = Math.min(0.42, (length / Math.max(8.0, spd)) * 0.95);
        this.spawnVolumetricPuff(
          kindNum,
          _scratchPos,
          _scratchVel,
          Math.max(0.16, life),
          (0.46 + Math.random() * 0.12) * sm,
          (0.44 + Math.random() * 0.12) * sm,
          (1.00 + Math.random() * 0.26) * sm,
          (0.92 + Math.random() * 0.24) * sm,
          (Math.random() - 0.5) * 4.4,
          -0.65,
          Math.min(0.92, puffOpMul * Math.max(0.70, env)),
        );
      }
      for (let r = 0; r < 2; r++) {
        const ang = Math.random() * Math.PI * 2;
        const spread = (0.09 + Math.random() * 0.18) * sm;
        _scratchPos.set(
          origin.x + dirX * (0.06 + Math.random() * 0.30),
          origin.y + Math.sin(ang) * spread,
          origin.z + Math.cos(ang) * spread,
        );
        const spd = (15.5 + Math.random() * 5.0) * Math.max(0.55, length / 7.2);
        _scratchVel.set(
          dirX * spd,
          dirY * spd + Math.sin(ang) * 1.25 * sm + 0.45,
          dirZ * spd + Math.cos(ang) * 1.25 * sm,
        );
        this.spawnRockShard(_scratchPos, _scratchVel, (0.76 + Math.random() * 0.48) * sm);
      }
    }
  }

  public spawnPlume(
    fighterId: FighterId,
    pos: THREE.Vector3,
    baseRadius = 0.85,
    maxHeight = 1.15,
    life = 0.56,
    delay = 0,
  ) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    for (let i = 0; i < this.plumes.length; i++) {
      const p = this.plumes[i];
      if (!p.active) {
        p.active = true;
        p.delay = delay;
        p.age = 0;
        p.life = life;
        p.baseRadius = baseRadius;
        p.maxHeight = maxHeight;
        p.spinSpeed = preset.mode === 0 || preset.mode === 3 || preset.mode === 1 ? 6.8 : 4.2;
        p.mesh.position.set(pos.x, groundHeightAt(pos.x, pos.z), pos.z);
        p.mesh.scale.set(baseRadius, 0.1, baseRadius);
        applyPresetToMaterial(p.mesh.material, preset, 1.35);
        p.mesh.material.uniforms.uOpacity.value = 0.66;
        p.mesh.visible = delay <= 0;
        return;
      }
    }
  }

  public emitChargeGlow(fighterId: FighterId, pos: THREE.Vector3, chargeProgress: number, isUltimate = false) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    const baseScale = (0.38 + chargeProgress * 1.15) * (isUltimate ? 1.38 : 1.0);
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) {
        o.active = true;
        o.age = 0;
        o.life = 0.085;
        o.scale = baseScale * 0.85;
        o.growEnd = baseScale * 1.18;
        o.mesh.position.copy(pos);
        applyPresetToMaterial(o.mesh.material, preset, 1.35);
        o.mesh.material.uniforms.uOpacity.value = 0.68;
        o.coreMesh.material.color.setHex(preset.core);
        o.coreMesh.material.opacity = 0.62;
        o.mesh.visible = true;
        break;
      }
    }

    if (Math.random() < 0.72) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const radius = 0.65 + Math.random() * 0.45;
      _scratchOffset.set(
        Math.cos(theta) * Math.cos(phi) * radius,
        Math.sin(phi) * radius * 0.75,
        Math.sin(theta) * Math.cos(phi) * radius,
      );
      _scratchPos.copy(pos).add(_scratchOffset);
      _scratchInwardVel.copy(_scratchOffset).multiplyScalar(-3.2);
      this.spawnSparkle(fighterId, _scratchPos, _scratchInwardVel, 0.24);
    }
  }

  public spawnImpactPulse(fighterId: FighterId, pos: THREE.Vector3, isUltimate = false) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];

    for (let i = 0; i < this.impactToruses.length; i++) {
      const tRing = this.impactToruses[i];
      if (!tRing.active) {
        tRing.active = true;
        tRing.age = 0;
        tRing.life = isUltimate ? 0.42 : 0.32;
        tRing.maxScale = isUltimate ? 4.4 : 2.55;
        tRing.mesh.position.copy(pos);
        tRing.mesh.rotation.set(
          (Math.random() - 0.5) * 1.1,
          Math.random() * Math.PI,
          (Math.random() - 0.5) * 0.9,
        );
        tRing.spinVel.set(2.4, 3.6, -2.8);
        tRing.mesh.scale.setScalar(0.28);
        applyPresetToMaterial(tRing.mesh.material, preset, 1.45);
        tRing.mesh.material.uniforms.uOpacity.value = 0.68;
        tRing.mesh.visible = true;
        break;
      }
    }

    for (let i = 0; i < this.impactPulses.length; i++) {
      const pulse = this.impactPulses[i];
      if (!pulse.active) {
        pulse.active = true;
        pulse.age = 0;
        pulse.life = isUltimate ? 0.36 : 0.26;
        pulse.maxScale = isUltimate ? 3.5 : 1.95;
        pulse.mesh.position.copy(pos);
        pulse.mesh.scale.setScalar(0.24);
        applyPresetToMaterial(pulse.mesh.material, preset, 1.55);
        pulse.mesh.material.uniforms.uOpacity.value = 0.56;
        pulse.mesh.visible = true;
        break;
      }
    }

    const moteCount = isUltimate ? 14 : 8;
    for (let k = 0; k < moteCount; k++) {
      const ang = (k / moteCount) * Math.PI * 2;
      const spd = (isUltimate ? 4.4 : 3.0) + Math.random() * 2.4;
      _scratchVel.set(Math.cos(ang) * spd, (Math.random() - 0.25) * 3.2, Math.sin(ang) * spd);
      this.spawnSparkle(fighterId, pos, _scratchVel, 0.34 + Math.random() * 0.2);
    }
  }

  public emitProjectileTrail(fighterId: FighterId, pos: THREE.Vector3, dirX: number, isSuper: boolean) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];

    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) {
        o.active = true;
        o.age = 0;
        o.life = 0.085;
        o.scale = isSuper ? 1.42 : 1.05;
        o.growEnd = o.scale * 0.65;
        o.mesh.position.copy(pos);
        applyPresetToMaterial(o.mesh.material, preset, 1.45);
        o.mesh.material.uniforms.uOpacity.value = 0.70;
        o.coreMesh.material.color.setHex(preset.core);
        o.coreMesh.material.opacity = 0.62;
        o.mesh.visible = true;
        break;
      }
    }

    for (let i = 0; i < this.ribbons.length; i++) {
      const r = this.ribbons[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.life = isSuper ? 0.46 : 0.36;
        r.mesh.position.copy(pos);
        r.mesh.position.x -= dirX * 0.22;
        r.mesh.position.y += (Math.random() - 0.5) * 0.14;
        r.mesh.position.z += (Math.random() - 0.5) * 0.15;
        r.mesh.rotation.set(
          (Math.random() - 0.5) * 0.45,
          dirX > 0 ? 0 : Math.PI,
          (Math.random() - 0.5) * 0.35,
        );
        r.vel.set(
          -dirX * (isSuper ? 1.9 : 1.3),
          (preset.mode === 0 ? 1.35 : preset.mode === 1 ? -0.35 : 0) + (Math.random() - 0.2) * 0.85,
          (Math.random() - 0.5) * 0.65,
        );
        r.rotVel.set(0, 0, (Math.random() - 0.5) * 3.4);
        r.scaleStart = isSuper ? 1.5 : 1.18;
        r.scaleEnd = 0.22;
        applyPresetToMaterial(r.mesh.material, preset, 1.15);
        r.mesh.material.uniforms.uOpacity.value = 0.68;
        r.mesh.visible = true;
        break;
      }
    }

    _scratchPos.set(
      pos.x + (Math.random() - 0.5) * 0.36,
      pos.y + (Math.random() - 0.5) * 0.36,
      pos.z + (Math.random() - 0.5) * 0.36,
    );
    _scratchVel.set(
      -dirX * (0.8 + Math.random() * 1.6),
      (preset.mode === 0 ? 1.45 : preset.mode === 1 ? 0.6 : 0.45) + Math.random() * 0.9,
      (Math.random() - 0.5) * 1.2,
    );
    this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.34 + Math.random() * 0.22);
  }

  public spawnSlashArc(fighterId: FighterId, pos: THREE.Vector3, yaw: number, isSuper: boolean) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    let spawned = 0;
    for (let i = 0; i < this.slashes.length && spawned < 2; i++) {
      const s = this.slashes[i];
      if (!s.active) {
        s.active = true;
        s.age = 0;
        s.life = isSuper ? 0.44 : 0.34;
        const isSecond = spawned === 1;
        s.mesh.position.set(pos.x, pos.y + (isSecond ? 1.12 : 1.26), pos.z);
        s.mesh.rotation.set(isSecond ? -0.32 : 0.36, yaw, isSecond ? 0.5 : -0.4);
        s.rotVel = isSecond ? -6.8 : 7.4;
        s.mesh.scale.setScalar(isSuper ? (isSecond ? 1.38 : 1.54) : isSecond ? 1.06 : 1.18);
        applyPresetToMaterial(s.mesh.material, preset, 1.15);
        s.mesh.material.uniforms.uOpacity.value = isSecond ? 0.66 : 0.72;
        s.mesh.visible = true;
        spawned++;
      }
    }
  }

  public spawnStrikeEruptions(fighterId: FighterId, actorPos: THREE.Vector3, dirX: number, isSuper: boolean) {
    const count = isSuper ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const x = actorPos.x + dirX * (0.95 + i * 0.72);
      const z = (Math.random() - 0.5) * 0.28;
      _scratchPos.set(x, 0, z);
      this.spawnPlume(
        fighterId,
        _scratchPos,
        isSuper ? 0.85 : 0.68,
        (isSuper ? 1.18 : 0.92) + i * 0.14,
        0.52,
        i * 0.055,
      );
    }
  }

  public syncBeamOrigin(fighterId: FighterId, origin: THREE.Vector3) {
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      if (b.active && b.fighterId === fighterId) {
        b.group.position.copy(origin);
      }
    }
  }

  public spawnBeam(fighterId: FighterId, origin: THREE.Vector3, dirX: number, length: number, isSuper: boolean) {
    const { preset, darkLevel, hasLightning, isClearWater, beamKind } = getBeamPreset(fighterId);
    const isDarkBeam = darkLevel >= 0.5;
    const isTorrent = beamKind !== 'standard';
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      if (!b.active) {
        b.active = true;
        b.fighterId = fighterId;
        b.age = 0;
        b.life = isSuper ? 0.64 : 0.54;
        b.dirX = dirX;
        b.length = length;
        b.sizeMul = isSuper ? 1.38 : 1.18;
        b.darkLevel = darkLevel;
        b.isClearWater = isClearWater;
        b.beamKind = beamKind;
        b.sprayPreset = preset;
        b.hasLightning = hasLightning;
        b.lightningTimer = 0;
        b.sprayTimer = 0;
        b.group.position.copy(origin);
        b.group.rotation.set(0, dirX > 0 ? 0 : Math.PI, 0);
        b.group.scale.setScalar(1);
        b.bodyGroup.scale.set(length / 8.2, b.sizeMul, b.sizeMul);
        b.gemGroup.scale.setScalar(isSuper ? 1.18 : 1.06);
        b.gemGroup.rotation.set(0, 0, 0);
        b.tipRing.scale.setScalar(0.9);
        this.applyBeamKindLayout(b, beamKind, false);

        b.gemCoreMat.color.setHex(preset.glow);
        b.gemCoreMat.emissive.setHex(preset.glow);
        b.circleOuterMat.color.setHex(beamKind === 'fire' ? 0xf97316 : beamKind === 'air' ? 0x38bdf8 : preset.glow);
        b.circleInnerMat.color.setHex(
          isDarkBeam || isTorrent || fighterId === 'cassiopea' ? preset.core : preset.rim,
        );
        b.circleOuterMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
        b.circleInnerMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;

        applyPresetToMaterial(b.materials[0], preset, 0.55, darkLevel);
        b.materials[0].uniforms.uShimmerSpeed.value = preset.shimmerSpeed * 1.5;
        b.materials[0].uniforms.uSparkleIntensity.value = preset.sparkleIntensity * 1.15;

        applyPresetToMaterial(b.materials[1], preset, 1.35, darkLevel);
        b.materials[1].uniforms.uWiggleFreq.value = 16.0;

        applyPresetToMaterial(b.materials[2], preset, -1.35, darkLevel);
        b.materials[2].uniforms.uWiggleFreq.value = 14.0;

        applyPresetToMaterial(b.materials[3], preset, 1.1, darkLevel);

        applyPresetToMaterial(b.materials[4], preset, beamKind === 'fire' ? 1.45 : 1.25, darkLevel);
        b.materials[4].uniforms.uShimmerSpeed.value = preset.shimmerSpeed * 1.3;
        b.materials[4].uniforms.uSparkleIntensity.value = preset.sparkleIntensity * 1.3;
        if (beamKind === 'water' || beamKind === 'earth') {
          b.materials[4].blending = THREE.NormalBlending;
        }

        applyPresetToMaterial(b.materials[5], preset, beamKind === 'fire' ? 1.95 : 1.75, darkLevel);
        b.materials[5].uniforms.uShimmerSpeed.value = preset.shimmerSpeed * 1.05;

        applyPresetToMaterial(b.materials[6], preset, 1.1, darkLevel);
        if (beamKind === 'air') {
          (b.materials[6].uniforms.uColorCore.value as THREE.Color).setHex(0xffffff);
          (b.materials[6].uniforms.uColorGlow.value as THREE.Color).setHex(0x38bdf8);
          (b.materials[6].uniforms.uColorRim.value as THREE.Color).setHex(0x1d4ed8);
        } else if (beamKind === 'fire') {
          (b.materials[6].uniforms.uColorCore.value as THREE.Color).setHex(0xfff9c4);
          (b.materials[6].uniforms.uColorGlow.value as THREE.Color).setHex(0xff5e0e);
          (b.materials[6].uniforms.uColorRim.value as THREE.Color).setHex(0xdc2626);
        }
        applyPresetToMaterial(b.materials[7], preset, 1.5, darkLevel);
        if (beamKind === 'water') {
          (b.materials[7].uniforms.uColorCore.value as THREE.Color).setHex(0xffffff);
          (b.materials[7].uniforms.uColorGlow.value as THREE.Color).setHex(0x5eead4);
          (b.materials[7].uniforms.uColorRim.value as THREE.Color).setHex(0x06b6d4);
        }

        const initOp = darkLevel >= 0.9 ? 0.86 : isDarkBeam ? 0.78 : beamKind === 'water' ? 0.92 : isTorrent ? 0.86 : 0.56;
        for (let m = 0; m < b.materials.length; m++) {
          b.materials[m].uniforms.uOpacity.value = initOp;
        }
        if (isTorrent) {
          b.materials[0].uniforms.uOpacity.value = 0.74;
          b.materials[4].uniforms.uOpacity.value = beamKind === 'water' ? 0.94 : 0.92;
          b.materials[5].uniforms.uOpacity.value = 0.42;
          b.materials[6].uniforms.uOpacity.value = 0.95;
          b.materials[7].uniforms.uOpacity.value = beamKind === 'water' ? 0.95 : 0;
        }
        for (let k = 0; k < b.lightningLines.length; k++) {
          b.lightningLines[k].visible = hasLightning;
        }
        if (hasLightning) {
          this.updateBeamLightning(b, 0.1, 1.0);
        }
        b.group.visible = true;
        break;
      }
    }

    if (isTorrent) {
      // Pre-seed staggered volumetric puffs along the beam path so frame 1 forms a clear battle stream
      const sm = isSuper ? 1.38 : 1.18;
      const kindNum = beamKind === 'fire' ? 0.0 : beamKind === 'water' ? 1.0 : beamKind === 'air' ? 2.0 : 3.0;
      const seedCount = beamKind === 'air' ? 16 : beamKind === 'fire' ? 14 : beamKind === 'earth' ? 12 : 10;
      for (let s = 0; s < seedCount; s++) {
        const t = (s / (seedCount - 1)) * 0.78;
        const dist = t * length;
        const ang = Math.random() * Math.PI * 2;
        const coneRad = (0.06 + t * (beamKind === 'fire' ? 0.28 : beamKind === 'air' ? 0.20 : 0.24)) * sm;
        _scratchPos.set(
          origin.x + dirX * dist,
          origin.y + Math.sin(ang) * coneRad,
          origin.z + Math.cos(ang) * coneRad,
        );
        const spd = beamKind === 'air' ? 17.5 + Math.random() * 4.5 : beamKind === 'fire' ? 14.5 + Math.random() * 4.0 : 14.0 + Math.random() * 4.0;
        _scratchVel.set(
          dirX * spd,
          (Math.random() - 0.5) * (beamKind === 'air' ? 0.65 : 0.95) * sm,
          (Math.random() - 0.5) * 0.72 * sm,
        );
        const remainRatio = Math.max(0.28, 1.0 - t * 0.85);
        const life = (0.34 + Math.random() * 0.08) * remainRatio;
        if (beamKind === 'air') {
          const sy0 = (0.44 + t * 0.30) * sm;
          const sy1 = (0.92 + t * 0.26) * sm;
          this.spawnVolumetricPuff(kindNum, _scratchPos, _scratchVel, life, sy0 * 1.45, sy0, sy1 * 1.50, sy1, (Math.random() - 0.5) * 3.5, 0.12, 0.90);
        } else if (beamKind === 'fire') {
          const s0 = (0.48 + t * 0.48) * sm;
          const s1 = (1.08 + t * 0.30) * sm;
          this.spawnVolumetricPuff(kindNum, _scratchPos, _scratchVel, life, s0, s0 * 0.95, s1, s1 * 0.92, (Math.random() - 0.5) * 4.8, 0.95, 0.92);
        } else if (beamKind === 'water') {
          const s0 = (0.36 + t * 0.26) * sm;
          const s1 = (0.76 + t * 0.32) * sm;
          this.spawnVolumetricPuff(kindNum, _scratchPos, _scratchVel, life, s0, s0 * 0.88, s1, s1 * 0.86, (Math.random() - 0.5) * 6.0, -1.2, 0.90);
        } else {
          const s0 = (0.46 + t * 0.34) * sm;
          const s1 = (1.00 + t * 0.28) * sm;
          this.spawnVolumetricPuff(kindNum, _scratchPos, _scratchVel, life, s0, s0 * 0.94, s1, s1 * 0.90, (Math.random() - 0.5) * 4.2, -0.65, 0.92);
        }
      }
      if (beamKind === 'earth') {
        for (let r = 0; r < 8; r++) {
          const t = 0.06 + (r / 7) * 0.62;
          const ang = Math.random() * Math.PI * 2;
          const spread = (0.09 + t * 0.24) * sm;
          _scratchPos.set(
            origin.x + dirX * (t * length),
            origin.y + Math.sin(ang) * spread,
            origin.z + Math.cos(ang) * spread,
          );
          _scratchVel.set(dirX * (16.0 + Math.random() * 4.5), Math.sin(ang) * 1.2 * sm + 0.45, Math.cos(ang) * 1.2 * sm);
          this.spawnRockShard(_scratchPos, _scratchVel, (0.76 + Math.random() * 0.48) * sm);
        }
      }
      if (beamKind === 'water' || beamKind === 'fire') {
        const sparkCount = beamKind === 'water' ? 12 : 8;
        for (let sp = 0; sp < sparkCount; sp++) {
          const t = 0.15 + Math.random() * 0.84;
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.14 + t * 0.52;
          _scratchPos.set(
            origin.x + dirX * (t * length),
            origin.y + Math.sin(ang) * rad,
            origin.z + Math.cos(ang) * rad,
          );
          _scratchVel.set(dirX * (3.8 + Math.random() * 3.0), Math.sin(ang) * 2.4 + 0.9, Math.cos(ang) * 2.4);
          this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.28 + Math.random() * 0.18, preset, 0);
        }
      }
    } else {
      for (let step = 0; step < 8; step++) {
        const dist = (step / 7) * length * 0.92;
        _scratchPos.set(
          origin.x + dirX * dist + (Math.random() - 0.5) * 0.35,
          origin.y + (Math.random() - 0.5) * 0.42,
          origin.z + (Math.random() - 0.5) * 0.42,
        );
        _scratchVel.set(
          dirX * (1.6 + Math.random() * 2.2),
          (preset.mode === 0 ? 0.85 : 0) + (Math.random() - 0.2) * 1.4,
          (Math.random() - 0.5) * 1.3,
        );
        this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.42 + Math.random() * 0.25, preset, darkLevel);
      }
    }
  }

  public startClashBeams(fighterA: FighterId, fighterB: FighterId) {
    for (let i = 0; i < this.beams.length; i++) {
      this.beams[i].active = false;
      this.beams[i].fighterId = null;
      this.beams[i].isClearWater = false;
      this.beams[i].beamKind = 'standard';
      this.beams[i].hasLightning = false;
      this.beams[i].group.visible = false;
      this.beams[i].waterJetMesh.visible = false;
      this.beams[i].waterMistMesh.visible = false;
      this.beams[i].muzzleOrbMesh.visible = false;
      this.beams[i].tipSplashMesh.visible = false;
    }

    const cfgA = getBeamPreset(fighterA);
    const cfgB = getBeamPreset(fighterB);

    const setupBeam = (b: ActiveShaderBeam, cfg: ReturnType<typeof getBeamPreset>, fId: FighterId) => {
      const { preset, darkLevel, hasLightning, isClearWater, beamKind } = cfg;
      const isDarkBeam = darkLevel >= 0.5;
      const isTorrent = beamKind !== 'standard';
      b.darkLevel = darkLevel;
      b.isClearWater = isClearWater;
      b.beamKind = beamKind;
      b.sprayPreset = preset;
      b.hasLightning = hasLightning;
      b.lightningTimer = 0;
      b.sprayTimer = 0;
      b.group.scale.setScalar(1);
      b.gemGroup.scale.setScalar(0.95);
      b.gemGroup.rotation.set(0, 0, 0);
      this.applyBeamKindLayout(b, beamKind, true);
      b.gemCoreMat.color.setHex(preset.glow);
      b.gemCoreMat.emissive.setHex(preset.glow);
      b.circleOuterMat.color.setHex(beamKind === 'fire' ? 0xf97316 : beamKind === 'air' ? 0x38bdf8 : preset.glow);
      b.circleInnerMat.color.setHex(isDarkBeam || isTorrent || fId === 'cassiopea' ? preset.core : preset.rim);
      b.circleOuterMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
      b.circleInnerMat.blending = isDarkBeam ? THREE.NormalBlending : THREE.AdditiveBlending;
      b.circleOuterMat.opacity = 0.82;
      b.circleInnerMat.opacity = 0.72;

      applyPresetToMaterial(b.materials[0], preset, 0.45, darkLevel);
      b.materials[0].uniforms.uShimmerSpeed.value = preset.shimmerSpeed * 1.75;
      b.materials[0].uniforms.uSparkleIntensity.value = preset.sparkleIntensity * 0.95;
      applyPresetToMaterial(b.materials[1], preset, 1.35, darkLevel);
      b.materials[1].uniforms.uWiggleFreq.value = 18.0;
      applyPresetToMaterial(b.materials[2], preset, -1.35, darkLevel);
      b.materials[2].uniforms.uWiggleFreq.value = 15.0;
      applyPresetToMaterial(b.materials[3], preset, 1.0, darkLevel);
      applyPresetToMaterial(b.materials[4], preset, beamKind === 'fire' ? 1.45 : 1.25, darkLevel);
      b.materials[4].uniforms.uShimmerSpeed.value = preset.shimmerSpeed * 1.35;
      if (beamKind === 'water' || beamKind === 'earth') {
        b.materials[4].blending = THREE.NormalBlending;
      }
      applyPresetToMaterial(b.materials[5], preset, beamKind === 'fire' ? 1.95 : 1.75, darkLevel);
      applyPresetToMaterial(b.materials[6], preset, 1.1, darkLevel);
      if (beamKind === 'air') {
        (b.materials[6].uniforms.uColorCore.value as THREE.Color).setHex(0xffffff);
        (b.materials[6].uniforms.uColorGlow.value as THREE.Color).setHex(0x38bdf8);
        (b.materials[6].uniforms.uColorRim.value as THREE.Color).setHex(0x1d4ed8);
      } else if (beamKind === 'fire') {
        (b.materials[6].uniforms.uColorCore.value as THREE.Color).setHex(0xfff9c4);
        (b.materials[6].uniforms.uColorGlow.value as THREE.Color).setHex(0xff5e0e);
        (b.materials[6].uniforms.uColorRim.value as THREE.Color).setHex(0xdc2626);
      }
      applyPresetToMaterial(b.materials[7], preset, 1.4, darkLevel);

      const initOp = darkLevel >= 0.9 ? 0.86 : isDarkBeam ? 0.78 : beamKind === 'water' ? 0.92 : isTorrent ? 0.86 : 0.56;
      for (let m = 0; m < b.materials.length; m++) {
        b.materials[m].uniforms.uOpacity.value = initOp;
      }
      if (isTorrent) {
        b.materials[0].uniforms.uOpacity.value = 0.74;
        b.materials[4].uniforms.uOpacity.value = beamKind === 'water' ? 0.94 : 0.92;
        b.materials[5].uniforms.uOpacity.value = 0.40;
        b.materials[6].uniforms.uOpacity.value = 0.95;
        b.materials[7].uniforms.uOpacity.value = 0;
      }
      for (let k = 0; k < b.lightningLines.length; k++) {
        b.lightningLines[k].visible = hasLightning;
      }
      if (hasLightning) {
        this.updateBeamLightning(b, 0.1, 1.0);
      }
      b.active = true;
      b.group.visible = true;
    };

    setupBeam(this.clashBeamA, cfgA, fighterA);
    setupBeam(this.clashBeamB, cfgB, fighterB);

    applyPresetToMaterial(this.clashCoreMesh.material, cfgA.preset, 1.2);
    (this.clashCoreMesh.material.uniforms.uColorRim.value as THREE.Color).setHex(cfgB.preset.glow);
    this.clashCoreMesh.material.uniforms.uOpacity.value = 0.56;
    this.clashCoreMesh.visible = true;

    applyPresetToMaterial(this.clashRingMesh.material, cfgB.preset, 1.4);
    (this.clashRingMesh.material.uniforms.uColorCore.value as THREE.Color).setHex(0xffffff);
    this.clashRingMesh.material.uniforms.uOpacity.value = 0.54;
    this.clashRingMesh.visible = true;

    this.clashActive = true;
  }

  public updateClashBeams(
    originA: THREE.Vector3,
    originB: THREE.Vector3,
    balance: number,
    elapsed: number,
    dt: number,
  ): THREE.Vector3 {
    const clamped = THREE.MathUtils.clamp(balance, 0.06, 0.94);
    this._clashPoint.lerpVectors(originA, originB, clamped);

    if (!this.clashActive) return this._clashPoint;

    const aScaleBase =
      clamped >= 0.5
        ? THREE.MathUtils.lerp(1.12, 1.78, (clamped - 0.5) * 2)
        : THREE.MathUtils.lerp(0.62, 1.12, clamped * 2);
    const bScaleBase =
      clamped <= 0.5
        ? THREE.MathUtils.lerp(1.12, 1.78, (0.5 - clamped) * 2)
        : THREE.MathUtils.lerp(0.62, 1.12, (1 - clamped) * 2);

    const pulseA = 1 + Math.sin(elapsed * 32) * 0.06;
    const pulseB = 1 + Math.cos(elapsed * 30) * 0.06;
    const aThick = aScaleBase * pulseA;
    const bThick = bScaleBase * pulseB;

    const dxA = this._clashPoint.x - originA.x;
    const dyA = this._clashPoint.y - originA.y;
    const dzA = this._clashPoint.z - originA.z;
    const distA = Math.max(0.25, Math.hypot(dxA, dyA, dzA));

    const dxB = this._clashPoint.x - originB.x;
    const dyB = this._clashPoint.y - originB.y;
    const dzB = this._clashPoint.z - originB.z;
    const distB = Math.max(0.25, Math.hypot(dxB, dyB, dzB));

    this.clashBeamA.group.position.copy(originA);
    this.clashBeamA.group.rotation.y = Math.atan2(-dzA, dxA);
    this.clashBeamA.group.rotation.z = Math.atan2(dyA, Math.max(0.001, Math.hypot(dxA, dzA)));
    this.clashBeamA.bodyGroup.scale.set(distA / 8.2, aThick, aThick);
    this.clashBeamA.gemGroup.scale.setScalar(THREE.MathUtils.clamp(0.96 + clamped * 0.42, 0.84, 1.36));
    this.clashBeamA.circleOuterMat.opacity = 0;
    this.clashBeamA.circleInnerMat.opacity = 0;
    this.clashBeamA.helix1.rotation.x += dt * (8 + clamped * 12);
    this.clashBeamA.helix2.rotation.x -= dt * (7 + clamped * 10);
    this.clashBeamA.muzzleOrbMesh.rotation.y += dt * 7.5;
    const aTorrent = this.clashBeamA.beamKind !== 'standard';
    if (aTorrent) {
      this.clashBeamA.waterJetMesh.rotation.x += dt * (6 + clamped * 8);
      this.clashBeamA.waterMistMesh.rotation.x -= dt * (4 + clamped * 5);
    }

    this.clashBeamB.group.position.copy(originB);
    this.clashBeamB.group.rotation.y = Math.atan2(-dzB, dxB);
    this.clashBeamB.group.rotation.z = Math.atan2(dyB, Math.max(0.001, Math.hypot(dxB, dzB)));
    this.clashBeamB.bodyGroup.scale.set(distB / 8.2, bThick, bThick);
    this.clashBeamB.gemGroup.scale.setScalar(THREE.MathUtils.clamp(0.96 + (1 - clamped) * 0.42, 0.84, 1.36));
    this.clashBeamB.circleOuterMat.opacity = 0;
    this.clashBeamB.circleInnerMat.opacity = 0;
    this.clashBeamB.helix1.rotation.x += dt * (8 + (1 - clamped) * 12);
    this.clashBeamB.helix2.rotation.x -= dt * (7 + (1 - clamped) * 10);
    this.clashBeamB.muzzleOrbMesh.rotation.y += dt * 7.5;
    const bTorrent = this.clashBeamB.beamKind !== 'standard';
    if (bTorrent) {
      this.clashBeamB.waterJetMesh.rotation.x += dt * (6 + (1 - clamped) * 8);
      this.clashBeamB.waterMistMesh.rotation.x -= dt * (4 + (1 - clamped) * 5);
    }

    const aMaxOp = this.clashBeamA.darkLevel >= 0.9 ? 0.86 : this.clashBeamA.darkLevel >= 0.5 ? 0.78 : this.clashBeamA.beamKind === 'water' ? 0.92 : aTorrent ? 0.88 : 0.56;
    const bMaxOp = this.clashBeamB.darkLevel >= 0.9 ? 0.86 : this.clashBeamB.darkLevel >= 0.5 ? 0.78 : this.clashBeamB.beamKind === 'water' ? 0.92 : bTorrent ? 0.88 : 0.56;
    const aOp = clamped < 0.42 ? THREE.MathUtils.lerp(aMaxOp * 0.52, aMaxOp, clamped / 0.42) : aMaxOp;
    const bOp = clamped > 0.58 ? THREE.MathUtils.lerp(bMaxOp * 0.52, bMaxOp, (1 - clamped) / 0.42) : bMaxOp;
    for (let m = 0; m < this.clashBeamA.materials.length; m++) {
      this.clashBeamA.materials[m].uniforms.uOpacity.value = aOp;
      this.clashBeamB.materials[m].uniforms.uOpacity.value = bOp;
    }
    if (aTorrent) {
      this.clashBeamA.materials[0].uniforms.uOpacity.value = Math.min(0.78, aOp * 0.82);
      this.clashBeamA.materials[4].uniforms.uOpacity.value = Math.min(0.95, aOp * 1.08);
      this.clashBeamA.materials[5].uniforms.uOpacity.value = Math.min(0.44, aOp * 0.42);
      this.clashBeamA.materials[6].uniforms.uOpacity.value = 0.95;
      this.clashBeamA.materials[7].uniforms.uOpacity.value = 0;
      this.clashBeamA.sprayTimer += dt;
      if (this.clashBeamA.sprayTimer >= 0.024) {
        this.clashBeamA.sprayTimer = 0;
        this.emitElementalBeamSpray(
          originA,
          dxA / distA,
          dyA / distA,
          dzA / distA,
          distA,
          this.clashBeamA.beamKind,
          this.clashBeamA.sprayPreset,
          true,
          THREE.MathUtils.clamp(0.58 + clamped * 0.62, 0.58, 1.08),
          Math.max(0.74, Math.min(1.62, aThick)),
        );
      }
    }
    if (bTorrent) {
      this.clashBeamB.materials[0].uniforms.uOpacity.value = Math.min(0.78, bOp * 0.82);
      this.clashBeamB.materials[4].uniforms.uOpacity.value = Math.min(0.95, bOp * 1.08);
      this.clashBeamB.materials[5].uniforms.uOpacity.value = Math.min(0.44, bOp * 0.42);
      this.clashBeamB.materials[6].uniforms.uOpacity.value = 0.95;
      this.clashBeamB.materials[7].uniforms.uOpacity.value = 0;
      this.clashBeamB.sprayTimer += dt;
      if (this.clashBeamB.sprayTimer >= 0.024) {
        this.clashBeamB.sprayTimer = 0;
        this.emitElementalBeamSpray(
          originB,
          dxB / distB,
          dyB / distB,
          dzB / distB,
          distB,
          this.clashBeamB.beamKind,
          this.clashBeamB.sprayPreset,
          true,
          THREE.MathUtils.clamp(0.58 + (1 - clamped) * 0.62, 0.58, 1.08),
          Math.max(0.74, Math.min(1.62, bThick)),
        );
      }
    }
    if (this.clashBeamA.hasLightning) {
      this.updateBeamLightning(this.clashBeamA, dt, 1.0);
    }
    if (this.clashBeamB.hasLightning) {
      this.updateBeamLightning(this.clashBeamB, dt, 1.0);
    }

    const intensity = 0.98 + Math.abs(clamped - 0.5) * 0.95 + Math.sin(elapsed * 38) * 0.08;
    this.clashCoreMesh.position.copy(this._clashPoint);
    this.clashCoreMesh.scale.setScalar(intensity);
    this.clashCoreMesh.rotation.y += dt * 11;
    this.clashCoreMesh.rotation.z += dt * 7;

    this.clashRingMesh.position.copy(this._clashPoint);
    this.clashRingMesh.scale.setScalar(intensity * 1.15);
    this.clashRingMesh.rotation.y = Math.PI / 2;
    this.clashRingMesh.rotation.z += dt * 14;
    this.clashRingMesh.rotation.x = Math.sin(elapsed * 12) * 0.4;

    return this._clashPoint;
  }

  public stopClashBeams() {
    this.clashActive = false;
    this.clashBeamA.active = false;
    this.clashBeamA.isClearWater = false;
    this.clashBeamA.beamKind = 'standard';
    this.clashBeamA.hasLightning = false;
    this.clashBeamA.group.visible = false;
    this.clashBeamA.waterJetMesh.visible = false;
    this.clashBeamA.waterMistMesh.visible = false;
    this.clashBeamA.muzzleOrbMesh.visible = false;
    this.clashBeamA.tipSplashMesh.visible = false;
    for (let k = 0; k < this.clashBeamA.lightningLines.length; k++) {
      this.clashBeamA.lightningLines[k].visible = false;
    }
    this.clashBeamB.active = false;
    this.clashBeamB.isClearWater = false;
    this.clashBeamB.beamKind = 'standard';
    this.clashBeamB.hasLightning = false;
    this.clashBeamB.group.visible = false;
    this.clashBeamB.waterJetMesh.visible = false;
    this.clashBeamB.waterMistMesh.visible = false;
    this.clashBeamB.muzzleOrbMesh.visible = false;
    this.clashBeamB.tipSplashMesh.visible = false;
    for (let k = 0; k < this.clashBeamB.lightningLines.length; k++) {
      this.clashBeamB.lightningLines[k].visible = false;
    }
    this.clashCoreMesh.visible = false;
    this.clashRingMesh.visible = false;
  }

  public spawnOutburst(fighterId: FighterId, center: THREE.Vector3, radius: number) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (!ring.active) {
        ring.active = true;
        ring.age = 0;
        ring.life = 0.6;
        ring.maxRadius = radius;
        const gy = groundHeightAt(center.x, center.z);
        ring.mesh.position.set(center.x, gy + 0.08, center.z);
        ring.mesh.scale.set(0.2, 1, 0.2);
        applyPresetToMaterial(ring.mesh.material, preset, 1.0);
        ring.mesh.material.uniforms.uMaskMode.value = 0.0;
        ring.mesh.material.uniforms.uOpacity.value = 0.68;
        ring.mesh.visible = true;
        break;
      }
    }

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (!ring.active) {
        ring.active = true;
        ring.age = -0.08;
        ring.life = 0.54;
        ring.maxRadius = radius * 0.78;
        const gy = groundHeightAt(center.x, center.z);
        ring.mesh.position.set(center.x, gy + 0.16, center.z);
        ring.mesh.scale.set(0.15, 1, 0.15);
        applyPresetToMaterial(ring.mesh.material, preset, 1.2);
        ring.mesh.material.uniforms.uMaskMode.value = 0.0;
        ring.mesh.material.uniforms.uOpacity.value = 0.62;
        ring.mesh.visible = true;
        break;
      }
    }

    this.spawnPlume(fighterId, center, radius * 0.36, 1.45, 0.62, 0);

    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const spd = 2.6 + Math.random() * 2.5;
      _scratchPos.set(center.x, groundHeightAt(center.x, center.z) + 0.65, center.z);
      _scratchVel.set(Math.cos(ang) * spd, 0.9 + Math.random() * 1.8, Math.sin(ang) * spd);
      this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.46 + Math.random() * 0.26);
    }
  }

  public spawnAuraMote(fighterId: FighterId, center: THREE.Vector3) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.42 + Math.random() * 0.35;
    _scratchPos.set(center.x + Math.cos(ang) * rad, center.y + 0.35 + Math.random() * 1.25, center.z + Math.sin(ang) * rad);
    _scratchVel.set(Math.cos(ang) * 0.35, 1.25 + Math.random() * 0.85, Math.sin(ang) * 0.35);
    this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.48 + Math.random() * 0.22);
    void preset;
  }

  public spawnFloatingComboMotes(fighterId: FighterId, impactPos: THREE.Vector3, comboCount: number) {
    const moteCount = Math.min(14, 7 + Math.floor(Math.max(0, comboCount - 5) * 1.2));
    for (let m = 0; m < moteCount; m++) {
      const ang = (m / moteCount) * Math.PI * 2 + Math.random() * 0.35;
      const rad = 0.25 + Math.random() * 0.45;
      _scratchPos.set(
        impactPos.x + Math.cos(ang) * rad,
        impactPos.y - 0.15 + Math.random() * 0.65,
        impactPos.z + Math.sin(ang) * rad,
      );
      _scratchVel.set(
        Math.cos(ang) * (0.9 + Math.random() * 1.3),
        1.15 + Math.random() * 1.45,
        Math.sin(ang) * (0.9 + Math.random() * 1.3),
      );
      this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.55 + Math.random() * 0.35);
    }
  }

  public spawnUltimate(
    fighterId: FighterId,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dirX: number,
    weaponOrigin?: THREE.Vector3,
  ) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    this.spawnOutburst(fighterId, casterPos, 4.4);
    this.spawnOutburst(fighterId, targetPos, 4.6);

    for (let p = -1; p <= 1; p++) {
      _scratchPos.set(targetPos.x + p * 0.9, 0, targetPos.z + p * 0.35);
      this.spawnPlume(fighterId, _scratchPos, 1.05, 1.75, 0.78, Math.abs(p) * 0.09);
    }

    for (let offset = -1.2; offset <= 1.21; offset += 0.8) {
      for (let i = 0; i < this.ribbons.length; i++) {
        const r = this.ribbons[i];
        if (!r.active) {
          r.active = true;
          r.age = 0;
          r.life = 0.62;
          r.mesh.position.set(
            targetPos.x + offset,
            targetPos.y + 5.2 + Math.abs(offset) * 0.4,
            targetPos.z + (Math.random() - 0.5) * 0.35,
          );
          r.mesh.rotation.set(0, 0, Math.PI / 2);
          r.vel.set(0, -9.4, 0);
          r.rotVel.set(0, 4.4, 0);
          r.scaleStart = 2.25;
          r.scaleEnd = 0.65;
          applyPresetToMaterial(r.mesh.material, preset, 1.35);
          r.mesh.material.uniforms.uOpacity.value = 0.72;
          r.mesh.visible = true;
          break;
        }
      }
    }

    const beamOrigin = weaponOrigin ?? _scratchPos.set(casterPos.x, casterPos.y + 1.28, casterPos.z);
    this.spawnBeam(fighterId, beamOrigin, dirX, 9.2, true);
  }

  public spawnTransformationEffect(
    fighterId: FighterId,
    pos: THREE.Vector3,
    stage: 'gather' | 'erupt',
  ) {
    if (stage === 'gather') {
      if (!hasSanggreMagicCircle(fighterId)) {
        this.spawnOutburst(fighterId, pos, 2.5);
        this.spawnPlume(fighterId, pos, 0.92, 1.15, 0.72, 0);
      }
    } else {
      this.spawnOutburst(fighterId, pos, 3.6);
      _scratchPos.copy(pos).add(_scratchOffset.set(0, 1.1, 0));
      this.spawnImpactPulse(fighterId, _scratchPos, true);
      this.spawnPlume(fighterId, pos, 1.15, 1.55, 0.75, 0);
      this.spawnSlashArc(fighterId, pos, 0, true);
    }
  }

  public emitDashGhost(fighterId: FighterId, pos: THREE.Vector3, dir: THREE.Vector3) {
    const preset = FIGHTER_SHADER_PRESETS[fighterId];
    for (let i = 0; i < this.ribbons.length; i++) {
      const r = this.ribbons[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.life = 0.28;
        r.mesh.position.set(pos.x, pos.y + 1.1, pos.z);
        r.mesh.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
        r.vel.set(-dir.x * 0.85, preset.mode === 0 ? 0.55 : 0.1, -dir.z * 0.85);
        r.rotVel.set(0, 0, 0);
        r.scaleStart = 1.35;
        r.scaleEnd = 0.85;
        applyPresetToMaterial(r.mesh.material, preset, 1.1);
        r.mesh.material.uniforms.uOpacity.value = 0.58;
        r.mesh.visible = true;
        break;
      }
    }

    _scratchPos.set(
      pos.x + (Math.random() - 0.5) * 0.34,
      pos.y + 0.4 + Math.random() * 1.2,
      pos.z + (Math.random() - 0.5) * 0.34,
    );
    _scratchVel.set(-dir.x * 0.5, 0.35 + Math.random() * 0.55, -dir.z * 0.5);
    this.spawnSparkle(fighterId, _scratchPos, _scratchVel, 0.24 + Math.random() * 0.18);
  }

  public clear() {
    for (let i = 0; i < this.ribbons.length; i++) {
      this.ribbons[i].active = false;
      this.ribbons[i].mesh.visible = false;
    }
    for (let i = 0; i < this.beams.length; i++) {
      this.beams[i].active = false;
      this.beams[i].isClearWater = false;
      this.beams[i].beamKind = 'standard';
      this.beams[i].hasLightning = false;
      this.beams[i].group.visible = false;
      this.beams[i].waterJetMesh.visible = false;
      this.beams[i].waterMistMesh.visible = false;
      this.beams[i].muzzleOrbMesh.visible = false;
      this.beams[i].tipSplashMesh.visible = false;
      for (let k = 0; k < this.beams[i].lightningLines.length; k++) {
        this.beams[i].lightningLines[k].visible = false;
      }
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].active = false;
      this.rings[i].mesh.visible = false;
    }
    for (let i = 0; i < this.slashes.length; i++) {
      this.slashes[i].active = false;
      this.slashes[i].mesh.visible = false;
    }
    for (let i = 0; i < this.plumes.length; i++) {
      this.plumes[i].active = false;
      this.plumes[i].mesh.visible = false;
    }
    for (let i = 0; i < this.orbs.length; i++) {
      this.orbs[i].active = false;
      this.orbs[i].mesh.visible = false;
    }
    for (let i = 0; i < this.impactToruses.length; i++) {
      this.impactToruses[i].active = false;
      this.impactToruses[i].mesh.visible = false;
    }
    for (let i = 0; i < this.impactPulses.length; i++) {
      this.impactPulses[i].active = false;
      this.impactPulses[i].mesh.visible = false;
    }
    for (let i = 0; i < this.sparkles.length; i++) {
      this.sparkles[i].active = false;
      this.sparkles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.puffs.length; i++) {
      this.puffs[i].active = false;
      this.puffs[i].mesh.visible = false;
    }
    for (let i = 0; i < this.rockShards.length; i++) {
      this.rockShards[i].active = false;
      this.rockShards[i].mesh.visible = false;
    }
    this.stopClashBeams();
  }

  public dispose() {
    this.clear();
    this.magicCircleTex.dispose();
    this.fireSealTex.dispose();
    this.earthSealTex.dispose();
    for (let i = 0; i < this.allGeometries.length; i++) {
      this.allGeometries[i].dispose();
    }
    for (let i = 0; i < this.allMaterials.length; i++) {
      this.allMaterials[i].dispose();
    }
    for (let i = 0; i < this.allBasicMaterials.length; i++) {
      this.allBasicMaterials[i].dispose();
    }
    for (let i = 0; i < this.allStandardMaterials.length; i++) {
      this.allStandardMaterials[i].dispose();
    }
    for (let i = 0; i < this.allLineMaterials.length; i++) {
      this.allLineMaterials[i].dispose();
    }
    this.group.parent?.remove(this.group);
  }
}

export function getElementGlowColor(id: FighterId): number {
  return FIGHTER_SHADER_PRESETS[id]?.glow ?? FIGHTER_SHADER_PRESETS[id]?.rim ?? 0x38bdf8;
}

export function getElementKind(id: FighterId): ElementKind {
  return ELEMENT_OF_FIGHTER[id];
}
