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
import WORDS from './film_words.json';
import TIMING from './film_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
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
const HQ = params.get('hq') === '1';
const FAST = { sm: 2048, bs: 8, ao: 8, pds: 8, msaa: 0 };
const QP = k => params.has(k) ? +params.get(k) : (HQ ? null : (FAST[k] ?? null));
const SMS = QP('sm') || 4096; sun.castShadow = true; sun.shadow.mapSize.set(SMS, SMS);
sun.shadow.radius = 9; sun.shadow.blurSamples = QP('bs') || 16; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
const SUN_DIR = V(-0.55, 1, 0.45).normalize();
scene.add(hemi, sun, sun.target);

const rt = new THREE.WebGLRenderTarget(RW, RH, { samples: QP('msaa') ?? 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const AOS = QP('ao') ?? 16, AOR = QP('aor') || 1;
const gtao = new GTAOPass(scene, camera, Math.round(RW * AOR), Math.round(RH * AOR));
gtao.blendIntensity = 0.6;
gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1, samples: Math.max(AOS, 1) });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: QP('pds') || 16 });
if (AOS > 0) composer.addPass(gtao);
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
if (QP('smaa') !== 0) composer.addPass(new SMAAPass(RW, RH));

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
  Eye: new THREE.MeshStandardMaterial({ color: '#ffd27a', roughness: 0.4, emissive: new THREE.Color('#ffa21e'), emissiveIntensity: 3.2 }),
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
  String: '#EDE6D6', PanBlack: '#2A2B30', HatBand: '#ffffff', GolemStone: '#8B8F86', GolemDark: '#6C7068', Rust: '#8A4B2A', RustDark: '#5E3420',
  Straw: '#E2C46B', TargetRed: '#D23B2E', Awning: '#E5533D', AwningW: '#FFFFFF', Crate: '#B98A52', Apple: '#D83A2E', Cloth: '#F4EFE6', Cake: '#F6D7E2', Ribbon: '#E5533D', WallStone: '#A9A397', GateWood: '#7A5233',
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
    else if (k === 'sad') { eye(204, 246, 17, 26); eye(308, 246, 17, 26); brow(166, 186, 232, 204, 13); brow(346, 186, 280, 204, 13); arcLine(256, 352, 40, 1.25 * Math.PI, 1.75 * Math.PI, 11); }
    else if (k === 'scared' || k === 'shock') { const be = (x, y) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 40, 48, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + 3, y + 4, k === 'shock' ? 10 : 14, 0, 7); g.fill(); };
      be(196, 236); be(316, 236); brow(160, 166, 222, 148, 15); brow(352, 166, 290, 148, 15);
      g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(256, 356, 30, k === 'shock' ? 42 : 26, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    else if (k === 'curious') { eye(212, 238, 20, 30); eye(324, 238, 20, 30); brow(174, 190, 240, 182, 14); brow(290, 170, 352, 180, 14); g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(262, 330, 14, 18, 0, 0, 7); g.fill(); }
    else if (k === 'determined') { eye(200, 244, 19, 26); eye(312, 244, 19, 26); brow(160, 196, 232, 212, 18); brow(352, 196, 280, 212, 18); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(214, 320); g.lineTo(298, 320); g.stroke(); }
    else if (k === 'smirk') { eye(200, 240, 19, 26); eye(312, 240, 19, 26); brow(166, 196, 232, 206, 16); brow(346, 186, 282, 200, 16); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(206, 312); g.quadraticCurveTo(270, 330, 316, 292); g.stroke(); }
    else if (k === 'grin') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); openSmile(292, 66, 52); }
  });
}
const FACES = {};
for (const k of ['neutral', 'hopeful', 'smile', 'awe', 'laugh', 'empty', 'proud', 'sad', 'scared', 'shock', 'curious', 'determined', 'smirk', 'grin'])
  FACES[k] = new THREE.MeshStandardMaterial({ map: drawFace(k), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });

// ---------------------------------------------------------------- kit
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
const kit = { Adult: G('CharacterAdult'), Kid: G('Character'), acc: {} };
for (const n of ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Messy', 'Buzz', 'TallBun', 'SpaceBuns']) { const a = G('Acc_' + n); a.position.set(0, 0, 0); a.updateMatrixWorld(true); kit.acc[n] = a; }
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'ForgeStone', 'Hammer', 'Sword', 'Bow', 'Pan', 'Staff', 'RustySword', 'SwordBent', 'Arrow', 'Target', 'TargetStand', 'Fence', 'Stall', 'PartyTable', 'Stick', 'TownWall', 'Gate']) kit[n] = bake(G(n));


// ================================================================ EMPTY HANDS — full short (body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));

