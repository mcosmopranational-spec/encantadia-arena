import * as THREE from 'three';

export interface MaterialLibrary {
  skin: THREE.MeshPhysicalMaterial;
  skin2: THREE.MeshPhysicalMaterial;
  lipRose: THREE.MeshStandardMaterial;
  sclera: THREE.MeshPhysicalMaterial;
  pupil: THREE.MeshPhysicalMaterial;
  irisBlue: THREE.MeshPhysicalMaterial;
  irisBrown: THREE.MeshPhysicalMaterial;
  irisHazel: THREE.MeshPhysicalMaterial;
  irisGreen: THREE.MeshPhysicalMaterial;
  irisViolet: THREE.MeshPhysicalMaterial;
  irisAmber: THREE.MeshPhysicalMaterial;
  hairDark: THREE.MeshPhysicalMaterial;
  hairBrown: THREE.MeshPhysicalMaterial;
  hairSilver: THREE.MeshPhysicalMaterial;
  hairGold: THREE.MeshPhysicalMaterial;
  hairCrimson: THREE.MeshPhysicalMaterial;
  hairViolet: THREE.MeshPhysicalMaterial;
  hairEmerald: THREE.MeshPhysicalMaterial;
  black: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  leather: THREE.MeshStandardMaterial;
  crimson: THREE.MeshPhysicalMaterial;
  ice: THREE.MeshPhysicalMaterial;
  violet: THREE.MeshPhysicalMaterial;
  green: THREE.MeshPhysicalMaterial;
  ember: THREE.MeshPhysicalMaterial;
  bone: THREE.MeshStandardMaterial;
  storm: THREE.MeshPhysicalMaterial;
  water: THREE.MeshPhysicalMaterial;
  air: THREE.MeshPhysicalMaterial;
  lunar: THREE.MeshPhysicalMaterial;
  sunGold: THREE.MeshPhysicalMaterial;
  eyeRed: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  cliffStone: THREE.MeshStandardMaterial;
  rune: THREE.MeshStandardMaterial;
  lava: THREE.MeshPhysicalMaterial;
  daisSteel: THREE.MeshPhysicalMaterial;
  clothIce: THREE.MeshPhysicalMaterial;
  clothEarth: THREE.MeshPhysicalMaterial;
  clothWater: THREE.MeshPhysicalMaterial;
  clothAir: THREE.MeshPhysicalMaterial;
  clothFire: THREE.MeshPhysicalMaterial;
  clothRoyal: THREE.MeshPhysicalMaterial;
  clothOracle: THREE.MeshPhysicalMaterial;
  clothVoid: THREE.MeshPhysicalMaterial;
  clothSoul: THREE.MeshPhysicalMaterial;
  clothEmpress: THREE.MeshPhysicalMaterial;
  clothVenom: THREE.MeshPhysicalMaterial;
  armorPurpleSnake: THREE.MeshPhysicalMaterial;
  clothDivine: THREE.MeshPhysicalMaterial;
  clothDragon: THREE.MeshPhysicalMaterial;
  clothLunar: THREE.MeshPhysicalMaterial;
  armorMoonWhite: THREE.MeshPhysicalMaterial;
  clothBrown: THREE.MeshPhysicalMaterial;
  clothAlenaGreen: THREE.MeshPhysicalMaterial;
  clothAvianBlue: THREE.MeshPhysicalMaterial;
  haliyaIvory: THREE.MeshPhysicalMaterial;
  haliyaCapeLining: THREE.MeshPhysicalMaterial;
  haliyaTealMetal: THREE.MeshPhysicalMaterial;
  haliyaTealGem: THREE.MeshPhysicalMaterial;
  haliyaGoldLace: THREE.MeshPhysicalMaterial;
  haliyaOliveMail: THREE.MeshPhysicalMaterial;
  pirenaCrimsonSilk: THREE.MeshPhysicalMaterial;
  pirenaStripedCape: THREE.MeshPhysicalMaterial;
  pirenaSheerBlack: THREE.MeshPhysicalMaterial;
  pirenaCrimsonArmor: THREE.MeshPhysicalMaterial;
  pirenaAntiqueGold: THREE.MeshPhysicalMaterial;
  pirenaHairPinkRed: THREE.MeshPhysicalMaterial;
  pirenaRubyGem: THREE.MeshPhysicalMaterial;
  amihanIvory: THREE.MeshPhysicalMaterial;
  amihanRoyalBlue: THREE.MeshPhysicalMaterial;
  amihanSageDrape: THREE.MeshPhysicalMaterial;
  amihanBodiceFiligree: THREE.MeshPhysicalMaterial;
  amihanSilverArmor: THREE.MeshPhysicalMaterial;
  amihanSapphireBlue: THREE.MeshPhysicalMaterial;
  amihanIceChiffon: THREE.MeshPhysicalMaterial;
  amihanGoldTabard: THREE.MeshPhysicalMaterial;
  aguaFinIridescent: THREE.MeshPhysicalMaterial;
  aguaPearlFan: THREE.MeshPhysicalMaterial;
  aguaSeaMistCape: THREE.MeshPhysicalMaterial;
  aguaBronzeBelt: THREE.MeshPhysicalMaterial;
  aguaJadeGreen: THREE.MeshPhysicalMaterial;
  alenaPineSilk: THREE.MeshPhysicalMaterial;
  alenaEmeraldFiligree: THREE.MeshPhysicalMaterial;
  alenaForestChiffon: THREE.MeshPhysicalMaterial;
  alenaSeaMesh: THREE.MeshPhysicalMaterial;
  alenaEmeraldArmor: THREE.MeshPhysicalMaterial;
  alenaEmeraldGem: THREE.MeshPhysicalMaterial;
  mitenaHairChampagne: THREE.MeshPhysicalMaterial;
  mitenaPearlSequin: THREE.MeshPhysicalMaterial;
  mitenaLilacCape: THREE.MeshPhysicalMaterial;
  mitenaCrystalShard: THREE.MeshPhysicalMaterial;
  mitenaGoldBoot: THREE.MeshPhysicalMaterial;
  mitenaFrostScale: THREE.MeshPhysicalMaterial;
  mitenaPewterCrown: THREE.MeshPhysicalMaterial;
  mitenaEsperantoCore: THREE.MeshPhysicalMaterial;
  danayaLeatherBrocade: THREE.MeshPhysicalMaterial;
  danayaGoldArmor: THREE.MeshPhysicalMaterial;
  danayaGreenGem: THREE.MeshPhysicalMaterial;
  danayaBrownHair: THREE.MeshPhysicalMaterial;
  avriaImperialSilk: THREE.MeshPhysicalMaterial;
  avriaImperialArmor: THREE.MeshPhysicalMaterial;
  avriaGold: THREE.MeshPhysicalMaterial;
  avriaGem: THREE.MeshPhysicalMaterial;
  avriaHairAuburn: THREE.MeshPhysicalMaterial;
  cassiopeaBlueSilk: THREE.MeshPhysicalMaterial;
  cassiopeaGoldArmor: THREE.MeshPhysicalMaterial;
  cassiopeaSheerCape: THREE.MeshPhysicalMaterial;
  cassiopeaEnamelTurquoise: THREE.MeshPhysicalMaterial;
  cassiopeaEnamelRed: THREE.MeshPhysicalMaterial;
  cassiopeaGladiatorCream: THREE.MeshPhysicalMaterial;
  etherRobeCrimson: THREE.MeshPhysicalMaterial;
  etherRobeGoldBrocade: THREE.MeshPhysicalMaterial;
  etherGlossyBlackCuirass: THREE.MeshPhysicalMaterial;
  etherHornBronze: THREE.MeshPhysicalMaterial;
  etherSideVeil: THREE.MeshPhysicalMaterial;
  etherWarriorCuirass: THREE.MeshPhysicalMaterial;
  etherWarriorTrim: THREE.MeshPhysicalMaterial;
  etherWarriorSpine: THREE.MeshPhysicalMaterial;
  etherWarriorUnderSuit: THREE.MeshPhysicalMaterial;
  etherVenomGreen: THREE.MeshPhysicalMaterial;
  // Sinaunang Kambal-Diwa: Celebes (Tubig)
  celebesWaterOrganza: THREE.MeshPhysicalMaterial;
  celebesIridescentBodice: THREE.MeshPhysicalMaterial;
  celebesPearlCoif: THREE.MeshPhysicalMaterial;
  celebesDeepSeaChoker: THREE.MeshPhysicalMaterial;
  celebesWarriorPlate: THREE.MeshPhysicalMaterial;
  // Sinaunang Kambal-Diwa: Harahem (Lupa)
  harahemHornBronze: THREE.MeshPhysicalMaterial;
  harahemIvoryGown: THREE.MeshPhysicalMaterial;
  harahemGoldStole: THREE.MeshPhysicalMaterial;
  harahemTerracottaCape: THREE.MeshPhysicalMaterial;
  harahemHemOlive: THREE.MeshPhysicalMaterial;
  harahemWarriorJade: THREE.MeshPhysicalMaterial;
  // Sinaunang Kambal-Diwa: Erenea (Hangin)
  ereneaWingCrown: THREE.MeshPhysicalMaterial;
  ereneaStarCape: THREE.MeshPhysicalMaterial;
  ereneaCyanBralette: THREE.MeshPhysicalMaterial;
  ereneaSlitSkirt: THREE.MeshPhysicalMaterial;
  ereneaStarGem: THREE.MeshPhysicalMaterial;
  ereneaWarriorArmor: THREE.MeshPhysicalMaterial;
  // Sinaunang Kambal-Diwa: Lavanea (Apoy)
  lavaneaSunCrown: THREE.MeshPhysicalMaterial;
  lavaneaSolarBodice: THREE.MeshPhysicalMaterial;
  lavaneaFlameBracer: THREE.MeshPhysicalMaterial;
  lavaneaEruptingFlame: THREE.MeshPhysicalMaterial;
  lavaneaMagmaSkirt: THREE.MeshPhysicalMaterial;
  lavaneaFlameTrain: THREE.MeshPhysicalMaterial;
  lavaneaWarriorObsidian: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

function createVolcanicTextures(maxAniso: number, repeat = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  cctx.fillStyle = '#171a24';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, size, size);

