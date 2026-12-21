import * as THREE from 'three';
import { ArenaId } from './types';

export interface ArenaWeatherInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number, intensityBoost: number) => void;
  dispose: () => void;
}

interface EmberSpec {
  count: number;
  kind: 0 | 1 | 2; // 0 = glowing ember, 1 = firefly / spirit spore, 2 = snowflake / ice crystal
  riseSpeed: number; // positive = rises, negative = falls
  swirlStrength: number;
  windFactor: number;
  sizeMin: number;
  sizeMax: number;
  colorCore: number;
  colorMid: number;
  colorEdge: number;
  opacity: number;
  yMin: number;
  yMax: number;
  thermalPulsing?: boolean;
}

interface LeafSpec {
  count: number;
  colors: number[];
  emissive: number;
  emissiveIntensity: number;
  scaleMin: number;
  scaleMax: number;
  fallSpeed: number;
  windFactor: number;
  flutterSpeed: number;
  isAshCinder?: boolean;
  isPetal?: boolean;
}

interface MistSpec {
  count: number;
  color: number;
  colorCore: number;
  opacity: number;
  sizeMin: number;
  sizeMax: number;
  yMin: number;
  yMax: number;
  speed: number;
  normalBlend?: boolean; // true for realistic dark volcanic smoke / ash haze
}

interface RainSpec {
  dropCount: number;
  splashCount: number;
  color: number;
  splashColor: number;
  fallSpeed: number;
  windSlope: number;
  opacity: number;
  hasLightning?: boolean;
  lightningColor?: number;
  mist?: MistSpec;
}

interface GeyserSpec {
  ventPositions: [number, number, number][];
  sparksPerVent: number;
  colorCore: number;
  colorMid: number;
  colorEdge: number;
  arcHeight: number;
  spreadRadius: number;
}

interface VortexSpec {
  count: number; // 1 or 2 travelling cyclone centers
  radius: number;
  swirlStrength: number;
  updraftStrength: number;
  pullStrength: number;
  orbitRadiusX: number;
  orbitRadiusZ: number;
  orbitSpeed: number;
}

interface WindRibbonSpec {
  count: number;
  colorCore: number;
  colorEdge: number;
  opacity: number;
  speedMin: number;
  speedMax: number;
  radiusMin: number;
  radiusMax: number;
  lengthMin: number;
  lengthMax: number;
  yMin: number;
  yMax: number;
  verticalRise: number;
  width: number;
  spiralAmp: number;
}

interface StreakSpec {
  count: number;
  color: number;
  opacity: number;
  lengthMin: number;
  lengthMax: number;
  thickness: number;
  speedScale: number;
  riseBias: number; // positive = rising ember streaks, negative = falling blizzard/rain needles
  yMin: number;
  yMax: number;
  driftX: number;
  driftZ: number;
}

interface MeteorSpec {
  count: number;
  colorCore: number;
  colorTail: number;
  intervalMin: number;
  intervalMax: number;
  speed: number;
  length: number;
  yStartMin: number;
  yStartMax: number;
}

interface AmbientPulseSpec {
  color: number;
  baseIntensity: number;
  pulseAmp: number;
  boostAmp: number;
  pulseSpeed: number;
  pos: [number, number, number];
}

interface ArenaWeatherProfile {
  baseWindX: number;
  baseWindZ: number;
  gustAmpX: number;
  gustAmpZ: number;
  stormPulseFreq?: number;
  embers?: EmberSpec;
  leaves?: LeafSpec;
  rain?: RainSpec;
  geysers?: GeyserSpec;
  mist?: MistSpec;
  vortex?: VortexSpec;
  ribbons?: WindRibbonSpec;
  streaks?: StreakSpec;
  meteors?: MeteorSpec;
  ambientPulse?: AmbientPulseSpec;
}