// ---------------------------------------------------------------- clips (gestures only — nobody walks or runs)
const rest = { Torso: [0, 0, 0], Head: [0, 0, 0], LeftArm: [0, 0, 0], RightArm: [0, 0, 0], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], pos: [0, 0, 0] };
const at = (t, p) => ({ ...rest, ...p, t });
const loop3 = (name, d, a, b) => makeClip(name, d, [at(0, a), at(d / 2, b), at(d, a)]);
const CL = {};
CL.idle = loop3('idle', 2.4, { LeftArm: [0, 0, 4], RightArm: [0, 0, -4] }, { Torso: [-2, 0, 0], LeftArm: [3, 0, 7], RightArm: [3, 0, -7], Head: [-3, 8, 0], pos: [0, 0.03, 0] });
CL.touch = loop3('touch', 1.6, { RightArm: [-96, 0, -4], LeftArm: [4, 0, 6], Torso: [6, 0, 0], Head: [-6, 0, 0] }, { RightArm: [-97, 0, -4], LeftArm: [6, 0, 8], Torso: [7, 0, 0], Head: [-8, 0, 0], pos: [0, 0.02, 0] });
CL.palms = makeClip('palms', 1.0, [
  at(0, { RightArm: [-58, -10, -4], LeftArm: [-58, 10, 4], Head: [18, 0, 0], Torso: [4, 0, 0] }),
  at(0.45, { RightArm: [-64, -12, -6], LeftArm: [-64, 12, 6], Head: [20, 0, 4], Torso: [4, 0, 0] }),
  at(0.75, { RightArm: [-56, -14, -18], LeftArm: [-56, 14, 18], Head: [6, 0, 8], Torso: [2, 0, 0], pos: [0, 0.1, 0] }),
  at(1.0, { RightArm: [-56, -14, -18], LeftArm: [-56, 14, 18], Head: [4, 0, 9], Torso: [2, 0, 0], pos: [0, 0.08, 0] }),
]);
CL.palmsHold = loop3('palmsHold', 1.6, { RightArm: [-62, -12, -6], LeftArm: [-62, 12, 6], Head: [20, 0, 2], Torso: [4, 0, 0] }, { RightArm: [-64, -12, -7], LeftArm: [-64, 12, 7], Head: [22, 0, -2], Torso: [5, 0, 0] });
CL.shrug = makeClip('shrug', 1.0, [
  at(0, { LeftArm: [-15, 0, 8], RightArm: [-15, 0, -8] }),
  at(0.3, { LeftArm: [-30, 0, 38], RightArm: [-30, 0, -38], Head: [0, 0, 12], Torso: [-3, 0, 0], pos: [0, 0.12, 0] }),
  at(1.0, { LeftArm: [-28, 0, 36], RightArm: [-28, 0, -36], Head: [0, 0, 12], Torso: [-3, 0, 0], pos: [0, 0.1, 0] }),
]);
CL.invoke = loop3('invoke', 2.0, { LeftArm: [-160, 0, 22], RightArm: [-160, 0, -22], Head: [-14, 0, 0], Torso: [-4, 0, 0] }, { LeftArm: [-166, 0, 28], RightArm: [-166, 0, -28], Head: [-16, 0, 0], Torso: [-5, 0, 0], pos: [0, 0.04, 0] });
CL.rexLaugh = loop3('rexLaugh', 0.44, { RightArm: [-40, 0, 0], LeftArm: [-46, 0, -6], Torso: [-10, 0, 3], Head: [-26, 0, 5] }, { RightArm: [-40, 0, 0], LeftArm: [-42, 0, -5], Torso: [-5, 0, -3], Head: [-16, 0, -5], pos: [0, 0.1, 0] });
CL.rexPoint = loop3('rexPoint', 0.5, { RightArm: [-40, 0, 0], LeftArm: [-92, 0, -6], Torso: [-6, 0, 3], Head: [-14, 0, 4] }, { RightArm: [-40, 0, 0], LeftArm: [-88, 0, -6], Torso: [-2, 0, -3], Head: [-8, 0, -4], pos: [0, 0.08, 0] });
CL.raiseLaugh = loop3('raiseLaugh', 0.5, { RightArm: [-165, 0, -12], LeftArm: [-40, 0, -18], Torso: [-6, 0, 3], Head: [-18, 0, 4] }, { RightArm: [-158, 0, -16], LeftArm: [-36, 0, -16], Torso: [-2, 0, -3], Head: [-10, 0, -4], pos: [0, 0.08, 0] });
CL.raise = loop3('raise', 1.2, { RightArm: [-168, 0, -10], LeftArm: [0, 0, 8], Torso: [-4, 0, 0], Head: [-14, 0, 0] }, { RightArm: [-170, 0, -12], LeftArm: [2, 0, 10], Torso: [-5, 0, 0], Head: [-16, 0, 0], pos: [0, 0.05, 0] });
CL.holdUp = loop3('holdUp', 1.4, { RightArm: [-95, 0, -6], LeftArm: [0, 0, 6], Head: [6, 0, 0] }, { RightArm: [-98, 0, -6], LeftArm: [2, 0, 8], Head: [4, 6, 0], pos: [0, 0.03, 0] });
CL.holdWatch = loop3('holdWatch', 2.0, { RightArm: [-40, 0, -6], LeftArm: [2, 0, 6], Head: [-4, 0, 0] }, { RightArm: [-42, 0, -7], LeftArm: [4, 0, 8], Head: [-6, 6, 0], pos: [0, 0.03, 0] });
CL.lean = loop3('lean', 1.2, { RightArm: [-30, 0, -6], LeftArm: [-20, 0, 6], Torso: [8, 0, 0], Head: [-10, 0, 0] }, { RightArm: [-32, 0, -7], LeftArm: [-22, 0, 7], Torso: [10, 0, 0], Head: [-12, 0, 0], pos: [0, 0.02, 0] });
CL.cheer = loop3('cheer', 0.5, { LeftArm: [-165, 0, 30], RightArm: [-165, 0, -30], Head: [-10, 0, 0] }, { LeftArm: [-150, 0, 38], RightArm: [-150, 0, -38], Head: [-16, 0, 0], pos: [0, 0.3, 0] });
CL.clap = loop3('clap', 0.36, { LeftArm: [-70, 0, -14], RightArm: [-70, 0, 14], Head: [-8, 0, 0] }, { LeftArm: [-72, 0, 6], RightArm: [-72, 0, -6], Head: [-6, 0, 0], pos: [0, 0.05, 0] });
CL.swingLoop = makeClip('swingLoop', 1.1, [
  at(0, { RightArm: [-160, 0, -20], LeftArm: [-20, 0, 8], Torso: [-6, 12, 0] }),
  at(0.35, { RightArm: [-70, 0, -6], LeftArm: [-10, 0, 8], Torso: [12, -8, 0] }),
  at(0.6, { RightArm: [-80, 0, -6], LeftArm: [-10, 0, 8], Torso: [10, -6, 0] }),
  at(1.1, { RightArm: [-160, 0, -20], LeftArm: [-20, 0, 8], Torso: [-6, 12, 0] }),
]);
CL.aim = loop3('aim', 1.6, { LeftArm: [-90, 0, -6], RightArm: [-88, 0, 22], Torso: [0, -20, 0], Head: [0, 20, 0] }, { LeftArm: [-91, 0, -6], RightArm: [-88, 0, 26], Torso: [0, -21, 0], Head: [0, 21, 0], pos: [0, 0.02, 0] });
CL.holdTarget = loop3('holdTarget', 0.5, { RightArm: [-78, 0, 6], LeftArm: [-78, 0, -6], Torso: [-6, 0, 0], Head: [6, -14, 0] }, { RightArm: [-80, 0, 8], LeftArm: [-80, 0, -8], Torso: [-8, 0, 0], Head: [8, -18, 0], pos: [0, -0.04, 0] });
CL.give = loop3('give', 1.2, { RightArm: [-78, 0, -4], LeftArm: [0, 0, 6], Torso: [4, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-80, 0, -4], LeftArm: [2, 0, 8], Torso: [5, 0, 0], Head: [-6, 0, 0], pos: [0, 0.02, 0] });
CL.takeLook = loop3('takeLook', 1.4, { RightArm: [-70, 0, 4], LeftArm: [2, 0, 6], Head: [16, 0, 0], Torso: [3, 0, 0] }, { RightArm: [-72, 0, 4], LeftArm: [3, 0, 7], Head: [18, 0, 4], Torso: [4, 0, 0] });
CL.pockets = loop3('pockets', 2.4, { RightArm: [8, 0, -2], LeftArm: [8, 0, 2], Head: [16, 0, 0], Torso: [3, 0, 0] }, { RightArm: [9, 0, -2], LeftArm: [9, 0, 2], Head: [18, -6, 0], Torso: [4, 0, 0], pos: [0, -0.02, 0] });
CL.hug = loop3('hug', 1.6, { RightArm: [-72, -18, 0], LeftArm: [-72, 18, 0], Head: [-10, 0, 6], Torso: [4, 0, 0] }, { RightArm: [-74, -18, 0], LeftArm: [-74, 18, 0], Head: [-12, 0, 8], Torso: [5, 0, 0], pos: [0, 0.03, 0] });
CL.thumbs = loop3('thumbs', 0.8, { RightArm: [-92, 0, -10], LeftArm: [0, 0, 6], Head: [-6, 0, 6] }, { RightArm: [-96, 0, -10], LeftArm: [2, 0, 8], Head: [-8, 0, 4], pos: [0, 0.08, 0] });
CL.shock = loop3('shock', 0.6, { LeftArm: [-30, 0, 30], RightArm: [-30, 0, -30], Torso: [-8, 0, 0], Head: [-8, 0, 0] }, { LeftArm: [-34, 0, 34], RightArm: [-34, 0, -34], Torso: [-9, 0, 0], Head: [-9, 0, 0], pos: [0, 0.03, 0] });
CL.lookUp = loop3('lookUp', 1.0, { LeftArm: [-20, 0, 18], RightArm: [-20, 0, -18], Torso: [-10, 0, 0], Head: [-30, 0, 0] }, { LeftArm: [-24, 0, 22], RightArm: [-24, 0, -22], Torso: [-11, 0, 0], Head: [-32, 0, 0], pos: [0, 0.02, 0] });
CL.cover = loop3('cover', 0.3, { LeftArm: [-150, 0, -26], RightArm: [-150, 0, 26], Head: [16, 0, 0], Torso: [22, 0, 0], pos: [0, -0.45, 0], LeftLeg: [-25, 0, 0], RightLeg: [-25, 0, 0] }, { LeftArm: [-148, 0, -24], RightArm: [-148, 0, 24], Head: [16, 3, 0], Torso: [22, 0, 0], pos: [0, -0.42, 0], LeftLeg: [-25, 0, 0], RightLeg: [-25, 0, 0] });
CL.coverEyes = loop3('coverEyes', 0.8, { LeftArm: [-165, 0, -22], RightArm: [-165, 0, 22], Head: [6, 0, 0] }, { LeftArm: [-162, 0, -20], RightArm: [-162, 0, 20], Head: [6, 4, 0], pos: [0, 0.02, 0] });
CL.peek = loop3('peek', 1.0, { LeftArm: [-160, 0, -10], RightArm: [-150, 0, 34], Head: [4, 0, 10] }, { LeftArm: [-160, 0, -10], RightArm: [-150, 0, 36], Head: [4, 0, 12], pos: [0, 0.02, 0] });
CL.rexSwing = makeClip('rexSwing', 0.9, [
  at(0, { RightArm: [-175, 0, -6], LeftArm: [-175, 0, 6], Torso: [-14, 0, 0], Head: [-10, 0, 0], RightLeg: [-10, 0, 0] }),
  at(0.35, { RightArm: [-185, 0, -6], LeftArm: [-185, 0, 6], Torso: [-18, 0, 0], Head: [-12, 0, 0], RightLeg: [-12, 0, 0], pos: [0, 0.05, 0] }),
  at(0.55, { RightArm: [-70, 0, -4], LeftArm: [-70, 0, 4], Torso: [22, 0, 0], Head: [4, 0, 0], RightLeg: [-20, 0, 0], pos: [0, -0.15, 0] }),
  at(0.9, { RightArm: [-75, 0, -4], LeftArm: [-75, 0, 4], Torso: [20, 0, 0], Head: [2, 0, 0], RightLeg: [-20, 0, 0], pos: [0, -0.15, 0] }),
]);
CL.emptyShock = loop3('emptyShock', 0.8, { RightArm: [-62, 0, -6], LeftArm: [-62, 0, 6], Torso: [-4, 0, 0], Head: [14, 0, 0] }, { RightArm: [-64, 0, -6], LeftArm: [-64, 0, 6], Torso: [-5, 0, 0], Head: [15, 0, 0], pos: [0, 0.02, 0] });
CL.curious = loop3('curious', 2.0, { LeftArm: [2, 0, 6], RightArm: [2, 0, -6], Head: [4, 0, 14], Torso: [4, 0, 0] }, { LeftArm: [3, 0, 6], RightArm: [3, 0, -6], Head: [6, 0, 17], Torso: [5, 0, 0], pos: [0, 0.02, 0] });
CL.grab = loop3('grab', 0.4, { RightArm: [-118, 4, 0], LeftArm: [-118, -4, 0], Torso: [10, 0, 0], Head: [12, 0, 0] }, { RightArm: [-117, 4, 0], LeftArm: [-117, -4, 0], Torso: [11, 0, 0], Head: [13, 0, 0], pos: [0, -0.03, 0] });
CL.pull = makeClip('pull', 1.0, [
  at(0, { RightArm: [-118, 4, 0], LeftArm: [-118, -4, 0], Torso: [10, 0, 0], Head: [12, 0, 0] }),
  at(0.25, { RightArm: [-112, 4, 0], LeftArm: [-112, -4, 0], Torso: [-6, 0, 0], Head: [-2, 0, 0], pos: [0, -0.1, 0] }),
  at(0.45, { RightArm: [-165, 4, 0], LeftArm: [-165, -4, 0], Torso: [-16, 0, 0], Head: [-14, 0, 0], pos: [0, 0.06, 0] }),
  at(1.0, { RightArm: [-168, 4, 0], LeftArm: [-168, -4, 0], Torso: [-14, 0, 0], Head: [-14, 0, 0], pos: [0, 0.04, 0] }),
]);
CL.nod = loop3('nod', 1.4, { RightArm: [-30, 0, -6], LeftArm: [-22, 0, -24], Head: [0, 0, 0] }, { RightArm: [-30, 0, -6], LeftArm: [-22, 0, -24], Head: [10, 0, 0], pos: [0, 0.02, 0] });
CL.handOut = loop3('handOut', 2.0, { RightArm: [-82, 0, -4], LeftArm: [2, 0, 6], Torso: [6, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-83, 0, -4], LeftArm: [3, 0, 7], Torso: [7, 0, 0], Head: [-5, 0, 0], pos: [0, 0.02, 0] });
CL.freeze = loop3('freeze', 0.12, { LeftArm: [-28, 0, 26], RightArm: [-28, 0, -26], Torso: [-4, 0, 3], Head: [-6, 0, 0] }, { LeftArm: [-30, 0, 28], RightArm: [-30, 0, -28], Torso: [-4, 0, -3], Head: [-6, 0, 0], pos: [0, 0.03, 0] });
const ONCE = new Set(['palms', 'shrug', 'rexSwing', 'pull']);

// ---------------------------------------------------------------- characters
const chars = [];
function makeChar(o) {
  const c = (o.kid ? kit.Kid : kit.Adult).clone(true);
  c.traverse(n => { n.name = n.name.replace(/\.?\d{3}$/, ''); });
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
  const ch = { holder, root: c, head, face, mixer: new THREE.AnimationMixer(c), actions: {}, cur: null, opts: o, props: [],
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
  const wrap = (c, t) => { const d = CL[c].duration; return ONCE.has(c) ? Math.min(Math.max(t, 0), d - 1e-4) : ((t % d) + d) % d; };
  act.enabled = true; act.play(); act.time = wrap(clip, time); act.setEffectiveWeight(k);
  if (ch.prev) { const pa = ch.actions[ch.prev]; pa.enabled = true; pa.play(); pa.time = wrap(ch.prev, ch.prevTime + (NOW - ch.switchAt)); pa.setEffectiveWeight(1 - k); }
  ch.mixer.update(0);
  if (face) ch.face.material = FACES[face];
  ch.holder.visible = true;
}
function place(ch, x, y, z, rotY = 0) { ch.holder.position.set(x, y, z); ch.holder.rotation.y = rotY; }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const HAND = V(0, -1.92, 0.05), KHAND = V(0, -1.6, 0.05);
function hold(ch, baked, colors, rot, s = 1, side = 'r') {
  const g = meshGroup(baked, colors); g.position.copy(ch.opts.kid ? KHAND : HAND); g.rotation.set(...rot); g.scale.setScalar(s);
  g.userData.s = s; (side === 'r' ? ch.rArm : ch.lArm).add(g); g.visible = false; ch.props.push(g); return g;
}
const show = (g, s = 1) => { g.visible = s > 0.001; g.scale.setScalar(Math.max(s, 0.001) * (g.userData.s || 1)); };

// ---- cast
const kai = makeChar({ skin: '#C98E5F', shirt: '#6B7A3A', sleeves: true, pants: '#8A7B57', shoes: '#5A3A22', hair: 'Messy', hairColor: '#17151a', band: '#C9CDD4', face: 'hopeful' });
{ const tee = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.05, 0.06), mat('c', '#F4F4F2')); tee.position.set(0, 1.12, 0.5); kai.torso.add(tee);
  const zipL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.07), mat('c', '#4E5A28')); zipL.position.set(-0.45, 1.12, 0.51); kai.torso.add(zipL);
  const zipR = zipL.clone(); zipR.position.x = 0.45; kai.torso.add(zipR);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 0.7), mat('c', '#5E6C31')); hood.position.set(0, 2.15, -0.5); hood.castShadow = true; kai.torso.add(hood);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 1.0), mat('c', '#F3EBDD')); band.position.set(0, -1.55, 0); kai.rArm.add(band); }
const kaiTarget = hold(kai, kit.Target, {}, [Math.PI / 2, 0, 0], 1); // set per shot
const kaiStick = hold(kai, kit.Stick, {}, [Math.PI / 2 + 0.3, 0, 0], 1);
const kaiRusty = hold(kai, kit.RustySword, {}, [Math.PI, 0, 0], 1);
const rex = makeChar({ skin: '#F0C3A0', shirt: '#1F2A4A', tank: true, pants: '#2F4A6E', shoes: '#1a1a1e', hair: 'Buzz', hairColor: '#C0492B', face: 'laugh', scale: 1.06 });
{ const chain = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 28), SPECIAL.Gold); chain.rotation.x = Math.PI / 2 + 0.55; chain.position.set(0, 2.05, 0.18); rex.torso.add(chain);
  for (const arm of [rex.rArm, rex.lArm]) { const gl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 1.0), mat('c', '#1b1b20')); gl.position.set(0, -1.72, 0); arm.add(gl); } }
