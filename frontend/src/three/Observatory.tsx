import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeRenderer, extrude, hasWebGL, lathe, makeRenderer, prefersReducedMotion, radialTexture, starfield, startLoop } from './util';

const art = (p: string) => `${import.meta.env.BASE_URL}art/${p}`;
export const TOTAL_RINGS = 7;

/** The great copper astrolabe. Rings with index < restored are whole. */
export function buildAstrolabe(restored: number) {
  const group = new THREE.Group();
  const rings: THREE.Object3D[] = [];
  const whole = new THREE.MeshPhysicalMaterial({ color: '#e0a067', metalness: 0.75, roughness: 0.32, clearcoat: 0.6, emissive: '#5a2408', emissiveIntensity: 0.55 });
  const tarnish = new THREE.MeshPhysicalMaterial({ color: '#c08a5a', metalness: 0.65, roughness: 0.55, emissive: '#2a1206', emissiveIntensity: 0.5 });
  const patina = new THREE.MeshStandardMaterial({ color: '#5f9e8a', metalness: 0.2, roughness: 0.85, emissive: '#0e2a25', emissiveIntensity: 0.4 });
  const crackGlow = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7fe7ff', emissiveIntensity: 3.5 });
  const tickMat = new THREE.MeshStandardMaterial({ color: '#f0b880', metalness: 0.7, roughness: 0.3, emissive: '#4a1e08', emissiveIntensity: 0.4 });
  for (let i = 0; i < TOTAL_RINGS; i++) {
    const r = 1.1 + i * 0.3;
    const ok = i < restored;
    const pivot = new THREE.Group();
    pivot.rotation.set(0.3 + i * 0.52, i * 0.9, i * 0.33);
    const arc = ok ? Math.PI * 2 : Math.PI * (0.75 + ((i * 37) % 7) / 12);
    const tubeR = 0.06 + (i % 2) * 0.02;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tubeR, 10, 140, arc), ok ? whole : tarnish);
    pivot.add(ring);
    // verdigris patches on the broken rings, thin bevel lip on whole ones
    if (!ok) {
      for (let k = 0; k < 2; k++) {
        const start = (arc / 2) * k + 0.6 + i * 0.3;
        const patch = new THREE.Mesh(new THREE.TorusGeometry(r, tubeR * 1.08, 8, 24, 0.35 + (k % 2) * 0.25), patina);
        patch.rotation.z = start;
        pivot.add(patch);
      }
    } else {
      const lip = new THREE.Mesh(new THREE.TorusGeometry(r + tubeR, 0.012, 6, 140), tickMat);
      pivot.add(lip);
    }
    const ticks = ok ? 28 : 12;
    for (let k = 0; k < ticks; k++) {
      const a = (k / ticks) * arc;
      const tk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.03), tickMat);
      tk.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      tk.rotation.z = a;
      pivot.add(tk);
    }
    if (!ok) {
      for (const a of [0, arc]) {
        const spark = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), crackGlow);
        spark.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        pivot.add(spark);
      }
      // fragments drifting off the broken end
      const frags = new THREE.Group();
      frags.name = 'shard';
      for (let k = 0; k < 3; k++) {
        const len = 0.25 + k * 0.12;
        const f = new THREE.Mesh(new THREE.TorusGeometry(r, tubeR * 0.9, 8, 16, len), k === 1 ? patina : tarnish);
        const off = arc + 0.35 + k * 0.42;
        f.rotation.z = off;
        f.position.set(Math.cos(off) * 0.18 * (k + 1), Math.sin(off) * 0.18 * (k + 1) - 0.1 * k, 0.12 * (k - 1));
        frags.add(f);
      }
      pivot.add(frags);
    }
    pivot.userData = { speed: (ok ? 0.12 : 0.03) * (i % 2 ? 1 : -1) * (1 + i * 0.12), ok };
    rings.push(pivot);
    group.add(pivot);
  }
  const rete = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 === 0 ? 0.9 : 0.24;
    const a = (i / 16) * Math.PI * 2;
    if (i === 0) rete.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else rete.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.16, 0, Math.PI * 2, true);
  rete.holes.push(hole);
  const retePlate = extrude(rete, 0.05, whole, 0.01);
  retePlate.name = 'rete';
  group.add(retePlate);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7fe7ff', emissiveIntensity: 2.2 + restored * 0.4 }));
  group.add(core);
  const coreLight = new THREE.PointLight('#7fe7ff', 4 + restored * 2, 10, 1.6);
  group.add(coreLight);
  // dedicated lighting so the copper reads against the night
  const keyL = new THREE.PointLight('#ffd2a0', 55, 16, 1.5);
  keyL.position.set(3.5, 2.5, 5);
  const under = new THREE.PointLight('#ff8a3d', 16, 10, 1.5);
  under.position.set(0, -3.2, 1.5);
  const rimL = new THREE.PointLight('#7fe7ff', 45, 14, 1.5);
  rimL.position.set(-3, 2, -4);
  group.add(keyL, under, rimL);
  return { group, rings, core, rete: retePlate, coreLight };
}

