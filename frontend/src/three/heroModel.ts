import * as THREE from 'three';
import type { Appearance, Item } from '@/game/types';
import { extrude, glowMat, lathe, std, tube } from './util';

export interface HeroRig {
  root: THREE.Group;
  body: THREE.Group;
  armR: THREE.Group;
  armL: THREE.Group;
  head: THREE.Group;
  relic: THREE.Group;
  weapon: THREE.Group;
  cloak: THREE.Mesh;
  flashMats: THREE.MeshStandardMaterial[];
  glowLight: THREE.PointLight;
}

const COPPER = '#b87333';

function tinted(tint: string, metal = 0.7, rough = 0.38) {
  return new THREE.MeshPhysicalMaterial({ color: tint, metalness: metal, roughness: rough, clearcoat: 0.3, clearcoatRoughness: 0.5 });
}

/* ---------------- weapons ---------------- */
function bladeShape(len: number, curve: number, width: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width * 1.2 + curve * 0.3, len * 0.5, curve, len);
  s.quadraticCurveTo(curve - width * 0.2, len * 0.6, -width * 0.25, 0);
  s.lineTo(0, 0);
  return s;
}

function buildWeapon(item: Item | undefined, glow: string): THREE.Group {
  const g = new THREE.Group();
  const model = item?.model ?? 'sabre';
  const tint = item?.tint ?? COPPER;
  const metal = tinted(tint, 0.85, 0.3);
  const leather = std('#3a2418', { roughness: 0.85 });
  const brass = tinted(COPPER, 0.9, 0.35);
  const rare = item && (item.rarity === 'rare' || item.rarity === 'astral');
  const runeMat = glowMat(item?.rarity === 'astral' ? glow : tint, rare ? 2.4 : 0.9);
  const grip = (len: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, len, 10), leather);
    return m;
  };
  switch (model) {
    case 'sabre': {
      const gr = grip(0.2);
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI * 1.2), brass);
      guard.position.y = 0.1;
      guard.rotation.z = Math.PI * 0.9;
      const blade = extrude(bladeShape(0.82, 0.14, 0.06), 0.012, metal, 0.004);
      blade.position.y = 0.53;
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), brass);
      pommel.position.y = -0.11;
      g.add(gr, guard, blade, pommel);
      if (rare) {
        const edge = tube([[0.0, 0.15, 0.01], [0.06, 0.5, 0.01], [0.12, 0.9, 0.01]], 0.004, runeMat, 12, 4);
        g.add(edge);
      }
      break;
    }
    case 'warhammer': {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 10), tinted('#1f1d22', 0.2, 0.5));
      haft.position.y = 0.3;
      const hs = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const v = [Math.cos(a) * 0.09, Math.sin(a) * 0.09] as const;
        if (i === 0) hs.moveTo(v[0], v[1]);
        else hs.lineTo(v[0], v[1]);
      }
      const head = extrude(hs, 0.3, metal, 0.015);
      head.rotation.y = Math.PI / 2;
      head.position.set(0, 0.78, 0);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), metal);
      spike.rotation.z = Math.PI / 2;
      spike.position.set(-0.24, 0.78, 0);
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 6, 16), brass);
      band1.rotation.y = Math.PI / 2;
      band1.position.set(0.1, 0.78, 0);
      const band2 = band1.clone();
      band2.position.x = -0.1;
      const rune = new THREE.Mesh(new THREE.CircleGeometry(0.04, 6), runeMat);
      rune.position.set(0, 0.78, 0.092);
      g.add(haft, head, spike, band1, band2, rune);
      break;
    }
    case 'twin-knives': {
      const knife = () => {
        const k = new THREE.Group();
        const b = extrude(bladeShape(0.36, 0.06, 0.045), 0.01, metal, 0.003);
        b.position.y = 0.26;
        const gd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.03), brass);
        gd.position.y = 0.08;
        k.add(grip(0.14), gd, b);
        return k;
      };
      const a = knife();
      const b = knife();
      b.name = 'offhand';
      g.add(a, b);
      break;
    }
    case 'staff': {
      const shaft = tube([[0, -0.4, 0], [0.02, 0.3, 0], [-0.015, 0.9, 0], [0, 1.25, 0]], 0.024, tinted(item?.id === 'ash-staff' ? '#6b4b33' : '#2a3140', 0.2, 0.7), 24, 8);
      const crook = tube([[0, 1.2, 0], [0.12, 1.36, 0], [0.04, 1.48, 0], [-0.06, 1.4, 0]], 0.02, brass, 16, 8);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 1.8, roughness: 0.2 }));
      gem.position.set(0.02, 1.33, 0);
      gem.name = 'spin';
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), std('#4a2d1c', { roughness: 0.9 }));
      g.add(shaft, crook, gem, wrap);
      break;
    }
    case 'glaive': {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.5, 10), tinted('#20252e', 0.4, 0.4));
      haft.position.y = 0.45;
      const cs = new THREE.Shape();
      cs.moveTo(0, 0);
      cs.quadraticCurveTo(0.24, 0.2, 0.1, 0.55);
      cs.quadraticCurveTo(0.06, 0.25, -0.04, 0.12);
      cs.lineTo(0, 0);
      const blade = extrude(cs, 0.012, metal, 0.004);
      blade.position.set(0.06, 1.42, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 8), brass);
      collar.position.y = 1.2;
      const ribbon = tube([[0, 1.18, 0], [-0.08, 1.05, 0.03], [-0.05, 0.9, -0.02]], 0.01, runeMat, 10, 4);
      g.add(haft, blade, collar, ribbon);
      break;
    }
  }
  return g;
}

