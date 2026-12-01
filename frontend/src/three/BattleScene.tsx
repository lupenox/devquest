import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Appearance, BattleState, GearSlot, Intent, Monster } from '@/game/types';
import { getItem } from '@/game/data';
import { buildHero, animateHero } from './heroModel';
import { buildMonster } from './monsterModel';
import { buildAstrolabe } from './Observatory';
import { disposeRenderer, hasWebGL, lathe, makeRenderer, prefersReducedMotion, radialTexture, starfield, startLoop } from './util';

const art = (p: string) => `${import.meta.env.BASE_URL}art/${p}`;

export interface BattleSceneProps {
  monster: Monster;
  appearance: Appearance;
  equipment: Record<GearSlot, string>;
  restored: number;
  monsterHp: number;
  heroHp: number;
  heroMp: number;
  phase: BattleState['phase'];
  intent: Intent;
  /** Increments whenever a new answer result lands. */
  resultKey: number;
  /** Increments whenever the monster acts. */
  enemyKey: number;
  enemyAction: BattleState['lastEnemyAction'];
  correct: boolean | null;
  critical: boolean;
  spell: boolean;
  combo: number;
}

type Fx = { obj: THREE.Object3D; life: number; max: number; step: (o: THREE.Object3D, k: number, dt: number) => void };

const INTENT_COLOR: Record<Intent, string> = {
  strike: '#e8d2b0',
  charge: '#ff7a3d',
  heavy: '#ff4a2a',
  hex: '#7fe7ff',
  mend: '#9dff8a',
};

function textSprite(text: string, color: string, size = 1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.font = '700 104px "Cormorant SC", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 12;
  g.strokeStyle = 'rgba(8,8,12,0.9)';
  g.strokeText(text, 256, 84);
  g.fillStyle = color;
  g.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.scale.set(2.6 * size, 0.8 * size, 1);
  s.renderOrder = 10;
  return s;
}

