// "In This Town, Laughing Is Illegal" — full short. Deterministic: window.renderAt(t).
// Uses the saved blocky-shorts quality preset (ACES 0.98, VSM sun, GTAO, light bloom, grade).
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
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import ASSETS_B64 from './assets_model.js';
import TIMING from './tick_timing.json';
import { CLIPS, makeClip } from './animations.js';

(async () => {
const W = 1080, H = 1920, FPS = 30;
let END = 90.0;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '700 80px Hand', '400 80px Sign'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 2026;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const range = (a, b) => a + rnd() * (b - a);
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vlerp = (a, b, k) => a.clone().lerp(b, k);
const D2R = THREE.MathUtils.DEG2RAD;
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- renderer + post (saved preset)
const canvas = document.getElementById('c');
canvas.width = RW; canvas.height = RH;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, W / H, 0.2, 900);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

function gradientTex(stops) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 512;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SKY = {
  day: gradientTex([[0, '#1560d8'], [0.45, '#3f8eed'], [0.8, '#8cc6f7'], [1, '#d4ecff']]),
  dawn: gradientTex([[0, '#2b6fd6'], [0.5, '#7fb5ef'], [0.82, '#ffd9b0'], [1, '#ffe9cf']]),
  night: gradientTex([[0, '#050a24'], [0.5, '#0d1a45'], [0.85, '#1f3470'], [1, '#2c4382']]),
};
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x7a9a55, 1.25);
const sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 9; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
const SUN_DIR = V(-0.55, 1, 0.45).normalize();
scene.add(hemi, sun, sun.target);