const shoulderHammer = meshGroup(kit.Hammer); rex.torso.add(shoulderHammer);
{ const hand = V(-1.5, 1.9 - 1.92 * Math.cos(40 * Math.PI / 180), 1.92 * Math.sin(40 * Math.PI / 180) + 0.1), head = V(-2.7, 3.1, -1.0);
  shoulderHammer.position.copy(hand); shoulderHammer.quaternion.setFromUnitVectors(V(0, 1, 0), head.clone().sub(hand).normalize()); shoulderHammer.rotateY(0.5); }
const handHammer = hold(rex, kit.Hammer, {}, [Math.PI, 0, 0], 1);       // held up / swung (arm-local, points along the arm)
const rexStick = hold(rex, kit.Stick, {}, [Math.PI / 2 + 0.2, 0, 0], 1);
const odette = makeChar({ skin: '#E8C4A6', shirt: '#6B2E6B', sleeves: true, pants: '#6B2E6B', shoes: '#3a2238', hair: 'TallBun', hairColor: '#F2F0EC', band: '#E8B931', face: 'proud' });
{ const trim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.3, 0.06), SPECIAL.Gold); trim.position.set(0, 1.15, 0.51); odette.torso.add(trim);
  for (const leg of ['LeftLeg', 'RightLeg']) { const robe = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.0, 1.08), mat('c', '#5E2860')); robe.position.set(0, -1.05, 0); odette.root.getObjectByName(leg).add(robe); } }
const staff = hold(odette, kit.Staff, {}, [Math.PI, 0, 0], 0.95);
const juno = makeChar({ kid: true, skin: '#C98E5F', shirt: '#F28C28', sleeves: true, pants: '#3B4A6B', shoes: '#F4F4F4', hair: 'SpaceBuns', hairColor: '#17151a', face: 'smile', scale: 0.95 });
{ const gm = mat('c', '#1c1c22'); // round-ish glasses: two square frames + bridge
  for (const s of [-1, 1]) for (const [w, h, x, y] of [[0.42, 0.06, 0, 0.21], [0.42, 0.06, 0, -0.21], [0.06, 0.42, -0.21, 0], [0.06, 0.42, 0.21, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gm); b.position.set(s * 0.27 + x, 0.74 + y, 0.67); juno.head.add(b); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), gm); br.position.set(0, 0.8, 0.67); juno.head.add(br);
  const hoodie = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.6), mat('c', '#D9761C')); hoodie.position.set(0, 1.55, -0.5); juno.torso.add(hoodie); }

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
  f.prop = hold(f, kit[f.weapon], {}, f.weapon === 'Bow' ? [Math.PI, Math.PI / 2, 0] : [Math.PI, 0, 0], f.weapon === 'Pan' ? 0.9 : 1);
  folk.push(f);
}
// featured townsfolk (new looks) for the weapon montage
const mara = makeChar({ skin: '#8D5A34', shirt: '#22A6B3', sleeves: false, pants: '#2E3A5C', hair: 'Bob', hairColor: '#1A1A1F', band: '#F2B632', face: 'hopeful' });
const maraSword = hold(mara, kit.Sword, {}, [Math.PI, 0, 0], 1);
const swordGuy = makeChar({ skin: '#F2C49B', shirt: '#C0392B', sleeves: true, pants: '#3B3B44', hair: 'Spiky', hairColor: '#C98B3A', face: 'grin' });
const swordGuyS = hold(swordGuy, kit.Sword, {}, [Math.PI, 0, 0], 1.1);
const bowGirl = makeChar({ skin: '#EDBB8E', shirt: '#47B26B', sleeves: true, pants: '#5A4636', hair: 'Bun', hairColor: '#B5451B', face: 'determined' });
const bowGirlB = hold(bowGirl, kit.Bow, {}, [Math.PI, Math.PI / 2, 0], 1, 'l');
const panGuy = makeChar({ skin: '#B97A48', shirt: '#F2B632', sleeves: false, pants: '#1F4E79', hair: 'Beanie', hairColor: '#9B5DE5', band: '#FFFFFF', face: 'smile', scale: 1.02 });
const panGuyP = hold(panGuy, kit.Pan, {}, [Math.PI / 2, 0, 0], 1);
const bentGuy = makeChar({ skin: '#5E3B22', shirt: '#9B5DE5', sleeves: true, pants: '#6B6B78', hair: 'Short', hairColor: '#2A1B12', face: 'shock' });
const bentSword = hold(bentGuy, kit.SwordBent, {}, [Math.PI / 2 + 0.6, 0, 0], 1.1);

// ---------------------------------------------------------------- golem rig
const golem = (() => {
  const g = G('Golem').clone(true);
  g.traverse(m => { if (m.isMesh) { const n = m.material.name; m.material = SPECIAL[n] || mat('g', DEF[n] || '#888'); m.castShadow = m.receiveShadow = true; } });
  const holder = new THREE.Group(); holder.add(g); scene.add(holder);
  const by = n => g.getObjectByName(n);
  const parts = { root: g, torso: by('GTorso'), head: by('GHead'), la: by('GLArm'), ra: by('GRArm'), ll: by('GLLeg'), rl: by('GRLeg') };
  const rest = {}; for (const [k, o] of Object.entries(parts)) rest[k] = { p: o.position.clone(), q: o.quaternion.clone() };
  const eyes = [by('GEye1'), by('GEye-1')], mouth = by('GMouth'), sword = by('GStuckSword');
  return { holder, parts, rest, eyes, mouth, sword };
})();
const GP = {   // golem poses: Euler degrees per part (x<0 = forward for arms), plus root drop and eye/mouth state
  idle: { torso: [2, 0, 0], head: [4, 0, 0], la: [-6, 0, 6], ra: [-6, 0, -6], drop: 0, eye: 1, mouth: 0.4 },
  roar: { torso: [-8, 0, 0], head: [-22, 0, 0], la: [-135, 0, 38], ra: [-135, 0, -38], drop: 0, eye: 1.3, mouth: 2.6 },
  hurt: { torso: [30, 0, 0], head: [18, 0, 8], la: [-14, 0, 10], ra: [-38, 0, 8], drop: 0, eye: 0.35, mouth: 0.6 },
  kneel: { torso: [8, 0, 0], head: [30, 0, 0], la: [-28, 0, 6], ra: [-40, 0, -4], ll: [88, 0, 0], rl: [88, 0, 0], drop: 12.2, eye: 0.85, mouth: 0.3 },
  rest: { torso: [6, 0, 0], head: [26, 0, 4], la: [-28, 0, 6], ra: [-62, 0, -4], ll: [88, 0, 0], rl: [88, 0, 0], drop: 12.2, eye: 0.85, mouth: 0.3 },
};
const _e = new THREE.Euler(), _qq = new THREE.Quaternion();
function golemPose(a, b = a, k = 0, t = 0, wob = 1) {
  const A = GP[a], B = GP[b], mix = (x, y) => x.map((v, i) => lerp(v, y[i], k));
  for (const part of ['torso', 'head', 'la', 'ra', 'll', 'rl']) {
    const e = mix(A[part] || [0, 0, 0], B[part] || [0, 0, 0]);
    const br = part === 'torso' ? Math.sin(t * 1.4) * 1.2 * wob : part === 'head' ? Math.sin(t * 1.1 + 1) * 2 * wob : 0;
    const o = golem.parts[part]; o.quaternion.copy(golem.rest[part].q).multiply(_qq.setFromEuler(_e.set((e[0] + br) * D2R, e[1] * D2R, e[2] * D2R, 'YXZ')));
  }
  golem.parts.root.position.y = -lerp(A.drop, B.drop, k);
  const eye = lerp(A.eye, B.eye, k); golem.eyes.forEach(e => (e.scale.y = Math.max(0.15, Math.min(eye, 1.2))));
  SPECIAL.Eye.emissiveIntensity = 2.2 + eye * 1.6;
  golem.mouth.scale.y = lerp(A.mouth, B.mouth, k) + (a === 'roar' ? Math.sin(t * 22) * 0.25 : 0);
  golem.holder.visible = true;
}
const D2R = Math.PI / 180;
const GOLEM = V(0, 0, -118);
golem.holder.position.copy(GOLEM);

// ---------------------------------------------------------------- world
const STONE_S = 2.0, TOP = 1.45 * STONE_S;
const stone = meshGroup(kit.ForgeStone); stone.scale.setScalar(STONE_S); scene.add(stone);
const glowLight = new THREE.PointLight(0xff9a3c, 0, 26, 1.4); glowLight.position.set(0, 7.4, 4.6); scene.add(glowLight);
const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
halo.position.set(0, 7.2, 3.4); scene.add(halo);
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
let runeDead = false;
function setGlow(k, t) {
  RUNE.emissiveIntensity = (runeDead ? 0.05 : 0.6) + k * 7.5; RUNE.color.set(runeDead && k < 0.05 ? '#9a7a52' : '#ffb35a');
  glowLight.intensity = k * 140;
  halo.material.opacity = 0.16 * k; halo.scale.setScalar(1.2 + k * 1.3 + Math.sin(t * 9) * 0.08 * k);
  setSparks(k, t);
}
// impact bursts (sparks / dust) and a "weapon appears" flash
const burst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#ffe0a0', toneMapped: false }), 60);
burst.frustumCulled = false; scene.add(burst);
const burstSeeds = Array.from({ length: 60 }, () => V(range(-1, 1), range(-0.3, 1), range(-1, 1)).normalize().multiplyScalar(range(4, 12)));
function setBurst(pos, age, size = 1, col = '#ffe0a0') {
  burst.material.color.set(col);
  burstSeeds.forEach((v, i) => {
    const on = age >= 0 && age < 0.7, p = pos.clone().addScaledVector(v, age * size).add(V(0, -6 * age * age * size, 0));
    burst.setMatrixAt(i, _m4.compose(p, _q, _s.setScalar(on ? (1 - age / 0.7) * size : 1e-4)));
  });
  burst.instanceMatrix.needsUpdate = true;
}
const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
scene.add(flash);
function setFlash(pos, age, r = 1.6) { flash.visible = age >= 0 && age < 0.4; if (!flash.visible) return; flash.position.copy(pos); flash.scale.setScalar(r * (0.4 + age * 3)); flash.material.opacity = 0.75 * (1 - age / 0.4); }
const dust = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#d8cfbf', roughness: 1, transparent: true, opacity: 0.7, flatShading: true })); scene.add(m); return m; });
function setDust(pos, age, spread = 8, size = 2.2) {
  dust.forEach((d, i) => { const a = i / dust.length * Math.PI * 2, on = age >= 0 && age < 1.6;
    d.visible = on; if (!on) return; const r = spread * (0.3 + age * 0.8);
    d.position.set(pos.x + Math.cos(a) * r, pos.y + 0.6 + age * 1.2 + (i % 3) * 0.4, pos.z + Math.sin(a) * r * 0.6);
    d.scale.setScalar(size * (0.6 + age * 0.7)); d.material.opacity = 0.65 * (1 - age / 1.6); });
}
// flying props for the golem fight
const flyHammer = meshGroup(kit.Hammer); scene.add(flyHammer);
const arrows = Array.from({ length: 6 }, () => { const a = meshGroup(kit.Arrow); a.scale.set(1.4, 1.4, 0.55); scene.add(a); return a; });

