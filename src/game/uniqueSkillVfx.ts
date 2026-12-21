import * as THREE from 'three';
import { groundHeightAt } from './arena';
import { FIGHTER_POWER_COLORS, FighterId } from './types';

interface ActiveSkillEffect {
  group: THREE.Group;
  age: number;
  life: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  update: (t: number, dt: number, elapsed: number) => void;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const fadeOut = (t: number, start = 0.65) =>
  t <= start ? 1 : Math.max(0, 1 - (t - start) / Math.max(0.01, 1 - start));
const fadeInOut = (t: number, inEnd = 0.16, outStart = 0.68) => {
  if (t < inEnd) return t / Math.max(0.01, inEnd);
  if (t > outStart) return Math.max(0, 1 - (t - outStart) / Math.max(0.01, 1 - outStart));
  return 1;
};

function makeCrescentGeo(outerR: number, innerR: number, arc = Math.PI * 1.15, depth = 0.04): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const segs = 18;
  const start = -arc * 0.5;
  for (let i = 0; i <= segs; i++) {
    const a = start + (i / segs) * arc;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = start + (i / segs) * arc;
    const taper = Math.sin((i / segs) * Math.PI);
    const r = THREE.MathUtils.lerp(outerR, innerR, taper);
    shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.center();
  return geo;
}

function makeWingGeo(span: number, height: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(span * 0.35, height * 0.9, span, height * 0.45);
  s.lineTo(span * 0.72, height * 0.12);
  s.lineTo(span * 0.9, -height * 0.15);
  s.lineTo(span * 0.55, -height * 0.1);
  s.lineTo(span * 0.65, -height * 0.38);
  s.quadraticCurveTo(span * 0.28, -height * 0.2, 0, -height * 0.12);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
}

function makePetalGeo(width: number, length: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width, length * 0.45, 0, length);
  s.quadraticCurveTo(-width, length * 0.45, 0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
}

function makeStarGeo(points: number, outerR: number, innerR: number, depth = 0.04): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.center();
  return geo;
}

function makeFeatherGeo(len = 0.65, w = 0.11): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -len * 0.45);
  s.quadraticCurveTo(w, 0, 0, len * 0.55);
  s.quadraticCurveTo(-w, 0, 0, -len * 0.45);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false });
  geo.center();
  return geo;
}

function makeCurveTube(pts: Array<[number, number, number]>, radius: number, segs = 20): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.TubeGeometry(curve, segs, radius, 8, false);
}

/**
 * Unique, lore-faithful 3D procedural VFX controller for all non-beam abilities
 * (Slot 1: wave, Slot 2: strike, Slot 4: outburst, Slot 5: ultimate).
 * Beam logic (Slot 3) is intentionally NEVER touched here.
 */
export class UniqueSkillVfxController {
  private scene: THREE.Scene;
  private effects: ActiveSkillEffect[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  private createEffect(life: number) {
    const group = new THREE.Group();
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const basicMat = (hex: number | string, opacity = 0.92, additive = true) =>
      trackM(
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity,
          blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );

    const stdMat = (hex: number | string, emissive: number | string, emissiveInt = 0.7, opacity = 0.95) =>
      trackM(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive,
          emissiveIntensity: emissiveInt,
          roughness: 0.28,
          metalness: 0.35,
          transparent: opacity < 0.99,
          opacity,
          side: THREE.DoubleSide,
        }),
      );

    const commit = (update: (t: number, dt: number, elapsed: number) => void) => {
      this.scene.add(group);
      this.effects.push({ group, age: 0, life, geometries, materials, update });
    };