/* ---------------- relics ---------------- */
function buildRelic(item: Item | undefined): THREE.Group {
  const g = new THREE.Group();
  const model = item?.model ?? 'orb';
  const tint = item?.tint ?? '#7fe7ff';
  const brass = tinted(COPPER, 0.9, 0.35);
  const core = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 2.2, roughness: 0.3 });
  switch (model) {
    case 'lantern': {
      const base = lathe([[0, 0], [0.07, 0], [0.08, 0.02], [0.06, 0.03]], 16, brass);
      const cap = lathe([[0.075, 0], [0.05, 0.05], [0.015, 0.09], [0, 0.1]], 16, brass);
      cap.position.y = 0.18;
      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), brass);
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        bar.position.set(Math.cos(a) * 0.062, 0.105, Math.sin(a) * 0.062);
        g.add(bar);
      }
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), core);
      flame.scale.y = 1.5;
      flame.position.y = 0.1;
      flame.name = 'flicker';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 14), brass);
      ring.position.y = 0.3;
      g.add(base, cap, flame, ring);
      break;
    }
    case 'orb': {
      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 28, 20),
        new THREE.MeshPhysicalMaterial({ color: '#cfefff', roughness: 0.05, transmission: 0.7, thickness: 0.4, transparent: true, opacity: 0.55 }),
      );
      const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), core);
      inner.name = 'spin';
      const crack = tube([[-0.06, 0.09, 0.06], [0, 0.04, 0.1], [0.04, -0.02, 0.1], [0.08, -0.06, 0.05]], 0.004, core, 12, 4);
      const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.008, 6, 24, Math.PI), brass);
      cradle.rotation.z = Math.PI;
      g.add(glass, inner, crack, cradle);
      break;
    }
    case 'astrolabe': {
      const metal = tinted(tint, 0.9, 0.3);
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.08 + i * 0.035, 0.007, 6, 36), i === 1 ? brass : metal);
        r.rotation.set(i * 0.9, i * 0.6, 0);
        r.name = `ring${i}`;
        g.add(r);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), core);
      g.add(c);
      break;
    }
    case 'tome': {
      const coverMat = std(tint, { roughness: 0.75 });
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.05), coverMat);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.245, 0.052), std('#d9c9a4', { roughness: 0.95 }));
      pages.position.x = 0.008;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.06), brass);
      clasp.position.x = 0.1;
      const sigil = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 6), core);
      sigil.position.z = 0.027;
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.055), brass);
      corner.position.set(-0.085, 0.115, 0);
      g.add(cover, pages, clasp, sigil, corner);
      g.rotation.y = -0.4;
      break;
    }
  }
  const light = new THREE.PointLight(tint, 0.9, 1.6, 2);
  g.add(light);
  return g;
}