function buildObservatory() {
  const g = new THREE.Group();
  const obsidian = new THREE.MeshPhysicalMaterial({ color: '#1c2230', roughness: 0.2, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.15 });
  const stone = new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.92 });
  const copper = new THREE.MeshStandardMaterial({ color: '#a8652e', metalness: 0.85, roughness: 0.4 });
  const windowMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff9a52', emissiveIntensity: 4 });

  // Cliff
  const cliffGeo = new THREE.CylinderGeometry(2.6, 6.2, 5, 28, 8);
  const pos = cliffGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = Math.sin(x * 2.1 + y * 1.3) * 0.25 + Math.sin(z * 3.3 - y * 2.2) * 0.18 + Math.sin((x + z) * 5) * 0.06;
    const top = y > 2.4 ? 0 : 1;
    pos.setXYZ(i, x * (1 + n * top), y, z * (1 + n * top));
  }
  cliffGeo.computeVertexNormals();
  const cliff = new THREE.Mesh(cliffGeo, stone);
  cliff.position.y = -2.5;
  g.add(cliff);

  // Tower body
  const tower = lathe([[1.6, 0], [1.5, 0.3], [1.2, 0.35], [1.05, 2.4], [0.95, 4.2], [1.25, 4.35], [1.25, 4.6], [0.001, 4.6]], 8, obsidian);
  g.add(tower);
  // Buttress fins
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.7, 0);
    s.quadraticCurveTo(0.3, 1.5, 0.05, 3.6);
    s.lineTo(0, 3.6);
    const fin = extrude(s, 0.12, obsidian, 0.02);
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    fin.position.set(Math.cos(a) * 1.25, 1.8, Math.sin(a) * 1.25);
    fin.rotation.y = -a;
    g.add(fin);
  }
  // Dome with slit
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 20, 0.35, Math.PI * 2 - 0.7, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#4d3a2c', metalness: 0.8, roughness: 0.45, side: THREE.DoubleSide }));
  dome.position.y = 4.6;
  dome.rotation.y = Math.PI / 2 - 0.35 + Math.PI;
  g.add(dome);
  const domeRib = new THREE.Mesh(new THREE.TorusGeometry(1.17, 0.03, 6, 48, Math.PI), copper);
  domeRib.position.y = 4.6;
  domeRib.rotation.y = Math.PI / 2;
  g.add(domeRib);
  const telescope = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.8, 12), copper);
  telescope.position.set(0, 5.3, 0.4);
  telescope.rotation.x = -0.7;
  g.add(telescope);
  // Windows
  for (let lvl = 0; lvl < 3; lvl++) {
    for (let i = 0; i < 6; i++) {
      if ((i + lvl) % 3 === 2) continue;
      const a = (i / 6) * Math.PI * 2 + lvl * 0.4;
      const r = 1.08 - lvl * 0.04;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.42), windowMat);
      w.position.set(Math.cos(a) * r, 1 + lvl * 1.15, Math.sin(a) * r);
      w.lookAt(Math.cos(a) * 5, 1 + lvl * 1.15, Math.sin(a) * 5);
      g.add(w);
    }
  }
  // Dome slit glow
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.1), new THREE.MeshBasicMaterial({ color: '#7fe7ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  slit.position.set(0, 5.05, 0.95);
  slit.rotation.x = -0.5;
  g.add(slit);
  // Stair spiralling up the cliff to the door
  const stepMat = new THREE.MeshStandardMaterial({ color: '#3a3438', roughness: 0.85 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb070', emissiveIntensity: 5 });
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const a = 0.6 + t * Math.PI * 1.6;
    const r = 4.6 - t * 2.6;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.22), stepMat);
    st.position.set(Math.cos(a) * r, -3.4 + t * 3.4, Math.sin(a) * r);
    st.rotation.y = -a;
    g.add(st);
    if (i % 6 === 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), lampMat);
      lamp.position.set(Math.cos(a) * (r + 0.3), -3.1 + t * 3.4, Math.sin(a) * (r + 0.3));
      g.add(lamp);
    }
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.7), windowMat);
  door.position.set(Math.cos(0.6 + Math.PI * 1.6) * 1.3, 0.75, Math.sin(0.6 + Math.PI * 1.6) * 1.3);
  door.lookAt(door.position.clone().multiplyScalar(3).setY(0.75));
  g.add(door);

  // Cinderwake: an uneven town, not one box copied around the cliff.
  const houseMat = new THREE.MeshStandardMaterial({ color: '#3a312c', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#6a3a28', roughness: 0.72, metalness: 0.15 });
  const N = 46;
  const houses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.7, 0.48), houseMat, N);
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.46, 0.42, 4), roofMat, N);
  const lights = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.12), windowMat, N);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 * 1.15 + Math.sin(i * 2.3) * 0.55;
    const ring = 3.1 + (i % 5) * 0.85 + ((i * 17) % 7) * 0.18;
    const tall = 0.55 + ((i * 5) % 6) * 0.22;
    const wide = 0.7 + ((i * 3) % 5) * 0.16;
    const y = -1.1 - (i % 4) * 0.55 + Math.sin(i * 1.7) * 0.35;
    q.setFromEuler(new THREE.Euler(0, -a + ((i % 3) - 1) * 0.4, 0));
    m.compose(new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring), q, new THREE.Vector3(wide, tall, wide * 0.85));
    houses.setMatrixAt(i, m);
    const roofH = 0.55 + (i % 4) * 0.18;
    m.compose(new THREE.Vector3(Math.cos(a) * ring, y + 0.38 * tall, Math.sin(a) * ring), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + (i % 2) * 0.4, 0)), new THREE.Vector3(wide * 1.15, roofH, wide));
    roofs.setMatrixAt(i, m);
    const out = ring + 0.28 * wide;
    m.compose(new THREE.Vector3(Math.cos(a) * out, y + 0.05 * tall, Math.sin(a) * out), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0)), new THREE.Vector3(wide, tall, 1));
    lights.setMatrixAt(i, m);
  }
  g.add(houses, roofs, lights);
  return g;
}