    return { group, trackG, trackM, basicMat, stdMat, commit };
  }

  private palette(id: FighterId) {
    return FIGHTER_POWER_COLORS[id];
  }

  private spawnShockFlash(
    pos: THREE.Vector3,
    glowHex: number,
    coreHex: number,
    radius: number,
    life: number,
    pillarHeight = 0,
  ) {
    const fx = this.createEffect(life);
    const g = fx.group;
    const gy = groundHeightAt(pos.x, pos.z);
    g.position.set(pos.x, gy + 0.04, pos.z);

    // Incandescent core flash sphere at impact/cast point
    const flash = new THREE.Mesh(
      fx.trackG(new THREE.SphereGeometry(0.42 * radius * 0.45, 16, 12)),
      fx.basicMat(coreHex, 0.96),
    );
    flash.position.y = Math.max(0.4, pos.y - gy);
    g.add(flash);

    // Inner bright shockwave ring + outer colored energy wave ring
    const ringInner = new THREE.Mesh(
      fx.trackG(new THREE.RingGeometry(0.55, 0.72, 40)),
      fx.basicMat(coreHex, 0.95),
    );
    ringInner.rotation.x = -Math.PI / 2;
    g.add(ringInner);

    const ringOuter = new THREE.Mesh(
      fx.trackG(new THREE.RingGeometry(0.75, 1.0, 40)),
      fx.basicMat(glowHex, 0.75),
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.02;
    g.add(ringOuter);

    let pillar: THREE.Mesh | null = null;
    if (pillarHeight > 0.1) {
      pillar = new THREE.Mesh(
        fx.trackG(new THREE.CylinderGeometry(0.18 * radius * 0.45, 0.42 * radius * 0.45, pillarHeight, 16, 1, true)),
        fx.basicMat(glowHex, 0.48),
      );
      pillar.position.y = pillarHeight * 0.5;
      g.add(pillar);
    }

    fx.commit((t) => {
      const e = easeOutCubic(t);
      const a = fadeOut(t, 0.4);
      const fScale = 1 + e * 2.2;
      flash.scale.setScalar(fScale);
      (flash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 2.4) * 0.92;
      ringInner.scale.setScalar(0.35 + e * radius * 1.15);
      (ringInner.material as THREE.MeshBasicMaterial).opacity = a * 0.9;
      ringOuter.scale.setScalar(0.25 + e * radius * 1.48);
      (ringOuter.material as THREE.MeshBasicMaterial).opacity = a * 0.65;
      if (pillar) {
        pillar.scale.set(1 + e * 0.85, 1, 1 + e * 0.85);
        (pillar.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 1.65) * 0.42;
      }
    });
  }

  // =========================================================================
  // SLOT 1: WAVE (Unique travelling 3D silhouette per character)
  // =========================================================================
  public spawnWave(id: FighterId, origin: THREE.Vector3, dirX: number, isSuper: boolean) {
    const p = this.palette(id);
    const sc = isSuper ? 1.24 : 1.0;
    this.spawnShockFlash(origin, p.glowNum, p.coreNum, isSuper ? 1.45 : 1.05, 0.34, 0);
    const fx = this.createEffect(0.68);
    const g = fx.group;
    g.position.copy(origin);
    const sign = dirX >= 0 ? 1 : -1;

    switch (id) {
      case 'mitena': {
        // 5 Spinning Esperanto Ice Dagger-Needles fanning forward in chevron
        const geo = fx.trackG(new THREE.OctahedronGeometry(0.16 * sc, 0));
        geo.scale(2.8, 0.42, 0.42);
        const needles: THREE.Mesh[] = [];
        for (let i = -2; i <= 2; i++) {
          const m = new THREE.Mesh(geo, fx.basicMat(i === 0 ? 0xffffff : 0x7dd3fc, 0.92));
          m.position.set(-Math.abs(i) * 0.22 * sign, i * 0.16, Math.abs(i) * 0.18 * (i < 0 ? -1 : 1));
          g.add(m);
          needles.push(m);
        }
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 5.8;
          const a = fadeOut(t, 0.62);
          needles.forEach((m, i) => {
            m.rotation.x += 0.32;
            m.position.y = (i - 2) * (0.14 + t * 0.22);
            (m.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'alena': {
        // 3 Iridescent Ocean Pearls orbiting inside splash rings
        const orbGeo = fx.trackG(new THREE.SphereGeometry(0.24 * sc, 16, 12));
        const ringGeo = fx.trackG(new THREE.TorusGeometry(0.36 * sc, 0.032, 8, 24));
        const pearls: THREE.Group[] = [];
        for (let i = 0; i < 3; i++) {
          const pg = new THREE.Group();
          pg.add(new THREE.Mesh(orbGeo, fx.stdMat(0xbae6fd, 0x06b6d4, 0.95, 0.78)));
          const r = new THREE.Mesh(ringGeo, fx.basicMat(0x38bdf8, 0.85));
          r.rotation.x = Math.PI * 0.35 * (i + 1);
          pg.add(r);
          pg.position.set(-i * 0.55 * sign, 0, 0);
          g.add(pg);
          pearls.push(pg);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * t * 5.6;
          const a = fadeOut(t, 0.68);
          pearls.forEach((pg, i) => {
            pg.position.y = Math.sin(el * 11 + i * 2.1) * 0.28;
            pg.position.z = Math.cos(el * 9 + i * 2.1) * 0.22;
            pg.rotation.z = el * 6 + i;
            pg.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.2);
            pg.traverse((o) => {
              if (o instanceof THREE.Mesh) (o.material as THREE.Material).opacity = a * 0.85;
            });
          });
        });
        break;
      }
      case 'danaya': {
        // Tumbling Faceted Moss-Stone Boulder kicking orbiting pebbles
        const rockGeo = fx.trackG(new THREE.DodecahedronGeometry(0.46 * sc, 0));
        const pebGeo = fx.trackG(new THREE.DodecahedronGeometry(0.11 * sc, 0));
        const boulder = new THREE.Mesh(rockGeo, fx.stdMat(0x3f6212, 0x22c55e, 0.55));
        const pebs: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(pebGeo, fx.stdMat(0x713f12, 0x4ade80, 0.5));
          g.add(pm);
          pebs.push(pm);
        }
        g.add(boulder);
        const gy = groundHeightAt(origin.x, origin.z) + 0.44 * sc;
        fx.commit((t, _dt, el) => {
          g.position.set(origin.x + sign * t * 5.1, gy + Math.abs(Math.sin(t * Math.PI * 3)) * 0.22, origin.z);
          boulder.rotation.z -= sign * 0.28;
          boulder.rotation.x += 0.14;
          pebs.forEach((pm, i) => {
            const ang = el * 8 + (i / 6) * Math.PI * 2;
            pm.position.set(Math.cos(ang) * 0.65 * sc, Math.sin(ang) * 0.35 + 0.1, Math.sin(ang) * 0.55);
            pm.rotation.set(el * 5, el * 4, 0);
          });
          g.scale.setScalar(fadeOut(t, 0.82) * 0.85 + 0.15);
        });
        break;
      }
      case 'pirena': {
        // Twin X-Crossed Spinning Fire Scythe Blades slicing forward
        const bladeGeo = fx.trackG(makeCrescentGeo(0.72 * sc, 0.34 * sc, Math.PI * 1.1, 0.05));
        const m1 = new THREE.Mesh(bladeGeo, fx.basicMat(0xff5a1f, 0.94));
        const m2 = new THREE.Mesh(bladeGeo, fx.basicMat(0xfef08a, 0.9));
        m2.rotation.x = Math.PI / 2;
        m1.rotation.z = sign > 0 ? 0 : Math.PI;
        g.add(m1, m2);
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.0;
          g.rotation.z += sign * 0.36;
          g.rotation.y = Math.sin(t * Math.PI * 2) * 0.35;
          const a = fadeOut(t, 0.68);
          m1.material.opacity = a;
          m2.material.opacity = a;
        });
        break;
      }
      case 'amihan': {
        // Wide Horizontal Crescent Gale Boomerang tilting as it slices
        const galeGeo = fx.trackG(makeCrescentGeo(0.95 * sc, 0.52 * sc, Math.PI * 1.0, 0.03));
        const blade = new THREE.Mesh(galeGeo, fx.basicMat(0xe0f2fe, 0.9));
        const rim = new THREE.Mesh(galeGeo, fx.basicMat(0x60a5fa, 0.55));
        rim.scale.set(1.12, 1.12, 1);
        blade.rotation.x = Math.PI / 2;
        rim.rotation.x = Math.PI / 2;
        g.add(blade, rim);
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.4;
          g.position.y = origin.y + Math.sin(t * Math.PI) * 0.38;
          g.rotation.y += sign * 0.44;
          g.rotation.z = Math.sin(t * Math.PI * 2) * 0.25;
          const a = fadeOut(t, 0.66);
          blade.material.opacity = a;
          rim.material.opacity = a * 0.6;
        });
        break;
      }
      case 'minea': {
        // 4 Distinct Colored Mini-Crystals (Apoy, Tubig, Lupa, Hangin) spiraling on one axis
        const cols = [0xef4444, 0x06b6d4, 0x22c55e, 0xe0f2fe];
        const geos = [
          fx.trackG(new THREE.TetrahedronGeometry(0.2 * sc)),
          fx.trackG(new THREE.SphereGeometry(0.16 * sc, 12, 10)),
          fx.trackG(new THREE.BoxGeometry(0.22 * sc, 0.22 * sc, 0.22 * sc)),
          fx.trackG(new THREE.OctahedronGeometry(0.19 * sc)),
        ];
        const gems = cols.map((c, i) => {
          const m = new THREE.Mesh(geos[i], fx.basicMat(c, 0.95));
          g.add(m);
          return m;
        });
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * t * 5.7;
          const a = fadeOut(t, 0.72);
          gems.forEach((gm, i) => {
            const ang = el * 14 + (i * Math.PI) / 2;
            const rad = 0.34 * sc;
            gm.position.set(0, Math.cos(ang) * rad, Math.sin(ang) * rad);
            gm.rotation.set(el * 8, el * 6, el * 5);
            (gm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'cassiopea': {
        // 3 Staggered Spinning Prophetic Tarot Diamond Rune Cards
        const cardGeo = fx.trackG(new THREE.BoxGeometry(0.32 * sc, 0.56 * sc, 0.025));
        const cards: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const cm = new THREE.Mesh(cardGeo, fx.basicMat(i === 1 ? 0xf5f3ff : 0xc084fc, 0.88));
          cm.position.set(-i * 0.45 * sign, (i - 1) * 0.28, (i - 1) * 0.2);
          g.add(cm);
          cards.push(cm);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 5.8;
          const a = fadeOut(t, 0.65);
          cards.forEach((cm, i) => {
            cm.rotation.y = el * 12 + i * 1.1;
            cm.rotation.z = Math.sin(el * 6 + i) * 0.25;
            (cm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'adhara': {
        // Crooked Violet Cursed Lantern Orb + 3 Orbiting Diamond Talismans
        const core = new THREE.Mesh(fx.trackG(new THREE.IcosahedronGeometry(0.26 * sc, 0)), fx.basicMat(0x9333ea, 0.95));
        const talGeo = fx.trackG(new THREE.OctahedronGeometry(0.11 * sc, 0));
        talGeo.scale(0.8, 1.8, 0.5);
        const tals: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const tm = new THREE.Mesh(talGeo, fx.basicMat(0xf472b6, 0.92));
          g.add(tm);
          tals.push(tm);
        }
        g.add(core);
        fx.commit((t, _dt, el) => {
          g.position.set(origin.x + sign * t * 5.4, origin.y + Math.sin(t * Math.PI * 3) * 0.3, origin.z);
          core.rotation.set(el * 5, el * 7, 0);
          const a = fadeOut(t, 0.68);
          core.material.opacity = a;
          tals.forEach((tm, i) => {
            const ang = el * 10 + (i / 3) * Math.PI * 2;
            tm.position.set(Math.cos(ang) * 0.56, Math.sin(ang) * 0.36, Math.sin(ang * 2) * 0.22);
            tm.rotation.z = ang;
            (tm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'emre': {
        // Long Slender Golden Celestial Javelin ringed by rotating Halo Cuffs
        const shaft = new THREE.Mesh(
          fx.trackG(new THREE.CylinderGeometry(0.03 * sc, 0.05 * sc, 1.65 * sc, 10)),
          fx.basicMat(0xfef9c3, 0.98),
        );
        shaft.rotation.z = -sign * Math.PI / 2;
        g.add(shaft);
        const haloGeo = fx.trackG(new THREE.TorusGeometry(0.24 * sc, 0.025, 8, 20));
        const halos: THREE.Mesh[] = [];
        for (let i = -1; i <= 1; i++) {
          const h = new THREE.Mesh(haloGeo, fx.basicMat(0xfacc15, 0.92));
          h.position.x = i * 0.38;
          h.rotation.y = Math.PI / 2;
          g.add(h);
          halos.push(h);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.8;
          const a = fadeOut(t, 0.72);
          shaft.material.opacity = a;
          halos.forEach((h, i) => {
            h.scale.setScalar(0.85 + Math.sin(el * 16 + i) * 0.22);
            (h.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'arde': {
        // 3 Curved Volcanic Dragon Bone-Fangs tumbling inside magma rings
        const fangGeo = fx.trackG(makeCurveTube([[0, 0, 0], [0.22 * sign, 0.26, 0], [0.58 * sign, 0.05, 0]], 0.08 * sc, 14));
        const ringGeo = fx.trackG(new THREE.TorusGeometry(0.32 * sc, 0.03, 6, 16));
        const fangs: THREE.Group[] = [];
        for (let i = -1; i <= 1; i++) {
          const fg = new THREE.Group();
          fg.add(new THREE.Mesh(fangGeo, fx.stdMat(0x1f1414, 0xff4500, 1.3)));
          fg.add(new THREE.Mesh(ringGeo, fx.basicMat(0xf97316, 0.85)));
          fg.position.set(0, i * 0.28, i * 0.22);
          g.add(fg);
          fangs.push(fg);
        }
        fx.commit((t) => {
          g.position.set(origin.x + sign * t * 5.8, origin.y + Math.sin(t * Math.PI) * 0.85, origin.z);
          fangs.forEach((fg, i) => {
            fg.rotation.x += 0.22 * (i === 0 ? -1 : 1);
            fg.scale.setScalar(fadeOut(t, 0.78) * 0.9 + 0.1);
          });
        });
        break;
      }
      case 'haliya': {
        // Razor-Thin Silver Lunar Crescent Chakram curving gracefully
        const moonGeo = fx.trackG(makeCrescentGeo(0.76 * sc, 0.44 * sc, Math.PI * 1.45, 0.035));
        const m1 = new THREE.Mesh(moonGeo, fx.basicMat(0xf8fafc, 0.96));
        const m2 = new THREE.Mesh(moonGeo, fx.basicMat(0x67e8f9, 0.65));
        m2.scale.setScalar(1.16);
        g.add(m1, m2);
        fx.commit((t) => {
          g.position.set(origin.x + sign * easeOutCubic(t) * 6.0, origin.y + Math.sin(t * Math.PI) * 0.55, origin.z);
          g.rotation.z -= sign * 0.45;
          const a = fadeOut(t, 0.68);
          m1.material.opacity = a;
          m2.material.opacity = a * 0.65;
        });
        break;
      }
      case 'ether': {
        // Twin Corkscrewing Green-Lime Venom Serpent Helix Ribbons
        const ptsA: Array<[number, number, number]> = [];
        const ptsB: Array<[number, number, number]> = [];
        for (let i = 0; i <= 14; i++) {
          const x = (i / 14) * 1.6 * sign;
          const ang = (i / 14) * Math.PI * 4;
          ptsA.push([x, Math.sin(ang) * 0.22, Math.cos(ang) * 0.22]);
          ptsB.push([x, -Math.sin(ang) * 0.22, -Math.cos(ang) * 0.22]);
        }
        const t1 = new THREE.Mesh(fx.trackG(makeCurveTube(ptsA, 0.055 * sc, 24)), fx.basicMat(0x10b981, 0.92));
        const t2 = new THREE.Mesh(fx.trackG(makeCurveTube(ptsB, 0.045 * sc, 24)), fx.basicMat(0xa3e635, 0.9));
        g.add(t1, t2);
        fx.commit((t) => {
          g.position.x = origin.x + sign * t * 5.6;
          g.rotation.x += 0.34;
          const a = fadeOut(t, 0.65);
          t1.material.opacity = a;
          t2.material.opacity = a;
        });
        break;
      }
      case 'lira': {
        // 3 Expanding Tilted Concentric Musical Sonic Wave Rings
        const rGeo = fx.trackG(new THREE.TorusGeometry(0.45 * sc, 0.032, 8, 28));
        const rings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const rm = new THREE.Mesh(rGeo, fx.basicMat(i === 1 ? 0xffffff : 0x7dd3fc, 0.9));
          rm.rotation.y = Math.PI / 2;
          rm.position.x = -i * 0.45 * sign;
          g.add(rm);
          rings.push(rm);
        }
        fx.commit((t) => {
          g.position.x = origin.x + sign * t * 5.9;
          const a = fadeOut(t, 0.64);
          rings.forEach((rm, i) => {
            const s = 0.65 + t * 1.15 + i * 0.16;
            rm.scale.setScalar(s);
            (rm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'mira': {
        // 2 Counter-Spinning Compact Ember Saw-Chakrams side-by-side
        const starGeo = fx.trackG(makeStarGeo(6, 0.42 * sc, 0.22 * sc, 0.035));
        const c1 = new THREE.Mesh(starGeo, fx.basicMat(0xf97316, 0.95));
        const c2 = new THREE.Mesh(starGeo, fx.basicMat(0xfde047, 0.95));
        c1.position.set(0, 0.18, 0.34);
        c2.position.set(0, -0.18, -0.34);
        g.add(c1, c2);
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 5.9;
          c1.rotation.z -= sign * 0.55;
          c2.rotation.z += sign * 0.55;
          const a = fadeOut(t, 0.68);
          c1.material.opacity = a;
          c2.material.opacity = a;
        });
        break;
      }
      case 'lavanea': {
        // Compact Molten Volcanic Core wrapped in tilted Debris Ring
        const core = new THREE.Mesh(fx.trackG(new THREE.DodecahedronGeometry(0.32 * sc, 1)), fx.stdMat(0x271210, 0xff5a1f, 2.0));
        const debrisRing = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(0.56 * sc, 0.055, 8, 18)), fx.basicMat(0xfbbf24, 0.9));
        debrisRing.rotation.x = Math.PI * 0.38;
        g.add(core, debrisRing);
        fx.commit((t) => {
          g.position.set(origin.x + sign * t * 5.2, origin.y + Math.sin(t * Math.PI) * 0.65, origin.z);
          core.rotation.set(t * 8, t * 6, 0);
          debrisRing.rotation.z += 0.34;
          debrisRing.material.opacity = fadeOut(t, 0.72);
        });
        break;
      }
      case 'alipato': {
        // 6 Tiny Zigzagging Firefly Flame Darts swarming forward
        const dartGeo = fx.trackG(new THREE.ConeGeometry(0.08 * sc, 0.32 * sc, 6));
        dartGeo.rotateZ(-sign * Math.PI / 2);
        const darts: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const dm = new THREE.Mesh(dartGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfde047, 0.95));
          g.add(dm);
          darts.push(dm);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * t * 6.0;
          const a = fadeOut(t, 0.68);
          darts.forEach((dm, i) => {
            dm.position.set(
              -i * 0.16 * sign,
              Math.sin(el * 18 + i * 1.4) * 0.38,
              Math.cos(el * 16 + i * 1.8) * 0.35,
            );
            (dm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'avilan': {
        // 5 Slender Aerodynamic White-Gold Mulawin Wing Quills in sharp V-arrowhead
        const qGeo = fx.trackG(makeFeatherGeo(0.66 * sc, 0.1 * sc));
        qGeo.rotateZ(-sign * Math.PI / 2);
        const quills: THREE.Mesh[] = [];
        for (let i = -2; i <= 2; i++) {
          const qm = new THREE.Mesh(qGeo, fx.basicMat(i === 0 ? 0xfef08a : 0xf8fafc, 0.95));
          qm.position.set(-Math.abs(i) * 0.25 * sign, i * 0.22, 0);
          g.add(qm);
          quills.push(qm);
        }
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.6;
          const a = fadeOut(t, 0.68);
          quills.forEach((qm) => ((qm.material as THREE.MeshBasicMaterial).opacity = a));
        });
        break;
      }
      case 'erenea': {
        // Spinning Hollow Cyan-White Starlight Octahedron trailing 2 silk streamers
        const oct = new THREE.Mesh(
          fx.trackG(new THREE.OctahedronGeometry(0.3 * sc, 0)),
          fx.basicMat(0xe0f2fe, 0.95),
        );
        const sGeo = fx.trackG(makeCurveTube([[0, 0, 0], [-0.55 * sign, 0.16, 0.12], [-1.2 * sign, -0.1, -0.1]], 0.03 * sc, 16));
        const st1 = new THREE.Mesh(sGeo, fx.basicMat(0x7dd3fc, 0.85));
        const st2 = new THREE.Mesh(sGeo, fx.basicMat(0xf8fafc, 0.82));
        st2.rotation.x = Math.PI;
        g.add(oct, st1, st2);
        fx.commit((t) => {
          g.position.x = origin.x + sign * t * 6.1;
          oct.rotation.set(t * 10, t * 12, 0);
          st1.rotation.x = Math.sin(t * 14) * 0.35;
          st2.rotation.x = Math.PI - Math.sin(t * 14) * 0.35;
          const a = fadeOut(t, 0.66);
          oct.material.opacity = a;
          st1.material.opacity = a;
          st2.material.opacity = a;
        });
        break;
      }
      case 'agua': {
        // Slender Translucent Aqua Trident Foam Spear with 3 droplet collars
        const lance = new THREE.Mesh(
          fx.trackG(new THREE.ConeGeometry(0.14 * sc, 1.45 * sc, 12)),
          fx.stdMat(0xbae6fd, 0x0284c7, 1.1, 0.86),
        );
        lance.rotation.z = -sign * Math.PI / 2;
        g.add(lance);
        const cGeo = fx.trackG(new THREE.TorusGeometry(0.22 * sc, 0.03, 8, 18));
        const collars: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const cm = new THREE.Mesh(cGeo, fx.basicMat(0x7dd3fc, 0.85));
          cm.rotation.y = Math.PI / 2;
          cm.position.x = -i * 0.36 * sign;
          g.add(cm);
          collars.push(cm);
        }
        fx.commit((t) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.2;
          const a = fadeOut(t, 0.7);
          lance.material.opacity = a * 0.88;
          collars.forEach((cm, i) => {
            cm.scale.setScalar(0.8 + t * 0.9 + i * 0.14);
            (cm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'celebes': {
        // Abyssal Bioluminescent Jellyfish Bell trailing 4 wavy tentacle ribbons
        const bell = new THREE.Mesh(
          fx.trackG(new THREE.SphereGeometry(0.36 * sc, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
          fx.basicMat(0x0ea5e9, 0.82),
        );
        bell.rotation.z = -sign * Math.PI / 2;
        g.add(bell);
        const tGeo = fx.trackG(makeCurveTube([[0, 0, 0], [-0.4 * sign, 0.14, 0], [-0.85 * sign, -0.1, 0]], 0.025 * sc, 12));
        const tents: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          const tm = new THREE.Mesh(tGeo, fx.basicMat(0x67e8f9, 0.78));
          const ang = (i / 4) * Math.PI * 2;
          tm.position.set(0, Math.cos(ang) * 0.18, Math.sin(ang) * 0.18);
          g.add(tm);
          tents.push(tm);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * t * 5.2;
          const pulse = 1 + Math.sin(el * 12) * 0.14;
          bell.scale.set(pulse, 1 / pulse, pulse);
          const a = fadeOut(t, 0.68);
          bell.material.opacity = a * 0.82;
          tents.forEach((tm, i) => {
            tm.rotation.z = Math.sin(el * 10 + i * 1.5) * 0.25;
            (tm.material as THREE.MeshBasicMaterial).opacity = a * 0.78;
          });
        });
        break;
      }
      case 'harahem': {
        // Twin Curved Bronze-Emerald Crescent Horns charging side-by-side
        const hGeo = fx.trackG(makeCurveTube([[-0.35 * sign, -0.1, 0], [0.15 * sign, 0.28, 0], [0.55 * sign, 0.05, 0]], 0.085 * sc, 16));
        const hL = new THREE.Mesh(hGeo, fx.stdMat(0x713f12, 0x22c55e, 0.85));
        const hR = new THREE.Mesh(hGeo, fx.stdMat(0x713f12, 0x22c55e, 0.85));
        hL.position.z = -0.34;
        hR.position.z = 0.34;
        g.add(hL, hR);
        fx.commit((t) => {
          g.position.set(origin.x + sign * t * 5.4, groundHeightAt(origin.x, origin.z) + 0.65, origin.z);
          hL.rotation.x = Math.sin(t * Math.PI) * 0.35;
          hR.rotation.x = -Math.sin(t * Math.PI) * 0.35;
          g.scale.setScalar(fadeOut(t, 0.78) * 0.85 + 0.15);
        });
        break;
      }
      case 'sari_a': {
        // Ring of 6 Flat Emerald Leaf-Blades orbiting horizontally like a botanical razor
        const leafGeo = fx.trackG(makePetalGeo(0.14 * sc, 0.44 * sc));
        leafGeo.rotateX(Math.PI / 2);
        const leaves: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const lm = new THREE.Mesh(leafGeo, fx.basicMat(i % 2 === 0 ? 0x4ade80 : 0xfde047, 0.92));
          lm.position.set(Math.cos(ang) * 0.26, 0, Math.sin(ang) * 0.26);
          lm.rotation.y = -ang;
          g.add(lm);
          leaves.push(lm);
        }
        fx.commit((t) => {
          g.position.x = origin.x + sign * t * 5.5;
          g.rotation.y += sign * 0.38;
          const a = fadeOut(t, 0.68);
          leaves.forEach((lm) => ((lm.material as THREE.MeshBasicMaterial).opacity = a));
        });
        break;
      }
      case 'gargan': {
        // Towering Jagged Obsidian Claymore Crescent rimmed in crackling violet lightning
        const crescent = new THREE.Mesh(
          fx.trackG(new THREE.RingGeometry(0.55 * sc, 1.08 * sc, 24, 1, -Math.PI * 0.45, Math.PI * 0.9)),
          fx.stdMat(0x18181b, 0x7e22ce, 1.25, 0.95),
        );
        const edge = new THREE.Mesh(
          fx.trackG(new THREE.RingGeometry(1.0 * sc, 1.18 * sc, 24, 1, -Math.PI * 0.45, Math.PI * 0.9)),
          fx.basicMat(0xc084fc, 0.95),
        );
        crescent.rotation.y = sign > 0 ? 0 : Math.PI;
        edge.rotation.y = crescent.rotation.y;
        g.add(crescent, edge);

        const shardGeo = fx.trackG(new THREE.OctahedronGeometry(0.16 * sc, 0));
        const shards: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const sm = new THREE.Mesh(shardGeo, fx.basicMat(i % 2 === 0 ? 0x9333ea : 0xe9d5ff, 0.9));
          sm.position.set(-i * 0.25 * sign, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.4);
          g.add(sm);
          shards.push(sm);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * easeOutCubic(t) * 6.4;
          const a = fadeOut(t, 0.72);
          crescent.scale.setScalar(0.8 + t * 0.55);
          edge.scale.setScalar(0.8 + t * 0.58);
          edge.material.opacity = a * 0.95;
          shards.forEach((sm, i) => {
            sm.rotation.set(el * 9 + i, el * 7, 0);
            sm.position.y += Math.sin(el * 14 + i) * 0.015;
            (sm.material as THREE.MeshBasicMaterial).opacity = a * 0.85;
          });
        });
        break;
      }
      case 'avria': {
        // Regal Curving Fan of 5 Spinning Crimson-Violet Imperial Mirror Sigils
        const sigilGeo = fx.trackG(new THREE.CylinderGeometry(0.28 * sc, 0.28 * sc, 0.04, 6));
        const rimGeo = fx.trackG(new THREE.TorusGeometry(0.31 * sc, 0.032, 6, 6));
        const mirrors: THREE.Group[] = [];
        for (let i = 0; i < 5; i++) {
          const offset = i - 2;
          const mg = new THREE.Group();
          const plate = new THREE.Mesh(sigilGeo, fx.basicMat(i % 2 === 0 ? 0xa855f7 : 0xe11d48, 0.82));
          plate.rotation.z = Math.PI / 2;
          const rim = new THREE.Mesh(rimGeo, fx.basicMat(0xfde047, 0.95));
          rim.rotation.y = Math.PI / 2;
          mg.add(plate, rim);
          mg.position.set(-Math.abs(offset) * 0.22 * sign, offset * 0.34, offset * 0.22);
          g.add(mg);
          mirrors.push(mg);
        }
        fx.commit((t, _dt, el) => {
          g.position.x = origin.x + sign * t * 6.2;
          const a = fadeOut(t, 0.72);
          mirrors.forEach((mg, i) => {
            mg.rotation.x = el * 6 + i * 0.6;
            mg.rotation.z = Math.sin(el * 5 + i) * 0.25;
            mg.traverse((o) => {
              if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).opacity = a * 0.88;
            });
          });
        });
        break;
      }
      default: {
        // Fallback: Jagged Void Diamond Wave
        const dGeo = fx.trackG(makeStarGeo(4, 0.56 * sc, 0.18 * sc, 0.06));
        const dMesh = new THREE.Mesh(dGeo, fx.basicMat(p.glow, 0.92));
        g.add(dMesh);
        fx.commit((t) => {
          g.position.x = origin.x + sign * t * 5.8;
          g.rotation.z += sign * 0.32;
          dMesh.material.opacity = fadeOut(t, 0.68);
        });
        break;
      }
    }
  }

  // =========================================================================
  // SLOT 2: STRIKE (Unique close/mid-range eruption choreography)
  // =========================================================================
  public spawnStrike(
    id: FighterId,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dirX: number,
    isSuper: boolean,
  ) {
    const p = this.palette(id);
    const sc = isSuper ? 1.2 : 1.0;
    const fx = this.createEffect(0.78);
    const g = fx.group;
    const sign = dirX >= 0 ? 1 : -1;
    const ty = groundHeightAt(targetPos.x, targetPos.z);
    const cy = groundHeightAt(casterPos.x, casterPos.z);
    this.spawnShockFlash(targetPos, p.glowNum, p.coreNum, isSuper ? 2.4 : 1.9, 0.48, isSuper ? 4.4 : 3.2);

    switch (id) {
      case 'mitena': {
        // 8 Towering Slanted Crystal Ice Prison Spikes erupting inward around target
        g.position.set(targetPos.x, ty, targetPos.z);
        const sGeo = fx.trackG(new THREE.ConeGeometry(0.18 * sc, 1.9 * sc, 5));
        const spikes: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const m = new THREE.Mesh(sGeo, fx.stdMat(0xe0f2fe, 0x38bdf8, 1.1, 0.9));
          m.position.set(Math.cos(ang) * 1.15, 0.45, Math.sin(ang) * 1.15);
          m.rotation.z = Math.cos(ang) * 0.42;
          m.rotation.x = -Math.sin(ang) * 0.42;
          g.add(m);
          spikes.push(m);
        }
        fx.commit((t) => {
          const rise = easeOutBack(Math.min(1, t / 0.35));
          const a = fadeOut(t, 0.65);
          spikes.forEach((m) => {
            m.scale.set(1, Math.max(0.05, rise), 1);
            (m.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'alena': {
        // Sweeping Curved Tidal Wave Arch crashing across the floor
        g.position.set(casterPos.x + sign * 0.6, cy, casterPos.z);
        const archGeo = fx.trackG(new THREE.TorusGeometry(1.15 * sc, 0.32 * sc, 12, 24, Math.PI));
        const arch = new THREE.Mesh(archGeo, fx.stdMat(0x06b6d4, 0x0284c7, 0.95, 0.8));
        arch.rotation.y = Math.PI / 2;
        g.add(arch);
        fx.commit((t) => {
          g.position.x = casterPos.x + sign * (0.6 + easeOutCubic(t) * 3.4);
          arch.scale.set(1, 0.4 + Math.sin(t * Math.PI) * 0.9, 1);
          arch.material.opacity = fadeOut(t, 0.65) * 0.82;
        });
        break;
      }
      case 'danaya': {
        // Sequential Rising Rectangular Stone Monoliths punching up in a stair-step row
        g.position.set(casterPos.x, cy, casterPos.z);
        const pillars: THREE.Mesh[] = [];
        for (let i = 0; i < 5; i++) {
          const h = (0.75 + i * 0.32) * sc;
          const m = new THREE.Mesh(
            fx.trackG(new THREE.BoxGeometry(0.42 * sc, h, 0.56 * sc)),
            fx.stdMat(0x4d7c0f, 0x22c55e, 0.45, 0.96),
          );
          m.position.set(sign * (0.75 + i * 0.68), h * 0.5 - 0.1, 0);
          g.add(m);
          pillars.push(m);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.72);
          pillars.forEach((m, i) => {
            const localT = THREE.MathUtils.clamp((t - i * 0.08) / 0.28, 0, 1);
            m.scale.y = Math.max(0.01, easeOutBack(localT));
            (m.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'pirena': {
        // Diagonal Crisscrossing V-Walls of Sharp Flame Ribbons roaring toward foe
        g.position.set(casterPos.x, cy + 0.15, casterPos.z);
        const wallGeo = fx.trackG(new THREE.PlaneGeometry(3.2 * sc, 1.35 * sc));
        const w1 = new THREE.Mesh(wallGeo, fx.basicMat(0xff5a1f, 0.86));
        const w2 = new THREE.Mesh(wallGeo, fx.basicMat(0xfef08a, 0.82));
        w1.position.set(sign * 1.9, 0.6, -0.55);
        w1.rotation.y = sign * 0.34;
        w2.position.set(sign * 1.9, 0.6, 0.55);
        w2.rotation.y = -sign * 0.34;
        g.add(w1, w2);
        fx.commit((t) => {
          const s = easeOutCubic(Math.min(1, t / 0.35));
          w1.scale.set(s, 0.5 + s * 0.8, 1);
          w2.scale.set(s, 0.5 + s * 0.8, 1);
          const a = fadeOut(t, 0.58);
          w1.material.opacity = a * 0.86;
          w2.material.opacity = a * 0.82;
        });
        break;
      }
      case 'amihan': {
        // 5 Cascading Angled Air-Slice Wind Hoops lined along the dash path
        g.position.set(casterPos.x, cy + 1.05, casterPos.z);
        const hGeo = fx.trackG(new THREE.TorusGeometry(0.68 * sc, 0.04, 8, 28));
        const hoops: THREE.Mesh[] = [];
        for (let i = 0; i < 5; i++) {
          const hm = new THREE.Mesh(hGeo, fx.basicMat(i % 2 === 0 ? 0xffffff : 0x93c5fd, 0.88));
          hm.position.x = sign * (0.65 + i * 0.62);
          hm.rotation.y = Math.PI / 2;
          g.add(hm);
          hoops.push(hm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.6);
          hoops.forEach((hm, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.05) / 0.35, 0, 1);
            hm.scale.setScalar(0.35 + lt * 1.05);
            hm.rotation.z = t * 8 + i;
            (hm.material as THREE.MeshBasicMaterial).opacity = a * (lt > 0 ? 1 : 0);
          });
        });
        break;
      }
      case 'minea': {
        // Expanding 4-Point Diamond Prism Star bursting along the arena
        g.position.set(casterPos.x + sign * 1.4, cy + 1.15, casterPos.z);
        const sGeo = fx.trackG(makeStarGeo(4, 1.45 * sc, 0.36 * sc, 0.1));
        const star = new THREE.Mesh(sGeo, fx.basicMat(0xfbbf24, 0.92));
        const inner = new THREE.Mesh(sGeo, fx.basicMat(0x38bdf8, 0.9));
        inner.rotation.z = Math.PI / 4;
        inner.scale.setScalar(0.7);
        g.add(star, inner);
        fx.commit((t) => {
          g.position.x = casterPos.x + sign * (1.2 + t * 2.2);
          const s = easeOutCubic(Math.min(1, t / 0.38));
          star.scale.setScalar(0.2 + s * 1.15);
          inner.scale.setScalar(0.15 + s * 0.9);
          star.rotation.z = t * 3.5;
          inner.rotation.z = Math.PI / 4 - t * 4.5;
          const a = fadeOut(t, 0.62);
          star.material.opacity = a;
          inner.material.opacity = a;
        });
        break;
      }
      case 'cassiopea': {
        // Huge Sweeping Twin Violet-Silver Crescent Scissor X around target
        g.position.set(targetPos.x, ty + 1.15, targetPos.z);
        const cGeo = fx.trackG(makeCrescentGeo(1.45 * sc, 0.92 * sc, Math.PI * 1.1, 0.04));
        const a1 = new THREE.Mesh(cGeo, fx.basicMat(0xe9d5ff, 0.94));
        const a2 = new THREE.Mesh(cGeo, fx.basicMat(0xfde047, 0.9));
        a1.rotation.z = Math.PI / 4;
        a2.rotation.z = -Math.PI / 4 + Math.PI;
        g.add(a1, a2);
        fx.commit((t) => {
          const snap = easeOutCubic(Math.min(1, t / 0.32));
          a1.rotation.z = THREE.MathUtils.lerp(Math.PI * 0.75, -Math.PI * 0.15, snap);
          a2.rotation.z = THREE.MathUtils.lerp(-Math.PI * 0.75 + Math.PI, Math.PI * 0.15 + Math.PI, snap);
          const a = fadeOut(t, 0.6);
          a1.material.opacity = a;
          a2.material.opacity = a;
        });
        break;
      }
      case 'adhara': {
        // 6 Dark Curved Spectral Hook Chains sweeping inward to bind target
        g.position.set(targetPos.x, ty, targetPos.z);
        const cGeo = fx.trackG(makeCurveTube([[1.5, 0, 0], [1.1, 0.8, 0], [0.28, 1.15, 0]], 0.06 * sc, 16));
        const hooks: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const hm = new THREE.Mesh(cGeo, fx.basicMat(i % 2 === 0 ? 0xa855f7 : 0xec4899, 0.9));
          hm.rotation.y = (i / 6) * Math.PI * 2;
          g.add(hm);
          hooks.push(hm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.36));
          const a = fadeOut(t, 0.65);
          hooks.forEach((hm) => {
            hm.scale.setScalar(Math.max(0.05, s));
            (hm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'emre': {
        // Grand Arched Golden Temple Halo Portal shooting forward
        g.position.set(casterPos.x + sign * 0.8, cy + 1.25, casterPos.z);
        const gateGeo = fx.trackG(new THREE.TorusGeometry(1.35 * sc, 0.09, 10, 32, Math.PI));
        const gate = new THREE.Mesh(gateGeo, fx.basicMat(0xfacc15, 0.95));
        const beamArc = new THREE.Mesh(fx.trackG(makeCrescentGeo(1.1 * sc, 0.65 * sc, Math.PI, 0.04)), fx.basicMat(0xfef9c3, 0.92));
        beamArc.rotation.z = sign > 0 ? 0 : Math.PI;
        g.add(gate, beamArc);
        fx.commit((t) => {
          beamArc.position.x = sign * easeOutCubic(t) * 3.6;
          const a = fadeOut(t, 0.66);
          gate.material.opacity = a;
          beamArc.material.opacity = a;
        });
        break;
      }
      case 'arde': {
        // 3 Giant Parallel Curved Red-Gold Dragon Claw Slash Ribbons tearing across target
        g.position.set(targetPos.x, ty + 1.25, targetPos.z);
        const clawGeo = fx.trackG(makeCrescentGeo(1.35 * sc, 1.05 * sc, Math.PI * 0.9, 0.04));
        const claws: THREE.Mesh[] = [];
        for (let i = -1; i <= 1; i++) {
          const cm = new THREE.Mesh(clawGeo, fx.basicMat(i === 0 ? 0xfbbf24 : 0xef4444, 0.95));
          cm.position.set(i * 0.24, 0, i * 0.26);
          cm.rotation.z = -0.65;
          g.add(cm);
          claws.push(cm);
        }
        fx.commit((t) => {
          const s = easeOutCubic(Math.min(1, t / 0.28));
          const a = fadeOut(t, 0.56);
          claws.forEach((cm, i) => {
            cm.scale.setScalar(0.45 + s * 0.9);
            cm.rotation.z = THREE.MathUtils.lerp(-1.2, 0.2, s) + i * 0.08;
            (cm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'haliya': {
        // Opposing White-Cyan & Obsidian Lunar Eclipse Blades snapping shut around target
        g.position.set(targetPos.x, ty + 1.2, targetPos.z);
        const bGeo = fx.trackG(makeCrescentGeo(1.25 * sc, 0.78 * sc, Math.PI * 1.15, 0.05));
        const lightB = new THREE.Mesh(bGeo, fx.basicMat(0xf8fafc, 0.95));
        const darkB = new THREE.Mesh(bGeo, fx.basicMat(0x22d3ee, 0.9));
        darkB.rotation.z = Math.PI;
        g.add(lightB, darkB);
        fx.commit((t) => {
          const close = Math.sin(Math.min(1, t / 0.5) * Math.PI);
          lightB.position.x = -0.95 * (1 - close * 0.78);
          darkB.position.x = 0.95 * (1 - close * 0.78);
          const a = fadeOut(t, 0.62);
          lightB.material.opacity = a;
          darkB.material.opacity = a;
        });
        break;
      }
      case 'ether': {
        // Wide Flared Emerald-Violet Cobra Hood Fan surging forward
        g.position.set(casterPos.x + sign * 0.6, cy + 1.15, casterPos.z);
        const hoodGeo = fx.trackG(makeWingGeo(1.1 * sc, 1.35 * sc));
        const hL = new THREE.Mesh(hoodGeo, fx.stdMat(0x10b981, 0x84cc16, 1.0, 0.88));
        const hR = new THREE.Mesh(hoodGeo, fx.stdMat(0x10b981, 0x84cc16, 1.0, 0.88));
        hR.scale.x = -1;
        g.add(hL, hR);
        fx.commit((t) => {
          g.position.x = casterPos.x + sign * (0.6 + easeOutCubic(t) * 2.8);
          const s = easeOutBack(Math.min(1, t / 0.35));
          g.scale.setScalar(Math.max(0.1, s));
          const a = fadeOut(t, 0.65);
          hL.material.opacity = a * 0.88;
          hR.material.opacity = a * 0.88;
        });
        break;
      }
      case 'lira': {
        // Twin Thin Sky-Blue Musical-Staff Helical Ribbons spiraling along dash path
        const pts1: Array<[number, number, number]> = [];
        const pts2: Array<[number, number, number]> = [];
        for (let i = 0; i <= 20; i++) {
          const x = (i / 20) * 3.8 * sign;
          const a = (i / 20) * Math.PI * 4;
          pts1.push([x, Math.sin(a) * 0.45, Math.cos(a) * 0.45]);
          pts2.push([x, -Math.sin(a) * 0.45, -Math.cos(a) * 0.45]);
        }
        g.position.set(casterPos.x, cy + 1.05, casterPos.z);
        const r1 = new THREE.Mesh(fx.trackG(makeCurveTube(pts1, 0.04 * sc, 28)), fx.basicMat(0x7dd3fc, 0.92));
        const r2 = new THREE.Mesh(fx.trackG(makeCurveTube(pts2, 0.036 * sc, 28)), fx.basicMat(0xffffff, 0.9));
        g.add(r1, r2);
        fx.commit((t) => {
          g.rotation.x += 0.24;
          const a = fadeOut(t, 0.62);
          r1.material.opacity = a;
          r2.material.opacity = a;
        });
        break;
      }
      case 'mira': {
        // 4 Rapid Alternating X-Slash Fire Ribbon Planes in combo cadence
        g.position.set(targetPos.x, ty + 1.15, targetPos.z);
        const pGeo = fx.trackG(new THREE.PlaneGeometry(2.1 * sc, 0.16 * sc));
        const planes: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          const pm = new THREE.Mesh(pGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfde047, 0.96));
          pm.rotation.z = (i % 2 === 0 ? 0.65 : -0.65) + (i > 1 ? 0.25 : 0);
          g.add(pm);
          planes.push(pm);
        }
        fx.commit((t) => {
          planes.forEach((pm, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.12) / 0.26, 0, 1);
            pm.scale.set(easeOutCubic(lt), 1, 1);
            (pm.material as THREE.MeshBasicMaterial).opacity = lt > 0 && lt < 1 ? 1 - lt : 0;
          });
        });
        break;
      }
      case 'lavanea': {
        // 3 Jagged Molten Obsidian Archways erupting in forward leapfrog rhythm
        g.position.set(casterPos.x, cy, casterPos.z);
        const aGeo = fx.trackG(new THREE.TorusGeometry(0.65 * sc, 0.14 * sc, 8, 18, Math.PI));
        const arches: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const am = new THREE.Mesh(aGeo, fx.stdMat(0x271210, 0xf97316, 1.5, 0.95));
          am.position.set(sign * (1.1 + i * 1.15), 0, 0);
          am.rotation.y = Math.PI / 2;
          g.add(am);
          arches.push(am);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.68);
          arches.forEach((am, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.11) / 0.3, 0, 1);
            am.scale.setScalar(Math.max(0.01, easeOutBack(lt)));
            (am.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'alipato': {
        // Vertical Blazing Pinwheel of 4 Curved Fire Blades rolling forward
        g.position.set(casterPos.x + sign * 0.6, cy + 1.05, casterPos.z);
        const bGeo = fx.trackG(makeCrescentGeo(0.76 * sc, 0.35 * sc, Math.PI * 0.85, 0.04));
        for (let i = 0; i < 4; i++) {
          const bm = new THREE.Mesh(bGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfacc15, 0.95));
          bm.rotation.z = (i / 4) * Math.PI * 2;
          bm.position.set(Math.cos(bm.rotation.z) * 0.35, Math.sin(bm.rotation.z) * 0.35, 0);
          g.add(bm);
        }
        fx.commit((t) => {
          g.position.x = casterPos.x + sign * (0.6 + easeOutCubic(t) * 3.8);
          g.rotation.z -= sign * 0.55;
          const a = fadeOut(t, 0.68);
          g.traverse((o) => {
            if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'avilan': {
        // Broad Curved White-and-Gold Mulawin Wing Sweep slamming diagonally forward
        g.position.set(casterPos.x + sign * 0.3, cy + 1.15, casterPos.z);
        const wGeo = fx.trackG(makeWingGeo(2.4 * sc, 1.5 * sc));
        const wing = new THREE.Mesh(wGeo, fx.basicMat(0xf8fafc, 0.9));
        const trim = new THREE.Mesh(wGeo, fx.basicMat(0xfde047, 0.65));
        trim.scale.set(1.06, 1.06, 1);
        wing.scale.x = sign;
        trim.scale.x = sign * 1.06;
        g.add(wing, trim);
        fx.commit((t) => {
          g.rotation.z = sign * THREE.MathUtils.lerp(0.85, -0.55, easeOutCubic(Math.min(1, t / 0.45)));
          const a = fadeOut(t, 0.62);
          wing.material.opacity = a * 0.9;
          trim.material.opacity = a * 0.65;
        });
        break;
      }
      case 'erenea': {
        // Single Long Flowing Sinusoidal Sky-Silk Banner whipping across screen
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 22; i++) {
          const u = i / 22;
          pts.push([u * 4.2 * sign, Math.sin(u * Math.PI * 3) * 0.42, Math.cos(u * Math.PI * 2) * 0.25]);
        }
        g.position.set(casterPos.x, cy + 1.15, casterPos.z);
        const silk = new THREE.Mesh(fx.trackG(makeCurveTube(pts, 0.14 * sc, 28)), fx.basicMat(0xbae6fd, 0.86));
        g.add(silk);
        fx.commit((t) => {
          silk.scale.x = easeOutCubic(Math.min(1, t / 0.32));
          silk.rotation.x = Math.sin(t * 14) * 0.38;
          silk.material.opacity = fadeOut(t, 0.6);
        });
        break;
      }
      case 'agua': {
        // 3 Tall Translucent Spiraling Bubble Columns erupting in a triangle under enemy
        g.position.set(targetPos.x, ty, targetPos.z);
        const colGeo = fx.trackG(new THREE.CylinderGeometry(0.18 * sc, 0.34 * sc, 2.3 * sc, 14, 1, true));
        const cols: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2;
          const cm = new THREE.Mesh(colGeo, fx.basicMat(i === 0 ? 0xbae6fd : 0x0ea5e9, 0.82));
          cm.position.set(Math.cos(ang) * 0.55, 1.1, Math.sin(ang) * 0.55);
          g.add(cm);
          cols.push(cm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.3));
          const a = fadeOut(t, 0.62);
          cols.forEach((cm) => {
            cm.scale.set(1, Math.max(0.05, s), 1);
            cm.rotation.y += 0.25;
            (cm.material as THREE.MeshBasicMaterial).opacity = a * 0.82;
          });
        });
        break;
      }
      case 'celebes': {
        // Heavy Vertical Rotating Sapphire Pressure Torus rolling forward
        g.position.set(casterPos.x + sign * 0.6, cy + 0.95, casterPos.z);
        const ring = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(0.86 * sc, 0.16 * sc, 12, 28)),
          fx.stdMat(0x0369a1, 0x38bdf8, 1.2, 0.88),
        );
        g.add(ring);
        fx.commit((t) => {
          g.position.x = casterPos.x + sign * (0.6 + easeOutCubic(t) * 3.8);
          ring.rotation.z -= sign * 0.35;
          ring.material.opacity = fadeOut(t, 0.65) * 0.88;
        });
        break;
      }
      case 'harahem': {
        // Staggered Sequence of 3 Carved Stone Torii-Style Earth Arches bursting up
        g.position.set(casterPos.x, cy, casterPos.z);
        const arches: THREE.Group[] = [];
        for (let i = 0; i < 3; i++) {
          const ag = new THREE.Group();
          const postG = fx.trackG(new THREE.BoxGeometry(0.16 * sc, 1.55 * sc, 0.16 * sc));
          const topG = fx.trackG(new THREE.BoxGeometry(0.24 * sc, 0.18 * sc, 1.45 * sc));
          const pMat = fx.stdMat(0x78350f, 0x22c55e, 0.65);
          const lPost = new THREE.Mesh(postG, pMat);
          const rPost = new THREE.Mesh(postG, pMat);
          const beam = new THREE.Mesh(topG, fx.stdMat(0xfbbf24, 0x4ade80, 0.8));
          lPost.position.set(0, 0.78, -0.55);
          rPost.position.set(0, 0.78, 0.55);
          beam.position.set(0, 1.55, 0);
          ag.add(lPost, rPost, beam);
          ag.position.x = sign * (1.0 + i * 1.05);
          g.add(ag);
          arches.push(ag);
        }
        fx.commit((t) => {
          arches.forEach((ag, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.1) / 0.28, 0, 1);
            ag.scale.set(1, Math.max(0.01, easeOutBack(lt)), 1);
          });
          if (t > 0.7) {
            g.position.y = cy - ((t - 0.7) / 0.3) * 1.2;
          }
        });
        break;
      }
      case 'sari_a': {
        // Blooming Emerald-Gold Lotus Trap erupting open beneath target
        g.position.set(targetPos.x, ty + 0.08, targetPos.z);
        const pGeo = fx.trackG(makePetalGeo(0.32 * sc, 1.35 * sc));
        const petals: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const pm = new THREE.Mesh(pGeo, fx.basicMat(i % 2 === 0 ? 0x22c55e : 0xfde047, 0.9));
          pm.rotation.y = (i / 8) * Math.PI * 2;
          g.add(pm);
          petals.push(pm);
        }
        fx.commit((t) => {
          const bloom = easeOutCubic(Math.min(1, t / 0.45));
          const a = fadeOut(t, 0.65);
          petals.forEach((pm) => {
            pm.rotation.x = THREE.MathUtils.lerp(0.15, 1.28, bloom);
            (pm.material as THREE.MeshBasicMaterial).opacity = a * 0.9;
          });
        });
        break;
      }
      case 'gargan': {
        // Colossal Vertical Dark-Amethyst Guillotine Blade slamming down from the sky
        g.position.set(targetPos.x, ty, targetPos.z);
        const blade = new THREE.Mesh(
          fx.trackG(new THREE.BoxGeometry(0.18 * sc, 3.6 * sc, 1.55 * sc)),
          fx.stdMat(0x09090b, 0x7e22ce, 1.1, 0.96),
        );
        const bevel = new THREE.Mesh(
          fx.trackG(new THREE.ConeGeometry(0.95 * sc, 1.2 * sc, 4)),
          fx.basicMat(0xc084fc, 0.92),
        );
        bevel.rotation.x = Math.PI;
        bevel.scale.set(0.24, 1, 1.15);
        bevel.position.y = -2.1 * sc;
        blade.add(bevel);
        g.add(blade);

        const crater = new THREE.Mesh(
          fx.trackG(new THREE.RingGeometry(0.35 * sc, 1.95 * sc, 24)),
          fx.basicMat(0x7e22ce, 0.85),
        );
        crater.rotation.x = -Math.PI / 2;
        crater.position.y = 0.05;
        g.add(crater);

        fx.commit((t) => {
          const drop = Math.min(1, t * 2.9);
          blade.position.y = (1 - easeOutCubic(drop)) * 5.4 + 1.55 * sc;
          crater.scale.setScalar(drop < 0.85 ? 0.2 : 0.4 + (t - 0.25) * 1.45);
          const a = fadeOut(t, 0.62);
          bevel.material.opacity = a * 0.92;
          crater.material.opacity = a * 0.82;
        });
        break;
      }
      case 'avria': {
        // 3 Floating Hexagonal Etherian Curse Mirrors snapping inward firing hex beams
        g.position.set(targetPos.x, ty, targetPos.z);
        const frameGeo = fx.trackG(new THREE.TorusGeometry(0.88 * sc, 0.06, 6, 6));
        const glassGeo = fx.trackG(new THREE.CircleGeometry(0.82 * sc, 6));
        const rayGeo = fx.trackG(new THREE.CylinderGeometry(0.08, 0.22, 2.2 * sc, 8, 1, true));
        const mirrors: THREE.Group[] = [];
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2 + 0.4;
          const mg = new THREE.Group();
          mg.position.set(Math.cos(ang) * 2.15 * sc, 1.55 * sc, Math.sin(ang) * 2.15 * sc);
          mg.lookAt(0, 1.2 * sc, 0);
          mg.add(new THREE.Mesh(frameGeo, fx.basicMat(0xfde047, 0.95)));
          mg.add(new THREE.Mesh(glassGeo, fx.basicMat(0xa855f7, 0.68)));
          const ray = new THREE.Mesh(rayGeo, fx.basicMat(0xe11d48, 0.88));
          ray.rotation.x = Math.PI / 2;
          ray.position.z = 1.15 * sc;
          mg.add(ray);
          g.add(mg);
          mirrors.push(mg);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.65);
          mirrors.forEach((mg, i) => {
            const ang = (i / 3) * Math.PI * 2 + 0.4 + t * 0.8;
            const r = (2.15 - Math.min(1, t * 1.4) * 0.72) * sc;
            mg.position.set(Math.cos(ang) * r, 1.45 * sc + Math.sin(t * Math.PI) * 0.3, Math.sin(ang) * r);
            mg.lookAt(0, 1.2 * sc, 0);
            mg.traverse((o) => {
              if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).opacity = a * 0.86;
            });
          });
        });
        break;
      }
      default: {
        // Fallback: Expanding Abyssal Pillar
        g.position.set(targetPos.x, ty, targetPos.z);
        const cyl = new THREE.Mesh(
          fx.trackG(new THREE.CylinderGeometry(0.6 * sc, 0.9 * sc, 2.4 * sc, 16, 1, true)),
          fx.basicMat(p.glow, 0.8),
        );
        cyl.position.y = 1.2;
        g.add(cyl);
        fx.commit((t) => {
          cyl.scale.set(0.6 + t * 0.9, 1, 0.6 + t * 0.9);
          cyl.material.opacity = fadeOut(t, 0.55) * 0.8;
        });
        break;
      }
    }
  }

  // =========================================================================
  // SLOT 4: OUTBURST (Unique AoE burst geometry per character)
  // =========================================================================
  public spawnOutburst(id: FighterId, center: THREE.Vector3, isSuper: boolean) {
    const p = this.palette(id);
    const sc = isSuper ? 1.22 : 1.0;
    const fx = this.createEffect(0.88);
    const g = fx.group;
    const gy = groundHeightAt(center.x, center.z);
    g.position.set(center.x, gy, center.z);
    this.spawnShockFlash(center, p.glowNum, p.coreNum, isSuper ? 3.9 : 3.1, 0.62, isSuper ? 5.8 : 4.2);

    switch (id) {
      case 'mitena': {
        // Rotating Hexagonal Crystalline Snowflake Sigil shattering into shards
        const flakeGeo = fx.trackG(makeStarGeo(6, 2.4 * sc, 0.85 * sc, 0.05));
        const flake = new THREE.Mesh(flakeGeo, fx.basicMat(0xe0f2fe, 0.92));
        flake.rotation.x = -Math.PI / 2;
        flake.position.y = 0.25;
        g.add(flake);
        const shGeo = fx.trackG(new THREE.OctahedronGeometry(0.18 * sc, 0));
        const shards: THREE.Mesh[] = [];
        for (let i = 0; i < 12; i++) {
          const sm = new THREE.Mesh(shGeo, fx.basicMat(0x7dd3fc, 0.95));
          g.add(sm);
          shards.push(sm);
        }
        fx.commit((t) => {
          flake.position.y = 0.25 + t * 1.45;
          flake.rotation.z += 0.08;
          flake.scale.setScalar(easeOutCubic(Math.min(1, t / 0.35)));
          const a = fadeOut(t, 0.6);
          flake.material.opacity = a;
          shards.forEach((sm, i) => {
            const ang = (i / 12) * Math.PI * 2;
            const r = t * 2.8 * sc;
            sm.position.set(Math.cos(ang) * r, 0.4 + Math.sin(t * Math.PI) * 1.8, Math.sin(ang) * r);
            sm.rotation.set(t * 8, t * 6, 0);
            (sm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'alena': {
        // Double Counter-Rotating Spiral Water Torus Funnels
        const rGeo = fx.trackG(new THREE.TorusGeometry(1.55 * sc, 0.09, 10, 32));
        const r1 = new THREE.Mesh(rGeo, fx.basicMat(0x06b6d4, 0.88));
        const r2 = new THREE.Mesh(rGeo, fx.basicMat(0xbae6fd, 0.85));
        r1.rotation.x = Math.PI / 2;
        r2.rotation.x = Math.PI / 2;
        r1.position.y = 0.6;
        r2.position.y = 1.4;
        g.add(r1, r2);
        fx.commit((t) => {
          const s = 0.45 + easeOutCubic(t) * 1.4;
          r1.scale.setScalar(s);
          r2.scale.setScalar(s * 0.82);
          r1.position.y = 0.3 + t * 1.6;
          r2.position.y = 1.6 - t * 0.6;
          const a = fadeOut(t, 0.62);
          r1.material.opacity = a;
          r2.material.opacity = a;
        });
        break;
      }
      case 'danaya': {
        // 8 Curved Organic Vine/Root Arches bursting outward like blooming thorns
        const rGeo = fx.trackG(makeCurveTube([[0.25, 0, 0], [0.85 * sc, 1.35 * sc, 0], [1.9 * sc, 0.65 * sc, 0]], 0.08 * sc, 18));
        const roots: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const rm = new THREE.Mesh(rGeo, fx.stdMat(0x3f6212, 0x22c55e, 0.75, 0.96));
          rm.rotation.y = (i / 8) * Math.PI * 2;
          g.add(rm);
          roots.push(rm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.36));
          const a = fadeOut(t, 0.68);
          roots.forEach((rm) => {
            rm.scale.setScalar(Math.max(0.05, s));
            (rm.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'pirena': {
        // Massive Twin Outstretched Golden-Crimson Phoenix Fire Wings
        const wGeo = fx.trackG(makeWingGeo(2.8 * sc, 1.85 * sc));
        const wL = new THREE.Mesh(wGeo, fx.basicMat(0xff4500, 0.92));
        const wR = new THREE.Mesh(wGeo, fx.basicMat(0xfef08a, 0.88));
        wL.scale.x = -1;
        g.position.y = gy + 1.0;
        g.add(wL, wR);
        fx.commit((t) => {
          const flap = Math.sin(t * Math.PI) * 0.45;
          wL.rotation.y = 0.25 + flap;
          wR.rotation.y = -0.25 - flap;
          const s = easeOutBack(Math.min(1, t / 0.32));
          g.scale.setScalar(Math.max(0.1, s));
          const a = fadeOut(t, 0.6);
          wL.material.opacity = a * 0.92;
          wR.material.opacity = a * 0.88;
        });
        break;
      }
      case 'amihan': {
        // Tall Inverted Conical Multi-Tier Cyclone Funnel of stacked wind bands
        const bands: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const bm = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry((0.48 + i * 0.32) * sc, 0.045, 8, 28)),
            fx.basicMat(i % 2 === 0 ? 0xf8fafc : 0x93c5fd, 0.86),
          );
          bm.rotation.x = Math.PI / 2;
          bm.position.y = 0.3 + i * 0.48;
          g.add(bm);
          bands.push(bm);
        }
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.62);
          bands.forEach((bm, i) => {
            bm.position.x = Math.sin(el * 12 + i * 0.9) * 0.16;
            bm.scale.setScalar(0.8 + t * 0.45);
            (bm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'minea': {
        // 4 Cardinal Elemental Obelisks (Fire/Water/Earth/Air) linked by gold halo arc
        const colors = [0xef4444, 0x06b6d4, 0x22c55e, 0xe0f2fe];
        const oGeo = fx.trackG(new THREE.CylinderGeometry(0.12 * sc, 0.28 * sc, 2.2 * sc, 6));
        const obs: THREE.Mesh[] = [];
        colors.forEach((c, i) => {
          const ang = (i / 4) * Math.PI * 2;
          const om = new THREE.Mesh(oGeo, fx.basicMat(c, 0.9));
          om.position.set(Math.cos(ang) * 1.9 * sc, 1.05, Math.sin(ang) * 1.9 * sc);
          g.add(om);
          obs.push(om);
        });
        const halo = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(1.9 * sc, 0.06, 8, 40)),
          fx.basicMat(0xfde047, 0.95),
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 1.9;
        g.add(halo);
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.34));
          const a = fadeOut(t, 0.64);
          obs.forEach((om) => {
            om.scale.y = Math.max(0.05, s);
            (om.material as THREE.MeshBasicMaterial).opacity = a;
          });
          halo.rotation.z += 0.08;
          halo.material.opacity = a;
        });
        break;
      }
      case 'cassiopea': {
        // 3 Tilted Gyroscopic Golden-Violet Astrolabe Gimbal Rings on X, Y, Z axes
        g.position.y = gy + 1.35;
        const g1 = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.7 * sc, 0.05, 8, 36)), fx.basicMat(0xfde047, 0.92));
        const g2 = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.38 * sc, 0.05, 8, 36)), fx.basicMat(0xc084fc, 0.92));
        const g3 = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.06 * sc, 0.045, 8, 36)), fx.basicMat(0xf5f3ff, 0.9));
        g.add(g1, g2, g3);
        fx.commit((t) => {
          const s = easeOutCubic(Math.min(1, t / 0.32));
          g.scale.setScalar(0.25 + s * 0.9);
          g1.rotation.x += 0.08;
          g2.rotation.y += 0.11;
          g3.rotation.z += 0.14;
          const a = fadeOut(t, 0.62);
          g1.material.opacity = a;
          g2.material.opacity = a;
          g3.material.opacity = a;
        });
        break;
      }
      case 'adhara': {
        // 5 Dark Cursed Needle-Pillars connected by glowing magenta pentagram ring
        const pGeo = fx.trackG(new THREE.ConeGeometry(0.14 * sc, 2.5 * sc, 5));
        const star = new THREE.Mesh(fx.trackG(makeStarGeo(5, 2.05 * sc, 0.85 * sc, 0.03)), fx.basicMat(0xec4899, 0.9));
        star.rotation.x = -Math.PI / 2;
        star.position.y = 0.08;
        g.add(star);
        const needles: THREE.Mesh[] = [];
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const nm = new THREE.Mesh(pGeo, fx.stdMat(0x1f0a2b, 0xa855f7, 1.3, 0.94));
          nm.position.set(Math.cos(ang) * 2.0 * sc, 1.15, Math.sin(ang) * 2.0 * sc);
          g.add(nm);
          needles.push(nm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.32));
          const a = fadeOut(t, 0.64);
          star.material.opacity = a;
          needles.forEach((nm) => {
            nm.scale.y = Math.max(0.05, s);
            (nm.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'emre': {
        // 3 Concentric Stacked Golden Sun-Halos ascending upward
        const halos: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const hm = new THREE.Mesh(
            fx.trackG(makeStarGeo(12, (1.6 + i * 0.45) * sc, (1.2 + i * 0.32) * sc, 0.04)),
            fx.basicMat(i === 1 ? 0xffffff : 0xfacc15, 0.9),
          );
          hm.rotation.x = -Math.PI / 2;
          hm.position.y = 0.25 + i * 0.65;
          g.add(hm);
          halos.push(hm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.62);
          halos.forEach((hm, i) => {
            hm.position.y = 0.2 + i * 0.65 + t * 1.4;
            hm.rotation.z = t * (i % 2 === 0 ? 2.5 : -2.5);
            (hm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'arde': {
        // 10 Curved Brimstone Ribcage Pillars arching inward over Arde
        const ribGeo = fx.trackG(makeCurveTube([[1.9 * sc, 0, 0], [1.65 * sc, 1.35 * sc, 0], [0.55 * sc, 2.25 * sc, 0]], 0.1 * sc, 18));
        const ribs: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const rm = new THREE.Mesh(ribGeo, fx.stdMat(0x1f1414, 0xff4500, 1.45, 0.95));
          rm.rotation.y = (i / 10) * Math.PI * 2;
          g.add(rm);
          ribs.push(rm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.34));
          const a = fadeOut(t, 0.65);
          ribs.forEach((rm) => {
            rm.scale.setScalar(Math.max(0.05, s));
            (rm.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'haliya': {
        // 2 Glowing Miniature Moons orbiting at tilted ellipses around Haliya
        g.position.y = gy + 1.35;
        const mGeo = fx.trackG(new THREE.SphereGeometry(0.38 * sc, 20, 16));
        const m1 = new THREE.Mesh(mGeo, fx.basicMat(0xf8fafc, 0.96));
        const m2 = new THREE.Mesh(mGeo, fx.basicMat(0x67e8f9, 0.9));
        const t1 = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.85 * sc, 0.028, 6, 40)), fx.basicMat(0xe0f2fe, 0.6));
        const t2 = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.85 * sc, 0.028, 6, 40)), fx.basicMat(0x67e8f9, 0.6));
        t1.rotation.x = Math.PI * 0.35;
        t2.rotation.x = -Math.PI * 0.35;
        g.add(m1, m2, t1, t2);
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.66);
          const ang = el * 6.5;
          m1.position.set(Math.cos(ang) * 1.85 * sc, Math.sin(ang) * 0.78, Math.sin(ang) * 1.65);
          m2.position.set(Math.cos(ang + Math.PI) * 1.85 * sc, -Math.sin(ang + Math.PI) * 0.78, Math.sin(ang + Math.PI) * 1.65);
          m1.material.opacity = a;
          m2.material.opacity = a;
          t1.material.opacity = a * 0.6;
          t2.material.opacity = a * 0.6;
        });
        break;
      }
      case 'ether': {
        // Stacked Undulating Emerald-Gold Serpent Coils constricting upward
        const coils: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          const cm = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry((1.65 - i * 0.14) * sc, 0.1 * sc, 10, 32)),
            fx.stdMat(0x064e3b, i % 2 === 0 ? 0x10b981 : 0xfacc15, 1.1, 0.92),
          );
          cm.rotation.x = Math.PI / 2;
          cm.position.y = 0.25 + i * 0.55;
          g.add(cm);
          coils.push(cm);
        }
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.66);
          coils.forEach((cm, i) => {
            const s = 1.25 - Math.sin(t * Math.PI) * 0.35;
            cm.scale.setScalar(s);
            cm.position.y = 0.25 + i * 0.55 + Math.sin(el * 10 + i) * 0.1;
            (cm.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'lira': {
        // Pulsing Acoustic Sphere of 4 Intersecting Sonic Rings
        g.position.y = gy + 1.25;
        const rings: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          const rm = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry(1.5 * sc, 0.036, 8, 36)),
            fx.basicMat(i % 2 === 0 ? 0x7dd3fc : 0xf8fafc, 0.88),
          );
          rm.rotation.set(i * 0.6, i * 0.8, 0);
          g.add(rm);
          rings.push(rm);
        }
        fx.commit((t) => {
          const s = 0.3 + easeOutCubic(t) * 1.45;
          const a = fadeOut(t, 0.58);
          rings.forEach((rm) => {
            rm.scale.setScalar(s);
            rm.rotation.y += 0.08;
            (rm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'mira': {
        // 6 Fiery Lotus-Petal Curved Plates opening outward like a volcanic flower
        const pGeo = fx.trackG(makePetalGeo(0.55 * sc, 2.0 * sc));
        const petals: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(pGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfde047, 0.92));
          pm.rotation.y = (i / 6) * Math.PI * 2;
          g.add(pm);
          petals.push(pm);
        }
        fx.commit((t) => {
          const open = easeOutCubic(Math.min(1, t / 0.42));
          const a = fadeOut(t, 0.6);
          petals.forEach((pm) => {
            pm.rotation.x = THREE.MathUtils.lerp(0.2, 1.32, open);
            (pm.material as THREE.MeshBasicMaterial).opacity = a * 0.92;
          });
        });
        break;
      }
      case 'lavanea': {
        // Horizontal Flat Fiery Corona Wheel with 12 radiating sun-flares
        const wheel = new THREE.Mesh(
          fx.trackG(makeStarGeo(12, 2.6 * sc, 1.1 * sc, 0.06)),
          fx.basicMat(0xf97316, 0.95),
        );
        wheel.rotation.x = -Math.PI / 2;
        wheel.position.y = 0.24;
        g.add(wheel);
        fx.commit((t) => {
          wheel.rotation.z += 0.16;
          wheel.scale.setScalar(0.35 + easeOutCubic(t) * 1.15);
          wheel.material.opacity = fadeOut(t, 0.62);
        });
        break;
      }
      case 'alipato': {
        // 8 Rising Glowing Fire-Orb Lanterns spiraling upward in double helix
        const lGeo = fx.trackG(new THREE.OctahedronGeometry(0.2 * sc, 0));
        const lanterns: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const lm = new THREE.Mesh(lGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfacc15, 0.95));
          g.add(lm);
          lanterns.push(lm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.68);
          lanterns.forEach((lm, i) => {
            const ang = (i / 8) * Math.PI * 2 + t * 5.2;
            const r = 0.6 + t * 1.8 * sc;
            lm.position.set(Math.cos(ang) * r, 0.2 + t * 2.8 + (i % 2) * 0.35, Math.sin(ang) * r);
            lm.rotation.y += 0.2;
            (lm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'avilan': {
        // Whirlwind Dome of 14 Spinning Individual Flat Quill-Feathers
        const fGeo = fx.trackG(makeFeatherGeo(0.55 * sc, 0.1 * sc));
        const feathers: THREE.Mesh[] = [];
        for (let i = 0; i < 14; i++) {
          const fm = new THREE.Mesh(fGeo, fx.basicMat(i % 3 === 0 ? 0xfde047 : 0xf8fafc, 0.94));
          g.add(fm);
          feathers.push(fm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.64);
          feathers.forEach((fm, i) => {
            const ang = (i / 14) * Math.PI * 2 + t * 6.5;
            const r = (0.85 + Math.sin(t * Math.PI) * 1.4) * sc;
            fm.position.set(Math.cos(ang) * r, 0.4 + ((i * 0.23 + t * 2.2) % 2.1), Math.sin(ang) * r);
            fm.rotation.set(t * 5, -ang, t * 7);
            (fm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'erenea': {
        // 6 Glowing Cyan Star Nodes linked by geometric tilted constellation ring
        g.position.y = gy + 1.45;
        const ring = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.85 * sc, 0.025, 6, 6)), fx.basicMat(0x7dd3fc, 0.85));
        ring.rotation.x = Math.PI * 0.35;
        g.add(ring);
        const sGeo = fx.trackG(makeStarGeo(4, 0.26 * sc, 0.08 * sc, 0.02));
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const sm = new THREE.Mesh(sGeo, fx.basicMat(0xffffff, 0.98));
          sm.position.set(Math.cos(ang) * 1.85 * sc, Math.sin(ang) * 1.85 * sc, 0);
          ring.add(sm);
        }
        fx.commit((t) => {
          ring.rotation.z += 0.06;
          g.scale.setScalar(easeOutBack(Math.min(1, t / 0.35)));
          const a = fadeOut(t, 0.62);
          g.traverse((o) => {
            if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'agua': {
        // Scalloped Semicircle of 7 Translucent Nacreous Shell-Petals blooming open
        const pGeo = fx.trackG(makePetalGeo(0.45 * sc, 1.85 * sc));
        const shells: THREE.Mesh[] = [];
        for (let i = 0; i < 7; i++) {
          const sm = new THREE.Mesh(pGeo, fx.stdMat(0xbae6fd, 0x0284c7, 0.95, 0.78));
          sm.rotation.y = (i / 7) * Math.PI * 2;
          g.add(sm);
          shells.push(sm);
        }
        fx.commit((t) => {
          const open = easeOutCubic(Math.min(1, t / 0.4));
          const a = fadeOut(t, 0.66);
          shells.forEach((sm) => {
            sm.rotation.x = THREE.MathUtils.lerp(0.25, 1.38, open);
            (sm.material as THREE.MeshStandardMaterial).opacity = a * 0.78;
          });
        });
        break;
      }
      case 'celebes': {
        // 10 Softly Bobbing Bioluminescent Deep-Sea Cyan Orbs in concentric tide rings
        const oGeo = fx.trackG(new THREE.SphereGeometry(0.2 * sc, 14, 12));
        const orbs: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const om = new THREE.Mesh(oGeo, fx.basicMat(i % 2 === 0 ? 0x0ea5e9 : 0x67e8f9, 0.88));
          g.add(om);
          orbs.push(om);
        }
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.68);
          orbs.forEach((om, i) => {
            const ang = (i / 10) * Math.PI * 2 + t * 2.2;
            const r = (i % 2 === 0 ? 1.15 : 1.95) * sc;
            om.position.set(Math.cos(ang) * r, 0.55 + Math.sin(el * 6 + i) * 0.45 + t * 0.8, Math.sin(ang) * r);
            (om.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'harahem': {
        // 6 Thick Octagonal Mossy-Jade Pillars capped with glowing gold rings in hexagon
        const pilGeo = fx.trackG(new THREE.CylinderGeometry(0.24 * sc, 0.28 * sc, 1.85 * sc, 8));
        const capGeo = fx.trackG(new THREE.TorusGeometry(0.26 * sc, 0.04, 8, 16));
        const pils: THREE.Group[] = [];
        for (let i = 0; i < 6; i++) {
          const pg = new THREE.Group();
          const ang = (i / 6) * Math.PI * 2;
          const pm = new THREE.Mesh(pilGeo, fx.stdMat(0x166534, 0x22c55e, 0.65, 0.96));
          pm.position.y = 0.92;
          const cap = new THREE.Mesh(capGeo, fx.basicMat(0xfde047, 0.95));
          cap.rotation.x = Math.PI / 2;
          cap.position.y = 1.86;
          pg.add(pm, cap);
          pg.position.set(Math.cos(ang) * 1.9 * sc, 0, Math.sin(ang) * 1.9 * sc);
          g.add(pg);
          pils.push(pg);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.34));
          pils.forEach((pg) => (pg.scale.y = Math.max(0.05, s)));
          if (t > 0.7) g.position.y = gy - ((t - 0.7) / 0.3) * 1.6;
        });
        break;
      }
      case 'sari_a': {
        // 10 Warm Golden-Emerald Firefly Diamond Spheres drifting along helical curves
        const dGeo = fx.trackG(new THREE.OctahedronGeometry(0.16 * sc, 0));
        const flies: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const fm = new THREE.Mesh(dGeo, fx.basicMat(i % 2 === 0 ? 0x4ade80 : 0xfde047, 0.95));
          g.add(fm);
          flies.push(fm);
        }
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.7);
          flies.forEach((fm, i) => {
            const ang = (i / 10) * Math.PI * 2 + el * 3.5;
            const r = (0.7 + t * 1.6) * sc;
            fm.position.set(Math.cos(ang) * r, 0.4 + Math.sin(el * 8 + i) * 0.6 + t * 1.3, Math.sin(ang) * r);
            fm.rotation.y += 0.16;
            (fm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'gargan': {
        // Nightmare Rift Dome encircled by 8 rising jagged Obsidian Monolith Fangs
        const dome = new THREE.Mesh(
          fx.trackG(new THREE.SphereGeometry(1.75 * sc, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
          fx.basicMat(0x581c87, 0.56),
        );
        const cage = new THREE.Mesh(
          fx.trackG(new THREE.IcosahedronGeometry(1.95 * sc, 1)),
          fx.trackM(new THREE.MeshBasicMaterial({ color: 0xa855f7, wireframe: true, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })),
        );
        cage.position.y = 0.85 * sc;
        g.add(dome, cage);

        const fangGeo = fx.trackG(new THREE.ConeGeometry(0.28 * sc, 2.5 * sc, 5));
        const fangs: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const fm = new THREE.Mesh(fangGeo, fx.stdMat(0x09090b, 0x9333ea, 1.1, 0.95));
          fm.position.set(Math.cos(ang) * 2.15 * sc, -0.6, Math.sin(ang) * 2.15 * sc);
          fm.rotation.z = -Math.cos(ang) * 0.25;
          fm.rotation.x = Math.sin(ang) * 0.25;
          g.add(fm);
          fangs.push(fm);
        }
        fx.commit((t, _dt, el) => {
          const e = easeOutCubic(t);
          const a = fadeOut(t, 0.62);
          dome.scale.setScalar(0.35 + e * 1.15);
          dome.material.opacity = a * 0.52;
          cage.scale.setScalar(0.3 + e * 1.2);
          cage.rotation.y = el * 2.4;
          (cage.material as THREE.MeshBasicMaterial).opacity = a * 0.7;
          fangs.forEach((fm, i) => {
            fm.position.y = e * 1.1 * sc + Math.sin(el * 8 + i) * 0.08;
            fm.scale.y = 0.4 + e * 0.85;
          });
        });
        break;
      }
      case 'avria': {
        // Rotating Spiked Imperial Malice Crown rising around the foe with floating Hex Runes
        const band = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.05 * sc, 0.14 * sc, 8, 28)),
          fx.stdMat(0x581c87, 0xe11d48, 1.2, 0.95),
        );
        band.rotation.x = Math.PI / 2;
        const crownGroup = new THREE.Group();
        crownGroup.add(band);
        const spikeGeo = fx.trackG(new THREE.ConeGeometry(0.22 * sc, 1.35 * sc, 4));
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const sp = new THREE.Mesh(spikeGeo, fx.basicMat(i % 2 === 0 ? 0xfde047 : 0xe11d48, 0.95));
          sp.position.set(Math.cos(ang) * 2.05 * sc, 0.65 * sc, Math.sin(ang) * 2.05 * sc);
          crownGroup.add(sp);
        }
        g.add(crownGroup);
        fx.commit((t, _dt, el) => {
          const e = easeOutCubic(t);
          const a = fadeOut(t, 0.6);
          crownGroup.position.y = 0.25 + e * 1.35 * sc;
          crownGroup.rotation.y = el * 3.2;
          crownGroup.scale.setScalar(0.45 + e * 0.78);
          crownGroup.traverse((o) => {
            if (o instanceof THREE.Mesh) (o.material as THREE.Material).opacity = a * 0.9;
          });
        });
        break;
      }
      default: {
        const ring = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.0 * sc, 0.12, 10, 36)),
          fx.basicMat(p.glow, 0.85),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.25;
        g.add(ring);
        fx.commit((t) => {
          ring.scale.setScalar(0.35 + t * 1.4);
          ring.material.opacity = fadeOut(t, 0.55) * 0.85;
        });
        break;
      }
    }
  }

  // =========================================================================
  // SLOT 5: ULTIMATE (Signature grand centerpiece — NO beam changes!)
  // =========================================================================
  public spawnUltimate(
    id: FighterId,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    dirX: number,
  ) {
    const p = this.palette(id);
    const fx = this.createEffect(1.35);
    const g = fx.group;
    const ty = groundHeightAt(targetPos.x, targetPos.z);
    g.position.set(targetPos.x, ty, targetPos.z);
    const sign = dirX >= 0 ? 1 : -1;
    this.spawnShockFlash(targetPos, p.glowNum, p.coreNum, 4.6, 0.9, 8.6);

    switch (id) {
      case 'mitena': {
        // Colossal Floating Cryo Crown Ring raining 14 angled icicle javelins into glacier monolith
        const crown = new THREE.Mesh(
          fx.trackG(makeStarGeo(10, 2.55, 1.85, 0.08)),
          fx.basicMat(0xbae6fd, 0.92),
        );
        crown.rotation.x = Math.PI / 2;
        crown.position.y = 4.2;
        g.add(crown);
        const mono = new THREE.Mesh(
          fx.trackG(new THREE.OctahedronGeometry(0.95, 0)),
          fx.stdMat(0xe0f2fe, 0x38bdf8, 1.3, 0.86),
        );
        mono.scale.set(0.85, 2.1, 0.85);
        mono.position.y = 1.6;
        g.add(mono);
        const javGeo = fx.trackG(new THREE.ConeGeometry(0.09, 1.25, 5));
        javGeo.rotateX(Math.PI);
        const javs: THREE.Mesh[] = [];
        for (let i = 0; i < 14; i++) {
          const jm = new THREE.Mesh(javGeo, fx.basicMat(0xffffff, 0.94));
          g.add(jm);
          javs.push(jm);
        }
        fx.commit((t) => {
          crown.rotation.z += 0.05;
          mono.scale.y = 2.1 * easeOutBack(Math.min(1, t / 0.45));
          const a = fadeInOut(t, 0.1, 0.72);
          crown.material.opacity = a;
          mono.material.opacity = a * 0.86;
          javs.forEach((jm, i) => {
            const ang = (i / 14) * Math.PI * 2;
            const lt = THREE.MathUtils.clamp((t - i * 0.03) / 0.38, 0, 1);
            jm.position.set(
              Math.cos(ang) * THREE.MathUtils.lerp(2.2, 0.3, lt),
              THREE.MathUtils.lerp(4.4, 0.3, easeInCubic(lt)),
              Math.sin(ang) * THREE.MathUtils.lerp(2.2, 0.3, lt),
            );
            (jm.material as THREE.MeshBasicMaterial).opacity = lt > 0 ? a : 0;
          });
        });
        break;
      }
      case 'alena': {
        // Coiling 3D Sea-Serpent Spiral of Aqua Rings beneath water-geyser crown
        const rings: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const rm = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry(0.95 + Math.sin(i * 0.5) * 0.35, 0.11, 8, 28)),
            fx.basicMat(i % 2 === 0 ? 0x06b6d4 : 0xbae6fd, 0.86),
          );
          rm.rotation.x = Math.PI / 2;
          g.add(rm);
          rings.push(rm);
        }
        fx.commit((t) => {
          const a = fadeInOut(t, 0.08, 0.74);
          rings.forEach((rm, i) => {
            const ang = t * 6 + i * 0.65;
            rm.position.set(Math.cos(ang) * 0.55, 0.25 + i * 0.36 * easeOutCubic(Math.min(1, t / 0.45)), Math.sin(ang) * 0.55);
            rm.rotation.y = ang;
            (rm.material as THREE.MeshBasicMaterial).opacity = a * 0.86;
          });
        });
        break;
      }
      case 'danaya': {
        // Colossal Descending Emerald-Stone Fist/Monolith slamming into cracked slabs
        const fist = new THREE.Mesh(
          fx.trackG(new THREE.DodecahedronGeometry(1.18, 0)),
          fx.stdMat(0x365314, 0x22c55e, 1.0, 0.96),
        );
        g.add(fist);
        const slabGeo = fx.trackG(new THREE.BoxGeometry(0.7, 0.22, 0.7));
        const slabs: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const sm = new THREE.Mesh(slabGeo, fx.stdMat(0x57534e, 0x4ade80, 0.55));
          g.add(sm);
          slabs.push(sm);
        }
        fx.commit((t) => {
          const drop = easeInCubic(Math.min(1, t / 0.28));
          fist.position.y = THREE.MathUtils.lerp(5.2, 1.1, drop);
          const impact = t >= 0.28 ? easeOutCubic((t - 0.28) / 0.72) : 0;
          const a = fadeOut(t, 0.72);
          fist.material.opacity = a;
          slabs.forEach((sm, i) => {
            const ang = (i / 8) * Math.PI * 2;
            const r = 0.6 + impact * 2.5;
            sm.position.set(Math.cos(ang) * r, 0.2 + Math.sin(impact * Math.PI) * 1.1, Math.sin(ang) * r);
            sm.rotation.set(impact * 2.2, ang, impact * 1.8);
            (sm.material as THREE.MeshStandardMaterial).opacity = t >= 0.26 ? a : 0;
          });
        });
        break;
      }
      case 'pirena': {
        // Giant Blazing Ring-Sun collapsing inward into rising supernova rings
        const sun = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.3, 0.16, 12, 40)),
          fx.basicMat(0xfef08a, 0.95),
        );
        sun.position.y = 2.0;
        g.add(sun);
        const col = new THREE.Mesh(
          fx.trackG(new THREE.CylinderGeometry(0.9, 1.35, 5.2, 20, 1, true)),
          fx.basicMat(0xff4500, 0.78),
        );
        col.position.y = 2.6;
        g.add(col);
        fx.commit((t) => {
          const collapse = t < 0.38 ? 1 - t / 0.38 * 0.65 : 0.35 + ((t - 0.38) / 0.62) * 1.4;
          sun.scale.setScalar(collapse);
          sun.rotation.y = t * 5;
          col.scale.set(t >= 0.35 ? 1 + (t - 0.35) * 0.9 : 0.01, 1, t >= 0.35 ? 1 + (t - 0.35) * 0.9 : 0.01);
          const a = fadeOut(t, 0.68);
          sun.material.opacity = a;
          col.material.opacity = t >= 0.35 ? a * 0.78 : 0;
        });
        break;
      }
      case 'amihan': {
        // Giant Twin Sky-Rings parting overhead raining 10 swirling wind-feather spears
        const rGeo = fx.trackG(new THREE.TorusGeometry(2.2, 0.08, 8, 36));
        const r1 = new THREE.Mesh(rGeo, fx.basicMat(0xe0f2fe, 0.9));
        const r2 = new THREE.Mesh(rGeo, fx.basicMat(0x60a5fa, 0.85));
        r1.rotation.x = Math.PI / 2;
        r2.rotation.x = Math.PI / 2;
        r1.position.y = 3.8;
        r2.position.y = 4.3;
        g.add(r1, r2);
        const fGeo = fx.trackG(makeFeatherGeo(0.95, 0.14));
        const feathers: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const fm = new THREE.Mesh(fGeo, fx.basicMat(0xf8fafc, 0.94));
          g.add(fm);
          feathers.push(fm);
        }
        fx.commit((t) => {
          r1.position.x = -Math.sin(t * Math.PI) * 0.55;
          r2.position.x = Math.sin(t * Math.PI) * 0.55;
          const a = fadeOut(t, 0.68);
          r1.material.opacity = a;
          r2.material.opacity = a;
          feathers.forEach((fm, i) => {
            const ang = (i / 10) * Math.PI * 2 + t * 8;
            const r = THREE.MathUtils.lerp(2.2, 0.35, t);
            fm.position.set(Math.cos(ang) * r, 4.1 - t * 3.8, Math.sin(ang) * r);
            fm.rotation.set(t * 9, ang, 0);
            (fm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'minea': {
        // 4 Giant Orbiting Brilyante Rings converging into a blazing golden dodecahedron gem
        const cols = [0xef4444, 0x06b6d4, 0x22c55e, 0xf8fafc];
        const rings = cols.map((c, i) => {
          const rm = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(2.15, 0.08, 8, 36)), fx.basicMat(c, 0.92));
          rm.rotation.set(i * 0.78, i * 0.5, 0);
          rm.position.y = 2.0;
          g.add(rm);
          return rm;
        });
        const core = new THREE.Mesh(fx.trackG(new THREE.DodecahedronGeometry(0.68, 0)), fx.basicMat(0xfef08a, 0.98));
        core.position.y = 2.0;
        g.add(core);
        fx.commit((t) => {
          const conv = t < 0.5 ? 1 - t * 0.8 : 0.6 + (t - 0.5) * 2.2;
          const a = fadeOut(t, 0.7);
          rings.forEach((rm, i) => {
            rm.scale.setScalar(conv);
            rm.rotation.x += 0.08 + i * 0.02;
            rm.rotation.y += 0.06;
            (rm.material as THREE.MeshBasicMaterial).opacity = a;
          });
          core.scale.setScalar(easeOutBack(Math.min(1, t / 0.45)) * (t > 0.5 ? 1.5 : 1));
          core.rotation.y += 0.14;
          core.material.opacity = a;
        });
        break;
      }
      case 'cassiopea': {
        // Floating Crescent Moon + Golden Eye Iris Mandala raining star-silver dust rays
        const eyeRing = new THREE.Mesh(fx.trackG(new THREE.TorusGeometry(1.75, 0.08, 8, 40)), fx.basicMat(0xfde047, 0.94));
        const moon = new THREE.Mesh(fx.trackG(makeCrescentGeo(1.3, 0.82, Math.PI * 1.4, 0.05)), fx.basicMat(0xe9d5ff, 0.95));
        const iris = new THREE.Mesh(fx.trackG(new THREE.SphereGeometry(0.45, 16, 12)), fx.basicMat(0xffffff, 0.98));
        eyeRing.position.y = 3.6;
        moon.position.y = 3.6;
        iris.position.y = 3.6;
        g.add(eyeRing, moon, iris);
        const rayGeo = fx.trackG(new THREE.CylinderGeometry(0.06, 0.18, 3.8, 8, 1, true));
        const rays: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const rm = new THREE.Mesh(rayGeo, fx.basicMat(0xc4b5fd, 0.55));
          const ang = (i / 6) * Math.PI * 2;
          rm.position.set(Math.cos(ang) * 0.9, 1.8, Math.sin(ang) * 0.9);
          g.add(rm);
          rays.push(rm);
        }
        fx.commit((t) => {
          eyeRing.rotation.z += 0.05;
          moon.rotation.z -= 0.04;
          const a = fadeInOut(t, 0.1, 0.72);
          eyeRing.material.opacity = a;
          moon.material.opacity = a;
          iris.material.opacity = a;
          rays.forEach((rm) => ((rm.material as THREE.MeshBasicMaterial).opacity = a * 0.55));
        });
        break;
      }
      case 'adhara': {
        // Giant Spinning Dark-Violet Portal pulling inward 12 soul-flame orbs
        const portal = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.35, 0.22, 10, 36)),
          fx.basicMat(0x7e22ce, 0.92),
        );
        portal.position.set(sign * 0.6, 2.0, -0.5);
        g.add(portal);
        const oGeo = fx.trackG(new THREE.SphereGeometry(0.2, 12, 10));
        const orbs: THREE.Mesh[] = [];
        for (let i = 0; i < 12; i++) {
          const om = new THREE.Mesh(oGeo, fx.basicMat(i % 2 === 0 ? 0xf472b6 : 0xa855f7, 0.94));
          g.add(om);
          orbs.push(om);
        }
        fx.commit((t) => {
          portal.rotation.z += 0.12;
          const a = fadeInOut(t, 0.1, 0.72);
          portal.material.opacity = a;
          orbs.forEach((om, i) => {
            const ang = (i / 12) * Math.PI * 2 + t * 7;
            const r = THREE.MathUtils.lerp(2.8, 0.15, Math.min(1, t / 0.78));
            om.position.set(Math.cos(ang) * r, 2.0 + Math.sin(ang) * r * 0.7, -0.5 + Math.sin(ang) * 0.5);
            (om.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'emre': {
        // Colossal Floating Golden Cross-Star Sigil blasting 8 angled sun-ray spears straight down
        const sigil = new THREE.Mesh(
          fx.trackG(makeStarGeo(8, 2.4, 0.78, 0.08)),
          fx.basicMat(0xfacc15, 0.96),
        );
        sigil.rotation.x = Math.PI / 2;
        sigil.position.y = 4.4;
        g.add(sigil);
        const sGeo = fx.trackG(new THREE.CylinderGeometry(0.05, 0.14, 4.6, 8));
        const spears: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const sm = new THREE.Mesh(sGeo, fx.basicMat(0xfef9c3, 0.92));
          sm.position.set(Math.cos(ang) * 1.15, 2.2, Math.sin(ang) * 1.15);
          sm.rotation.z = Math.cos(ang) * 0.22;
          sm.rotation.x = -Math.sin(ang) * 0.22;
          g.add(sm);
          spears.push(sm);
        }
        fx.commit((t) => {
          sigil.rotation.z += 0.06;
          const a = fadeInOut(t, 0.1, 0.72);
          sigil.material.opacity = a;
          spears.forEach((sm, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.04) / 0.3, 0, 1);
            sm.scale.set(1, Math.max(0.01, lt), 1);
            (sm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'arde': {
        // Giant Ring of Fiery Jagged Dragon Teeth slamming together horizontally
        const toothGeo = fx.trackG(new THREE.ConeGeometry(0.28, 1.35, 5));
        const teeth: THREE.Mesh[] = [];
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const tm = new THREE.Mesh(toothGeo, fx.stdMat(0x1f1414, 0xff4500, 1.8));
          tm.position.set(Math.cos(ang) * 2.1, 1.25, Math.sin(ang) * 2.1);
          tm.lookAt(g.position.x, g.position.y + 1.25, g.position.z);
          tm.rotateX(Math.PI / 2);
          g.add(tm);
          teeth.push(tm);
        }
        fx.commit((t) => {
          const slam = t < 0.38 ? 1 - (t / 0.38) * 0.65 : 0.35 + (t - 0.38) * 0.45;
          const a = fadeOut(t, 0.7);
          teeth.forEach((tm, i) => {
            const ang = (i / 12) * Math.PI * 2;
            tm.position.x = Math.cos(ang) * 2.4 * slam;
            tm.position.z = Math.sin(ang) * 2.4 * slam;
            (tm.material as THREE.MeshStandardMaterial).opacity = a;
          });
        });
        break;
      }
      case 'haliya': {
        // Giant Luminous Silver Full-Moon rising behind foe with 3 orbital eclipse rings
        const moon = new THREE.Mesh(fx.trackG(new THREE.SphereGeometry(1.55, 28, 22)), fx.basicMat(0xf8fafc, 0.96));
        moon.position.set(0, 2.2, -1.6);
        g.add(moon);
        const rings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const rm = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry(2.15 + i * 0.3, 0.045, 8, 44)),
            fx.basicMat(i === 1 ? 0x67e8f9 : 0xe0f2fe, 0.88),
          );
          rm.rotation.set(i * 0.52, i * 0.42, 0);
          rm.position.copy(moon.position);
          g.add(rm);
          rings.push(rm);
        }
        fx.commit((t) => {
          const rise = easeOutCubic(Math.min(1, t / 0.4));
          moon.position.y = THREE.MathUtils.lerp(0.6, 2.4, rise);
          const a = fadeInOut(t, 0.1, 0.72);
          moon.material.opacity = a * 0.96;
          rings.forEach((rm, i) => {
            rm.position.y = moon.position.y;
            rm.rotation.z += 0.05 * (i % 2 === 0 ? 1 : -1);
            (rm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'ether': {
        // Colossal Vertical Spinning Venom Ouroboros Ring firing 8 viper bolts inward
        const ouro = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.4, 0.18, 12, 42)),
          fx.stdMat(0x064e3b, 0x84cc16, 1.35, 0.92),
        );
        ouro.position.set(0, 2.0, -0.4);
        g.add(ouro);
        const bGeo = fx.trackG(new THREE.ConeGeometry(0.14, 0.85, 6));
        const bolts: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const bm = new THREE.Mesh(bGeo, fx.basicMat(0xa3e635, 0.95));
          g.add(bm);
          bolts.push(bm);
        }
        fx.commit((t) => {
          ouro.rotation.z += 0.1;
          const a = fadeOut(t, 0.72);
          ouro.material.opacity = a * 0.92;
          bolts.forEach((bm, i) => {
            const ang = (i / 8) * Math.PI * 2;
            const r = THREE.MathUtils.lerp(2.4, 0.15, Math.min(1, t / 0.52));
            bm.position.set(Math.cos(ang) * r, 2.0 + Math.sin(ang) * r, -0.4);
            bm.rotation.z = ang + Math.PI / 2;
            (bm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'lira': {
        // Grand Harmonic Harp-Arc overhead flashing 7 glowing plucked string beams down
        const arc = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.3, 0.08, 8, 36, Math.PI)),
          fx.basicMat(0x7dd3fc, 0.94),
        );
        arc.position.y = 2.0;
        g.add(arc);
        const stGeo = fx.trackG(new THREE.CylinderGeometry(0.035, 0.035, 4.2, 6));
        const strs: THREE.Mesh[] = [];
        for (let i = -3; i <= 3; i++) {
          const sm = new THREE.Mesh(stGeo, fx.basicMat(i % 2 === 0 ? 0xffffff : 0x38bdf8, 0.95));
          sm.position.set(i * 0.55, 2.0, 0);
          g.add(sm);
          strs.push(sm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.7);
          arc.material.opacity = a;
          strs.forEach((sm, i) => {
            const pulse = Math.abs(Math.sin((t * 6 - i * 0.35) * Math.PI));
            sm.scale.set(1 + pulse * 2.2, 1, 1 + pulse * 2.2);
            (sm.material as THREE.MeshBasicMaterial).opacity = a * (0.4 + pulse * 0.6);
          });
        });
        break;
      }
      case 'mira': {
        // Tall Twisting Crimson-Gold Ribbon Spiral capped by flaring sunburst halo
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          const a = u * Math.PI * 6;
          pts.push([Math.cos(a) * (0.45 + u * 0.95), u * 4.2, Math.sin(a) * (0.45 + u * 0.95)]);
        }
        const spiral = new THREE.Mesh(fx.trackG(makeCurveTube(pts, 0.14, 42)), fx.basicMat(0xff4500, 0.9));
        const burst = new THREE.Mesh(fx.trackG(makeStarGeo(10, 1.8, 0.7, 0.06)), fx.basicMat(0xfde047, 0.96));
        burst.rotation.x = Math.PI / 2;
        burst.position.y = 4.2;
        g.add(spiral, burst);
        fx.commit((t) => {
          spiral.rotation.y += 0.16;
          burst.rotation.z -= 0.14;
          const a = fadeInOut(t, 0.1, 0.72);
          spiral.material.opacity = a * 0.9;
          burst.material.opacity = a;
        });
        break;
      }
      case 'lavanea': {
        // Rising Cracked Magma Sphere erupting 6 arching parabolic lava-fountain streams
        const core = new THREE.Mesh(
          fx.trackG(new THREE.DodecahedronGeometry(0.95, 1)),
          fx.stdMat(0x271210, 0xff5a1f, 2.2),
        );
        core.position.y = 1.6;
        g.add(core);
        const fGeo = fx.trackG(makeCurveTube([[0, 0, 0], [1.1, 2.4, 0], [2.4, -1.5, 0]], 0.1, 20));
        const streams: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const sm = new THREE.Mesh(fGeo, fx.basicMat(0xf97316, 0.9));
          sm.position.y = 1.6;
          sm.rotation.y = (i / 6) * Math.PI * 2;
          g.add(sm);
          streams.push(sm);
        }
        fx.commit((t) => {
          core.rotation.set(t * 2.5, t * 3.5, 0);
          const s = easeOutCubic(Math.min(1, t / 0.42));
          const a = fadeOut(t, 0.7);
          core.material.opacity = a;
          streams.forEach((sm) => {
            sm.scale.setScalar(s);
            (sm.material as THREE.MeshBasicMaterial).opacity = a * 0.9;
          });
        });
        break;
      }
      case 'alipato': {
        // 6 Spinning Crossed Golden Fire-Daggers circling target then converging inward
        const dGeo = fx.trackG(new THREE.ConeGeometry(0.14, 1.15, 4));
        const daggers: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const dm = new THREE.Mesh(dGeo, fx.basicMat(i % 2 === 0 ? 0xff4500 : 0xfde047, 0.96));
          g.add(dm);
          daggers.push(dm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.72);
          const r = t < 0.55 ? 2.2 : THREE.MathUtils.lerp(2.2, 0.15, (t - 0.55) / 0.35);
          daggers.forEach((dm, i) => {
            const ang = (i / 6) * Math.PI * 2 + t * 9;
            dm.position.set(Math.cos(ang) * r, 1.45 + Math.sin(t * Math.PI * 2 + i) * 0.4, Math.sin(ang) * r);
            dm.rotation.z = ang + Math.PI / 2;
            (dm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'avilan': {
        // Giant Glowing V-Formation Sky-Crest raining 12 golden wing-feather arcs
        const crest = new THREE.Mesh(fx.trackG(makeWingGeo(2.8, 1.2)), fx.basicMat(0xfde047, 0.9));
        const crestL = new THREE.Mesh(fx.trackG(makeWingGeo(2.8, 1.2)), fx.basicMat(0xf8fafc, 0.9));
        crestL.scale.x = -1;
        crest.position.y = 4.2;
        crestL.position.y = 4.2;
        g.add(crest, crestL);
        const fGeo = fx.trackG(makeFeatherGeo(0.85, 0.13));
        const feathers: THREE.Mesh[] = [];
        for (let i = 0; i < 12; i++) {
          const fm = new THREE.Mesh(fGeo, fx.basicMat(i % 2 === 0 ? 0xf8fafc : 0xfacc15, 0.95));
          g.add(fm);
          feathers.push(fm);
        }
        fx.commit((t) => {
          const a = fadeOut(t, 0.7);
          crest.material.opacity = a * 0.9;
          crestL.material.opacity = a * 0.9;
          feathers.forEach((fm, i) => {
            const lt = THREE.MathUtils.clamp((t - i * 0.04) / 0.42, 0, 1);
            fm.position.set((i - 5.5) * 0.36, 4.4 - easeInCubic(lt) * 4.2, Math.sin(i * 1.4) * 0.65);
            fm.rotation.z = Math.PI + Math.sin(t * 6 + i) * 0.25;
            (fm.material as THREE.MeshBasicMaterial).opacity = lt > 0 ? a : 0;
          });
        });
        break;
      }
      case 'erenea': {
        // 3 Billowing Translucent Vertical Aurora Wave Curtains sweeping arena
        const cGeo = fx.trackG(new THREE.PlaneGeometry(5.8, 3.8, 16, 4));
        const curtains: THREE.Mesh[] = [];
        const cols = [0x7dd3fc, 0xc084fc, 0xf8fafc];
        cols.forEach((c, i) => {
          const cm = new THREE.Mesh(cGeo, fx.basicMat(c, 0.48));
          cm.position.set(0, 2.2, -0.8 - i * 0.65);
          g.add(cm);
          curtains.push(cm);
        });
        fx.commit((t, _dt, el) => {
          const a = fadeInOut(t, 0.14, 0.68);
          curtains.forEach((cm, i) => {
            cm.position.x = Math.sin(el * 2 + i) * 0.65;
            (cm.material as THREE.MeshBasicMaterial).opacity = a * 0.48;
          });
        });
        break;
      }
      case 'agua': {
        // Giant Vertical Rotating Water-Wheel Vortex crashing forward from caster
        g.position.set(casterPos.x + sign * 1.2, ty + 1.85, casterPos.z);
        const wheel = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(1.9, 0.35, 14, 36)),
          fx.stdMat(0x0ea5e9, 0x7dd3fc, 1.1, 0.82),
        );
        g.add(wheel);
        fx.commit((t) => {
          g.position.x = THREE.MathUtils.lerp(casterPos.x + sign * 1.0, targetPos.x, easeOutCubic(Math.min(1, t / 0.62)));
          wheel.rotation.z -= sign * 0.24;
          wheel.material.opacity = fadeOut(t, 0.68) * 0.82;
        });
        break;
      }
      case 'celebes': {
        // Tall Shimmering Deep-Indigo Hourglass Funnel lined with aqua ribs
        const top = new THREE.Mesh(
          fx.trackG(new THREE.ConeGeometry(2.1, 2.4, 24, 1, true)),
          fx.basicMat(0x0284c7, 0.58),
        );
        const bot = new THREE.Mesh(
          fx.trackG(new THREE.ConeGeometry(1.9, 2.4, 24, 1, true)),
          fx.basicMat(0x0ea5e9, 0.58),
        );
        top.position.y = 3.2;
        bot.position.y = 1.2;
        bot.rotation.x = Math.PI;
        g.add(top, bot);
        fx.commit((t) => {
          top.rotation.y += 0.14;
          bot.rotation.y -= 0.14;
          const a = fadeInOut(t, 0.1, 0.72);
          top.material.opacity = a * 0.58;
          bot.material.opacity = a * 0.58;
        });
        break;
      }
      case 'harahem': {
        // Sculpted Golden-Green Gaia World-Tree Crown erupting with drifting leaf-diamonds
        const trunk = new THREE.Mesh(
          fx.trackG(new THREE.CylinderGeometry(0.28, 0.52, 2.8, 10)),
          fx.stdMat(0x713f12, 0x22c55e, 0.55),
        );
        trunk.position.y = 1.4;
        const crown = new THREE.Mesh(
          fx.trackG(new THREE.DodecahedronGeometry(1.55, 1)),
          fx.basicMat(0x22c55e, 0.8),
        );
        crown.scale.set(1.25, 0.85, 1.25);
        crown.position.y = 3.0;
        g.add(trunk, crown);
        const lGeo = fx.trackG(new THREE.OctahedronGeometry(0.16, 0));
        const leaves: THREE.Mesh[] = [];
        for (let i = 0; i < 12; i++) {
          const lm = new THREE.Mesh(lGeo, fx.basicMat(i % 2 === 0 ? 0xfde047 : 0x4ade80, 0.94));
          g.add(lm);
          leaves.push(lm);
        }
        fx.commit((t) => {
          const s = easeOutBack(Math.min(1, t / 0.36));
          trunk.scale.y = Math.max(0.05, s);
          crown.scale.set(1.25 * s, 0.85 * s, 1.25 * s);
          const a = fadeOut(t, 0.72);
          crown.material.opacity = a * 0.8;
          leaves.forEach((lm, i) => {
            const ang = (i / 12) * Math.PI * 2 + t * 3.5;
            lm.position.set(Math.cos(ang) * (1.2 + t * 1.4), 3.1 - t * 2.2 + Math.sin(i) * 0.6, Math.sin(ang) * (1.2 + t * 1.4));
            (lm.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'sari_a': {
        // Double Layer of 8 Blooming Giant Glowing Emerald-Gold Flower Petals
        const pGeo = fx.trackG(makePetalGeo(0.68, 2.55));
        const outer: THREE.Mesh[] = [];
        const inner: THREE.Mesh[] = [];
        for (let i = 0; i < 8; i++) {
          const om = new THREE.Mesh(pGeo, fx.basicMat(0x22c55e, 0.88));
          om.rotation.y = (i / 8) * Math.PI * 2;
          g.add(om);
          outer.push(om);
          const im = new THREE.Mesh(pGeo, fx.basicMat(0xfde047, 0.92));
          im.rotation.y = (i / 8) * Math.PI * 2 + Math.PI / 8;
          im.scale.setScalar(0.72);
          g.add(im);
          inner.push(im);
        }
        fx.commit((t) => {
          const bloom = easeOutCubic(Math.min(1, t / 0.45));
          const a = fadeOut(t, 0.72);
          outer.forEach((om) => {
            om.rotation.x = THREE.MathUtils.lerp(0.18, 1.32, bloom);
            (om.material as THREE.MeshBasicMaterial).opacity = a * 0.88;
          });
          inner.forEach((im) => {
            im.rotation.x = THREE.MathUtils.lerp(0.1, 0.92, bloom);
            (im.material as THREE.MeshBasicMaterial).opacity = a * 0.92;
          });
        });
        break;
      }
      case 'gargan': {
        // Towering Void-Rift Gate launching 10 jagged dark-gem meteor shards into black-hole core
        const portal = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.65, 0.24, 12, 40)),
          fx.basicMat(0x9333ea, 0.95),
        );
        portal.position.y = 2.85;
        const coreVoid = new THREE.Mesh(
          fx.trackG(new THREE.CircleGeometry(2.5, 32)),
          fx.basicMat(0x09090b, 0.88, false),
        );
        coreVoid.position.y = 2.85;
        g.add(coreVoid, portal);

        const shardGeo = fx.trackG(new THREE.OctahedronGeometry(0.32, 0));
        shardGeo.scale(0.65, 2.2, 0.65);
        const shards: Array<{ m: THREE.Mesh; sx: number; sz: number; delay: number }> = [];
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          const m = new THREE.Mesh(shardGeo, fx.basicMat(i % 2 === 0 ? 0xc084fc : 0x7e22ce, 0.95));
          g.add(m);
          shards.push({ m, sx: Math.cos(ang) * 2.2, sz: Math.sin(ang) * 2.0, delay: i * 0.04 });
        }
        fx.commit((t, _dt, el) => {
          const a = fadeOut(t, 0.72);
          portal.rotation.z = el * 3.8;
          portal.scale.setScalar(0.5 + easeOutCubic(Math.min(1, t * 2)) * 0.65);
          portal.material.opacity = a * 0.92;
          coreVoid.material.opacity = a * 0.82;
          shards.forEach(({ m, sx, sz, delay }) => {
            const st = Math.max(0, Math.min(1, (t - delay) * 1.9));
            m.position.set(sx * (1 - st * 0.35), 4.6 - easeOutCubic(st) * 4.2, sz * (1 - st * 0.35));
            m.rotation.set(el * 5, el * 4, Math.atan2(sx, sz));
            (m.material as THREE.MeshBasicMaterial).opacity = a;
          });
        });
        break;
      }
      case 'avria': {
        // Inverted Crimson-Obsidian Imperial Spire ringed by 3 counter-spinning Clockwork Hex Rings
        const spire = new THREE.Mesh(
          fx.trackG(new THREE.ConeGeometry(1.15, 5.2, 6)),
          fx.stdMat(0x2e1065, 0xe11d48, 1.3, 0.94),
        );
        spire.rotation.x = Math.PI;
        spire.position.y = 4.6;
        g.add(spire);

        const hexRings: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const hr = new THREE.Mesh(
            fx.trackG(new THREE.TorusGeometry(1.45 + i * 0.85, 0.08, 6, 6)),
            fx.basicMat(i === 1 ? 0xfde047 : 0xa855f7, 0.94),
          );
          hr.rotation.x = Math.PI / 2;
          hr.position.y = 1.6 + i * 0.95;
          g.add(hr);
          hexRings.push(hr);
        }
        fx.commit((t, _dt, el) => {
          const drop = easeOutCubic(Math.min(1, t * 2.1));
          const a = fadeOut(t, 0.72);
          spire.position.y = 5.4 - drop * 3.1;
          spire.rotation.y = el * 2.8;
          hexRings.forEach((hr, i) => {
            hr.rotation.z = el * (i % 2 === 0 ? 3.5 : -4.2);
            hr.rotation.x = Math.PI / 2 + Math.sin(el * 2 + i) * 0.32;
            hr.scale.setScalar(0.55 + drop * 0.72);
            (hr.material as THREE.MeshBasicMaterial).opacity = a * 0.92;
          });
        });
        break;
      }
      default: {
        const ring = new THREE.Mesh(
          fx.trackG(new THREE.TorusGeometry(2.4, 0.18, 12, 36)),
          fx.basicMat(p.glow, 0.9),
        );
        ring.position.y = 1.6;
        g.add(ring);
        fx.commit((t) => {
          ring.scale.setScalar(0.4 + t * 1.3);
          ring.material.opacity = fadeOut(t, 0.65);
        });
        break;
      }
    }
  }

  public update(dt: number, elapsed: number) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.scene.remove(fx.group);
        fx.geometries.forEach((g) => g.dispose());
        fx.materials.forEach((m) => m.dispose());
        this.effects.splice(i, 1);
        continue;
      }
      fx.update(Math.min(1, fx.age / fx.life), dt, elapsed);
    }
  }

  public clear() {
    for (const fx of this.effects) {
      this.scene.remove(fx.group);
      fx.geometries.forEach((g) => g.dispose());
      fx.materials.forEach((m) => m.dispose());
    }
    this.effects.length = 0;
  }

  public dispose() {
    this.clear();
  }
}
