// "Pineapple pizza" 4-second short: suburban street chase, 4 shots, one-word captions.
// Deterministic: window.renderAt(t) draws the frame for time t (seconds).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import ASSETS_B64 from './assets_model.js';
import { CLIPS, makeClip } from './animations.js';

{
const W = 1080, H = 1920, FPS = 30, DURATION = 4;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);

// ------------------------------------------------------------ utilities
let seed = 1337;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const range = (a, b) => a + rnd() * (b - a);
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const D2R = THREE.MathUtils.DEG2RAD;

// ------------------------------------------------------------ renderer + post
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W * SCALE, H * SCALE, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.3, 900);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

// sky gradient (screen space) + fog that matches the horizon
{
  const c = document.createElement('canvas'); c.width = 8; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#1560d8'); gr.addColorStop(0.45, '#3f8eed'); gr.addColorStop(0.8, '#8cc6f7'); gr.addColorStop(1, '#d4ecff');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
}
scene.fog = new THREE.Fog(0xbfdffb, 150, 520);

scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x7a9a55, 1.25));
const sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 6; sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
const SUN_DIR = new THREE.Vector3(-0.55, 1, 0.45).normalize();
scene.add(sun, sun.target);

const rt = new THREE.WebGLRenderTarget(W * SCALE, H * SCALE, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1);
composer.setSize(W * SCALE, H * SCALE);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W * SCALE, H * SCALE);
gtao.output = GTAOPass.OUTPUT.Default;
gtao.blendIntensity = 0.85;
gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
composer.addPass(gtao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * SCALE, H * SCALE), 0.1, 0.4, 0.98));
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, vig: { value: 0.28 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig;varying vec2 vUv;
    void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));
    c.rgb=mix(vec3(l),c.rgb,sat);vec2 d=vUv-.5;d.x*=.75;c.rgb*=1.-vig*smoothstep(.25,.85,length(d)*1.4);gl_FragColor=c;}`,
});
composer.addPass(grade);

// ------------------------------------------------------------ materials
const matCache = new Map();
function mat(slot, hex, extra = {}) {
  const key = slot + hex + JSON.stringify(extra);
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0, ...extra });
    if (slot === 'Window') Object.assign(m, { roughness: 0.12, metalness: 0.2, envMapIntensity: 2.5 });
    if (slot === 'Lamp') Object.assign(m, { emissive: new THREE.Color('#fff2c0'), emissiveIntensity: 0.6 });
    if (slot === 'Cloud') Object.assign(m, { roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
    matCache.set(key, m);
  }
  return matCache.get(key);
}

// ------------------------------------------------------------ faces (drawn decals)
function faceTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.lineCap = 'round'; g.lineJoin = 'round';
  const ink = '#16161c';
  const eye = (x, y, rx, ry) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.26, 0, 0, 7); g.fill(); };
  const brow = (x1, y1, x2, y2, w = 20) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const mouthOpen = (pts, teeth) => {
    g.fillStyle = '#3a1418'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    if (teeth) { g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(150, teeth, 220, 22); g.restore(); }
    g.strokeStyle = ink; g.lineWidth = 9; g.stroke();
  };
  if (kind === 'neutral') {
    eye(200, 230, 20, 34); eye(312, 230, 20, 34);
    g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.arc(256, 300, 46, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
  } else if (kind === 'scared') {
    for (const x of [196, 316]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 236, 40, 48, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 8; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + 4, 242, 15, 0, 7); g.fill(); }
    brow(160, 168, 222, 150, 15); brow(352, 168, 290, 150, 15);
    mouthOpen([[206, 340], [232, 322], [256, 336], [280, 322], [306, 340], [296, 372], [256, 382], [216, 372]]);
    g.fillStyle = 'rgba(120,200,255,.9)'; g.beginPath(); g.ellipse(376, 190, 13, 20, 0.2, 0, 7); g.fill(); // sweat drop
  } else if (kind === 'scream') {
    for (const x of [196, 316]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 220, 42, 50, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 8; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x, 222, 11, 0, 7); g.fill(); }
    brow(158, 150, 226, 132, 15); brow(354, 150, 286, 132, 15);
    mouthOpen([[200, 300], [312, 300], [322, 350], [300, 405], [256, 418], [212, 405], [190, 350]], 298);
    g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(256, 392, 34, 16, 0, 0, 7); g.fill();
  } else if (kind === 'angry' || kind === 'shout') {
    eye(200, 242, 19, 28); eye(312, 242, 19, 28);
    brow(160, 186, 236, 216, 22); brow(352, 186, 276, 216, 22);
    if (kind === 'shout') mouthOpen([[206, 312], [306, 312], [318, 340], [296, 372], [216, 372], [194, 340]], 306);
    else { g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.arc(256, 350, 44, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const FACES = Object.fromEntries(['neutral', 'scared', 'scream', 'angry', 'shout'].map(k =>
  [k, new THREE.MeshStandardMaterial({ map: faceTexture(k), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })]));

// ------------------------------------------------------------ asset kit
function bake(obj) {
  // Merge all meshes under obj into one geometry per material slot (relative to obj).
  obj.updateMatrixWorld(true);
  const inv = obj.matrixWorld.clone().invert(), by = {};
  obj.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (g.index) g = g.toNonIndexed();
    (by[o.material.name] ||= []).push(g);
  });
  return Object.fromEntries(Object.entries(by).map(([k, gs]) => [k, mergeGeometries(gs)]));
}

// Instanced placement: items = [{pos, rotY, scale, colors:{slot:hex}}]
function scatter(baked, defaults, items, { cast = true, receive = true } = {}) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
  for (const [slot, geo] of Object.entries(baked)) {
    const im = new THREE.InstancedMesh(geo, mat(slot === 'Window' || slot === 'Lamp' || slot === 'Cloud' ? slot : 'inst', '#ffffff'), items.length);
    items.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY || 0);
      const sc = it.scale || 1; s.set(sc, sc, sc);
      im.setMatrixAt(i, m4.compose(it.pos, q, s));
      im.setColorAt(i, col.set((it.colors && it.colors[slot]) || defaults[slot] || '#ffffff'));
    });
    im.castShadow = cast; im.receiveShadow = receive;
    im.frustumCulled = false;
    scene.add(im);
  }
}

const DEF = {
  Wall: '#9FC7B5', Trim: '#FFFFFF', Roof: '#5B6170', Window: '#a9d8f5', Door: '#B5533C', Foundation: '#8E8A84',
  Porch: '#CDBBA0', Metal: '#3A3D44', Trunk: '#7A5233', Leaves: '#5DB648', PineLeaves: '#2F7A45', Bush: '#4FA43F',
  CarBody: '#E24A3B', Tyre: '#1E1F24', Hub: '#C8CCD2', Lamp: '#FFF4C8', Brick: '#A9553F', Cloud: '#FFFFFF',
  Mailbox: '#3E4C66', Flag: '#E53B2F', Cheese: '#FFC93C', Crust: '#D98E3A', Pepperoni: '#C9372C',
};

// ------------------------------------------------------------ characters
let kit;
const chars = [];
function makeChar(o) {
  const c = kit.Character.clone(true);
  c.name = 'Root';
  const slots = { Skin: o.skin, Shirt: o.shirt, ArmLower: o.sleeves ? o.shirt : o.skin, Pants: o.pants, Shoes: o.shoes || '#2a2a30' };
  c.traverse(m => { if (m.isMesh) { m.material = mat('c', slots[m.material.name] || '#ff00ff'); m.castShadow = m.receiveShadow = true; } });
  const head = c.getObjectByName('Head');
  if (o.hair) {
    const a = kit.acc[o.hair].clone(true);
    a.position.set(0, 0, 0);
    a.traverse(m => { if (m.isMesh) { m.material = mat('c', m.material.name === 'HatBand' ? (o.band || '#ffffff') : o.hairColor); m.castShadow = m.receiveShadow = true; } });
    head.add(a);
  }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), FACES[o.face || 'neutral']);
  face.position.set(0, 0.68, 0.656);
  head.add(face);
  const holder = new THREE.Group();
  holder.add(c);
  holder.scale.setScalar(o.scale || 1);
  scene.add(holder);
  const mixer = new THREE.AnimationMixer(c);
  const action = mixer.clipAction(o.clip); action.play();
  action.timeScale = o.rate || 1;
  const ch = { holder, root: c, head, face, mixer, phase: o.phase || 0, torso: c.getObjectByName('Torso'), opts: o };
  chars.push(ch);
  return ch;
}

const RUN = CLIPS.run();
const MOB = makeClip('mobRun', 0.6, [
  { t: 0,    LeftArm: [-150, 0, 18], RightArm: [-105, 0, -22], LeftLeg: [-55, 0, 0], RightLeg: [50, 0, 0], Torso: [10, 6, 0], Head: [-6, 0, 0], pos: [0, 0, 0] },
  { t: 0.15, LeftArm: [-125, 0, 22], RightArm: [-130, 0, -22], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], Torso: [10, 0, 0], Head: [-6, 0, 0], pos: [0, 0.32, 0] },
  { t: 0.3,  LeftArm: [-105, 0, 22], RightArm: [-150, 0, -18], LeftLeg: [50, 0, 0], RightLeg: [-55, 0, 0], Torso: [10, -6, 0], Head: [-6, 0, 0], pos: [0, 0, 0] },
  { t: 0.45, LeftArm: [-130, 0, 22], RightArm: [-125, 0, -22], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], Torso: [10, 0, 0], Head: [-6, 0, 0], pos: [0, 0.32, 0] },
  { t: 0.6,  LeftArm: [-150, 0, 18], RightArm: [-105, 0, -22], LeftLeg: [-55, 0, 0], RightLeg: [50, 0, 0], Torso: [10, 6, 0], Head: [-6, 0, 0], pos: [0, 0, 0] },
]);

const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#2E2E36', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F', '#D9D4CC'];
const HAIRS = ['Short', 'Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob'];

// ------------------------------------------------------------ world
const SPEED = 11, START_Z = -34;
const heroZ = t => START_Z + SPEED * t;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  if (repeat) t.repeat.set(...repeat);
  return t;
}
const speckle = (g, w, h, n, colors, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colors); g.fillRect(rnd() * w, rnd() * h, size, size); } };

function buildWorld() {
  const Z0 = -420, Z1 = 160, LEN = Z1 - Z0, ZM = (Z0 + Z1) / 2;
  // grass
  const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#58ab3f', '#6cc24f', '#5fb444', '#72c957'], 3); }, [120, 140]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(700, LEN + 200), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.z = ZM; grass.receiveShadow = true; scene.add(grass);
  // road (14 wide), texture tile = 14 x 28 units
  const roadT = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#4b4e56'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#43464d', '#555860', '#3f4249', '#5c5f67'], 2);
    g.fillStyle = '#f3f3ee'; g.fillRect(w / 2 - 4, 0, 8, h * 0.42);            // centre dash
    g.fillRect(14, 0, 6, h); g.fillRect(w - 20, 0, 6, h);                      // edge lines
  }, [1, LEN / 28]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, LEN), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.92 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, ZM); road.receiveShadow = true; scene.add(road);
  // curbs + sidewalks
  const walkT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dcdee3'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ['#d2d5da', '#e4e6ea', '#cfd2d8'], 2);
    g.fillStyle = '#b9bcc3'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 3, h);
  }, [2, LEN / 4]);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, LEN), mat('curb', '#c4c7cd'));
    curb.position.set(s * 7.25, 0.18, ZM); curb.castShadow = curb.receiveShadow = true; scene.add(curb);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, LEN), [0, 0, new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.9 }), 0, 0, 0].map(m => m || mat('curb', '#c9ccd2')));
    walk.position.set(s * 9.5, 0.15, ZM); walk.receiveShadow = true; scene.add(walk);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, LEN), mat('strip', '#5aa843'));
    strip.position.set(s * 12.1, 0.1, ZM); strip.receiveShadow = true; scene.add(strip);
  }

  // houses, both sides
  const WALLS = ['#A8D5C2', '#F4DFA0', '#C9B8E8', '#A9CBEF', '#F4B9B2', '#CFE3A8', '#F2CFA0', '#E8E8E0', '#B7D8E8'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], bushes = [], lamps = [], mail = [], cars = [], pines = [];
  for (const s of [-1, 1]) {
    for (let z = Z0 + 20, i = 0; z < Z1 - 10; z += range(17, 21), i++) {
      const it = { pos: new THREE.Vector3(s * range(24.5, 26), 0, z), rotY: -s * Math.PI / 2,
        colors: { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS), Brick: '#A9553F' } };
      (rnd() < 0.55 ? hA : hB).push(it);
      if (rnd() < 0.8) trees.push({ pos: new THREE.Vector3(s * range(14.5, 17), 0, z + range(7, 9.5)), rotY: range(0, 6), scale: range(0.95, 1.35) });
      bushes.push({ pos: new THREE.Vector3(s * 19.6, 0, z + range(-3.5, -1)), rotY: range(0, 6), scale: range(0.8, 1.1) });
      bushes.push({ pos: new THREE.Vector3(s * 19.6, 0, z + range(1.5, 4)), rotY: range(0, 6), scale: range(0.7, 1.0) });
      if (rnd() < 0.5) mail.push({ pos: new THREE.Vector3(s * 12.2, 0.2, z - 5.5), rotY: -s * Math.PI / 2 });
    }
    for (let z = Z0; z < Z1; z += 26) lamps.push({ pos: new THREE.Vector3(s * 11.9, 0.3, z), rotY: s * Math.PI / 2 });
    for (let i = 0; i < 160; i++) pines.push({ pos: new THREE.Vector3(s * range(36, 110), 0, range(Z0, Z1)), rotY: range(0, 6), scale: range(1.6, 2.8) });
  }
  // pines closing off the far end and the near end
  for (let i = 0; i < 90; i++) pines.push({ pos: new THREE.Vector3(range(-110, 110), 0, range(Z0 - 60, Z0 - 5)), rotY: range(0, 6), scale: range(1.8, 3.2) });
  // parked cars along the curb (kept away from the crowd's path in the shots)
  const CARS = ['#E24A3B', '#F2B632', '#3D7BF0', '#EEEEEE', '#2E2E36', '#47B26B'];
  for (const [x, z] of [[-5.2, -140], [5.2, -95], [-5.2, -60], [5.2, 40], [-5.2, 85], [5.2, -200], [-5.2, -250]])
    cars.push({ pos: new THREE.Vector3(x, 0, z), rotY: x > 0 ? 0 : Math.PI, colors: { CarBody: pick(CARS) } });

  scatter(kit.House_A, DEF, hA); scatter(kit.House_B, DEF, hB);
  scatter(kit.Tree, DEF, trees); scatter(kit.Bush, DEF, bushes); scatter(kit.Lamp, DEF, lamps);
  scatter(kit.Mailbox, DEF, mail); scatter(kit.Car, DEF, cars); scatter(kit.Pine, DEF, pines);
  const clouds = [];
  for (let i = 0; i < 14; i++) clouds.push({ pos: new THREE.Vector3(range(-160, 160), range(55, 95), range(Z0 - 40, Z1 + 40)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, DEF, clouds, { cast: false, receive: false });
  // hills on the horizon
  for (const [x, z, r] of [[-60, Z0 - 90, 90], [70, Z0 - 110, 110], [0, Z0 - 140, 120]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a'));
    hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill);
  }
}

// ------------------------------------------------------------ cast
let hero, pizza;
const mob = [];
function buildCast() {
  hero = makeChar({ skin: '#C68A55', shirt: '#FF8A1F', sleeves: true, pants: '#2F3E55', shoes: '#F4F4F4',
    hair: 'Spiky', hairColor: '#1C1A22', face: 'scared', clip: RUN, rate: 1.0 });
  // pizza slice in the right hand
  pizza = new THREE.Group();
  for (const [slot, geo] of Object.entries(kit.Pizza)) { const m = new THREE.Mesh(geo, mat('c', DEF[slot])); m.castShadow = true; pizza.add(m); }
  pizza.position.set(0, -2.0, 0.25); pizza.rotation.set(0.25, Math.PI, 0); pizza.scale.setScalar(0.85);
  hero.root.getObjectByName('RightArm').add(pizza);

  // front row: named "types" so the close-up reads well
  const front = [
    { x: -3.4, dz: 0, o: { skin: '#F2C49B', shirt: '#FFFFFF', sleeves: true, pants: '#3B3B44', hair: 'ChefHat', hairColor: '#FFFFFF', band: '#FFFFFF', face: 'shout' } },
    { x: 1.0, dz: -0.6, o: { skin: '#F6D2B0', shirt: '#E889B5', sleeves: true, pants: '#6B4E8A', hair: 'Bun', hairColor: '#D9D4CC', face: 'shout' } },
    { x: 4.4, dz: 0.3, o: { skin: '#8D5A34', shirt: '#3D7BF0', pants: '#2E3A5C', hair: 'Cap', hairColor: '#E5533D', band: '#E5533D', face: 'angry' } },
    { x: -5.6, dz: -0.8, o: { skin: '#D9A066', shirt: '#47B26B', pants: '#5A4636', hair: 'Beanie', hairColor: '#F2B632', band: '#F2B632', face: 'shout' } },
  ];
  for (const f of front) mob.push({ ...makeChar({ ...f.o, shoes: '#2a2a30', clip: MOB, rate: range(0.95, 1.05), phase: range(0, 0.6) }), x: f.x, dz: -5.5 + f.dz, w: range(0, 6) });
  const cols = [-6.6, -3.4, -0.2, 3.0, 6.2];
  for (let r = 0; r < 9; r++) for (let ci = 0; ci < cols.length; ci++) {
    if (rnd() < 0.08) continue;
    const hair = pick(HAIRS);
    const o = { skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.35, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']),
      hair, hairColor: pick(HAIRC), band: pick(SHIRTS), face: pick(['angry', 'shout', 'shout']),
      clip: rnd() < 0.7 ? MOB : RUN, rate: range(0.92, 1.08), phase: range(0, 0.6), scale: range(0.97, 1.03) };
    mob.push({ ...makeChar(o), x: cols[ci] + range(-0.7, 0.7) + (r % 2) * 1.4, dz: -8.6 - r * 2.7 + range(-0.5, 0.5), w: range(0, 6) });
  }
}

// ------------------------------------------------------------ captions
const capEl = document.getElementById('cap');
const WORDS = [
  [0.00, 0.40, 'me'], [0.40, 0.80, 'after'], [0.80, 1.25, 'saying'], [1.25, 1.85, 'pineapple'],
  [1.85, 2.25, 'belongs'], [2.25, 2.60, 'on'], [2.60, 3.10, 'pizza', 'hot'], [3.50, 4.10, 'RUN!', 'hot big'],
];
function caption(t) {
  const w = WORDS.find(([a, b]) => t >= a && t < b);
  if (!w) { capEl.textContent = ''; return; }
  capEl.textContent = w[2];
  capEl.className = w[3] || '';
  const k = clamp01((t - w[0]) / 0.09);
  capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, ease(k))})`;
}