const lantern = [], bunting = [];
{
  const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#58ab3f', '#6cc24f', '#5fb444', '#72c957'], 3); }, [140, 140]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c6bdad', '#d6cebf', '#c1b8a8'], 2); g.fillStyle = '#bfb6a6'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w / 2, h / 2, w / 2, 5); }, [22, 22]);
  const paveM = new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 });
  const pave = new THREE.Mesh(new THREE.CircleGeometry(30, 64), paveM); pave.rotation.x = -Math.PI / 2; pave.position.y = 0.04; pave.receiveShadow = true; scene.add(pave);
  for (const [x, z, r] of [[90, 0, 20], [-90, 0, 18]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 48), paveM); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.04, z); p.receiveShadow = true; scene.add(p); }
  const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 50), paveM); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.035, -58); road.receiveShadow = true; scene.add(road);
  const dirtT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b89a6a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ['#a88a5a', '#c4a676', '#9c7f52'], 3); }, [10, 10]);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(64, 56), new THREE.MeshStandardMaterial({ map: dirtT, roughness: 1 })); dirt.rotation.x = -Math.PI / 2; dirt.position.set(0, 0.03, -112); dirt.receiveShadow = true; scene.add(dirt);
  const WALLS = ['#A8D5C2', '#F4DFA0', '#C9B8E8', '#A9CBEF', '#F4B9B2', '#CFE3A8', '#F2CFA0', '#E8E8E0', '#B7D8E8'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], bushes = [], lamps = [], pines = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + 0.1, r = 40, p = V(Math.sin(a) * r, 0, Math.cos(a) * r);
    if (Math.abs(p.x) < 9 && p.z < 0) continue;                      // leave the road to the north gate open
    if (Math.abs(p.z) < 12 && Math.abs(p.x) > 30) continue;          // leave paths to the yard and the market open
    (i % 2 ? hA : hB).push({ pos: p, rotY: a + Math.PI, colors: { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) } });
    const a2 = a + Math.PI / 16;
    trees.push({ pos: V(Math.sin(a2) * 33, 0, Math.cos(a2) * 33), rotY: range(0, 6), scale: range(1.0, 1.35) });
    bushes.push({ pos: V(Math.sin(a) * 33.5, 0, Math.cos(a) * 33.5), rotY: range(0, 6), scale: range(0.8, 1.1) });
    lamps.push({ pos: V(Math.sin(a2) * 29, 0.04, Math.cos(a2) * 29), rotY: a2 });
  }
  const clear = p => p.distanceTo(V(90, 0, 0)) < 34 || p.distanceTo(V(-90, 0, 0)) < 32 || (p.z < -45 && p.z > -150 && Math.abs(p.x) < 56) || (Math.abs(p.x) < 70 && p.z > -80 && p.z < -70);
  for (let i = 0; i < 340; i++) { const a = range(0, 6.283), r = range(55, 170), p = V(Math.sin(a) * r, 0, Math.cos(a) * r); if (!clear(p)) pines.push({ pos: p, rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  for (let i = 0; i < 40; i++) { const p = V(range(-70, 70), 0, range(-200, -155)); pines.push({ pos: p, rotY: range(0, 6), scale: range(2.2, 3.4) }); }
  scatter(kit.House_A, hA); scatter(kit.House_B, hB); scatter(kit.Tree, trees); scatter(kit.Bush, bushes); scatter(kit.Lamp, lamps); scatter(kit.Pine, pines);
  const clouds = []; for (let i = 0; i < 20; i++) clouds.push({ pos: V(range(-200, 200), range(60, 100), range(-280, 200)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-80, -260, 90], [80, -280, 110], [0, -320, 130], [260, 40, 110], [-260, 0, 120]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
  // bunting + party lanterns around the square
  const flagCols = ['#E5533D', '#F2B632', '#3D7BF0', '#47B26B', '#F07AB0'];
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.35, 0, 0, 0.35, 0, 0, 0, -0.7, 0], 3)); tri.computeVertexNormals();
  const lampGeo = new THREE.SphereGeometry(0.32, 12, 8);
  for (let i = 0; i < 16; i++) {
    const a0 = (i + 0.5) / 16 * Math.PI * 2 + 0.1, a1 = (i + 1.5) / 16 * Math.PI * 2 + 0.1;
    const p0 = V(Math.sin(a0) * 29, 8.3, Math.cos(a0) * 29), p1 = V(Math.sin(a1) * 29, 8.3, Math.cos(a1) * 29);
    for (let k = 1; k < 10; k++) {
      const u = k / 10, p = vlerp(p0, p1, u); p.y -= Math.sin(u * Math.PI) * 1.2;
      if (k % 2) { const f = new THREE.Mesh(tri, mat('flag', flagCols[(i + k) % 5], { side: THREE.DoubleSide })); f.position.copy(p); f.lookAt(0, p.y, 0); scene.add(f); bunting.push(f); }
      else { const l = new THREE.Mesh(lampGeo, new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: new THREE.Color('#ffc86a'), emissiveIntensity: 0.3 })); l.position.copy(p).add(V(0, -0.4, 0)); scene.add(l); lantern.push(l); bunting.push(l); }
    }
  }
  // training yard (x=+90): fence ring, target stands
  const fence = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) < 0) continue; fence.push({ pos: V(90 + Math.cos(a) * 17, 0, Math.sin(a) * 17), rotY: -a + Math.PI / 2 }); }
  scatter(kit.Fence, fence);
  scatter(kit.TargetStand, [{ pos: V(96, 0, -8), rotY: -0.6 }, { pos: V(100, 0, 2), rotY: -1.4 }, { pos: V(96, 0, 10), rotY: -2.3 }, { pos: V(84, 0, -11), rotY: 0.2 }]);
  // market (x=-90): stalls around a little square
  scatter(kit.Stall, [{ pos: V(-102, 0, -6), rotY: Math.PI / 2 + 0.3, colors: { Awning: '#E5533D' } }, { pos: V(-100, 0, 8), rotY: Math.PI / 2 - 0.4, colors: { Awning: '#3D7BF0' } },
    { pos: V(-88, 0, -14), rotY: 0.1, colors: { Awning: '#47B26B' } }, { pos: V(-80, 0, 12), rotY: Math.PI - 0.6, colors: { Awning: '#F2B632' } }]);
  // north wall + gate (z = -75), opening |x| < 5
  scatter(kit.TownWall, [-23, -47, 23, 47].map(x => ({ pos: V(x, 0, -75), rotY: 0 })));
  scatter(kit.Gate, [{ pos: V(0, 0, -75), rotY: 0 }]);
}
// market sign: "NO WEAPON, NO JOB" (rises into place)
function signBoard(lines, opts = {}) {
  const grp = meshGroup(kit.Sign);
  const tex = canvasTex(1120, 600, (g, w, h) => {
    g.fillStyle = opts.bg || '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = opts.border || '#D7263D'; g.lineWidth = 26; g.strokeRect(22, 22, w - 44, h - 44);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, col, y]) => { g.fillStyle = col; g.font = `400 ${size}px Sign`; g.fillText(txt, w / 2, y); });
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.75), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.position.set(0, 4.2, 0.135); grp.add(face); scene.add(grp);
  return grp;
}
const jobSign = signBoard([['NO WEAPON', 150, '#D7263D', 190], ['NO JOB', 150, '#2b2b2b', 400]]);
jobSign.position.set(-90, 0, -4); jobSign.rotation.y = 0.15; jobSign.scale.setScalar(1.3);
const forgeSign = signBoard([['HAPPY', 90, '#2b2b2b', 150], ['FORGE DAY!', 140, '#E5533D', 330], ['TURNING 20? TOUCH THE STONE', 46, '#2b2b2b', 480]], { border: '#F2B632' });
forgeSign.position.set(-13, 0, -9); forgeSign.rotation.y = 0.9;
const partyTable = meshGroup(kit.PartyTable); partyTable.position.set(11, 0.04, 15); partyTable.rotation.y = 0.6; scene.add(partyTable);

// ---------------------------------------------------------------- light modes
const SKY = {
  day: scene.background,
  dusk: gradientTex([[0, '#2a3f8f'], [0.45, '#7a5fae'], [0.78, '#f29a6b'], [1, '#ffd29a']]),
};
function applyMode(mode) {
  if (mode === 'dusk') {
    scene.background = SKY.dusk; scene.fog = new THREE.Fog(0xe0a088, 120, 460);
    hemi.color.set(0xb9a3e0); hemi.groundColor.set(0x5a4a5a); hemi.intensity = 1.0;
    sun.color.set(0xffa66a); sun.intensity = 2.2; scene.environmentIntensity = 0.25;
    lantern.forEach(l => (l.material.emissiveIntensity = 3.2)); SPECIAL.Lamp.emissiveIntensity = 3.5;
    bloom.strength = 0.3; bloom.threshold = 1.2;
  } else {
    scene.background = SKY.day; scene.fog = new THREE.Fog(0xbfdffb, 150, 520);
    hemi.color.set(0xcfe8ff); hemi.groundColor.set(0x8aa866); hemi.intensity = 1.5;
    sun.color.set(0xfff1dc); sun.intensity = 3.4; scene.environmentIntensity = 0.35;
    lantern.forEach(l => (l.material.emissiveIntensity = 0.3)); SPECIAL.Lamp.emissiveIntensity = 0.6;
    bloom.strength = 0.22; bloom.threshold = 1.7;
  }
}

// ---------------------------------------------------------------- marks (fixed; nobody travels)
const SLAB_Z = 1.6 * STONE_S;
function solveTouch(ch) {           // put a character on the top step so the right palm rests on the slab face
  place(ch, 0, TOP, 4.2, Math.PI); NOW = -10; pose(ch, 'touch', 0); ch.holder.updateMatrixWorld(true);
  const palm = ch.rArm.localToWorld(V(0, -1.95, 0)); return 4.2 + (SLAB_Z + 0.04 - palm.z);
}
const KAI_Z = solveTouch(kai), MARA_Z = solveTouch(mara), REXT_Z = solveTouch(rex);
function arc(n, cx, cz, r0, r1, a0, a1, minGap, avoid = []) {
  const out = [];
  for (let i = 0; out.length < n && i < 800; i++) {
    const a = range(a0, a1), r = range(r0, r1), p = V(cx + Math.sin(a) * r, 0, cz + Math.cos(a) * r);
    if (out.every(m => m.distanceTo(p) > minGap) && avoid.every(([q, d]) => p.distanceTo(q) > d)) out.push(p);
  }
  return out;
}
const REX = V(6.5, 0, 13.5);
const M_PLAZA = arc(22, 0, 1, 11.5, 20, -1.1, 1.1, 2.6, [[REX, 3.4]]);
const M_YARD = arc(10, 90, 0, 6, 13, -2.6, 2.6, 3.2, [[V(84, 0, 4), 4]]);
const M_PARTY = arc(16, 0, 21, 5.5, 11, Math.PI - 1.45, Math.PI + 1.45, 2.6, [[V(-3, 0, 20), 3.6], [V(3, 0, 20), 3.6], [V(11, 0, 15), 6.5], [V(-6, 0, 22), 3], [V(-8.1, 0, 22.6), 2.6], [V(0, 0, 0), 10.5]]);
const M_GATE = arc(18, 0, -52, 4, 14, Math.PI - 0.9, Math.PI + 0.9, 2.6, [[V(-2, 0, -64), 3], [V(-6, 0, -61), 3], [V(3.5, 0, -62), 3], [V(-4.5, 0, -61.5), 2.4]]);
function crowd(marks, clipFn, faceFn, look) {
  folk.forEach((f, i) => {
    const m = marks[i]; if (!m) return;
    place(f, m.x, 0.04, m.z, faceTo(m, look || V(0, 0, 0)));
    const [clip, phase] = clipFn(i); pose(f, clip, NOW * (0.9 + (i % 5) * 0.06) + i * 0.37 + (phase || 0), faceFn(i));
    if (['raiseLaugh', 'raise', 'cheer', 'holdWatch', 'lean', 'swingLoop', 'aim', 'shock', 'lookUp'].includes(clip) || clip === 'cover') show(f.prop, clip === 'cover' ? 0 : 1);
  });
}

// ---------------------------------------------------------------- camera + shots
let focus = V(0, 0, 0), span = 24, subj = [], shake = 0, mode = 'day';
function cam(pos, look, fov = 42) {
  const s = shake ? V(Math.sin(NOW * 53) * shake, Math.sin(NOW * 41 + 1) * shake * 0.7, Math.sin(NOW * 37 + 2) * shake * 0.5) : V(0, 0, 0);
  camera.position.copy(pos).add(s); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look.clone().add(s.multiplyScalar(0.5)));
}
const SHOTS = [];
const S = (t0, fn, md = 'day') => SHOTS.push({ t0, fn, mode: md });
const sm = ease;
const glowAt = (t, t0, t1) => ease((t - t0) / 0.6) * (1 - ease((t - t1) / 0.3));
let glowK = 0;

