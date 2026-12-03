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

