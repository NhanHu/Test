// "Empty Hands" — 4 s test: Kai touches the Forge Stone, it glows... and gives him nothing.
// Saved preset (ACES 0.98, VSM sun, GTAO, light bloom, grade, SMAA). Gesture-only staging, no locomotion.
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
import ASSETS_B64 from './forge_model.js';
import { makeClip } from './animations.js';
import WORDS from './forge_words.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = 4.0;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 2027;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const range = (a, b) => a + rnd() * (b - a);
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vlerp = (a, b, k) => a.clone().lerp(b, k);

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
scene.background = gradientTex([[0, '#1560d8'], [0.45, '#3f8eed'], [0.8, '#8cc6f7'], [1, '#d4ecff']]);
scene.fog = new THREE.Fog(0xbfdffb, 150, 520);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8aa866, 1.5);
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
gtao.blendIntensity = 0.6;
gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(RW, RH), 0.22, 0.4, 1.7);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, vig: { value: 0.28 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig,flash;varying vec2 vUv;
    void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));
    c.rgb=mix(vec3(l),c.rgb,sat);vec2 d=vUv-.5;d.x*=.75;c.rgb*=1.-vig*smoothstep(.25,.85,length(d)*1.4);
    c.rgb=mix(c.rgb,vec3(1.,.85,.6),flash);gl_FragColor=c;}`,
});
composer.addPass(grade);
composer.addPass(new SMAAPass(RW, RH));

// ---------------------------------------------------------------- materials
const matCache = new Map();
function mat(slot, hex, extra = {}) {
  const key = slot + hex + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0, ...extra }));
  return matCache.get(key);
}
const RUNE = new THREE.MeshStandardMaterial({ color: '#ffb35a', roughness: 0.4, emissive: new THREE.Color('#ff8a1e'), emissiveIntensity: 0.6 });
const SPECIAL = {
  Window: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.2, envMapIntensity: 2.5 }),
  Lamp: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff2c0'), emissiveIntensity: 0.6 }),
  Cloud: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 }),
  Rune: RUNE,
  Steel: new THREE.MeshStandardMaterial({ color: '#d4d9e0', roughness: 0.25, metalness: 0.75, envMapIntensity: 1.6 }),
  Gold: new THREE.MeshStandardMaterial({ color: '#E8B931', roughness: 0.3, metalness: 0.7 }),
  Crystal: new THREE.MeshStandardMaterial({ color: '#9feaff', roughness: 0.1, metalness: 0.1, emissive: new THREE.Color('#4fd6ff'), emissiveIntensity: 1.2 }),
  inst: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
};
const DEF = {
  Wall: '#9FC7B5', Trim: '#FFFFFF', Roof: '#5B6170', Window: '#a9d8f5', Door: '#B5533C', Foundation: '#8E8A84',
  Porch: '#CDBBA0', Metal: '#3A3D44', Trunk: '#7A5233', Leaves: '#5DB648', PineLeaves: '#2F7A45', Bush: '#4FA43F',
  Lamp: '#FFF4C8', Brick: '#A9553F', Cloud: '#FFFFFF', Wood: '#8A5A35', SignBoard: '#FFFFFF',
  Rock: '#8C8F96', RockDark: '#5F626A', Plinth: '#BDB6A8', Moss: '#5E8C3A', Grip: '#5A3A22', HammerHead: '#4B5260',
  String: '#EDE6D6', PanBlack: '#2A2B30', HatBand: '#ffffff',
};

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const speckle = (g, w, h, n, colors, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colors); g.fillRect(rnd() * w, rnd() * h, size, size); } };

// ---------------------------------------------------------------- faces
const INK = '#16161c';
function drawFace(k) {
  return canvasTex(512, 512, g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const eye = (x, y, rx, ry) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.26, 0, 0, 7); g.fill(); };
    const brow = (x1, y1, x2, y2, w = 18) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const arcLine = (x, y, r, a0, a1, w = 12) => { g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    const happyEyes = () => { arcLine(200, 248, 28, 1.15 * Math.PI, 1.85 * Math.PI, 14); arcLine(312, 248, 28, 1.15 * Math.PI, 1.85 * Math.PI, 14); };
    const openSmile = (y = 300, w = 70, h = 70) => {
      const path = () => { g.beginPath(); g.moveTo(256 - w, y); g.quadraticCurveTo(256, y + 8, 256 + w, y); g.quadraticCurveTo(256 + w * 0.8, y + h * 1.3, 256, y + h * 1.25); g.quadraticCurveTo(256 - w * 0.8, y + h * 1.3, 256 - w, y); };
      g.fillStyle = '#3a1418'; path(); g.fill();
      g.save(); path(); g.clip(); g.fillStyle = '#fff'; g.fillRect(150, y, 220, 18); g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(256, y + h * 1.15, w * 0.5, 22, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = INK; g.lineWidth = 9; path(); g.stroke();
    };
    if (k === 'neutral') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); arcLine(256, 296, 42, 0.25 * Math.PI, 0.75 * Math.PI, 11); }
    else if (k === 'hopeful') { eye(200, 232, 22, 34); eye(312, 232, 22, 34); brow(166, 176, 230, 168, 14); brow(346, 176, 282, 168, 14); arcLine(256, 292, 46, 0.2 * Math.PI, 0.8 * Math.PI, 12); }
    else if (k === 'smile') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); arcLine(256, 286, 56, 0.18 * Math.PI, 0.82 * Math.PI, 12); }
    else if (k === 'awe') { eye(200, 232, 24, 36); eye(312, 232, 24, 36); brow(162, 168, 228, 156, 14); brow(350, 168, 284, 156, 14); g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(256, 334, 26, 30, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    else if (k === 'laugh') { happyEyes(); openSmile(300, 74, 66); }
    else if (k === 'empty') { // blank stare: small dot eyes, flat worried brows, little wobbly mouth
      eye(204, 244, 15, 22); eye(308, 244, 15, 22); brow(162, 192, 230, 180, 13); brow(350, 192, 282, 180, 13);
      g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(222, 326); g.bezierCurveTo(240, 316, 262, 334, 290, 322); g.stroke(); }
    else if (k === 'proud') { arcLine(200, 242, 26, 1.1 * Math.PI, 1.9 * Math.PI, 13); arcLine(312, 242, 26, 1.1 * Math.PI, 1.9 * Math.PI, 13); brow(168, 196, 230, 190, 12); brow(344, 196, 282, 190, 12); arcLine(256, 284, 52, 0.15 * Math.PI, 0.85 * Math.PI, 11);
      g.strokeStyle = '#9a8c7c'; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 120, 236); g.lineTo(256 + s * 140, 226); g.stroke(); } }
  });
}
const FACES = {};
for (const k of ['neutral', 'hopeful', 'smile', 'awe', 'laugh', 'empty', 'proud'])
  FACES[k] = new THREE.MeshStandardMaterial({ map: drawFace(k), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });

// ---------------------------------------------------------------- kit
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
function scatter(baked, items, { cast = true, receive = true } = {}) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
  for (const [slot, geo] of Object.entries(baked)) {
    const im = new THREE.InstancedMesh(geo, SPECIAL[slot] || SPECIAL.inst, items.length);
    items.forEach((it, i) => {
      q.setFromAxisAngle(V(0, 1, 0), it.rotY || 0); s.setScalar(it.scale || 1);
      im.setMatrixAt(i, m4.compose(it.pos, q, s));
      if (!SPECIAL[slot] || SPECIAL[slot] === SPECIAL.inst) im.setColorAt(i, col.set((it.colors && it.colors[slot]) || DEF[slot] || '#ffffff'));
    });
    im.castShadow = cast; im.receiveShadow = receive; im.computeBoundingSphere(); scene.add(im);
  }
}
function meshGroup(baked, colors = {}) {
  const g = new THREE.Group();
  for (const [slot, geo] of Object.entries(baked)) {
    const m = new THREE.Mesh(geo, SPECIAL[slot] || mat('p', colors[slot] || DEF[slot] || '#fff'));
    m.castShadow = true; m.receiveShadow = true; m.name = slot; g.add(m);
  }
  return g;
}
const bin = Uint8Array.from(atob(ASSETS_B64), c => c.charCodeAt(0)).buffer;
const gltf = await new Promise((res, rej) => new GLTFLoader().parse(bin, '', res, rej));
const G = n => gltf.scene.getObjectByName(n);
const kit = { Adult: G('CharacterAdult'), acc: {} };
for (const n of ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Messy', 'Buzz', 'TallBun', 'SpaceBuns']) { const a = G('Acc_' + n); a.position.set(0, 0, 0); a.updateMatrixWorld(true); kit.acc[n] = a; }
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'ForgeStone', 'Hammer', 'Sword', 'Bow', 'Pan', 'Staff']) kit[n] = bake(G(n));

// ---------------------------------------------------------------- clips (gestures only)
const rest = { Torso: [0, 0, 0], Head: [0, 0, 0], LeftArm: [0, 0, 0], RightArm: [0, 0, 0], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], pos: [0, 0, 0] };
const at = (t, p) => ({ ...rest, ...p, t });
const CL = {};
CL.idle = makeClip('idle', 2.4, [
  at(0, { LeftArm: [0, 0, 4], RightArm: [0, 0, -4] }),
  at(1.2, { Torso: [-2, 0, 0], LeftArm: [3, 0, 7], RightArm: [3, 0, -7], Head: [-3, 8, 0], pos: [0, 0.03, 0] }),
  at(2.4, { LeftArm: [0, 0, 4], RightArm: [0, 0, -4] }),
]);
// Kai: palm flat on the stone, breathing; slight lean in
CL.touch = makeClip('touch', 1.6, [
  at(0, { RightArm: [-96, 0, -4], LeftArm: [4, 0, 6], Torso: [6, 0, 0], Head: [-6, 0, 0] }),
  at(0.8, { RightArm: [-97, 0, -4], LeftArm: [6, 0, 8], Torso: [7, 0, 0], Head: [-8, 0, 0], pos: [0, 0.02, 0] }),
  at(1.6, { RightArm: [-96, 0, -4], LeftArm: [4, 0, 6], Torso: [6, 0, 0], Head: [-6, 0, 0] }),
]);
// Kai: both hands out, looking down at empty palms, then a tiny shrug
CL.palms = makeClip('palms', 1.0, [
  at(0, { RightArm: [-58, -10, -4], LeftArm: [-58, 10, 4], Head: [18, 0, 0], Torso: [4, 0, 0] }),
  at(0.45, { RightArm: [-64, -12, -6], LeftArm: [-64, 12, 6], Head: [20, 0, 4], Torso: [4, 0, 0] }),
  at(0.75, { RightArm: [-56, -14, -18], LeftArm: [-56, 14, 18], Head: [6, 0, 8], Torso: [2, 0, 0], pos: [0, 0.1, 0] }),
  at(1.0, { RightArm: [-56, -14, -18], LeftArm: [-56, 14, 18], Head: [4, 0, 9], Torso: [2, 0, 0], pos: [0, 0.08, 0] }),
]);
// Odette: arms raised over the stone, slow sway
CL.invoke = makeClip('invoke', 2.0, [
  at(0, { LeftArm: [-160, 0, 22], RightArm: [-160, 0, -22], Head: [-14, 0, 0], Torso: [-4, 0, 0] }),
  at(1.0, { LeftArm: [-166, 0, 28], RightArm: [-166, 0, -28], Head: [-16, 0, 0], Torso: [-5, 0, 0], pos: [0, 0.04, 0] }),
  at(2.0, { LeftArm: [-160, 0, 22], RightArm: [-160, 0, -22], Head: [-14, 0, 0], Torso: [-4, 0, 0] }),
]);
// Rex: hammer on shoulder, head thrown back laughing, left hand on belly
CL.rexLaugh = makeClip('rexLaugh', 0.44, [
  at(0, { RightArm: [-40, 0, 0], LeftArm: [-46, 0, -6], Torso: [-10, 0, 3], Head: [-26, 0, 5] }),
  at(0.22, { RightArm: [-40, 0, 0], LeftArm: [-42, 0, -5], Torso: [-5, 0, -3], Head: [-16, 0, -5], pos: [0, 0.1, 0] }),
  at(0.44, { RightArm: [-40, 0, 0], LeftArm: [-46, 0, -6], Torso: [-10, 0, 3], Head: [-26, 0, 5] }),
]);
// crowd: weapon raised and shaken while laughing
CL.raiseLaugh = makeClip('raiseLaugh', 0.5, [
  at(0, { RightArm: [-165, 0, -12], LeftArm: [-40, 0, -18], Torso: [-6, 0, 3], Head: [-18, 0, 4] }),
  at(0.25, { RightArm: [-158, 0, -16], LeftArm: [-36, 0, -16], Torso: [-2, 0, -3], Head: [-10, 0, -4], pos: [0, 0.08, 0] }),
  at(0.5, { RightArm: [-165, 0, -12], LeftArm: [-40, 0, -18], Torso: [-6, 0, 3], Head: [-18, 0, 4] }),
]);
CL.holdWatch = makeClip('holdWatch', 2.0, [
  at(0, { RightArm: [-40, 0, -6], LeftArm: [2, 0, 6], Head: [-4, 0, 0] }),
  at(1.0, { RightArm: [-42, 0, -7], LeftArm: [4, 0, 8], Head: [-6, 6, 0], pos: [0, 0.03, 0] }),
  at(2.0, { RightArm: [-40, 0, -6], LeftArm: [2, 0, 6], Head: [-4, 0, 0] }),
]);
CL.lean = makeClip('lean', 1.2, [
  at(0, { RightArm: [-30, 0, -6], LeftArm: [-20, 0, 6], Torso: [8, 0, 0], Head: [-10, 0, 0] }),
  at(0.6, { RightArm: [-32, 0, -7], LeftArm: [-22, 0, 7], Torso: [10, 0, 0], Head: [-12, 0, 0], pos: [0, 0.02, 0] }),
  at(1.2, { RightArm: [-30, 0, -6], LeftArm: [-20, 0, 6], Torso: [8, 0, 0], Head: [-10, 0, 0] }),
]);

// ---------------------------------------------------------------- characters
const chars = [];
function makeChar(o) {
  const c = kit.Adult.clone(true);
  const slots = { Skin: o.skin, Shirt: o.shirt, ArmLower: o.sleeves ? o.shirt : o.skin, Pants: o.pants, Shoes: o.shoes || '#2a2a30' };
  c.traverse(m => {
    if (!m.isMesh) return;
    let col = slots[m.material.name] || '#ff00ff';
    if (o.tank && (m.name === 'LeftArm' || m.name === 'RightArm')) col = o.skin;
    m.material = mat('c', col); m.castShadow = m.receiveShadow = true;
  });
  const head = c.getObjectByName('Head');
  if (o.hair) {
    const a = kit.acc[o.hair].clone(true); a.position.set(0, 0, 0);
    a.traverse(m => { if (m.isMesh) { m.material = mat('c', m.material.name === 'HatBand' ? (o.band || '#ffffff') : o.hairColor); m.castShadow = m.receiveShadow = true; } });
    head.add(a);
  }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), FACES[o.face || 'neutral']);
  face.position.set(0, 0.68, 0.656); head.add(face);
  const holder = new THREE.Group(); holder.add(c); holder.scale.setScalar(o.scale || 1); scene.add(holder);
  const ch = { holder, root: c, head, face, mixer: new THREE.AnimationMixer(c), actions: {}, cur: null,
    torso: c.getObjectByName('Torso'), rArm: c.getObjectByName('RightArm'), lArm: c.getObjectByName('LeftArm') };
  chars.push(ch); return ch;
}
const BLEND = 0.22;
let NOW = 0;
function pose(ch, clip, time, face) {
  const act = (ch.actions[clip] ||= ch.mixer.clipAction(CL[clip]));
  const fresh = ch.lastSeen === undefined || NOW < ch.lastSeen || NOW - ch.lastSeen > 0.1;
  if (ch.cur !== clip) { if (ch.cur && !fresh) { ch.prev = ch.cur; ch.prevTime = ch.curTime; ch.switchAt = NOW; } else ch.prev = null; ch.cur = clip; }
  else if (fresh) ch.prev = null;
  ch.lastSeen = NOW; ch.curTime = time;
  let k = 1;
  if (ch.prev) { k = ease((NOW - ch.switchAt) / BLEND); if (k >= 1) ch.prev = null; }
  for (const [name, a] of Object.entries(ch.actions)) if (name !== clip && name !== ch.prev) a.stop();
  const wrap = (c, t) => { const d = CL[c].duration; return ((t % d) + d) % d; };
  act.enabled = true; act.play(); act.time = wrap(clip, time); act.setEffectiveWeight(k);
  if (ch.prev) { const pa = ch.actions[ch.prev]; pa.enabled = true; pa.play(); pa.time = wrap(ch.prev, ch.prevTime + (NOW - ch.switchAt)); pa.setEffectiveWeight(1 - k); }
  ch.mixer.update(0);
  if (face) ch.face.material = FACES[face];
  ch.holder.visible = true;
}
function place(ch, x, y, z, rotY = 0) { ch.holder.position.set(x, y, z); ch.holder.rotation.y = rotY; }
// held props: grip at the bottom of the fist (arm-local), item axis along arm-local -Y when rx = PI (points up when arm is raised)
const HAND = V(0, -1.92, 0.05);
function hold(ch, baked, colors, rot, s = 1, side = 'r') {
  const g = meshGroup(baked, colors); g.position.copy(HAND); g.rotation.set(...rot); g.scale.setScalar(s);
  (side === 'r' ? ch.rArm : ch.lArm).add(g); return g;
}

// ---- cast (all new designs)
const kai = makeChar({ skin: '#C98E5F', shirt: '#6B7A3A', sleeves: true, pants: '#8A7B57', shoes: '#5A3A22', hair: 'Messy', hairColor: '#17151a', band: '#C9CDD4', face: 'hopeful' });
{ // open jacket over a white tee, hood, bandaged knuckle
  const tee = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.05, 0.06), mat('c', '#F4F4F2')); tee.position.set(0, 1.12, 0.5); kai.torso.add(tee);
  const zipL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.07), mat('c', '#4E5A28')); zipL.position.set(-0.45, 1.12, 0.51); kai.torso.add(zipL);
  const zipR = zipL.clone(); zipR.position.x = 0.45; kai.torso.add(zipR);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 0.7), mat('c', '#5E6C31')); hood.position.set(0, 2.15, -0.5); hood.castShadow = true; kai.torso.add(hood);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 1.0), mat('c', '#F3EBDD')); band.position.set(0, -1.55, 0); kai.rArm.add(band);
}
const rex = makeChar({ skin: '#F0C3A0', shirt: '#1F2A4A', tank: true, pants: '#2F4A6E', shoes: '#1a1a1e', hair: 'Buzz', hairColor: '#C0492B', face: 'laugh', scale: 1.06 });
{ // gold chain + fingerless gloves
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 28), SPECIAL.Gold); chain.rotation.x = Math.PI / 2 + 0.55; chain.position.set(0, 2.05, 0.18); rex.torso.add(chain);
  for (const arm of [rex.rArm, rex.lArm]) { const gl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 1.0), mat('c', '#1b1b20')); gl.position.set(0, -1.72, 0); arm.add(gl); }
}
// hammer on the right shoulder, parented to the torso: grip at the right fist (arm x=-40), head behind the shoulder, clear of the arm
const hammer = meshGroup(kit.Hammer); rex.torso.add(hammer);
{ const hand = V(-1.5, 1.9 - 1.92 * Math.cos(40 * Math.PI / 180), 1.92 * Math.sin(40 * Math.PI / 180) + 0.1), head = V(-2.7, 3.1, -1.0);
  hammer.position.copy(hand); hammer.quaternion.setFromUnitVectors(V(0, 1, 0), head.clone().sub(hand).normalize()); hammer.rotateY(0.5); }
const odette = makeChar({ skin: '#E8C4A6', shirt: '#6B2E6B', sleeves: true, pants: '#6B2E6B', shoes: '#3a2238', hair: 'TallBun', hairColor: '#F2F0EC', band: '#E8B931', face: 'proud' });
{ const trim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.3, 0.06), SPECIAL.Gold); trim.position.set(0, 1.15, 0.51); odette.torso.add(trim);
  for (const leg of ['LeftLeg', 'RightLeg']) { const robe = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.0, 1.08), mat('c', '#5E2860')); robe.position.set(0, -1.05, 0); odette.root.getObjectByName(leg).add(robe); } }
hold(odette, kit.Staff, {}, [Math.PI, 0, 0], 0.95);

const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob'];
const WEAP = ['Sword', 'Bow', 'Sword', 'Pan', 'Sword', 'Bow'];
const folk = [];
for (let i = 0; i < 22; i++) {
  const f = makeChar({ skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.4, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']),
    hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'smile', scale: range(0.95, 1.03) });
  f.weapon = WEAP[i % WEAP.length];
  // weapon held upright when the arm is raised; bow held as a bow (string toward the body)
  f.prop = hold(f, kit[f.weapon], {}, f.weapon === 'Bow' ? [Math.PI, Math.PI / 2, 0] : [Math.PI, 0, 0], f.weapon === 'Pan' ? 0.9 : 1);
  folk.push(f);
}

// ---------------------------------------------------------------- world: Forgeton square
const STONE_S = 2.0, TOP = 1.45 * STONE_S, STEP1 = 1.0 * STONE_S;
const stone = meshGroup(kit.ForgeStone); stone.scale.setScalar(STONE_S); scene.add(stone);
const glowLight = new THREE.PointLight(0xff9a3c, 0, 26, 1.4); glowLight.position.set(0, 7.4, 4.6); scene.add(glowLight);
const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
halo.position.set(0, 7.2, 3.4); scene.add(halo);
// rising sparks
const sparkGeo = new THREE.OctahedronGeometry(0.09, 0);
const sparks = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial({ color: '#ffd28a', toneMapped: false }), 80);
sparks.frustumCulled = false; scene.add(sparks);
const sparkSeeds = Array.from({ length: 80 }, () => ({ a: range(0, 6.28), r: range(1.6, 3.2), h: range(2, 9), sp: range(1.2, 2.6), ph: range(0, 1) }));
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function setSparks(k, t) {
  sparkSeeds.forEach((p, i) => {
    const life = (t * p.sp * 0.35 + p.ph) % 1, y = TOP + life * p.h, sc = k * Math.sin(life * Math.PI) * 1.4;
    sparks.setMatrixAt(i, _m4.compose(V(Math.cos(p.a + life) * p.r, y, Math.sin(p.a + life) * p.r * 0.8), _q, _s.setScalar(Math.max(sc, 1e-4))));
  });
  sparks.instanceMatrix.needsUpdate = true;
}
function setGlow(k, t) {
  RUNE.emissiveIntensity = (t < 2.2 ? 0.6 : 0.05) + k * 7.5; RUNE.color.set(t < 2.2 ? '#ffb35a' : '#9a7a52');
  glowLight.intensity = k * 140;
  halo.material.opacity = 0.16 * k; halo.scale.setScalar(1.2 + k * 1.3 + Math.sin(t * 9) * 0.08 * k);
  setSparks(k, t);
}
{
  const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#58ab3f', '#6cc24f', '#5fb444', '#72c957'], 3); }, [140, 140]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c6bdad', '#d6cebf', '#c1b8a8'], 2); g.fillStyle = '#bfb6a6'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w / 2, h / 2, w / 2, 5); }, [22, 22]);
  const pave = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 }));
  pave.rotation.x = -Math.PI / 2; pave.position.y = 0.04; pave.receiveShadow = true; scene.add(pave);
  const ring = new THREE.Mesh(new THREE.RingGeometry(29.6, 30.4, 64), mat('ring', '#b3aa98')); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring);
  const WALLS = ['#A8D5C2', '#F4DFA0', '#C9B8E8', '#A9CBEF', '#F4B9B2', '#CFE3A8', '#F2CFA0', '#E8E8E0', '#B7D8E8'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], bushes = [], lamps = [], pines = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + 0.1, r = 40, p = V(Math.sin(a) * r, 0, Math.cos(a) * r);
    (i % 2 ? hA : hB).push({ pos: p, rotY: a + Math.PI, colors: { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) } });
    const a2 = a + Math.PI / 16;
    trees.push({ pos: V(Math.sin(a2) * 33, 0, Math.cos(a2) * 33), rotY: range(0, 6), scale: range(1.0, 1.35) });
    bushes.push({ pos: V(Math.sin(a) * 33.5, 0, Math.cos(a) * 33.5), rotY: range(0, 6), scale: range(0.8, 1.1) });
    lamps.push({ pos: V(Math.sin(a2) * 29, 0.04, Math.cos(a2) * 29), rotY: a2 });
  }
  for (let i = 0; i < 260; i++) { const a = range(0, 6.283), r = range(62, 150); pines.push({ pos: V(Math.sin(a) * r, 0, Math.cos(a) * r), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  scatter(kit.House_A, hA); scatter(kit.House_B, hB); scatter(kit.Tree, trees); scatter(kit.Bush, bushes); scatter(kit.Lamp, lamps); scatter(kit.Pine, pines);
  const clouds = []; for (let i = 0; i < 16; i++) clouds.push({ pos: V(range(-170, 170), range(55, 95), range(-260, 120)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-60, -230, 90], [70, -250, 110], [0, -290, 120]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
  // bunting between lamps (triangle flags)
  const flagCols = ['#E5533D', '#F2B632', '#3D7BF0', '#47B26B', '#F07AB0'];
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.35, 0, 0, 0.35, 0, 0, 0, -0.7, 0], 3)); tri.computeVertexNormals();
  for (let i = 0; i < 16; i++) {
    const a0 = (i + 0.5) / 16 * Math.PI * 2 + 0.1, a1 = (i + 1.5) / 16 * Math.PI * 2 + 0.1;
    const p0 = V(Math.sin(a0) * 29, 8.3, Math.cos(a0) * 29), p1 = V(Math.sin(a1) * 29, 8.3, Math.cos(a1) * 29);
    for (let k = 1; k < 10; k++) {
      const u = k / 10, p = vlerp(p0, p1, u); p.y -= Math.sin(u * Math.PI) * 1.2;
      const f = new THREE.Mesh(tri, mat('flag', flagCols[(i + k) % 5], { side: THREE.DoubleSide })); f.position.copy(p); f.lookAt(0, p.y, 0); scene.add(f);
    }
  }
}

// ---------------------------------------------------------------- staging (fixed marks; nobody travels)
// Kai on step 1 facing the stone (-Z). Hand mark: the glowing slab. Solve his z so the palm sits ON the slab face.
const SLAB_Z = 1.6 * STONE_S, SLAB_Y = 3.6 * STONE_S;
function solveKai() {
  place(kai, 0, TOP, 4.2, Math.PI); NOW = -10; pose(kai, 'touch', 0, 'hopeful');
  kai.holder.updateMatrixWorld(true);
  const palm = kai.rArm.localToWorld(V(0, -1.95, 0));
  kai.markZ = 4.2 + (SLAB_Z + 0.04 - palm.z);   // palm face lands 0.04 in front of the slab face
  kai.markY = TOP;
}
solveKai();
// crowd marks: arcs in front of the stone (z > 6), min spacing 2.6, nobody within 3.2 of Rex
const REX = V(6.5, 0, 13.5);
const marks = [];
for (let i = 0; marks.length < folk.length && i < 400; i++) {
  const a = range(-1.1, 1.1), r = range(11.5, 20), p = V(Math.sin(a) * r, 0, Math.cos(a) * r + 1.0);
  if (marks.every(m => m.distanceTo(p) > 2.6) && p.distanceTo(REX) > 3.4) marks.push(p);
}
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

// ---------------------------------------------------------------- shots
let focus = V(0, 0, 0), span = 24, subj = [];
function cam(pos, look, fov = 42) { camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look); }
const SHOTS = [];
const S = (t0, fn) => SHOTS.push({ t0, fn });
const T = { s2: 1.35, s3: 2.4, s4: 3.3 };
function crowd(clip, face, laughFrom = 99) {
  folk.forEach((f, i) => {
    const m = marks[i]; place(f, m.x, 0.04, m.z, faceTo(m, V(0, 0, 0)));
    const laughing = NOW >= laughFrom;
    pose(f, laughing ? 'raiseLaugh' : (i % 3 ? 'holdWatch' : 'lean'), NOW * (0.9 + (i % 5) * 0.06) + i * 0.37, laughing ? 'laugh' : face);
  });
}
const glowAt = t => ease((t - 0.55) / 0.7) * (1 - ease((t - 2.05) / 0.32)) * (t > 2.12 && t < 2.3 ? 0.55 + 0.45 * Math.sin(t * 90) : 1);

// 1. Medium 3/4: Kai reaches, palm on the slab, runes wake up (0 - 1.35)
S(0, (lt, t) => {
  place(kai, 0, kai.markY, kai.markZ, Math.PI); pose(kai, lt < 0.3 ? 'idle' : 'touch', lt, lt < 0.9 ? 'hopeful' : 'awe');
  place(odette, -4.2, TOP, 2.3, 0.55); pose(odette, 'invoke', t, 'proud');
  crowd('holdWatch', 'smile');
  cam(vlerp(V(11.5, 10.2, 12.5), V(10.4, 10.0, 11.4), ease(lt / 1.35)), V(0.2, 8.2, 3.4), 38);
  focus = V(0, 0, 3); span = 14; subj = [V(0, 8, 3.5)];
});
// 2. Wide low: the stone blazes, Odette's arms up, crowd faces lit (1.35 - 2.4) — then the glow dies
S(T.s2, (lt, t) => {
  place(kai, 0, kai.markY, kai.markZ, Math.PI); pose(kai, 'touch', t, 'awe');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud');
  crowd('holdWatch', 'smile');
  cam(vlerp(V(-17.5, 3.6, 19.5), V(-16.4, 3.8, 18.2), ease(lt / 1.05)), V(-1.2, 7.8, 1.5), 50);
  focus = V(-2, 0, 4); span = 20; subj = [V(0, 8, 1.5), V(-4.2, 7, 2.3), V(0, 7, kai.markZ)];
});
// 3. Close-up: Kai turned to the crowd, looking at his empty hands (2.4 - 3.3)
S(T.s3, (lt, t) => {
  place(kai, 0, kai.markY, kai.markZ + 0.25, 0); pose(kai, 'palms', Math.min(lt, 0.99), lt < 0.55 ? 'empty' : 'empty');
  crowd('holdWatch', 'neutral');
  cam(vlerp(V(1.8, 10.2, kai.markZ + 12.0), V(1.5, 10.0, kai.markZ + 10.6), ease(lt / 0.9)), V(0, 8.0, kai.markZ), 36);
  focus = V(0, 0, kai.markZ); span = 12; subj = [V(0, 7.5, kai.markZ)];
});
// 4. Low hero angle on Rex laughing, hammer on his shoulder; crowd laughing behind with raised weapons (3.3 - 4.0)
S(T.s4, (lt, t) => {
  place(rex, REX.x, 0.04, REX.z, faceTo(REX, V(REX.x + 0.55 * 13, 0, REX.z - 0.83 * 13)) - 0.45); pose(rex, 'rexLaugh', t, 'laugh');
  crowd('raiseLaugh', 'laugh', 0);
  place(kai, 0, kai.markY, kai.markZ + 0.25, 0); pose(kai, 'palms', 0.99, 'empty');
  const look = V(REX.x - 0.2, 5.0, REX.z);
  const dir = V(0.55, 0, -0.83).normalize();
  cam(vlerp(V(REX.x, 2.0, REX.z).addScaledVector(dir, 13.0), V(REX.x, 2.1, REX.z).addScaledVector(dir, 11.6), ease(lt / 0.7)), look, 44);
  focus = V(REX.x, 0, REX.z + 3); span = 18; subj = [V(REX.x, 5, REX.z)];
});

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; });
  // Rex's hammer rests on his right shoulder: handle runs back up the raised arm, head behind his shoulder
  const g = glowAt(t); setGlow(g, t);
  grade.uniforms.flash.value = 0.06 * g;
  sh.fn(lt, t);
  // cheat-cut rule: hide any extra standing between the camera and a subject, or too close to the lens
  const cp = camera.position;
  folk.forEach(f => {
    if (!f.holder.visible) return;
    const p = f.holder.position.clone().setY(4);
    if (p.distanceTo(cp) < 7) { f.holder.visible = false; return; }
    for (const s of subj) {
      const seg = s.clone().sub(cp), L = seg.length(), u = p.clone().sub(cp).dot(seg) / (L * L);
      if (u > 0 && u < 0.97 && p.distanceTo(cp.clone().addScaledVector(seg, u)) < 3.0) { f.holder.visible = false; return; }
    }
  });
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 140); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();
  // one-word captions (Montserrat 900, pop-in 1.28 -> 1.0 over 0.09 s)
  let wi = -1; WORDS.forEach((w, i) => { if (t >= w.t) wi = i; });
  const capEl = document.getElementById('cap');
  if (wi < 0 || t > 3.75) { capEl.textContent = ''; }
  else { const w = WORDS[wi], k = clamp01((t - w.t) / 0.09); capEl.textContent = w.w; capEl.className = w.hot ? 'hot' : ''; capEl.style.fontSize = w.hot ? 'calc(170 * 100vw / 1080)' : '';
    capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, k)})`; }
}

// clipping report: palm-to-slab gap and min crowd spacing (read by the render harness)
window.CLIPCHECK = { kaiZ: kai.markZ, minCrowdGap: Math.min(...marks.flatMap((a, i) => marks.slice(i + 1).map(b => a.distanceTo(b)))), rexGap: Math.min(...marks.map(m => m.distanceTo(REX))) };
renderAt(+(params.get('t') || 0));
window.renderAt = renderAt;
window.END = END; window.FPS = FPS;
window.SHOT_STARTS = SHOTS.map(s => s.t0);
window.ready = true;
})().catch(e => { document.body.dataset.error = String(e.stack || e); console.error(e); });