export interface ObservatoryProps {
  restored: number;
  className?: string;
  /** Allow orbit/drag. */
  interactive?: boolean;
  fallback?: 'keyart' | 'town';
  /** Camera framing preset. */
  view?: 'hero' | 'town';
}

export default function Observatory({ restored, className = '', interactive = true, fallback = 'keyart', view = 'hero' }: ObservatoryProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(() => !hasWebGL());

  useEffect(() => {
    if (failed) return;
    const mount = mountRef.current!;
    const renderer = makeRenderer(mount);
    if (!renderer) {
      setFailed(true);
      return;
    }
    const still = prefersReducedMotion();
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#0b1018', 0.016);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);

    scene.add(new THREE.HemisphereLight('#5d7f9c', '#2a140a', 0.9));
    const moon = new THREE.DirectionalLight('#9fd8ff', 2.4);
    moon.position.set(-8, 12, -6);
    scene.add(moon);
    // cyan backlight carves the tower silhouette out of the sky
    const back = new THREE.DirectionalLight('#7fe7ff', 3);
    back.position.set(2, 6, -14);
    scene.add(back);
    const warm = new THREE.DirectionalLight('#ffb37a', 1.4);
    warm.position.set(8, 3, 10);
    scene.add(warm);
    const forge = new THREE.PointLight('#ff6a2a', 40, 18, 1.6);
    forge.position.set(3, -1.5, 4);
    scene.add(forge);
    const forge2 = new THREE.PointLight('#ff8a4c', 24, 14, 1.6);
    forge2.position.set(-4, -1.8, 2.5);
    scene.add(forge2);

    const stars = starfield(1600, 160, '#d6f3ff', 0.55);
    scene.add(stars);
    const embersGeo = new THREE.BufferGeometry();
    const EN = 140;
    const ep = new Float32Array(EN * 3);
    for (let i = 0; i < EN; i++) ep.set([(Math.random() - 0.5) * 14, -3 + Math.random() * 9, (Math.random() - 0.5) * 14], i * 3);
    embersGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    const embers = new THREE.Points(embersGeo, new THREE.PointsMaterial({ color: '#ff9a5a', size: 0.07, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(embers);

    const obs = buildObservatory();
    scene.add(obs);
    const astro = buildAstrolabe(restored);
    astro.group.position.set(0, 8.6, 0);
    astro.group.scale.setScalar(1.75);
    scene.add(astro.group);
    // beam from dome to astrolabe
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.7, 2.6, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: '#7fe7ff', transparent: true, opacity: 0.06 + restored * 0.015, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    beam.position.y = 6.3;
    scene.add(beam);

    // mist
    const mistTex = radialTexture('rgba(150,180,200,0.35)', 'rgba(150,180,200,0)');
    const emberTex = radialTexture('rgba(255,120,60,0.35)', 'rgba(255,120,60,0)');
    const mists: THREE.Sprite[] = [];
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 4 === 0 ? emberTex : mistTex, transparent: true, depthWrite: false, opacity: 0.6 }));
      const a = (i / 16) * Math.PI * 2;
      const r = 4 + (i % 3) * 3;
      s.position.set(Math.cos(a) * r, -2.4 + (i % 4) * 0.6, Math.sin(a) * r);
      s.scale.setScalar(7 + (i % 5));
      s.userData.a = a;
      s.userData.r = r;
      mists.push(s);
      scene.add(s);
    }
    const glowHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(127,231,255,0.16)', 'rgba(127,231,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glowHalo.scale.setScalar(5 + restored * 0.6);
    glowHalo.position.copy(astro.group.position);
    scene.add(glowHalo);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enabled = interactive;
    controls.minDistance = 13;
    controls.maxDistance = 38;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.rotateSpeed = 0.5;
    controls.enableZoom = interactive;
    renderer.domElement.style.touchAction = interactive ? 'pan-y' : 'auto';
    if (!interactive) renderer.domElement.style.pointerEvents = 'none';

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const narrow = w / h < 0.9;
      const wide = w / h > 1.25;
      const dist = narrow ? 33 : 25;
      if (view === 'town') camera.position.set(9, 3.5, dist * 0.9);
      else camera.position.set(-6, 1.5, dist);
      controls.target.set(0, narrow ? 5.6 : 5.8, 0);
      // On wide screens push the landmark into the right third so the headline stays clear.
      const f = wide ? (view === 'hero' ? 1.5 : 1.3) : 1;
      camera.aspect = (w * f) / h;
      if (f > 1) camera.setViewOffset(w * f, h, 0, 0, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      controls.update();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const stop = startLoop((dt, t) => {
      const k = still ? 0 : 1;
      astro.rings.forEach((r) => {
        r.rotation.y += r.userData.speed * dt * k * 2;
        r.rotation.x += r.userData.speed * dt * k * 0.6;
        const shard = r.getObjectByName('shard');
        if (shard) shard.position.y = -0.2 + Math.sin(t * 0.8 + r.rotation.z) * 0.08 * k;
      });
      astro.rete.rotation.z -= dt * 0.08 * k;
      astro.group.position.y = 8.6 + Math.sin(t * 0.5) * 0.15 * k;
      astro.core.rotation.y += dt * 0.6 * k;
      if (!still) {
        controls.autoRotate = false;
        stars.rotation.y += dt * 0.004;
        const a = embers.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < EN; i++) {
          let y = a.getY(i) + dt * (0.4 + (i % 5) * 0.12);
          if (y > 7) y = -3;
          a.setY(i, y);
          a.setX(i, a.getX(i) + Math.sin(t + i) * dt * 0.1);
        }
        a.needsUpdate = true;
        mists.forEach((s, i) => {
          const aa = s.userData.a + t * 0.01 * (i % 2 ? 1 : -1);
          s.position.x = Math.cos(aa) * s.userData.r;
          s.position.z = Math.sin(aa) * s.userData.r;
        });
        forge.intensity = 38 + Math.sin(t * 6) * 5 + Math.sin(t * 15) * 3;
        // gentle camera drift when idle
        if (!interactive) camera.position.x += Math.sin(t * 0.1) * dt * 0.15;
      }
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      stop();
      ro.disconnect();
      controls.dispose();
      mistTex.dispose();
      emberTex.dispose();
      disposeRenderer(renderer, scene, mount);
    };
  }, [failed, restored, interactive, view]);

  if (failed) {
    return (
      <div className={`${className.includes("absolute") ? "" : "relative "}overflow-hidden ${className}`} role="img" aria-label="The Obsidian Observatory and the broken copper astrolabe">
        <img src={art(fallback === 'town' ? 'town.jpg' : 'keyart.jpg')} alt="" className="drift absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div
      ref={mountRef}
      style={{ backgroundImage: `url("${art('cinderwake.webp')}")`, backgroundPosition: 'center', backgroundSize: 'cover' }}
      className={`${className.includes("absolute") ? "" : "relative "}${className}`}
      role="img"
      aria-label={`The Obsidian Observatory beneath the copper astrolabe. ${restored} of ${TOTAL_RINGS} rings restored.${interactive ? ' Drag to look around.' : ''}`}
      data-testid="canvas-observatory"
    />
  );
}