// ===== HOOK =====
// 0. high push-in over a cheering crowd to the glowing stone
S(0, (lt, t) => {
  glowK = 0.55 + 0.1 * Math.sin(t * 3);
  crowd(M_PLAZA, i => [i % 3 ? 'raise' : 'cheer'], i => i % 2 ? 'grin' : 'smile');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud'); show(staff);
  cam(vlerp(V(0, 30, 52), V(0, 20, 34), sm(lt / 2.9)), V(0, 6, 0), 48);
  focus = V(0, 0, 8); span = 28; subj = [];
});
// 1. Kai, hopeful, hand on the stone (cheat: stone barely glowing)
S(L.H2 - 0.1, (lt, t) => {
  glowK = 0.15;
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'idle', t, 'hopeful');
  crowd(M_PLAZA, i => ['holdWatch'], () => 'smile');
  cam(vlerp(V(2.2, 10.0, KAI_Z + 12.5), V(1.6, 9.8, KAI_Z + 10.8), sm(lt / 1.0)), V(0, 8.2, KAI_Z), 36);
  focus = V(0, 0, KAI_Z); span = 12; subj = [V(0, 7.5, KAI_Z)];
});
// 2. "He got nothing." — empty palms close-up
S(L.H3 - 0.05, (lt, t) => {
  runeDead = true; glowK = 0;
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'palmsHold', t, 'empty');
  crowd(M_PLAZA, i => ['holdWatch'], () => 'neutral');
  cam(vlerp(V(0.9, 9.6, KAI_Z + 11.5), V(0.7, 9.4, KAI_Z + 10.4), sm(lt / 1.0)), V(0, 7.4, KAI_Z + 0.5), 34);
  focus = V(0, 0, KAI_Z); span = 12; subj = [V(0, 6.5, KAI_Z)];
});

// ===== ACT 1 =====
// 3. "On your birthday, you put your hand on the Forge Stone…" — Mara touches the slab
S(L.A1 - 0.1, (lt, t) => {
  glowK = glowAt(t, L.A1 + 1.0, 99) * 0.6;
  place(mara, 0, TOP, MARA_Z, Math.PI); pose(mara, lt < 0.5 ? 'idle' : 'touch', lt, 'hopeful');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud'); show(staff);
  crowd(M_PLAZA, i => ['holdWatch'], () => 'smile');
  cam(vlerp(V(11.5, 10.2, 12.5), V(10.2, 10.0, 11.2), sm(lt / 2.2)), V(0.2, 8.0, 3.4), 40);
  focus = V(0, 0, 3.5); span = 14; subj = [V(0, 8, 3.5)];
});
// 4. "…and it gives you…" — the stone blazes (wide, low)
S(L.A1 + 2.2, (lt, t) => {
  glowK = 0.6 + 0.4 * sm(lt / 0.8);
  place(mara, 0, TOP, MARA_Z, Math.PI); pose(mara, 'touch', t, 'awe');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud'); show(staff);
  crowd(M_PLAZA, i => ['holdWatch'], () => 'awe');
  cam(vlerp(V(-17.5, 3.6, 19.5), V(-16.2, 3.8, 18.0), sm(lt / 1.4)), V(-1.2, 7.8, 1.5), 50);
  focus = V(-2, 0, 4); span = 20; subj = [V(0, 8, 1.5), V(-4.2, 7, 2.3), V(0, 7, MARA_Z)];
});
// 5. "…the weapon you were meant for." — sword pops into Mara's raised hand (flash)
S(L.A1 + 3.6, (lt, t) => {
  glowK = 1 - sm(lt / 0.6);
  place(mara, 0, TOP, MARA_Z + 0.25, 0); pose(mara, 'raise', t, 'grin');
  show(maraSword, sm(lt / 0.25)); maraSword.rotation.y = (1 - sm(lt / 0.35)) * 6;
  setFlash(maraSword.getWorldPosition(V(0, 0, 0)).add(V(0, 1.2, 0)), lt, 2.0);
  crowd(M_PLAZA, i => ['cheer'], () => 'grin');
  camOn(mara, 'full', lt, 1.4, { yaw: 10, low: true });
  focus = V(0, 0, MARA_Z); span = 12; subj = [V(0, 8, MARA_Z)];
});
// 6-8. montage: Swords. Bows. Even a frying pan.
function montage(ch, clip, prop, face, camOff, flashUp = 1.4) {
  return (lt, t) => {
    const p = V(-6, 0.04, 18); place(ch, p.x, p.y, p.z, -0.25); pose(ch, clip, t, face);
    show(prop, sm(lt / 0.22)); prop.rotation.z = (1 - sm(lt / 0.3)) * 4;
    setFlash(prop.getWorldPosition(V(0, 0, 0)).add(V(0, flashUp, 0)), lt * 1.4, 0.8);
    crowd(M_PLAZA, () => ['clap'], () => 'smile', V(-6, 0, 18));
    folk.forEach(f => { if (f.holder.position.distanceTo(p) < 5) f.holder.visible = false; });
    cam(vlerp(p.clone().add(camOff), p.clone().add(camOff.clone().multiplyScalar(0.88)), sm(lt / 0.7)), p.clone().add(V(0, 5.0, 0)), 42);
    focus = p.clone(); span = 12; subj = [p.clone().add(V(0, 5, 0))];
  };
}
S(L.A2 - 0.1, montage(swordGuy, 'raise', swordGuyS, 'grin', V(-2.5, 3.4, 11)));
S(L.A3 - 0.05, montage(bowGirl, 'aim', bowGirlB, 'determined', V(3.6, 4.4, 10.5), 0.2));
S(L.A4 - 0.05, (lt, t) => { montage(panGuy, 'holdUp', panGuyP, lt < 0.5 ? 'curious' : 'grin', V(-1.5, 4.6, 10.5), 1.0)(lt, t); });

// ===== Kai at the stone (approved test) =====
S(L.A5 - 0.1, (lt, t) => {
  runeDead = false; glowK = ease((lt - 0.55) / 0.7);
  place(kai, 0, TOP, KAI_Z, Math.PI); pose(kai, lt < 0.3 ? 'idle' : 'touch', lt, lt < 0.9 ? 'hopeful' : 'awe');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud'); show(staff);
  crowd(M_PLAZA, i => [i % 3 ? 'holdWatch' : 'lean'], () => 'smile');
  cam(vlerp(V(11.5, 10.2, 12.5), V(10.4, 10.0, 11.4), sm(lt / 1.35)), V(0.2, 8.2, 3.4), 38);
  focus = V(0, 0, 3); span = 14; subj = [V(0, 8, 3.5)];
});
S(L.A6 - 0.05, (lt, t) => {
  const tt = lt + 0.1; glowK = 1 - ease((tt - 0.75) / 0.32) * (1); if (tt > 0.78 && tt < 1.0) glowK *= 0.55 + 0.45 * Math.sin(t * 90);
  if (tt > 1.0) { glowK = 0; runeDead = true; }
  place(kai, 0, TOP, KAI_Z, Math.PI); pose(kai, 'touch', t, 'awe');
  place(odette, -4.2, TOP, 2.3, -0.75); pose(odette, 'invoke', t, 'proud'); show(staff);
  crowd(M_PLAZA, i => [i % 3 ? 'holdWatch' : 'lean'], () => 'smile');
  cam(vlerp(V(-17.5, 3.6, 19.5), V(-16.4, 3.8, 18.2), sm(lt / 1.05)), V(-1.2, 7.8, 1.5), 50);
  focus = V(-2, 0, 4); span = 20; subj = [V(0, 8, 1.5), V(-4.2, 7, 2.3), V(0, 7, KAI_Z)];
});
S(L.A7 - 0.1, (lt, t) => {
  runeDead = true; glowK = 0;
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'palms', Math.min(lt, 0.99), 'empty');
  crowd(M_PLAZA, i => [i % 3 ? 'holdWatch' : 'lean'], () => 'neutral');
  cam(vlerp(V(1.8, 10.2, KAI_Z + 12.0), V(1.5, 10.0, KAI_Z + 10.6), sm(lt / 1.1)), V(0, 8.0, KAI_Z), 36);
  focus = V(0, 0, KAI_Z); span = 12; subj = [V(0, 7.5, KAI_Z)];
});
// "Not even a spoon." — Kai shrugs, the crowd stares (reverse angle from behind Kai)
S(L.A8 - 0.1, (lt, t) => {
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'shrug', lt, 'empty');
  crowd(M_PLAZA, i => [i % 2 ? 'holdWatch' : 'lean'], i => i % 3 ? 'neutral' : 'smirk', V(0, 0, KAI_Z));
  cam(vlerp(V(-3.0, 11.6, KAI_Z - 5.2), V(-2.6, 11.2, KAI_Z - 4.4), sm(lt / 1.4)), V(0.5, 4.5, KAI_Z + 12), 46);
  focus = V(0, 0, KAI_Z + 8); span = 20; subj = [];
});
// "Rex got a hammer the size of a door." — hammer appears, held high (low angle)
S(L.A9 - 0.1, (lt, t) => {
  glowK = Math.max(0, 1 - lt / 0.7) * 0.9;
  place(rex, 0, TOP, REXT_Z + 0.4, 0); pose(rex, 'raise', t, 'grin'); shoulderHammer.visible = false;
  show(handHammer, sm(lt / 0.3)); handHammer.rotation.y = (1 - sm(lt / 0.4)) * 5;
  setFlash(handHammer.getWorldPosition(V(0, 0, 0)).add(V(0, 2.5, 0)), lt, 3.0);
  crowd(M_PLAZA, i => ['cheer'], () => 'awe');
  camOn(rex, 'full', lt, 1.8, { yaw: 12, low: true, zoom: 1.1 });
  focus = V(0, 0, REXT_Z); span = 14; subj = [V(0, 8, REXT_Z)];
});
// "Hey, Empty Kai," he laughed. — Rex points, hammer on shoulder
S(L.A10 - 0.1, (lt, t) => {
  place(rex, REX.x, 0.04, REX.z, faceTo(REX, V(REX.x + 0.55 * 13, 0, REX.z - 0.83 * 13)) - 0.45); pose(rex, lt < 0.6 ? 'rexPoint' : 'rexLaugh', t, 'laugh'); shoulderHammer.visible = true;
  crowd(M_PLAZA, i => ['raiseLaugh'], () => 'laugh');
  const dir = V(0.55, 0, -0.83).normalize();
  cam(vlerp(V(REX.x, 2.0, REX.z).addScaledVector(dir, 13.0), V(REX.x, 2.1, REX.z).addScaledVector(dir, 11.4), sm(lt / 1.4)), V(REX.x - 0.2, 5.0, REX.z), 44);
  focus = V(REX.x, 0, REX.z + 3); span = 18; subj = [V(REX.x, 5, REX.z)];
});
// "What are you gonna fight with?" — Kai looks down (close) ; "Your feelings?" — crowd laughs
S(L.A11 - 0.1, (lt, t) => {
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'pockets', t, 'sad');
  crowd(M_PLAZA, i => ['holdWatch'], () => 'smirk');
  cam(vlerp(V(-1.4, 9.6, KAI_Z + 11.0), V(-1.2, 9.4, KAI_Z + 10.0), sm(lt / 1.2)), V(0, 8.2, KAI_Z), 34);
  focus = V(0, 0, KAI_Z); span = 12; subj = [V(0, 7.5, KAI_Z)];
});
S(L.A11 + 1.05, (lt, t) => {
  crowd(M_PLAZA, i => ['raiseLaugh'], () => 'laugh', V(0, 0, KAI_Z));
  place(rex, REX.x, 0.04, REX.z, faceTo(REX, V(0, 0, KAI_Z))); pose(rex, 'rexLaugh', t, 'laugh'); shoulderHammer.visible = true;
  cam(vlerp(V(-6, 7.5, -1.5), V(-5.4, 7.2, -0.5), sm(lt / 1.2)), V(1, 5, 15), 50);
  focus = V(0, 0, 14); span = 20; subj = [];
});

