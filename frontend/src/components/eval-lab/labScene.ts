import * as T from "three";
import type { EvalSubTab } from "./evalLabConstants";

function createBubbleTexture(): T.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const fill = ctx.createRadialGradient(32, 32, 4, 32, 32, 29);
  fill.addColorStop(0.0, "rgba(255, 255, 255, 0.08)");
  fill.addColorStop(0.65, "rgba(182, 246, 255, 0.18)");
  fill.addColorStop(0.88, "rgba(230, 254, 255, 0.72)");
  fill.addColorStop(0.96, "rgba(255, 255, 255, 0.96)");
  fill.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(32, 32, 29, 0, Math.PI * 2);
  ctx.fill();

  const glint = ctx.createRadialGradient(21, 20, 0.5, 21, 20, 8);
  glint.addColorStop(0.0, "rgba(255, 255, 255, 0.98)");
  glint.addColorStop(0.5, "rgba(255, 255, 255, 0.45)");
  glint.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = glint;
  ctx.beginPath();
  ctx.arc(21, 20, 8, 0, Math.PI * 2);
  ctx.fill();

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function createLabScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new T.Scene();
  scene.fog = new T.FogExp2("#bfefff", 0.022);

  const camera = new T.PerspectiveCamera(34, 1, 0.1, 130);
  scene.add(new T.HemisphereLight(0xffffff, 0x6ce8ff, 2.2));
  const sunlight = new T.DirectionalLight(0xfffbe0, 2.4);
  sunlight.position.set(-7, 12, 8);
  scene.add(sunlight);
  const skyFill = new T.DirectionalLight(0x7beeff, 1.1);
  skyFill.position.set(8, 5, 6);
  scene.add(skyFill);

  const geometries: T.BufferGeometry[] = [];
  const materials: T.Material[] = [];
  const trackGeo = <G extends T.BufferGeometry>(g: G): G => {
    geometries.push(g);
    return g;
  };
  const trackMat = <M extends T.Material>(m: M): M => {
    materials.push(m);
    return m;
  };

  const sphere = trackGeo(new T.SphereGeometry(1, 36, 22));
  const box = trackGeo(new T.BoxGeometry());
  const disc = trackGeo(new T.CylinderGeometry(1, 1, 1, 48));
  const ringGeo = trackGeo(new T.TorusGeometry(1, 0.055, 10, 48));
  const octa = trackGeo(new T.OctahedronGeometry(1, 0));

  function shape(
    geometry: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    opacity = 1,
    rotY = 0
  ) {
    const material = trackMat(
      new T.MeshPhysicalMaterial({
        color,
        roughness: opacity < 1 ? 0.1 : 0.22,
        metalness: opacity < 1 ? 0.05 : 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      })
    );
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    if (rotY) mesh.rotation.y = rotY;
    scene.add(mesh);
    return mesh;
  }

  // Luminous Frutiger Aero crystal lagoon floor + distant sunlit meadow hills
  shape(box, "#22b8f0", 0, -1.55, -10, 140, 0.9, 110, 0.72);
  for (let i = 0; i < 12; i++) {
    const col = i % 3 === 0 ? "#6be84d" : i % 3 === 1 ? "#4ad164" : "#8df25c";
    shape(sphere, col, i * 7.5 - 42, -2.5, -18 - (i % 3) * 4.5, 9.5, 3.4 + (i % 3) * 1.4, 5.2);
  }

  // Three sleek floating Frutiger Aero glass platforms:
  // x = -7 (How It Works), x = 0 (Practice A/B), x = +7 (Prep My Repo)
  const floatingObjs: Array<{ mesh: T.Object3D; baseY: number; speed: number; phase: number; spin?: boolean }> = [];

  for (const x of [-7, 0, 7]) {
    // Sleek layered glass & white marble island pad
    shape(disc, "#2cc5eb", x, -0.78, 0, 3.15, 0.26, 2.45, 0.85);
    shape(disc, "#f2fdff", x, -0.58, 0, 3.22, 0.12, 2.52);
    // Illuminated cyan rim ring around each station pad
    const padRing = shape(ringGeo, "#9bf8ff", x, -0.52, 0, 2.85, 2.25, 1, 0.72);
    padRing.rotation.x = Math.PI / 2;

    // Glass pedestal column & translucent aero glass desk
    shape(disc, "#b8f5ff", x, -0.08, 0, 0.42, 0.92, 0.42, 0.78);
    shape(disc, "#e8fdff", x, 0.42, 0, 2.35, 0.11, 1.15, 0.72);
  }

  // Station 1 (x = -7): How It Works — Friendly floating guidebook & sunlit prism crystal
  shape(box, "#0ea5e9", -7.85, 0.62, 0.05, 1.25, 0.14, 0.88, 0.94, 0.12);
  shape(box, "#f4fcff", -7.85, 0.71, 0.05, 1.04, 0.05, 0.7, 1, 0.12);
  shape(box, "#22c55e", -6.15, 0.62, 0.05, 1.25, 0.14, 0.88, 0.94, -0.12);
  shape(box, "#f4fcff", -6.15, 0.71, 0.05, 1.04, 0.05, 0.7, 1, -0.12);
  const guidePrism = shape(octa, "#38e8ff", -7, 1.55, -0.05, 0.34, 0.48, 0.34, 0.88);
  const guideHalo = shape(ringGeo, "#ffffff", -7, 1.55, -0.05, 0.62, 0.62, 0.62, 0.72);
  guideHalo.rotation.x = Math.PI / 2.6;
  floatingObjs.push({ mesh: guidePrism, baseY: 1.55, speed: 1.5, phase: 0, spin: true });
  floatingObjs.push({ mesh: guideHalo, baseY: 1.55, speed: 1.5, phase: 0.4, spin: true });

  // Station 2 (x = 0): Practice A/B — Glowing curved-feel Model A (Sky Blue) vs Model B (Emerald) glass displays
  for (const side of [-1, 1]) {
    const cx = side * 1.12;
    const accent = side < 0 ? "#0284c7" : "#16a34a";
    const glow = side < 0 ? "#7de8ff" : "#9af79c";
    const yaw = -side * 0.18;
    // Translucent glass screen frame
    shape(box, accent, cx, 1.32, -0.1, 1.72, 1.18, 0.09, 0.86, yaw);
    shape(box, glow, cx, 1.93, -0.1, 1.72, 0.05, 0.11, 0.92, yaw);
    for (let row = 0; row < 4; row++) {
      const barW = 1.16 - (row % 2) * 0.24 - row * 0.06;
      shape(box, "#f2fdff", cx - side * 0.04, 1.62 - row * 0.2, -0.03, barW, 0.065, 0.03, 0.96, yaw);
    }
  }
  const vsOrb = shape(octa, "#fff394", 0, 1.35, 0.12, 0.2, 0.28, 0.2, 0.95);
  floatingObjs.push({ mesh: vsOrb, baseY: 1.35, speed: 1.8, phase: 1.1, spin: true });

  // Station 3 (x = +7): Prep My Repo — Stacked glowing repo layers & 6 radiant green pre-flight check crystals
  shape(box, "#0284c7", 6.35, 0.72, 0, 1.55, 0.2, 1.02, 0.88, 0.08);
  shape(box, "#22c55e", 6.45, 0.95, 0, 1.48, 0.18, 0.96, 0.9, 0.04);
  shape(box, "#f2fdff", 6.55, 1.16, 0, 1.42, 0.14, 0.92, 0.96, 0);
  for (let i = 0; i < 6; i++) {
    const col = i % 2 === 0 ? "#4ade80" : "#38bdf8";
    const gem = shape(sphere, col, 7.65 + (i % 2) * 0.42, 0.85 + Math.floor(i / 2) * 0.38, -0.1, 0.12, 0.12, 0.12, 0.92);
    floatingObjs.push({ mesh: gem, baseY: 0.85 + Math.floor(i / 2) * 0.38, speed: 1.6, phase: i * 0.65 });
  }

  // Glossy rising Frutiger Aero soap bubbles across the whole studio sky
  const bubbleTexture = createBubbleTexture();
  const bubbleCount = 54;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeed = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    bubblePos[i * 3] = ((i * 19.7) % 24) - 12;
    bubblePos[i * 3 + 1] = ((i * 7.3) % 4.5) - 0.5;
    bubblePos[i * 3 + 2] = -3.5 + ((i * 13.1) % 6.5);
    bubbleSpeed[i] = 0.22 + (i % 5) * 0.06;
  }
  const bubbleGeo = trackGeo(new T.BufferGeometry());
  bubbleGeo.setAttribute("position", new T.BufferAttribute(bubblePos, 3));
  const bubbleMat = trackMat(
    new T.PointsMaterial({
      color: 0xffffff,
      map: bubbleTexture ?? undefined,
      size: bubbleTexture ? 0.46 : 0.09,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      alphaTest: 0.02,
    })
  );
  const bubbles = new T.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let motionEnabled = true;
  let stationX = -7;
  let detailStep = 0;
  const fromPos = new T.Vector3(-5.2, 2.65, 7.2);
  const targetPos = new T.Vector3(-5.2, 2.65, 7.2);
  let transT = 1;
  camera.position.copy(targetPos);

  function renderFrame(dt: number) {
    if (motionEnabled) {
      elapsed += dt;
      for (const f of floatingObjs) {
        f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed + f.phase) * 0.07;
        if (f.spin) f.mesh.rotation.y += dt * 0.7;
      }
      const attr = bubbleGeo.getAttribute("position") as T.BufferAttribute;
      for (let i = 0; i < bubbleCount; i++) {
        let y = attr.getY(i) + bubbleSpeed[i] * dt;
        if (y > 4.2) y = -0.5;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }

    if (transT < 1) {
      transT = Math.min(1, transT + dt / 0.46);
      const ease = transT * transT * (3 - 2 * transT);
      camera.position.lerpVectors(fromPos, targetPos, ease);
    }

    camera.lookAt(camera.position.x - 1.35, 0.92, -0.2);
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    frame = 0;
    if (document.hidden) return;
    const dt = lastTime ? Math.min(0.05, Math.max(0, (now - lastTime) / 1000)) : 0.016;
    lastTime = now;
    renderFrame(dt);
    if (motionEnabled || transT < 1) {
      frame = requestAnimationFrame(loop);
    }
  }

  function schedule() {
    if (!frame && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderFrame(0);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  resize();

  return {
    move(tab: EvalSubTab, step: number, animate: boolean) {
      motionEnabled = animate;
      stationX = { playbook: -7, practice: 0, arena: 0, dryrun: 7 }[tab];
      detailStep = Math.min(step, 3);
      targetPos.set(stationX + 1.35, 2.55 - detailStep * 0.1, 7.1 - detailStep * 0.38);
      if (!animate) {
        transT = 1;
        camera.position.copy(targetPos);
        renderFrame(0);
        return;
      }
      fromPos.copy(camera.position);
      transT = 0;
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      bubbleTexture?.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
    },
  };
}
