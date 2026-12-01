import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Appearance, GearSlot } from '@/game/types';
import { getItem } from '@/game/data';
import { buildHero, animateHero, type HeroRig } from './heroModel';
import { disposeObject, disposeRenderer, hasWebGL, makeRenderer, prefersReducedMotion, radialTexture, startLoop } from './util';

const art = (p: string) => `${import.meta.env.BASE_URL}art/${p}`;

export interface HeroPreviewProps {
  appearance: Appearance;
  equipment: Record<GearSlot, string>;
  className?: string;
  /** Camera framing. */
  framing?: 'full' | 'bust';
  label?: string;
}

export default function HeroPreview({ appearance, equipment, className = '', framing = 'full', label }: HeroPreviewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const apiRef = useRef<{ setHero: (a: Appearance, e: Record<GearSlot, string>) => void } | null>(null);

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
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#0a0e14', 0.05);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

    scene.add(new THREE.HemisphereLight('#6f93a8', '#2a160c', 0.4));
    const key = new THREE.DirectionalLight('#ffd2a8', 2.4);
    key.position.set(2.2, 3.5, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 10;
    scene.add(key);
    const rim = new THREE.DirectionalLight('#7fe7ff', 3.2);
    rim.position.set(-2.5, 2.6, -2.6);
    scene.add(rim);
    const face = new THREE.SpotLight('#ffe0c0', 6, 6, 0.35, 0.6, 1.5);
    face.position.set(0.8, 2.4, 2.4);
    face.target.position.set(0, 1.85, 0);
    scene.add(face, face.target);
    const ember = new THREE.PointLight('#ff7a3d', 5, 5, 2);
    ember.position.set(1.4, 0.4, 1.2);
    scene.add(ember);

    // Plinth: obsidian disc with copper inlay
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.12, 48), new THREE.MeshPhysicalMaterial({ color: '#0d0f14', roughness: 0.18, metalness: 0.4, clearcoat: 1 }));
    plinth.position.y = -0.06;
    plinth.receiveShadow = true;
    scene.add(plinth);
    const inlay = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.01, 6, 64), new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 0.9, roughness: 0.3, emissive: '#5a2a10', emissiveIntensity: 0.6 }));
    inlay.rotation.x = Math.PI / 2;
    inlay.position.y = 0.002;
    scene.add(inlay);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,140,70,0.5)', 'rgba(255,120,60,0)'), depthWrite: false, transparent: true }));
    halo.scale.set(3.2, 3.2, 1);
    halo.position.set(0, 1.1, -1.2);
    scene.add(halo);

    let rig: HeroRig | null = null;
    const holder = new THREE.Group();
    scene.add(holder);
    const setHero = (a: Appearance, e: Record<GearSlot, string>) => {
      if (rig) {
        holder.remove(rig.root);
        disposeObject(rig.root);
      }
      rig = buildHero(a, { weapon: getItem(e.weapon), armor: getItem(e.armor), relic: getItem(e.relic) });
      holder.add(rig.root);
    };
    apiRef.current = { setHero };
    setHero(appearance, equipment);

    // Drag to turn
    let yaw = -0.55;
    let target = -0.55;
    let dragging = false;
    let lastX = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      target += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const up = () => (dragging = false);
    const el = renderer.domElement;
    el.style.touchAction = 'pan-y';
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      if (framing === 'bust') {
        const d = Math.max(0.9 / (2 * tan), 0.8 / (2 * tan * camera.aspect));
        camera.position.set(0.35, 1.8, d);
        camera.lookAt(0, 1.65, 0);
      } else {
        // Feet at 0, staff and glaive tips near 2.7. Fill 78% so the weapon stays inside the stage.
        const d = Math.max(2.7 / 0.78 / (2 * tan), 1.55 / (2 * tan * camera.aspect));
        camera.position.set(0.4, 1.45, d);
        camera.lookAt(0, 1.22, 0);
      }
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const stop = startLoop((dt, t) => {
      if (!dragging && !still) target += dt * 0.12;
      yaw += (target - yaw) * Math.min(1, dt * 6);
      holder.rotation.y = yaw;
      if (rig) animateHero(rig, t, still);
      ember.intensity = still ? 5 : 4.5 + Math.sin(t * 7) * 0.4 + Math.sin(t * 13) * 0.3;
      renderer.render(scene, camera);
    });

    return () => {
      stop();
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      apiRef.current = null;
      disposeRenderer(renderer, scene, mount);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed, framing]);

  const key = JSON.stringify([appearance, equipment]);
  useEffect(() => {
    apiRef.current?.setHero(appearance, equipment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (failed) {
    return (
      <div className={`${className.includes("absolute") ? "" : "relative "}overflow-hidden ${className}`} role="img" aria-label={label ?? 'Hero portrait'}>
        <img src={art('wanderer.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 40%, ${appearance.cloak}cc)` }} />
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          {[appearance.skin, appearance.hairColor, appearance.glow, appearance.cloak].map((c, i) => (
            <span key={i} className="h-3 w-3 rounded-full border border-black/50" style={{ background: c }} />
          ))}
        </div>
      </div>
    );
  }
  return <div ref={mountRef} className={`${className.includes("absolute") ? "" : "relative "}${className}`} role="img" aria-label={label ?? 'Live 3D hero preview. Drag to turn.'} data-testid="canvas-hero" />;
}