// ===== ACT 2 =====
const YARD = V(90, 0, 0);
// "At the training yard, everyone practiced." — wide on the yard
S(L.B1 - 0.1, (lt, t) => {
  crowd(M_YARD, i => [folk[i].weapon === 'Bow' ? 'aim' : 'swingLoop'], () => 'determined', V(98, 0, 0));
  place(kai, 84, 0.04, 4, faceTo(V(84, 0, 4), V(96, 0, 0))); pose(kai, 'holdTarget', t, 'scared'); show(kaiTarget);
  cam(vlerp(V(64, 16, 22), V(66, 14, 19), sm(lt / 2.2)), V(92, 3, 0), 46);
  focus = V(90, 0, 0); span = 22; subj = [];
});
// "Kai held the target." — Kai holding the target, arrows stuck in it, flinching
S(L.B2 - 0.1, (lt, t) => {
  crowd(M_YARD, i => [folk[i].weapon === 'Bow' ? 'aim' : 'swingLoop'], () => 'determined', V(84, 0, 4));
  const kp = V(84, 0.04, 4), ry = faceTo(kp, V(96, 0, 0)); place(kai, kp.x, kp.y, kp.z, ry); pose(kai, 'holdTarget', t, 'scared'); show(kaiTarget);
  kai.holder.updateMatrixWorld(true);
  const tp = kaiTarget.getWorldPosition(V(0, 0, 0)), fwd = V(Math.sin(ry), 0, Math.cos(ry));
  arrows.forEach((a, i) => { a.visible = i < 3 && lt > 0.25 + i * 0.25; if (!a.visible) return;
    a.position.copy(tp).add(V((i - 1) * 0.55, (i % 2) * 0.5 - 0.2, 0)).addScaledVector(fwd, 0.9); a.lookAt(a.position.clone().addScaledVector(fwd, -1)); });
  const cp = kp.clone().addScaledVector(fwd, 14).add(V(-3.5, 0, 0));
  cam(vlerp(cp.clone().setY(7.2), cp.clone().setY(7.0).lerp(kp, 0.12), sm(lt / 1.4)), kp.clone().add(V(0, 5.8, 0)), 40);
  focus = kp.clone(); span = 12; subj = [kp.clone().add(V(0, 5, 0))];
});
// "At the market, a sign went up." / "No weapon, no job."
S(L.B3 - 0.1, (lt, t) => {
  jobSign.position.y = -7 * (1 - sm((lt - 0.3) / 0.6));
  const mk = [V(-96, 0, 4), V(-93, 0, -6), V(-84, 0, 6), V(-86, 0, -2)];
  [mara, swordGuy, bowGirl, panGuy].forEach((c, i) => { place(c, mk[i].x, 0.04, mk[i].z, faceTo(mk[i], V(-90, 0, -4))); pose(c, 'holdWatch', t + i, 'smile'); });
  [maraSword, swordGuyS, bowGirlB, panGuyP].forEach(p => show(p));
  cam(vlerp(V(-74, 9, 22), V(-76, 8.6, 19), sm(lt / 1.6)), V(-91, 4.5, -3), 46);
  focus = V(-90, 0, 0); span = 20; subj = [];
});
S(L.B4 - 0.1, (lt, t) => {
  jobSign.position.y = 0;
  cam(vlerp(V(-88.5, 5.6, 11), V(-88.9, 5.6, 8.5), sm(lt / 1.3)), V(-90, 5.4, -4), 44);
  focus = V(-90, 0, -2); span = 12; subj = [];
});
// "At the town party, Rex gave Kai a gift." (dusk)
const KP = V(-2.0, 0.04, 20), RP = V(2.0, 0.04, 20);
S(L.B5 - 0.1, (lt, t) => {
  place(kai, KP.x, KP.y, KP.z, Math.PI / 2); pose(kai, lt < 1.2 ? 'idle' : 'takeLook', t, lt < 1.2 ? 'hopeful' : 'curious');
  place(rex, RP.x, RP.y, RP.z, -Math.PI / 2); pose(rex, 'give', t, 'smirk'); shoulderHammer.visible = true;
  show(rexStick, lt < 1.2 ? 1 : 0); show(kaiStick, lt < 1.2 ? 0 : 1);
  crowd(M_PARTY, i => ['holdWatch'], () => 'smile', V(0, 0, 20));
  cam(vlerp(V(0.6, 6.6, 30.5), V(0.5, 6.5, 29.3), sm(lt / 2.4)), V(0, 5.0, 19), 52);
  focus = V(0, 0, 21); span = 14; subj = [V(-3, 5, 20), V(3, 5, 20)];
}, 'dusk');
// "A stick." — insert on the stick with its little bow
S(L.B6 - 0.1, (lt, t) => {
  place(kai, KP.x, KP.y, KP.z, Math.PI / 2); pose(kai, 'takeLook', t, 'curious'); show(kaiStick);
  place(rex, RP.x, RP.y, RP.z, -Math.PI / 2); pose(rex, 'rexLaugh', t, 'laugh'); shoulderHammer.visible = true;
  kai.holder.updateMatrixWorld(true); const sp = kaiStick.getWorldPosition(V(0, 0, 0)).add(V(0, 0.6, 0));
  cam(vlerp(sp.clone().add(V(-1.6, 1.4, 4.4)), sp.clone().add(V(-1.3, 1.2, 3.6)), sm(lt / 0.75)), sp, 38);
  focus = KP.clone(); span = 10; subj = [];
}, 'dusk');
// "The whole town laughed."
S(L.B7 - 0.1, (lt, t) => {
  crowd(M_PARTY, i => ['raiseLaugh'], () => 'laugh', V(-3, 0, 20));
  place(rex, RP.x, RP.y, RP.z, -Math.PI / 2 + 0.6); pose(rex, 'rexLaugh', t, 'laugh'); shoulderHammer.visible = true;
  place(kai, KP.x, KP.y, KP.z, Math.PI / 2); pose(kai, 'takeLook', t, 'sad'); show(kaiStick);
  cam(vlerp(V(-9, 6.5, 33), V(-8.4, 6.4, 31.8), sm(lt / 1.1)), V(2, 4.6, 13), 48);
  focus = V(0, 0, 22); span = 18; subj = [];
}, 'dusk');
// "Kai just put his hands in his pockets." — alone by the table
S(L.B8 - 0.1, (lt, t) => {
  place(kai, -6, 0.04, 22, 0.4); pose(kai, 'pockets', t, 'sad');
  crowd(M_PARTY, i => ['holdWatch'], () => 'smile', V(0, 0, 26));
  camOn(kai, 'medium', lt, 1.9, { yaw: -15 });
  focus = V(-6, 0, 22); span = 12; subj = [V(-6, 5, 22)];
}, 'dusk');
// "Only his little sister, Juno, still believed in him." — hug, then a thumbs-up
const JP = V(-8.1, 0.04, 22.6);
S(L.B9 - 0.1, (lt, t) => {
  place(kai, -6, 0.04, 22, 0.4); pose(kai, 'pockets', t, lt < 1.2 ? 'sad' : 'smile');
  place(juno, JP.x, JP.y, JP.z, faceTo(JP, V(-6, 0, 22))); pose(juno, 'hug', t, 'smile');
  crowd(M_PARTY, i => ['holdWatch'], () => 'smile', V(0, 0, 26));
  cam(vlerp(V(-6.5, 6.2, 33.5), V(-6.8, 6.0, 32), sm(lt / 1.6)), V(-6.8, 4.6, 22.2), 36);
  focus = V(-6, 0, 22); span = 12; subj = [V(-6, 5, 22), JP.clone().setY(3)];
}, 'dusk');
S(L.B9 + 1.65, (lt, t) => {
  place(kai, -6, 0.04, 22, 0.4); pose(kai, 'pockets', t, 'smile');
  place(juno, JP.x, JP.y, JP.z, faceTo(JP, V(-6, 0, 30))); pose(juno, 'thumbs', t, 'grin');
  camOn(juno, 'full', lt, 1.2, { yaw: -25 });
  focus = JP.clone(); span = 10; subj = [JP.clone().setY(3)];
}, 'dusk');