  const cols = repeat;
  const rows = repeat;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * cw;
      const cy = (r + 0.5) * ch;

      cctx.fillStyle = '#0f1118';
      cctx.beginPath();
      cctx.arc(cx, cy, cw * 0.42, 0, Math.PI * 2);
      cctx.fill();

      bctx.fillStyle = '#606060';
      bctx.beginPath();
      bctx.arc(cx, cy, cw * 0.42, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

function createBrushedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 2) {
    const shade = 112 + ((i * 37) % 42);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, i, size, 1);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 64; i++) {
    const y = (i * 53) % size;
    const x = (i * 97) % size;
    ctx.fillRect(x, y, 120 + (i % 90), 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createSkinMicroBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  // Subtle organic micro-pore stipple (deterministic pseudo-random)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.1;
    const bright = rand() > 0.5 ? 148 : 108;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},0.22)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createHairStrandBump(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6f6f6f';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 3) {
    const wave = Math.sin(x * 0.19) * 18 + Math.cos(x * 0.43) * 12;
    const val = Math.max(40, Math.min(240, Math.round(135 + wave + ((x * 29) % 55) - 22)));
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.fillRect(x, 0, 2, size);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let x = 0; x < size; x += 17) {
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRoyalBrocadeTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Neutral luminous silk base so material.color determines the true fabric hue
  ctx.fillStyle = '#ebedf2';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(0, y, size, 6);
    ctx.fillStyle = 'rgba(180, 184, 198, 0.22)';
    ctx.fillRect(0, y + 16, size, 3);
    bctx.fillStyle = '#b4b4b4';
    bctx.fillRect(0, y, size, 5);
  }
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x, 0, 5, size);
    bctx.fillStyle = '#a4a4a4';
    bctx.fillRect(x, 0, 4, size);
  }

  // Subtle woven diamond filigree motif
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#d4d4d4';
  bctx.lineWidth = 2;
  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y + 4);
      ctx.lineTo(x + step - 4, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step - 4);
      ctx.lineTo(x + 4, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(x + step * 0.5, y + 4);
      bctx.lineTo(x + step - 4, y + step * 0.5);
      bctx.lineTo(x + step * 0.5, y + step - 4);
      bctx.lineTo(x + 4, y + step * 0.5);
      bctx.closePath();
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createScaleArmorTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Luminous silver-white neutral armor base so material.color tints cleanly
  ctx.fillStyle = '#dde2ea';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const cols = 10;
  const rows = 10;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2) * 0.5) * cw;
      const cy = (r + 0.5) * ch;

      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f6fa' : '#cfd6e2';
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.46, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#9aa2b2';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      bctx.fillStyle = '#d4d4d4';
      bctx.beginPath();
      bctx.arc(cx, cy, cw * 0.44, 0, Math.PI);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createSnakeSkinTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = '#d6c8eb';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, size, size);

  const step = 24;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#efe8fa' : '#c4afe4';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x, y, step, step);
      bctx.fillStyle = '#d0d0d0';
      bctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

function createDaisRuneTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  cctx.fillStyle = '#0c0f17';
  cctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  const drawRuneGeometry = (ctx: CanvasRenderingContext2D, strokeCol: string, lineW: number) => {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lineW;
    for (let i = 3; i > 0; i--) {
      ctx.beginPath();
      ctx.arc(cx, cy, i * 65, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * size * 0.11, cy + Math.sin(a) * size * 0.11);
      ctx.lineTo(cx + Math.cos(a) * size * 0.43, cy + Math.sin(a) * size * 0.43);
      ctx.stroke();
    }
  };

  drawRuneGeometry(cctx, '#11151d', 5);
  drawRuneGeometry(ectx, '#ff4818', 3.5);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAniso;

  return { map, emissiveMap };
}

function createLavaTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  cctx.fillStyle = '#220804';
  cctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#ff3300';
  ectx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAniso;

  return { map, emissiveMap };
}

function createCrimsonStripedCapeTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const stripeH = 32;
  for (let y = 0; y < size; y += stripeH) {
    const isCrimson = Math.floor(y / stripeH) % 2 === 0;
    ctx.fillStyle = isCrimson ? '#9e1925' : '#181820';
    ctx.fillRect(0, y, size, stripeH);
    ctx.fillStyle = 'rgba(220, 178, 86, 0.35)';
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAmihanFiligreeTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe9db';
  ctx.fillRect(0, 0, size, size);

  // Swirling royal sapphire & champagne-gold filigree embroidery
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cx = (c + 0.5) * (size / 8);
      const cy = (r + 0.5) * (size / 8);
      ctx.strokeStyle = '#1e54b5';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 1.5);
      ctx.stroke();

      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx + 6, cy + 6, 12, Math.PI * 0.4, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAmihanTabardTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#183f92';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = '#e6c050';
    ctx.fillRect(x, 0, 5, size);
    ctx.fillStyle = '#a8c8f8';
    ctx.fillRect(x + 14, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAguaSeaFinTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#1fa65a');
  grad.addColorStop(0.35, '#198d7b');
  grad.addColorStop(0.7, '#285db5');
  grad.addColorStop(1, '#589e64');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 14) {
    ctx.fillStyle = x % 28 === 0 ? 'rgba(180, 255, 220, 0.28)' : 'rgba(110, 140, 255, 0.22)';
    ctx.fillRect(x, 0, 5, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAlenaFiligreeTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18543d';
  ctx.fillRect(0, 0, size, size);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cx = (c + 0.5) * (size / 8);
      const cy = (r + 0.5) * (size / 8);
      ctx.strokeStyle = '#38c78a';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 1.4);
      ctx.stroke();

      ctx.strokeStyle = '#e5c158';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAlenaSeaMeshTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#154d39';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#8be8ca';
  ctx.lineWidth = 2.2;
  const step = 32;
  for (let y = -size; y < size * 2; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size, y);
    ctx.lineTo(0, y + size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMitenaSequinTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 20) {
    for (let x = 0; x < size; x += 20) {
      ctx.fillStyle = ((x + y) / 20) % 2 === 0 ? '#ffffff' : '#ebd8a4';
      ctx.beginPath();
      ctx.arc(x + 10, y + 10, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMitenaFrostScaleTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = '#cfe5f5';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const step = 42;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      cctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#eef7ff' : '#bdd8ed';
      cctx.beginPath();
      cctx.arc(x + step * 0.5, y + step * 0.5, step * 0.44, 0, Math.PI);
      cctx.fill();
      cctx.strokeStyle = '#6290b5';
      cctx.lineWidth = 2.0;
      cctx.stroke();

      bctx.fillStyle = '#d4d4d4';
      bctx.beginPath();
      bctx.arc(x + step * 0.5, y + step * 0.5, step * 0.42, 0, Math.PI);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createDanayaBrocadeTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#a87448';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(92, 54, 24, 0.45)' : 'rgba(244, 198, 98, 0.45)';
    ctx.fillRect(x, 0, 10, size);
  }

  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 12; col++) {
      const cx = (col + 0.5) * (size / 12);
      const cy = (row + 0.5) * (size / 12);
      ctx.strokeStyle = '#f5d061';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function rgb(r: number, g: number, b: number): THREE.Color {
  return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const volcanic = createVolcanicTextures(maxAniso, 4);
  const cliffVolcanic = createVolcanicTextures(maxAniso, 10);
  const brushed = createBrushedMetalTexture(maxAniso);
  const skinMicroBump = createSkinMicroBumpTexture(maxAniso);
  const hairBump = createHairStrandBump(maxAniso);
  const brocade = createRoyalBrocadeTextures(maxAniso);
  const scales = createScaleArmorTextures(maxAniso);
  const snakeSkin = createSnakeSkinTextures(maxAniso);
  const daisTex = createDaisRuneTexture(maxAniso);
  const lavaTex = createLavaTexture(maxAniso);
  const pirenaStripeTex = createCrimsonStripedCapeTexture(maxAniso);
  const amihanFiligreeTex = createAmihanFiligreeTexture(maxAniso);
  const amihanTabardTex = createAmihanTabardTexture(maxAniso);
  const aguaFinTex = createAguaSeaFinTexture(maxAniso);
  const alenaFiligreeTex = createAlenaFiligreeTexture(maxAniso);
  const alenaSeaMeshTex = createAlenaSeaMeshTexture(maxAniso);
  const mitenaSequinTex = createMitenaSequinTexture(maxAniso);
  const mitenaFrostTex = createMitenaFrostScaleTexture(maxAniso);
  const danayaBrocadeTex = createDanayaBrocadeTexture(maxAniso);

  const skin = new THREE.MeshPhysicalMaterial({
    color: rgb(0.97, 0.79, 0.67),
    bumpMap: skinMicroBump,
    bumpScale: 0.004,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.62,
    sheenColor: rgb(1.0, 0.66, 0.56),
    clearcoat: 0.08,
    clearcoatRoughness: 0.68,
  });

  const skin2 = new THREE.MeshPhysicalMaterial({
    color: rgb(0.92, 0.73, 0.60),
    bumpMap: skinMicroBump,
    bumpScale: 0.004,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.28,
    sheenRoughness: 0.65,
    sheenColor: rgb(0.96, 0.62, 0.52),
    clearcoat: 0.07,
    clearcoatRoughness: 0.70,
  });

  const lipRose = new THREE.MeshStandardMaterial({
    color: rgb(0.76, 0.32, 0.32),
    roughness: 0.26,
  });

  const sclera = new THREE.MeshPhysicalMaterial({
    color: rgb(0.97, 0.96, 0.95),
    roughness: 0.08,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
  });

  const pupil = new THREE.MeshPhysicalMaterial({
    color: rgb(0.02, 0.022, 0.03),
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const makeIris = (r: number, g: number, b: number) =>
    new THREE.MeshPhysicalMaterial({
      color: rgb(r, g, b),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

  const irisBlue = makeIris(0.14, 0.44, 0.76);
  const irisBrown = makeIris(0.26, 0.13, 0.07);
  const irisHazel = makeIris(0.45, 0.31, 0.12);
  const irisGreen = makeIris(0.10, 0.46, 0.28);
  const irisViolet = makeIris(0.40, 0.20, 0.66);
  const irisAmber = makeIris(0.68, 0.42, 0.10);

  const makeHair = (r: number, g: number, b: number, sheenTint: THREE.Color) =>
    new THREE.MeshPhysicalMaterial({
      color: rgb(r, g, b),
      bumpMap: hairBump,
      bumpScale: 0.024,
      roughness: 0.30,
      metalness: 0.18,
      sheen: 0.88,
      sheenRoughness: 0.32,
      sheenColor: sheenTint,
      clearcoat: 0.28,
      clearcoatRoughness: 0.38,
    });

  const hairDark = makeHair(0.065, 0.055, 0.075, rgb(0.32, 0.34, 0.48));
  const hairBrown = makeHair(0.16, 0.09, 0.055, rgb(0.55, 0.36, 0.22));
  const hairSilver = makeHair(0.84, 0.91, 0.98, rgb(0.72, 0.92, 1.0));
  const hairGold = makeHair(0.86, 0.68, 0.28, rgb(1.0, 0.9, 0.55));
  const hairCrimson = makeHair(0.24, 0.04, 0.05, rgb(0.85, 0.22, 0.16));
  const hairViolet = makeHair(0.22, 0.10, 0.34, rgb(0.72, 0.42, 0.98));
  const hairEmerald = makeHair(0.04, 0.16, 0.11, rgb(0.24, 0.85, 0.56));

  const black = new THREE.MeshPhysicalMaterial({ color: rgb(0.11, 0.13, 0.17), bumpMap: brushed, bumpScale: 0.008, metalness: 0.82, roughness: 0.22, clearcoat: 0.35, clearcoatRoughness: 0.18 });
  const steel = new THREE.MeshPhysicalMaterial({ color: rgb(0.46, 0.52, 0.62), bumpMap: brushed, bumpScale: 0.010, metalness: 0.92, roughness: 0.16, clearcoat: 0.42, clearcoatRoughness: 0.14 });
  const gold = new THREE.MeshPhysicalMaterial({ color: rgb(0.95, 0.72, 0.26), bumpMap: brushed, bumpScale: 0.010, metalness: 0.93, roughness: 0.17, clearcoat: 0.48, clearcoatRoughness: 0.12 });
  const leather = new THREE.MeshStandardMaterial({ color: rgb(0.26, 0.14, 0.10), bumpMap: skinMicroBump, bumpScale: 0.016, roughness: 0.58 });
  const crimson = new THREE.MeshPhysicalMaterial({ color: rgb(0.72, 0.07, 0.11), bumpMap: brushed, bumpScale: 0.006, metalness: 0.52, roughness: 0.20, clearcoat: 0.45, clearcoatRoughness: 0.14 });
  const ice = new THREE.MeshPhysicalMaterial({ color: rgb(0.26, 0.74, 0.96), metalness: 0.32, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04 });
  const violet = new THREE.MeshPhysicalMaterial({ color: rgb(0.52, 0.16, 0.82), metalness: 0.50, roughness: 0.18, clearcoat: 0.55, clearcoatRoughness: 0.12 });
  const green = new THREE.MeshPhysicalMaterial({ color: rgb(0.10, 0.62, 0.28), metalness: 0.46, roughness: 0.20, clearcoat: 0.5, clearcoatRoughness: 0.14 });
  const ember = new THREE.MeshPhysicalMaterial({ color: rgb(0.78, 0.26, 0.06), metalness: 0.50, roughness: 0.20, clearcoat: 0.42, clearcoatRoughness: 0.16 });
  const bone = new THREE.MeshStandardMaterial({ color: rgb(0.84, 0.79, 0.68), bumpMap: skinMicroBump, bumpScale: 0.01, roughness: 0.44 });
  const storm = new THREE.MeshPhysicalMaterial({ color: rgb(0.14, 0.68, 0.78), metalness: 0.52, roughness: 0.16, clearcoat: 0.55, clearcoatRoughness: 0.1 });
  const water = new THREE.MeshPhysicalMaterial({ color: rgb(0.10, 0.68, 0.92), metalness: 0.38, roughness: 0.10, clearcoat: 0.95, clearcoatRoughness: 0.05 });
  const air = new THREE.MeshPhysicalMaterial({ color: rgb(0.78, 0.94, 1.0), metalness: 0.46, roughness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.08 });
  const lunar = new THREE.MeshPhysicalMaterial({ color: rgb(0.92, 0.98, 1.0), bumpMap: brushed, bumpScale: 0.008, metalness: 0.76, roughness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.06 });
  const sunGold = new THREE.MeshPhysicalMaterial({ color: rgb(1.0, 0.85, 0.28), bumpMap: brushed, bumpScale: 0.01, metalness: 0.94, roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const eyeRed = new THREE.MeshStandardMaterial({ color: rgb(0.85, 0.04, 0.05), roughness: 0.12 });
  const stone = new THREE.MeshStandardMaterial({ color: rgb(0.11, 0.12, 0.155), map: volcanic.map });
  const cliffStone = new THREE.MeshStandardMaterial({ color: rgb(0.085, 0.095, 0.13), map: cliffVolcanic.map });
  const rune = new THREE.MeshStandardMaterial({ color: rgb(0.36, 0.04, 0.015), roughness: 0.26 });
  const lava = new THREE.MeshPhysicalMaterial({ color: rgb(0.25, 0.04, 0.01), map: lavaTex.map, roughness: 0.3 });
  const daisSteel = new THREE.MeshPhysicalMaterial({ color: rgb(0.17, 0.22, 0.29), map: daisTex.map });

  const makeCloth = (r: number, g: number, b: number) =>
    new THREE.MeshPhysicalMaterial({
      color: rgb(r, g, b),
      map: brocade.map,
      bumpMap: brocade.bumpMap,
      bumpScale: 0.02,
      roughness: 0.44,
      metalness: 0.04,
      sheen: 0.65,
      sheenRoughness: 0.38,
      sheenColor: rgb(Math.min(1, r * 1.18 + 0.12), Math.min(1, g * 1.18 + 0.12), Math.min(1, b * 1.18 + 0.12)),
      side: THREE.DoubleSide,
    });

  const clothIce = makeCloth(0.82, 0.94, 1.0);
  const clothEarth = makeCloth(0.16, 0.62, 0.28);
  const clothWater = makeCloth(0.12, 0.56, 0.86);
  const clothAir = makeCloth(0.42, 0.74, 0.98);
  const clothFire = makeCloth(0.86, 0.14, 0.10);
  const clothRoyal = makeCloth(0.16, 0.66, 0.48);
  const clothOracle = makeCloth(0.48, 0.24, 0.78);
  const clothVoid = makeCloth(0.28, 0.14, 0.48);
  const clothSoul = makeCloth(0.12, 0.56, 0.60);
  const clothEmpress = makeCloth(0.68, 0.14, 0.40);
  const clothVenom = new THREE.MeshPhysicalMaterial({
    color: rgb(0.72, 0.34, 0.98),
    map: snakeSkin.map,
    bumpMap: snakeSkin.bumpMap,
    bumpScale: 0.02,
    roughness: 0.42,
    sheen: 0.6,
    sheenColor: rgb(0.88, 0.58, 1.0),
    side: THREE.DoubleSide,
  });
  const armorPurpleSnake = new THREE.MeshPhysicalMaterial({
    color: rgb(0.56, 0.24, 0.86),
    map: snakeSkin.map,
    bumpMap: snakeSkin.bumpMap,
    bumpScale: 0.02,
    metalness: 0.36,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const clothDivine = makeCloth(0.98, 0.95, 0.88);
  const clothDragon = makeCloth(0.58, 0.15, 0.08);
  const clothLunar = makeCloth(0.97, 0.98, 1.0);
  const armorMoonWhite = new THREE.MeshPhysicalMaterial({ color: rgb(0.95, 0.97, 1.0), metalness: 0.66, roughness: 0.18 });
  const clothBrown = makeCloth(0.64, 0.38, 0.18);
  const clothAlenaGreen = makeCloth(0.12, 0.74, 0.44);
  const clothAvianBlue = makeCloth(0.16, 0.50, 0.94);

  const haliyaIvory = makeCloth(0.95, 0.92, 0.84);
  const haliyaCapeLining = new THREE.MeshPhysicalMaterial({ color: rgb(0.58, 0.55, 0.42), map: brocade.map, roughness: 0.46, side: THREE.DoubleSide });
  const haliyaTealMetal = new THREE.MeshPhysicalMaterial({ color: rgb(0.32, 0.60, 0.58), metalness: 0.76, roughness: 0.22 });
  const haliyaTealGem = new THREE.MeshPhysicalMaterial({ color: rgb(0.46, 0.84, 0.82), roughness: 0.09 });
  const haliyaGoldLace = new THREE.MeshPhysicalMaterial({ color: rgb(0.88, 0.82, 0.64), map: brocade.map, roughness: 0.42, side: THREE.DoubleSide });
  const haliyaOliveMail = makeCloth(0.52, 0.50, 0.34);

  const pirenaCrimsonSilk = makeCloth(0.86, 0.10, 0.15);
  const pirenaStripedCape = new THREE.MeshPhysicalMaterial({ color: rgb(0.96, 0.94, 0.94), map: pirenaStripeTex, roughness: 0.46, side: THREE.DoubleSide });
  const pirenaSheerBlack = new THREE.MeshPhysicalMaterial({ color: rgb(0.14, 0.14, 0.18), transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const pirenaCrimsonArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.76, 0.10, 0.14),
    map: scales.map,
    bumpMap: scales.bumpMap,
    bumpScale: 0.02,
    metalness: 0.36,
    roughness: 0.26,
    side: THREE.DoubleSide,
  });
  const pirenaAntiqueGold = new THREE.MeshPhysicalMaterial({ color: rgb(0.88, 0.68, 0.28), bumpMap: brushed, bumpScale: 0.008, metalness: 0.90, roughness: 0.19, clearcoat: 0.42, clearcoatRoughness: 0.14, side: THREE.DoubleSide });
  const pirenaHairPinkRed = makeHair(0.78, 0.18, 0.30, rgb(0.98, 0.46, 0.58));
  const pirenaRubyGem = new THREE.MeshPhysicalMaterial({ color: rgb(0.86, 0.06, 0.16), emissive: rgb(0.32, 0.02, 0.05), emissiveIntensity: 0.45, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.03 });

  const amihanIvory = makeCloth(0.88, 0.85, 0.76);
  const amihanRoyalBlue = makeCloth(0.15, 0.40, 0.88);
  const amihanSageDrape = new THREE.MeshPhysicalMaterial({ color: rgb(0.68, 0.70, 0.64), map: brocade.map, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const amihanBodiceFiligree = new THREE.MeshPhysicalMaterial({ color: rgb(0.94, 0.96, 1.0), map: amihanFiligreeTex, roughness: 0.40, sheen: 0.45, side: THREE.DoubleSide });
  const amihanSilverArmor = new THREE.MeshPhysicalMaterial({ color: rgb(0.90, 0.93, 0.98), bumpMap: brushed, bumpScale: 0.008, metalness: 0.90, roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const amihanSapphireBlue = new THREE.MeshPhysicalMaterial({ color: rgb(0.14, 0.44, 0.92), emissive: rgb(0.04, 0.16, 0.38), emissiveIntensity: 0.35, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const amihanIceChiffon = new THREE.MeshPhysicalMaterial({ color: rgb(0.58, 0.78, 0.98), map: brocade.map, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  const amihanGoldTabard = new THREE.MeshPhysicalMaterial({ color: rgb(0.96, 0.94, 0.90), map: amihanTabardTex, roughness: 0.42, side: THREE.DoubleSide });

  const aguaFinIridescent = new THREE.MeshPhysicalMaterial({ color: rgb(0.95, 0.99, 0.97), map: aguaFinTex, roughness: 0.30, iridescence: 0.65, side: THREE.DoubleSide });
  const aguaPearlFan = new THREE.MeshPhysicalMaterial({ color: rgb(0.94, 0.93, 0.86), map: brocade.map, roughness: 0.38, clearcoat: 0.35, side: THREE.DoubleSide });
  const aguaSeaMistCape = new THREE.MeshPhysicalMaterial({ color: rgb(0.78, 0.90, 0.85), map: brocade.map, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const aguaBronzeBelt = new THREE.MeshPhysicalMaterial({ color: rgb(0.62, 0.42, 0.26), bumpMap: brushed, bumpScale: 0.008, metalness: 0.78, roughness: 0.24, side: THREE.DoubleSide });
  const aguaJadeGreen = new THREE.MeshPhysicalMaterial({
    color: rgb(0.14, 0.68, 0.42),
    map: scales.map,
    bumpMap: scales.bumpMap,
    bumpScale: 0.02,
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });

  const alenaPineSilk = makeCloth(0.14, 0.56, 0.38);
  const alenaEmeraldFiligree = new THREE.MeshPhysicalMaterial({ color: rgb(0.94, 0.98, 0.96), map: alenaFiligreeTex, roughness: 0.40, sheen: 0.45, side: THREE.DoubleSide });
  const alenaForestChiffon = new THREE.MeshPhysicalMaterial({ color: rgb(0.16, 0.60, 0.42), map: brocade.map, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
  const alenaSeaMesh = new THREE.MeshPhysicalMaterial({ color: rgb(0.94, 0.98, 0.95), map: alenaSeaMeshTex, roughness: 0.40, side: THREE.DoubleSide });
  const alenaEmeraldArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.14, 0.64, 0.42),
    map: scales.map,
    bumpMap: scales.bumpMap,
    bumpScale: 0.022,
    metalness: 0.44,
    roughness: 0.22,
    clearcoat: 0.48,
    side: THREE.DoubleSide,
  });
  const alenaEmeraldGem = new THREE.MeshPhysicalMaterial({ color: rgb(0.12, 0.82, 0.44), emissive: rgb(0.04, 0.28, 0.14), emissiveIntensity: 0.45, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.03 });

  const mitenaHairChampagne = makeHair(0.89, 0.83, 0.66, rgb(1.0, 0.96, 0.84));
  const mitenaPearlSequin = new THREE.MeshPhysicalMaterial({ color: rgb(0.97, 0.95, 0.90), map: mitenaSequinTex, roughness: 0.32, clearcoat: 0.4, side: THREE.DoubleSide });
  const mitenaLilacCape = new THREE.MeshPhysicalMaterial({ color: rgb(0.90, 0.86, 0.98), map: brocade.map, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const mitenaCrystalShard = new THREE.MeshPhysicalMaterial({ color: rgb(0.88, 0.95, 1.0), transparent: true, opacity: 0.9, roughness: 0.06, clearcoat: 1.0, side: THREE.DoubleSide });
  const mitenaGoldBoot = new THREE.MeshPhysicalMaterial({ color: rgb(0.88, 0.74, 0.40), bumpMap: brushed, bumpScale: 0.008, metalness: 0.84, roughness: 0.20, clearcoat: 0.35, side: THREE.DoubleSide });
  const mitenaFrostScale = new THREE.MeshPhysicalMaterial({ color: rgb(0.90, 0.96, 1.0), map: mitenaFrostTex.map, bumpMap: mitenaFrostTex.bumpMap, roughness: 0.22, clearcoat: 0.65, side: THREE.DoubleSide });
  const mitenaPewterCrown = new THREE.MeshPhysicalMaterial({ color: rgb(0.70, 0.76, 0.82), bumpMap: brushed, bumpScale: 0.008, metalness: 0.90, roughness: 0.16, clearcoat: 0.45, side: THREE.DoubleSide });
  const mitenaEsperantoCore = new THREE.MeshPhysicalMaterial({ color: rgb(0.58, 0.94, 0.82), emissive: rgb(0.26, 0.82, 0.64), emissiveIntensity: 1.45, roughness: 0.06, clearcoat: 1.0 });

  const danayaLeatherBrocade = new THREE.MeshPhysicalMaterial({ color: rgb(0.74, 0.48, 0.26), map: danayaBrocadeTex, roughness: 0.42, sheen: 0.55, sheenColor: rgb(0.96, 0.78, 0.42), side: THREE.DoubleSide });
  const danayaGoldArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.98, 0.80, 0.34),
    map: scales.map,
    bumpMap: scales.bumpMap,
    bumpScale: 0.022,
    metalness: 0.62,
    roughness: 0.20,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });
  const danayaGreenGem = new THREE.MeshPhysicalMaterial({ color: rgb(0.10, 0.82, 0.38), emissive: rgb(0.03, 0.26, 0.12), emissiveIntensity: 0.42, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.03 });
  const danayaBrownHair = makeHair(0.24, 0.13, 0.08, rgb(0.64, 0.44, 0.28));

  const avriaImperialSilk = makeCloth(0.42, 0.12, 0.48);
  const avriaImperialArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.74, 0.18, 0.60),
    bumpMap: brushed,
    bumpScale: 0.008,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  });
  const avriaGold = new THREE.MeshPhysicalMaterial({
    color: rgb(0.94, 0.74, 0.30),
    bumpMap: brushed,
    bumpScale: 0.008,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });
  const avriaGem = new THREE.MeshPhysicalMaterial({ color: rgb(0.84, 0.08, 0.32), emissive: rgb(0.32, 0.02, 0.12), emissiveIntensity: 0.45, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.03 });
  const avriaHairAuburn = makeHair(0.26, 0.15, 0.09, rgb(0.72, 0.40, 0.24));

  const cassiopeaBlueSilk = makeCloth(0.14, 0.44, 0.94);
  const cassiopeaGoldArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.96, 0.78, 0.24),
    bumpMap: brushed,
    bumpScale: 0.008,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.48,
    side: THREE.DoubleSide,
  });
  const cassiopeaSheerCape = new THREE.MeshPhysicalMaterial({
    color: rgb(0.92, 0.88, 0.80),
    map: brocade.map,
    transparent: true,
    opacity: 0.88,
    roughness: 0.70,
    side: THREE.DoubleSide,
  });
  const cassiopeaEnamelTurquoise = new THREE.MeshPhysicalMaterial({
    color: rgb(0.06, 0.74, 0.68),
    metalness: 0.30,
    roughness: 0.15,
  });
  const cassiopeaEnamelRed = new THREE.MeshPhysicalMaterial({
    color: rgb(0.82, 0.12, 0.16),
    metalness: 0.25,
    roughness: 0.15,
  });
  const cassiopeaGladiatorCream = new THREE.MeshPhysicalMaterial({
    color: rgb(0.92, 0.88, 0.78),
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  // ETHER BATHALUMAN ROBES & WARRIOR BATTLE ARMOR MATERIALS (Ether_bathaluman_robes_cd4e30aa.webp & images__16__b4f1e8d0.jpeg)
  const etherRobeCrimson = new THREE.MeshPhysicalMaterial({
    color: rgb(0.62, 0.08, 0.16),
    map: brocade.map,
    bumpMap: brocade.bumpMap,
    bumpScale: 0.02,
    roughness: 0.44,
    sheen: 0.8,
    sheenColor: rgb(0.88, 0.22, 0.38),
    side: THREE.DoubleSide,
  });
  const etherRobeGoldBrocade = new THREE.MeshPhysicalMaterial({
    color: rgb(0.86, 0.68, 0.24),
    map: brocade.map,
    bumpMap: brocade.bumpMap,
    bumpScale: 0.02,
    metalness: 0.65,
    roughness: 0.30,
    side: THREE.DoubleSide,
  });
  const etherGlossyBlackCuirass = new THREE.MeshPhysicalMaterial({
    color: rgb(0.08, 0.06, 0.08),
    map: snakeSkin.map,
    bumpMap: snakeSkin.bumpMap,
    bumpScale: 0.015,
    roughness: 0.20,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    side: THREE.DoubleSide,
  });
  const etherHornBronze = new THREE.MeshPhysicalMaterial({
    color: rgb(0.48, 0.28, 0.34),
    metalness: 0.74,
    roughness: 0.26,
    clearcoat: 0.3,
    side: THREE.DoubleSide,
  });
  const etherSideVeil = new THREE.MeshPhysicalMaterial({
    color: rgb(0.44, 0.34, 0.40),
    map: brocade.map,
    transparent: true,
    opacity: 0.88,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const etherWarriorCuirass = new THREE.MeshPhysicalMaterial({
    color: rgb(0.38, 0.22, 0.36),
    map: snakeSkin.map,
    bumpMap: snakeSkin.bumpMap,
    bumpScale: 0.03,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });
  const etherWarriorTrim = new THREE.MeshPhysicalMaterial({
    color: rgb(0.66, 0.44, 0.28),
    metalness: 0.84,
    roughness: 0.20,
    side: THREE.DoubleSide,
  });
  const etherWarriorSpine = new THREE.MeshPhysicalMaterial({
    color: rgb(0.32, 0.16, 0.32),
    metalness: 0.76,
    roughness: 0.24,
    side: THREE.DoubleSide,
  });
  const etherWarriorUnderSuit = new THREE.MeshPhysicalMaterial({
    color: rgb(0.10, 0.09, 0.12),
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const etherVenomGreen = new THREE.MeshPhysicalMaterial({
    color: rgb(0.12, 0.88, 0.48),
    emissive: rgb(0.08, 0.72, 0.36),
    emissiveIntensity: 1.6,
    roughness: 0.12,
  });

  // --- Sinaunang Kambal-Diwa: Celebes (Tubig) ---
  const celebesWaterOrganza = new THREE.MeshPhysicalMaterial({
    color: rgb(0.24, 0.82, 0.94),
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.76,
    transmission: 0.55,
    ior: 1.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const celebesIridescentBodice = new THREE.MeshPhysicalMaterial({
    color: rgb(0.06, 0.58, 0.62),
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
  });
  const celebesPearlCoif = new THREE.MeshPhysicalMaterial({
    color: rgb(0.88, 0.96, 0.98),
    metalness: 0.38,
    roughness: 0.24,
    clearcoat: 0.95,
    clearcoatRoughness: 0.10,
    side: THREE.DoubleSide,
  });
  const celebesDeepSeaChoker = new THREE.MeshPhysicalMaterial({
    color: rgb(0.04, 0.44, 0.42),
    metalness: 0.25,
    roughness: 0.32,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  });
  const celebesWarriorPlate = new THREE.MeshPhysicalMaterial({
    color: rgb(0.02, 0.42, 0.68),
    metalness: 0.86,
    roughness: 0.20,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  // --- Sinaunang Kambal-Diwa: Harahem (Lupa) ---
  const harahemHornBronze = new THREE.MeshPhysicalMaterial({
    color: rgb(0.58, 0.32, 0.10),
    metalness: 0.52,
    roughness: 0.38,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const harahemIvoryGown = new THREE.MeshPhysicalMaterial({
    color: rgb(0.97, 0.97, 0.96),
    roughness: 0.64,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const harahemGoldStole = new THREE.MeshPhysicalMaterial({
    color: rgb(0.92, 0.72, 0.12),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  });
  const harahemTerracottaCape = new THREE.MeshPhysicalMaterial({
    color: rgb(0.52, 0.14, 0.10),
    metalness: 0.12,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });
  const harahemHemOlive = new THREE.MeshPhysicalMaterial({
    color: rgb(0.22, 0.32, 0.12),
    metalness: 0.32,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const harahemWarriorJade = new THREE.MeshPhysicalMaterial({
    color: rgb(0.08, 0.48, 0.24),
    metalness: 0.80,
    roughness: 0.22,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  // --- Sinaunang Kambal-Diwa: Erenea (Hangin) ---
  const ereneaWingCrown = new THREE.MeshPhysicalMaterial({
    color: rgb(0.08, 0.54, 0.82),
    metalness: 0.65,
    roughness: 0.20,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const ereneaStarCape = new THREE.MeshPhysicalMaterial({
    color: rgb(0.10, 0.32, 0.82),
    metalness: 0.38,
    roughness: 0.32,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  });
  const ereneaCyanBralette = new THREE.MeshPhysicalMaterial({
    color: rgb(0.12, 0.68, 0.94),
    metalness: 0.64,
    roughness: 0.20,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const ereneaSlitSkirt = new THREE.MeshPhysicalMaterial({
    color: rgb(0.08, 0.58, 0.88),
    metalness: 0.32,
    roughness: 0.40,
    side: THREE.DoubleSide,
  });
  const ereneaStarGem = new THREE.MeshPhysicalMaterial({
    color: rgb(0.88, 0.96, 1.0),
    emissive: rgb(0.22, 0.74, 0.98),
    emissiveIntensity: 1.8,
    transmission: 0.72,
    roughness: 0.10,
    side: THREE.DoubleSide,
  });
  const ereneaWarriorArmor = new THREE.MeshPhysicalMaterial({
    color: rgb(0.72, 0.88, 0.98),
    metalness: 0.92,
    roughness: 0.15,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  // --- Sinaunang Kambal-Diwa: Lavanea (Apoy) ---
  const lavaneaSunCrown = new THREE.MeshPhysicalMaterial({
    color: rgb(0.96, 0.68, 0.12),
    metalness: 0.92,
    roughness: 0.15,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const lavaneaSolarBodice = new THREE.MeshPhysicalMaterial({
    color: rgb(0.92, 0.36, 0.06),
    emissive: rgb(0.72, 0.22, 0.04),
    emissiveIntensity: 0.85,
    metalness: 0.58,
    roughness: 0.26,
    clearcoat: 0.95,
    side: THREE.DoubleSide,
  });
  const lavaneaFlameBracer = new THREE.MeshPhysicalMaterial({
    color: rgb(0.58, 0.20, 0.08),
    metalness: 0.65,
    roughness: 0.32,
    side: THREE.DoubleSide,
  });
  const lavaneaEruptingFlame = new THREE.MeshPhysicalMaterial({
    color: rgb(0.98, 0.48, 0.08),
    emissive: rgb(0.92, 0.32, 0.04),
    emissiveIntensity: 2.5,
    transparent: true,
    opacity: 0.88,
    roughness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lavaneaMagmaSkirt = new THREE.MeshPhysicalMaterial({
    color: rgb(0.55, 0.12, 0.10),
    emissive: rgb(0.26, 0.04, 0.02),
    emissiveIntensity: 0.45,
    metalness: 0.36,
    roughness: 0.44,
    side: THREE.DoubleSide,
  });
  const lavaneaFlameTrain = new THREE.MeshPhysicalMaterial({
    color: rgb(0.98, 0.44, 0.08),
    emissive: rgb(0.78, 0.24, 0.04),
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.88,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });
  const lavaneaWarriorObsidian = new THREE.MeshPhysicalMaterial({
    color: rgb(0.12, 0.10, 0.10),
    emissive: rgb(0.46, 0.15, 0.06),
    emissiveIntensity: 0.55,
    metalness: 0.86,
    roughness: 0.22,
    clearcoat: 0.95,
    side: THREE.DoubleSide,
  });

  const allMaterials: THREE.Material[] = [
    skin, skin2, lipRose, sclera, pupil, irisBlue, irisBrown, irisHazel, irisGreen, irisViolet, irisAmber,
    hairDark, hairBrown, hairSilver, hairGold, hairCrimson, hairViolet, hairEmerald,
    black, steel, gold, leather, crimson, ice, violet, green, ember, bone, storm, water, air, lunar, sunGold, eyeRed, stone, cliffStone, rune, lava, daisSteel,
    clothIce, clothEarth, clothWater, clothAir, clothFire, clothRoyal, clothOracle, clothVoid, clothSoul, clothEmpress, clothVenom, armorPurpleSnake, clothDivine, clothDragon, clothLunar, armorMoonWhite, clothBrown, clothAlenaGreen, clothAvianBlue,
    haliyaIvory, haliyaCapeLining, haliyaTealMetal, haliyaTealGem, haliyaGoldLace, haliyaOliveMail,
    pirenaCrimsonSilk, pirenaStripedCape, pirenaSheerBlack, pirenaCrimsonArmor, pirenaAntiqueGold, pirenaHairPinkRed, pirenaRubyGem,
    amihanIvory, amihanRoyalBlue, amihanSageDrape, amihanBodiceFiligree, amihanSilverArmor, amihanSapphireBlue, amihanIceChiffon, amihanGoldTabard,
    aguaFinIridescent, aguaPearlFan, aguaSeaMistCape, aguaBronzeBelt, aguaJadeGreen,
    alenaPineSilk, alenaEmeraldFiligree, alenaForestChiffon, alenaSeaMesh, alenaEmeraldArmor, alenaEmeraldGem,
    mitenaHairChampagne, mitenaPearlSequin, mitenaLilacCape, mitenaCrystalShard, mitenaGoldBoot, mitenaFrostScale, mitenaPewterCrown, mitenaEsperantoCore,
    danayaLeatherBrocade, danayaGoldArmor, danayaGreenGem, danayaBrownHair,
    avriaImperialSilk, avriaImperialArmor, avriaGold, avriaGem, avriaHairAuburn,
    cassiopeaBlueSilk, cassiopeaGoldArmor, cassiopeaSheerCape, cassiopeaEnamelTurquoise, cassiopeaEnamelRed, cassiopeaGladiatorCream,
    etherRobeCrimson, etherRobeGoldBrocade, etherGlossyBlackCuirass, etherHornBronze, etherSideVeil, etherWarriorCuirass, etherWarriorTrim, etherWarriorSpine, etherWarriorUnderSuit, etherVenomGreen,
    celebesWaterOrganza, celebesIridescentBodice, celebesPearlCoif, celebesDeepSeaChoker, celebesWarriorPlate,
    harahemHornBronze, harahemIvoryGown, harahemGoldStole, harahemTerracottaCape, harahemHemOlive, harahemWarriorJade,
    ereneaWingCrown, ereneaStarCape, ereneaCyanBralette, ereneaSlitSkirt, ereneaStarGem, ereneaWarriorArmor,
    lavaneaSunCrown, lavaneaSolarBodice, lavaneaFlameBracer, lavaneaEruptingFlame, lavaneaMagmaSkirt, lavaneaFlameTrain, lavaneaWarriorObsidian,
  ];

  const allTextures: THREE.Texture[] = [
    volcanic.map, volcanic.bumpMap, volcanic.roughnessMap,
    cliffVolcanic.map, cliffVolcanic.bumpMap, cliffVolcanic.roughnessMap,
    brushed, skinMicroBump, hairBump, brocade.map, brocade.bumpMap, scales.map, scales.bumpMap, snakeSkin.map, snakeSkin.bumpMap, snakeSkin.roughnessMap,
    daisTex.map, daisTex.emissiveMap, lavaTex.map, lavaTex.emissiveMap, pirenaStripeTex, amihanFiligreeTex, amihanTabardTex,
    aguaFinTex, alenaFiligreeTex, alenaSeaMeshTex, mitenaSequinTex, mitenaFrostTex.map, mitenaFrostTex.bumpMap, danayaBrocadeTex,
  ];

  return {
    skin, skin2, lipRose, sclera, pupil, irisBlue, irisBrown, irisHazel, irisGreen, irisViolet, irisAmber,
    hairDark, hairBrown, hairSilver, hairGold, hairCrimson, hairViolet, hairEmerald,
    black, steel, gold, leather, crimson, ice, violet, green, ember, bone, storm, water, air, lunar, sunGold, eyeRed, stone, cliffStone, rune, lava, daisSteel,
    clothIce, clothEarth, clothWater, clothAir, clothFire, clothRoyal, clothOracle, clothVoid, clothSoul, clothEmpress, clothVenom, armorPurpleSnake, clothDivine, clothDragon, clothLunar, armorMoonWhite, clothBrown, clothAlenaGreen, clothAvianBlue,
    haliyaIvory, haliyaCapeLining, haliyaTealMetal, haliyaTealGem, haliyaGoldLace, haliyaOliveMail,
    pirenaCrimsonSilk, pirenaStripedCape, pirenaSheerBlack, pirenaCrimsonArmor, pirenaAntiqueGold, pirenaHairPinkRed, pirenaRubyGem,
    amihanIvory, amihanRoyalBlue, amihanSageDrape, amihanBodiceFiligree, amihanSilverArmor, amihanSapphireBlue, amihanIceChiffon, amihanGoldTabard,
    aguaFinIridescent, aguaPearlFan, aguaSeaMistCape, aguaBronzeBelt, aguaJadeGreen,
    alenaPineSilk, alenaEmeraldFiligree, alenaForestChiffon, alenaSeaMesh, alenaEmeraldArmor, alenaEmeraldGem,
    mitenaHairChampagne, mitenaPearlSequin, mitenaLilacCape, mitenaCrystalShard, mitenaGoldBoot, mitenaFrostScale, mitenaPewterCrown, mitenaEsperantoCore,
    danayaLeatherBrocade, danayaGoldArmor, danayaGreenGem, danayaBrownHair,
    avriaImperialSilk, avriaImperialArmor, avriaGold, avriaGem, avriaHairAuburn,
    cassiopeaBlueSilk, cassiopeaGoldArmor, cassiopeaSheerCape, cassiopeaEnamelTurquoise, cassiopeaEnamelRed, cassiopeaGladiatorCream,
    etherRobeCrimson, etherRobeGoldBrocade, etherGlossyBlackCuirass, etherHornBronze, etherSideVeil, etherWarriorCuirass, etherWarriorTrim, etherWarriorSpine, etherWarriorUnderSuit, etherVenomGreen,
    celebesWaterOrganza, celebesIridescentBodice, celebesPearlCoif, celebesDeepSeaChoker, celebesWarriorPlate,
    harahemHornBronze, harahemIvoryGown, harahemGoldStole, harahemTerracottaCape, harahemHemOlive, harahemWarriorJade,
    ereneaWingCrown, ereneaStarCape, ereneaCyanBralette, ereneaSlitSkirt, ereneaStarGem, ereneaWarriorArmor,
    lavaneaSunCrown, lavaneaSolarBodice, lavaneaFlameBracer, lavaneaEruptingFlame, lavaneaMagmaSkirt, lavaneaFlameTrain, lavaneaWarriorObsidian,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
