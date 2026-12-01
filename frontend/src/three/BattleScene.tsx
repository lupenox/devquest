import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Monster } from '@/game/types';

export interface BattleSceneProps {
  monster: Monster;
  heroColor: string;
  monsterHp: number;
  heroHp: number;
  heroMp: number;
  phase: string;
  /** Changes whenever a new answer result lands. */
  resultKey: number;
  correct: boolean | null;
  critical: boolean;
  combo: number;
}

type Burst = { pts: THREE.Points; vel: Float32Array; life: number; max: number };
type Floater = { sprite: THREE.Sprite; life: number; vy: number };
type Shot = { mesh: THREE.Mesh; t: number; from: THREE.Vector3; to: THREE.Vector3; onHit: () => void; dur: number };

function textSprite(text: string, color: string, size = 1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.font = '900 108px Cinzel, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 14;
  g.strokeStyle = '#1a0606';
  g.strokeText(text, 256, 84);
  const grad = g.createLinearGradient(0, 30, 0, 140);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, color);
  g.fillStyle = grad;
  g.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(3.2 * size, 1 * size, 1);
  s.renderOrder = 10;
  return s;
}

function eye(scale = 1) {
  const g = new THREE.Group();
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 16, 16), new THREE.MeshBasicMaterial({ color: '#fff7d6' }));
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 12, 12), new THREE.MeshBasicMaterial({ color: '#120408' }));
  pupil.position.z = 0.11 * scale;
  g.add(white, pupil);
  return g;
}

function buildMonster(m: Monster) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const col = new THREE.Color(m.color);
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15, emissive: col.clone().multiplyScalar(0.25) });
  const dark = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.45), roughness: 0.6 });
  const glow = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.4) });
  const parts: THREE.Object3D[] = [];
  let eyeY = 1.2;
  let eyeZ = 0.8;
  let eyeSpread = 0.35;
  switch (m.shape) {
    case 'slime': {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(1.2, 40, 30), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.1, transmission: 0.35, thickness: 1, emissive: col.clone().multiplyScalar(0.2), clearcoat: 1 }));
      blob.scale.set(1, 0.78, 1);
      blob.position.y = 0.9;
      body.add(blob);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), glow);
      core.position.y = 0.85;
      body.add(core);
      parts.push(core);
      eyeY = 1.25; eyeZ = 1.0;
      break;
    }
    case 'golem': {
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.6, 1.1), mat);
      torso.position.y = 1.5;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.8), dark);
      head.position.y = 2.65;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 1.15), glow);
      seam.position.y = 1.5;
      body.add(torso, head, seam);
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.55), dark);
        arm.position.set(sx * 1.15, 1.3, 0);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.6), dark);
        leg.position.set(sx * 0.45, 0.4, 0);
        body.add(arm, leg);
        parts.push(arm);
      }
      eyeY = 2.7; eyeZ = 0.42; eyeSpread = 0.22;
      break;
    }
    case 'wraith': {
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(1, 2.6, 24, 1, true), new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.75, side: THREE.DoubleSide, emissive: col.clone().multiplyScalar(0.35) }));
      cloak.position.y = 1.6;
      cloak.rotation.x = Math.PI;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), dark);
      hood.position.y = 2.9;
      body.add(cloak, hood);
      for (let i = 0; i < 4; i++) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), glow);
        parts.push(orb);
        body.add(orb);
      }
      eyeY = 2.92; eyeZ = 0.45; eyeSpread = 0.2;
      break;
    }
    case 'serpent': {
      for (let i = 0; i < 12; i++) {
        const r = 0.55 - i * 0.03;
        const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), i % 2 ? mat : dark);
        parts.push(seg);
        body.add(seg);
      }
      eyeY = 2.6; eyeZ = 0.45; eyeSpread = 0.22;
      break;
    }
    case 'dragon': {
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), mat);
      torso.position.y = 1.7;
      torso.scale.set(1.2, 1, 1);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.4, 12), dark);
      neck.position.set(0, 3, 0.3);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.3), mat);
      head.position.set(0, 3.8, 0.5);
      body.add(torso, neck, head);
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.8, 8), glow);
        horn.position.set(sx * 0.38, 4.4, 0.3);
        horn.rotation.z = -sx * 0.4;
        const wing = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.8, 3), new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.6), side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
        wing.position.set(sx * 1.9, 2.4, -0.4);
        wing.rotation.z = sx * 1.1;
        wing.scale.z = 0.1;
        body.add(horn, wing);
        parts.push(wing);
      }
      for (let i = 0; i < 6; i++) {
        const rune = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), glow);
        parts.push(rune);
        body.add(rune);
      }
      eyeY = 3.9; eyeZ = 1.15; eyeSpread = 0.3;
      break;
    }
    case 'cube': {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mat);
      cube.position.y = 1.4;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: '#fff3b0' }));
      cube.add(edges);
      body.add(cube);
      parts.push(cube);
      eyeY = 1.55; eyeZ = 0.78; eyeSpread = 0.32;
      break;
    }
  }
  const eyes = new THREE.Group();
  for (const sx of [-1, 1]) {
    const e = eye(m.isBoss ? 1.3 : 1);
    e.position.set(sx * eyeSpread, eyeY, eyeZ);
    eyes.add(e);
  }
  body.add(eyes);
  if (m.isBoss) root.scale.setScalar(1.15);
  return { root, body, parts, mats: [mat, dark] };
}