/** A hand-beaten plate with a raised ridge. Each facet has its own normal. */
type Point3 = [number, number, number];
function hammeredPlate(outline: Point3[], ridge: Point3, material: THREE.Material): THREE.Mesh {
  const vertices: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    // The outlines can be mirrored. Keep the lit face toward the camera.
    const winding = (a[0] - ridge[0]) * (b[1] - ridge[1]) - (a[1] - ridge[1]) * (b[0] - ridge[0]);
    vertices.push(...ridge, ...(winding >= 0 ? a : b), ...(winding >= 0 ? b : a));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/** A continuous elliptical head sculpt, from the underside of the chin up to the crown. */
function faceSculpt(material: THREE.Material): THREE.Mesh {
  // Height, half-width, forehead projection, back of skull.
  const rings = [
    [0.022, 0.018, 0.071, -0.012], [0.037, 0.048, 0.087, -0.035],
    [0.062, 0.066, 0.088, -0.052], [0.089, 0.078, 0.091, -0.077],
    [0.122, 0.088, 0.094, -0.092], [0.141, 0.094, 0.099, -0.098],
    [0.166, 0.092, 0.085, -0.104], [0.185, 0.092, 0.099, -0.106],
    [0.209, 0.092, 0.101, -0.100], [0.239, 0.082, 0.084, -0.084],
    [0.26, 0.055, 0.059, -0.057], [0.273, 0.001, 0.001, -0.001],
  ];
  const vertices: number[] = [], indices: number[] = [];
  const slices = 32;
  rings.forEach(([y, width, front, back], row) => {
    for (let i = 0; i < slices; i++) {
      const angle = i * Math.PI * 2 / slices;
      const depth = Math.cos(angle);
      // Broad cheek planes and a narrower, rounder occiput.
      const z = depth > 0 ? front * Math.pow(depth, 0.68) : -back * depth;
      vertices.push(Math.sin(angle) * width, y, z);
      if (row === 0) continue;
      const a = (row - 1) * slices + i, b = (row - 1) * slices + (i + 1) % slices;
      indices.push(a, b, a + slices, b, b + slices, a + slices);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/** Brocade panels have weight and several shallow folds from waistband to hem. */
function wovenPanel(side: number, width: number, length: number, weave: THREE.Material, braid: THREE.Material): THREE.Group {
  const panel = new THREE.Group();
  const vertices: number[] = [], indices: number[] = [];
  const inner: Point3[] = [], outer: Point3[] = [];
  const rows = 9, cols = 8;
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    for (let col = 0; col <= cols; col++) {
      const u = col / cols;
      const x = side * width * (0.012 + 0.16 * u + t * (0.036 + u * 0.072));
      const y = 0.925 - t * length + t * t * (0.09 * Math.abs(u - 0.35) + 0.028 * side);
      const z = 0.154 + t * 0.115 - u * u * (0.085 + t * 0.025) + Math.sin(u * Math.PI * 3 + t * 0.8) * (0.007 + t * 0.012);
      vertices.push(x, y, z);
      if (col === 0) inner.push([x, y, z + 0.0015]);
      if (col === cols) outer.push([x, y, z + 0.0015]);
      if (row > 0 && col > 0) {
        const a = row * (cols + 1) + col;
        if (side > 0) indices.push(a, a - cols - 1, a - 1, a - cols - 1, a - cols - 2, a - 1);
        else indices.push(a, a - 1, a - cols - 1, a - cols - 1, a - 1, a - cols - 2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  panel.add(new THREE.Mesh(geo, weave), tube(inner, 0.004, braid, 10, 4), tube(outer, 0.0025, braid, 10, 4));
  return panel;
}

/* ---------------- body ---------------- */
export function buildHero(app: Appearance, gear: { weapon?: Item; armor?: Item; relic?: Item }): HeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const W = app.build === 'slight' ? 0.88 : app.build === 'broad' ? 1.16 : 1;
  const skin = new THREE.MeshPhysicalMaterial({ color: app.skin, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffcfb0') });
  const cloth = std(app.cloak, { roughness: 0.85, side: THREE.DoubleSide });
  const under = std(new THREE.Color(app.cloak).multiplyScalar(0.55), { roughness: 0.9 });
  const leather = std('#2e1f17', { roughness: 0.8 });
  const hairMat = std(app.hairColor, { roughness: 0.65, metalness: 0.05 });
  const eyeGlow = glowMat(app.glow, 3);
  const armorItem = gear.armor;
  const armorModel = armorItem?.model ?? 'leathers';
  const aTint = armorItem?.tint ?? '#6a4a33';
  const armorMetal = tinted(aTint, armorModel === 'plate' ? 0.85 : 0.6, armorModel === 'plate' ? 0.32 : 0.45);
  const bronze = tinted('#b88856', 0.74, 0.41);
  const thread = std('#b8a080', { metalness: 0.24, roughness: 0.76 });
  const armorCloth = std(aTint, { roughness: 0.75, side: THREE.DoubleSide });
  const flashMats: THREE.MeshStandardMaterial[] = [skin, cloth, under, armorMetal, armorCloth];

  // Legs
  for (const sx of [-1, 1]) {
    const leg = tube([[sx * 0.11 * W, 0.95, 0], [sx * 0.12 * W, 0.55, 0.02], [sx * 0.11 * W, 0.12, 0]], 0.07 * W, under, 16, 10);
    const boot = lathe([[0, 0], [0.075, 0], [0.085, 0.04], [0.07, 0.2], [0.065, 0.24]], 14, leather);
    boot.scale.set(W, 1, 1.35);
    boot.position.set(sx * 0.11 * W, 0, 0.02);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.06 * W, 10, 8), armorModel === 'plate' ? armorMetal : leather);
    knee.scale.set(1, 1.1, 0.7);
    knee.position.set(sx * 0.12 * W, 0.55, 0.06);
    body.add(leg, boot, knee);
  }

  // Torso: lathe profile then flattened
  const torso = lathe([[0.001, 0.88], [0.17, 0.9], [0.19, 1.05], [0.235, 1.28], [0.25, 1.42], [0.2, 1.52], [0.08, 1.58], [0.001, 1.6]], 28, armorModel === 'robe' ? armorCloth : under);
  torso.scale.set(W, 1, 0.68);
  body.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 28), leather);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(W, 0.7, 1);
  belt.position.y = 0.95;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), tinted(COPPER));
  buckle.position.set(0, 0.95, 0.13);
  body.add(belt, buckle);

  // Armor families
  if (armorModel === 'robe') {
    const skirt = lathe([[0.18, 0.95], [0.22, 0.7], [0.3, 0.35], [0.36, 0.06]], 32, armorCloth);
    skirt.scale.set(W, 1, 0.8);
    const sash = tube([[0.15 * W, 1.45, 0.1], [0, 1.2, 0.18], [-0.17 * W, 0.95, 0.12]], 0.022, tinted(COPPER, 0.7), 12, 6);
    body.add(skirt, sash);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 6, 40), glowMat(app.glow, 0.8));
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(W, 0.8, 1);
    hem.position.y = 0.07;
    body.add(hem);
  } else if (armorModel === 'plate') {
    const chest = lathe([[0.18, 0.98], [0.245, 1.2], [0.27, 1.38], [0.22, 1.52], [0.1, 1.57]], 28, armorMetal);
    chest.scale.set(W * 1.02, 1, 0.74);
    body.add(chest);
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), armorMetal);
      pauldron.scale.set(1.15, 0.8, 1);
      pauldron.position.set(sx * 0.29 * W, 1.47, 0);
      pauldron.rotation.z = -sx * 0.35;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 24), tinted(COPPER));
      trim.rotation.x = Math.PI / 2;
      trim.scale.set(1.15, 1, 1);
      trim.position.copy(pauldron.position);
      trim.rotation.z = -sx * 0.35;
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.03), armorMetal);
      tasset.position.set(sx * 0.12 * W, 0.8, 0.13);
      tasset.rotation.x = -0.15;
      body.add(pauldron, trim, tasset);
    }
    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 20), armorMetal);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.y = 1.56;
    body.add(gorget);
  } else if (armorModel === 'leathers') {
    const tunic = lathe([[0.18, 0.96], [0.21, 0.8], [0.25, 0.62]], 24, armorCloth);
    tunic.scale.set(W, 1, 0.75);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 6, 30), leather);
    strap.scale.set(W * 0.8, 1.15, 0.6);
    strap.rotation.set(0, 0, 0.75);
    strap.position.y = 1.25;
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), armorCloth);
    pouch.position.set(0.14 * W, 0.9, 0.11);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), armorCloth);
    shoulder.position.set(-0.28 * W, 1.46, 0);
    shoulder.rotation.z = 0.4;
    body.add(tunic, strap, pouch, shoulder);
  } else {
    // mantle
    const capelet = lathe([[0.08, 1.6], [0.2, 1.54], [0.33, 1.4], [0.37, 1.24]], 32, armorMetal);
    capelet.scale.set(W, 1, 0.8);
    const collar = lathe([[0.09, 1.56], [0.11, 1.66], [0.13, 1.72]], 20, armorMetal);
    const chain = tube([[-0.15 * W, 1.42, 0.17], [0, 1.34, 0.21], [0.15 * W, 1.42, 0.17]], 0.008, tinted(COPPER, 0.95, 0.2), 12, 4);
    const skirt = lathe([[0.18, 0.95], [0.24, 0.6], [0.27, 0.42]], 24, under);
    skirt.scale.set(W, 1, 0.8);
    body.add(capelet, collar, chain, skirt);
  }

  // Cloak behind
  const cloakGeo = new THREE.CylinderGeometry(0.24 * W, 0.42 * W, 1.38, 24, 6, true, Math.PI * 0.62, Math.PI * 0.76);
  cloakGeo.translate(0, -0.69, 0);
  {
    const cp = cloakGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      const depth = -y / 1.38; // 0 at shoulders, 1 at hem
      const ang = Math.atan2(x, z);
      const fold = 1 + Math.sin(ang * 9) * 0.07 * depth + depth * 0.12;
      cp.setXYZ(i, x * fold, y - Math.abs(Math.sin(ang * 4.5)) * 0.04 * depth, z * fold);
    }
    cloakGeo.computeVertexNormals();
  }
  const cloak = new THREE.Mesh(cloakGeo, cloth);
  cloak.position.set(0, 1.52, -0.02);
  cloak.scale.z = 0.75;
  body.add(cloak);
  // Mantle wraps the shoulders so the cloak hangs from somewhere
  // Leave the breast open between the shoulders, with layered cloth sweeping toward the back.
  const collarArc = new THREE.LatheGeometry(
    [[0.36, 1.36], [0.33, 1.44], [0.24, 1.55], [0.1, 1.62]].map(([r, y]) => new THREE.Vector2(r, y)),
    36, 0.62, Math.PI * 2 - 1.24,
  );
  const mantle = new THREE.Mesh(collarArc, cloth);
  mantle.scale.set(W, 1, 0.72);
  body.add(mantle);
  for (const side of [-1, 1]) {
    const chain = tube([[side * 0.15 * W, 1.51, 0.126], [side * 0.1 * W, 1.477, 0.173], [0, 1.46, 0.191]], 0.006, bronze, 12, 5);
    body.add(chain);
    // Cuirass leaves, stitched lamellae or woven collar, depending on equipment.
    const plateMat = armorModel === 'plate' || armorModel === 'mantle' ? armorMetal : armorCloth;
    const x = (v: number) => side * W * v;
    const outerZ = armorModel === 'mantle' ? 0.255 : 0.204;
    const outline: Point3[] = [
      [x(0.009), 1.452, outerZ], [x(0.12), 1.51, outerZ - 0.035],
      [x(0.23), 1.462, outerZ - 0.098], [x(0.227), 1.315, outerZ - 0.06],
      [x(0.134), 1.27, outerZ - 0.003], [x(0.026), 1.305, outerZ + 0.005],
    ];
    body.add(hammeredPlate(outline, [x(0.12), 1.383, outerZ + 0.035], plateMat));
    body.add(tube([outline[2], outline[3], outline[4], outline[5]], 0.005, armorModel === 'robe' ? thread : bronze, 12, 4));
    body.add(wovenPanel(side, W, armorModel === 'robe' ? 0.815 : armorModel === 'plate' ? 0.405 : 0.54, cloth, thread));
    // Leaf-shaped greaves with a raised central spine; the heel sits behind the planted toe.
    const shinX = x(0.11);
    const shin: Point3[] = [
      [shinX, 0.52, 0.097], [shinX + 0.056 * W, 0.44, 0.068], [shinX + 0.033 * W, 0.21, 0.081],
      [shinX, 0.151, 0.096], [shinX - 0.033 * W, 0.21, 0.081], [shinX - 0.056 * W, 0.44, 0.068],
    ];
    body.add(hammeredPlate(shin, [shinX, 0.395, 0.119], armorModel === 'plate' ? armorMetal : leather));
    const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), leather);
    toe.scale.set(0.081 * W, 0.054, 0.143);
    toe.position.set(shinX, 0.058, 0.078);
    body.add(toe);
  }
  // Broken astrolabe on the sternum. The open arc and suspended needle recur on the wrists.
  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 6, 32, Math.PI * 1.68), bronze);
  clasp.position.set(0, 1.424, armorModel === 'mantle' ? 0.275 : 0.224);
  clasp.rotation.z = -0.54;
  const needle = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), glowMat(app.glow, 1.25));
  needle.scale.set(0.4, 1.8, 0.32);
  needle.position.copy(clasp.position);
  body.add(clasp, needle);

  // Neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 12), skin);
  neck.position.y = 1.64;
  body.add(neck);
  const head = new THREE.Group();
  head.position.y = 1.7;
  body.add(head);
  head.add(faceSculpt(skin));
  const darkSkin = std(new THREE.Color(app.skin).multiplyScalar(0.46), { roughness: 0.74 });
  const lipMat = std(new THREE.Color(app.skin).lerp(new THREE.Color('#9e5252'), 0.32), { roughness: 0.66 });
  const white = std('#c6b9a6', { roughness: 0.36 });
  const nose = hammeredPlate([
    [-0.009, 0.187, 0.091], [0.009, 0.187, 0.091], [0.018, 0.124, 0.1],
    [0.012, 0.114, 0.11], [0, 0.112, 0.117], [-0.012, 0.114, 0.11], [-0.018, 0.124, 0.1],
  ], [0, 0.128, 0.128], skin);
  head.add(nose);
  for (const sx of [-1, 1]) {
    const brow = tube([[sx * 0.012, 0.185, 0.097], [sx * 0.041, 0.195, 0.091], [sx * 0.068, 0.189, 0.078]], 0.005, hairMat, 8, 5);
    const lid = tube([[sx * 0.016, 0.166, 0.091], [sx * 0.037, 0.175, 0.089], [sx * 0.063, 0.17, 0.077]], 0.004, darkSkin, 8, 5);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), white);
    eye.scale.set(0.023, 0.0083, 0.008);
    eye.position.set(sx * 0.039, 0.165, 0.087);
    eye.rotation.y = sx * 0.32;
    eye.rotation.z = sx * 0.1;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), eyeGlow);
    iris.scale.set(0.0065, 0.0076, 0.0033);
    iris.position.set(sx * 0.038, 0.1655, 0.095);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), skin);
    ear.scale.set(0.015, 0.031, 0.02);
    ear.position.set(sx * 0.094, 0.147, -0.002);
    ear.rotation.z = -sx * 0.19;
    const mouth = tube([[0, 0.084, 0.094], [sx * 0.007, 0.086, 0.095], [sx * 0.027, 0.081, 0.085]], 0.0038, lipMat, 8, 5);
    head.add(brow, lid, eye, iris, ear, mouth);
  }
  const lowerLip = tube([[-0.023, 0.078, 0.087], [0, 0.076, 0.094], [0.023, 0.078, 0.087]], 0.004, lipMat, 8, 5);
  head.add(lowerLip);
  head.scale.setScalar(1.12);
  // Hair
  const capGeo = new THREE.SphereGeometry(0.116, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  if (app.hair === 'shorn') {
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.scale.set(0.98, 0.9, 1.1);
    cap.position.y = 0.165;
    head.add(cap);
  } else if (app.hair === 'braid') {
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.scale.set(1.02, 1, 1.12);
    cap.position.y = 0.155;
    head.add(cap);
    for (let i = 0; i < 6; i++) {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.03 - i * 0.002, 10, 8), hairMat);
      knot.scale.set(1, 1.3, 1);
      knot.position.set(Math.sin(i * 0.8) * 0.01, 0.14 - i * 0.065, -0.11 - i * 0.012);
      head.add(knot);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 12), tinted(COPPER));
    tie.position.set(0, -0.24, -0.18);
    tie.rotation.x = Math.PI / 2;
    head.add(tie);
  } else if (app.hair === 'mane') {
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.scale.set(1.12, 1.08, 1.18);
    cap.position.y = 0.15;
    head.add(cap);
    for (let i = 0; i < 9; i++) {
      const a = -1.3 + (i / 8) * 2.6;
      const x = Math.sin(a) * 0.1;
      const z = -Math.cos(a) * 0.08;
      const lock = tube([[x, 0.22, z], [x * 1.4, 0.08, z - 0.06], [x * 1.6, -0.12, z - 0.07], [x * 1.5, -0.28, z - 0.04]], 0.022, hairMat, 12, 6);
      head.add(lock);
    }
  } else {
    // hood
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.135, 24, 16, Math.PI * 0.72 + Math.PI / 2, Math.PI * 1.56, 0, Math.PI * 0.72), cloth);
    hood.position.y = 0.15;
    hood.scale.set(1, 1.12, 1.15);
    hood.rotation.y = Math.PI;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 12), cloth);
    peak.position.set(0, 0.29, -0.05);
    peak.rotation.x = -0.6;
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.3), hairMat);
    fringe.position.y = 0.19;
    head.add(hood, peak, fringe);
  }
  // Mark
  if (app.mark !== 'none') {
    const mm = glowMat(app.glow, 2.6);
    if (app.mark === 'circuit') {
      const c1 = tube([[0.05, 0.11, 0.09], [0.06, 0.08, 0.085], [0.075, 0.07, 0.07]], 0.003, mm, 8, 4);
      const c2 = tube([[-0.05, 0.11, 0.09], [-0.06, 0.08, 0.085], [-0.075, 0.07, 0.07]], 0.003, mm, 8, 4);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), mm);
      dot.position.set(0, 0.215, 0.09);
      head.add(c1, c2, dot);
      const chestLine = tube([[0, 1.5, 0.15], [0, 1.4, 0.17], [0.06, 1.34, 0.17]], 0.004, mm, 8, 4);
      body.add(chestLine);
    } else if (app.mark === 'ember') {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.014), mm);
      d.scale.set(0.7, 1.4, 0.4);
      d.position.set(0, 0.21, 0.098);
      const s1 = tube([[-0.06, 0.12, 0.085], [-0.055, 0.07, 0.085]], 0.004, mm, 4, 4);
      const s2 = tube([[0.06, 0.12, 0.085], [0.055, 0.07, 0.085]], 0.004, mm, 4, 4);
      head.add(d, s1, s2);
    } else {
      const st = new THREE.Shape();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 0.026 : 0.008;
        const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else st.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const star = extrude(st, 0.004, mm, 0);
      star.position.set(0, 0.21, 0.098);
      head.add(star);
    }
  }

  // Arms (pivot at shoulder)
  const mkArm = (sx: number) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.27 * W, 1.46, 0);
    const upper = tube([[0, 0, 0], [sx * 0.03, -0.18, 0], [sx * 0.04, -0.3, 0.02]], 0.065 * W, armorModel === 'robe' ? armorCloth : under, 10, 8);
    const fore = tube([[sx * 0.04, -0.3, 0.02], [sx * 0.04, -0.44, 0.08], [sx * 0.03, -0.56, 0.12]], 0.052 * W, armorModel === 'plate' ? armorMetal : skin, 10, 8);
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * W, 0.055 * W, 0.12, 10), armorModel === 'robe' ? tinted(COPPER) : leather);
    bracer.position.set(sx * 0.04, -0.46, 0.09);
    bracer.rotation.x = 0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skin);
    hand.scale.set(0.85, 1.1, 0.9);
    hand.position.set(sx * 0.03, -0.6, 0.13);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.08 * W, 14, 10), armorModel === 'plate' ? armorMetal : under);
    delt.scale.set(1, 0.9, 0.9);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.05 * W, 10, 8), armorModel === 'plate' ? armorMetal : under);
    elbow.position.set(sx * 0.04, -0.3, 0.02);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.03, 4, 6), skin);
    thumb.position.set(sx * 0.0, -0.59, 0.17);
    thumb.rotation.x = 0.8;
    arm.add(upper, fore, bracer, hand, delt, elbow, thumb);
    const grip = new THREE.Group();
    grip.position.copy(hand.position);
    grip.name = 'grip';
    arm.add(grip);
    return arm;
  };
  const armR = mkArm(1);
  const armL = mkArm(-1);
  armR.rotation.set(-0.15, 0, 0.12);
  armL.rotation.set(-0.1, 0, -0.12);
  body.add(armR, armL);

  // Weapon in right hand
  const weapon = buildWeapon(gear.weapon, app.glow);
  const gripR = armR.getObjectByName('grip')!;
  if (gear.weapon?.model === 'twin-knives') {
    const off = weapon.getObjectByName('offhand')!;
    weapon.remove(off);
    const gripL = armL.getObjectByName('grip')!;
    off.rotation.x = Math.PI * 0.85;
    gripL.add(off);
  }
  weapon.rotation.x = 0.35;
  weapon.scale.setScalar(1.3);
  gripR.add(weapon);

  // Relic floats beside left shoulder
  const relic = buildRelic(gear.relic);
  relic.position.set(-0.56 * W, 1.38, 0.18);
  relic.scale.setScalar(1.7);
  body.add(relic);

  const glowLight = new THREE.PointLight(app.glow, 0.6, 1.2, 2);
  glowLight.position.set(0, 1.86, 0.3);
  body.add(glowLight);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { root, body, armR, armL, head, relic, weapon, cloak, flashMats, glowLight };
}

