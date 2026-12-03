import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import MODEL_B64 from './model.js';
import { CLIPS } from './animations.js';

{
  const stage = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe3ff, 40, 90);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(9, 6.5, 14);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.6, 0);
  controls.enableDamping = true;
  controls.minDistance = 6; controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.49;

  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x5d6b3a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(8, 16, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -4 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Studded baseplate texture
  const tc = document.createElement('canvas'); tc.width = tc.height = 128;
  const g = tc.getContext('2d');
  g.fillStyle = '#4f9d3a'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.arc(68, 68, 34, 0, 7); g.fill();
  g.fillStyle = '#5cae45'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(58, 58, 20, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(tc);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(120, 120);
  tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Load the Blender-exported character
  const bin = Uint8Array.from(atob(MODEL_B64), c => c.charCodeAt(0)).buffer;
  const actions = {};
  let current = null, character = null;
  const status = document.getElementById('status');

  new GLTFLoader().parse(bin, '', gltf => {
    character = gltf.scene;
    character.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(character);
    const m = new THREE.AnimationMixer(character);
    for (const [name, make] of Object.entries(CLIPS)) {
      actions[name] = m.clipAction(make());
    }
    state.mixer = m;
    play('idle', 0);
  }, err => { status.textContent = 'Model failed to load: ' + err.message; });

  const state = { mixer: null, speed: 1, spin: false, fade: 0.3, paused: false };
  const SCROLL = { walk: 4.5, run: 11 }; // ground speed in studs/s for locomotion clips

  function play(name, fade = state.fade) {
    const next = actions[name];
    if (!next || next === current) return;
    next.reset().setEffectiveWeight(1).play();
    if (current) current.crossFadeTo(next, fade, false);
    current = next;
    document.querySelectorAll('[data-clip]').forEach(b => b.setAttribute('aria-pressed', b.dataset.clip === name));
    status.textContent = `${name} · ${next.getClip().duration.toFixed(1)} s loop`;
  }

  // UI
  const clipRow = document.getElementById('clips');
  clipRow.innerHTML = Object.keys(CLIPS).map((n, i) =>
    `<button data-clip="${n}" aria-pressed="false"><kbd>${i + 1}</kbd>${n}</button>`).join('');
  clipRow.addEventListener('click', e => { const b = e.target.closest('[data-clip]'); if (b) play(b.dataset.clip); });
  const speed = document.getElementById('speed'), speedOut = document.getElementById('speedOut');
  speed.addEventListener('input', () => { state.speed = +speed.value; speedOut.textContent = state.speed.toFixed(2) + '×'; });
  const fade = document.getElementById('fade'), fadeOut = document.getElementById('fadeOut');
  fade.addEventListener('input', () => { state.fade = +fade.value; fadeOut.textContent = state.fade.toFixed(2) + ' s'; });
  const spinBtn = document.getElementById('spin');
  spinBtn.addEventListener('click', () => { state.spin = !state.spin; spinBtn.setAttribute('aria-pressed', state.spin); });
  const pauseBtn = document.getElementById('pause');
  const togglePause = () => { state.paused = !state.paused; pauseBtn.setAttribute('aria-pressed', state.paused); pauseBtn.textContent = state.paused ? 'Play' : 'Pause'; };
  pauseBtn.addEventListener('click', togglePause);
  document.getElementById('reset').addEventListener('click', () => { camera.position.set(9, 6.5, 14); controls.target.set(0, 2.6, 0); });
  addEventListener('keydown', e => {
    if (e.target.closest('input')) return;
    const names = Object.keys(CLIPS);
    if (/^[1-9]$/.test(e.key) && names[+e.key - 1]) play(names[+e.key - 1]);
    if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  });

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timer = new THREE.Timer();
  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = state.paused ? 0 : timer.getDelta() * state.speed;
    if (state.mixer) state.mixer.update(dt);
    // Treadmill: scroll the baseplate under locomotion clips so the character "travels"
    if (current && character) {
      const n = current.getClip().name;
      const v = (SCROLL[n] || 0) * current.getEffectiveWeight();
      tex.offset.y -= v * dt; // 1 texture tile = 1 stud; moves ground toward -Z (behind)
    }
    if (state.spin && character && !reduce) character.rotation.y += dt * 0.6;
    controls.update();
    renderer.render(scene, camera);
  });
  window.__bench = { play, actions, state }; // handy for scripted renders
}