// ------------------------------------------------------------ shots
const tmpV = new THREE.Vector3();
const shake = (t, amp) => new THREE.Vector3(Math.sin(t * 37.1) * amp, Math.sin(t * 29.3 + 1) * amp, Math.sin(t * 23.7 + 2) * amp * 0.5);
function shot(t) {
  const hz = heroZ(t);
  let pos, look, fov = 40;
  if (t < 1.25) {                                // 1: high tracking shot down the street
    const u = t / 1.25;
    pos = new THREE.Vector3(lerp(-1.5, 1.0, u), lerp(16, 14, u), hz + lerp(27, 24, u));
    look = new THREE.Vector3(0, 2.5, hz - 14);
    fov = 50;
  } else if (t < 2.25) {                         // 2: low front tracking on the hero
    const u = (t - 1.25) / 1.0;
    pos = new THREE.Vector3(lerp(2.2, 1.4, u), 3.0, hz + lerp(15.5, 14, u)).add(shake(t, 0.05));
    look = new THREE.Vector3(0.2, 3.7, hz - 4);
    fov = 36;
  } else if (t < 3.1) {                          // 3: the angry front row
    const u = (t - 2.25) / 0.85, fz = hz - 5.5;
    pos = new THREE.Vector3(lerp(1.4, 0.8, u), 4.9, fz + lerp(11.5, 10, u)).add(shake(t, 0.05));
    look = new THREE.Vector3(-0.6, 4.3, fz - 2);
    fov = 38;
  } else {                                       // 4: hero close-up, look back, scream
    const u = (t - 3.1) / 0.9;
    const punch = t > 3.5 ? ease((t - 3.5) / 0.12) : 0;
    pos = new THREE.Vector3(lerp(-3.4, -2.9, u) + punch * 0.9, 5.1, hz + lerp(5.4, 4.9, u) - punch * 0.6).add(shake(t, t > 3.5 ? 0.08 : 0.03));
    look = new THREE.Vector3(-0.2, 4.6, hz + 0.4);
    fov = 44;
  }
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  // sun + shadow box follow the action
  const span = t < 1.25 ? 55 : 24;
  sun.target.position.set(0, 0, hz - 6);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 120);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 300 });
  sun.shadow.camera.updateProjectionMatrix();
  return { hz };
}