function buildHero(color: string) {
  const root = new THREE.Group();
  const c = new THREE.Color(color);
  const robe = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.55), roughness: 0.5, emissive: c.clone().multiplyScalar(0.08) });
  const trim = new THREE.MeshStandardMaterial({ color: '#f4c045', metalness: 0.8, roughness: 0.3 });
  const skin = new THREE.MeshStandardMaterial({ color: '#e9b98c', roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.1, 20), robe);
  body.position.y = 1.05;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), trim);
  belt.position.y = 1.3;
  belt.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), skin);
  head.position.y = 2.35;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 20), robe);
  hat.position.y = 2.8;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), new THREE.MeshBasicMaterial({ color }));
  visor.position.set(0, 2.38, 0.32);
  const staffArm = new THREE.Group();
  staffArm.position.set(0.55, 1.6, 0.1);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), trim);
  staff.position.y = 0.3;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color }));
  gem.position.y = 1.6;
  staffArm.add(staff, gem);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 6), trim);
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.6, 1.4, 0.2);
  root.add(body, belt, head, hat, visor, staffArm, shield);
  const light = new THREE.PointLight(color, 6, 4);
  light.position.copy(gem.position).add(staffArm.position);
  root.add(light);
  return { root, staffArm, gem, mats: [robe, skin] };
}