const ARENA_WEATHER_PROFILES: Record<ArenaId, ArenaWeatherProfile> = {
  // 1. Lireo: Sanctuary of the Zephyr (Amihan's Wind Kingdom)
  // Swirling emerald gale leaves caught in travelling zephyr cyclones, glowing wind ribbons, spirit motes & soft forest mist
  lireo: {
    baseWindX: 2.05,
    baseWindZ: 0.65,
    gustAmpX: 2.2,
    gustAmpZ: 1.05,
    stormPulseFreq: 0.34,
    vortex: {
      count: 2,
      radius: 4.8,
      swirlStrength: 5.4,
      updraftStrength: 2.6,
      pullStrength: 1.35,
      orbitRadiusX: 5.6,
      orbitRadiusZ: 3.1,
      orbitSpeed: 0.32,
    },
    leaves: {
      count: 155,
      colors: [0x34d399, 0x10b981, 0x6ee7b7, 0x86efac, 0x2dd4bf, 0xfef08a],
      emissive: 0x065f46,
      emissiveIntensity: 0.44,
      scaleMin: 0.085,
      scaleMax: 0.165,
      fallSpeed: 0.38,
      windFactor: 1.35,
      flutterSpeed: 5.8,
    },
    ribbons: {
      count: 12,
      colorCore: 0xd1fae5,
      colorEdge: 0x10b981,
      opacity: 0.42,
      speedMin: 4.6,
      speedMax: 7.4,
      radiusMin: 0.25,
      radiusMax: 0.72,
      lengthMin: 3.8,
      lengthMax: 6.4,
      yMin: 0.7,
      yMax: 5.6,
      verticalRise: 0.18,
      width: 0.12,
      spiralAmp: 0.36,
    },
    embers: {
      count: 115,
      kind: 1, // Luminous spirit spores & wind pollen
      riseSpeed: 0.52,
      swirlStrength: 1.15,
      windFactor: 0.85,
      sizeMin: 0.13,
      sizeMax: 0.31,
      colorCore: 0xecfdf5,
      colorMid: 0x6ee7b7,
      colorEdge: 0x10b981,
      opacity: 0.88,
      yMin: -0.4,
      yMax: 7.0,
    },
    mist: {
      count: 26,
      color: 0x059669,
      colorCore: 0xd1fae5,
      opacity: 0.16,
      sizeMin: 2.0,
      sizeMax: 3.8,
      yMin: 0.05,
      yMax: 1.8,
      speed: 1.5,
    },
    ambientPulse: {
      color: 0x6ee7b7,
      baseIntensity: 0.35,
      pulseAmp: 0.28,
      boostAmp: 0.9,
      pulseSpeed: 1.1,
      pos: [0, 5.5, 1.5],
    },
  },

  // 2. Sapiro: Ancient Highland Earth Citadel
  // Tumbling autumn leaves & dust eddies swept by fierce highland gusts & amber wind ribbons
  sapiro: {
    baseWindX: 2.45,
    baseWindZ: 0.78,
    gustAmpX: 2.35,
    gustAmpZ: 1.1,
    stormPulseFreq: 0.29,
    vortex: {
      count: 1,
      radius: 5.2,
      swirlStrength: 4.8,
      updraftStrength: 2.2,
      pullStrength: 1.15,
      orbitRadiusX: 5.8,
      orbitRadiusZ: 2.9,
      orbitSpeed: 0.27,
    },
    leaves: {
      count: 135,
      colors: [0xf59e0b, 0xd97706, 0xfbbf24, 0xb45309, 0x92400e, 0xea580c],
      emissive: 0x451a03,
      emissiveIntensity: 0.36,
      scaleMin: 0.09,
      scaleMax: 0.165,
      fallSpeed: 0.62,
      windFactor: 1.45,
      flutterSpeed: 6.1,
    },
    ribbons: {
      count: 8,
      colorCore: 0xfef3c7,
      colorEdge: 0xd97706,
      opacity: 0.32,
      speedMin: 4.8,
      speedMax: 7.2,
      radiusMin: 0.22,
      radiusMax: 0.58,
      lengthMin: 3.4,
      lengthMax: 5.8,
      yMin: 0.6,
      yMax: 4.8,
      verticalRise: 0.1,
      width: 0.11,
      spiralAmp: 0.3,
    },
    embers: {
      count: 90,
      kind: 1,
      riseSpeed: 0.42,
      swirlStrength: 0.9,
      windFactor: 0.95,
      sizeMin: 0.12,
      sizeMax: 0.27,
      colorCore: 0xfef3c7,
      colorMid: 0xfbbf24,
      colorEdge: 0xd97706,
      opacity: 0.82,
      yMin: -0.4,
      yMax: 6.6,
    },
    mist: {
      count: 24,
      color: 0x92400e,
      colorCore: 0xfde68a,
      opacity: 0.15,
      sizeMin: 2.2,
      sizeMax: 3.9,
      yMin: 0.1,
      yMax: 1.65,
      speed: 1.6,
    },
  },

  // 3. Devas: Celestial Golden Heaven
  // Shimmering golden petals, celestial ribbon streams, ascending radiance sparks & golden shooting stars
  devas: {
    baseWindX: 1.2,
    baseWindZ: 0.42,
    gustAmpX: 1.2,
    gustAmpZ: 0.65,
    stormPulseFreq: 0.22,
    vortex: {
      count: 1,
      radius: 5.4,
      swirlStrength: 2.6,
      updraftStrength: 1.85,
      pullStrength: 0.75,
      orbitRadiusX: 4.4,
      orbitRadiusZ: 2.6,
      orbitSpeed: 0.19,
    },
    leaves: {
      count: 120,
      colors: [0xfef9c3, 0xfef08a, 0xfde047, 0xe0f2fe, 0xfbbf24, 0xffffff],
      emissive: 0xf59e0b,
      emissiveIntensity: 0.56,
      scaleMin: 0.075,
      scaleMax: 0.145,
      fallSpeed: 0.34,
      windFactor: 1.1,
      flutterSpeed: 4.4,
      isPetal: true,
    },
    ribbons: {
      count: 9,
      colorCore: 0xffffff,
      colorEdge: 0xfacc15,
      opacity: 0.34,
      speedMin: 2.6,
      speedMax: 4.4,
      radiusMin: 0.3,
      radiusMax: 0.65,
      lengthMin: 4.0,
      lengthMax: 6.8,
      yMin: 0.9,
      yMax: 6.2,
      verticalRise: 0.42,
      width: 0.1,
      spiralAmp: 0.28,
    },
    embers: {
      count: 135,
      kind: 1,
      riseSpeed: 0.68,
      swirlStrength: 0.72,
      windFactor: 0.55,
      sizeMin: 0.14,
      sizeMax: 0.34,
      colorCore: 0xffffff,
      colorMid: 0xfef08a,
      colorEdge: 0xf59e0b,
      opacity: 0.94,
      yMin: -0.8,
      yMax: 7.4,
    },
    meteors: {
      count: 4,
      colorCore: 0xffffff,
      colorTail: 0xfde047,
      intervalMin: 2.2,
      intervalMax: 5.0,
      speed: 18.0,
      length: 3.4,
      yStartMin: 6.5,
      yStartMax: 10.5,
    },
    ambientPulse: {
      color: 0xfef08a,
      baseIntensity: 0.42,
      pulseAmp: 0.3,
      boostAmp: 1.1,
      pulseSpeed: 0.9,
      pos: [0, 7.5, -1.5],
    },
  },

  // 4. Adamya: Turquoise River Grove (Water Realm)
  // Torrential rainstorm, ground splash rings, billowy squall mist, sea-spray wind ribbons & lightning
  adamya: {
    baseWindX: -2.25,
    baseWindZ: 0.85,
    gustAmpX: 2.2,
    gustAmpZ: 1.05,
    stormPulseFreq: 0.38,
    rain: {
      dropCount: 410,
      splashCount: 84,
      color: 0xa5f3fc,
      splashColor: 0x67e8f9,
      fallSpeed: 17.2,
      windSlope: 1.0,
      opacity: 0.62,
      hasLightning: true,
      lightningColor: 0xbae6fd,
      mist: {
        count: 44,
        color: 0x0891b2,
        colorCore: 0xcffafe,
        opacity: 0.28,
        sizeMin: 1.8,
        sizeMax: 3.5,
        yMin: 0.15,
        yMax: 2.8,
        speed: 1.75,
      },
    },
    ribbons: {
      count: 8,
      colorCore: 0xecfeff,
      colorEdge: 0x06b6d4,
      opacity: 0.28,
      speedMin: 6.0,
      speedMax: 8.8,
      radiusMin: 0.2,
      radiusMax: 0.5,
      lengthMin: 3.5,
      lengthMax: 6.0,
      yMin: 0.8,
      yMax: 5.0,
      verticalRise: -0.25,
      width: 0.11,
      spiralAmp: 0.22,
    },
    leaves: {
      count: 72,
      colors: [0x2dd4bf, 0x34d399, 0x0d9488, 0x5eead4],
      emissive: 0x0f766e,
      emissiveIntensity: 0.34,
      scaleMin: 0.08,
      scaleMax: 0.14,
      fallSpeed: 1.15,
      windFactor: 1.6,
      flutterSpeed: 7.4,
    },
  },

  // 5. Isla Cassiopea: Starlit Astral Sanctuary
  // Violet-starlight rain, aurora wind ribbons, astral mist, lunar lightning & shooting stars
  isla_cassiopea: {
    baseWindX: -1.45,
    baseWindZ: 0.6,
    gustAmpX: 1.6,
    gustAmpZ: 0.85,
    stormPulseFreq: 0.31,
    rain: {
      dropCount: 340,
      splashCount: 70,
      color: 0xd8b4fe,
      splashColor: 0xa5f3fc,
      fallSpeed: 15.2,
      windSlope: 0.86,
      opacity: 0.54,
      hasLightning: true,
      lightningColor: 0xe9d5ff,
      mist: {
        count: 38,
        color: 0x7e22ce,
        colorCore: 0xf5f3ff,
        opacity: 0.26,
        sizeMin: 1.6,
        sizeMax: 3.3,
        yMin: 0.15,
        yMax: 2.6,
        speed: 1.3,
      },
    },
    ribbons: {
      count: 8,
      colorCore: 0xf5f3ff,
      colorEdge: 0xa855f7,
      opacity: 0.32,
      speedMin: 3.2,
      speedMax: 5.4,
      radiusMin: 0.3,
      radiusMax: 0.68,
      lengthMin: 4.2,
      lengthMax: 6.8,
      yMin: 1.2,
      yMax: 6.0,
      verticalRise: 0.15,
      width: 0.14,
      spiralAmp: 0.38,
    },
    embers: {
      count: 115,
      kind: 1,
      riseSpeed: 0.55,
      swirlStrength: 1.0,
      windFactor: 0.65,
      sizeMin: 0.14,
      sizeMax: 0.34,
      colorCore: 0xf5f3ff,
      colorMid: 0xc084fc,
      colorEdge: 0x67e8f9,
      opacity: 0.94,
      yMin: -0.6,
      yMax: 7.2,
    },
    meteors: {
      count: 5,
      colorCore: 0xf5f3ff,
      colorTail: 0xc084fc,
      intervalMin: 1.6,
      intervalMax: 4.2,
      speed: 22.0,
      length: 3.8,
      yStartMin: 6.2,
      yStartMax: 10.6,
    },
    ambientPulse: {
      color: 0xc084fc,
      baseIntensity: 0.32,
      pulseAmp: 0.25,
      boostAmp: 0.95,
      pulseSpeed: 1.25,
      pos: [0, 6.5, -2.0],
    },
  },

  // 6. Balaak: Infernal Molten Chasm (Fire Realm)
  // Raging ember storm, ember whirlwinds, stretched molten spark streaks, volcanic ash smoke & lava geysers
  balaak: {
    baseWindX: 1.75,
    baseWindZ: -0.65,
    gustAmpX: 2.25,
    gustAmpZ: 1.25,
    stormPulseFreq: 0.44,
    vortex: {
      count: 2,
      radius: 4.6,
      swirlStrength: 4.8,
      updraftStrength: 3.8,
      pullStrength: 1.15,
      orbitRadiusX: 5.5,
      orbitRadiusZ: 3.0,
      orbitSpeed: 0.36,
    },
    embers: {
      count: 390,
      kind: 0, // Incandescent glowing embers
      riseSpeed: 2.25,
      swirlStrength: 1.75,
      windFactor: 1.25,
      sizeMin: 0.15,
      sizeMax: 0.4,
      colorCore: 0xfff7ed,
      colorMid: 0xff6a1a,
      colorEdge: 0xdc2626,
      opacity: 0.98,
      yMin: -2.0,
      yMax: 8.2,
      thermalPulsing: true,
    },
    streaks: {
      count: 95,
      color: 0xff8a3d,
      opacity: 0.78,
      lengthMin: 0.28,
      lengthMax: 0.72,
      thickness: 0.016,
      speedScale: 1.35,
      riseBias: 5.6,
      yMin: -1.4,
      yMax: 8.2,
      driftX: 2.6,
      driftZ: -0.9,
    },
    ribbons: {
      count: 9,
      colorCore: 0xfde68a,
      colorEdge: 0xef4444,
      opacity: 0.32,
      speedMin: 4.2,
      speedMax: 6.8,
      radiusMin: 0.25,
      radiusMax: 0.65,
      lengthMin: 3.2,
      lengthMax: 5.4,
      yMin: 0.4,
      yMax: 5.8,
      verticalRise: 1.35,
      width: 0.11,
      spiralAmp: 0.42,
    },
    geysers: {
      ventPositions: [
        [-5.4, -0.2, -3.2],
        [5.6, -0.2, 3.4],
        [0.0, -0.2, -4.8],
      ],
      sparksPerVent: 34,
      colorCore: 0xffffff,
      colorMid: 0xfbbf24,
      colorEdge: 0xef4444,
      arcHeight: 5.5,
      spreadRadius: 2.5,
    },
    mist: {
      count: 34,
      color: 0x1c1917,
      colorCore: 0x7f1d1d,
      opacity: 0.34,
      sizeMin: 2.4,
      sizeMax: 4.4,
      yMin: -0.6,
      yMax: 3.4,
      speed: 1.25,
      normalBlend: true,
    },
    leaves: {
      count: 85,
      colors: [0xff5a1f, 0xdc2626, 0x44403c, 0xfb923c, 0x292524],
      emissive: 0x991b1b,
      emissiveIntensity: 0.92,
      scaleMin: 0.05,
      scaleMax: 0.105,
      fallSpeed: -1.45,
      windFactor: 1.5,
      flutterSpeed: 8.6,
      isAshCinder: true,
    },
    ambientPulse: {
      color: 0xff4500,
      baseIntensity: 0.65,
      pulseAmp: 0.45,
      boostAmp: 1.6,
      pulseSpeed: 2.2,
      pos: [0, -0.5, 0],
    },
  },

  // 7. Hathoria: Volcanic Iron Forge (Pirena's Volcano Kingdom)
  // Blistering forge ember storm, heat-draft cyclone, flying spark streaks, volcanic ash smoke & anvil geysers
  hathoria: {
    baseWindX: -1.9,
    baseWindZ: 0.62,
    gustAmpX: 2.35,
    gustAmpZ: 1.2,
    stormPulseFreq: 0.46,
    vortex: {
      count: 2,
      radius: 4.7,
      swirlStrength: 5.1,
      updraftStrength: 4.0,
      pullStrength: 1.2,
      orbitRadiusX: 5.4,
      orbitRadiusZ: 3.0,
      orbitSpeed: 0.38,
    },
    embers: {
      count: 380,
      kind: 0,
      riseSpeed: 2.4,
      swirlStrength: 1.8,
      windFactor: 1.35,
      sizeMin: 0.16,
      sizeMax: 0.42,
      colorCore: 0xfef9c3,
      colorMid: 0xf97316,
      colorEdge: 0xdc2626,
      opacity: 0.98,
      yMin: -2.0,
      yMax: 8.4,
      thermalPulsing: true,
    },
    streaks: {
      count: 105,
      color: 0xfbbf24,
      opacity: 0.82,
      lengthMin: 0.3,
      lengthMax: 0.78,
      thickness: 0.017,
      speedScale: 1.45,
      riseBias: 6.1,
      yMin: -1.4,
      yMax: 8.4,
      driftX: -2.9,
      driftZ: 0.95,
    },
    ribbons: {
      count: 10,
      colorCore: 0xfef08a,
      colorEdge: 0xea580c,
      opacity: 0.36,
      speedMin: 4.6,
      speedMax: 7.4,
      radiusMin: 0.25,
      radiusMax: 0.65,
      lengthMin: 3.4,
      lengthMax: 5.8,
      yMin: 0.35,
      yMax: 5.9,
      verticalRise: 1.45,
      width: 0.11,
      spiralAmp: 0.44,
    },
    geysers: {
      ventPositions: [
        [-5.2, -0.1, 3.2],
        [5.4, -0.1, -3.2],
        [4.2, -0.1, 4.2],
      ],
      sparksPerVent: 32,
      colorCore: 0xfffbeb,
      colorMid: 0xf59e0b,
      colorEdge: 0xea580c,
      arcHeight: 5.3,
      spreadRadius: 2.35,
    },
    mist: {
      count: 34,
      color: 0x1c1917,
      colorCore: 0x9a3412,
      opacity: 0.33,
      sizeMin: 2.3,
      sizeMax: 4.3,
      yMin: -0.5,
      yMax: 3.4,
      speed: 1.35,
      normalBlend: true,
    },
    leaves: {
      count: 85,
      colors: [0xf97316, 0xfbbf24, 0x44403c, 0xea580c, 0x1c1917],
      emissive: 0x9a3412,
      emissiveIntensity: 0.94,
      scaleMin: 0.05,
      scaleMax: 0.105,
      fallSpeed: -1.55,
      windFactor: 1.55,
      flutterSpeed: 8.8,
      isAshCinder: true,
    },
    ambientPulse: {
      color: 0xf97316,
      baseIntensity: 0.72,
      pulseAmp: 0.48,
      boostAmp: 1.65,
      pulseSpeed: 2.4,
      pos: [0, -0.4, 0],
    },
  },

  // 8. Mineave: Frost Tundra & Ice Chasm (Mitena's Frozen Queendom)
  // Crystalline snowflakes, diagonal ice-needle blizzard streaks, swirling cryo-mist & arctic wind ribbons
  mineave: {
    baseWindX: -2.85,
    baseWindZ: 0.85,
    gustAmpX: 2.6,
    gustAmpZ: 1.3,
    stormPulseFreq: 0.42,
    vortex: {
      count: 1,
      radius: 5.0,
      swirlStrength: 4.6,
      updraftStrength: 1.2,
      pullStrength: 1.0,
      orbitRadiusX: 5.5,
      orbitRadiusZ: 2.8,
      orbitSpeed: 0.35,
    },
    embers: {
      count: 300,
      kind: 2, // 6-fold Crystalline Snowflake / Diamond Frost
      riseSpeed: -1.65,
      swirlStrength: 1.45,
      windFactor: 1.45,
      sizeMin: 0.16,
      sizeMax: 0.4,
      colorCore: 0xffffff,
      colorMid: 0xe0f2fe,
      colorEdge: 0x38bdf8,
      opacity: 0.96,
      yMin: -1.0,
      yMax: 8.0,
    },
    streaks: {
      count: 110,
      color: 0xe0f2fe,
      opacity: 0.56,
      lengthMin: 0.36,
      lengthMax: 0.95,
      thickness: 0.012,
      speedScale: 1.5,
      riseBias: -4.2,
      yMin: -0.4,
      yMax: 7.8,
      driftX: -7.5,
      driftZ: 2.2,
    },
    ribbons: {
      count: 10,
      colorCore: 0xf0f9ff,
      colorEdge: 0x38bdf8,
      opacity: 0.36,
      speedMin: 5.8,
      speedMax: 8.8,
      radiusMin: 0.2,
      radiusMax: 0.52,
      lengthMin: 3.8,
      lengthMax: 6.4,
      yMin: 0.5,
      yMax: 5.4,
      verticalRise: -0.22,
      width: 0.12,
      spiralAmp: 0.32,
    },
    mist: {
      count: 42,
      color: 0x0284c7,
      colorCore: 0xf0f9ff,
      opacity: 0.3,
      sizeMin: 1.9,
      sizeMax: 3.7,
      yMin: 0.12,
      yMax: 2.6,
      speed: 2.0,
    },
    ambientPulse: {
      color: 0x7dd3fc,
      baseIntensity: 0.35,
      pulseAmp: 0.24,
      boostAmp: 0.85,
      pulseSpeed: 1.4,
      pos: [0, 5.2, 1.0],
    },
  },
};

