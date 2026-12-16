/* SPDX-License-Identifier: MIT · Copyright (c) 2026 TaoDX · PeakMind web-design kit */
/* hero-3d.js: eine ruhige 3D-Szene als Hintergrund (Webdesign-Skill von PeakMind), three.js aus fx/three.
 *
 *   <div class="hero"> <canvas data-hero3d="particles" data-colors="#f4a261,#e76f51"></canvas> … Text … </div>
 *   <script type="module" src="fx/hero-3d.js"></script>
 *
 * Szenen: particles (schwebende Punkte), blob (weiche, atmende Form), waves (Wellenfeld aus Punkten),
 * rings (langsam drehende Ringe). data-colors: zwei bis drei Farben. data-intensity="0.5" (0.2 … 1) dämpft.
 *
 * Regeln, die das Skript selbst hält: ohne WebGL bekommt der Eltern-Block die Klasse "no-webgl" und die Leinwand
 * verschwindet (darunter muss ein Hintergrund in CSS liegen); mit „Bewegung reduzieren“ steht ein einziges Bild;
 * außerhalb des Bildschirms und in einem verdeckten Tab wird nicht gezeichnet; höchstens 1,5-fache Pixeldichte.
 */
import * as THREE from './three/three.module.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function colors(canvas) {
  const raw = (canvas.dataset.colors || '#8ecae6,#219ebc,#ffb703').split(',').map((c) => c.trim()).filter(Boolean);
  return raw.map((c) => new THREE.Color(c));
}

function particles(scene, palette, intensity) {
  const count = Math.round(1400 * intensity);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos.set([(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6], i * 3);
    const c = palette[i % palette.length];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return (t, pointer) => {
    points.rotation.y = t * 0.03 + pointer.x * 0.15;
    points.rotation.x = Math.sin(t * 0.1) * 0.05 + pointer.y * 0.08;
  };
}

function blob(scene, palette, intensity) {
  const geo = new THREE.IcosahedronGeometry(1.6, 24);
  const base = geo.attributes.position.array.slice();
  const mat = new THREE.MeshStandardMaterial({ color: palette[0], roughness: 0.35, metalness: 0.1 });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
  const a = new THREE.PointLight(palette[1] || palette[0], 40, 20); a.position.set(3, 2, 4); scene.add(a);
  const b = new THREE.PointLight(palette[2] || palette[0], 30, 20); b.position.set(-4, -2, 3); scene.add(b);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const amp = 0.18 * intensity;
  return (t, pointer) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i], y = base[i + 1], z = base[i + 2];
      const n = Math.sin(x * 1.7 + t * 0.9) * Math.sin(y * 1.9 + t * 0.7) * Math.sin(z * 1.5 + t * 0.8);
      const k = 1 + n * amp;
      p[i] = x * k; p[i + 1] = y * k; p[i + 2] = z * k;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    mesh.rotation.y = t * 0.15 + pointer.x * 0.3;
    mesh.rotation.x = pointer.y * 0.2;
  };
}

function waves(scene, palette, intensity) {
  const cols = 90, rows = 45;
  const pos = new Float32Array(cols * rows * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 0.045, color: palette[0], transparent: true, opacity: 0.9 });
  const pts = new THREE.Points(geo, mat);
  pts.rotation.x = -1.05;
  pts.position.y = -1.2;
  scene.add(pts);
  return (t) => {
    let k = 0;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = (i / cols - 0.5) * 16, y = (j / rows - 0.5) * 8;
        pos[k++] = x; pos[k++] = y;
        pos[k++] = (Math.sin(x * 0.6 + t * 0.8) + Math.cos(y * 0.8 + t * 0.6)) * 0.35 * intensity;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
}

function rings(scene, palette, intensity) {
  const group = new THREE.Group();
  palette.forEach((c, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2 + i * 0.55, 0.015 + 0.01 * intensity, 12, 160),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2.3 + i * 0.3;
    group.add(ring);
  });
  scene.add(group);
  return (t, pointer) => {
    group.children.forEach((r, i) => { r.rotation.z = t * (0.08 + i * 0.03); });
    group.rotation.y = pointer.x * 0.3;
    group.rotation.x = pointer.y * 0.2;
  };
}

const SCENES = { particles, blob, waves, rings };

function start(canvas) {
  const kind = SCENES[canvas.dataset.hero3d] ? canvas.dataset.hero3d : 'particles';
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    canvas.parentElement && canvas.parentElement.classList.add('no-webgl');
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 6;
  const intensity = Math.max(0.2, Math.min(1, parseFloat(canvas.dataset.intensity) || 1));
  const tick = SCENES[kind](scene, colors(canvas), intensity);
  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth, h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 600 ? 8 : 6;
    camera.updateProjectionMatrix();
    // setSize leert die Zeichenfläche: ohne laufende Animation (reduzierte Bewegung) sofort neu zeichnen
    if (!running) renderer.render(scene, camera);
  }
  let visible = true, running = false;
  resize();
  new ResizeObserver(resize).observe(canvas);

  const clock = new THREE.Clock();
  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    tick(clock.getElapsedTime(), pointer);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function go() { if (!running && !reduced) { running = true; requestAnimationFrame(frame); } }
  tick(0, pointer);
  renderer.render(scene, camera);
  if (reduced) return;
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  go();
}

document.querySelectorAll('canvas[data-hero3d]').forEach(start);
