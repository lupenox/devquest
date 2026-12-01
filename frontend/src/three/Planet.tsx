import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface PlanetMarker {
  id: string;
  color: string;
  lat: number;
  lon: number;
  locked: boolean;
}

interface Props {
  markers?: PlanetMarker[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
  /** Hero backdrop mode: no interaction, slow spin, bigger rings. */
  ambient?: boolean;
}

const toVec = (lat: number, lon: number, r: number) => {
  const phi = ((90 - lat) * Math.PI) / 180;
  const th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};

export default function Planet({ markers = [], selected = null, onSelect, className = '', ambient }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const selRef = useRef(selected);
  selRef.current = selected;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const markerKey = markers.map((m) => `${m.id}:${m.locked}`).join('|');

  useEffect(() => {
    const mount = mountRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.6, ambient ? 7.5 : 6.4);
    camera.lookAt(0, 0, 0);

    const world = new THREE.Group();
    world.rotation.z = 0.25;
    scene.add(world);

    const planetMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
        float n(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){ vec3 p = vP*1.6; float v = n(p)*0.6 + n(p*2.3)*0.3 + n(p*5.0)*0.1;
          vec3 sea = vec3(0.02,0.12,0.16); vec3 land = vec3(0.06,0.28,0.26); vec3 hi = vec3(0.85,0.62,0.2);
          vec3 col = mix(sea, land, smoothstep(0.45,0.55,v)); col = mix(col, hi, smoothstep(0.72,0.8,v)*0.6);
          vec2 g = abs(fract(vec2(atan(vP.z,vP.x)*6.0, vP.y*6.0))-0.5); float grid = smoothstep(0.48,0.5,max(g.x,g.y));
          col += vec3(0.1,0.9,0.8)*grid*0.18;
          float light = clamp(dot(vN, normalize(vec3(-0.6,0.5,0.8))),0.0,1.0)*0.9+0.15;
          float fres = pow(1.0-abs(vN.z),3.0);
          col = col*light + vec3(0.2,1.0,0.9)*fres*0.7 + vec3(0.9,0.15,0.2)*pow(1.0-abs(vN.z),6.0)*0.6;
          gl_FragColor = vec4(col,1.0);} `,
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2, 72, 72), planetMat);
    world.add(planet);

    const ringMat = new THREE.MeshBasicMaterial({ color: '#f4c045', transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.66, 128), ringMat);
    ring.rotation.x = Math.PI / 2.3;
    world.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.85, 3.3, 128), new THREE.MeshBasicMaterial({ color: '#c8202f', transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
    ring2.rotation.x = Math.PI / 2.3;
    world.add(ring2);

    // stars
    const sg = new THREE.BufferGeometry();
    const sp = new Float32Array(900);
    for (let i = 0; i < 300; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(20 + Math.random() * 20);
      sp.set([v.x, v.y, v.z], i * 3);
    }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff3c4', size: 0.12 }));
    scene.add(stars);

    const markerMeshes: { id: string; mesh: THREE.Mesh; beam: THREE.Mesh; locked: boolean }[] = [];
    for (const m of markers) {
      const pos = toVec(m.lat, m.lon, 2.02);
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: m.locked ? '#4b5257' : m.color }));
      mesh.position.copy(pos);
      mesh.userData.id = m.id;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.8, 8, 1, true), new THREE.MeshBasicMaterial({ color: m.locked ? '#4b5257' : m.color, transparent: true, opacity: 0.6 }));
      beam.position.copy(pos.clone().multiplyScalar(1.18));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
      world.add(mesh, beam);
      markerMeshes.push({ id: m.id, mesh, beam, locked: m.locked });
    }

    const resize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // drag to spin + click to select
    let dragging = false, lastX = 0, moved = 0, vel = ambient ? 0.08 : 0.15;
    let spin = 0;
    const ray = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; moved = 0; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      spin += dx * 0.008;
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (moved > 5 || !onSelectRef.current) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(markerMeshes.map((m) => m.mesh))[0];
      if (hit) onSelectRef.current(hit.object.userData.id as string);
    };
    if (!ambient) {
      renderer.domElement.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      renderer.domElement.style.cursor = 'grab';
    }

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      planetMat.uniforms.uTime.value = t;
      if (!dragging) spin += dt * vel;
      // ease toward selected marker
      const sel = markerMeshes.find((m) => m.id === selRef.current);
      if (sel && !dragging) {
        const target = -Math.atan2(sel.mesh.position.x, sel.mesh.position.z);
        let d = target - spin;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        spin += d * Math.min(1, dt * 3);
      }
      world.rotation.y = spin;
      ring.rotation.z = t * 0.05;
      stars.rotation.y = t * 0.005;
      markerMeshes.forEach((m, i) => {
        const s = m.id === selRef.current ? 1.8 + Math.sin(t * 6) * 0.2 : 1 + Math.sin(t * 3 + i) * 0.1;
        m.mesh.scale.setScalar(s);
        m.mesh.rotation.y = t * 2;
        (m.beam.material as THREE.MeshBasicMaterial).opacity = m.locked ? 0.2 : 0.4 + Math.sin(t * 4 + i) * 0.2;
      });
      vel = ambient ? 0.08 : 0.15;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose();
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey, ambient]);

  return <div ref={mountRef} className={className} data-testid="canvas-planet" />;
}