export default function BattleScene(props: BattleSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const apiRef = useRef<{ update: (p: BattleSceneProps) => void } | null>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#071318', 12, 30);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    const camBase = new THREE.Vector3(0, 3.6, 11);
    camera.position.copy(camBase);
    camera.lookAt(0, 1.6, 0);

    scene.add(new THREE.HemisphereLight('#9ff5ff', '#3a0a10', 1.1));
    const key = new THREE.DirectionalLight('#ffe3a6', 2.2);
    key.position.set(-4, 8, 6);
    scene.add(key);
    const rim = new THREE.PointLight('#ff3048', 30, 20);
    rim.position.set(4, 4, -4);
    scene.add(rim);

    // Arena floor: glowing hex grid disc
    const floorMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(props.monster.color) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
        void main(){ vec2 p = (vUv-0.5)*2.0; float r = length(p);
          vec2 g = abs(fract(p*8.0)-0.5); float line = smoothstep(0.47,0.5,max(g.x,g.y));
          float ring = smoothstep(0.02,0.0,abs(r-0.92)) + 0.6*smoothstep(0.015,0.0,abs(r-0.6+0.03*sin(uTime)));
          vec3 base = mix(vec3(0.02,0.08,0.09), uColor*0.25, r);
          vec3 col = base + vec3(0.1,0.9,0.8)*line*0.35*(1.0-r) + vec3(1.0,0.8,0.3)*ring;
          float a = smoothstep(1.0,0.85,r);
          gl_FragColor = vec4(col, a); }`,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Stars / motes
    const moteGeo = new THREE.BufferGeometry();
    const N = 400;
    const mp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      mp[i * 3] = (Math.random() - 0.5) * 30;
      mp[i * 3 + 1] = Math.random() * 12;
      mp[i * 3 + 2] = (Math.random() - 0.5) * 20 - 4;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: '#7ff5e1', size: 0.06, transparent: true, opacity: 0.8 }));
    scene.add(motes);

    // Code monoliths in background
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#0b2227', emissive: '#0a3a38', roughness: 0.8 });
    for (let i = 0; i < 7; i++) {
      const h = 3 + Math.random() * 5;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 0.8), pillarMat);
      const a = (i / 6) * Math.PI - Math.PI;
      p.position.set(Math.cos(a) * 11, h / 2, Math.sin(a) * 6 - 6);
      p.rotation.y = Math.random();
      scene.add(p);
    }

    const hero = buildHero(props.heroColor);
    const heroHome = new THREE.Vector3(-3.2, 0, 0.5);
    hero.root.position.copy(heroHome);
    hero.root.rotation.y = 0.6;
    scene.add(hero.root);

    const mon = buildMonster(props.monster);
    const monHome = new THREE.Vector3(3, 0, -0.3);
    mon.root.position.copy(monHome);
    mon.root.rotation.y = -0.5;
    scene.add(mon.root);

    const bursts: Burst[] = [];
    const floaters: Floater[] = [];
    const shots: Shot[] = [];
    const timers: number[] = [];
    let shake = 0;
    let heroLunge = 0;
    let monLunge = 0;
    let monFlash = 0;
    let heroFlash = 0;
    let monDying = 0;
    let heroDying = 0;
    let comboAura = 0;

    const burst = (at: THREE.Vector3, color: string, count = 60, speed = 4) => {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const vel = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
        const v = new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.4 + Math.random()));
        vel[i * 3] = v.x; vel[i * 3 + 1] = v.y + 1.5; vel[i * 3 + 2] = v.z;
      }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      scene.add(pts);
      bursts.push({ pts, vel, life: 1.1, max: 1.1 });
    };
    const floatText = (at: THREE.Vector3, text: string, color: string, size = 1) => {
      const s = textSprite(text, color, size);
      s.position.copy(at);
      scene.add(s);
      floaters.push({ sprite: s, life: 1.4, vy: 1.6 });
    };
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const monCenter = () => mon.root.position.clone().add(new THREE.Vector3(0, props.monster.shape === 'dragon' ? 2.6 : 1.6, 0));
    const heroCenter = () => hero.root.position.clone().add(new THREE.Vector3(0, 1.6, 0));

    const fire = (crit: boolean, onHit: () => void) => {
      heroLunge = 1;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(crit ? 0.45 : 0.3, 1), new THREE.MeshBasicMaterial({ color: crit ? '#ffd34d' : propsRef.current.heroColor }));
      const from = heroCenter().add(new THREE.Vector3(0.6, 1.2, 0));
      m.position.copy(from);
      scene.add(m);
      shots.push({ mesh: m, t: 0, from, to: monCenter(), onHit, dur: 0.38 });
    };

    let prev = { monsterHp: props.monsterHp, heroHp: props.heroHp, resultKey: props.resultKey, phase: props.phase, heroMp: props.heroMp };
    const update = (p: BattleSceneProps) => {
      const dMon = prev.monsterHp - p.monsterHp;
      const dHero = prev.heroHp - p.heroHp;
      const newResult = p.resultKey !== prev.resultKey;
      let delay = 0;
      if (dMon > 0) {
        delay = 560;
        const crit = p.critical;
        fire(crit, () => {
          monFlash = 1;
          shake = crit ? 0.5 : 0.22;
          burst(monCenter(), crit ? '#ffd34d' : p.heroColor, crit ? 140 : 70, crit ? 6 : 4);
          floatText(monCenter().add(new THREE.Vector3(0, 1.4, 0)), `-${dMon}`, crit ? '#ffcf3a' : '#ffffff', crit ? 1.4 : 1);
          if (crit) floatText(monCenter().add(new THREE.Vector3(0, 2.6, 0)), 'CRITICAL', '#ff4d5a', 0.9);
          if (p.combo > 1) floatText(heroCenter().add(new THREE.Vector3(0, 2.2, 0)), `${p.combo}x COMBO`, '#3fe8cf', 0.8);
        });
      } else if (newResult && p.correct === false) {
        delay = 450;
        heroLunge = 0.5;
        burst(heroCenter().add(new THREE.Vector3(0.6, 1.2, 0)), '#6b7a80', 40, 1.5);
        floatText(heroCenter().add(new THREE.Vector3(0.5, 2.2, 0)), 'FIZZLE', '#9aa7ad', 0.8);
      }
      if (p.heroHp > prev.heroHp) {
        burst(heroCenter(), '#5dff9e', 50, 2);
        floatText(heroCenter().add(new THREE.Vector3(0, 1.6, 0)), `+${p.heroHp - prev.heroHp + Math.max(0, dHero)}`, '#5dff9e', 0.9);
      }
      if (p.heroMp > prev.heroMp) {
        burst(heroCenter(), '#3fd7ff', 50, 2);
        floatText(heroCenter().add(new THREE.Vector3(0, 1.9, 0)), `+${p.heroMp - prev.heroMp} MP`, '#3fd7ff', 0.8);
      }
      if (dHero > 0 || (p.heroHp < prev.heroHp)) {
        const dmg = prev.heroHp - p.heroHp;
        later(delay, () => {
          monLunge = 1;
          later(260, () => {
            heroFlash = 1;
            shake = Math.max(shake, 0.25);
            burst(heroCenter(), propsRef.current.monster.color, 60, 3.5);
            if (dmg > 0) floatText(heroCenter().add(new THREE.Vector3(0, 1.3, 0)), `-${dmg}`, '#ff5a64', 1);
          });
        });
      }
      if (p.phase === 'victory' && prev.phase !== 'victory') later(200, () => { monDying = 0.001; burst(monCenter(), '#ffd34d', 200, 7); });
      if (p.phase === 'defeat' && prev.phase !== 'defeat') later(200, () => { heroDying = 0.001; });
      if (p.phase === 'fled' && prev.phase !== 'fled') burst(heroCenter(), '#aaa', 80, 3);
      comboAura = Math.min(p.combo, 6) / 6;
      prev = { monsterHp: p.monsterHp, heroHp: p.heroHp, resultKey: p.resultKey, phase: p.phase, heroMp: p.heroMp };
    };
    apiRef.current = { update };

    const aura = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: '#3fe8cf', transparent: true, opacity: 0 }));
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.05;
    hero.root.add(aura);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 15 : 11;
      camBase.z = camera.position.z;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      floorMat.uniforms.uTime.value = t;
      motes.rotation.y = t * 0.02;

      // hero idle + lunge
      heroLunge = Math.max(0, heroLunge - dt * 2.6);
      const lungeX = Math.sin(heroLunge * Math.PI) * 1.2;
      hero.root.position.set(heroHome.x + lungeX, heroHome.y + Math.sin(t * 2) * 0.06, heroHome.z);
      hero.staffArm.rotation.z = -0.2 - Math.sin(heroLunge * Math.PI) * 1.1 + Math.sin(t * 1.5) * 0.05;
      hero.gem.rotation.y = t * 2;
      heroFlash = Math.max(0, heroFlash - dt * 3);
      hero.mats.forEach((m) => (m as THREE.MeshStandardMaterial).emissive.setRGB(heroFlash * 1.2, heroFlash * 0.1, heroFlash * 0.1));
      if (heroDying > 0) {
        heroDying = Math.min(1, heroDying + dt * 1.2);
        hero.root.rotation.z = heroDying * 1.4;
        hero.root.position.y -= heroDying * 0.5;
      }
      (aura.material as THREE.MeshBasicMaterial).opacity = comboAura * (0.5 + 0.3 * Math.sin(t * 6));
      aura.scale.setScalar(1 + comboAura * 0.4 + Math.sin(t * 4) * 0.05);

      // monster idle
      monLunge = Math.max(0, monLunge - dt * 2.4);
      const ml = Math.sin(monLunge * Math.PI) * -1.6;
      mon.root.position.x = monHome.x + ml;
      monFlash = Math.max(0, monFlash - dt * 3);
      const knock = monFlash * 0.5;
      mon.body.position.x = knock;
      const col = new THREE.Color(propsRef.current.monster.color);
      mon.mats.forEach((m, i) => m.emissive.copy(col).multiplyScalar(i === 0 ? 0.25 : 0.05).lerp(new THREE.Color('#ffffff'), monFlash));
      const shape = propsRef.current.monster.shape;
      if (shape === 'slime') {
        const s = Math.sin(t * 3);
        mon.body.scale.set(1 + s * 0.08, 1 - s * 0.1, 1 + s * 0.08);
        mon.parts[0].rotation.set(t, t * 1.3, 0);
      } else if (shape === 'golem') {
        mon.body.rotation.y = Math.sin(t * 0.8) * 0.1;
        mon.parts.forEach((a, i) => (a.rotation.x = Math.sin(t * 1.6 + i * Math.PI) * 0.3));
        mon.body.position.y = Math.abs(Math.sin(t * 1.6)) * 0.05;
      } else if (shape === 'wraith') {
        mon.body.position.y = 0.4 + Math.sin(t * 1.8) * 0.25;
        mon.parts.forEach((o, i) => {
          const a = t * 1.5 + (i * Math.PI) / 2;
          o.position.set(Math.cos(a) * 1.4, 2 + Math.sin(a * 2) * 0.4, Math.sin(a) * 1.4);
        });
      } else if (shape === 'serpent') {
        mon.parts.forEach((s, i) => {
          const k = i / 11;
          s.position.set(Math.sin(t * 2 + i * 0.6) * 0.5 * (1 - k * 0.5), 0.5 + (11 - i) * 0.18, -k * 1.2 + Math.cos(t * 2 + i * 0.5) * 0.2);
        });
        mon.body.children[mon.body.children.length - 1].position.set(mon.parts[0].position.x, 0, 0);
      } else if (shape === 'dragon') {
        mon.body.position.y = Math.sin(t * 1.2) * 0.15;
        mon.parts.forEach((p, i) => {
          if (i < 2) p.rotation.y = Math.sin(t * 3) * 0.4 * (i ? 1 : -1);
          else {
            const a = t + i;
            p.position.set(Math.cos(a) * 2.6, 1.8 + Math.sin(a * 1.7) * 1.2, Math.sin(a) * 2);
            p.rotation.set(t * 2, t, 0);
          }
        });
      } else if (shape === 'cube') {
        mon.parts[0].rotation.set(t * 0.6, t * 0.9, 0);
        mon.body.position.y = Math.abs(Math.sin(t * 3)) * 0.6;
      }
      if (monDying > 0) {
        monDying = Math.min(1, monDying + dt * 0.9);
        mon.root.scale.setScalar((propsRef.current.monster.isBoss ? 1.15 : 1) * (1 - monDying));
        mon.root.rotation.y += dt * 8;
      }

      // shots
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.t += dt / s.dur;
        s.mesh.position.lerpVectors(s.from, s.to, Math.min(1, s.t));
        s.mesh.position.y += Math.sin(Math.min(1, s.t) * Math.PI) * 1.2;
        s.mesh.rotation.x += dt * 10;
        if (s.t >= 1) {
          scene.remove(s.mesh);
          s.mesh.geometry.dispose();
          (s.mesh.material as THREE.Material).dispose();
          shots.splice(i, 1);
          s.onHit();
        }
      }
      // bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life -= dt;
        const pos = b.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          b.vel[k * 3 + 1] -= 6 * dt;
          pos.array[k * 3] += b.vel[k * 3] * dt;
          pos.array[k * 3 + 1] += b.vel[k * 3 + 1] * dt;
          pos.array[k * 3 + 2] += b.vel[k * 3 + 2] * dt;
        }
        pos.needsUpdate = true;
        (b.pts.material as THREE.PointsMaterial).opacity = Math.max(0, b.life / b.max);
        if (b.life <= 0) {
          scene.remove(b.pts);
          b.pts.geometry.dispose();
          (b.pts.material as THREE.Material).dispose();
          bursts.splice(i, 1);
        }
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.life -= dt;
        f.sprite.position.y += f.vy * dt;
        f.vy *= 0.97;
        f.sprite.material.opacity = Math.min(1, f.life * 1.5);
        if (f.life <= 0) {
          scene.remove(f.sprite);
          f.sprite.material.map?.dispose();
          f.sprite.material.dispose();
          floaters.splice(i, 1);
        }
      }
      shake = Math.max(0, shake - dt * 1.2);
      camera.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake + Math.sin(t * 0.4) * 0.1, camBase.z);
      camera.lookAt(0, 1.6, 0);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      ro.disconnect();
      apiRef.current = null;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // Scene is rebuilt only when the monster or hero class changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.monster.id, props.heroColor]);

  useEffect(() => {
    apiRef.current?.update(props);
  }, [props.monsterHp, props.heroHp, props.heroMp, props.phase, props.resultKey, props.combo]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="absolute inset-0" data-testid="canvas-battle" />;
}