const WEATHER_POINTS_VERTEX_SHADER = `
  attribute float aSeed;
  attribute float aSize;
  attribute float aColorMix;

  uniform float uTime;
  uniform float uBoost;
  uniform float uPixelRatio;

  varying float vSeed;
  varying float vColorMix;
  varying float vTwinkle;

  void main() {
    vSeed = aSeed;
    vColorMix = aColorMix;
    vTwinkle = 0.62 + 0.38 * sin(uTime * (6.5 + aSeed * 10.5) + aSeed * 43.2);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float depthScale = 270.0 / max(1.5, -mvPosition.z);
    float pulseScale = 0.86 + 0.28 * vTwinkle + uBoost * 0.36;
    gl_PointSize = clamp(aSize * uPixelRatio * depthScale * pulseScale, 2.2, 54.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const WEATHER_POINTS_FRAGMENT_SHADER = `
  uniform float uKind;
  uniform float uTime;
  uniform float uBoost;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorEdge;

  varying float vSeed;
  varying float vColorMix;
  varying float vTwinkle;

  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float r = length(p);
    if (r > 0.5) discard;

    float alpha = 0.0;
    vec3 col = uColorMid;

    if (uKind < 0.5) {
      // 0: Glowing Ember: incandescent core + warm orange/crimson halo + rapid thermal flicker
      float core = exp(-r * r * 38.0);
      float halo = smoothstep(0.5, 0.05, r);
      float heat = clamp(vTwinkle * 0.85 + vColorMix * 0.25 + uBoost * 0.4, 0.0, 1.0);
      col = mix(uColorEdge, uColorMid, smoothstep(0.08, 0.48, halo));
      col = mix(col, uColorCore, core * (0.78 + 0.48 * heat));
      alpha = (core * 0.98 + halo * 0.62) * (0.55 + 0.45 * vTwinkle) * uOpacity;
    } else if (uKind < 1.5) {
      // 1: Soft Luminous Spirit / Forest Pollen Mote
      float core = exp(-r * r * 24.0);
      float halo = smoothstep(0.5, 0.02, r);
      col = mix(uColorEdge, uColorMid, vColorMix);
      col = mix(col, uColorCore, core * 0.82);
      alpha = (core * 0.72 + halo * 0.48) * (0.5 + 0.5 * vTwinkle) * uOpacity;
    } else if (uKind < 2.5) {
      // 2: 6-fold Crystalline Snowflake / Diamond Frost Sparkle
      float angle = atan(p.y, p.x) + vSeed * 6.28318 + uTime * (0.6 + vSeed * 0.8);
      float rays = pow(max(0.0001, abs(cos(angle * 3.0))), 6.0);
      float star = exp(-r * 8.5) * (0.55 + 0.75 * rays);
      float softDisc = smoothstep(0.48, 0.08, r) * 0.42;
      col = mix(uColorEdge, uColorMid, vColorMix);
      col = mix(col, uColorCore, clamp(star * 1.15, 0.0, 1.0));
      alpha = clamp(star + softDisc, 0.0, 1.0) * (0.7 + 0.3 * vTwinkle) * uOpacity;
    } else if (uKind < 3.5) {
      // 3: Wind Vortex Zephyr Ribbon / Spiral Gust
      float core = exp(-r * r * 20.0);
      float swirl = sin(atan(p.y, p.x) * 3.0 + uTime * 7.5 + vSeed * 6.28318) * 0.5 + 0.5;
      float alphaWisp = smoothstep(0.5, 0.04, r) * (0.62 + 0.38 * swirl);
      col = mix(uColorMid, uColorCore, core * 0.85);
      col = mix(uColorEdge, col, vColorMix);
      alpha = alphaWisp * (0.6 + 0.4 * vTwinkle) * uOpacity;
    } else if (uKind < 4.5) {
      // 4: Rain Mist Puff / Atmospheric Storm Fog / Volcanic Ash Cloud
      float mist = exp(-r * r * 8.5) * smoothstep(0.5, 0.06, r);
      col = mix(uColorMid, uColorCore, 0.35 + 0.4 * vColorMix);
      alpha = mist * uOpacity * (0.72 + 0.28 * vTwinkle);
    } else {
      // 5: Volcanic Spark Geyser Needle
      float core = exp(-r * r * 52.0);
      float halo = smoothstep(0.5, 0.04, r);
      col = mix(uColorEdge, uColorMid, halo);
      col = mix(col, uColorCore, core);
      alpha = (core * 1.0 + halo * 0.65) * uOpacity;
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const RIBBON_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;
  uniform float uBoost;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;

  varying vec2 vUv;

  void main() {
    // Taper head and tail smoothly along ribbon length (vUv.x) and cross-section (vUv.y)
    float alongFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.72, 1.0, vUv.x));
    float crossFade = sin(vUv.y * 3.14159265);
    float shimmer = 0.72 + 0.28 * sin(vUv.x * 14.0 - uTime * 7.5 + uPhase);
    float coreBand = pow(max(0.0, crossFade), 2.4);
    vec3 col = mix(uColorEdge, uColorCore, coreBand * 0.9);
    float alpha = alongFade * crossFade * shimmer * uOpacity * (1.0 + uBoost * 0.55);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
  }