// ===== ACT 3 =====
// "Then the ground shook." — party plaza by day, everyone freezes, camera shake on this shot only
S(L.C1 - 0.15, (lt, t) => {
  shake = 0.22 * (1 - sm((lt - 0.9) / 0.4));
  crowd(M_PLAZA, i => ['freeze'], () => 'scared', V(0, 0, -60));
  place(kai, 0, TOP, KAI_Z + 0.25, 0); pose(kai, 'freeze', t, 'scared');
  cam(V(-4, 9, 27.5), V(0, 5, 8), 50);
  focus = V(0, 0, 12); span = 22; subj = [];
});
// "A giant stone golem stood at the town gate, roaring." — very low angle through the gate
S(L.C2 - 0.1, (lt, t) => {
  golemPose('idle', 'roar', sm((lt - 0.6) / 0.5), t);
  cam(vlerp(V(1.5, 14, -46), V(1.2, 15, -51), sm(lt / 2.8)), V(0, 22, -118), 54);
  focus = V(0, 0, -95); span = 36; subj = [];
});
S(L.C2 + 1.7, (lt, t) => {
  golemPose('roar', 'roar', 0, t);
  crowd(M_GATE, i => ['lookUp'], () => 'scared', V(0, 30, -100));
  place(kai, -2, 0.04, -64, Math.PI); pose(kai, 'lookUp', t, 'scared');
  place(juno, -4.5, 0.04, -61.5, Math.PI - 0.2); pose(juno, 'lookUp', t, 'scared');
  cam(vlerp(V(-8, 5.5, -71), V(-7.6, 5.4, -70.2), sm(lt / 1.4)), V(0, 6, -56), 48);
  focus = V(0, 0, -60); span = 18; subj = [];
});
// "Rex swung first." — low hero angle, cut on the swing
const RXG = V(7.5, 0.04, -107);
S(L.C3 - 0.1, (lt, t) => {
  golemPose('roar', 'idle', sm(lt / 0.8), t);
  place(rex, RXG.x, RXG.y, RXG.z, Math.PI - 0.35); pose(rex, 'rexSwing', lt * 0.75, 'determined'); shoulderHammer.visible = false; show(handHammer);
  cam(vlerp(V(16, 1.4, -96), V(15.5, 1.5, -97), sm(lt / 1.0)), V(5, 12, -116), 56);
  focus = V(6, 0, -92); span = 20; subj = [];
});
// "His hammer bounced right off." — spark burst on the shin, hammer spins away
S(L.C4 - 0.1, (lt, t) => {
  golemPose('idle', 'idle', 0, t);
  const hit = V(4.2, 6.5, -114.5);
  setBurst(hit, lt, 1.0);
  flyHammer.visible = true; flyHammer.position.copy(hit).add(V(lt * 9, 1.5 + lt * 11 - 9 * lt * lt, lt * 7)); flyHammer.rotation.set(lt * 11, 0.4, lt * 5);
  cam(vlerp(V(12, 5.5, -100), V(12.3, 5.8, -99), sm(lt / 0.8)), V(5, 8.5, -112), 46);
  focus = hit.clone(); span = 14; subj = [];
});
S(L.C4 + 0.7, (lt, t) => {
  place(rex, RXG.x, RXG.y, RXG.z, Math.PI - 0.35); pose(rex, 'emptyShock', t, 'shock'); shoulderHammer.visible = false;
  golemPose('idle', 'idle', 0, t);
  cam(vlerp(V(12.2, 7.4, -113.5), V(12.0, 7.3, -112.8), sm(lt / 0.8)), V(RXG.x, 6.0, RXG.z), 40);
  focus = RXG.clone(); span = 12; subj = [];
});
// "Arrows snapped." — arrows hit the chest and break
S(L.C5 - 0.1, (lt, t) => {
  golemPose('idle', 'idle', 0, t);
  const chest = V(0, 21, -113.2);
  arrows.forEach((a, i) => {
    const hitT = 0.12 + i * 0.12, k = lt - hitT; a.visible = true; a.scale.set(1.4, 1.4, k < 0 ? 1.4 : 0.6);
    if (k < 0) { a.position.copy(chest).add(V((i - 2.5) * 1.6, (i % 2) * 1.4, 0)).add(V(0, 0, 12 * -k)); a.lookAt(a.position.clone().add(V(0, 0, -1))); }
    else { a.position.copy(chest).add(V((i - 2.5) * 1.6 + k * (i % 2 ? 3 : -3), (i % 2) * 1.4 - 9 * k * k, 0.6 + k * 2)); a.rotation.set(k * 9, i, k * 6); }
  });
  setBurst(chest.clone().add(V(0, 0.5, 0.5)), lt - 0.15, 0.55);
  cam(vlerp(V(4.5, 17, -97), V(4.0, 17.5, -98), sm(lt / 0.9)), chest, 40);
  focus = chest.clone().setY(0); span = 16; subj = [];
});
// "Swords bent."
S(L.C6 - 0.1, (lt, t) => {
  const p = V(-6, 0.04, -106); place(bentGuy, p.x, p.y, p.z, faceTo(p, V(-1.5, 0, -98.5)) + 0.3); pose(bentGuy, 'takeLook', t, 'shock'); show(bentSword);
  golemPose('idle', 'idle', 0, t);
  cam(vlerp(V(-1.5, 7.0, -98.5), V(-1.9, 6.9, -99.3), sm(lt / 0.9)), V(-6.2, 5.4, -106), 38);
  focus = p.clone(); span = 12; subj = [];
});
// "Everyone ran." — shown as ducking and covering, no running
S(L.C7 - 0.1, (lt, t) => {
  golemPose('idle', 'roar', sm(lt / 0.4), t);
  crowd(M_GATE, i => ['cover'], () => 'scared', V(0, 0, -100));
  place(juno, -4.5, 0.04, -61.5, Math.PI - 0.2); pose(juno, 'coverEyes', t, 'scared');
  place(kai, -2, 0.04, -64, Math.PI); pose(kai, 'lookUp', t, 'scared');
  place(odette, -6, 0.04, -61, Math.PI + 0.3); pose(odette, 'nod', t, 'scared'); show(staff);
  cam(vlerp(V(-1, 12, -40), V(-1, 11.5, -42), sm(lt / 1.2)), V(0, 8, -90), 54);
  focus = V(0, 0, -60); span = 18; subj = [];
});
// "But Kai noticed something." — slow push on Kai
S(L.C8 - 0.1, (lt, t) => {
  golemPose('roar', 'hurt', sm(lt / 1.2), t);
  place(kai, -2, 0.04, -64, Math.PI); pose(kai, 'curious', t, 'curious');
  crowd(M_GATE, i => ['cover'], () => 'scared', V(0, 0, -100));
  cam(vlerp(V(-3.2, 6.6, -72.5), V(-3.0, 6.4, -71.5), sm(lt / 1.4)), V(-2, 5.8, -64), 40);
  focus = V(-2, 0, -64); span = 12; subj = [V(-2, 5, -64)];
});
// "The golem wasn't attacking." — medium from below, eyes squinting
S(L.C9 - 0.1, (lt, t) => {
  golemPose('hurt', 'hurt', 0, t);
  cam(vlerp(V(-16, 4, -80), V(-15, 4.5, -82), sm(lt / 1.5)), V(0, 20, -116), 50);
  focus = V(0, 0, -96); span = 30; subj = [];
});
// "It was holding its foot."
S(L.C10 - 0.1, (lt, t) => {
  golemPose('hurt', 'hurt', 0, t);
  cam(vlerp(V(-20, 6, -96), V(-19, 5.5, -97), sm(lt / 1.3)), V(-4, 6, -114), 44);
  focus = V(-4, 0, -96); span = 18; subj = [];
});