const rt = new THREE.WebGLRenderTarget(RW, RH, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, RW, RH);
gtao.blendIntensity = 0.6; // lighter contact shading, closer to the clean reference look
gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(RW, RH), 0.1, 0.4, 0.98);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, vig: { value: 0.28 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig,flash;varying vec2 vUv;
    void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));
    c.rgb=mix(vec3(l),c.rgb,sat);vec2 d=vUv-.5;d.x*=.75;c.rgb*=1.-vig*smoothstep(.25,.85,length(d)*1.4);
    c.rgb=mix(c.rgb,vec3(1.,.93,.7),flash);gl_FragColor=c;}`,
});
composer.addPass(grade);
composer.addPass(new SMAAPass(RW, RH));

// ---------------------------------------------------------------- materials
const matCache = new Map();
function mat(slot, hex, extra = {}) {
  const key = slot + hex + JSON.stringify(extra);
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0, ...extra });
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const SPECIAL = {
  Window: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.2, envMapIntensity: 2.5, emissive: new THREE.Color('#ffcf73'), emissiveIntensity: 0 }),
  Lamp: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff2c0'), emissiveIntensity: 0.6 }),
  Cloud: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 }),
  Water: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, metalness: 0.1, envMapIntensity: 2 }),
  Glass: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 3 }),
  NetMesh: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.95, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
  inst: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
};
const DEF = {
  Wall: '#9FC7B5', Trim: '#FFFFFF', Roof: '#5B6170', Window: '#a9d8f5', Door: '#B5533C', Foundation: '#8E8A84',
  Porch: '#CDBBA0', Metal: '#3A3D44', Trunk: '#7A5233', Leaves: '#5DB648', PineLeaves: '#2F7A45', Bush: '#4FA43F',
  CarBody: '#E24A3B', Tyre: '#1E1F24', Hub: '#C8CCD2', Lamp: '#FFF4C8', Brick: '#A9553F', Cloud: '#FFFFFF',
  Mailbox: '#3E4C66', Flag: '#E53B2F', Marble: '#F1EEE6', Copper: '#5FA38F', Gold: '#E8B931', Water: '#5EC4F0',
  Glass: '#DDF3FF', Wood: '#8A5A35', Fur: '#D9A35B', FurLight: '#F6E6CC', Nose: '#1E1A1A', NetMesh: '#F4F4F4',
  SignBoard: '#FFFFFF', Cardboard: '#C89A63', Cheese: '#FFC93C', Crust: '#D98E3A', Pepperoni: '#C9372C',
};

// ---------------------------------------------------------------- canvas textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const speckle = (g, w, h, n, colors, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colors); g.fillRect(rnd() * w, rnd() * h, size, size); } };

// faces
const INK = '#16161c';
function drawFace(kind) {
  const mustache = kind.startsWith('m_'); const k = mustache ? kind.slice(2) : kind;
  return canvasTex(512, 512, g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const eye = (x, y, rx, ry) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.26, 0, 0, 7); g.fill(); };
    const bigEye = (x, y, pr = 14) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 40, 48, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + 3, y + 4, pr, 0, 7); g.fill(); };
    const brow = (x1, y1, x2, y2, w = 18) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const arcLine = (x, y, r, a0, a1, w = 12) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    const happyEyes = () => { arcLine(200, 248, 28, 1.15 * Math.PI, 1.85 * Math.PI, 14); arcLine(312, 248, 28, 1.15 * Math.PI, 1.85 * Math.PI, 14); };
    const openSmile = (y = 300, w = 70, h = 70) => {
      g.fillStyle = '#3a1418'; g.beginPath(); g.moveTo(256 - w, y); g.quadraticCurveTo(256, y + 8, 256 + w, y); g.quadraticCurveTo(256 + w * 0.8, y + h * 1.3, 256, y + h * 1.25); g.quadraticCurveTo(256 - w * 0.8, y + h * 1.3, 256 - w, y); g.fill();
      g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(150, y, 220, 18); g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(256, y + h * 1.15, w * 0.5, 22, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(256 - w, y); g.quadraticCurveTo(256, y + 8, 256 + w, y); g.quadraticCurveTo(256 + w * 0.8, y + h * 1.3, 256, y + h * 1.25); g.quadraticCurveTo(256 - w * 0.8, y + h * 1.3, 256 - w, y); g.stroke();
    };
    const tears = () => { g.fillStyle = 'rgba(110,190,255,.95)'; for (const x of [170, 342]) { g.beginPath(); g.moveTo(x, 262); g.quadraticCurveTo(x - 14, 330, x, 360); g.quadraticCurveTo(x + 14, 330, x, 262); g.fill(); } };
    if (k === 'neutral') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); arcLine(256, 296, 42, 0.25 * Math.PI, 0.75 * Math.PI, 11); }
    else if (k === 'smile') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); arcLine(256, 286, 56, 0.18 * Math.PI, 0.82 * Math.PI, 12); }
    else if (k === 'laugh' || k === 'laughTear') { happyEyes(); openSmile(300, 74, 66); if (k === 'laughTear') tears(); }
    else if (k === 'giggle') { happyEyes(); openSmile(306, 44, 40); }
    else if (k === 'scared' || k === 'shock') { bigEye(196, 236, k === 'shock' ? 10 : 14); bigEye(316, 236, k === 'shock' ? 10 : 14); brow(160, 166, 222, 148, 15); brow(352, 166, 290, 148, 15);
      g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(256, 356, 30, k === 'shock' ? 42 : 26, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    else if (k === 'angry') { eye(200, 244, 19, 28); eye(312, 244, 19, 28); brow(160, 186, 236, 216, 22); brow(352, 186, 276, 216, 22); arcLine(256, 352, 44, 1.2 * Math.PI, 1.8 * Math.PI, 12); }
    else if (k === 'smirk') { eye(200, 240, 19, 26); eye(312, 240, 19, 26); brow(166, 196, 232, 206, 16); brow(346, 186, 282, 200, 16); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(206, 312); g.quadraticCurveTo(270, 330, 316, 292); g.stroke(); }
    else if (k === 'confused') { eye(200, 240, 19, 30); eye(312, 236, 22, 34); brow(166, 196, 230, 192, 15); brow(286, 170, 350, 186, 15); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(214, 318); g.bezierCurveTo(240, 300, 270, 336, 298, 314); g.stroke(); }
    else if (k === 'curious') { eye(212, 238, 20, 30); eye(324, 238, 20, 30); brow(174, 190, 240, 182, 14); brow(290, 170, 352, 180, 14); g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(262, 330, 14, 18, 0, 0, 7); g.fill(); }
    else if (k === 'sneaky') { eye(222, 240, 18, 22); eye(334, 240, 18, 22); brow(180, 206, 250, 214, 16); brow(300, 214, 366, 204, 16); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(220, 320); g.quadraticCurveTo(270, 336, 310, 312); g.stroke(); }
    if (mustache) {
      g.fillStyle = '#d8d8d8'; g.strokeStyle = '#8f8f8f'; g.lineWidth = 6;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256, 278); g.bezierCurveTo(256 + s * 30, 262, 256 + s * 70, 268, 256 + s * 96, 300); g.bezierCurveTo(256 + s * 70, 296, 256 + s * 40, 300, 256, 296); g.closePath(); g.fill(); g.stroke(); }
    }
  });
}
const FACE_KINDS = ['neutral', 'smile', 'laugh', 'giggle', 'scared', 'shock', 'angry', 'smirk', 'confused', 'curious', 'sneaky', 'laughTear'];
const FACES = {};
for (const k of FACE_KINDS) for (const kk of [k, 'm_' + k]) FACES[kk] = new THREE.MeshStandardMaterial({ map: drawFace(kk), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });

// ---------------------------------------------------------------- asset kit
function bake(obj) {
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
const groups = { street: new THREE.Group(), plaza: new THREE.Group(), vault: new THREE.Group(), sky: new THREE.Group() };
Object.values(groups).forEach(g => scene.add(g));
function scatter(baked, items, group, { cast = true, receive = true } = {}) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color(), out = {};
  for (const [slot, geo] of Object.entries(baked)) {
    const im = new THREE.InstancedMesh(geo, SPECIAL[slot] || SPECIAL.inst, items.length);
    items.forEach((it, i) => {
      q.setFromAxisAngle(V(0, 1, 0), it.rotY || 0); s.setScalar(it.scale || 1);
      im.setMatrixAt(i, m4.compose(it.pos, q, s));
      im.setColorAt(i, col.set((it.colors && it.colors[slot]) || DEF[slot] || '#ffffff'));
    });
    im.castShadow = cast; im.receiveShadow = receive;
    im.computeBoundingSphere();
    group.add(im); out[slot] = im;
  }
  return out;
}
function meshGroup(baked, colors = {}, { cast = true } = {}) {
  const g = new THREE.Group();
  for (const [slot, geo] of Object.entries(baked)) {
    const m = new THREE.Mesh(geo, SPECIAL[slot] || mat('p', colors[slot] || DEF[slot] || '#fff'));
    m.castShadow = cast; m.receiveShadow = true; m.name = slot; g.add(m);
  }
  return g;
}

const bin = Uint8Array.from(atob(ASSETS_B64), c => c.charCodeAt(0)).buffer;
const gltf = await new Promise((res, rej) => new GLTFLoader().parse(bin, '', res, rej));
const G = n => gltf.scene.getObjectByName(n);
const kit = { Character: G('Character'), Dog: G('Dog'), acc: {} };
for (const n of ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'ChefHat', 'TopHat']) { const a = G('Acc_' + n); a.position.set(0, 0, 0); a.updateMatrixWorld(true); kit.acc[n] = a; }
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Car', 'Mailbox', 'Cloud', 'CityHall', 'Fountain', 'Jar', 'Shelf', 'Net', 'Sign', 'MovingBox', 'SockCloud', 'GoldKey', 'Gear']) kit[n] = bake(G(n));

// ---------------------------------------------------------------- characters
const chars = [];
const CL = {
  idle: CLIPS.idle(), walk: CLIPS.walk(), run: CLIPS.run(), jump: CLIPS.jump(), wave: CLIPS.wave(),
};
const rest = { Torso: [0, 0, 0], Head: [0, 0, 0], LeftArm: [0, 0, 0], RightArm: [0, 0, 0], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], pos: [0, 0, 0] };
const at = (t, p) => ({ ...rest, ...p, t });
CL.laugh = makeClip('laugh', 0.5, [
  at(0, { Torso: [-10, 0, 4], Head: [-18, 0, 4], LeftArm: [-35, 0, -14], RightArm: [-35, 0, 14] }),
  at(0.25, { Torso: [-4, 0, -4], Head: [-8, 0, -4], LeftArm: [-28, 0, -10], RightArm: [-28, 0, 10], pos: [0, 0.12, 0] }),
  at(0.5, { Torso: [-10, 0, 4], Head: [-18, 0, 4], LeftArm: [-35, 0, -14], RightArm: [-35, 0, 14] }),
]);
CL.laughHard = makeClip('laughHard', 0.45, [
  at(0, { Torso: [26, 0, 5], Head: [-28, 0, 6], LeftArm: [-55, 0, -18], RightArm: [-55, 0, 18], LeftLeg: [-8, 0, 0], RightLeg: [-8, 0, 0] }),
  at(0.22, { Torso: [18, 0, -5], Head: [-20, 0, -6], LeftArm: [-45, 0, -14], RightArm: [-45, 0, 14], pos: [0, 0.1, 0], LeftLeg: [-8, 0, 0], RightLeg: [-8, 0, 0] }),
  at(0.45, { Torso: [26, 0, 5], Head: [-28, 0, 6], LeftArm: [-55, 0, -18], RightArm: [-55, 0, 18], LeftLeg: [-8, 0, 0], RightLeg: [-8, 0, 0] }),
]);
CL.giggle = makeClip('giggle', 0.4, [
  at(0, { Head: [-6, 0, 3], LeftArm: [-70, 0, -24], RightArm: [-30, 0, 14], Torso: [-3, 0, 0] }),
  at(0.2, { Head: [-2, 0, -3], LeftArm: [-66, 0, -22], RightArm: [-28, 0, 12], Torso: [-1, 0, 0], pos: [0, 0.05, 0] }),
  at(0.4, { Head: [-6, 0, 3], LeftArm: [-70, 0, -24], RightArm: [-30, 0, 14], Torso: [-3, 0, 0] }),
]);
CL.shrug = makeClip('shrug', 1.2, [
  at(0, { LeftArm: [-15, 0, 8], RightArm: [-15, 0, -8] }),
  at(0.3, { LeftArm: [-30, 0, 38], RightArm: [-30, 0, -38], Head: [0, 0, 12], Torso: [-3, 0, 0], pos: [0, 0.12, 0] }),
  at(0.9, { LeftArm: [-30, 0, 40], RightArm: [-30, 0, -40], Head: [0, 0, 14], Torso: [-3, 0, 0], pos: [0, 0.12, 0] }),
  at(1.2, { LeftArm: [-28, 0, 36], RightArm: [-28, 0, -36], Head: [0, 0, 12], Torso: [-3, 0, 0], pos: [0, 0.1, 0] }),
]);
CL.cover = makeClip('cover', 0.3, [
  at(0, { LeftArm: [-150, 0, -26], RightArm: [-150, 0, 26], Head: [6, 0, 0], Torso: [4, 0, 0] }),
  at(0.15, { LeftArm: [-148, 0, -24], RightArm: [-148, 0, 24], Head: [6, 3, 0], Torso: [4, 0, 0], pos: [0, 0.02, 0] }),
  at(0.3, { LeftArm: [-150, 0, -26], RightArm: [-150, 0, 26], Head: [6, 0, 0], Torso: [4, 0, 0] }),
]);
CL.sneak = makeClip('sneak', 1.2, [
  at(0, { Torso: [18, 0, 0], Head: [-14, 0, 0], LeftArm: [-70, 0, 10], RightArm: [-50, 0, -10], LeftLeg: [-30, 0, 0], RightLeg: [20, 0, 0], pos: [0, -0.2, 0] }),
  at(0.3, { Torso: [18, 0, 0], Head: [-14, 18, 0], LeftArm: [-60, 0, 10], RightArm: [-60, 0, -10], pos: [0, -0.05, 0] }),
  at(0.6, { Torso: [18, 0, 0], Head: [-14, 0, 0], LeftArm: [-50, 0, 10], RightArm: [-70, 0, -10], LeftLeg: [20, 0, 0], RightLeg: [-30, 0, 0], pos: [0, -0.2, 0] }),
  at(0.9, { Torso: [18, 0, 0], Head: [-14, -18, 0], LeftArm: [-60, 0, 10], RightArm: [-60, 0, -10], pos: [0, -0.05, 0] }),
  at(1.2, { Torso: [18, 0, 0], Head: [-14, 0, 0], LeftArm: [-70, 0, 10], RightArm: [-50, 0, -10], LeftLeg: [-30, 0, 0], RightLeg: [20, 0, 0], pos: [0, -0.2, 0] }),
]);
CL.point = makeClip('point', 0.5, [
  at(0, { RightArm: [-160, 0, -12], LeftArm: [-30, 0, -16], Torso: [-10, 0, 3], Head: [-22, 0, 0] }),
  at(0.25, { RightArm: [-156, 0, -12], LeftArm: [-25, 0, -12], Torso: [-6, 0, -3], Head: [-16, 0, 0], pos: [0, 0.1, 0] }),
  at(0.5, { RightArm: [-160, 0, -12], LeftArm: [-30, 0, -16], Torso: [-10, 0, 3], Head: [-22, 0, 0] }),
]);
CL.swing = makeClip('swing', 1.0, [
  at(0, { RightArm: [-150, 0, -25], LeftArm: [0, 0, 8], Torso: [-6, 10, 0] }),
  at(0.3, { RightArm: [-178, 0, -15], LeftArm: [-10, 0, 14], Torso: [-10, 14, 0], pos: [0, 0.15, 0] }),
  at(0.5, { RightArm: [-95, 0, -8], LeftArm: [0, 0, 10], Torso: [12, -6, 0] }),
  at(1.0, { RightArm: [-100, 0, -10], LeftArm: [0, 0, 8], Torso: [8, -4, 0] }),
]);
CL.reach = makeClip('reach', 0.4, [
  at(0, { LeftArm: [-82, 0, -14], RightArm: [-82, 0, 14], Torso: [10, 0, 0], Head: [12, 0, 0] }),
  at(0.2, { LeftArm: [-80, 8, -12], RightArm: [-84, -8, 12], Torso: [10, 0, 0], Head: [12, 0, 0] }),
  at(0.4, { LeftArm: [-82, 0, -14], RightArm: [-82, 0, 14], Torso: [10, 0, 0], Head: [12, 0, 0] }),
]);
CL.cheer = makeClip('cheer', 0.5, [
  at(0, { LeftArm: [-165, 0, 30], RightArm: [-165, 0, -30], Head: [-10, 0, 0] }),
  at(0.25, { LeftArm: [-150, 0, 38], RightArm: [-150, 0, -38], Head: [-16, 0, 0], pos: [0, 0.5, 0], LeftLeg: [-15, 0, 0], RightLeg: [-15, 0, 0] }),
  at(0.5, { LeftArm: [-165, 0, 30], RightArm: [-165, 0, -30], Head: [-10, 0, 0] }),
]);
CL.present = makeClip('present', 1.0, [
  at(0, { RightArm: [-30, 0, -70], LeftArm: [0, 0, 6], Head: [0, -15, 0] }),
  at(0.5, { RightArm: [-35, 0, -80], LeftArm: [0, 0, 6], Head: [0, -12, 0], pos: [0, 0.05, 0] }),
  at(1.0, { RightArm: [-30, 0, -70], LeftArm: [0, 0, 6], Head: [0, -15, 0] }),
]);

function makeChar(o) {
  const c = kit.Character.clone(true);
  c.name = 'Root';
  const slots = { Skin: o.skin, Shirt: o.shirt, ArmLower: o.sleeves ? o.shirt : o.skin, Pants: o.pants, Shoes: o.shoes || '#2a2a30' };
  c.traverse(m => { if (m.isMesh) { m.material = mat('c', slots[m.material.name] || '#ff00ff'); m.castShadow = m.receiveShadow = true; } });
  const head = c.getObjectByName('Head');
  if (o.hair) {
    const a = kit.acc[o.hair].clone(true); a.position.set(0, 0, 0);
    a.traverse(m => { if (m.isMesh) { m.material = mat('c', m.material.name === 'HatBand' ? (o.band || '#ffffff') : o.hairColor); m.castShadow = m.receiveShadow = true; } });
    head.add(a);
  }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), FACES[o.face || 'neutral']);
  face.position.set(0, 0.68, 0.656); head.add(face);
  const holder = new THREE.Group(); holder.add(c); holder.scale.setScalar(o.scale || 1);
  scene.add(holder);
  const ch = { holder, root: c, head, face, mixer: new THREE.AnimationMixer(c), actions: {}, cur: null, opts: o, must: !!o.mustache,
    torso: c.getObjectByName('Torso'), rArm: c.getObjectByName('RightArm'), lArm: c.getObjectByName('LeftArm') };
  chars.push(ch);
  return ch;
}
const qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler();
let NOW = 0;
const ONCE = new Set(['swing']);
const BLEND = 0.22;
function wrapTime(clip, time) { const d = CL[clip].duration; return ONCE.has(clip) ? Math.min(Math.max(time, 0), d - 1e-4) : ((time % d) + d) % d; }
function pose(ch, clip, time, face) {
  const act = (ch.actions[clip] ||= ch.mixer.clipAction(CL[clip]));
  const fresh = ch.lastSeen === undefined || NOW < ch.lastSeen || NOW - ch.lastSeen > 0.1;
  if (ch.cur !== clip) {
    if (ch.cur && !fresh) { ch.prev = ch.cur; ch.prevTime = ch.curTime; ch.switchAt = NOW; } else ch.prev = null;
    ch.cur = clip;
  } else if (fresh) ch.prev = null;
  ch.lastSeen = NOW; ch.curTime = time;
  let k = 1;
  if (ch.prev) { k = ease((NOW - ch.switchAt) / BLEND); if (k >= 1) ch.prev = null; }
  for (const [name, a] of Object.entries(ch.actions)) if (name !== clip && name !== ch.prev) a.stop();
  act.enabled = true; act.play(); act.time = wrapTime(clip, time); act.setEffectiveWeight(k);
  if (ch.prev) { const pa = ch.actions[ch.prev]; pa.enabled = true; pa.play(); pa.time = wrapTime(ch.prev, ch.prevTime + (NOW - ch.switchAt)); pa.setEffectiveWeight(1 - k); }
  ch.mixer.update(0);
  if (face) ch.face.material = FACES[(ch.must ? 'm_' : '') + face];
  ch.holder.visible = true;
}
function place(ch, x, y, z, rotY = 0) { ch.holder.position.set(x, y, z); ch.holder.rotation.y = rotY; }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function addRot(obj, x, y, z) { qTmp.setFromEuler(eTmp.set(x * D2R, y * D2R, z * D2R, 'YXZ')); obj.quaternion.multiply(qTmp); }
function mouth(ch) { return ch.head.localToWorld(V(0, 0.45, 0.75)); }
function headPos(ch) { return ch.head.localToWorld(V(0, 0.7, 0.2)); }

// cast
const mayor = makeChar({ skin: '#F2C9A8', shirt: '#2B2F4A', sleeves: true, pants: '#2B2F4A', shoes: '#141418', hair: 'TopHat', hairColor: '#17171c', band: '#C9C9C9', face: 'smirk', mustache: true });
// red tie + gold badge on the mayor
{ const tie = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.06), mat('c', '#C0392B')); tie.position.set(0, 1.25, 0.53); mayor.torso.add(tie);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), mat('c', '#E8B931', { metalness: 0.6, roughness: 0.3 })); badge.rotation.x = Math.PI / 2; badge.position.set(0.55, 1.55, 0.53); mayor.torso.add(badge); }
const net = meshGroup(kit.Net); net.rotation.x = Math.PI; net.position.set(0, -1.85, 0.1); net.scale.setScalar(0.85);
mayor.rArm.add(net);
const milo = makeChar({ skin: '#B97A48', shirt: '#FFC83D', pants: '#2BA39A', shoes: '#E5533D', hair: 'Cap', hairColor: '#3BB273', band: '#FFFFFF', face: 'smile', scale: 0.92 });
const gran = makeChar({ skin: '#F6D2B0', shirt: '#E889B5', sleeves: true, pants: '#6B4E8A', hair: 'Bun', hairColor: '#D9D4CC', face: 'giggle' });
const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F', '#D9D4CC'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob', 'ChefHat'];
const folk = [];
for (let i = 0; i < 30; i++) folk.push(makeChar({ skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.35, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']),
  hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'neutral', scale: range(0.95, 1.04) }));

// dog
const dog = (() => {
  const d = kit.Dog.clone(true);
  d.traverse(m => { if (m.isMesh) { m.material = mat('d', DEF[m.material.name] || '#fff'); m.castShadow = m.receiveShadow = true; } });
  const holder = new THREE.Group(); holder.add(d); scene.add(holder);
  return { holder, head: d.getObjectByName('DogHead'), tail: d.getObjectByName('DogTail'), body: d.getObjectByName('DogBody'),
    legs: [0, 1, 2, 3].map(i => d.getObjectByName('DogLeg' + i)), tail0: d.getObjectByName('DogTail').quaternion.clone(), head0: d.getObjectByName('DogHead').quaternion.clone() };
})();

// ---------------------------------------------------------------- bubbles
const bubbleFace = canvasTex(256, 256, g => {
  g.lineCap = 'round'; g.strokeStyle = '#7a4a00'; g.lineWidth = 12;
  g.beginPath(); g.arc(92, 118, 18, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
  g.beginPath(); g.arc(164, 118, 18, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
  g.beginPath(); g.arc(128, 136, 38, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
});
const bubbleMat = new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: new THREE.Color('#ffb700'), emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.1 });
const bubbleGeo = new THREE.SphereGeometry(0.42, 24, 16);
const heroBubbles = [];
for (let i = 0; i < 14; i++) {
  const b = new THREE.Mesh(bubbleGeo, bubbleMat);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: bubbleFace, transparent: true, depthWrite: false, toneMapped: false }));
  f.position.z = 0.43; b.add(f);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fffbe6', toneMapped: false })); shine.position.set(-0.17, 0.2, 0.32); b.add(shine);
  scene.add(b); heroBubbles.push(b);
}
function bubble(i, pos, scale = 1) { const b = heroBubbles[i]; b.visible = scale > 0.01; b.position.copy(pos); b.scale.setScalar(Math.max(scale, 0.001)); b.lookAt(camera.position); return b; }
const massBubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 14, 10), bubbleMat, 500);
massBubbles.frustumCulled = false; massBubbles.count = 0; scene.add(massBubbles);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function setMass(list) { list.slice(0, 500).forEach((p, i) => massBubbles.setMatrixAt(i, _m4.compose(p.pos, _q, _s.setScalar(p.s)))); massBubbles.count = Math.min(500, list.length); massBubbles.instanceMatrix.needsUpdate = true; }
// sneeze puff
const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.85 })); scene.add(m); return m; });

// ---------------------------------------------------------------- world: street + plaza
const Z0 = -175, Z1 = 170;
{
  const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#58ab3f', '#6cc24f', '#5fb444', '#72c957'], 3); }, [140, 160]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(700, 800), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.z = 0; grass.receiveShadow = true; groups.street.add(grass);
  const LEN = Z1 + 105, ZM = (Z1 - 105) / 2;
  const roadT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#4b4e56'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#43464d', '#555860', '#3f4249', '#5c5f67'], 2);
    g.fillStyle = '#f3f3ee'; g.fillRect(w / 2 - 4, 0, 8, h * 0.42); g.fillRect(14, 0, 6, h); g.fillRect(w - 20, 0, 6, h); }, [1, LEN / 28]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, LEN), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.92 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, ZM); road.receiveShadow = true; groups.street.add(road);
  const walkT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#dcdee3'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ['#d2d5da', '#e4e6ea', '#cfd2d8'], 2); g.fillStyle = '#b9bcc3'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 3, h); }, [2, LEN / 4]);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, LEN), mat('curb', '#c4c7cd')); curb.position.set(s * 7.25, 0.18, ZM); curb.receiveShadow = true; groups.street.add(curb);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, LEN), [0, 0, new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.9 }), 0, 0, 0].map(m => m || mat('curb', '#c9ccd2')));
    walk.position.set(s * 9.5, 0.15, ZM); walk.receiveShadow = true; groups.street.add(walk);
  }
  // plaza paving (z -175..-105)
  const paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c6bdad', '#d6cebf', '#c1b8a8'], 2); g.fillStyle = '#c7bfb1'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w / 2, h / 2, w / 2, 5); }, [24, 18]);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(96, 72), new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.05, -141); pave.receiveShadow = true; groups.street.add(pave);

  const WALLS = ['#A8D5C2', '#F4DFA0', '#C9B8E8', '#A9CBEF', '#F4B9B2', '#CFE3A8', '#F2CFA0', '#E8E8E0', '#B7D8E8'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], bushes = [], lamps = [], mail = [], pines = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const z = -95 + 19 * i;
      const isMilo = s === 1 && z === 0;
      const it = { pos: V(s * (isMilo ? 25.5 : range(24.5, 26)), 0, z), rotY: -s * Math.PI / 2,
        colors: isMilo ? { Wall: '#F4DFA0', Roof: '#8A4A3A', Door: '#2F5D8A' } : { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) } };
      (isMilo || rnd() < 0.55 ? hA : hB).push(it);
      if (!isMilo && rnd() < 0.8) trees.push({ pos: V(s * range(14.5, 17), 0, z + range(7, 9.5)), rotY: range(0, 6), scale: range(0.95, 1.35) });
      bushes.push({ pos: V(s * 19.6, 0, z + range(-3.5, -1)), rotY: range(0, 6), scale: range(0.8, 1.1) });
      bushes.push({ pos: V(s * 19.6, 0, z + range(1.5, 4)), rotY: range(0, 6), scale: range(0.7, 1.0) });
      if (rnd() < 0.5 && !isMilo) mail.push({ pos: V(s * 12.2, 0.2, z - 5.5), rotY: -s * Math.PI / 2 });
    }
    for (let z = -98; z < Z1; z += 26) lamps.push({ pos: V(s * 11.9, 0.3, z), rotY: s * Math.PI / 2 });
    for (let i = 0; i < 160; i++) pines.push({ pos: V(s * range(36, 120), 0, range(-260, Z1)), rotY: range(0, 6), scale: range(1.6, 2.8) });
  }
  for (let i = 0; i < 120; i++) pines.push({ pos: V(range(-130, 130), 0, range(-260, -185)), rotY: range(0, 6), scale: range(1.8, 3.2) });
  for (const x of [-40, -30, 30, 40]) for (const z of [-165, -150, -135, -120]) trees.push({ pos: V(x + range(-2, 2), 0, z), rotY: range(0, 6), scale: range(1, 1.3) });
  scatter(kit.House_A, hA, groups.street); scatter(kit.House_B, hB, groups.street);
  scatter(kit.Tree, trees, groups.street); scatter(kit.Bush, bushes, groups.street); scatter(kit.Lamp, lamps, groups.street);
  scatter(kit.Mailbox, mail, groups.street); scatter(kit.Pine, pines, groups.street);
  scatter(kit.Car, [{ pos: V(4.8, 0, -2), rotY: 0, colors: { CarBody: '#3D7BF0' } }, { pos: V(-5.2, 0, -60), rotY: Math.PI, colors: { CarBody: '#E24A3B' } }, { pos: V(5.2, 0, 75), rotY: 0, colors: { CarBody: '#F2B632' } }], groups.street);
  scatter(kit.MovingBox, [{ pos: V(14.6, 0, -1.5), rotY: 0.2 }, { pos: V(16.2, 0, 0.8), rotY: -0.3 }, { pos: V(14.9, 1.3, -1.3), rotY: 0.5, scale: 0.85 }, { pos: V(15.5, 0, 3.5), rotY: 0.1 }], groups.street);
  scatter(kit.CityHall, [{ pos: V(0, 0, -168), rotY: 0 }], groups.street);
  scatter(kit.Fountain, [{ pos: V(0, 0, -128), rotY: 0 }], groups.street);
  const clouds = [];
  for (let i = 0; i < 18; i++) clouds.push({ pos: V(range(-170, 170), range(55, 95), range(-300, 220)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, groups.sky, { cast: false, receive: false });
  for (const [x, z, r] of [[-60, -290, 90], [70, -310, 110], [0, -340, 120]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); groups.street.add(hill); }
}
// sock cloud
const sockCloud = meshGroup(kit.SockCloud, {}, { cast: false }); sockCloud.visible = false; sockCloud.position.set(24, 44, -40); sockCloud.scale.setScalar(3.4); groups.sky.add(sockCloud);
// clock face on city hall (tower front)
const clockTex = canvasTex(256, 256, (g) => { g.fillStyle = '#fff8e7'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#2b2b2b'; g.lineWidth = 6;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); g.stroke(); } });
const clock = new THREE.Mesh(new THREE.CircleGeometry(2.15, 40), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.6, emissive: new THREE.Color('#fff2c8'), emissiveIntensity: 0 }));
clock.position.set(0, 17.8, -165.46); groups.street.add(clock);
const hands = [3, 2].map((len, i) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, len * 0.55, 0.05), mat('c', '#222')); h.geometry.translate(0, len * 0.27, 0); h.position.copy(clock.position).add(V(0, 0, 0.06)); groups.street.add(h); return h; });
// city hall lettering
const hallSign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshStandardMaterial({ transparent: true, map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#7a5a12'; g.font = '400 96px Sign'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CITY HALL', w / 2, h / 2 + 4); }) }));
hallSign.position.set(0, 10.4, -168 + 8 + 2.6 + 2.81); groups.street.add(hallSign);

// signs with text
function signBoard(lines, opts = {}) {
  const grp = meshGroup(kit.Sign);
  const tex = canvasTex(1120, 600, (g, w, h) => {
    g.fillStyle = opts.bg || '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = opts.border || '#D7263D'; g.lineWidth = 26; g.strokeRect(22, 22, w - 44, h - 44);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, col, y]) => { g.fillStyle = col; g.font = `400 ${size}px Sign`; g.fillText(txt, w / 2, y); });
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.75), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.position.set(0, 4.2, 0.135); grp.add(face);
  return grp;
}
const entrySign = signBoard([['WELCOME TO', 70, '#2b2b2b', 120], ['TICK TOWN', 150, '#1560d8', 300], ['ALWAYS ON TIME SINCE 1888', 52, '#2b2b2b', 470]], { border: '#1560d8' });
entrySign.position.set(-10.5, 0.3, 40); entrySign.rotation.y = 0.35; groups.street.add(entrySign);
const lawSign = signBoard([['CITY HALL', 80, '#2b2b2b', 130], ['LOCKED', 170, '#D7263D', 310], ['UNTIL SUNRISE', 70, '#2b2b2b', 465]]);
lawSign.position.set(3.2, 0.05, -151.2); lawSign.rotation.y = -0.15; groups.street.add(lawSign);
const cloth = new THREE.Mesh(new THREE.BoxGeometry(5.9, 2.4, 0.4), mat('c', '#C0392B')); cloth.castShadow = true;
lawSign.add(cloth); cloth.position.set(0, 3.7, 0.3);

// ---------------------------------------------------------------- world: vault (interior at x=600)
const VX = 600;
const vaultJars = [];
let jarLids, jarOrbs;
{
  const g = groups.vault;
  const floorT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6b4a33'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#644430' : '#72503a'; c.fillRect(0, i * 32, w, 31); } speckle(c, w, h, 900, ['#5c3e2a', '#7a5841'], 2); }, [4, 30]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 110), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(VX, 0, -5); floor.receiveShadow = true; g.add(floor);
  const wallM = mat('v', '#3d2f4f');
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 16, 110), wallM); w.position.set(VX + s * 8.6, 8, -5); g.add(w); }
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 110), mat('v', '#2c2238')); ceil.position.set(VX, 15, -5); g.add(ceil);
  const end = new THREE.Mesh(new THREE.BoxGeometry(18, 16, 0.5), wallM); end.position.set(VX, 8, -50.5); g.add(end);
  const shelves = [], jars = [];
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = -36 + i * 12.6, rot = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    shelves.push({ pos: V(VX + s * 7.4, 0, z), rotY: rot });
    const M = new THREE.Matrix4().compose(V(VX + s * 7.4, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rot), V(1, 1, 1));
    for (let lv = 0; lv < 5; lv++) for (let j = 0; j < 12; j++) {
      const p = V(-5.4 + j * 0.98, 0.425 + lv * 2.2, 0.1).applyMatrix4(M);
      jars.push({ pos: p, rotY: range(0, 6) }); vaultJars.push({ pos: p, seed: rnd() });
    }
  }
  scatter(kit.Shelf, shelves, g);
  const jm = scatter({ Glass: mergeGeometries([kit.Jar.Glass]) }, jars, g, { cast: false });
  jarLids = scatter({ Gold: kit.Jar.Gold }, jars, g, { cast: false }).Gold;
  jarOrbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 14, 10), bubbleMat, jars.length);
  jars.forEach((j, i) => jarOrbs.setMatrixAt(i, _m4.compose(V(j.pos.x, j.pos.y + 0.5, j.pos.z), _q.identity(), _s.setScalar(range(0.8, 1.1)))));
  jarOrbs.computeBoundingSphere(); g.add(jarOrbs);
  // warm hanging lamps
  for (let z = -40; z <= 40; z += 16) {
    const l = new THREE.PointLight(0xffc27a, 40, 26, 1.6); l.position.set(VX, 12, z); g.add(l);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 0.8, 16, 1, true), mat('v', '#2b2b2b', { side: THREE.DoubleSide })); shade.position.set(VX, 12.6, z); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff0c8', toneMapped: false })); bulb.position.set(VX, 12.2, z); g.add(bulb);
  }
  // pedestal + jar #1
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 2.4, 24), mat('v', '#8c6b52')); ped.position.set(VX, 1.2, -44); ped.castShadow = ped.receiveShadow = true; g.add(ped);
  const spot = new THREE.SpotLight(0xfff0d0, 28, 30, 0.3, 0.6, 1.2); spot.position.set(VX, 14, -42); spot.target.position.set(VX, 2.4, -44); g.add(spot, spot.target);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.035, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(VX, 8.4, -43.5); g.add(beam);
}
const jarOne = (() => {
  const grp = new THREE.Group();
  const glass = new THREE.Mesh(kit.Jar.Glass, SPECIAL.Glass); grp.add(glass);
  const lid = new THREE.Mesh(kit.Jar.Gold, mat('c', '#B38A2E', { metalness: 0.5, roughness: 0.35 })); grp.add(lid);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), bubbleMat); orb.position.y = 0.5; grp.add(orb);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(512, 340, (g, w, h) => {
    g.fillStyle = '#f1e3c2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 700, ['#e3d1aa', '#d9c49a', '#efe0bd'], 3);
    g.strokeStyle = '#9b7a48'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#3b2a1a'; g.textAlign = 'center'; g.font = '700 64px Hand'; g.fillText('seconds of', w / 2, 95); g.font = '700 120px Hand'; g.fillText('PIP', w / 2, 215); g.font = '700 52px Hand'; g.fillText('do not open', w / 2, 290);
  }) }));
  label.position.set(0, 0.5, 0.465); grp.add(label);
  grp.position.set(VX, 2.4, -44); grp.scale.setScalar(1.5); groups.vault.add(grp);
  return { grp, lid, orb };
})();

// ---------------------------------------------------------------- night extras
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, () => { const a = range(0, 6.283), e = range(0.12, 1.4); return [Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600]; }).flat(), 3)),
  new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false }));
const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false, toneMapped: false }));
scene.add(stars, moon);

// ---------------------------------------------------------------- modes
function applyMode(mode) {
  const vault = mode === 'vault';
  groups.vault.visible = vault; groups.street.visible = !vault; groups.sky.visible = !vault && mode !== 'night';
  stars.visible = moon.visible = mode === 'night';
  sun.visible = !vault;
  if (mode === 'day' || mode === 'dawn') {
    scene.background = mode === 'dawn' ? SKY.dawn : SKY.day; scene.fog = new THREE.Fog(mode === 'dawn' ? 0xf3dcc4 : 0xbfdffb, 150, 520);
    hemi.color.set(0xcfe8ff); hemi.groundColor.set(0x8aa866); hemi.intensity = 1.5;
    sun.color.set(mode === 'dawn' ? 0xffd9a8 : 0xfff1dc); sun.intensity = 3.4; scene.environmentIntensity = 0.35;
    SPECIAL.Window.emissiveIntensity = 0; SPECIAL.Lamp.emissiveIntensity = 0.6; clock.material.emissiveIntensity = 0;
    bloom.strength = 0.22; bloom.threshold = 1.7; renderer.toneMappingExposure = 0.98;
  } else if (mode === 'night') {
    scene.background = SKY.night; scene.fog = new THREE.Fog(0x1a2550, 80, 420);
    hemi.color.set(0x5a74c8); hemi.groundColor.set(0x1b2238); hemi.intensity = 0.7;
    sun.color.set(0x9fb6ff); sun.intensity = 1.1; scene.environmentIntensity = 0.12;
    SPECIAL.Window.emissiveIntensity = 1.4; SPECIAL.Lamp.emissiveIntensity = 4; clock.material.emissiveIntensity = 0.8;
    bloom.strength = 0.3; bloom.threshold = 1.1; renderer.toneMappingExposure = 1.02;
  } else {
    scene.background = new THREE.Color('#1b1324'); scene.fog = new THREE.Fog(0x24182c, 25, 95);
    hemi.color.set(0xffd9a8); hemi.groundColor.set(0x3b2a3a); hemi.intensity = 0.55; scene.environmentIntensity = 0.25;
    bloom.strength = 0.28; bloom.threshold = 1.0; renderer.toneMappingExposure = 0.95;
  }
}

// ================================================================ TICK TOWN — 90 s film
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const shake = (t, a) => V(Math.sin(t * 0.9) * a * 0.35, Math.sin(t * 0.7 + 1) * a * 0.25, 0);   // steady: slow float only
let focus = V(0, 0, 0), span = 24;
function cam(pos, look, fov = 42, sh = 0.02, t = 0) { camera.position.copy(pos).add(shake(t, sh)); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look); }
const sm = x => ease(x);

// ---------------- cast for this film
mayor.rArm.remove(net);                                        // Mayor Gus has no net in this story
const pip = makeChar({ skin: '#F2C9A8', shirt: '#E5533D', sleeves: true, pants: '#2B3A67', shoes: '#F4F4F4', hair: 'Spiky', hairColor: '#C8642A', face: 'smile', scale: 0.9 });
const baker = makeChar({ skin: '#D9A066', shirt: '#FFFFFF', sleeves: true, pants: '#3B3B44', hair: 'ChefHat', hairColor: '#FFFFFF', band: '#FFFFFF', face: 'smile' });
const keyGroup = (() => { const g = new THREE.Group();
  for (const [slot, geo] of Object.entries(kit.GoldKey)) { const m = new THREE.Mesh(geo, slot === 'Gold' ? mat('k', '#F2C230', { metalness: 0.75, roughness: 0.22, emissive: new THREE.Color('#5a3d00'), emissiveIntensity: 0.4 }) : mat('k', '#5b4a1e')); m.castShadow = true; g.add(m); }
  scene.add(g); return g; })();
function keyAt(parent, pos, rot = [0, 0, 0], s = 1) { parent.add(keyGroup); keyGroup.position.copy(pos); keyGroup.rotation.set(...rot); keyGroup.scale.setScalar(s); keyGroup.visible = true; }

// ---------------- freeze effect: ice-tint a character's materials
const ICE = new THREE.Color('#bfe6ff');
function setFrozen(ch, k) {
  if (!ch.meshes) { ch.meshes = []; ch.root.traverse(m => { if (m.isMesh && m !== ch.face) ch.meshes.push({ m, orig: m.material }); }); }
  if (k <= 0.001) { if (ch.iced) { ch.meshes.forEach(e => (e.m.material = e.orig)); ch.iced = false; } return; }
  ch.meshes.forEach(e => {
    if (!e.ice) e.ice = e.orig.clone();
    e.ice.color.copy(e.orig.color).lerp(ICE, 0.72 * k); e.ice.emissive = new THREE.Color('#6fb8ff'); e.ice.emissiveIntensity = 0.22 * k;
    e.ice.roughness = lerp(0.72, 0.18, k); e.ice.metalness = 0.1 * k; e.m.material = e.ice;
  });
  ch.iced = true;
}
// slow-down: walking that decelerates to a stop at `stop` seconds
const slowT = (lt, stop) => (lt >= stop ? stop / 2 : lt - lt * lt / (2 * stop));

// ---------------- clocks: hours as decimal (23.983 = 11:59)
const wallClock = (() => {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5, emissive: new THREE.Color('#fff0c8'), emissiveIntensity: 0.35 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 16, 64), mat('k', '#C99A2E', { metalness: 0.7, roughness: 0.3 }));
  const mk = (len, w) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.08), mat('c', '#1f1f24')); h.geometry.translate(0, len * 0.42, 0); h.position.z = 0.08; g.add(h); return h; };
  const hourH = mk(1.6, 0.22), minH = mk(2.3, 0.14), secH = mk(2.4, 0.05); secH.material = mat('c', '#D7263D');
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), mat('c', '#2b2b2b')); hole.rotation.x = Math.PI / 2; hole.position.set(0, -1.1, 0.06);
  g.add(face, rim, hole); g.position.set(VX, 5.6, -50.2); groups.vault.add(g);
  return { g, hourH, minH, secH, hole };
})();
// gears on the clock-room walls (slowly turning)
const gears = [];
for (const [x, y, z, s, ry] of [[VX - 4.6, 8.8, -50.1, 1.5, 0], [VX + 4.5, 9.6, -50.1, 1.9, 0], [VX + 3.3, 3.2, -50.1, 1.1, 0], [VX - 3.9, 3.6, -50.1, 1.2, 0], [VX - 8.3, 11.5, -40, 1.6, Math.PI / 2], [VX + 8.3, 11.5, -40, 1.6, -Math.PI / 2], [VX - 8.3, 12, -24, 1.3, Math.PI / 2], [VX + 8.3, 12, -24, 1.3, -Math.PI / 2]]) {
  const g = meshGroup(kit.Gear, { Gold: '#C99A2E', Metal: '#4a3f33' }); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const spin = new THREE.Group(); spin.add(g); groups.vault.add(spin); gears.push({ g, dir: gears.length % 2 ? 1 : -1, s });
}
let clockHours = 23.98, tickRate = 1;
function setClocks(h) {
  const mins = (h % 1) * 60, hr12 = h % 12;
  const ma = -(mins / 60) * Math.PI * 2, ha = -(hr12 / 12) * Math.PI * 2, sa = -((mins % 1) * 60 / 60) * Math.PI * 2;
  hands[0].rotation.z = ma; hands[1].rotation.z = ha;
  wallClock.minH.rotation.z = ma; wallClock.hourH.rotation.z = ha; wallClock.secH.rotation.z = Math.round(sa / (Math.PI / 30)) * (Math.PI / 30);
}
const HM = (hh, mm, ss = 0) => hh + mm / 60 + ss / 3600;

// ---------------- jar states (clock room)
let jarFill = () => 1;          // per-jar fill function of jar z (1 = glowing)
const jarState = { fill: z => 1 };

// ---------------- shots
const SHOTS = [];
const S = (t0, mode, fn) => SHOTS.push({ t0, mode, fn });
const runZ = (t0, t, v = 11, z0 = 0) => z0 + v * (t - t0);

// 1. HOOK — night plaza, everyone freezes (flash-forward), push in to the clock at 11:59
S(0, 'night', (lt, t) => {
  setClocks(HM(23, 59, 0) + lt / 3600);
  const fr = sm((lt - 2.55) / 0.55);
  for (let i = 0; i < 18; i++) { const f = folk[i], a = i * 2.399, r = 5 + (i % 6) * 2.2;
    const x = Math.cos(a) * r * 1.4, z = -122 + Math.sin(a) * r * 0.55, dir = i % 2 ? 0.9 : -0.9;
    const wt = fr > 0 ? 2.55 : lt; place(f, x + dir * 0.9 * wt, 0.05, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    pose(f, 'walk', i * 0.13 + wt, fr > 0.5 ? 'shock' : 'neutral'); setFrozen(f, fr); }
  cam(vlerp(V(5.5, 2.6, -98), V(2.2, 4.2, -108), sm(lt / 4)), vlerp(V(0, 6, -130), V(0, 15, -165), sm(lt / 4)), 46, 0.01, t);
  grade.uniforms.flash.value = fr > 0 && fr < 1 ? 0.18 * Math.sin(fr * Math.PI) : 0;
  focus = V(0, 0, -128); span = 40;
});
// 2. Act 1 — Tick Town, day, crane down the main street toward City Hall
S(L.T02, 'day', (lt, t) => {
  setClocks(HM(10, 10) + lt * 0.002);
  for (let i = 0; i < 10; i++) { const f = folk[i]; const side = i % 2 ? 1 : -1, z = 30 - i * 9 + (side > 0 ? -1 : 1) * lt * 1.6;
    place(f, side * 9.6, 0.3, z, side > 0 ? Math.PI : 0); pose(f, 'walk', t + i * 0.2, 'smile'); }
  cam(vlerp(V(0, 24, 62), V(0, 13, 40), sm(lt / 3.6)), V(0, 6, -100), 48, 0.01, t);
  focus = V(0, 0, 10); span = 55;
});
// 3. "It makes time" — clock tower face, time-lapse spin, low angle
S(L.T02 + 3.6, 'day', (lt, t) => {
  setClocks(HM(10, 10) + lt * 1.3);
  cam(vlerp(V(4, 6, -128), V(3, 7.5, -135), sm(lt / 2.3)), V(0, 17.6, -165), 40, 0.01, t);
  focus = V(0, 0, -150); span = 40;
});
// 4. Mayor Gus winds the clock with the golden key (clock room)
S(L.T03, 'vault', (lt, t) => {
  setClocks(HM(23, 0) + lt * 0.01);
  place(mayor, VX, 0, -47.7, Math.PI); pose(mayor, 'idle', lt, 'smile');
  mayor.rArm.quaternion.setFromEuler(eTmp.set(-128 * D2R, 0, -6 * D2R, 'YXZ'));
  scene.updateMatrixWorld(true);
  keyAt(mayor.rArm, V(0, -2.05, 0.2), [Math.PI / 2 + 0.2, lt * 4.2, 0], 0.9);
  addRot(mayor.head, 0, 62 * sm((lt - 0.8) / 0.5), 0);
  cam(vlerp(V(VX - 6.6, 4.4, -45.6), V(VX - 6.0, 4.5, -46.2), sm(lt / 3.6)), V(VX - 0.2, 4.9, -48.9), 46, 0.01, t);
});
// 5. Pip, late for everything — day street, sprinting
S(L.T04, 'day', (lt, t) => {
  setClocks(HM(8, 5));
  const z = runZ(0, lt, 10, -2);
  place(pip, 9.4, 0.3, z, 0); pose(pip, 'run', t, lt < 2 ? 'shock' : 'smile');
  for (let i = 0; i < 3; i++) { const f = folk[10 + i]; place(f, -9.5, 0.3, z + 8 - i * 6, Math.PI); pose(f, 'walk', t + i, 'neutral'); }
  cam(V(6.6, 2.2, z + 9.5), V(8.8, 4.2, z), 40, 0.02, t);
  focus = V(9, 0, z); span = 22;
});
// 6. The key is gone — clock room at night, Mayor horrified, clock slowing
S(L.T05, 'vault', (lt, t) => {
  setClocks(HM(23, 54) + lt * 0.0008);
  place(mayor, VX + 0.6, 0, -46.6, faceTo(V(VX + 0.6, 0, -46.6), V(VX - 3.6, 0, -40.4)) + 0.15); pose(mayor, 'cover', lt, lt < 0.6 ? 'curious' : 'shock');
  cam(vlerp(V(VX - 4.0, 4.5, -39.8), V(VX - 3.3, 4.5, -41.0), sm(lt / 4)), V(VX + 0.5, 4.3, -47), 42, 0.01, t);
});
// 7. Townsfolk slowing to a stop on the night street
S(L.T06, 'night', (lt, t) => {
  setClocks(HM(23, 59));
  for (let i = 0; i < 8; i++) { const f = folk[i + 4]; const side = i % 2 ? 1 : -1, z0 = 6 - i * 5.5;
    const tt = slowT(lt, 3.1); place(f, side * (i % 4 < 2 ? 9.5 : 3.5), side > 0 && i % 4 < 2 ? 0.3 : 0.03, z0 + tt * 1.6, 0);
    pose(f, 'walk', tt + i * 0.17, lt > 2.4 ? 'shock' : 'neutral'); setFrozen(f, sm((lt - 1.4) / 1.8) * 0.85); }
  cam(V(1.5, 2.4, 22), V(0, 3.8, -6), 46, 0.01, t);
  focus = V(0, 0, -6); span = 30;
});
// 8. Pip runs — Biscuit has the key (front tracking, dog in front)
function dogRun(t, speed = 1) {
  dog.holder.visible = true;
  dog.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 16 * speed + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7; });
  dog.body.position.y = Math.abs(Math.sin(t * 16 * speed)) * 0.18;
  dog.tail.quaternion.copy(dog.tail0); addRot(dog.tail, 0, 0, Math.sin(t * 24) * 35);
  dog.head.quaternion.copy(dog.head0); addRot(dog.head, Math.sin(t * 16) * 5, 0, 0);
}
S(L.T07, 'night', (lt, t) => {
  setClocks(HM(23, 59, 5));
  const dz = runZ(0, lt, 10.5, 2), pz = dz - 6.5;
  dog.holder.position.set(-1.0, 0.03, dz); dog.holder.rotation.y = 0; dogRun(t);
  keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  place(pip, 1.0, 0.03, pz, 0); pose(pip, 'run', t, 'angry');
  cam(V(2.6, 2.7, dz + 9.8), V(-0.3, 2.5, dz - 3.6), 46, 0.02, t);
  focus = V(0, 0, dz - 3); span = 22;
});
// 9. Biscuit thinks it's a game — side tracking, tail wagging
S(L.T08 + 2.2, 'night', (lt, t) => {
  setClocks(HM(23, 59, 10));
  const dz = runZ(-2.2, lt, 10.5, 2 + 10.5 * (L.T08 + 2.2 - L.T07)), pz = dz - 5.5;
  dog.holder.position.set(-1.0, 0.03, dz); dog.holder.rotation.y = 0; dogRun(t);
  keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  place(pip, 0.6, 0.03, pz, 0); pose(pip, 'run', t, 'scared');
  cam(V(-10.4, 2.7, dz + 0.5), V(0.2, 2.5, dz - 2.9), 46, 0.02, t);
  focus = V(0, 0, dz - 2); span = 24;
});
// 10. Problem two — the key flies into the fountain; Pip fishes it out
const FOUNT = V(0, 0, -128);
S(L.T09, 'night', (lt, t) => {
  setClocks(HM(23, 59, 18));
  const dogZ = lerp(-118, -122.6, sm(lt / 0.6));
  dog.holder.position.set(1.8, 0.03, dogZ); dog.holder.rotation.y = Math.PI + 0.2; dogRun(t, lt < 0.7 ? 1 : 0.15);
  if (lt < 0.45) keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  else if (lt < 1.25) { const k = (lt - 0.45) / 0.8; keyAt(scene, V(lerp(1.6, 0.4, k), 2.2 + Math.sin(k * Math.PI) * 3.2 - k * 1.4, lerp(-124, -128.4, k)), [lt * 9, lt * 6, 0], 0.9); }
  else if (lt < 2.6) { keyGroup.visible = false; }
  else { const k = sm((lt - 2.6) / 0.8); keyAt(scene, V(-0.9, lerp(0.7, 3.4, k), -124.9), [0.4, lt * 2, 0.3], 0.9); }
  puffs.forEach((p, i) => { const k = (lt - 1.25 - i * 0.02) / 0.6; p.visible = k > 0 && k < 1; if (p.visible) { p.position.set(0.4 + (hash(i) - 0.5) * 2.2 * k, 1.0 + Math.sin(k * Math.PI) * (1 + hash(i, 1) * 1.5), -128.4 + (hash(i, 2) - 0.5) * 2 * k); p.scale.setScalar(0.4 + k * 0.6); p.material.color.set('#bfe9ff'); p.material.opacity = 0.85 * (1 - k); } });
  const px = lerp(-6, -1.2, sm((lt - 0.8) / 1.2));
  place(pip, px, 0.05, -122.6, faceTo(V(px, 0, -122.6), FOUNT)); pose(pip, lt < 2.0 ? 'run' : 'reach', lt, lt < 2.6 ? 'scared' : 'smile');
  cam(V(-7.5, 3.4, -113.5), V(-0.5, 2.4, -126), 44, 0.01, t);
  focus = V(0, 0, -126); span = 22;
});
// 11a. Problem three — frozen people everywhere; Pip weaves through them
const FROZEN_POS = Array.from({ length: 16 }, (_, i) => [(hash(i) - 0.5) * 22, -133 - hash(i, 1) * 16]);
function frozenCrowd(k = 1, faceKind = 'shock') {
  FROZEN_POS.forEach(([x, z], i) => { const f = folk[i]; if (Math.abs(x) < 2.2 && z > -150) x += x < 0 ? -2.4 : 2.4;
    place(f, x, 0.05, z, (hash(i, 3) - 0.5) * 3); pose(f, 'walk', hash(i, 4) * 1.0, faceKind); setFrozen(f, k); });
}
S(L.T10, 'night', (lt, t) => {
  setClocks(HM(23, 59, 30));
  frozenCrowd();
  const pz = lerp(-129, -146, lt / 2.7), px = Math.sin(lt * 3.2) * 2.2;
  place(pip, px, 0.05, pz, Math.PI + Math.cos(lt * 3.2) * 0.45); pose(pip, 'run', t, 'scared');
  keyAt(pip.rArm, V(0, -2.0, 0.25), [Math.PI / 2, 0, 0], 0.7);
  cam(V(px * 0.4 + 2.5, 3.6, pz + 8.5), V(px * 0.6, 3.6, pz - 3), 46, 0.02, t);
  focus = V(0, 0, pz - 3); span = 24;
});
// 11b. City Hall is locked tight
S(L.T10 + 2.7, 'night', (lt, t) => {
  setClocks(HM(23, 59, 34));
  frozenCrowd();
  place(pip, 0.2, 1.2, -158.3, Math.PI); pose(pip, lt < 0.4 ? 'run' : 'reach', lt, lt < 1.2 ? 'angry' : 'scared');
  addRot(pip.torso, 0, Math.sin(lt * 18) * 3 * sm((lt - 0.5) / 0.3), 0);
  cam(V(-0.7, 3.5, -150.6), V(0.4, 3.7, -159.5), 46, 0.01, t);
  focus = V(0, 0, -156); span = 22;
});
// 12. Squeezes in through a window (exterior side window)
S(L.T11, 'night', (lt, t) => {
  setClocks(HM(23, 59, 38));
  const k = sm((lt - 1.0) / 1.2);
  const rx = lerp(-16.5, -11.4, clamp01(lt / 1.0));
  const x = lt < 1.0 ? rx : lerp(-11.4, -12, k), y = lt < 1.0 ? 0.05 : 0.05 + 2.45 * Math.sin(k * Math.PI / 2) + 0.7 * Math.sin(k * Math.PI), z = lt < 1.0 ? lerp(-151.5, -156.6, lt) : lerp(-156.6, -160.2, k);
  place(pip, x, y, z, lt < 1.0 ? faceTo(V(-16.5, 0, -151.5), V(-11.4, 0, -156.6)) : Math.PI - 0.1); pose(pip, lt < 1.0 ? 'run' : 'reach', lt < 1.0 ? t : lt, 'curious');
  if (lt >= 1.0) addRot(pip.torso, 35 * k, 0, 0);
  if (k > 0.78) pip.holder.visible = false;
  cam(vlerp(V(-21.5, 3.0, -145.5), V(-18.5, 3.8, -150.5), sm((lt - 2.0) / 2.1)), V(-11.2, 3.6, -159.0), 46, 0.01, t);
  focus = V(-10, 0, -156); span = 22;
});
// 13. Inside: the clock's real secret — aisle of glowing jars
S(L.T11 + 4.1, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 42));
  place(pip, VX, 0, lerp(22, 14, lt / 4.9), Math.PI); pose(pip, 'walk', t, 'curious');
  addRot(pip.head, 0, Math.sin(lt * 1.2) * 35, 0);
  cam(vlerp(V(VX + 0.8, 7.5, 36), V(VX + 0.6, 6.2, 28), sm(lt / 4.9)), V(VX, 5, -20), 46, 0.01, t);
});
// 14. One jar for every person in town — slow pan along a shelf
S(L.T12 + 4.0, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 46));
  const z = lerp(4, -12, lt / 4.1);
  cam(V(VX - 2.2, 4.4, z), V(VX - 7.4, 4.0, z - 5), 44, 0.01, t);
});
// 15. Every jar is empty... except one: Pip's
S(L.T13, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 49));
  jarState.fill = z => 1 - clamp01((lt * 26 - (40 - z)) / 6);
  place(pip, VX - 1.4, 0, -36.5, Math.PI + 0.25); pose(pip, 'idle', lt, lt < 1.2 ? 'shock' : 'curious');
  cam(vlerp(V(VX + 1.2, 6.5, -16), V(VX + 0.5, 4.2, -38.5), sm((lt - 0.6) / 2.6)), V(VX, 3.6, -44), 42, 0.01, t);
});
// 16. Ten seconds to midnight — wall clock close-up
S(L.T14, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 50) + lt / 3600);
  cam(vlerp(V(VX + 1.2, 5.4, -43.4), V(VX + 0.7, 5.5, -45.0), sm(lt / 3.8)), V(VX, 5.6, -50.2), 40, 0.01, t);
});
// 17. The choice — Pip holds his jar in front of the clock
S(L.T14 + 3.8, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 54) + lt / 3600);
  jarOne.grp.position.set(VX, 2.4, -44); jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', lt, lt < 1.5 ? 'scared' : 'angry');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), 0);
  cam(vlerp(V(VX - 1.5, 4.9, -49.3), V(VX - 1.0, 4.8, -48.6), sm(lt / 3.3)), headPos(pip).add(V(0, -0.3, 0)), 42, 0.01, t);
});
// 18. He doesn't even hesitate — lid off, heroic low angle
S(L.T15, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 58) + lt / 3600);
  jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', lt, 'angry');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), sm((lt - 0.5) / 0.6));
  cam(V(VX - 2.4, 1.7, -49.3), V(VX + 0.2, 4.5, -45.6), 46, 0.01, t);
});
// 19. The clock ticks, the town wakes... and Pip freezes
S(L.T16, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  const k = sm(lt / 1.2);
  setClocks(HM(23, 59, 59) + (lt > 1.2 ? (lt - 1.2) / 3600 : 0));
  jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', 0.2, lt < 1.7 ? 'angry' : 'shock');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), 1);
  const src = pipJar.grp.getWorldPosition(V()).add(V(0, 0.9, 0)), dst = V(VX, 5.6, -50.0);
  const list = []; for (let i = 0; i < 70; i++) { const u = ((lt * 1.6 + i / 70) % 1); if (lt > 1.3) continue;
    list.push({ pos: vlerp(src, dst, u).add(V(Math.sin(i * 1.7 + lt * 9) * 0.25 * (1 - u), Math.sin(u * Math.PI) * 0.8, 0)), s: 0.22 * (1 - u * 0.6) }); }
  setMass(list);
  wallClock.g.children[0].material.emissiveIntensity = 0.35 + 1.6 * Math.max(0, Math.sin(clamp01((lt - 1.0) / 0.8) * Math.PI));
  grade.uniforms.flash.value = lt > 1.1 && lt < 1.6 ? 0.3 * Math.sin((lt - 1.1) / 0.5 * Math.PI) : 0;
  setFrozen(pip, sm((lt - 1.6) / 1.2));
  cam(V(VX + 4.2, 4.4, -39.5), V(VX - 0.4, 4.6, -47.5), 46, 0.01, t);
});
// 20. Mayor Gus gives one second of his own (plaza, thawing crowd)
function giveOrb(ch, lt, start, i0, list) { const k = (lt - start) / 1.6; if (k <= 0) return;
  const p = ch.torso.localToWorld(V(0, 1.2, 0.7)); const dst = V(0, 17.8, -165);
  const u = sm(k); list.push({ pos: vlerp(p, dst, u * u).add(V(Math.sin(k * 7 + i0) * 0.4, Math.sin(u * Math.PI) * 2.5, 0)), s: 0.42 * (k < 0.15 ? k / 0.15 : 1) }); }
S(L.T17, 'night', (lt, t) => {
  setClocks(HM(0, 0, 3) + lt / 3600);
  frozenCrowd(1 - sm(lt / 1.4), lt < 1.0 ? 'shock' : 'smile');
  place(mayor, 0.6, 0.05, -121.5, 0.2); pose(mayor, lt < 1.1 ? 'idle' : 'present', lt, lt < 1.1 ? 'curious' : 'smile');
  scene.updateMatrixWorld(true);
  const list = []; giveOrb(mayor, lt, 1.2, 0, list); setMass(list);
  cam(vlerp(V(2.4, 4.8, -114.8), V(2.0, 4.7, -116.2), sm(lt / 3.2)), V(0.5, 4.6, -121.5), 42, 0.01, t);
  focus = V(0, 0, -122); span = 22;
});
// 21. Then Grandma, the baker... the whole town (wide)
S(L.T17 + 3.25, 'night', (lt, t) => {
  setClocks(HM(0, 0, 6) + lt / 3600);
  frozenCrowd(0, 'smile');
  place(mayor, 0.6, 0.05, -121.5, 0.2); pose(mayor, 'present', lt, 'smile');
  place(gran, -4.2, 0.05, -119.5, 0.3); pose(gran, 'present', lt, 'smile');
  place(baker, 4.6, 0.05, -119.2, -0.3); pose(baker, 'present', lt, 'smile');
  scene.updateMatrixWorld(true);
  const list = []; giveOrb(gran, lt, 0.1, 1, list); giveOrb(baker, lt, 0.6, 2, list);
  folk.slice(0, 16).forEach((f, i) => giveOrb(f, lt, 1.1 + hash(i, 9) * 1.2, i + 3, list));
  setMass(list);
  cam(vlerp(V(0, 5.5, -101), V(0, 10.5, -97), sm(lt / 3.8)), vlerp(V(0, 5, -125), V(0, 11, -150), sm(lt / 3.8)), 48, 0.01, t);
  focus = V(0, 0, -128); span = 36;
});
// 22. One second each — the seconds pour down onto frozen Pip
S(L.T18, 'vault', (lt, t) => {
  jarState.fill = z => clamp01((lt * 30 - (z + 40)) / 8);
  setClocks(HM(0, 0, 9) + lt / 3600);
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', 0.2, 'shock'); setFrozen(pip, 1 - sm((lt - 0.9) / 1.3));
  const list = []; for (let i = 0; i < 90; i++) { const u = ((lt * 0.9 + hash(i)) % 1); list.push({ pos: V(VX + (hash(i, 1) - 0.5) * 3.2 * (1 - u), 14.5 - u * 10.2, -45.6 + (hash(i, 2) - 0.5) * 3 * (1 - u)), s: 0.2 + hash(i, 3) * 0.15 }); }
  setMass(list);
  cam(V(VX - 3.8, 3.4, -40.2), V(VX + 0.2, 5.2, -45.6), 46, 0.01, t);
});
// 23. Pip opens his eyes... and he's early (clock now 11:58)
S(L.T19, 'vault', (lt, t) => {
  jarState.fill = () => 1;
  setClocks(HM(23, 58) + lt / 3600);
  place(pip, VX + 0.3, 0, -45.6, 0); pose(pip, lt < 1.6 ? 'idle' : 'cheer', lt, lt < 0.7 ? 'neutral' : 'laugh');
  place(mayor, VX - 2.4, 0, -42.8, Math.PI - 0.6); pose(mayor, 'laugh', lt, 'laughTear');
  place(gran, VX + 2.6, 0, -42.4, Math.PI + 0.6); pose(gran, 'laugh', lt + 0.2, 'laugh');
  cam(vlerp(V(VX + 0.6, 4.6, -40.4), V(VX + 0.4, 4.5, -41.6), sm(lt / 4.3)), V(VX + 0.2, 4.3, -45.6), 44, 0.01, t);
});
// 24a. The whole town celebrates in the plaza
S(L.T20, 'night', (lt, t) => {
  setClocks(HM(23, 58, 30) + lt / 3600);
  place(pip, 0, 0.05, -118, 0); pose(pip, 'cheer', lt, 'laugh');
  place(mayor, -2.6, 0.05, -119.5, 0.3); pose(mayor, 'laughHard', lt, 'laughTear');
  place(gran, 2.6, 0.05, -119.2, -0.3); pose(gran, 'cheer', lt + 0.15, 'laugh');
  place(baker, 5.2, 0.05, -120.5, -0.4); pose(baker, 'cheer', lt + 0.3, 'laugh');
  dog.holder.visible = true; dog.holder.position.set(-1.6, 0.05, -116.2); dog.holder.rotation.y = 0.4; dogRun(t * 0.3, 0.2);
  for (let i = 0; i < 20; i++) { const f = folk[i], a = i * 2.399, r = 6 + (i % 5) * 2; place(f, Math.cos(a) * r * 1.4, 0.05, -127 + Math.sin(a) * r * 0.4, faceTo(V(Math.cos(a) * r * 1.4, 0, -127), V(0, 0, -104))); pose(f, i % 2 ? 'cheer' : 'laugh', t + i * 0.1, 'laugh'); }
  const list = []; for (let i = 0; i < 120; i++) list.push({ pos: V((hash(i) - 0.5) * 40, (lt * (1.5 + hash(i, 1) * 2) + hash(i, 2) * 20) % 20, -122 + (hash(i, 3) - 0.5) * 26), s: 0.25 + hash(i, 4) * 0.25 });
  setMass(list);
  cam(vlerp(V(0.9, 5.2, -105.5), V(0.6, 5.0, -107.5), sm(lt / 3.7)), V(0, 3.6, -119), 46, 0.01, t);
  focus = V(0, 0, -120); span = 26;
});
// 24b. Crane up to the glowing clock (ends on 11:58)
S(L.T20 + 3.75, 'night', (lt, t) => {
  setClocks(HM(23, 58, 34) + lt / 3600);
  const u = sm(lt / (END - L.T20 - 3.75));
  place(pip, 0, 0.05, -118, 0); pose(pip, 'cheer', lt + 3.75, 'laugh');
  for (let i = 0; i < 24; i++) { const f = folk[i], a = i * 2.399, r = 6 + (i % 5) * 2; place(f, Math.cos(a) * r * 1.4, 0.05, -124 + Math.sin(a) * r * 0.5, 0); pose(f, i % 2 ? 'cheer' : 'laugh', t + i * 0.1, 'laugh'); }
  const list = []; for (let i = 0; i < 140; i++) list.push({ pos: V((hash(i) - 0.5) * 44, (lt * (1.5 + hash(i, 1) * 2) + hash(i, 2) * 24) % 24, -124 + (hash(i, 3) - 0.5) * 30), s: 0.25 + hash(i, 4) * 0.3 });
  setMass(list);
  cam(vlerp(V(0, 4, -104), V(0, 15.5, -132), u), vlerp(V(0, 4.5, -120), V(0, 17.6, -165), u), 46, 0.01, t);
  focus = V(0, 0, -135); span = 40;
});

// Pip's jar held in hand (separate from the pedestal jar)
const pipJar = (() => { const grp = jarOne.grp.clone(true); grp.scale.setScalar(1.0); scene.add(grp);
  const lid = grp.children[1], orb = grp.children[2]; return { grp, lid, orb }; })();
function showPipJar(parent, pos, open) {
  parent.add(pipJar.grp); pipJar.grp.position.copy(pos); pipJar.grp.rotation.set(-Math.PI / 2 + 0.25, 0, 0); pipJar.grp.visible = true;
  pipJar.lid.position.set(-open * 0.9, open * 0.7, open * 0.4); pipJar.lid.rotation.z = open * 1.4;
  pipJar.orb.scale.setScalar(1 + open * 0.8); pipJar.orb.visible = true;
}

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; setFrozen(c, 0); });
  heroBubbles.forEach(b => (b.visible = false)); puffs.forEach(p => (p.visible = false));
  dog.holder.visible = false; massBubbles.count = 0; grade.uniforms.flash.value = 0;
  keyGroup.visible = false; pipJar.grp.visible = false; jarOne.grp.visible = true;
  jarOne.lid.position.set(0, 0, 0); jarOne.lid.rotation.set(0, 0, 0); jarOne.orb.visible = true; jarOne.orb.scale.setScalar(1.3);
  cloth.visible = false; lawSign.visible = true; entrySign.visible = true;
  wallClock.g.children[0].material.emissiveIntensity = 0.35;
  jarState.fill = () => 1;
  applyMode(sh.mode);
  if (t >= L.T14 + 3.8) jarOne.grp.visible = false;
  sh.fn(lt, t);
  if (sh.mode === 'vault') {
    vaultJars.forEach((j, i) => {
      const f = clamp01(jarState.fill(j.pos.z));
      jarLids.setMatrixAt(i, _m4.compose(j.pos, _q.identity(), _s.setScalar(1)));
      jarOrbs.setMatrixAt(i, _m4.compose(V(j.pos.x, j.pos.y + 0.5, j.pos.z), _q.identity(), _s.setScalar(Math.max(0.0001, f * (0.85 + j.seed * 0.25)))));
    });
    jarLids.instanceMatrix.needsUpdate = true; jarOrbs.instanceMatrix.needsUpdate = true;
    gears.forEach((g, i) => { g.g.rotation.z = g.dir * t * 0.6 / g.s; });
  }
  moon.position.copy(camera.position).add(V(-160, 220, -380));
  stars.position.copy(camera.position);
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 140); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();
}

renderAt(+(params.get('t') || 0));
window.renderAt = renderAt;
window.END = END; window.FPS = FPS;
window.SHOT_STARTS = SHOTS.map(s => s.t0);
window.ready = true;
})().catch(e => { document.body.dataset.error = String(e.stack || e); console.error(e); });
