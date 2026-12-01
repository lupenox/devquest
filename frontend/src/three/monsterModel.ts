import * as THREE from 'three';
import type { Monster } from '@/game/types';
import { extrude, lathe, tube } from './util';

export interface MonsterRig {
  root: THREE.Group;
  body: THREE.Group;
  flashMats: THREE.MeshStandardMaterial[];
  /** Height of the visual center (for effects). */
  center: number;
  idle: (t: number, k: number) => void;
}

const COPPER = '#b87333';

export function buildMonster(m: Monster): MonsterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const base = new THREE.Color(m.color).lerp(new THREE.Color('#2a1d18'), 0.22);
  const skin = new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.45, metalness: 0.1, clearcoat: 0.4, emissive: base.clone().multiplyScalar(0.22), sheen: 0.6, sheenColor: new THREE.Color(m.color) });
  const dark = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.5), roughness: 0.6, emissive: base.clone().multiplyScalar(0.08) });
  const glowC = new THREE.Color(m.color).lerp(new THREE.Color('#ffffff'), 0.35);
  const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: glowC, emissiveIntensity: 2.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd9a0', emissiveIntensity: 3 });
  const copper = new THREE.MeshStandardMaterial({ color: COPPER, metalness: 0.85, roughness: 0.4 });
  const flashMats: THREE.MeshStandardMaterial[] = [skin, dark];
  let center = 1.2;
  let idle: MonsterRig['idle'] = () => {};

  const eyes = (parent: THREE.Object3D, y: number, z: number, spread: number, r = 0.08) => {
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), eyeMat);
      e.scale.set(1.2, 0.6, 0.6);
      e.position.set(sx * spread, y, z);
      e.rotation.z = -sx * 0.25;
      parent.add(e);
    }
  };

  switch (m.shape) {
    case 'slime': {
      const geo = new THREE.SphereGeometry(1.1, 48, 32);
      const basePos = (geo.getAttribute('position') as THREE.BufferAttribute).array.slice() as Float32Array;
      const mat = new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.08, transmission: 0.45, thickness: 1.2, clearcoat: 1, emissive: base.clone().multiplyScalar(0.2), transparent: true, opacity: 0.92 });
      flashMats.push(mat);
      const blob = new THREE.Mesh(geo, mat);
      blob.position.y = 0.95;
      blob.scale.set(1.05, 0.85, 1);
      body.add(blob);
      // drowned glyphs inside: indentation bars
      const glyphs = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5 - (i % 3) * 0.12, 0.05, 0.05), glow);
        bar.position.set(-0.15 + (i % 3) * 0.12, 0.65 + i * 0.12, 0);
        glyphs.add(bar);
      }
      body.add(glyphs);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20, Math.PI), dark);
      lip.rotation.z = Math.PI;
      lip.position.set(0, 0.95, 1.02);
      body.add(lip);
      eyes(body, 1.3, 0.95, 0.32, 0.11);
      // drips
      const drips: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat);
        d.scale.y = 1.6;
        drips.push(d);
        body.add(d);
      }
      center = 1.0;
      idle = (t, k) => {
        const p = geo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const x = basePos[i * 3], y = basePos[i * 3 + 1], z = basePos[i * 3 + 2];
          const w = 1 + (Math.sin(x * 3 + t * 2.4) * 0.05 + Math.sin(y * 4 + t * 3.1) * 0.04 + Math.sin(z * 5 - t * 2) * 0.03) * k;
          p.setXYZ(i, x * w, y * w, z * w);
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
        const s = Math.sin(t * 2.2) * k;
        blob.scale.set(1.05 + s * 0.05, 0.85 - s * 0.06, 1 + s * 0.05);
        glyphs.rotation.y = t * 0.5 * k;
        drips.forEach((d, i) => {
          const ph = (t * 0.4 + i * 0.25) % 1;
          const a = i * 1.7;
          d.position.set(Math.cos(a) * 0.9, 0.5 - ph * 0.45 * k, Math.sin(a) * 0.7);
          d.scale.setScalar(1 - ph * 0.6);
        });
      };
      break;
    }
    case 'cube': {
      // Off-by-one imp: hunched little devil clutching a fencepost
      const torso = lathe([[0.001, 0], [0.32, 0.08], [0.42, 0.35], [0.36, 0.7], [0.2, 0.85], [0.001, 0.88]], 24, skin);
      torso.position.y = 0.9;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), dark);
      belly.scale.set(1, 1.1, 0.6);
      belly.position.set(0, 1.18, 0.18);
      const head = new THREE.Group();
      head.position.y = 2.0;
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), skin);
      skull.scale.set(1.1, 0.95, 1);
      head.add(skull);
      for (const sx of [-1, 1]) {
        const horn = tube([[sx * 0.2, 0.2, 0], [sx * 0.38, 0.42, -0.05], [sx * 0.34, 0.66, -0.15], [sx * 0.22, 0.75, -0.2]], 0.05, copper, 16, 8);
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), skin);
        ear.position.set(sx * 0.42, 0.02, 0);
        ear.rotation.z = -sx * 1.2;
        head.add(horn, ear);
      }
      const grin = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20, Math.PI), eyeMat);
      grin.rotation.z = Math.PI;
      grin.position.set(0, -0.08, 0.33);
      head.add(grin);
      eyes(head, 0.08, 0.32, 0.14, 0.07);
      // wings
      const ws = new THREE.Shape();
      ws.moveTo(0, 0);
      ws.lineTo(0.9, 0.5);
      ws.lineTo(0.75, 0.1);
      ws.lineTo(1.0, -0.05);
      ws.lineTo(0.6, -0.2);
      ws.lineTo(0.7, -0.5);
      ws.lineTo(0.2, -0.3);
      ws.lineTo(0, 0);
      const wings: THREE.Mesh[] = [];
      for (const sx of [-1, 1]) {
        const wm = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.5), roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
        const w = extrude(ws, 0.01, wm, 0);
        w.geometry.translate(0.5, 0, 0);
        w.scale.x = sx;
        w.position.set(sx * 0.2, 1.55, -0.3);
        wings.push(w);
        body.add(w);
      }
      const tail = tube([[0, 1.0, -0.3], [0, 0.7, -0.8], [0.3, 0.5, -1.0], [0.5, 0.8, -1.1]], 0.04, skin, 20, 6);
      const spade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), copper);
      spade.position.set(0.5, 0.9, -1.1);
      // arms + fencepost
      const post = new THREE.Group();
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.9 }));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.9 }));
      tip.position.y = 0.96;
      tip.rotation.y = Math.PI / 4;
      const nail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.2), copper);
      nail.position.y = 0.5;
      post.add(plank, tip, nail);
      post.position.set(0.62, 1.35, 0.25);
      post.rotation.z = -0.35;
      for (const sx of [-1, 1]) {
        const arm = tube([[sx * 0.3, 1.55, 0], [sx * 0.5, 1.3, 0.15], [sx * 0.55, 1.15, 0.3]], 0.06, skin, 12, 6);
        const leg = tube([[sx * 0.18, 0.95, 0], [sx * 0.3, 0.55, 0.15], [sx * 0.22, 0.25, 0.05]], 0.08, dark, 12, 6);
        body.add(arm, leg);
      }
      body.add(torso, belly, head, tail, spade, post);
      center = 1.4;
      idle = (t, k) => {
        body.position.y = 0.25 + Math.sin(t * 3) * 0.15 * k;
        wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(t * 10) * 0.5 * k)));
        head.rotation.z = Math.sin(t * 1.3) * 0.15 * k;
        post.rotation.z = -0.35 + Math.sin(t * 2) * 0.1 * k;
      };
      break;
    }
    case 'wraith': {
      const clothMat = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.6), roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.88, emissive: base.clone().multiplyScalar(0.15) });
      flashMats.push(clothMat);
      const cloakGeo = new THREE.LatheGeometry(
        [[0.001, 2.75], [0.3, 2.65], [0.45, 2.3], [0.55, 1.7], [0.75, 1.0], [0.95, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)),
        40,
      );
      const cp = cloakGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) {
        if (cp.getY(i) < 0.35) {
          const a = Math.atan2(cp.getZ(i), cp.getX(i));
          cp.setY(i, 0.3 + Math.abs(Math.sin(a * 7)) * 0.45);
        }
      }
      cloakGeo.computeVertexNormals();
      const cloak = new THREE.Mesh(cloakGeo, clothMat);
      const basePos = cp.array.slice() as Float32Array;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16, Math.PI * 0.25, Math.PI * 1.5), clothMat);
      hood.position.set(0, 2.75, 0);
      hood.rotation.y = Math.PI * 0.75 + Math.PI;
      hood.scale.set(1, 1.2, 1.1);
      const voidFace = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: '#030306' }));
      voidFace.position.set(0, 2.72, 0.08);
      eyes(body, 2.76, 0.36, 0.11, 0.06);
      const hands: THREE.Group[] = [];
      for (const sx of [-1, 1]) {
        const hand = new THREE.Group();
        for (let f = 0; f < 4; f++) {
          const finger = tube([[0, 0, 0], [sx * 0.08, -0.12, 0.05 + f * 0.03], [sx * 0.12, -0.3, 0.1 + f * 0.04]], 0.015, copper, 8, 4);
          finger.position.x = (f - 1.5) * 0.04;
          hand.add(finger);
        }
        hand.position.set(sx * 0.85, 1.8, 0.4);
        hands.push(hand);
        body.add(hand);
      }
      const motes: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow);
        motes.push(o);
        body.add(o);
      }
      body.add(cloak, hood, voidFace);
      center = 1.9;
      idle = (t, k) => {
        body.position.y = 0.35 + Math.sin(t * 1.6) * 0.2 * k;
        for (let i = 0; i < cp.count; i++) {
          const y = basePos[i * 3 + 1];
          if (y < 1.6) {
            const w = (1.6 - y) * 0.12 * k;
            cp.setX(i, basePos[i * 3] + Math.sin(t * 2.5 + y * 4 + i * 0.05) * w);
            cp.setZ(i, basePos[i * 3 + 2] + Math.cos(t * 2.1 + y * 3) * w);
          }
        }
        cp.needsUpdate = true;
        hands.forEach((h, i) => {
          h.position.y = 1.8 + Math.sin(t * 2 + i * 2) * 0.15 * k;
          h.rotation.z = Math.sin(t * 1.5 + i) * 0.3 * k;
        });
        motes.forEach((o, i) => {
          const a = t * 1.2 * (k || 0.2) + (i * Math.PI * 2) / 6;
          o.position.set(Math.cos(a) * 1.3, 1.6 + Math.sin(a * 2) * 0.5, Math.sin(a) * 1.0);
          o.rotation.y = t * 2;
        });
      };
      break;
    }
    case 'golem': {
      // Two histories: left half and right half in conflicting stone
      const ours = new THREE.MeshStandardMaterial({ color: base, roughness: 0.85, metalness: 0.1, flatShading: true });
      const theirs = new THREE.MeshStandardMaterial({ color: base.clone().lerp(new THREE.Color('#3a4a5a'), 0.5), roughness: 0.85, flatShading: true });
      flashMats.push(ours, theirs);
      const rock = (r: number, mat: THREE.Material, seed: number) => {
        const g = new THREE.DodecahedronGeometry(r, 1);
        const p = g.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const n = 1 + Math.sin(p.getX(i) * 7 + seed) * 0.08 + Math.cos(p.getY(i) * 9 + seed * 2) * 0.07;
          p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n);
        }
        g.computeVertexNormals();
        return new THREE.Mesh(g, mat);
      };
      const tL = rock(0.85, ours, 1);
      tL.scale.set(0.7, 1.1, 0.9);
      tL.position.set(-0.32, 1.75, 0);
      const tR = rock(0.85, theirs, 2);
      tR.scale.set(0.7, 1.1, 0.9);
      tR.position.set(0.32, 1.75, 0);
      const seam = tube([[0, 2.7, 0.35], [0.05, 2.2, 0.6], [-0.05, 1.7, 0.62], [0.04, 1.2, 0.55], [0, 0.95, 0.3]], 0.035, glow, 24, 6);
      const head = rock(0.42, dark, 3);
      head.position.set(0, 2.85, 0.15);
      eyes(body, 2.88, 0.52, 0.15, 0.07);
      const arms: THREE.Group[] = [];
      for (const sx of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(sx * 1.05, 2.25, 0);
        const sh = rock(0.38, sx < 0 ? ours : theirs, 4 + sx);
        const fa = rock(0.32, sx < 0 ? ours : theirs, 6 + sx);
        fa.position.y = -0.7;
        const fist = rock(0.36, dark, 8 + sx);
        fist.position.y = -1.3;
        const chain = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), copper);
        chain.position.y = -0.35;
        chain.rotation.y = Math.PI / 2;
        arm.add(sh, fa, fist, chain);
        arms.push(arm);
        body.add(arm);
        const leg = rock(0.4, sx < 0 ? ours : theirs, 10 + sx);
        leg.scale.set(0.9, 1.3, 0.9);
        leg.position.set(sx * 0.42, 0.45, 0);
        body.add(leg);
      }
      // floating conflict markers
      const markers: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const mk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), i === 1 ? eyeMat : glow);
        markers.push(mk);
        body.add(mk);
      }
      body.add(tL, tR, seam, head);
      center = 1.8;
      idle = (t, k) => {
        body.rotation.y = Math.sin(t * 0.7) * 0.08 * k;
        arms.forEach((a, i) => (a.rotation.x = Math.sin(t * 1.4 + i * Math.PI) * 0.18 * k));
        tL.position.x = -0.32 - Math.abs(Math.sin(t * 0.9)) * 0.06 * k;
        tR.position.x = 0.32 + Math.abs(Math.sin(t * 0.9)) * 0.06 * k;
        markers.forEach((mk, i) => mk.position.set(0, 3.4 + i * 0.14 + Math.sin(t * 2 + i) * 0.05 * k, 0.2));
      };
      break;
    }
    case 'serpent': {
      const segs: THREE.Mesh[] = [];
      const N = 16;
      for (let i = 0; i < N; i++) {
        const r = 0.36 - i * 0.017;
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), i % 2 ? skin : dark);
        s.scale.set(1, 0.85, 1.25);
        segs.push(s);
        body.add(s);
        if (i % 2 === 0 && i < N - 2) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 4), copper);
          fin.position.y = r * 0.9;
          s.add(fin);
        }
      }
      const head = new THREE.Group();
      const hs = new THREE.Shape();
      hs.moveTo(-0.3, 0);
      hs.quadraticCurveTo(-0.32, 0.5, 0, 0.75);
      hs.quadraticCurveTo(0.32, 0.5, 0.3, 0);
      hs.quadraticCurveTo(0, -0.12, -0.3, 0);
      const skull = extrude(hs, 0.28, skin, 0.06);
      skull.rotation.x = -Math.PI / 2;
      const hood = new THREE.Shape();
      hood.moveTo(0, 0);
      hood.quadraticCurveTo(-0.9, 0.2, -0.6, -0.8);
      hood.quadraticCurveTo(0, -0.4, 0.6, -0.8);
      hood.quadraticCurveTo(0.9, 0.2, 0, 0);
      const frill = extrude(hood, 0.03, new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.6), side: THREE.DoubleSide, roughness: 0.5, emissive: glowC, emissiveIntensity: 0.15 }), 0);
      frill.position.set(0, -0.05, -0.3);
      for (const sx of [-1, 1]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#efe3c8' }));
        fang.position.set(sx * 0.1, -0.12, 0.3);
        fang.rotation.x = Math.PI;
        head.add(fang);
      }
      const tongue = tube([[0, -0.08, 0.35], [0, -0.1, 0.55], [0.05, -0.08, 0.65]], 0.012, eyeMat, 6, 4);
      head.add(skull, frill, tongue);
      eyes(head, 0.08, 0.22, 0.17, 0.06);
      body.add(head);
      center = 1.8;
      idle = (t, k) => {
        const kk = k || 0;
        segs.forEach((s, i) => {
          const f = i / (N - 1);
          const y = 0.35 + (1 - f) * 2.3 - Math.max(0, f - 0.6) * 0.8;
          const sway = Math.sin(t * 1.8 - i * 0.45) * 0.45 * (1 - f * 0.3) * kk;
          s.position.set(sway + (kk ? 0 : Math.sin(i * 0.45) * 0.3), Math.max(0.3, y * (1 - f) + 0.3 * f), -f * 1.6 + Math.cos(t * 1.4 - i * 0.4) * 0.15 * kk);
        });
        const top = segs[0].position;
        head.position.set(top.x, top.y + 0.35, top.z + 0.25);
        head.rotation.y = Math.sin(t * 1.8) * 0.25 * kk;
        tongue.visible = Math.sin(t * 4) > 0.6 || kk === 0;
      };
      break;
    }
    case 'dragon': {
      // The Legacy Monolith
      const stoneMat = new THREE.MeshPhysicalMaterial({ color: '#16141a', roughness: 0.35, metalness: 0.4, clearcoat: 0.7, emissive: base.clone().multiplyScalar(0.08) });
      flashMats.push(stoneMat);
      const ms = new THREE.Shape();
      ms.moveTo(-0.7, 0);
      ms.lineTo(0.7, 0);
      ms.lineTo(0.55, 3.6);
      ms.lineTo(0, 4.1);
      ms.lineTo(-0.55, 3.6);
      ms.lineTo(-0.7, 0);
      const slab = extrude(ms, 0.7, stoneMat, 0.06);
      slab.position.y = 2.05;
      body.add(slab);
      // carved glowing code lines
      for (let i = 0; i < 9; i++) {
        const w = 0.25 + ((i * 7) % 5) * 0.12;
        const line = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.02), i % 4 === 0 ? eyeMat : glow);
        line.position.set(-0.45 + w / 2 + ((i * 3) % 3) * 0.08, 0.5 + i * 0.24, 0.37);
        body.add(line);
      }
      // the eye
      const eyeG = new THREE.Group();
      eyeG.position.set(0, 3.3, 0.38);
      const lid = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 32), copper);
      lid.scale.y = 0.55;
      const iris = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshStandardMaterial({ color: '#000', emissive: m.color, emissiveIntensity: 3 }));
      iris.scale.y = 0.75;
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: '#050305' }));
      pupil.scale.x = 0.4;
      pupil.position.z = 0.01;
      eyeG.add(lid, iris, pupil);
      body.add(eyeG);
      // crown shards
      const shards: THREE.Mesh[] = [];
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + (i % 3) * 0.06), i % 3 === 0 ? copper : stoneMat);
        s.scale.y = 2.2;
        shards.push(s);
        body.add(s);
      }
      // slab arms
      const arms: THREE.Mesh[] = [];
      for (const sx of [-1, 1]) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 0.4), stoneMat);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.05, 0.42), glow);
        edge.position.y = 0.6;
        a.add(edge);
        arms.push(a);
        body.add(a);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.025, 6, 80), copper);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.1;
      body.add(ring);
      center = 2.4;
      idle = (t, k) => {
        body.position.y = 0.2 + Math.sin(t * 0.9) * 0.12 * k;
        pupil.position.x = Math.sin(t * 0.6) * 0.06 * k;
        shards.forEach((s, i) => {
          const a = t * 0.4 * (k || 0.3) + (i / 9) * Math.PI * 2;
          s.position.set(Math.cos(a) * 1.25, 4.4 + Math.sin(a * 2 + i) * 0.25, Math.sin(a) * 0.9);
          s.rotation.y = t * k;
        });
        arms.forEach((a, i) => {
          const sx = i ? 1 : -1;
          a.position.set(sx * (1.35 + Math.sin(t * 0.8 + i) * 0.08 * k), 2.2 + Math.sin(t * 1.1 + i * 2) * 0.2 * k, 0.1);
          a.rotation.z = sx * (0.15 + Math.sin(t * 0.8) * 0.05 * k);
        });
      };
      break;
    }
  }

  // The intent glyph ring lives with the monster so it inherits its position.
  root.scale.setScalar(m.isBoss ? 1.25 : 1.15);
  // Rim lights travel with the monster so its silhouette never sinks into the arena.
  const rimA = new THREE.PointLight('#7fe7ff', 18, 7, 1.6);
  rimA.position.set(-1.2, center + 1.2, -1.8);
  const rimB = new THREE.PointLight(m.color, 14, 6, 1.6);
  rimB.position.set(1.6, center + 0.4, -1.4);
  const fill = new THREE.PointLight('#ffd2a8', 6, 6, 1.8);
  fill.position.set(-1.5, center, 2.2);
  root.add(rimA, rimB, fill);
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { root, body, flashMats, center, idle };
}