// ===== PAYOFF =====
// "Stuck in its foot was an old, rusty sword." — insert, push-in
S(L.D1 - 0.1, (lt, t) => {
  golemPose('hurt', 'hurt', 0, t, 0.3);
  golem.holder.updateMatrixWorld(true); const sp = golem.sword.getWorldPosition(V(0, 0, 0)).add(V(0, 1.4, 0.6));
  cam(vlerp(sp.clone().add(V(-6.5, 3.2, 8.5)), sp.clone().add(V(-3.6, 1.6, 4.8)), sm(lt / 2.4)), sp, 40);
  focus = sp.clone().setY(0); span = 10; subj = [];
});
// "Kai stepped forward, empty-handed, and pulled it out." — Kai at the toe; hands on the hilt; pull
let KAI_FOOT = null;
function solveFoot() {
  golemPose('hurt', 'hurt', 0, 0, 0); golem.holder.updateMatrixWorld(true);
  const grip = golem.sword.getObjectByName('SGrip').getWorldPosition(new THREE.Vector3());
  place(kai, grip.x, 0.04, grip.z + 3, Math.PI); NOW = -10; pose(kai, 'grab', 0); kai.holder.updateMatrixWorld(true);
  const palm = kai.rArm.localToWorld(V(0, -1.95, 0)).add(kai.lArm.localToWorld(V(0, -1.95, 0))).multiplyScalar(0.5);
  KAI_FOOT = V(grip.x - (palm.x - grip.x), 0.04, grip.z + 3 - (palm.z - grip.z) + 0.15); KAI_FOOT.grip = grip;
  // clip check: Kai's front foot must stay in front of the golem's toe
  const toeZ = GOLEM.z + 6.8 * 1; window.CLIPCHECK = { kaiFootZ: KAI_FOOT.z, toeZ, gap: KAI_FOOT.z - 0.62 - toeZ, palmY: palm.y, gripY: grip.y };
}
S(L.D2 - 0.1, (lt, t) => {
  if (!KAI_FOOT) solveFoot();
  golemPose('hurt', 'hurt', 0, t, 0.3);
  const pulled = lt > 1.5;
  place(kai, KAI_FOOT.x, KAI_FOOT.y, KAI_FOOT.z, Math.PI); pose(kai, pulled ? 'pull' : 'grab', pulled ? lt - 1.5 : t, 'determined');
  golem.sword.visible = !pulled; show(kaiRusty, pulled ? 1 : 0);
  if (pulled) setDust(KAI_FOOT.grip.clone().setY(3.2), lt - 1.5, 2.5, 0.9);
  cam(vlerp(V(KAI_FOOT.x + 9, 3.0, KAI_FOOT.z + 9), V(KAI_FOOT.x + 8, 3.2, KAI_FOOT.z + 8), sm(lt / 2.6)), V(KAI_FOOT.x - 1, 6.5, KAI_FOOT.z - 3), 46);
  focus = KAI_FOOT.clone(); span = 16; subj = [];
});
// "The golem… knelt down." — wide, crowd in the foreground
S(L.D3 - 0.1, (lt, t) => {
  const k = sm((lt - 0.5) / 1.1);
  golemPose('hurt', 'kneel', k, t, 0.3); golem.sword.visible = false;
  setDust(GOLEM.clone().add(V(0, 0, 4)), lt - 1.25, 12, 3.2);
  place(kai, KAI_FOOT.x, KAI_FOOT.y, KAI_FOOT.z + 2.5 * k, Math.PI); pose(kai, 'lookUp', t, 'awe'); show(kaiRusty, 0);
  crowd(M_GATE, i => ['lookUp'], () => 'awe', V(0, 20, -100));
  cam(vlerp(V(12, 9, -80), V(11, 9.5, -82), sm(lt / 1.8)), V(0, 13, -114), 50);
  focus = V(0, 0, -80); span = 34; subj = [];
});
// "The whole town went silent." — Rex stares; Juno peeks through her fingers
S(L.D4 - 0.1, (lt, t) => {
  golemPose('kneel', 'kneel', 0, t, 0.3); golem.sword.visible = false;
  place(rex, 4, 0.04, -60, Math.PI); pose(rex, 'emptyShock', t, 'shock'); shoulderHammer.visible = false;
  cam(vlerp(V(5.2, 7.4, -70.5), V(5.0, 7.3, -69.8), sm(lt / 0.8)), V(4, 6.2, -60), 38);
  focus = V(4, 0, -60); span = 12; subj = [];
});
S(L.D4 + 0.75, (lt, t) => {
  golemPose('kneel', 'kneel', 0, t, 0.3);
  place(juno, -4.5, 0.04, -61.5, Math.PI - 0.2); pose(juno, 'peek', t, 'awe');
  cam(vlerp(V(-3.6, 4.8, -70.0), V(-3.7, 4.7, -69.3), sm(lt / 0.8)), V(-4.5, 4.1, -61.5), 38);
  focus = V(-4.5, 0, -61.5); span = 10; subj = [];
});
// "Elder Odette smiled." + her line
S(L.D5 - 0.1, (lt, t) => {
  golemPose('kneel', 'kneel', 0, t, 0.3);
  place(odette, -6, 0.04, -61, Math.PI + 0.3); pose(odette, 'nod', t, 'proud'); show(staff);
  cam(vlerp(V(-8.2, 7.6, -69.5), V(-7.9, 7.5, -68.6), sm(lt / 1.4)), V(-6, 6.6, -61), 36);
  focus = V(-6, 0, -61); span = 12; subj = [];
});
S(L.D6 - 0.1, (lt, t) => {
  golemPose('kneel', 'rest', sm(lt / 2.2), t, 0.3);
  place(kai, KAI_FOOT.x, KAI_FOOT.y, KAI_FOOT.z + 2.5, Math.PI); pose(kai, 'idle', t, 'smile');
  cam(vlerp(V(9, 16, -78), V(8, 15, -81), sm(lt / 2.6)), V(-2, 6, -108), 46);
  focus = V(-3, 0, -88); span = 22; subj = [];
});
// "It gave Kai nothing… because he didn't." — Kai looks at his hands, then smiles
S(L.D7 - 0.1, (lt, t) => {
  golemPose('rest', 'rest', 0, t, 0.3);
  place(kai, KAI_FOOT.x, KAI_FOOT.y, KAI_FOOT.z + 2.5, 0); pose(kai, lt < 1.3 ? 'palmsHold' : 'idle', t, lt < 1.3 ? 'curious' : 'smile');
  const kp = V(KAI_FOOT.x, 0, KAI_FOOT.z + 2.5);
  cam(vlerp(kp.clone().add(V(-2.2, 8.4, 10.5)), kp.clone().add(V(-2.0, 8.3, 9.4)), sm(lt / 2.0)), kp.clone().add(V(0, 7.6, 0)), 36);
  focus = kp.clone(); span = 12; subj = [];
});
// "In this town, everyone gets a weapon at twenty." — Kai's open hand beside the golem's giant hand
let HANDMARK = null;
function solveHand() {
  golemPose('rest', 'rest', 0, 0, 0); golem.holder.updateMatrixWorld(true);
  const fist = golem.holder.getObjectByName('GRFist'), bb = new THREE.Box3().setFromObject(fist), c = bb.getCenter(new THREE.Vector3());
  // Kai stands just outside the fist's box (+x side, toward camera), facing it; arm reaches ~1.9
  const kp = V(bb.max.x + 2.3, 0.04, c.z + 1.2); HANDMARK = { kp, fist: c, box: bb };
  window.CLIPCHECK2 = { fistMinY: bb.min.y, fistMaxX: bb.max.x, kaiX: kp.x, gap: kp.x - 0.75 - bb.max.x };
}
S(L.D8 - 0.1, (lt, t) => {
  if (!HANDMARK) solveHand();
  golemPose('rest', 'rest', 0, t, 0.3);
  const { kp, fist } = HANDMARK; place(kai, kp.x, kp.y, kp.z, faceTo(kp, fist) ); pose(kai, 'handOut', t, 'smile');
  const mid = kp.clone().lerp(fist, 0.4);
  cam(vlerp(mid.clone().add(V(9, 6, 17)), mid.clone().add(V(10.5, 7, 19.5)), sm(lt / 2.4)), mid.clone().add(V(0, 5, 0)), 42);
  focus = mid.clone(); span = 16; subj = [];
});
// "The bravest one got empty hands." — big pull back; crowd cheering at the gate
S(L.D9 - 0.1, (lt, t) => {
  golemPose('rest', 'rest', 0, t, 0.3);
  const { kp, fist } = HANDMARK; place(kai, kp.x, kp.y, kp.z, faceTo(kp, fist)); pose(kai, 'handOut', t, 'smile');
  crowd(M_GATE, i => ['cheer'], () => 'grin', V(0, 0, -90));
  place(juno, -4.5, 0.04, -61.5, Math.PI - 0.2); pose(juno, 'cheer', t, 'grin');
  cam(vlerp(V(-10, 10, -90), V(-16, 28, -62), sm(lt / 2.0)), V(-2, 10, -112), 46);
  focus = V(0, 0, -100); span = 40; subj = [];
});
// loop back: the Forge Stone, glowing softly
S(TIMING.total - 1.0, (lt, t) => {
  glowK = 0.5; runeDead = false;
  crowd(M_PLAZA, i => ['holdWatch'], () => 'smile');
  cam(vlerp(V(0, 22, 40), V(0, 26, 48), sm(lt / 1.0)), V(0, 6, 0), 48);
  focus = V(0, 0, 8); span = 28; subj = [];
});

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.props.forEach(p => (p.visible = false)); });
  golem.holder.visible = false; golem.sword.visible = t < L.D2 + 1.4; flyHammer.visible = false; arrows.forEach(a => (a.visible = false));
  shoulderHammer.visible = true; flash.visible = false; setBurst(V(0, 0, 0), -1); setDust(V(0, 0, 0), -1);
  jobSign.position.y = 0; shake = 0; glowK = 0; runeDead = t > L.A6 + 0.9 && t < TIMING.total - 1.0;
  applyMode(sh.mode);
  sh.fn(lt, t);
  setGlow(glowK, t); grade.uniforms.flash.value = 0.06 * glowK;
  // cheat-cut rule: hide any extra between the camera and a subject, or close to the lens
  const cp = camera.position;
  bunting.forEach(b => (b.visible = b.position.distanceTo(cp) > 9));
  folk.forEach(f => {
    if (!f.holder.visible) return;
    const p = f.holder.position.clone().setY(4);
    if (p.distanceTo(cp) < 7) { f.holder.visible = false; return; }
    const bb = new THREE.Box3().setFromObject(f.holder);
    if (bb.distanceToPoint(cp) < 3.5) { f.holder.visible = false; return; }
    if (subj.some(q => { const r = new THREE.Ray(cp, q.clone().sub(cp).normalize()); const hit = r.intersectBox(bb.clone().expandByScalar(0.3), new THREE.Vector3()); return hit && hit.distanceTo(cp) < q.distanceTo(cp) - 1; })) { f.holder.visible = false; return; }
    if (subj.length && p.distanceTo(cp) < 0.95 * Math.min(...subj.map(q => q.distanceTo(cp)))) { const n = p.clone().project(camera); if (Math.abs(n.x) < 1.3 && n.z < 1) { f.holder.visible = false; return; } }
    for (const s of subj) {
      const seg = s.clone().sub(cp), Lg = seg.length(), u = p.clone().sub(cp).dot(seg) / (Lg * Lg);
      if (u > 0 && u < 0.97 && p.distanceTo(cp.clone().addScaledVector(seg, u)) < 3.0) { f.holder.visible = false; return; }
    }
  });
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 160); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 360 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();
  let wi = -1; WORDS.forEach((w, i) => { if (t >= w.t) wi = i; });
  const capEl = document.getElementById('cap');
  const lastEnd = TIMING.lines.reduce((a, l) => (l.start <= t ? l.end : a), 0);
  if (wi < 0 || t > lastEnd + 0.35) { capEl.textContent = ''; }
  else { const w = WORDS[wi], k = clamp01((t - w.t) / 0.09); capEl.textContent = w.w; capEl.className = w.hot ? 'hot' : ''; capEl.style.fontSize = w.hot ? 'calc(150 * 100vw / 1080)' : '';
    capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, k)})`; }
}



const _rc = new THREE.Raycaster();
// ---------------------------------------------------------------- auto-framing: frameOn(character, kind, {yaw, low, fov}) -> camera that sees the face, keeps it above the captions, never sits inside scenery
const VIS_H = { close: 3.6, medium: 7.2, full: 11, wide: 26 };
function frameOn(ch, kind = 'medium', o = {}) {
  const fov = o.fov || ({ close: 34, medium: 38, full: 42, wide: 48 })[kind];
  ch.holder.updateMatrixWorld(true);
  const s = ch.holder.scale.y, head = ch.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.7 * s, 0));
  const vh = VIS_H[kind] * s * (o.zoom || 1);
  // face sits ~22% above frame centre -> clear of the caption band at 63% height
  const look = head.clone().add(new THREE.Vector3(0, -0.22 * vh, 0));
  let d = vh / (2 * Math.tan(fov * Math.PI / 360));
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(ch.holder.getWorldQuaternion(new THREE.Quaternion())); fwd.y = 0; fwd.normalize();
  const dir = fwd.applyAxisAngle(new THREE.Vector3(0, 1, 0), (o.yaw ?? 20) * Math.PI / 180);
  const lift = o.low ? -0.35 * vh : 0.06 * vh;
  const meshes = []; scene.traverseVisible(m => { if ((m.isMesh || m.isInstancedMesh) && !isCharMesh(m) && m.material && !m.material.transparent) meshes.push(m); });
  for (let k = 0; k < 6; k++) {                 // pull in (and keep framing by widening) if scenery is in the way
    const pos = look.clone().addScaledVector(dir, d).add(new THREE.Vector3(0, lift, 0));
    const ray = pos.clone().sub(look), L = ray.length(); _rc.set(look, ray.normalize()); _rc.far = L + 0.8;
    const hit = _rc.intersectObjects(meshes, false)[0];
    if (!hit) return { pos, look, fov: Math.min(75, 2 * Math.atan(vh / (2 * d)) * 180 / Math.PI) };
    d = Math.max(2.5, (hit.distance - 1.0) * 0.95);
  }
  return { pos: look.clone().addScaledVector(dir, d).add(new THREE.Vector3(0, lift, 0)), look, fov: Math.min(75, 2 * Math.atan(vh / (2 * d)) * 180 / Math.PI) };
}
// camera helper for shots: push-in over the shot length
function camOn(ch, kind, lt, dur, o = {}) {
  const a = frameOn(ch, kind, o), b = frameOn(ch, kind, { ...o, zoom: (o.zoom || 1) * (o.push ?? 0.88) });
  subj = [...subj, ch.head.getWorldPosition(new THREE.Vector3()), ch.holder.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 3, 0))];
  const k = ease(lt / dur); cam(vlerp(a.pos, b.pos, k), vlerp(a.look, b.look, k), lerp(a.fov, b.fov, k));
}

// ---------------------------------------------------------------- automatic shot QA (flags problems before any render)
const NAMED = { kai, rex, odette, juno, mara, swordGuy, bowGirl, panGuy, bentGuy };
function isCharMesh(o) { while (o) { if (chars.some(c => c.holder === o) || o === golem.holder) return true; o = o.parent; } return false; }
function visibleMeshes() { const out = []; scene.traverseVisible(o => { if (o.isMesh || o.isInstancedMesh) out.push(o); }); return out; }
window.qaAt = t => {
  renderAt(t); const flags = [], cp = camera.position.clone(), meshes = visibleMeshes();
  const statics = meshes.filter(m => !isCharMesh(m) && m !== halo && m !== flash && m.material && !m.material.transparent);
  const CAP_Y = 1 - 2 * 0.63;                                   // caption band centre in NDC
  for (const [name, ch] of Object.entries(NAMED)) {
    if (!ch.holder.visible) continue;
    const head = ch.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.7 * ch.holder.scale.y, 0));
    const ndc = head.clone().project(camera);
    if (ndc.z > 1 || Math.abs(ndc.x) > 1.15 || Math.abs(ndc.y) > 1.15) continue;  // not in shot
    const foot = ch.holder.getWorldPosition(new THREE.Vector3()).project(camera);
    const hFrac = Math.abs(ndc.y - foot.y) / 2;                    // character height as fraction of frame
    const big = hFrac > 0.18;                                      // a featured character, not a background extra
    if (!big) continue;
    // 1. face away from camera?
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(ch.holder.getWorldQuaternion(new THREE.Quaternion())); fwd.y = 0; fwd.normalize();
    const toCam = cp.clone().sub(head).setY(0).normalize();
    if (fwd.dot(toCam) < -0.35) flags.push(`${name}: back to camera`);
    // 2. head cropped / off frame
    if (ndc.y > 0.93 || Math.abs(ndc.x) > 0.9) flags.push(`${name}: head cropped at frame edge`);
    // 3. caption over the face (close shots only)
    if (hFrac > 0.45 && Math.abs(ndc.y - CAP_Y) < 0.12 && Math.abs(ndc.x) < 0.45) flags.push(`${name}: caption covers face`);
    // 4. something solid between camera and face
    const dir = cp.clone().sub(head), dist = dir.length(); _rc.set(head, dir.normalize()); _rc.far = dist;
    const hit = _rc.intersectObjects(statics, false)[0];
    if (hit) flags.push(`${name}: view blocked by ${hit.object.name || hit.object.type} at ${hit.distance.toFixed(1)}m`);
  }
  // 5. camera inside or touching scenery: short rays in 6 directions hitting backfaces/frontfaces
  const near = [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]].map(d => { _rc.set(cp, new THREE.Vector3(...d)); _rc.far = 0.6; return _rc.intersectObjects(statics, false).length; }).reduce((a, b) => a + b, 0);
  const fwdC = new THREE.Vector3(); camera.getWorldDirection(fwdC); _rc.set(cp, fwdC); _rc.far = 2.5;
  const front = _rc.intersectObjects(statics, false)[0];
  if (near >= 2 || front) flags.push(`camera inside/against scenery${front ? ' (' + (front.object.name || 'mesh') + ' ' + front.distance.toFixed(1) + 'm ahead)' : ''}`);
  return flags;
};

renderAt(+(params.get('t') || 0));
window.renderAt = renderAt;
window.END = END; window.FPS = FPS;
window.SHOT_STARTS = SHOTS.map(s => s.t0);
window.pickAt = (x, y) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x * 2 - 1, -(y * 2 - 1)), camera); const h = rc.intersectObjects(scene.children, true).filter(i => i.object.visible); return h.slice(0, 3).map(i => [i.object.name, i.object.type, i.object.material && i.object.material.color && i.object.material.color.getHexString(), i.object.parent && i.object.parent.name, i.point.toArray().map(v => +v.toFixed(1))]); };
window.ready = true;
})().catch(e => { document.body.dataset.error = String(e.stack || e); console.error(e); });