// ------------------------------------------------------------ frame
const qYaw = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
function renderAt(t) {
  const { hz } = shot(t);
  // hero
  hero.holder.position.set(0, 0, hz);
  hero.mixer.setTime(t + hero.phase);
  hero.holder.visible = !(t >= 2.25 && t < 3.1);  // cheat: hero is just out of frame for the crowd shot
  let face = 'scared', yaw = 0;
  if (t >= 3.1 && t < 3.5) { yaw = -75 * ease((t - 3.1) / 0.14); }
  if (t >= 3.5) { yaw = -75 * (1 - ease((t - 3.5) / 0.1)); face = 'scream'; }
  hero.head.quaternion.premultiply(qYaw.setFromAxisAngle(Y, yaw * D2R));
  hero.torso.quaternion.premultiply(qYaw.setFromAxisAngle(Y, yaw * 0.3 * D2R));
  hero.face.material = FACES[face];
  // mob
  for (const m of mob) {
    m.holder.position.set(m.x + Math.sin(t * 2 + m.w) * 0.25, 0, hz + m.dz + Math.sin(t * 3.1 + m.w) * 0.35);
    m.mixer.setTime(t * m.opts.rate + m.phase);
  }
  caption(t);
  composer.render();
}

// ------------------------------------------------------------ boot
const bin = Uint8Array.from(atob(ASSETS_B64), c => c.charCodeAt(0)).buffer;
new GLTFLoader().parse(bin, '', gltf => {
  const g = gltf.scene, get = n => g.getObjectByName(n);
  kit = { Character: get('Character'), acc: {} };
  for (const n of ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'ChefHat']) {
    const a = get('Acc_' + n); a.position.set(0, 0, 0); a.updateMatrixWorld(true); kit.acc[n] = a;
  }
  for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Car', 'Mailbox', 'Cloud', 'Pizza']) kit[n] = bake(get(n));
  buildWorld();
  buildCast();
  renderAt(+(params.get('t') || 0));
  window.renderAt = renderAt;
  window.FRAMES = FPS * DURATION;
  window.__dbg = { hero, camera, THREE };
  window.ready = true;
}, e => { document.body.dataset.error = e.message; console.error(e); });
}