/** Idle animation shared by previews and battle. */
export function animateHero(h: HeroRig, t: number, still: boolean, swing = 0, guard = 0) {
  const s = still ? 0 : 1;
  h.body.position.y = Math.sin(t * 1.6) * 0.008 * s;
  h.head.rotation.y = Math.sin(t * 0.5) * 0.12 * s;
  h.head.rotation.x = Math.sin(t * 0.7) * 0.03 * s;
  h.armR.rotation.x = -0.15 - Math.sin(t * 1.6) * 0.03 * s - swing * 1.9 - guard * 0.6;
  h.armR.rotation.z = 0.12 + swing * 0.2 - guard * 0.5;
  h.armL.rotation.x = -0.1 - Math.sin(t * 1.6 + 1) * 0.03 * s - guard * 1.1;
  h.armL.rotation.z = -0.12 + guard * 0.6;
  h.cloak.rotation.x = 0.06 + Math.sin(t * 1.3) * 0.04 * s + swing * 0.2;
  h.relic.position.y = 1.38 + Math.sin(t * 2) * 0.04 * s;
  h.relic.rotation.y = still ? -0.4 : t * 0.8;
  h.relic.traverse((o) => {
    if (o.name.startsWith('ring')) o.rotation.y = t * (1 + Number(o.name.slice(4)) * 0.6) * s;
    if (o.name === 'spin') o.rotation.set(t * s, t * 1.3 * s, 0);
    if (o.name === 'flicker') o.scale.set(1, 1.5 + Math.sin(t * 13) * 0.15 * s, 1);
  });
  h.weapon.traverse((o) => {
    if (o.name === 'spin') o.rotation.y = t * 1.5 * s;
  });
}