export default function BattleScene(props: BattleSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const apiRef = useRef<{ update: (p: BattleSceneProps) => void } | null>(null);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const gearKey = JSON.stringify([props.appearance, props.equipment]);

  useEffect(() => {
    if (failed) return;
    const mount = mountRef.current!;
    const renderer = makeRenderer(mount);
    if (!renderer) {
      setFailed(true);
      return;
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const still = prefersReducedMotion();
    const p0 = propsRef.current;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#0a0e15', 0.045);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
    const camBase = new THREE.Vector3(0, 2.6, 10);
    const look = new THREE.Vector3(0, 1.4, 0);

    scene.add(new THREE.HemisphereLight('#6d8fa8', '#24130a', 0.6));
    const key = new THREE.DirectionalLight('#ffd7b0', 2.2);
    key.position.set(-4, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    scene.add(key);
    const rim = new THREE.DirectionalLight('#7fe7ff', 2.6);
    rim.position.set(3, 5, -6);
    scene.add(rim);
    const brazierL = new THREE.PointLight('#ff6a2a', 14, 9, 1.8);
    brazierL.position.set(-5, 1.4, -1.5);
    const brazierR = new THREE.PointLight('#ff6a2a', 14, 9, 1.8);
    brazierR.position.set(5, 1.4, -1.5);
    scene.add(brazierL, brazierR);
    const intentLight = new THREE.PointLight(INTENT_COLOR[p0.intent], 0, 6, 1.6);
    scene.add(intentLight);

    // Floor: obsidian disc with copper inlay rings
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshPhysicalMaterial({ color: '#0c0d12', roughness: 0.25, metalness: 0.3, clearcoat: 0.8 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const inlayMat = new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.9, roughness: 0.35, emissive: '#4a1e08', emissiveIntensity: 0.6 });
    for (const r of [2.2, 4.6, 5.0]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 96), inlayMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.01;
      scene.add(ring);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, i % 6 === 0 ? 0.5 : 0.22), inlayMat);
      tk.position.set(Math.cos(a) * 4.8, 0.01, Math.sin(a) * 4.8);
      tk.rotation.y = -a + Math.PI / 2;
      scene.add(tk);
    }
    // Broken columns
    const colMat = new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.5, metalness: 0.2 });
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + 0.25 + (i / 6) * (Math.PI - 0.5);
      const h = 2 + ((i * 37) % 5) * 0.8;
      const col = lathe([[0.45, 0], [0.42, 0.2], [0.32, 0.3], [0.3, h - 0.2], [0.38, h]], 12, colMat);
      col.position.set(Math.cos(a) * 8, 0, Math.sin(a) * 6 - 1);
      col.rotation.z = ((i % 3) - 1) * 0.04;
      col.castShadow = true;
      scene.add(col);
    }
    for (const b of [brazierL, brazierR]) {
      const bowl = lathe([[0.05, 0], [0.12, 0.9], [0.35, 1.05], [0.38, 1.2]], 16, inlayMat);
      bowl.position.set(b.position.x, 0, b.position.z);
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,170,90,1)', 'rgba(255,80,20,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      fire.scale.set(1.1, 1.4, 1);
      fire.position.set(b.position.x, 1.5, b.position.z);
      fire.name = 'fire';
      scene.add(bowl, fire);
    }
    const stars = starfield(900, 120, '#d6f3ff', 0.45);
    scene.add(stars);
    const astro = buildAstrolabe(p0.restored);
    astro.group.position.set(0, 11, -26);
    astro.group.scale.setScalar(2.4);
    astro.coreLight.intensity = 0;
    scene.add(astro.group);
    const mistTex = radialTexture('rgba(140,170,190,0.3)', 'rgba(140,170,190,0)');
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.5 }));
      s.position.set(-10 + i * 3, 0.6, -4 - (i % 3) * 2);
      s.scale.setScalar(6);
      scene.add(s);
    }

    // Combatants
    const hero = buildHero(p0.appearance, { weapon: getItem(p0.equipment.weapon), armor: getItem(p0.equipment.armor), relic: getItem(p0.equipment.relic) });
    const heroHome = new THREE.Vector3(-2.3, 0, 0.6);
    hero.root.position.copy(heroHome);
    hero.root.rotation.y = 1.0;
    hero.root.scale.setScalar(1.35);
    scene.add(hero.root);

    const mon = buildMonster(p0.monster);
    const monHome = new THREE.Vector3(2.4, 0, -0.2);
    mon.root.position.copy(monHome);
    mon.root.rotation.y = -0.65;
    scene.add(mon.root);
    const monScale = mon.root.scale.x;

    // Intent tell props
    const sigil = new THREE.Group();
    const sigilMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7fe7ff', emissiveIntensity: 2.5, transparent: true, opacity: 0 });
    const s1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.02, 6, 64), sigilMat);
    const s2 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.012, 6, 6), sigilMat);
    sigil.add(s1, s2);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), sigilMat);
      const a = (i / 8) * Math.PI * 2;
      g.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      g.rotation.z = a;
      sigil.add(g);
    }
    sigil.rotation.x = Math.PI / 2;
    scene.add(sigil);
    const chargeHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,110,40,0.9)', 'rgba(255,60,20,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    scene.add(chargeHalo);
    const shieldMat = new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.8, roughness: 0.3, emissive: '#ff7a3d', emissiveIntensity: 0.6, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const shield = new THREE.Mesh(new THREE.CircleGeometry(0.9, 6), shieldMat);
    shield.position.set(heroHome.x + 0.9, 1.4, heroHome.z + 0.2);
    shield.rotation.y = Math.PI / 2 - 0.4;
    scene.add(shield);
    const comboRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: '#7fe7ff', transparent: true, opacity: 0 }));
    comboRing.rotation.x = Math.PI / 2;
    comboRing.position.set(heroHome.x, 0.03, heroHome.z);
    scene.add(comboRing);

    const fxs: Fx[] = [];
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, still ? Math.min(ms, 150) : ms));
    let shake = 0;
    let swing = 0;
    let heroFlash = 0;
    let monFlash = 0;
    let monLunge = 0;
    let monKnock = 0;
    let monDying = 0;
    let heroDying = 0;
    let shieldT = 0;
    let curIntent: Intent = p0.intent;
    let comboLvl = Math.min(p0.combo, 6) / 6;

    const addFx = (obj: THREE.Object3D, life: number, step: Fx['step']) => {
      scene.add(obj);
      fxs.push({ obj, life, max: life, step });
    };
    const monCenter = () => mon.root.position.clone().add(new THREE.Vector3(0, mon.center * monScale, 0));
    const heroCenter = () => hero.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
    const floatText = (at: THREE.Vector3, text: string, color: string, size = 1) => {
      const s = textSprite(text, color, size);
      s.position.copy(at);
      addFx(s, 1.5, (o, k, dt) => {
        o.position.y += dt * 0.9;
        (o as THREE.Sprite).material.opacity = Math.min(1, k * 2);
      });
    };
    const burst = (at: THREE.Vector3, color: string, count = 50, speed = 3) => {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const vel: number[] = [];
      for (let i = 0; i < count; i++) {
        pos.set([at.x, at.y, at.z], i * 3);
        const v = new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.3 + Math.random()));
        vel.push(v.x, v.y + 1, v.z);
      }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      addFx(pts, 1.0, (o, k, dt) => {
        const a = (o as THREE.Points).geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < count; i++) {
          vel[i * 3 + 1] -= 4 * dt;
          a.setXYZ(i, a.getX(i) + vel[i * 3] * dt, a.getY(i) + vel[i * 3 + 1] * dt, a.getZ(i) + vel[i * 3 + 2] * dt);
        }
        a.needsUpdate = true;
        ((o as THREE.Points).material as THREE.PointsMaterial).opacity = k;
      });
    };
    const bolt = (from: THREE.Vector3, to: THREE.Vector3, color: string, dur: number, onHit: () => void, size = 0.18) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: 3 }));
      const lt = new THREE.PointLight(color, 6, 4, 2);
      m.add(lt);
      m.position.copy(from);
      let done = false;
      addFx(m, dur, (o, k) => {
        const u = 1 - k;
        o.position.lerpVectors(from, to, u);
        o.position.y += Math.sin(u * Math.PI) * 0.8;
        o.rotation.x += 0.2;
        if (k <= 0.02 && !done) {
          done = true;
          onHit();
        }
      });
    };

    let prev = { ...p0 };
    const update = (p: BattleSceneProps) => {
      const dMon = prev.monsterHp - p.monsterHp;
      let delay = 0;
      if (p.resultKey !== prev.resultKey) {
        if (dMon > 0) {
          delay = 900;
          swing = 1;
          const hit = () => {
            monFlash = 1;
            monKnock = 1;
            shake = p.critical ? 0.35 : 0.15;
            burst(monCenter(), p.critical ? '#ffd08a' : p.spell ? '#7fe7ff' : '#ffb27a', p.critical ? 110 : 60, p.critical ? 5 : 3.2);
            floatText(monCenter().add(new THREE.Vector3(0, 1.2, 0)), `${dMon}`, p.critical ? '#ffcf8a' : p.correct ? '#f4e6cf' : '#a8a39a', p.critical ? 1.4 : 1);
            if (p.critical) floatText(monCenter().add(new THREE.Vector3(0, 2.1, 0)), 'Critical', '#ff9a5a', 0.8);
            else if (!p.correct) floatText(monCenter().add(new THREE.Vector3(0, 2.0, 0)), 'Glancing', '#a8a39a', 0.7);
          };
          if (p.spell) {
            const from = hero.root.position.clone().add(new THREE.Vector3(0.1, 1.9, 0.6));
            later(250, () => bolt(from, monCenter(), '#7fe7ff', 0.45, hit, p.critical ? 0.26 : 0.18));
          } else later(380, hit);
        } else if (p.correct === false) {
          delay = 600;
          swing = 0.5;
          burst(hero.root.position.clone().add(new THREE.Vector3(0.5, 1.9, 0.4)), '#7a7670', 30, 1.2);
          floatText(heroCenter().add(new THREE.Vector3(0.3, 1.4, 0)), 'Fizzled', '#a8a39a', 0.8);
        }
      }
      if (p.enemyKey !== prev.enemyKey && p.enemyAction) {
        const ea = p.enemyAction;
        later(delay, () => {
          const hurt = () => {
            if (ea.damage > 0) {
              heroFlash = 1;
              shake = Math.max(shake, ea.intent === 'heavy' ? 0.45 : 0.18);
              burst(heroCenter(), ea.intent === 'hex' ? '#7fe7ff' : '#ff6a3a', 50, 2.6);
              floatText(heroCenter().add(new THREE.Vector3(0, 1.2, 0)), `${ea.damage}`, '#ff7a6a', ea.intent === 'heavy' ? 1.3 : 1);
            }
            if (ea.drained > 0) floatText(heroCenter().add(new THREE.Vector3(0.4, 1.9, 0)), `-${ea.drained} Aether`, '#7fe7ff', 0.7);
            if (ea.guarded) {
              shieldT = 1;
              floatText(heroCenter().add(new THREE.Vector3(-0.2, 2.3, 0)), 'Guarded', '#e7a96b', 0.75);
            }
          };
          if (ea.intent === 'strike' || ea.intent === 'heavy') {
            monLunge = 1;
            if (ea.guarded) shieldT = 1;
            later(300, hurt);
          } else if (ea.intent === 'hex') {
            bolt(monCenter(), heroCenter(), '#7fe7ff', 0.5, hurt, 0.16);
          } else if (ea.intent === 'mend') {
            burst(monCenter(), '#9dff8a', 70, 1.6);
            if (ea.healed > 0) floatText(monCenter().add(new THREE.Vector3(0, 1.4, 0)), `+${ea.healed}`, '#9dff8a', 0.9);
          } else if (ea.intent === 'charge') {
            burst(monCenter(), '#ff7a3d', 60, 1.2);
            shake = Math.max(shake, 0.08);
          }
        });
      }
      if (p.heroHp > prev.heroHp) {
        burst(heroCenter(), '#ffb27a', 40, 1.6);
        floatText(heroCenter().add(new THREE.Vector3(0, 1.4, 0)), `+${p.heroHp - prev.heroHp}`, '#ffb27a', 0.9);
      }
      if (p.heroMp > prev.heroMp + 0) {
        floatText(heroCenter().add(new THREE.Vector3(0.3, 1.8, 0)), `+${p.heroMp - prev.heroMp} Aether`, '#7fe7ff', 0.7);
      }
      if (p.phase === 'victory' && prev.phase !== 'victory') later(300, () => { monDying = 0.001; burst(monCenter(), '#ffcf8a', 160, 5); });
      if (p.phase === 'defeat' && prev.phase !== 'defeat') later(delay + 400, () => (heroDying = 0.001));
      if (p.phase === 'choose' && prev.phase === 'defeat') heroDying = 0;
      curIntent = p.intent;
      comboLvl = Math.min(p.combo, 6) / 6;
      prev = { ...p };
    };
    apiRef.current = { update };

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const ar = w / h;
      camBase.set(0, ar < 1 ? 3.2 : 2.6, ar < 0.8 ? 14.5 : ar < 1.3 ? 11.5 : 9.5);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const white = new THREE.Color('#ffffff');
    const red = new THREE.Color('#ff3a2a');
    const tellCol = new THREE.Color();
    const stop = startLoop((dt, t) => {
      const k = still ? 0 : 1;
      // Hero
      swing = Math.max(0, swing - dt * 1.8);
      const sw = Math.sin(Math.min(1, swing) * Math.PI);
      hero.root.position.set(heroHome.x + sw * 1.4 * k, 0, heroHome.z);
      animateHero(hero, t, still, sw, shieldT * 0.8);
      heroFlash = Math.max(0, heroFlash - dt * 3);
      hero.flashMats.forEach((m) => m.emissive.copy(red).multiplyScalar(heroFlash * 0.6));
      if (heroDying > 0) {
        heroDying = Math.min(1, heroDying + dt * 1.4);
        hero.body.rotation.x = -heroDying * 0.35;
        hero.body.position.y = -heroDying * 0.45;
      } else {
        hero.body.rotation.x = 0;
      }
      shieldT = Math.max(0, shieldT - dt * 1.2);
      shieldMat.opacity = Math.min(0.8, shieldT * 1.4);
      shield.scale.setScalar(0.8 + shieldT * 0.3);
      (comboRing.material as THREE.MeshBasicMaterial).opacity = comboLvl * (0.55 + 0.25 * Math.sin(t * 5) * k);
      comboRing.scale.setScalar(1 + comboLvl * 0.5);

      // Monster idle + tell
      mon.idle(t, k);
      monLunge = Math.max(0, monLunge - dt * 2.2);
      monKnock = Math.max(0, monKnock - dt * 3);
      const ml = Math.sin(monLunge * Math.PI);
      mon.root.position.x = monHome.x - ml * 2.4 * (still ? 0.4 : 1) + monKnock * 0.4;
      const pulse = 0.5 + 0.5 * Math.sin(t * (curIntent === 'heavy' ? 14 : 6));
      let sx = 1, sy = 1, lean = 0, rise = 0;
      if (curIntent === 'strike') lean = 0.08 + Math.sin(t * 3) * 0.04 * k;
      if (curIntent === 'charge') { sy = 0.9; sx = 1.06; lean = 0.12; }
      if (curIntent === 'heavy') { sy = 1.12; sx = 1.04; lean = -0.22; rise = 0.25; }
      if (curIntent === 'mend') { sy = 1 + Math.sin(t * 2) * 0.03 * k; }
      if (monLunge > 0) lean = 0.35 * ml;
      mon.body.scale.set(sx, sy, sx);
      mon.body.rotation.z = lean;
      mon.root.position.y = rise;
      if (curIntent === 'heavy' && !still) mon.root.position.z = monHome.z + Math.sin(t * 40) * 0.02;
      monFlash = Math.max(0, monFlash - dt * 3.5);
      tellCol.set(INTENT_COLOR[curIntent]);
      const tellAmt = curIntent === 'charge' ? 0.25 + pulse * 0.25 : curIntent === 'heavy' ? 0.45 + pulse * 0.35 : curIntent === 'mend' ? 0.15 + pulse * 0.1 : 0;
      mon.flashMats.forEach((m) => m.emissive.copy(tellCol).multiplyScalar(tellAmt).lerp(white, monFlash));
      intentLight.color.copy(tellCol);
      intentLight.intensity = (curIntent === 'strike' ? 0.5 : 3 + pulse * 4 * (still ? 0.5 : 1)) * (monDying ? 0 : 1);
      intentLight.position.copy(monCenter()).add(new THREE.Vector3(-0.8, 0.4, 1));
      sigilMat.opacity = curIntent === 'hex' && !monDying ? 0.9 : 0;
      sigilMat.emissive.set(curIntent === 'mend' ? '#9dff8a' : '#7fe7ff');
      if (curIntent === 'mend' && !monDying) sigilMat.opacity = 0.6;
      sigil.position.copy(monCenter());
      sigil.rotation.z = t * 0.8 * (k || 0.1);
      s2.rotation.z = -t * 1.6 * k;
      sigil.scale.setScalar(monScale * (1 + (curIntent === 'mend' ? Math.sin(t * 2) * 0.1 * k : 0)));
      const chargeOn = (curIntent === 'charge' || curIntent === 'heavy') && !monDying;
      chargeHalo.material.opacity = chargeOn ? (curIntent === 'heavy' ? 0.75 : 0.45) * (0.7 + 0.3 * pulse) : 0;
      chargeHalo.position.copy(monCenter()).add(new THREE.Vector3(0, 0.2, 0.6));
      chargeHalo.scale.setScalar((curIntent === 'heavy' ? 3.4 : 2.2) * (0.9 + 0.15 * pulse * k));
      if (monDying > 0) {
        monDying = Math.min(1, monDying + dt * 0.8);
        mon.root.scale.setScalar(monScale * (1 - monDying * 0.9));
        mon.root.position.y = -monDying * 0.6;
        mon.root.rotation.y += dt * 3 * k;
      }

      // FX
      for (let i = fxs.length - 1; i >= 0; i--) {
        const f = fxs[i];
        f.life -= dt;
        f.step(f.obj, Math.max(0, f.life / f.max), dt);
        if (f.life <= 0) {
          scene.remove(f.obj);
          f.obj.traverse((o) => {
            const mm = o as THREE.Mesh;
            mm.geometry?.dispose();
            const mat = mm.material as (THREE.Material & { map?: THREE.Texture | null }) | undefined;
            mat?.map?.dispose();
            mat?.dispose();
          });
          fxs.splice(i, 1);
        }
      }
      scene.traverse((o) => {
        if (o.name === 'fire') o.scale.set(1.1 + Math.sin(t * 9 + o.position.x) * 0.1 * k, 1.4 + Math.sin(t * 13) * 0.15 * k, 1);
      });
      brazierL.intensity = 13 + Math.sin(t * 8) * 2 * k;
      brazierR.intensity = 13 + Math.sin(t * 7 + 1) * 2 * k;
      astro.rings.forEach((r) => (r.rotation.y += r.userData.speed * dt * k));

      shake = Math.max(0, shake - dt * 1.1);
      const sh = still ? 0 : shake;
      camera.position.set(
        camBase.x + (Math.random() - 0.5) * sh + Math.sin(t * 0.2) * 0.3 * k,
        camBase.y + (Math.random() - 0.5) * sh,
        camBase.z,
      );
      camera.lookAt(look);
      renderer.render(scene, camera);
    });

    return () => {
      stop();
      timers.forEach(clearTimeout);
      ro.disconnect();
      apiRef.current = null;
      mistTex.dispose();
      disposeRenderer(renderer, scene, mount);
    };
    // Rebuilt only when the cast changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed, props.monster.id, gearKey]);

  useEffect(() => {
    apiRef.current?.update(props);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.monsterHp, props.heroHp, props.heroMp, props.phase, props.resultKey, props.enemyKey, props.intent, props.combo]);

  if (failed) {
    const m = props.monster;
    const tell = props.intent;
    return (
      <div className="absolute inset-0 overflow-hidden" role="img" aria-label={`${m.name}, preparing ${tell}`}>
        <img src={art('arena.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 grid place-items-center">
          <div
            className={`grid h-40 w-40 place-items-center rounded-full border ${tell === 'heavy' || tell === 'charge' ? 'pulse-ember' : ''}`}
            style={{ borderColor: INTENT_COLOR[tell], boxShadow: `0 0 60px -10px ${INTENT_COLOR[tell]}`, background: `radial-gradient(circle, ${m.color}55, transparent 70%)` }}
          >
            <span className="font-display text-xl text-vellum text-center px-4">{m.name}</span>
          </div>
        </div>
      </div>
    );
  }
  return <div ref={mountRef} className="absolute inset-0" data-testid="canvas-battle" />;
}