`;

function createLeafGeometry(isAshCinder = false, isPetal = false): THREE.BufferGeometry {
  if (isAshCinder) {
    // Irregular polygonal charred ember/cinder flake
    const pos = new Float32Array([
      0.0, 0.0, 0.72,
      -0.46, 0.08, 0.14,
      0.42, -0.06, 0.18,
      -0.32, -0.06, -0.54,
      0.48, 0.09, -0.44,
      0.0, 0.04, 0.0,
    ]);
    const idx = [0, 1, 5, 0, 5, 2, 1, 3, 5, 5, 4, 2, 3, 4, 5];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  if (isPetal) {
    // Cupped celestial blossom petal
    const pos = new Float32Array([
      0.0, -0.05, -0.78, // 0: base
      -0.48, 0.14, -0.18, // 1: left mid
      0.0, -0.02, -0.12, // 2: center cup
      0.48, 0.14, -0.18, // 3: right mid
      -0.54, 0.22, 0.42, // 4: left upper
      0.0, 0.08, 0.48, // 5: upper center
      0.54, 0.22, 0.42, // 6: right upper
      0.0, 0.24, 0.92, // 7: rounded lip tip
    ]);
    const idx = [
      0, 1, 2,
      0, 2, 3,
      1, 4, 5,
      1, 5, 2,
      2, 5, 6,
      2, 6, 3,
      4, 7, 5,
      5, 7, 6,
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted 3D botanical leaf with V-fold midrib camber and graceful arch
  const pos = new Float32Array([
    0.0, -0.02, -0.95, // 0: stem base
    -0.36, 0.11, -0.35, // 1: lower left blade
    0.0, 0.04, -0.32, // 2: lower midrib
    0.36, 0.11, -0.35, // 3: lower right blade
    -0.44, 0.16, 0.22, // 4: upper left blade
    0.0, 0.06, 0.26, // 5: upper midrib
    0.44, 0.16, 0.22, // 6: upper right blade
    0.0, -0.08, 1.0, // 7: arched pointed tip
  ]);
  const idx = [
    0, 1, 2,
    0, 2, 3,
    1, 4, 5,
    1, 5, 2,
    2, 5, 6,
    2, 6, 3,
    4, 7, 5,
    5, 7, 6,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Pre-allocated scratch helpers (zero GC inside update loop)
const _dummy = new THREE.Object3D();
const _dropDir = new THREE.Vector3();
const _streakDir = new THREE.Vector3();
const _meteorDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _splashColor = new THREE.Color();
const _splashBaseColor = new THREE.Color();
const _splashBlack = new THREE.Color(0x000000);
const _vortexX = new Float32Array(4);
const _vortexZ = new Float32Array(4);

interface RibbonRuntime {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  length: number;
  radius: number;
  phase: number;
  signDir: number;
}

export function createArenaWeather(
  arenaId: ArenaId,
  getGroundHeight: (x: number, z: number) => number,
): ArenaWeatherInstance {
  const profile = ARENA_WEATHER_PROFILES[arenaId];
  const group = new THREE.Group();
  group.name = `ARENA_WEATHER_${arenaId.toUpperCase()}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const lights: THREE.Light[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackLight = <T extends THREE.Light>(l: T): T => {
    lights.push(l);
    return l;
  };

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

  // ---------------------------------------------------------------------------
  // Layer 1: GPU Shader Particle Points (Glowing Embers / Spirit Motes / Snow)
  // ---------------------------------------------------------------------------
  let emberPoints: THREE.Points | null = null;
  let emberGeo: THREE.BufferGeometry | null = null;
  let emberMat: THREE.ShaderMaterial | null = null;
  let emberSeeds: Float32Array | null = null;
  let emberPhaseX: Float32Array | null = null;
  let emberPhaseZ: Float32Array | null = null;
  const emberSpec = profile.embers;

  if (emberSpec) {
    const n = emberSpec.count;
    const pos = new Float32Array(n * 3);
    const seeds = new Float32Array(n);
    const sizes = new Float32Array(n);
    const colorMix = new Float32Array(n);
    const phaseX = new Float32Array(n);
    const phaseZ = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const radialBias = i % 3 === 0 ? 1.35 : 1.0;
      pos[i * 3] = (Math.random() - 0.5) * 20.0 * radialBias;
      pos[i * 3 + 1] = THREE.MathUtils.lerp(emberSpec.yMin, emberSpec.yMax, Math.random());
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14.0 * radialBias;
      seeds[i] = Math.random();
      sizes[i] = THREE.MathUtils.lerp(emberSpec.sizeMin, emberSpec.sizeMax, Math.random());
      colorMix[i] = Math.random();
      phaseX[i] = Math.random() * Math.PI * 2;
      phaseZ[i] = Math.random() * Math.PI * 2;
    }

    emberSeeds = seeds;
    emberPhaseX = phaseX;
    emberPhaseZ = phaseZ;

    emberGeo = trackGeo(new THREE.BufferGeometry());
    emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    emberGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    emberGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    emberGeo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));

    emberMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: WEATHER_POINTS_VERTEX_SHADER,
        fragmentShader: WEATHER_POINTS_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uKind: { value: emberSpec.kind },
          uTime: { value: 0 },
          uBoost: { value: 0 },
          uPixelRatio: { value: pixelRatio },
          uOpacity: { value: emberSpec.opacity },
          uColorCore: { value: new THREE.Color(emberSpec.colorCore) },
          uColorMid: { value: new THREE.Color(emberSpec.colorMid) },
          uColorEdge: { value: new THREE.Color(emberSpec.colorEdge) },
        },
      }),
    );

    emberPoints = new THREE.Points(emberGeo, emberMat);
    emberPoints.frustumCulled = false;
    emberPoints.renderOrder = 3;
    group.add(emberPoints);
  }

  // ---------------------------------------------------------------------------
  // Layer 2: Volcanic Lava Spark Geysers (Balaak & Hathoria)
  // ---------------------------------------------------------------------------
  let geyserPoints: THREE.Points | null = null;
  let geyserGeo: THREE.BufferGeometry | null = null;
  let geyserMat: THREE.ShaderMaterial | null = null;
  let geyserPos: Float32Array | null = null;
  let geyserVel: Float32Array | null = null;
  let geyserLife: Float32Array | null = null;
  let geyserAge: Float32Array | null = null;
  let geyserVentIndex: Int32Array | null = null;
  const geyserSpec = profile.geysers;

  if (geyserSpec) {
    const ventCount = geyserSpec.ventPositions.length;
    const totalSparks = ventCount * geyserSpec.sparksPerVent;
    geyserPos = new Float32Array(totalSparks * 3);
    geyserVel = new Float32Array(totalSparks * 3);
    geyserLife = new Float32Array(totalSparks);
    geyserAge = new Float32Array(totalSparks);
    geyserVentIndex = new Int32Array(totalSparks);

    const gSeeds = new Float32Array(totalSparks);
    const gSizes = new Float32Array(totalSparks);
    const gColorMix = new Float32Array(totalSparks);

    for (let i = 0; i < totalSparks; i++) {
      const vIdx = i % ventCount;
      geyserVentIndex[i] = vIdx;
      geyserLife[i] = 0.9 + Math.random() * 0.9;
      geyserAge[i] = Math.random() * geyserLife[i];
      gSeeds[i] = Math.random();
      gSizes[i] = 0.18 + Math.random() * 0.18;
      gColorMix[i] = Math.random();

      const [vx, vy, vz] = geyserSpec.ventPositions[vIdx];
      geyserPos[i * 3] = vx;
      geyserPos[i * 3 + 1] = vy;
      geyserPos[i * 3 + 2] = vz;

      const launchAngle = Math.random() * Math.PI * 2;
      const launchSpread = Math.random() * geyserSpec.spreadRadius;
      geyserVel[i * 3] = Math.cos(launchAngle) * launchSpread;
      geyserVel[i * 3 + 1] = geyserSpec.arcHeight * (0.8 + Math.random() * 0.5);
      geyserVel[i * 3 + 2] = Math.sin(launchAngle) * launchSpread;
    }

    geyserGeo = trackGeo(new THREE.BufferGeometry());
    geyserGeo.setAttribute('position', new THREE.BufferAttribute(geyserPos, 3));
    geyserGeo.setAttribute('aSeed', new THREE.BufferAttribute(gSeeds, 1));
    geyserGeo.setAttribute('aSize', new THREE.BufferAttribute(gSizes, 1));
    geyserGeo.setAttribute('aColorMix', new THREE.BufferAttribute(gColorMix, 1));

    geyserMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: WEATHER_POINTS_VERTEX_SHADER,
        fragmentShader: WEATHER_POINTS_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uKind: { value: 5.0 },
          uTime: { value: 0 },
          uBoost: { value: 0 },
          uPixelRatio: { value: pixelRatio },
          uOpacity: { value: 0.95 },
          uColorCore: { value: new THREE.Color(geyserSpec.colorCore) },
          uColorMid: { value: new THREE.Color(geyserSpec.colorMid) },
          uColorEdge: { value: new THREE.Color(geyserSpec.colorEdge) },
        },
      }),
    );

    geyserPoints = new THREE.Points(geyserGeo, geyserMat);
    geyserPoints.frustumCulled = false;
    geyserPoints.renderOrder = 4;
    group.add(geyserPoints);
  }

  // ---------------------------------------------------------------------------
  // Layer 3: Elongated Velocity Streaks (Ember Sparks / Blizzard Ice Needles)
  // ---------------------------------------------------------------------------
  let streakMesh: THREE.InstancedMesh | null = null;
  let streakPos: Float32Array | null = null;
  let streakSpeedMul: Float32Array | null = null;
  let streakLenMul: Float32Array | null = null;
  let streakPhase: Float32Array | null = null;
  const streakSpec = profile.streaks;

  if (streakSpec) {
    const n = streakSpec.count;
    const geo = trackGeo(
      new THREE.CylinderGeometry(streakSpec.thickness * 0.35, streakSpec.thickness, 1.0, 4, 1, true),
    );
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: streakSpec.color,
        transparent: true,
        opacity: streakSpec.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    streakMesh = new THREE.InstancedMesh(geo, mat, n);
    streakMesh.frustumCulled = false;
    streakMesh.renderOrder = 3;

    streakPos = new Float32Array(n * 3);
    streakSpeedMul = new Float32Array(n);
    streakLenMul = new Float32Array(n);
    streakPhase = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      streakPos[i * 3] = (Math.random() - 0.5) * 22.0;
      streakPos[i * 3 + 1] = THREE.MathUtils.lerp(streakSpec.yMin, streakSpec.yMax, Math.random());
      streakPos[i * 3 + 2] = (Math.random() - 0.5) * 14.5;
      streakSpeedMul[i] = 0.72 + Math.random() * 0.58;
      streakLenMul[i] = THREE.MathUtils.lerp(streakSpec.lengthMin, streakSpec.lengthMax, Math.random());
      streakPhase[i] = Math.random() * Math.PI * 2;
      _dummy.position.set(streakPos[i * 3], streakPos[i * 3 + 1], streakPos[i * 3 + 2]);
      _dummy.scale.set(1, streakLenMul[i], 1);
      _dummy.updateMatrix();
      streakMesh.setMatrixAt(i, _dummy.matrix);
    }
    streakMesh.instanceMatrix.needsUpdate = true;
    streakMesh.computeBoundingSphere();
    group.add(streakMesh);
  }

  // ---------------------------------------------------------------------------
  // Layer 4: Floating Wind Leaves / Petals / Ash Cinders (InstancedMesh)
  // ---------------------------------------------------------------------------
  let leafMesh: THREE.InstancedMesh | null = null;
  let leafPos: Float32Array | null = null;
  let leafRot: Float32Array | null = null;
  let leafRotVel: Float32Array | null = null;
  let leafScale: Float32Array | null = null;
  let leafPhase: Float32Array | null = null;
  const leafSpec = profile.leaves;

  if (leafSpec) {
    const n = leafSpec.count;
    const leafGeo = trackGeo(createLeafGeometry(Boolean(leafSpec.isAshCinder), Boolean(leafSpec.isPetal)));
    const leafMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: leafSpec.isAshCinder ? 0.78 : leafSpec.isPetal ? 0.42 : 0.54,
        metalness: leafSpec.isAshCinder ? 0.08 : 0.06,
        emissive: leafSpec.emissive,
        emissiveIntensity: leafSpec.emissiveIntensity,
        side: THREE.DoubleSide,
      }),
    );
    leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, n);
    leafMesh.frustumCulled = false;

    leafPos = new Float32Array(n * 3);
    leafRot = new Float32Array(n * 3);
    leafRotVel = new Float32Array(n * 3);
    leafScale = new Float32Array(n);
    leafPhase = new Float32Array(n);

    const tintColor = new THREE.Color();
    for (let i = 0; i < n; i++) {
      leafPos[i * 3] = (Math.random() - 0.5) * 20.0;
      leafPos[i * 3 + 1] = THREE.MathUtils.lerp(0.25, 6.8, Math.random());
      leafPos[i * 3 + 2] = (Math.random() - 0.5) * 14.0;
      leafRot[i * 3] = Math.random() * Math.PI * 2;
      leafRot[i * 3 + 1] = Math.random() * Math.PI * 2;
      leafRot[i * 3 + 2] = Math.random() * Math.PI * 2;
      leafRotVel[i * 3] = (Math.random() - 0.5) * 4.8;
      leafRotVel[i * 3 + 1] = (Math.random() - 0.5) * 5.6;
      leafRotVel[i * 3 + 2] = (Math.random() - 0.5) * 4.4;
      leafScale[i] = THREE.MathUtils.lerp(leafSpec.scaleMin, leafSpec.scaleMax, Math.random());
      leafPhase[i] = Math.random() * Math.PI * 2;

      const paletteHex = leafSpec.colors[i % leafSpec.colors.length];
      tintColor.setHex(paletteHex).offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.08);
      leafMesh.setColorAt(i, tintColor);

      _dummy.position.set(leafPos[i * 3], leafPos[i * 3 + 1], leafPos[i * 3 + 2]);
      _dummy.rotation.set(leafRot[i * 3], leafRot[i * 3 + 1], leafRot[i * 3 + 2]);
      _dummy.scale.setScalar(leafScale[i]);
      _dummy.updateMatrix();
      leafMesh.setMatrixAt(i, _dummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
    if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
    leafMesh.computeBoundingSphere();
    group.add(leafMesh);
  }

  // ---------------------------------------------------------------------------
  // Layer 5: Sweeping Elemental Wind Ribbons (Zephyr / Heat / Blizzard Streams)
  // ---------------------------------------------------------------------------
  const ribbons: RibbonRuntime[] = [];
  const ribbonSpec = profile.ribbons;
  const RIBBON_SEGS = 18;

  if (ribbonSpec) {
    const signDir = profile.baseWindX >= 0 ? 1 : -1;
    const colCore = new THREE.Color(ribbonSpec.colorCore);
    const colEdge = new THREE.Color(ribbonSpec.colorEdge);

    for (let r = 0; r < ribbonSpec.count; r++) {
      const length = THREE.MathUtils.lerp(ribbonSpec.lengthMin, ribbonSpec.lengthMax, Math.random());
      const radius = THREE.MathUtils.lerp(ribbonSpec.radiusMin, ribbonSpec.radiusMax, Math.random());
      const speed = THREE.MathUtils.lerp(ribbonSpec.speedMin, ribbonSpec.speedMax, Math.random());
      const phase = Math.random() * Math.PI * 2;
      const baseX = (Math.random() - 0.5) * 22.0;
      const baseY = THREE.MathUtils.lerp(ribbonSpec.yMin, ribbonSpec.yMax, Math.random());
      const baseZ = (Math.random() - 0.5) * 11.5;

      const geo = trackGeo(new THREE.BufferGeometry());
      const verts = new Float32Array((RIBBON_SEGS + 1) * 2 * 3);
      const uvs = new Float32Array((RIBBON_SEGS + 1) * 2 * 2);
      const indices: number[] = [];

      for (let s = 0; s <= RIBBON_SEGS; s++) {
        const u = s / RIBBON_SEGS;
        uvs[s * 4] = u;
        uvs[s * 4 + 1] = 0;
        uvs[s * 4 + 2] = u;
        uvs[s * 4 + 3] = 1;
        if (s < RIBBON_SEGS) {
          const a = s * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, c, b, b, c, d);
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mat = trackMat(
        new THREE.ShaderMaterial({
          vertexShader: RIBBON_VERTEX_SHADER,
          fragmentShader: RIBBON_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uPhase: { value: phase },
            uOpacity: { value: ribbonSpec.opacity * (0.72 + Math.random() * 0.48) },
            uBoost: { value: 0 },
            uColorCore: { value: colCore.clone() },
            uColorEdge: { value: colEdge.clone() },
          },
        }),
      );

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      group.add(mesh);

      ribbons.push({ mesh, geo, mat, baseX, baseY, baseZ, speed, length, radius, phase, signDir });
    }
  }

  // ---------------------------------------------------------------------------
  // Layer 6: Atmospheric Storm Mist / Volcanic Ash Smoke Puffs
  // ---------------------------------------------------------------------------
  let mistPoints: THREE.Points | null = null;
  let mistGeo: THREE.BufferGeometry | null = null;
  let mistMat: THREE.ShaderMaterial | null = null;
  let mistPos: Float32Array | null = null;
  let mistSpeed: Float32Array | null = null;
  const mistSpec = profile.rain?.mist ?? profile.mist;

  if (mistSpec) {
    const mn = mistSpec.count;
    mistPos = new Float32Array(mn * 3);
    mistSpeed = new Float32Array(mn);
    const mSeeds = new Float32Array(mn);
    const mSizes = new Float32Array(mn);
    const mColorMix = new Float32Array(mn);

    for (let i = 0; i < mn; i++) {
      mistPos[i * 3] = (Math.random() - 0.5) * 22.0;
      mistPos[i * 3 + 1] = THREE.MathUtils.lerp(mistSpec.yMin, mistSpec.yMax, Math.random());
      mistPos[i * 3 + 2] = (Math.random() - 0.5) * 15.0;
      mistSpeed[i] = 0.8 + Math.random() * 0.45;
      mSeeds[i] = Math.random();
      mSizes[i] = THREE.MathUtils.lerp(mistSpec.sizeMin, mistSpec.sizeMax, Math.random());
      mColorMix[i] = Math.random();
    }

    mistGeo = trackGeo(new THREE.BufferGeometry());
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    mistGeo.setAttribute('aSeed', new THREE.BufferAttribute(mSeeds, 1));
    mistGeo.setAttribute('aSize', new THREE.BufferAttribute(mSizes, 1));
    mistGeo.setAttribute('aColorMix', new THREE.BufferAttribute(mColorMix, 1));

    mistMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: WEATHER_POINTS_VERTEX_SHADER,
        fragmentShader: WEATHER_POINTS_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: mistSpec.normalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
        uniforms: {
          uKind: { value: 4.0 },
          uTime: { value: 0 },
          uBoost: { value: 0 },
          uPixelRatio: { value: pixelRatio },
          uOpacity: { value: mistSpec.opacity },
          uColorCore: { value: new THREE.Color(mistSpec.colorCore) },
          uColorMid: { value: new THREE.Color(mistSpec.color) },
          uColorEdge: { value: new THREE.Color(mistSpec.color) },
        },
      }),
    );

    mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    mistPoints.renderOrder = 2;
    group.add(mistPoints);
  }

  // ---------------------------------------------------------------------------
  // Layer 7: Celestial Shooting Stars / Meteors (Devas & Isla ni Cassiopea)
  // ---------------------------------------------------------------------------
  let meteorMesh: THREE.InstancedMesh | null = null;
  let meteorPos: Float32Array | null = null;
  let meteorVel: Float32Array | null = null;
  let meteorAge: Float32Array | null = null;
  let meteorWait: Float32Array | null = null;
  let meteorLife: Float32Array | null = null;
  const meteorSpec = profile.meteors;

  if (meteorSpec) {
    const mc = meteorSpec.count;
    const mGeo = trackGeo(new THREE.ConeGeometry(0.055, 1.0, 5, 1, false));
    const mMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: meteorSpec.colorTail,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    meteorMesh = new THREE.InstancedMesh(mGeo, mMat, mc);
    meteorMesh.frustumCulled = false;
    meteorMesh.renderOrder = 1;

    meteorPos = new Float32Array(mc * 3);
    meteorVel = new Float32Array(mc * 3);
    meteorAge = new Float32Array(mc);
    meteorWait = new Float32Array(mc);
    meteorLife = new Float32Array(mc);

    for (let i = 0; i < mc; i++) {
      meteorAge[i] = 10.0;
      meteorLife[i] = 0.9;
      meteorWait[i] = THREE.MathUtils.lerp(0.4, meteorSpec.intervalMax, Math.random());
      _dummy.position.set(0, -20, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      meteorMesh.setMatrixAt(i, _dummy.matrix);
    }
    meteorMesh.instanceMatrix.needsUpdate = true;
    meteorMesh.computeBoundingSphere();
    group.add(meteorMesh);
  }

  // ---------------------------------------------------------------------------
  // Layer 8: Wind-Slanted Rainfall + Ground Splash Rings & Lightning
  // ---------------------------------------------------------------------------
  let rainMesh: THREE.InstancedMesh | null = null;
  let splashMesh: THREE.InstancedMesh | null = null;
  let rainPos: Float32Array | null = null;
  let rainSpeedMul: Float32Array | null = null;
  let rainLenMul: Float32Array | null = null;
  let splashPos: Float32Array | null = null;
  let splashAge: Float32Array | null = null;
  let splashLife: Float32Array | null = null;
  let nextSplashCursor = 0;
  const rainSpec = profile.rain;

  let lightningLight: THREE.DirectionalLight | null = null;
  let lightningTimer = 8.5;
  let lightningActive = false;
  let lightningPulse = 0;
  let lightningStrobeTime = 0;

  if (rainSpec) {
    const n = rainSpec.dropCount;
    const dropGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.012, 0.74, 5, 1, true));
    const dropMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: rainSpec.color,
        transparent: true,
        opacity: rainSpec.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    rainMesh = new THREE.InstancedMesh(dropGeo, dropMat, n);
    rainMesh.frustumCulled = false;
    rainMesh.renderOrder = 2;

    rainPos = new Float32Array(n * 3);
    rainSpeedMul = new Float32Array(n);
    rainLenMul = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 22.0;
      rainPos[i * 3 + 1] = THREE.MathUtils.lerp(0.2, 11.5, Math.random());
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 15.0;
      rainSpeedMul[i] = 0.85 + Math.random() * 0.35;
      rainLenMul[i] = 0.82 + Math.random() * 0.55;
      _dummy.position.set(rainPos[i * 3], rainPos[i * 3 + 1], rainPos[i * 3 + 2]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, rainLenMul[i], 1);
      _dummy.updateMatrix();
      rainMesh.setMatrixAt(i, _dummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;
    rainMesh.computeBoundingSphere();

    const sCount = rainSpec.splashCount;
    const splashGeo = trackGeo(new THREE.RingGeometry(0.06, 0.12, 16));
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    _splashBaseColor.setHex(rainSpec.splashColor);
    splashMesh = new THREE.InstancedMesh(splashGeo, splashMat, sCount);
    splashMesh.frustumCulled = false;
    splashMesh.renderOrder = 2;

    splashPos = new Float32Array(sCount * 3);
    splashAge = new Float32Array(sCount);
    splashLife = new Float32Array(sCount);
    for (let s = 0; s < sCount; s++) {
      splashAge[s] = 1.0;
      splashLife[s] = 0.25;
      _dummy.position.set(0, -10, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      splashMesh.setMatrixAt(s, _dummy.matrix);
      splashMesh.setColorAt(s, _splashBaseColor);
    }
    splashMesh.instanceMatrix.needsUpdate = true;
    if (splashMesh.instanceColor) splashMesh.instanceColor.needsUpdate = true;
    splashMesh.computeBoundingSphere();

    group.add(rainMesh, splashMesh);

    if (rainSpec.hasLightning) {
      lightningLight = trackLight(
        new THREE.DirectionalLight(rainSpec.lightningColor ?? 0xa5f3fc, 0),
      );
      lightningLight.position.set(0, 15, 0);
      group.add(lightningLight);
    }
  }

  // ---------------------------------------------------------------------------
  // Layer 9: Subtle Dynamic Elemental Ambient Weather Light
  // ---------------------------------------------------------------------------
  let ambientWeatherLight: THREE.PointLight | null = null;
  if (profile.ambientPulse) {
    const ap = profile.ambientPulse;
    ambientWeatherLight = trackLight(new THREE.PointLight(ap.color, ap.baseIntensity, 26, 1.4));
    ambientWeatherLight.position.set(ap.pos[0], ap.pos[1], ap.pos[2]);
    group.add(ambientWeatherLight);
  }

  let prevElapsed = 0;

  return {
    group,
    update: (rawDt: number, elapsed: number, intensityBoost: number) => {
      const dt =
        rawDt > 0
          ? Math.min(0.05, rawDt)
          : prevElapsed > 0
            ? Math.min(0.05, Math.max(0.001, elapsed - prevElapsed))
            : 0.016;
      prevElapsed = elapsed;

      // Dynamic storm front: natural surging gusts + combat shockwave boost
      const pulseFreq = profile.stormPulseFreq ?? 0.35;
      const stormFront = 0.55 + 0.45 * Math.sin(elapsed * pulseFreq + Math.sin(elapsed * 0.14) * 1.6);
      const squallBurst = Math.pow(Math.max(0, Math.sin(elapsed * (pulseFreq * 0.72) + 1.1)), 3.0);
      const combatSurge = 1.0 + intensityBoost * 1.55 + squallBurst * 0.55;
      const windX =
        (profile.baseWindX + Math.sin(elapsed * 0.58) * profile.gustAmpX * stormFront) * combatSurge;
      const windZ =
        (profile.baseWindZ + Math.cos(elapsed * 0.49) * profile.gustAmpZ * stormFront) * combatSurge;

      // Update travelling elemental vortex centers (zero allocations)
      const vortex = profile.vortex;
      const vortexCount = vortex ? Math.min(4, vortex.count) : 0;
      if (vortex) {
        for (let v = 0; v < vortexCount; v++) {
          const angle = elapsed * vortex.orbitSpeed * (v % 2 === 0 ? 1 : -0.82) + v * Math.PI;
          _vortexX[v] = Math.cos(angle) * vortex.orbitRadiusX;
          _vortexZ[v] = Math.sin(angle * 1.35) * vortex.orbitRadiusZ;
        }
      }

      // Dynamic ambient weather light pulse
      if (ambientWeatherLight && profile.ambientPulse) {
        const ap = profile.ambientPulse;
        const flicker = Math.sin(elapsed * ap.pulseSpeed) * 0.5 + Math.sin(elapsed * ap.pulseSpeed * 2.37) * 0.5;
        ambientWeatherLight.intensity =
          ap.baseIntensity + flicker * ap.pulseAmp + squallBurst * ap.pulseAmp * 0.8 + intensityBoost * ap.boostAmp;
      }

      // -----------------------------------------------------------------------
      // 1. Update Embers / Spirit Spores / Snowflakes (with Vortex Swirl!)
      // -----------------------------------------------------------------------
      if (emberSpec && emberGeo && emberMat && emberSeeds && emberPhaseX && emberPhaseZ) {
        emberMat.uniforms.uTime.value = elapsed;
        emberMat.uniforms.uBoost.value = intensityBoost;

        const posAttr = emberGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const n = emberSpec.count;
        const speedBoost = 1.0 + intensityBoost * 1.35 + squallBurst * 0.4;

        for (let i = 0; i < n; i++) {
          const idx = i * 3;
          const seed = emberSeeds[i];
          const swirlX = Math.sin(elapsed * (1.6 + seed * 2.4) + emberPhaseX[i]) * emberSpec.swirlStrength;
          const swirlZ = Math.cos(elapsed * (1.5 + seed * 2.1) + emberPhaseZ[i]) * emberSpec.swirlStrength;

          let vx = windX * emberSpec.windFactor + swirlX;
          let vy = emberSpec.riseSpeed * (0.75 + seed * 0.55) * speedBoost;
          let vz = windZ * emberSpec.windFactor + swirlZ;

          // Thermal updraft convection in ember storms
          if (emberSpec.thermalPulsing) {
            vy += Math.sin(elapsed * 3.8 + arr[idx] * 0.45) * 0.65 + (intensityBoost > 0.15 ? 0.95 : 0);
          }

          // Vortex cyclone pull & swirl
          if (vortex) {
            for (let v = 0; v < vortexCount; v++) {
              const dx = arr[idx] - _vortexX[v];
              const dz = arr[idx + 2] - _vortexZ[v];
              const distSq = dx * dx + dz * dz;
              if (distSq < vortex.radius * vortex.radius && distSq > 0.04) {
                const dist = Math.sqrt(distSq);
                const falloff = (1.0 - dist / vortex.radius) * (0.6 + intensityBoost * 0.5 + squallBurst * 0.35);
                const invD = 1.0 / dist;
                const spinDir = v % 2 === 0 ? 1 : -1;
                vx += (-dz * invD * vortex.swirlStrength * 0.55 * spinDir - dx * invD * vortex.pullStrength * 0.4) * falloff;
                vz += (dx * invD * vortex.swirlStrength * 0.55 * spinDir - dz * invD * vortex.pullStrength * 0.4) * falloff;
                vy += vortex.updraftStrength * 0.45 * falloff;
              }
            }
          }

          let x = arr[idx] + vx * dt;
          let y = arr[idx + 1] + vy * dt;
          let z = arr[idx + 2] + vz * dt;

          if (x > 11.8) x = -11.8;
          else if (x < -11.8) x = 11.8;
          if (z > 8.5) z = -8.5;
          else if (z < -8.5) z = 8.5;

          if (emberSpec.riseSpeed >= 0 && y > emberSpec.yMax) {
            y = emberSpec.yMin + seed * 0.4;
            x = (Math.random() - 0.5) * 20.0;
            z = (Math.random() - 0.5) * 14.0;
          } else if (emberSpec.riseSpeed < 0 && y < emberSpec.yMin) {
            y = emberSpec.yMax - seed * 0.4;
            x = (Math.random() - 0.5) * 20.0;
            z = (Math.random() - 0.5) * 14.0;
          }

          arr[idx] = x;
          arr[idx + 1] = y;
          arr[idx + 2] = z;
        }
        posAttr.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 2. Update Volcanic Lava Spark Geysers (Balaak & Hathoria)
      // -----------------------------------------------------------------------
      if (
        geyserSpec &&
        geyserGeo &&
        geyserMat &&
        geyserPos &&
        geyserVel &&
        geyserLife &&
        geyserAge &&
        geyserVentIndex
      ) {
        geyserMat.uniforms.uTime.value = elapsed;
        geyserMat.uniforms.uBoost.value = intensityBoost;

        const posAttr = geyserGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const n = geyserPos.length / 3;

        for (let i = 0; i < n; i++) {
          const idx = i * 3;
          geyserAge[i] += dt;

          if (geyserAge[i] >= geyserLife[i]) {
            geyserAge[i] = 0;
            geyserLife[i] = 0.8 + Math.random() * 0.85;
            const vIdx = geyserVentIndex[i];
            const [vx, vy, vz] = geyserSpec.ventPositions[vIdx];
            arr[idx] = vx;
            arr[idx + 1] = vy;
            arr[idx + 2] = vz;

            const launchAngle = Math.random() * Math.PI * 2;
            const launchSpread = Math.random() * geyserSpec.spreadRadius;
            geyserVel[idx] = Math.cos(launchAngle) * launchSpread;
            geyserVel[idx + 1] =
              geyserSpec.arcHeight * (0.8 + Math.random() * 0.5) * (1.0 + intensityBoost * 0.45 + squallBurst * 0.25);
            geyserVel[idx + 2] = Math.sin(launchAngle) * launchSpread;
          } else {
            geyserVel[idx + 1] -= 9.8 * dt;
            arr[idx] += (geyserVel[idx] + windX * 0.45) * dt;
            arr[idx + 1] += geyserVel[idx + 1] * dt;
            arr[idx + 2] += (geyserVel[idx + 2] + windZ * 0.45) * dt;
          }
        }
        posAttr.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 3. Update Elongated Velocity Streaks (Ember Sparks / Blizzard Ice Needles)
      // -----------------------------------------------------------------------
      if (streakSpec && streakMesh && streakPos && streakSpeedMul && streakLenMul && streakPhase) {
        const n = streakSpec.count;
        const surge = (1.0 + intensityBoost * 0.95 + squallBurst * 0.5) * streakSpec.speedScale;
        const baseVx = (streakSpec.driftX + windX * 0.65) * surge;
        const baseVy = streakSpec.riseBias * surge;
        const baseVz = (streakSpec.driftZ + windZ * 0.55) * surge;

        _streakDir.set(baseVx, baseVy, baseVz).normalize();
        _dummy.quaternion.setFromUnitVectors(_upAxis, _streakDir);

        for (let i = 0; i < n; i++) {
          const idx = i * 3;
          const mul = streakSpeedMul[i];
          const wobble = Math.sin(elapsed * 4.5 + streakPhase[i]) * 0.7;
          let x = streakPos[idx] + (baseVx + wobble) * mul * dt;
          let y = streakPos[idx + 1] + baseVy * mul * dt;
          let z = streakPos[idx + 2] + (baseVz + wobble * 0.4) * mul * dt;

          if (streakSpec.riseBias >= 0 && y > streakSpec.yMax) {
            y = streakSpec.yMin + Math.random() * 0.6;
            x = (Math.random() - 0.5) * 21.0;
            z = (Math.random() - 0.5) * 14.0;
          } else if (streakSpec.riseBias < 0 && y < streakSpec.yMin) {
            y = streakSpec.yMax - Math.random() * 0.6;
            x = (Math.random() - 0.5) * 21.0;
            z = (Math.random() - 0.5) * 14.0;
          }

          if (x > 12.2) x = -12.2;
          else if (x < -12.2) x = 12.2;
          if (z > 8.6) z = -8.6;
          else if (z < -8.6) z = 8.6;

          streakPos[idx] = x;
          streakPos[idx + 1] = y;
          streakPos[idx + 2] = z;

          _dummy.position.set(x, y, z);
          _dummy.scale.set(1, streakLenMul[i] * (0.85 + squallBurst * 0.45 + intensityBoost * 0.5), 1);
          _dummy.updateMatrix();
          streakMesh.setMatrixAt(i, _dummy.matrix);
        }
        streakMesh.instanceMatrix.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 4. Update Floating Wind Leaves / Petals / Cinders (Cyclone Vortex Physics)
      // -----------------------------------------------------------------------
      if (leafSpec && leafMesh && leafPos && leafRot && leafRotVel && leafScale && leafPhase) {
        const n = leafSpec.count;
        const windSpeedBoost = 1.0 + intensityBoost * 1.2 + squallBurst * 0.48;

        for (let i = 0; i < n; i++) {
          const idx = i * 3;
          const ph = leafPhase[i];
          const flutter = Math.sin(elapsed * leafSpec.flutterSpeed + ph);
          const eddy = Math.cos(elapsed * (leafSpec.flutterSpeed * 0.48) + ph * 1.7);

          let vx = (windX * leafSpec.windFactor + eddy * 0.85) * windSpeedBoost;
          let vy = -leafSpec.fallSpeed + flutter * (leafSpec.isAshCinder ? 0.6 : 0.48);
          let vz = (windZ * leafSpec.windFactor + flutter * 0.72) * windSpeedBoost;
          let spinBoost = 1.0;

          // Swirling gale leaf vortex!
          if (vortex) {
            for (let v = 0; v < vortexCount; v++) {
              const dx = leafPos[idx] - _vortexX[v];
              const dz = leafPos[idx + 2] - _vortexZ[v];
              const distSq = dx * dx + dz * dz;
              if (distSq < vortex.radius * vortex.radius && distSq > 0.04) {
                const dist = Math.sqrt(distSq);
                const falloff = (1.0 - dist / vortex.radius) * (0.7 + intensityBoost * 0.6 + squallBurst * 0.45);
                const invD = 1.0 / dist;
                const spinDir = v % 2 === 0 ? 1 : -1;
                vx += (-dz * invD * vortex.swirlStrength * spinDir - dx * invD * vortex.pullStrength) * falloff;
                vz += (dx * invD * vortex.swirlStrength * spinDir - dz * invD * vortex.pullStrength) * falloff;
                vy += vortex.updraftStrength * falloff;
                spinBoost += falloff * 2.4;
              }
            }
          }

          let x = leafPos[idx] + vx * dt;
          let y = leafPos[idx + 1] + vy * dt;
          let z = leafPos[idx + 2] + vz * dt;

          const groundY = Math.abs(x) <= 8.9 && Math.abs(z) <= 5.9 ? getGroundHeight(x, z) + 0.08 : -1.2;
          if (leafSpec.fallSpeed >= 0 && y < groundY) {
            y = 5.9 + Math.random() * 1.5;
            x = (Math.random() - 0.5) * 19.5 - Math.sign(windX || 1) * 2.5;
            z = (Math.random() - 0.5) * 13.0;
          } else if (y > 7.6) {
            y = leafSpec.fallSpeed < 0 ? -1.2 + Math.random() * 0.8 : 0.4 + Math.random() * 1.4;
            x = (Math.random() - 0.5) * 19.5;
            z = (Math.random() - 0.5) * 13.0;
          }

          if (x > 11.4) x = -11.4;
          else if (x < -11.4) x = 11.4;
          if (z > 8.0) z = -8.0;
          else if (z < -8.0) z = 8.0;

          leafPos[idx] = x;
          leafPos[idx + 1] = y;
          leafPos[idx + 2] = z;

          leafRot[idx] += (leafRotVel[idx] + flutter * 2.1) * spinBoost * dt;
          leafRot[idx + 1] += (leafRotVel[idx + 1] + eddy * 1.8) * spinBoost * dt;
          leafRot[idx + 2] += leafRotVel[idx + 2] * spinBoost * dt;

          _dummy.position.set(x, y, z);
          _dummy.rotation.set(leafRot[idx], leafRot[idx + 1], leafRot[idx + 2]);
          _dummy.scale.setScalar(leafScale[i]);
          _dummy.updateMatrix();
          leafMesh.setMatrixAt(i, _dummy.matrix);
        }
        leafMesh.instanceMatrix.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 5. Update Sweeping Elemental Wind Ribbons
      // -----------------------------------------------------------------------
      if (ribbonSpec && ribbons.length > 0) {
        const w = ribbonSpec.width;
        const speedMul = 1.0 + intensityBoost * 0.85 + squallBurst * 0.55;

        for (let r = 0; r < ribbons.length; r++) {
          const rb = ribbons[r];
          rb.mat.uniforms.uTime.value = elapsed;
          rb.mat.uniforms.uBoost.value = intensityBoost + squallBurst * 0.35;

          rb.baseX += rb.signDir * rb.speed * speedMul * dt;
          rb.baseY += ribbonSpec.verticalRise * speedMul * dt;

          if (rb.signDir > 0 && rb.baseX > 15.0) {
            rb.baseX = -15.0;
            rb.baseY = THREE.MathUtils.lerp(ribbonSpec.yMin, ribbonSpec.yMax, Math.random());
            rb.baseZ = (Math.random() - 0.5) * 11.5;
          } else if (rb.signDir < 0 && rb.baseX < -15.0) {
            rb.baseX = 15.0;
            rb.baseY = THREE.MathUtils.lerp(ribbonSpec.yMin, ribbonSpec.yMax, Math.random());
            rb.baseZ = (Math.random() - 0.5) * 11.5;
          }
          if (rb.baseY > ribbonSpec.yMax + 1.4) rb.baseY = ribbonSpec.yMin;
          if (rb.baseY < ribbonSpec.yMin - 0.8) rb.baseY = ribbonSpec.yMax;

          const posAttr = rb.geo.attributes.position as THREE.BufferAttribute;
          const verts = posAttr.array as Float32Array;

          for (let s = 0; s <= RIBBON_SEGS; s++) {
            const u = s / RIBBON_SEGS;
            const taper = Math.sin(u * Math.PI);
            const px = rb.baseX - rb.signDir * u * rb.length;
            const spiralAngle = u * Math.PI * 3.0 + elapsed * 3.2 + rb.phase;
            const py = rb.baseY + Math.sin(spiralAngle) * rb.radius * (0.55 + ribbonSpec.spiralAmp);
            const pz = rb.baseZ + Math.cos(spiralAngle) * rb.radius * 0.72;
            const halfW = w * (0.25 + taper * 0.95);

            const vIdx = s * 6;
            verts[vIdx] = px;
            verts[vIdx + 1] = py - halfW;
            verts[vIdx + 2] = pz;
            verts[vIdx + 3] = px;
            verts[vIdx + 4] = py + halfW;
            verts[vIdx + 5] = pz + Math.sin(spiralAngle) * halfW * 0.5;
          }
          posAttr.needsUpdate = true;
        }
      }

      // -----------------------------------------------------------------------
      // 6. Update Atmospheric Storm Mist / Volcanic Ash Smoke Puffs
      // -----------------------------------------------------------------------
      if (mistSpec && mistGeo && mistMat && mistPos && mistSpeed) {
        mistMat.uniforms.uTime.value = elapsed;
        mistMat.uniforms.uBoost.value = intensityBoost;

        const posAttr = mistGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const mn = mistPos.length / 3;
        const riseSmoke = mistSpec.normalBlend ? 0.35 : 0;

        for (let i = 0; i < mn; i++) {
          const idx = i * 3;
          let x = arr[idx] + windX * 0.65 * mistSpeed[i] * dt;
          let y = arr[idx + 1] + (Math.sin(elapsed * 0.8 + i) * 0.1 + riseSmoke * mistSpeed[i]) * dt;
          let z = arr[idx + 2] + windZ * 0.65 * mistSpeed[i] * dt;

          if (x > 12.2) x = -12.2;
          else if (x < -12.2) x = 12.2;
          if (z > 8.6) z = -8.6;
          else if (z < -8.6) z = 8.6;
          if (riseSmoke > 0 && y > mistSpec.yMax + 1.2) {
            y = mistSpec.yMin;
            x = (Math.random() - 0.5) * 20.0;
          }

          arr[idx] = x;
          arr[idx + 1] = y;
          arr[idx + 2] = z;
        }
        posAttr.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 7. Update Celestial Shooting Stars / Meteors (Devas & Isla ni Cassiopea)
      // -----------------------------------------------------------------------
      if (meteorSpec && meteorMesh && meteorPos && meteorVel && meteorAge && meteorWait && meteorLife) {
        const mc = meteorSpec.count;
        for (let i = 0; i < mc; i++) {
          const idx = i * 3;
          if (meteorWait[i] > 0) {
            meteorWait[i] -= dt * (1.0 + intensityBoost * 0.85);
            if (meteorWait[i] <= 0) {
              meteorAge[i] = 0;
              meteorLife[i] = 0.65 + Math.random() * 0.55;
              const startX = -11.0 + Math.random() * 14.0;
              const startY = THREE.MathUtils.lerp(meteorSpec.yStartMin, meteorSpec.yStartMax, Math.random());
              const startZ = -10.5 - Math.random() * 6.0;
              meteorPos[idx] = startX;
              meteorPos[idx + 1] = startY;
              meteorPos[idx + 2] = startZ;

              meteorVel[idx] = meteorSpec.speed * (0.72 + Math.random() * 0.25);
              meteorVel[idx + 1] = -meteorSpec.speed * (0.52 + Math.random() * 0.2);
              meteorVel[idx + 2] = meteorSpec.speed * 0.14;
            }
            _dummy.position.set(0, -25, 0);
            _dummy.scale.setScalar(0.001);
            _dummy.updateMatrix();
            meteorMesh.setMatrixAt(i, _dummy.matrix);
          } else {
            meteorAge[i] += dt;
            if (meteorAge[i] >= meteorLife[i]) {
              meteorWait[i] = THREE.MathUtils.lerp(meteorSpec.intervalMin, meteorSpec.intervalMax, Math.random());
              _dummy.position.set(0, -25, 0);
              _dummy.scale.setScalar(0.001);
              _dummy.updateMatrix();
              meteorMesh.setMatrixAt(i, _dummy.matrix);
            } else {
              meteorPos[idx] += meteorVel[idx] * dt;
              meteorPos[idx + 1] += meteorVel[idx + 1] * dt;
              meteorPos[idx + 2] += meteorVel[idx + 2] * dt;

              const p = meteorAge[i] / meteorLife[i];
              const fade = Math.sin(p * Math.PI);
              _meteorDir.set(meteorVel[idx], meteorVel[idx + 1], meteorVel[idx + 2]).normalize();
              _dummy.quaternion.setFromUnitVectors(_upAxis, _meteorDir);
              _dummy.position.set(meteorPos[idx], meteorPos[idx + 1], meteorPos[idx + 2]);
              _dummy.scale.set(0.6 + fade * 0.9, meteorSpec.length * (0.65 + fade * 0.5), 0.6 + fade * 0.9);
              _dummy.updateMatrix();
              meteorMesh.setMatrixAt(i, _dummy.matrix);
            }
          }
        }
        meteorMesh.instanceMatrix.needsUpdate = true;
      }

      // -----------------------------------------------------------------------
      // 8. Update Rain Streaks, Ground Splashes, and Lightning Flashes
      // -----------------------------------------------------------------------
      if (
        rainSpec &&
        rainMesh &&
        splashMesh &&
        rainPos &&
        rainSpeedMul &&
        rainLenMul &&
        splashPos &&
        splashAge &&
        splashLife
      ) {
        const n = rainSpec.dropCount;
        const rainIntensity = 0.85 + 0.35 * stormFront + squallBurst * 0.32 + intensityBoost * 0.45;
        const dropVx = windX * rainSpec.windSlope;
        const dropVz = windZ * rainSpec.windSlope;
        const fallV = -rainSpec.fallSpeed * rainIntensity;

        _dropDir.set(dropVx, fallV, dropVz).normalize();
        _dummy.quaternion.setFromUnitVectors(_upAxis, _dropDir);

        for (let i = 0; i < n; i++) {
          const idx = i * 3;
          const mul = rainSpeedMul[i];
          let x = rainPos[idx] + dropVx * mul * dt;
          let y = rainPos[idx + 1] + fallV * mul * dt;
          let z = rainPos[idx + 2] + dropVz * mul * dt;

          const onPlatform = Math.abs(x) <= 8.75 && Math.abs(z) <= 5.75;
          const hitY = onPlatform ? getGroundHeight(x, z) + 0.02 : -2.25;

          if (y <= hitY) {
            if (onPlatform) {
              const sIdx = nextSplashCursor;
              nextSplashCursor = (nextSplashCursor + 1) % rainSpec.splashCount;
              splashPos[sIdx * 3] = x;
              splashPos[sIdx * 3 + 1] = hitY;
              splashPos[sIdx * 3 + 2] = z;
              splashAge[sIdx] = 0;
              splashLife[sIdx] = 0.22 + Math.random() * 0.12;
            }
            y = 9.4 + Math.random() * 2.4;
            x = (Math.random() - 0.5) * 21.0 - Math.sign(dropVx || 1) * 1.5;
            z = (Math.random() - 0.5) * 14.5;
          }

          if (x > 11.5) x = -11.5;
          else if (x < -11.5) x = 11.5;
          if (z > 8.2) z = -8.2;
          else if (z < -8.2) z = 8.2;

          rainPos[idx] = x;
          rainPos[idx + 1] = y;
          rainPos[idx + 2] = z;

          _dummy.position.set(x, y, z);
          _dummy.scale.set(1, rainLenMul[i] * rainIntensity, 1);
          _dummy.updateMatrix();
          rainMesh.setMatrixAt(i, _dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;

        _dummy.rotation.set(0, 0, 0);
        for (let s = 0; s < rainSpec.splashCount; s++) {
          if (splashAge[s] >= splashLife[s]) {
            _dummy.position.set(0, -10, 0);
            _dummy.scale.setScalar(0.001);
            _dummy.updateMatrix();
            splashMesh.setMatrixAt(s, _dummy.matrix);
            splashMesh.setColorAt(s, _splashBlack);
            continue;
          }
          splashAge[s] += dt;
          const p = Math.min(1.0, splashAge[s] / splashLife[s]);
          const sc = 0.4 + p * 2.1;
          const fade = (1.0 - p) * (1.0 - p);
          _dummy.position.set(splashPos[s * 3], splashPos[s * 3 + 1], splashPos[s * 3 + 2]);
          _dummy.scale.set(sc, 1, sc);
          _dummy.updateMatrix();
          splashMesh.setMatrixAt(s, _dummy.matrix);

          _splashColor.copy(_splashBaseColor).multiplyScalar(fade);
          splashMesh.setColorAt(s, _splashColor);
        }
        splashMesh.instanceMatrix.needsUpdate = true;
        if (splashMesh.instanceColor) splashMesh.instanceColor.needsUpdate = true;

        if (rainSpec.hasLightning && lightningLight) {
          lightningTimer -= dt;
          if (lightningTimer <= 0 && !lightningActive) {
            lightningActive = true;
            lightningStrobeTime = 0;
            lightningTimer = 7.5 + Math.random() * 7.5 - intensityBoost * 3.0;
          }

          if (lightningActive) {
            lightningStrobeTime += dt;
            if (lightningStrobeTime < 0.05) {
              lightningPulse = 1.0;
            } else if (lightningStrobeTime < 0.08) {
              lightningPulse = 0.15;
            } else if (lightningStrobeTime < 0.17) {
              lightningPulse = 0.85;
            } else if (lightningStrobeTime < 0.35) {
              const decay = (0.35 - lightningStrobeTime) / 0.18;
              lightningPulse = decay * decay * 0.85;
            } else {
              lightningActive = false;
              lightningPulse = 0;
            }
            lightningLight.intensity = lightningPulse * (3.9 + intensityBoost * 2.4);
          } else if (lightningLight.intensity > 0) {
            lightningLight.intensity = 0;
          }
        }
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      lights.forEach((l) => l.dispose());
    },
  };
}
