// Network globe for the hero. Source for js/globe.js (bundled and minified with esbuild,
// see README). Illustrative only: the nodes are example cloud regions, not live data.
import {
  Scene, PerspectiveCamera, WebGLRenderer, BufferGeometry, Float32BufferAttribute,
  Points, ShaderMaterial, Group, Vector3, QuadraticBezierCurve3, Line, LineBasicMaterial,
  Mesh, LineSegments, SphereGeometry, MeshBasicMaterial, AdditiveBlending, Color, BufferAttribute
} from 'three';

const container = document.querySelector('[data-globe]');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (container && webglOK()) init();

function latLng(lat, lng, r = 1) {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lng + 180) * Math.PI / 180;
  return new Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function init() {
  const ink = new Color(getComputedStyle(document.documentElement).getPropertyValue('--globe-dot').trim() || '#9a9aa6');
  const accent = new Color(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff5a45');

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 4.6);

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  container.appendChild(renderer.domElement);
  container.classList.add('is-live');

  // outer sways and follows the cursor; globe is fixed so Islamabad faces the viewer
  const outer = new Group();
  scene.add(outer);
  const globe = new Group();
  globe.rotation.set(0.1, 3.62, 0);
  outer.add(globe);

  // 1. A sphere of evenly spread dots (Fibonacci lattice); back dots fade out.
  const N = 5200;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    pos[i * 3] = Math.cos(t) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(t) * r;
    seed[i] = Math.random();
  }
  const dotGeo = new BufferGeometry();
  dotGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  dotGeo.setAttribute('seed', new Float32BufferAttribute(seed, 1));
  const dotMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: ink }, uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * position);
        float facing = clamp(dot(n, vec3(0.0, 0.0, 1.0)), -1.0, 1.0);
        vA = 0.55 * smoothstep(-0.2, 0.75, facing) * (0.7 + 0.3 * sin(uTime * 0.8 + seed * 6.283));
        gl_PointSize = (1.9 + 1.6 * smoothstep(0.0, 1.0, facing)) * uPx;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(uColor, vA * smoothstep(0.5, 0.1, d));
      }`
  });
  globe.add(new Points(dotGeo, dotMat));

  // 2. A faint solid core so the back of the globe reads as depth, not noise.
  globe.add(new Mesh(new SphereGeometry(0.985, 48, 48), new MeshBasicMaterial({ color: 0x0b0b0d })));

  // 3. Nodes: home (Islamabad) in the accent colour, example cloud regions in white.
  const home = { name: 'Islamabad', lat: 33.68, lng: 73.05 };
  const regions = [
    { lat: 50.11, lng: 8.68 },   // Frankfurt
    { lat: 60.17, lng: 24.94 },  // Helsinki
    { lat: 52.37, lng: 4.9 },    // Amsterdam
    { lat: 51.51, lng: -0.13 },  // London
    { lat: 40.71, lng: -74.0 },  // New York
    { lat: 43.65, lng: -79.38 }, // Toronto
    { lat: 1.35, lng: 103.82 },  // Singapore
    { lat: 12.97, lng: 77.59 },  // Bangalore
    { lat: 35.68, lng: 139.69 }, // Tokyo
    { lat: 25.2, lng: 55.27 },   // Dubai
    { lat: 37.77, lng: -122.42 },// San Francisco
    { lat: -23.55, lng: -46.63 },// Sao Paulo
    { lat: 6.52, lng: 3.38 },    // Lagos
    { lat: -26.2, lng: 28.05 },  // Johannesburg
    { lat: -33.87, lng: 151.21 },// Sydney
    { lat: 55.75, lng: 37.62 }   // Moscow
  ];
  const nodeGeo = new SphereGeometry(0.016, 12, 12);
  const homeV = latLng(home.lat, home.lng, 1.005);
  const homeMesh = new Mesh(new SphereGeometry(0.026, 16, 16), new MeshBasicMaterial({ color: accent }));
  homeMesh.position.copy(homeV);
  globe.add(homeMesh);
  const ring = new Mesh(new SphereGeometry(0.05, 20, 20), new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.25, blending: AdditiveBlending, depthWrite: false }));
  ring.position.copy(homeV);
  globe.add(ring);

  const nodeMat = new MeshBasicMaterial({ color: 0xf2f1ec });
  const regionV = regions.map((r) => {
    const v = latLng(r.lat, r.lng, 1.005);
    const m = new Mesh(nodeGeo, nodeMat); m.position.copy(v); globe.add(m);
    return v;
  });

  // 4. Arcs from home to every region, plus a few between regions, each with a travelling pulse.
  const pairs = regionV.map((v) => [homeV, v]);
  [[0, 4], [3, 5], [6, 8], [1, 2], [7, 6], [4, 11], [10, 4], [12, 13], [6, 14], [10, 11]].forEach(([a, b]) => pairs.push([regionV[a], regionV[b]]));
  const arcs = [];
  const pulseGeo = new SphereGeometry(0.012, 10, 10);
  pairs.forEach(([a, b], i) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const lift = 1 + a.distanceTo(b) * 0.2;
    mid.normalize().multiplyScalar(lift);
    const curve = new QuadraticBezierCurve3(a, mid, b);
    const pts = curve.getPoints(64);
    const g = new BufferGeometry().setFromPoints(pts);
    const fromHome = i < regionV.length;
    const line = new Line(g, new LineBasicMaterial({ color: fromHome ? accent : 0xf2f1ec, transparent: true, opacity: fromHome ? 0.55 : 0.2, depthWrite: false }));
    globe.add(line);
    const pulse = new Mesh(pulseGeo, new MeshBasicMaterial({ color: fromHome ? 0xffd2cc : 0xffffff, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    globe.add(pulse);
    arcs.push({ curve, pulse, speed: 0.12 + (i % 5) * 0.025, offset: (i * 0.137) % 1 });
  });

  // Country borders (Natural Earth, 110m), drawn just above the dots
  fetch(new URL('../assets/data/borders.json', import.meta.url))
    .then((r) => r.json())
    .then((lines) => {
      const seg = [];
      lines.forEach((l) => {
        for (let i = 0; i + 3 < l.length; i += 2) {
          const a = latLng(l[i + 1], l[i], 1.002), b = latLng(l[i + 3], l[i + 2], 1.002);
          seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      });
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(seg, 3));
      globe.add(new LineSegments(g, new LineBasicMaterial({ color: 0xd9d9e6, transparent: true, opacity: 0.5 })));
      if (!running) renderer.render(scene, camera);
    })
    .catch(() => {});

  // Label that follows the Islamabad marker
  const label = document.createElement('span');
  label.className = 'globe-label';
  label.textContent = 'Islamabad';
  container.appendChild(label);
  const tmp = new Vector3(), toCam = new Vector3();
  function placeLabel() {
    homeMesh.getWorldPosition(tmp);
    toCam.copy(camera.position).sub(tmp).normalize();
    const facing = tmp.clone().normalize().dot(toCam);
    tmp.project(camera);
    const px = (tmp.x + 1) / 2 * container.clientWidth, py = (1 - tmp.y) / 2 * container.clientHeight;
    const flip = container.getBoundingClientRect().left + px > document.documentElement.clientWidth - 130;
    label.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)' + (flip ? ' translateX(calc(-100% - 32px))' : '');
    label.style.opacity = facing > 0.25 ? '1' : '0';
  }

  // Sizing
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(container);

  // Pointer tilt (desktop) and scroll response
  let tx = 0, ty = 0, cx = 0, cy = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / window.innerWidth - 0.5) * 0.5;
    ty = (e.clientY / window.innerHeight - 0.5) * 0.35;
  }, { passive: true });

  // Run only while visible
  let visible = true, running = false, last = performance.now(), t = 0;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(container);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  function frame(now) {
    if (!visible || document.hidden || reduce.matches) { running = false; renderStill(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    outer.rotation.y = Math.sin(t * 0.12) * 0.55 + cx;
    outer.rotation.x = cy;
    dotMat.uniforms.uTime.value = t;
    arcs.forEach((a) => {
      const p = (t * a.speed + a.offset) % 1;
      a.pulse.position.copy(a.curve.getPoint(p));
      a.pulse.material.opacity = Math.sin(p * Math.PI);
    });
    const s = 1 + 0.6 * ((Math.sin(t * 2.2) + 1) / 2);
    ring.scale.setScalar(s); ring.material.opacity = 0.32 - (s - 1) * 0.45;
    renderer.render(scene, camera);
    placeLabel();
    requestAnimationFrame(frame);
  }
  function renderStill() {
    // Reduced motion or paused: one composed frame with home facing the viewer.
    if (!renderStill.done) {
      outer.rotation.set(0, 0, 0); arcs.forEach((a) => { a.pulse.position.copy(a.curve.getPoint(0.55)); a.pulse.material.opacity = 0.9; });
      renderStill.done = true;
    }
    renderer.render(scene, camera);
    placeLabel();
  }
  function start() {
    if (running || reduce.matches) { renderStill(); return; }
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }
  if (reduce.addEventListener) reduce.addEventListener('change', start);
  start();
}
