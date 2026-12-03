// "Three Knocks" — in this town, lock your door at sunset.
// Saved preset (ACES 0.98, VSM sun, GTAO, light bloom, grade, SMAA). Gesture-only staging, no locomotion.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import ASSETS_B64 from './wish_model.js';
import { makeClip } from './animations.js';
import WORDS from './knock_words.json';
import TIMING from './knock_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 1313;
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
const CINE = params.get('cine') !== '0', ANIME = params.get('anime') === '1';
const SUN_DIR = CINE ? V(-0.5, 0.52, 0.7).normalize() : V(-0.55, 1, 0.45).normalize();
if (CINE) { sun.shadow.radius = 7; sun.shadow.bias = -0.0003; }
const rim = new THREE.DirectionalLight(0xa9cbff, 0); scene.add(rim, rim.target);
scene.add(hemi, sun, sun.target);

const rt = new THREE.WebGLRenderTarget(RW, RH, { samples: QP('msaa') ?? 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const AOS = QP('ao') ?? 16, AOR = QP('aor') || 1;
const gtao = new GTAOPass(scene, camera, Math.round(RW * AOR), Math.round(RH * AOR));
gtao.blendIntensity = CINE ? 0.95 : 0.6;
gtao.updateGtaoMaterial({ radius: CINE ? 1.7 : 1.4, distanceExponent: 1.5, thickness: 2, scale: 1, samples: Math.max(AOS, 1) });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: QP('pds') || 16 });
if (AOS > 0) composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.004, maxblur: 0.009 }); bokeh.enabled = false;
if (CINE) composer.addPass(bokeh);
const fgScene = new THREE.Scene(); const fgPass = new RenderPass(fgScene, camera); fgPass.clear = false; fgPass.clearDepth = true; composer.addPass(fgPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(RW, RH), 0.22, 0.4, 1.7);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, vig: { value: 0.28 }, flash: { value: 0 }, cine: { value: CINE ? 1 : 0 }, seed: { value: 0 }, res: { value: new THREE.Vector2(RW, RH) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig,flash,cine,seed;uniform vec2 res;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
    void main(){vec2 d=vUv-.5;vec4 c=texture2D(tDiffuse,vUv);
      if(cine>.5){vec2 o=d*length(d)*2.2/res; c.r=texture2D(tDiffuse,vUv+o).r; c.b=texture2D(tDiffuse,vUv-o).b;}
      float l=dot(c.rgb,vec3(.2126,.7152,.0722));
      c.rgb=mix(vec3(l),c.rgb,sat);
      if(cine>.5){
        vec3 sh=vec3(.03,.0,-.03), hi=vec3(.055,.02,-.03);
        c.rgb+=sh*(1.-smoothstep(.0,.55,l))+hi*smoothstep(.45,1.,l);
        c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.22); c.rgb*=vec3(1.04,.99,.93);
        c.rgb=c.rgb*.97+.018;
        c.rgb+=(h(vUv*res)-.5)*.03;
      }
      vec2 e=d;e.x*=.75;c.rgb*=1.-vig*smoothstep(.25,.85,length(e)*1.4);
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
  EyeRed: new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: new THREE.Color('#ff0a0a'), emissiveIntensity: 6 }),
  LampShade: new THREE.MeshStandardMaterial({ color: '#ffe7a8', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 1.2 }),
  FlashLens: new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: new THREE.Color('#fff2c0'), emissiveIntensity: 1.6 }),
  Bulb: new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 4, roughness: 0.3 }),
  OnAir: new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: new THREE.Color('#ff2a2a'), emissiveIntensity: 2.5 }),
  Brass: new THREE.MeshStandardMaterial({ color: '#B08A3E', roughness: 0.35, metalness: 0.7 }),
  Eye: new THREE.MeshStandardMaterial({ color: '#ffd27a', roughness: 0.4, emissive: new THREE.Color('#ffa21e'), emissiveIntensity: 3.2 }),
  Steel: new THREE.MeshStandardMaterial({ color: '#d4d9e0', roughness: 0.25, metalness: 0.75, envMapIntensity: 1.6 }),
  Gold: new THREE.MeshStandardMaterial({ color: '#E8B931', roughness: 0.3, metalness: 0.7 }),
  WMGlass: new THREE.MeshStandardMaterial({ color: '#BFE9FF', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45, envMapIntensity: 2.5 }),
  Gold: new THREE.MeshStandardMaterial({ color: '#F2C230', roughness: 0.25, metalness: 0.85, envMapIntensity: 2.0 }),
  Water: new THREE.MeshStandardMaterial({ color: '#7FC8E8', roughness: 0.05, metalness: 0.2, envMapIntensity: 2.0 }),
  Crystal: new THREE.MeshStandardMaterial({ color: '#9feaff', roughness: 0.1, metalness: 0.1, emissive: new THREE.Color('#4fd6ff'), emissiveIntensity: 1.2 }),
  inst: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
};
const DEF = {
  Wall: '#9FC7B5', Trim: '#FFFFFF', Roof: '#5B6170', Window: '#a9d8f5', Door: '#B5533C', Foundation: '#8E8A84',
  Porch: '#CDBBA0', Metal: '#3A3D44', Trunk: '#7A5233', Leaves: '#5DB648', PineLeaves: '#2F7A45', Bush: '#4FA43F',
  Lamp: '#FFF4C8', Brick: '#A9553F', Cloud: '#FFFFFF', Wood: '#8A5A35', SignBoard: '#FFFFFF',
  Rock: '#8C8F96', RockDark: '#5F626A', Plinth: '#BDB6A8', Moss: '#5E8C3A', Grip: '#5A3A22', HammerHead: '#4B5260',
  String: '#EDE6D6', PanBlack: '#2A2B30', HatBand: '#ffffff', GolemStone: '#8B8F86', GolemDark: '#6C7068', Rust: '#8A4B2A', RustDark: '#5E3420',
  Straw: '#E2C46B', TargetRed: '#D23B2E', Awning: '#E5533D', AwningW: '#FFFFFF', Crate: '#B98A52', Apple: '#D83A2E', Cloth: '#F4EFE6', Cake: '#F6D7E2', Ribbon: '#E5533D', WallStone: '#A9A397', GateWood: '#7A5233', Desk: '#9C6B3F', CounterBody: '#2B2533', CounterDark: '#1A1620', Dial: '#F3EEDC', Stone2: '#B7AE9C', StoneDark: '#8F8676', RoofSlate: '#4A5160', ClockDial: '#F3EEDC', ShopWall: '#E9C9A0', ShopTrim: '#FFFFFF', Cardboard: '#C49A62', CardboardDark: '#A87F4A', Tape: '#D9C8A0', CanMetal: '#7D8590', Sheet: '#7FA7D9', Pillow: '#FFFFFF', PhoneBody: '#202228', PhoneScreen: '#000000', FlashBody: '#E5533D', StageWood: '#B9834F', StageDark: '#7A5233', StageSkirt: '#C0392B', Backdrop: '#2F3E6E', Frame: '#E8B931', Podium: '#8A5A35', MicBlack: '#202228', MicGrille: '#9AA0A8', Flower1: '#F4A7C0', Flower2: '#FFFFFF', Vine: '#4F8F3A', ArchWhite: '#F4F1EA', Console: '#3A3D44', Fabric: '#5B7DB1', Cushion: '#6F8FC4', TVBody: '#1E2026', TVScreen: '#000000', Plate: '#FFFFFF', Cup: '#E5533D', FloatBase: '#3D7BF0', FloatTrim: '#F2C230', Petal: '#FF7FAF', Balloon1: '#E5333D', Balloon2: '#F2C230', Balloon3: '#47B26B', Page: '#FFF8E6', BookCover: '#2F5D8A', MenuRed: '#C0392B', Wheel: '#2A2B30', PlaneBody: '#F4F6FA', PlaneStripe: '#E5533D', PlaneWin: '#2A3550', PlaneWing: '#C9CFD8', NLBase: '#E8DCC8', Steel: '#9AA3AE', StoveWhite: '#F2F2F0', Burner: '#2A2B30', PotRed: '#C0392B', Board: '#B98A52', Clip: '#9AA0A8', Paper: '#FBF8EF', FrameWood: '#8A5A35', PhotoSlot: '#ffffff', MailBlue: '#2F5D8A', CarBody: '#3D7BF0', Tyre: '#222327', Hub: '#B8BEC6', Marble: '#EDE6DA', Copper: '#5FA38E', Water: '#7FC8E8', TruckBody: '#E5533D', TruckBox: '#F4F1EA', TruckGlass: '#2A3550', ScrollPaper: '#F3E6C4', ScrollRod: '#8A5A35', WMBody: '#7B3FE4', WMTrim: '#F2C230', WMDark: '#2A1F45', Gold: '#F2C230', Cone: '#D9A35A', ScoopPink: '#F7A8C8', ScoopMint: '#A8F0D0', DoorRed: '#B5533C', Knob: '#E8C76A', Foundation: '#B7AE9C',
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
const IRIS = { brown: ['#3a2213', '#7a4a24', '#c98b4a'], blue: ['#16305e', '#2f6bd1', '#8cc4ff'], green: ['#16402a', '#2f8f57', '#9be0a8'], amber: ['#4a2a08', '#b06a12', '#f2c15a'], grey: ['#22262e', '#5a6474', '#b7c2d0'] };
function drawFace(k, beard = false, iris = 'brown', bcol = 'rgba(74,50,34,0.92)') {
  return canvasTex(512, 512, g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (beard) { g.fillStyle = bcol; g.beginPath(); g.moveTo(118, 270); g.quadraticCurveTo(120, 430, 256, 452); g.quadraticCurveTo(392, 430, 394, 270); g.quadraticCurveTo(330, 318, 256, 300); g.quadraticCurveTo(182, 318, 118, 270); g.fill();
      g.beginPath(); g.ellipse(256, 300, 92, 24, 0, Math.PI, 2 * Math.PI); g.fill(); g.fillStyle = bcol; g.beginPath(); g.moveTo(166, 296); g.quadraticCurveTo(256, 262, 346, 296); g.quadraticCurveTo(256, 284, 166, 296); g.fill(); }
    const eye = !ANIME ? (x, y, rx, ry) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.26, 0, 0, 7); g.fill(); }
    : (x, y, rx, ry) => {   // anime eye: tall sclera, gradient iris, pupil, two highlights, heavy upper lash with an outer flick
      const W = rx * 1.85, H = ry * 1.36, out = x < 256 ? -1 : 1, IR = IRIS[iris] || IRIS.brown;
      const scl = () => { g.beginPath(); g.moveTo(x - W, y - H * 0.25); g.bezierCurveTo(x - W, y - H * 1.05, x + W, y - H * 1.15, x + W, y - H * 0.3); g.bezierCurveTo(x + W, y + H * 0.95, x - W, y + H * 1.0, x - W, y - H * 0.25); g.closePath(); };
      g.fillStyle = '#ffffff'; scl(); g.fill();
      g.save(); scl(); g.clip();
      const gr = g.createLinearGradient(0, y - H, 0, y + H); gr.addColorStop(0, IR[0]); gr.addColorStop(0.55, IR[1]); gr.addColorStop(1, IR[2]);
      g.fillStyle = gr; g.beginPath(); g.ellipse(x - out * W * 0.04, y + H * 0.1, W * 0.74, H * 0.9, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - W, y - H * 1.2, W * 2, H * 0.55);
      g.fillStyle = '#120c0a'; g.beginPath(); g.ellipse(x - out * W * 0.04, y + H * 0.12, W * 0.36, H * 0.46, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - out * W * 0.04, y + H * 0.62, W * 0.42, H * 0.14, 0, 0, 7); g.fill();
      g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - W * 0.3, y - H * 0.32, W * 0.3, H * 0.24, -0.4, 0, 7); g.fill();
      g.beginPath(); g.arc(x + W * 0.3, y + H * 0.42, W * 0.12, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 11 * ry / 32; g.beginPath(); g.moveTo(x - W * 1.08, y - H * 0.2); g.bezierCurveTo(x - W * 0.9, y - H * 1.12, x + W * 0.9, y - H * 1.2, x + W * 1.12, y - H * 0.32); g.stroke();
      g.lineWidth = 7 * ry / 32; g.beginPath(); g.moveTo(x + out * W * 0.95, y - H * 0.55); g.lineTo(x + out * W * 1.45, y - H * 0.95); g.stroke();
      g.lineWidth = 4 * ry / 32; g.beginPath(); g.moveTo(x + out * W * 0.9, y + H * 0.45); g.quadraticCurveTo(x + out * W * 0.4, y + H * 0.95, x - out * W * 0.2, y + H * 0.92); g.stroke();
    };
    if (ANIME && !beard) { g.fillStyle = 'rgba(255,120,130,0.22)'; for (const bx of [176, 336]) { g.beginPath(); g.ellipse(bx, 300, 34, 14, 0, 0, 7); g.fill(); } }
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
    else if (k === 'breath') { eye(196, 232, 26, 38); eye(316, 232, 26, 38); brow(160, 170, 226, 160, 14); brow(352, 170, 286, 160, 14); g.fillStyle = '#e8a0a0'; g.beginPath(); g.ellipse(170, 318, 34, 22, 0, 0, 7); g.ellipse(342, 318, 34, 22, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(236, 330); g.lineTo(276, 330); g.stroke(); }
    else if (k === 'yell') { eye(200, 230, 20, 30); eye(312, 230, 20, 30); brow(164, 176, 232, 188, 16); brow(348, 176, 280, 188, 16); openSmile(296, 60, 86); }
    else if (k === 'talk') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(256, 322, 34, 22, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); }
    else if (k === 'talk2') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(222, 322); g.lineTo(290, 322); g.stroke(); }
    else if (k === 'cry' || k === 'crysmile') {
      if (k === 'cry') { eye(204, 246, 17, 26); eye(308, 246, 17, 26); brow(166, 186, 232, 204, 13); brow(346, 186, 280, 204, 13); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(220, 338); g.bezierCurveTo(240, 322, 272, 322, 292, 338); g.stroke(); }
      else { arcLine(200, 250, 26, 1.15 * Math.PI, 1.85 * Math.PI, 13); arcLine(312, 250, 26, 1.15 * Math.PI, 1.85 * Math.PI, 13); arcLine(256, 288, 52, 0.18 * Math.PI, 0.82 * Math.PI, 12); }
      g.fillStyle = 'rgba(120,200,255,0.9)'; for (const x of [196, 316]) { g.beginPath(); g.moveTo(x - 8, 268); g.quadraticCurveTo(x - 14, 330, x - 4, 372); g.quadraticCurveTo(x + 10, 330, x + 8, 268); g.fill(); } }
    else if (k === 'sleep') { arcLine(200, 236, 24, 0.15 * Math.PI, 0.85 * Math.PI, 11); arcLine(312, 236, 24, 0.15 * Math.PI, 0.85 * Math.PI, 11); g.fillStyle = '#3a1418'; g.beginPath(); g.ellipse(256, 330, 16, 12, 0, 0, 7); g.fill(); }
    else if (k === 'bored') { g.strokeStyle = INK; g.lineWidth = 12; for (const x of [200, 312]) { g.beginPath(); g.moveTo(x - 26, 236); g.lineTo(x + 26, 236); g.stroke(); } eye(200, 250, 14, 12); eye(312, 250, 14, 12); g.beginPath(); g.moveTo(226, 326); g.lineTo(286, 326); g.stroke(); }
    else if (k === 'stare') { const be = (x, y) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 44, 44, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); };
      be(196, 238); be(316, 238); brow(152, 178, 236, 196, 16); brow(360, 178, 276, 196, 16); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(222, 330); g.lineTo(290, 330); g.stroke(); }
    else if (k === 'evil') { brow(150, 196, 236, 226, 20); brow(362, 196, 276, 226, 20);
      g.fillStyle = '#3a1418'; g.beginPath(); g.moveTo(170, 300); g.quadraticCurveTo(256, 330, 342, 300); g.quadraticCurveTo(256, 400, 170, 300); g.fill();
      g.save(); g.beginPath(); g.moveTo(170, 300); g.quadraticCurveTo(256, 330, 342, 300); g.quadraticCurveTo(256, 400, 170, 300); g.clip(); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(178 + i * 21, 300); g.lineTo(188 + i * 21, 326); g.lineTo(198 + i * 21, 300); g.fill(); } g.restore();
      g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(170, 300); g.quadraticCurveTo(256, 330, 342, 300); g.quadraticCurveTo(256, 400, 170, 300); g.stroke(); }
    else if (k === 'strain') { arcLine(200, 244, 24, 1.15 * Math.PI, 1.85 * Math.PI, 14); arcLine(312, 244, 24, 1.15 * Math.PI, 1.85 * Math.PI, 14); brow(160, 196, 232, 214, 18); brow(352, 196, 280, 214, 18);
      g.fillStyle = '#fff'; g.fillRect(196, 300, 120, 44); g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(196, 300, 120, 44); g.lineWidth = 5; for (let x = 226; x < 316; x += 30) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 344); g.stroke(); } g.beginPath(); g.moveTo(196, 322); g.lineTo(316, 322); g.stroke(); }
    else if (k === 'tired') { g.strokeStyle = INK; g.lineWidth = 12; for (const x of [200, 312]) { g.beginPath(); g.moveTo(x - 26, 242); g.lineTo(x + 26, 242); g.stroke(); } eye(200, 254, 14, 12); eye(312, 254, 14, 12); brow(166, 200, 232, 214, 12); brow(346, 200, 280, 214, 12); arcLine(256, 352, 30, 1.25 * Math.PI, 1.75 * Math.PI, 10);
      g.strokeStyle = 'rgba(60,40,30,0.5)'; g.lineWidth = 5; for (const x of [200, 312]) { g.beginPath(); g.arc(x, 280, 22, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); } g.beginPath(); g.moveTo(200, 170); g.lineTo(312, 170); g.stroke(); g.beginPath(); g.moveTo(214, 150); g.lineTo(298, 150); g.stroke(); }
    else if (k === 'grin') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); openSmile(292, 66, 52); }
  });
}
const FACES = {};
const FACE_KEYS = ['neutral', 'hopeful', 'smile', 'awe', 'laugh', 'empty', 'proud', 'sad', 'scared', 'shock', 'curious', 'determined', 'smirk', 'grin', 'breath', 'yell', 'talk', 'talk2', 'cry', 'crysmile', 'sleep', 'bored', 'stare', 'evil', 'strain', 'tired'];
const faceMat = map => new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
for (const k of FACE_KEYS) { FACES[k] = faceMat(drawFace(k)); FACES['b_' + k] = faceMat(drawFace(k, true)); FACES['w_' + k] = faceMat(drawFace(k, true, 'brown', 'rgba(244,244,244,0.97)')); }
function faceFor(o, k) { if (!ANIME) return FACES[(o.wbeard ? 'w_' : o.beard ? 'b_' : '') + k]; const key = (o.eyes || 'brown') + '|' + (o.beard ? 1 : 0) + '|' + k; if (!FACES[key]) FACES[key] = faceMat(drawFace(k, !!o.beard, o.eyes || 'brown')); return FACES[key]; }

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
for (const n of ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Messy', 'Buzz', 'TallBun', 'SpaceBuns', 'ChefHat']) { const a = G('Acc_' + n); a.position.set(0, 0, 0); a.updateMatrixWorld(true); kit.acc[n] = a; }
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'Shop', 'CardBox', 'TrashCan', 'Bed', 'Desk', 'DeskLamp', 'Chair', 'Phone', 'Couch', 'TV', 'Book', 'Menu', 'Crate', 'Airplane', 'Clipboard', 'Letter', 'Mailbox2', 'Stage', 'Podium', 'CityHall', 'Fountain', 'Car', 'Truck', 'Scroll', 'WishMachine', 'Coin', 'IceCream', 'DoorSlab']) kit[n] = bake(G(n));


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
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), faceFor(o, o.face || 'neutral'));
  face.position.set(0, 0.68, 0.656); head.add(face);
  const holder = new THREE.Group(); holder.add(c); holder.scale.setScalar(o.scale || 1); scene.add(holder);
  const ch = { holder, root: c, head, face, mixer: new THREE.AnimationMixer(c), actions: {}, cur: null, opts: o, props: [],
    torso: c.getObjectByName('Torso'), rArm: c.getObjectByName('RightArm'), lArm: c.getObjectByName('LeftArm') };
  chars.push(ch); return ch;
}
const BLEND = 0.22;
let NOW = 0;
function pose(ch, clip, time, face) {
  if (!CL[clip]) throw new Error('missing clip ' + clip);
  if (face && !FACES[face]) throw new Error('missing face ' + face);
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
  if (face) ch.face.material = faceFor(ch.opts, face);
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

// ================================================================ THE WISH MACHINE (story body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));
const WT = (line, i) => { const ws = WORDS.filter(w => w.line === line); return ws[Math.min(i, ws.length - 1)].t; };
const addBox = (parent, size, pos, col, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat('c', col)); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- clips (gestures only — nobody walks or runs)
const SIT = { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0] };
CL.sitOld = loop3('sitOld', 2.4, { ...SIT, LeftArm: [-36, 0, 4], RightArm: [-36, 0, -4], Torso: [24, 0, 0], Head: [-14, 0, 0], pos: [0, -2.05, 0] }, { ...SIT, LeftArm: [-38, 0, 4], RightArm: [-38, 0, -4], Torso: [26, 0, 0], Head: [-16, 4, 0], pos: [0, -2.08, 0] });
CL.sitOldHold = loop3('sitOldHold', 2.4, { ...SIT, LeftArm: [-36, 0, 4], RightArm: [-62, 0, 22], Torso: [20, 0, 0], Head: [-12, 22, 0], pos: [0, -2.05, 0] }, { ...SIT, LeftArm: [-38, 0, 4], RightArm: [-63, 0, 22], Torso: [21, 0, 0], Head: [-14, 26, 0], pos: [0, -2.07, 0] });
CL.hunch = loop3('hunch', 2.6, { Torso: [26, 0, 0], Head: [-20, 0, 0], LeftArm: [-24, 0, 6], RightArm: [-24, 0, -6] }, { Torso: [28, 0, 0], Head: [-22, 4, 0], LeftArm: [-26, 0, 6], RightArm: [-26, 0, -6], pos: [0, -0.04, 0] });
CL.float = loop3('float', 2.2, { LeftArm: [-40, 0, 60], RightArm: [-40, 0, -60], Head: [10, 0, 0], LeftLeg: [-8, 0, 0], RightLeg: [4, 0, 0] }, { LeftArm: [-46, 0, 66], RightArm: [-46, 0, -66], Head: [12, 0, 0], LeftLeg: [-12, 0, 0], RightLeg: [6, 0, 0], pos: [0, 0.5, 0] });
CL.absorb = loop3('absorb', 1.2, { LeftArm: [-150, 0, 40], RightArm: [-150, 0, -40], Torso: [-10, 0, 0], Head: [-18, 0, 0], LeftLeg: [-6, 0, 0] }, { LeftArm: [-158, 0, 48], RightArm: [-158, 0, -48], Torso: [-12, 0, 0], Head: [-22, 0, 0], LeftLeg: [-10, 0, 0], pos: [0, 0.3, 0] });
CL.takeHand = loop3('takeHand', 1.4, { RightArm: [-75, 0, 10], LeftArm: [-20, 0, 30], Torso: [6, 0, 0], Head: [10, 0, 0] }, { RightArm: [-78, 0, 12], LeftArm: [-24, 0, 34], Torso: [7, 0, 0], Head: [12, 0, 0], pos: [0, 0.03, 0] });
CL.convulse = loop3('convulse', 0.24, { LeftArm: [-120, 0, 70], RightArm: [-120, 0, -70], Torso: [-16, 0, 6], Head: [-26, 0, 8], LeftLeg: [-20, 0, 0] }, { LeftArm: [-100, 0, 80], RightArm: [-100, 0, -80], Torso: [-10, 0, -6], Head: [-18, 0, -8], RightLeg: [-20, 0, 0], pos: [0, 0.2, 0] });
CL.pushOut = loop3('pushOut', 0.9, { RightArm: [-90, 0, 16], LeftArm: [-90, 0, -16], Torso: [8, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-94, 0, 10], LeftArm: [-94, 0, -10], Torso: [10, 0, 0], Head: [-6, 0, 0], pos: [0, 0.02, 0] });
CL.raiseR = loop3('raiseR', 1.2, { RightArm: [-150, 0, -14], LeftArm: [0, 0, 6], Head: [-14, -10, 0], Torso: [-4, 0, 0] }, { RightArm: [-154, 0, -16], LeftArm: [2, 0, 8], Head: [-16, -12, 0], Torso: [-5, 0, 0], pos: [0, 0.04, 0] });
CL.palmUp = loop3('palmUp', 1.6, { RightArm: [-70, 0, 10], LeftArm: [0, 0, 6], Head: [22, -8, 0], Torso: [4, 0, 0] }, { RightArm: [-72, 0, 12], LeftArm: [2, 0, 8], Head: [24, -10, 0], Torso: [5, 0, 0], pos: [0, 0.02, 0] });
CL.bothArc = loop3('bothArc', 0.5, { RightArm: [-70, 0, -40], LeftArm: [-70, 0, 40], Head: [-4, 0, 0] }, { RightArm: [-74, 0, -46], LeftArm: [-74, 0, 46], Head: [-6, 0, 0], pos: [0, 0.03, 0] });
CL.hideHands = loop3('hideHands', 1.8, { RightArm: [34, 0, 10], LeftArm: [34, 0, -10], Head: [6, 14, 0], Torso: [-2, 0, 0] }, { RightArm: [36, 0, 10], LeftArm: [36, 0, -10], Head: [8, 18, 0], Torso: [-3, 0, 0], pos: [0, 0.02, 0] });
CL.gloveOn = loop3('gloveOn', 0.7, { RightArm: [-60, 0, 30], LeftArm: [-58, 0, -30], Head: [24, 0, 0], Torso: [6, 0, 0] }, { RightArm: [-64, 0, 28], LeftArm: [-62, 0, -26], Head: [26, 0, 0], Torso: [6, 0, 0], pos: [0, -0.02, 0] });
CL.blast = loop3('blast', 0.3, { RightArm: [-142, 0, -6], LeftArm: [-142, 0, 6], Torso: [-10, 0, 0], Head: [-22, 0, 0], LeftLeg: [-18, 0, 0], RightLeg: [12, 0, 0] }, { RightArm: [-146, 0, -10], LeftArm: [-146, 0, 10], Torso: [-12, 0, 0], Head: [-24, 0, 0], LeftLeg: [-18, 0, 0], RightLeg: [12, 0, 0], pos: [0, -0.05, 0] });
CL.reachUp = loop3('reachUp', 1.0, { RightArm: [-150, 0, -6], LeftArm: [-10, 0, 10], Torso: [-6, 0, 0], Head: [-26, 0, 0] }, { RightArm: [-154, 0, -6], LeftArm: [-12, 0, 12], Torso: [-7, 0, 0], Head: [-28, 0, 0], pos: [0, 0.06, 0] });
CL.reachDown = loop3('reachDown', 1.0, { RightArm: [-46, 0, -6], LeftArm: [-30, 0, 50], Torso: [24, 0, 0], Head: [20, 0, 0] }, { RightArm: [-48, 0, -6], LeftArm: [-34, 0, 56], Torso: [26, 0, 0], Head: [22, 0, 0], pos: [0, 0.3, 0] });
CL.whisper = loop3('whisper', 1.2, { RightArm: [-110, 0, -40], LeftArm: [-60, 0, 20], Torso: [10, 0, 0], Head: [6, -14, 0] }, { RightArm: [-112, 0, -42], LeftArm: [-61, 0, 21], Torso: [11, 0, 0], Head: [8, -18, 0], pos: [0, -0.02, 0] });
CL.read2 = loop3('read2', 2.0, { RightArm: [-78, 0, 12], LeftArm: [-78, 0, -12], Head: [14, 0, 0] }, { RightArm: [-79, 0, 12], LeftArm: [-79, 0, -12], Head: [16, 0, 4] });
CL.pointLaugh = loop3('pointLaugh', 0.5, { RightArm: [-90, 0, 0], LeftArm: [-30, 0, 30], Torso: [-6, 0, 0], Head: [-8, 0, 0] }, { RightArm: [-92, 0, 0], LeftArm: [-36, 0, 36], Torso: [4, 0, 0], Head: [6, 0, 0], pos: [0, -0.05, 0] });
CL.handOnShoulder = loop3('handOnShoulder', 2.4, { RightArm: [-70, 0, 46], LeftArm: [4, 0, 6], Head: [6, 16, 0] }, { RightArm: [-71, 0, 46], LeftArm: [4, 0, 6], Head: [6, 20, 0], pos: [0, 0.02, 0] });
CL.handHold = loop3('handHold', 2.4, { RightArm: [-24, 0, 28], LeftArm: [4, 0, 6], Head: [4, 20, 0] }, { RightArm: [-25, 0, 29], LeftArm: [4, 0, 6], Head: [4, 26, 0], pos: [0, 0.02, 0] });
CL.lie = loop3('lie', 3.0, { Head: [4, 0, 6], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4] }, { Head: [4, 0, 8], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4], pos: [0, 0.03, 0] });
CL.fall = loop3('fall', 0.5, { LeftArm: [-160, 0, 50], RightArm: [-160, 0, -50], Torso: [-10, 0, 0], Head: [-20, 0, 0], LeftLeg: [-30, 0, 0], RightLeg: [10, 0, 0] }, { LeftArm: [-170, 0, 60], RightArm: [-170, 0, -60], Torso: [-12, 0, 0], Head: [-24, 0, 0], LeftLeg: [10, 0, 0], RightLeg: [-30, 0, 0] });
CL.highFive = loop3('highFive', 1.0, { RightArm: [-140, 0, 10], LeftArm: [0, 0, 6], Torso: [6, 0, 0], Head: [-10, 0, 0] }, { RightArm: [-142, 0, 12], LeftArm: [2, 0, 8], Torso: [7, 0, 0], Head: [-12, 0, 0], pos: [0, 0.04, 0] });
CL.crouchFive = loop3('crouchFive', 1.0, { RightArm: [-112, 0, 6], LeftArm: [-10, 0, 10], Torso: [18, 0, 0], Head: [-14, 0, 0], LeftLeg: [-40, 0, 0], RightLeg: [-10, 0, 0], pos: [0, -0.5, 0] }, { RightArm: [-114, 0, 6], LeftArm: [-12, 0, 10], Torso: [19, 0, 0], Head: [-16, 0, 0], LeftLeg: [-40, 0, 0], RightLeg: [-10, 0, 0], pos: [0, -0.48, 0] });

// ---------------------------------------------------------------- cast: a zombie family (shown only in shadow until the reveal) and a lost human kid
CL.zombieArms = loop3('zombieArms', 2.2, { RightArm: [-88, 0, 4], LeftArm: [-84, 0, -4], Head: [8, 0, 10], Torso: [6, 0, 4] }, { RightArm: [-92, 0, 6], LeftArm: [-88, 0, -6], Head: [10, 0, -6], Torso: [7, 0, -4], pos: [0, -0.04, 0] });
CL.checkLock = loop3('checkLock', 0.9, { RightArm: [-96, 0, 18], LeftArm: [0, 0, 6], Head: [6, 0, 0] }, { RightArm: [-96, 30, 18], LeftArm: [0, 0, 6], Head: [6, 0, 0] });
CL.hammerIt = loop3('hammerIt', 0.45, { RightArm: [-150, 0, 6], LeftArm: [-100, 0, -10], Head: [-6, 0, 0] }, { RightArm: [-88, 0, 6], LeftArm: [-100, 0, -10], Head: [-4, 0, 0] });
CL.sitStill = loop3('sitStill', 3.0, { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0], LeftArm: [-30, 0, 4], RightArm: [-30, 0, -4], Head: [4, 0, 0], pos: [0, -2.05, 0] }, { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0], LeftArm: [-31, 0, 4], RightArm: [-31, 0, -4], Head: [5, 6, 0], pos: [0, -2.06, 0] });
CL.sitFlinch = loop3('sitFlinch', 0.4, { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0], LeftArm: [-80, 0, 30], RightArm: [-80, 0, -30], Head: [-6, 0, 0], Torso: [-8, 0, 0], pos: [0, -2.05, 0] }, { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0], LeftArm: [-84, 0, 34], RightArm: [-84, 0, -34], Head: [-8, 0, 0], Torso: [-9, 0, 0], pos: [0, -2.0, 0] });
CL.peek = loop3('peek', 2.0, { RightArm: [-60, 0, 30], LeftArm: [-60, 0, -30], Torso: [14, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-61, 0, 30], LeftArm: [-61, 0, -30], Torso: [15, 0, 0], Head: [-5, 0, 0], pos: [0, -0.02, 0] });
CL.batUp = loop3('batUp', 1.4, { RightArm: [-150, 0, -10], LeftArm: [-140, 0, 20], Torso: [-4, 0, 0], Head: [4, 0, 0] }, { RightArm: [-152, 0, -10], LeftArm: [-142, 0, 20], Torso: [-5, 0, 0], Head: [5, 0, 0], pos: [0, 0.03, 0] });
CL.hugKid = loop3('hugKid', 1.6, { RightArm: [-70, 0, 40], LeftArm: [-70, 0, -40], Torso: [10, 0, 0], Head: [10, 0, 0] }, { RightArm: [-72, 0, 42], LeftArm: [-72, 0, -42], Torso: [11, 0, 0], Head: [12, 0, 0], pos: [0, -0.02, 0] });
CL.flash = loop3('flash', 2.0, { RightArm: [-84, 20, 6], LeftArm: [-20, 0, 20], Head: [4, 10, 0], Torso: [4, 0, 0] }, { RightArm: [-86, -20, 6], LeftArm: [-22, 0, 22], Head: [6, -10, 0], Torso: [5, 0, 0], pos: [0, 0.02, 0] });
CL.cry = loop3('cry', 0.7, { RightArm: [-150, 0, 30], LeftArm: [-150, 0, -30], Head: [20, 0, 0], Torso: [10, 0, 0] }, { RightArm: [-146, 0, 30], LeftArm: [-146, 0, -30], Head: [24, 0, 0], Torso: [12, 0, 0], pos: [0, -0.05, 0] });
CL.screamUp = loop3('screamUp', 0.18, { RightArm: [-160, 0, -30], LeftArm: [-160, 0, 30], Head: [-14, 0, 0], Torso: [-8, 0, 0] }, { RightArm: [-166, 0, -36], LeftArm: [-166, 0, 36], Head: [-16, 0, 0], Torso: [-9, 0, 0], pos: [0, 0.06, 0] });
CL.wave = loop3('wave', 0.6, { RightArm: [-150, 0, -30], LeftArm: [0, 0, 6], Head: [0, 0, 6] }, { RightArm: [-150, 0, -6], LeftArm: [0, 0, 6], Head: [0, 0, -6], pos: [0, 0.04, 0] });
CL.lie = loop3('lie', 3.0, { Head: [4, 0, 6], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4] }, { Head: [4, 0, 8], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4], pos: [0, 0.03, 0] });
CL.faint = loop3('faint', 0.6, { RightArm: [-120, 0, -40], LeftArm: [-30, 0, 40], Head: [-20, 0, 0], Torso: [-14, 0, 0] }, { RightArm: [-130, 0, -46], LeftArm: [-34, 0, 44], Head: [-24, 0, 0], Torso: [-16, 0, 0] });

const ZSKIN = '#8DB36E';
const ollie = makeChar({ kid: true, skin: ZSKIN, shirt: '#5C6B7A', sleeves: true, pants: '#3A3F48', shoes: '#2a2a30', hair: 'Messy', hairColor: '#2A1B12', face: 'neutral' });
const zmom = makeChar({ skin: '#93B879', shirt: '#7A5C8E', sleeves: false, pants: '#3E3A52', shoes: '#2a2a30', hair: 'Bun', hairColor: '#3a2416', face: 'neutral' });
const zdad = makeChar({ skin: '#86A96A', shirt: '#6B4E3D', sleeves: true, pants: '#2E3550', shoes: '#1a1a1e', hair: 'Short', hairColor: '#1A1A1F', face: 'neutral', beard: true });
const finn = makeChar({ kid: true, skin: '#F2C49B', shirt: '#F07A2A', sleeves: true, pants: '#2E3A5C', shoes: '#F4F4F4', hair: 'Beanie', hairColor: '#7A4A24', band: '#3D7BF0', face: 'scared' });
const fmom = makeChar({ skin: '#F2C49B', shirt: '#3D7BF0', sleeves: false, pants: '#5C6BC0', hair: 'Bob', hairColor: '#7A4A24', face: 'neutral' });
const ZOMB = [ollie, zmom, zdad];
// zombie decal: dark eye rings, stitches, a scar — sits just in front of the face so every expression gets it
const zDecalTex = canvasTex(512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (const x of [200, 312]) { const gr = g.createRadialGradient(x, 244, 20, x, 244, 66); gr.addColorStop(0, 'rgba(40,20,50,0)'); gr.addColorStop(0.55, 'rgba(50,25,60,0.55)'); gr.addColorStop(1, 'rgba(50,25,60,0)'); g.fillStyle = gr; g.fillRect(x - 70, 174, 140, 140); }
  g.strokeStyle = 'rgba(70,30,40,0.95)'; g.lineWidth = 7; g.beginPath(); g.moveTo(300, 120); g.lineTo(420, 176); g.stroke();
  g.lineWidth = 5; for (let i = 0; i < 5; i++) { const x = 312 + i * 24, y = 124 + i * 11; g.beginPath(); g.moveTo(x - 6, y - 14); g.lineTo(x + 8, y + 14); g.stroke(); }
  g.strokeStyle = 'rgba(90,40,40,0.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(120, 330); g.lineTo(150, 380); g.stroke();
  g.fillStyle = 'rgba(60,90,40,0.35)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(80 + hash(i) * 360, 90 + hash(i + 9) * 360, 6 + hash(i + 3) * 14, 0, 6.3); g.fill(); }
});
for (const z of ZOMB) { const d = new THREE.Mesh(z.face.geometry, new THREE.MeshStandardMaterial({ map: zDecalTex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); d.position.copy(z.face.position); d.position.z += 0.004; d.rotation.copy(z.face.rotation); z.face.parent.add(d);
  addBox(z.torso, [0.5, 0.6, 0.05], [0.5, 2.4, 0.52], '#2a2a30'); addBox(z.torso, [0.4, 0.4, 0.05], [-0.6, 1.4, 0.52], '#2a2a30'); }   // torn holes in the shirts
const flashlight = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.0, 12), mat('c', '#2a2a30')); c.rotation.x = Math.PI / 2; flashlight.add(c);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 2.6), toneMapped: false })); lens.position.z = 0.51; flashlight.add(lens); }
finn.rArm.add(flashlight); flashlight.position.set(0, -1.55, 0.35);
const flashSpot = new THREE.SpotLight(0xfff1d6, 0, 60, 0.32, 0.5, 1.2); flashSpot.castShadow = true; flashSpot.shadow.mapSize.set(1024, 1024); scene.add(flashSpot); scene.add(flashSpot.target);
const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 3.2, 14, 24, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: '#fff1d6', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
beam.geometry.translate(0, -7, 0); beam.geometry.rotateX(-Math.PI / 2); scene.add(beam); beam.visible = false;
function flashOn(aimAt, power = 1) { const p = flashlight.getWorldPosition(new THREE.Vector3()); flashSpot.position.copy(p); flashSpot.target.position.copy(aimAt); flashSpot.intensity = 260 * power;
  beam.visible = true; beam.position.copy(p); beam.lookAt(aimAt); beam.material.opacity = 0.32 * power; }

{ const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4.2, 10), mat('c', '#8A5A35')); b.position.set(0, -2.0, 0.3); b.rotation.x = 0.1; zdad.rArm.add(b); b.visible = false; zdad.bat = b; }
const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#22A6B3', '#FF8C42', '#5C6BC0'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#1A1A1F'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Buzz'];
const folk = [];
for (let i = 0; i < 6; i++) folk.push(makeChar({ skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: true, pants: pick(PANTS), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'stare', scale: range(0.96, 1.03) }));

// ---------------------------------------------------------------- the town square
const STAGE = V(0, 0, -20), STOP = 2.2;
{
  const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#5aad41', '#6cc252', '#57a63e', '#74c95a'], 3); }, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const stoneT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = pick(['#d4cab9', '#ddd4c6', '#cfc4b2', '#e2d9cb']); g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } speckle(g, w, h, 5000, ['#c9bfae', '#e6dfd2'], 2); }, [14, 12]);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(96, 80), new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.85 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.03, -10); plaza.receiveShadow = true; scene.add(plaza);
  const roadT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#4b4e56'; g.fillRect(0, 0, w, h); speckle(g, w, h, 4000, ['#44474f', '#53565e', '#3f424a'], 2); g.fillStyle = '#F2D45C'; for (let x = 0; x < w; x += 128) g.fillRect(x + 20, h / 2 - 5, 70, 10); g.fillStyle = '#ddd'; g.fillRect(0, 8, w, 6); g.fillRect(0, h - 14, w, 6); }, [30, 1]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 13), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, 37); road.receiveShadow = true; scene.add(road);
  const hall = meshGroup(kit.CityHall); hall.position.set(0, 0, -62); scene.add(hall);
  const ftn = meshGroup(kit.Fountain); ftn.position.set(-24, 0.03, 12); scene.add(ftn);
  // a banner across the backdrop
  const houses = [], pines = [], trees = [], lamps = [], bushes = [], shops = [];
  for (let k = -3; k <= 3; k++) { houses.push({ x: -52, z: -10 + k * 17, r: Math.PI / 2 }); houses.push({ x: 52, z: -10 + k * 17, r: -Math.PI / 2 }); }
  for (let k = -4; k <= 4; k++) houses.push({ x: k * 18, z: 54, r: Math.PI });
  houses.forEach((h, i) => { const g = meshGroup(i % 2 ? kit.House_A : kit.House_B, { Wall: pick(['#9FC7B5', '#F2D4A0', '#C9D8F0', '#F0C2C2', '#D9E8B0', '#E8D0F0', '#FFE7B0']), Roof: pick(['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44']), Door: pick(['#B5533C', '#2F5D8A', '#3F7A4F', '#C9A227']) }); g.position.set(h.x, 0, h.z); g.rotation.y = h.r; scene.add(g); });
  for (let i = 0; i < 260; i++) { const a = rnd() * Math.PI * 2, r = range(90, 230); pines.push({ pos: V(Math.sin(a) * r, 0, Math.cos(a) * r - 20), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  for (const x of [-44, -30, 30, 44]) for (const z of [-40, -26, -2, 18]) trees.push({ pos: V(x, 0, z), rotY: range(0, 6), scale: range(0.9, 1.15) });
  for (const x of [-40, -20, 20, 40]) lamps.push({ pos: V(x, 0.05, 28), rotY: 0 });
  for (const z of [-30, -10, 10]) { lamps.push({ pos: V(-36, 0.05, z), rotY: Math.PI / 2 }); lamps.push({ pos: V(36, 0.05, z), rotY: -Math.PI / 2 }); }
  for (let i = 0; i < 30; i++) bushes.push({ pos: V(pick([-47, 47]) + range(-1, 1), 0, range(-40, 26)), rotY: range(0, 6), scale: range(0.8, 1.2) });
  const KEEPP = p => [V(-200, 0, 62), V(200, 0, 62)].every(h => Math.hypot(p.x - h.x, p.z - h.z) > 28) && Math.abs(p.z - 37) > 9;
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = range(7, 34); pines.push({ pos: V(-150 + Math.sin(a) * r, 0, -40 + Math.cos(a) * r), rotY: range(0, 6), scale: range(1.4, 2.6) }); }
  for (const x of [-230, -185, -150, -110, -60, 0, 60, 110, 150, 185, 230]) lamps.push({ pos: V(x, 0.05, 29.5), rotY: 0 });
  scatter(kit.Pine, pines.filter(p => KEEPP(p.pos))); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); scatter(kit.Bush, bushes);
  const clouds = []; for (let i = 0; i < 14; i++) clouds.push({ pos: V(range(-220, 220), range(70, 110), range(-300, 100)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-120, -260, 110], [120, -280, 120], [0, -330, 140]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
  for (const [x, z, r] of [[-30, 32, 0.2], [34, 31, -0.1]]) { const c = meshGroup(kit.Car, { CarBody: pick(['#3D7BF0', '#F2B632', '#47B26B']) }); c.position.set(x, 0.04, z); c.rotation.y = Math.PI / 2 + r; scene.add(c); }
}
// ---------------------------------------------------------------- the zombie family's house (out west) and Finn's house (out east), both facing the road
const OH = V(-200, 0, 62), FH = V(200, 0, 62);
function bigHouse(at, kitObj, cols) { const g = meshGroup(kitObj, cols); g.position.copy(at); g.rotation.y = Math.PI; g.scale.setScalar(2); scene.add(g); return g; }
bigHouse(OH, kit.House_A, { Wall: '#6E7A72', Roof: '#3A3340', Door: '#4A3A30' });
bigHouse(FH, kit.House_A, { Wall: '#F2D4A0', Roof: '#A35A44', Door: '#B5533C' });
const ODOOR = OH.clone().add(V(4.8, 1.42, -8.95)), FDOOR = FH.clone().add(V(4.8, 1.42, -8.95));   // door centres (bottom), outside face
const odoor = meshGroup(kit.DoorSlab, { DoorRed: '#3B2E28' }); odoor.scale.set(1.5, 1.4, 1.2); scene.add(odoor);
function setODoor(open) { odoor.position.copy(ODOOR).add(V(1.5, 0, -0.05)); odoor.rotation.set(0, Math.PI + open * 1.6, 0); }
// boards over the front windows (outside)
for (const [x, y] of [[-4.2, 4.2], [-4.2, 10.2], [4.8, 10.2]]) for (const r of [-0.5, 0.45]) { const b = addBox(scene, [4.4, 0.55, 0.25], [0, 0, 0], '#6B5440'); b.position.copy(OH).add(V(-x, y, -9.2)); b.rotation.z = r; }
// Finn's porch light
const porchF = new THREE.PointLight(0xffc27a, 0, 30, 1.6); porchF.position.copy(FDOOR).add(V(-2.6, 5.4, -1.2)); scene.add(porchF);
const porchO = new THREE.PointLight(0xffc27a, 0, 30, 1.6); porchO.position.copy(ODOOR).add(V(-2.6, 5.4, -1.6)); scene.add(porchO);
const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.4), toneMapped: false });
for (const pl of [porchF, porchO]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), bulbM); b.position.copy(pl.position); scene.add(b); }
// fog banks: big soft sprites low over the ground (drawn by the FX pool each frame)
function fogBank(c, t, n = 18, r = 30, hex = '#9fb4d8', op = 0.16) { for (let i = 0; i < n; i++) { const a = hash(i) * 6.28 + t * 0.03 * (hash(i + 4) - 0.5), d = r * Math.sqrt(hash(i + 2)); spr(c.clone().add(V(Math.cos(a) * d, 1.2 + hash(i + 8) * 2, Math.sin(a) * d)), 14 + hash(i + 5) * 10, hex, op); } }

// ---------------------------------------------------------------- inside: the living room (built far away at RM)
const RM = V(400, 0, 0), RMW = 15, RMD = 11, RMH = 12;
{ const wallM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5E6B66'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = x % 64 ? '#58655F' : '#62706A'; g.fillRect(x, 0, 32, h); } speckle(g, w, h, 1500, ['#55605b', '#66736d'], 2); }, [4, 2]), roughness: 0.9 });
  const floorM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5A4232'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = (y / 32) % 2 ? '#523C2D' : '#614837'; g.fillRect(0, y, w, 30); } }, [4, 4]), roughness: 0.8 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(RMW * 2, RMD * 2), floorM); fl.rotation.x = -Math.PI / 2; fl.position.copy(RM).add(V(0, 0.02, 0)); fl.receiveShadow = true; scene.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RMW * 2, RMD * 2), mat('c', '#3A3F3C')); ceil.rotation.x = Math.PI / 2; ceil.position.copy(RM).add(V(0, RMH, 0)); scene.add(ceil);
  const wall = (w, h, pos, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), wallM); m.position.copy(RM).add(pos); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  wall(RMW * 2, RMH, V(0, RMH / 2, -RMD), 0);
  // front wall (door at x=0, width 3.6, height 7.2)
  wall(RMW - 1.8, RMH, V(-(RMW + 1.8) / 2, RMH / 2, RMD), 0); wall(RMW - 1.8, RMH, V((RMW + 1.8) / 2, RMH / 2, RMD), 0); wall(3.6, RMH - 7.2, V(0, 7.2 + (RMH - 7.2) / 2, RMD), 0);
  // left wall with a window (y 4..8, z -2..2) — moonlight comes through the boards
  wall(RMD * 2, 4, V(-RMW, 2, 0), Math.PI / 2); wall(RMD * 2, RMH - 8, V(-RMW, 8 + (RMH - 8) / 2, 0), Math.PI / 2); wall(RMD - 2, 4, V(-RMW, 6, -(RMD + 2) / 2), Math.PI / 2); wall(RMD - 2, 4, V(-RMW, 6, (RMD + 2) / 2), Math.PI / 2);
  wall(RMD * 2, RMH, V(RMW, RMH / 2, 0), Math.PI / 2);
  for (const [y, r] of [[4.8, 0.25], [6.0, -0.2], [7.2, 0.15]]) { const b = addBox(scene, [0.3, 0.55, 5.2], [0, 0, 0], '#6B5440'); b.position.copy(RM).add(V(-RMW + 0.4, y, 0)); b.rotation.x = r; }
  const couch = meshGroup(kit.Couch); couch.position.copy(RM).add(V(0, 0, -7.5)); scene.add(couch);
  const tv = meshGroup(kit.TV); tv.position.copy(RM).add(V(10.5, 0, -8)); tv.rotation.y = -0.6; scene.add(tv);
  const tbl = addBox(scene, [5, 0.4, 3], [0, 0, 0], '#4A3528'); tbl.position.copy(RM).add(V(0, 2.2, -2.6)); for (const [x, z] of [[-2.2, -1.2], [2.2, -1.2], [-2.2, 1.2], [2.2, 1.2]]) { const l = addBox(scene, [0.3, 2.1, 0.3], [0, 0, 0], '#3A2A20'); l.position.copy(RM).add(V(x, 1.05, -2.6 + z)); }
  const cnd = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 12), mat('c', '#EFE6D2')); cnd.position.copy(RM).add(V(0.6, 2.85, -2.6)); scene.add(cnd);
  // a family photo on the back wall: three green faces (a clue, in the dark)
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshStandardMaterial({ map: canvasTex(320, 220, (g, w, h) => { g.fillStyle = '#C9B48A'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2b30'; g.fillRect(10, 10, w - 20, h - 20); for (const [x, s] of [[80, 1], [160, 0.8], [240, 1]]) { g.fillStyle = '#8DB36E'; g.fillRect(x - 30 * s, 60, 60 * s, 60 * s); g.fillStyle = '#111'; g.fillRect(x - 15 * s, 80, 8, 12); g.fillRect(x + 7 * s, 80, 8, 12); } }), roughness: 0.7 }));
  photo.position.copy(RM).add(V(-6, 7.5, -RMD + 0.3)); scene.add(photo);
}
const idoor = meshGroup(kit.DoorSlab, { DoorRed: '#3B2E28' }); idoor.scale.set(1.8, 1.8, 1.2); scene.add(idoor);
const IDOOR = RM.clone().add(V(0, 0, RMD - 0.3));
function setIDoor(open, jolt = 0) { idoor.position.copy(IDOOR).add(V(-1.8, 0, -jolt * 0.15)); idoor.rotation.set(0, open * 1.5, 0); }
const peep = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: '#d8e4ff' })); scene.add(peep);
const locks = []; for (let i = 0; i < 3; i++) { const l = addBox(scene, [0.5, 0.3, 0.2], [0, 0, 0], '#B8BEC6'); locks.push(l); }
const candleL = new THREE.PointLight(0xffa04a, 0, 22, 1.4); candleL.position.copy(RM).add(V(0.6, 3.8, -2.6)); candleL.castShadow = true; candleL.shadow.mapSize.set(1024, 1024); scene.add(candleL);
const roomL = new THREE.PointLight(0xfff0d8, 0, 50, 1.2); roomL.position.copy(RM).add(V(0, RMH - 1.5, 0)); scene.add(roomL);
// light leaking under the door (Finn's flashlight) with two feet shadows
const gapMat = new THREE.MeshBasicMaterial({ map: canvasTex(256, 16, (g, w, h) => { g.fillStyle = '#fff4dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(70, 0, 40, h); g.fillRect(146, 0, 40, h); }), color: new THREE.Color(1.1, 1.0, 0.85), transparent: true, toneMapped: false, blending: THREE.AdditiveBlending });
const gap = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.14), gapMat); gap.position.copy(IDOOR).add(V(0, 0.09, -0.32)); gap.rotation.y = Math.PI; scene.add(gap);
const gapGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,240,210,0.6)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); gapGlow.rotation.x = -Math.PI / 2; gapGlow.position.copy(IDOOR).add(V(0, 0.05, -1.4)); scene.add(gapGlow);
function setRoomProps(t, o = {}) {
  setIDoor(o.open || 0, o.jolt || 0);
  const dp = idoor.position, ry = idoor.rotation.y, inN = V(-Math.sin(ry), 0, -Math.cos(ry)), along = V(Math.cos(ry), 0, -Math.sin(ry));
  peep.position.copy(dp).addScaledVector(along, 1.8).add(V(0, 5.2, 0)).addScaledVector(inN, 0.2); peep.rotation.y = ry + Math.PI;
  locks.forEach((l, i) => { l.position.copy(dp).addScaledVector(along, 3.1).add(V(0, 3.4 + i * 0.7, 0)).addScaledVector(inN, 0.25); l.rotation.set(0, ry, 0); });
  gap.visible = gapGlow.visible = !!o.gap; gap.material.opacity = gapGlow.material.opacity = o.gap || 0;
  candleL.intensity = o.lightsOn ? 0 : 38 * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3));
  roomL.intensity = o.lightsOn ? 160 : 0;
  if (!o.lightsOn) spr(RM.clone().add(V(0.6, 3.5, -2.6)), 0.6 + 0.05 * Math.sin(t * 17), '#ffb860', 0.9);
}

// ---------------------------------------------------------------- FX: additive sprites, bolts, shield, rings
const dotTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const SPR = [], fxG = new THREE.Group(); scene.add(fxG); let sprI = 0;
function spr(p, size, hex, op = 1) {
  if (sprI >= SPR.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); fxG.add(s); SPR.push(s); }
  const s = SPR[sprI++]; s.visible = true; s.position.copy(p); s.scale.setScalar(size); s.material.color.set(hex); s.material.opacity = op; return s;
}
const BOLT = []; let boltI = 0; const boltGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
function seg(a, b, r, colr) {
  if (boltI >= BOLT.length) { const m = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false })); fxG.add(m); BOLT.push(m); }
  const m = BOLT[boltI++]; m.visible = true; const d = b.clone().sub(a), L2 = d.length();
  m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, L2, r); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.material.color.copy(colr); return m;
}
const BOLTC = new THREE.Color(1.3, 1.7, 2.8), REDC = new THREE.Color(5, 0.6, 0.5);
function bolt(a, b, t, o = {}) {
  const n = o.n || 9, jit = o.jit || 0.9, key = Math.floor(t * (o.rate || 18)) + (o.seed || 0) * 97; const pts = [a.clone()];
  const dir = b.clone().sub(a), side = V(-dir.z, 0, dir.x).normalize(), up = dir.clone().cross(side).normalize();
  for (let i = 1; i < n; i++) { const k = i / n; pts.push(a.clone().addScaledVector(dir, k).addScaledVector(side, (hash(key * 13 + i) - 0.5) * 2 * jit).addScaledVector(up, (hash(key * 7 + i * 3) - 0.5) * 2 * jit)); }
  pts.push(b.clone());
  for (let i = 0; i < pts.length - 1; i++) { seg(pts[i], pts[i + 1], o.r || 0.07, o.c || BOLTC); if (i % 2 === 0) spr(pts[i], (o.glow || 1.6), o.hex || '#8fd8ff', 0.5); }
  if (o.branch !== false) for (let j = 0; j < 2; j++) { const i0 = 2 + Math.floor(hash(key + j * 11) * (n - 3)); const p = pts[i0]; const e = p.clone().add(V((hash(key + j) - 0.5) * 3, (hash(key + j + 5) - 0.5) * 3, (hash(key + j + 9) - 0.5) * 3)); seg(p, e, (o.r || 0.07) * 0.6, o.c || BOLTC); }
}
function fire(p, t, s = 1, n = 22, hot = '#ffe07a', cold = '#ff4a12') {
  for (let i = 0; i < n; i++) { const ph = (t * 1.7 + i / n) % 1, a = i * 2.4;
    const q = p.clone().add(V(Math.sin(a + t * 3) * 0.5 * s * (1 - ph), ph * 2.6 * s, Math.cos(a * 1.3 + t * 2) * 0.5 * s * (1 - ph)));
    spr(q, s * (1.2 - ph * 0.8), new THREE.Color(hot).lerp(new THREE.Color(cold), ph).getHexString().replace(/^/, '#'), (1 - ph) * 0.55); }
  spr(p.clone().add(V(0, 0.4 * s, 0)), 1.8 * s, '#ffb347', 0.45);
}
function stream(a, b, t, hex, n = 26, arc = 5, w = 0.9, speed = 0.9) {
  const mid = a.clone().lerp(b, 0.5).add(V(0, arc, 0));
  for (let i = 0; i < n; i++) { const k = (t * speed + i / n) % 1, q = a.clone().multiplyScalar((1 - k) * (1 - k)).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k);
    q.add(V(Math.sin(i * 7.1 + t * 5) * 0.3, Math.cos(i * 3.3 + t * 4) * 0.3, 0)); spr(q, w * (0.6 + 0.6 * hash(i)), hex, 0.85); }
}
function swirl(c, t, hex, r = 1.6, n = 16, h = 1.4) { for (let i = 0; i < n; i++) { const a = t * 4 + i / n * Math.PI * 2, y = Math.sin(t * 3 + i) * h * 0.5; spr(c.clone().add(V(Math.cos(a) * r, y, Math.sin(a) * r)), 0.5 + 0.3 * hash(i), hex, 0.9); } }
// shield dome
const crackTex = canvasTex(512, 256, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 3; for (let c = 0; c < 9; c++) { let x = hash(c) * w, y = h * 0.95; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (hash(c * 9 + k) - 0.5) * 80; y -= 26; g.lineTo(x, y); } g.stroke(); } });
const shieldMat = new THREE.ShaderMaterial({ uniforms: { op: { value: 1 }, crack: { value: 0 }, tex: { value: crackTex }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 n;varying vec3 v;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-w.xyz);gl_Position=projectionMatrix*w;}',
  fragmentShader: 'uniform float op,crack,t;uniform sampler2D tex;varying vec3 n;varying vec3 v;varying vec2 vUv;void main(){float f=pow(1.-abs(dot(n,v)),2.2);float hex=step(.92,fract(vUv.x*40.)+0.)+step(.92,fract(vUv.y*14.+sin(vUv.x*60.)*.05));float c=texture2D(tex,vUv*vec2(2.,1.)).r*crack;vec3 col=vec3(.35,1.,.75)*(0.12+f*1.4+hex*.08)+vec3(1.)*c*2.;gl_FragColor=vec4(col*op*(0.85+0.15*sin(t*9.)),1.);}' });
const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), shieldMat); shield.visible = false; scene.add(shield);
function showShield(p, r, t, op = 1, crack = 0) { shield.visible = true; shield.position.copy(p); shield.scale.setScalar(r); shieldMat.uniforms.op.value = op; shieldMat.uniforms.crack.value = crack; shieldMat.uniforms.t.value = t; }
const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.2, 1), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.visible = false; scene.add(ring);
function shock(p, k, hex = null, face = null) { ring.visible = k < 1; ring.position.copy(p); ring.scale.setScalar(1 + k * 26); ring.material.opacity = 1 - k; if (hex) ring.material.color.set(hex).multiplyScalar(3); if (face) ring.lookAt(face); else ring.rotation.set(-Math.PI / 2, 0, 0); }
for (const pass of [bokeh, gtao]) { const orig = pass.render.bind(pass); pass.render = (...args) => { const v = [fxG.visible, shield.visible, ring.visible]; fxG.visible = shield.visible = ring.visible = false; orig(...args); [fxG.visible, shield.visible, ring.visible] = v; }; }
const fxL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 26, 1.5); scene.add(l); return l; }); let fxLI = 0;
function glowL(p, hex, inten) { const l = fxL[fxLI++ % fxL.length]; l.position.copy(p); l.color.set(hex); l.intensity = inten * 0.35; }
const handP = (ch, side = 'r') => (side === 'r' ? ch.rArm : ch.lArm).localToWorld((ch.opts.kid ? KHAND : HAND).clone().add(V(0, 0.15, 0)));

// ---------------------------------------------------------------- light modes
const SKY = {
  night: gradientTex([[0, '#03050c'], [0.45, '#0a1324'], [0.8, '#16243a'], [1, '#243650']]),
  day: gradientTex([[0, '#5ea6ee'], [0.42, '#9fcdf3'], [0.78, '#f6dcbc'], [1, '#ffcf9e']]),
  room: gradientTex([[0, '#000000'], [1, '#05070c']]),
};
let MODE = '';
function applyMode(m) {
  MODE = m;
  const set = (bg, fog, hc, hg, hi, sc, si, env, exp, bs, bt) => {
    scene.background = SKY[bg]; scene.fog = fog ? new THREE.Fog(fog[0], fog[1], fog[2]) : null;
    hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = env;
    renderer.toneMappingExposure = exp; bloom.strength = bs; bloom.threshold = bt;
  };
  if (m === 'night') set('night', [0x16243a, 18, 140], 0x5a76a8, 0x0c1018, 0.42, 0x9ab8ff, 1.1, 0.05, 1.05, 0.55, 0.8);
  if (m === 'room') set('room', null, 0x4a5f88, 0x0a0c12, 0.3, 0x9ab8ff, 2.4, 0.03, 1.12, 0.45, 0.85);
  if (m === 'reveal') set('room', null, 0xffe2c4, 0x5a4a3a, 0.5, 0xffd0a0, 0.5, 0.12, 0.88, 0.18, 1.15);
  if (m === 'porch') set('night', [0x16243a, 22, 160], 0x5a76a8, 0x0c1018, 0.5, 0x9ab8ff, 1.0, 0.06, 1.05, 0.45, 0.85);
  if (m === 'day') set('day', [0xf3d8bc, 120, 480], 0xffe2c4, 0x7d8a5a, 1.05, 0xffc27e, 3.1, 0.28, 0.95, 0.28, 1.04);
  rim.intensity = m === 'day' ? 2.4 : m === 'reveal' ? 1.6 : 3.4; rim.color.set(m === 'day' || m === 'reveal' ? 0xffd9a8 : 0x8fb0ff);
  grade.uniforms.sat.value = m === 'day' || m === 'reveal' ? 1.15 : 0.85; grade.uniforms.vig.value = m === 'day' ? 0.34 : m === 'reveal' ? 0.4 : 0.62;
}

// ---------------------------------------------------------------- overlays
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(12*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .full{position:absolute;inset:0}
#ov .card{position:absolute;left:12%;right:12%;top:10%;background:#14100c;border:calc(8*100vw/1080) solid #7a1d1d;border-radius:calc(14*100vw/1080);box-shadow:0 0 calc(60*100vw/1080) rgba(180,20,20,.5);text-align:center;color:#f3e6c4;padding:4% 0}
`; document.head.appendChild(css);
const px = n => `calc(${n}*100vw/1080)`;
function overlay(kind, t, lt) {
  let h = '';
  if (kind === 'rule') { const k = clamp01(lt / 0.3), s = lerp(1.3, 1, ease(k)), fl = hash(Math.floor(t * 14)) > 0.12 ? 1 : 0.5;
    h += `<div class="card" style="opacity:${k * fl};transform:scale(${s}) rotate(-2deg)"><div style="font:900 ${px(50)} Cap;color:#e04a3a;letter-spacing:${px(4)}">⚠ TOWN RULE ⚠</div><div style="font:900 ${px(84)}/1.05 Cap;margin-top:3%">LOCK YOUR DOOR<br>AT SUNSET</div><div style="font:700 ${px(40)} Hand;margin-top:3%;color:#c9b48a">— no exceptions —</div></div>`; }
  if (kind === 'knock') { const k = clamp01(lt / 0.08), sh = (1 - clamp01(lt / 0.35)) * 14;
    h += `<div class="t" style="top:20%;font-size:${px(170)};color:#ffe6c8;opacity:${k * (1 - clamp01((lt - 0.5) / 0.3))};transform:translate(${Math.sin(t * 90) * sh}px,0) rotate(-6deg)">KNOCK</div>`; }
  if (kind === 'knock3') { for (let i = 0; i < 3; i++) { const lk = lt - i * 0.32; if (lk < 0) continue; const sh = (1 - clamp01(lk / 0.3)) * 12;
      h += `<div class="t" style="top:${12 + i * 11}%;font-size:${px(140)};color:#ffe6c8;opacity:${clamp01(lk / 0.06) * (1 - clamp01((lt - 1.4) / 0.4))};transform:translate(${Math.sin(t * 90 + i) * sh + (i - 1) * 40}px,0) rotate(${-8 + i * 7}deg)">KNOCK</div>`; } }
  if (kind === 'peep') { const k = clamp01(lt / 0.25);
    h += `<div class="full" style="background:radial-gradient(circle at 50% 42%, rgba(0,0,0,0) 0, rgba(0,0,0,0) 31%, rgba(0,0,0,.85) 36%, #000 40%);opacity:${k}"></div><div class="full" style="background:radial-gradient(circle at 50% 42%, rgba(180,200,255,.0) 0, rgba(180,200,255,.0) 22%, rgba(160,190,255,.12) 31%, rgba(0,0,0,0) 33%)"></div>`; }
  if (kind === 'flash' || kind === 'flashR') { const c = kind === 'flash' ? '#fff6e0' : '#ff2a1a'; h += `<div class="full" style="background:${c};opacity:${clamp01(1 - lt / 0.4) * (kind === 'flashR' ? 0.5 : 1)}"></div>`; }
  if (kind === 'black') h += `<div class="full" style="background:#000;opacity:${clamp01(1 - lt / 0.6)}"></div>`;
  if (kind === 'end') { const k = clamp01(lt / 0.35);
    h += `<div class="full" style="background:radial-gradient(ellipse at 50% 40%,rgba(0,0,0,.1),rgba(0,0,0,.75));opacity:${k}"></div>
      <div class="t" style="top:8%;font-size:${px(96)};opacity:${k};transform:scale(${lerp(1.25, 1, k)})">Did you see it<br>coming? 👀</div>
      <div class="t" style="top:80%;font-size:${px(58)};line-height:1.2;opacity:${clamp01((lt - 0.7) / 0.3)}">Rewatch — the clues<br>were there 🧟</div>`; }
  ov.innerHTML = h;
}

// ---------------------------------------------------------------- camera + shots
let focus = V(0, 0, 0), span = 24, subj = [], shake = 0, ovKind = '', ovT0 = 0, capOff = false;
function cam(pos, look, fov = 42) {
  const s = shake ? V(Math.sin(NOW * 53) * shake, Math.sin(NOW * 41 + 1) * shake * 0.7, Math.sin(NOW * 37 + 2) * shake * 0.5) : V(0, 0, 0);
  camera.position.copy(pos).add(s); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look.clone().add(s.multiplyScalar(0.5)));
}
const SHOTS = [];
const S = (t0, fn, md = 'day') => SHOTS.push({ t0, fn, mode: md });
const sm = ease;
const P = (ch, p, rotY, clip, t, face) => { place(ch, p.x, p.y, p.z, rotY); pose(ch, clip, t, face); };
const headOf = ch => ch.head.getWorldPosition(new THREE.Vector3());
const ST = (x, z) => V(x, STOP, STAGE.z + z);
function lie(ch, p, face, rotY = 0) { place(ch, p.x, p.y, p.z, 0); pose(ch, 'lie', NOW, face); ch.holder.rotation.set(-Math.PI / 2, rotY, 0, 'YXZ'); }
function crowd(n, t, face = 'neutral', clip = 'idle', o = {}) {   // the townspeople in front of the stage, facing it
  for (let i = 0; i < n; i++) { const f = folk[i], r = Math.floor(i / 8), c = i % 8;
    const p = V(-15 + c * 4.2 + (r % 2) * 2 + (hash(i) - 0.5), 0.04, -6 + r * 4.2 + (hash(i + 9) - 0.5) * 1.2);
    if (o.skip && o.skip(p)) continue;
    P(f, p, (o.rot ?? Math.PI) + (hash(i + 3) - 0.5) * 0.5, typeof clip === 'function' ? clip(i) : clip, t + i * 0.37, typeof face === 'function' ? face(i) : face); }
}
const lookAtY = (from, to) => faceTo(from, to);

// ---------------------------------------------------------------- atmosphere helpers
function motes(t, hex = '#c8d8ff', n = 22, op = 0.3) {
  const f = camera.getWorldDirection(new THREE.Vector3()), r = V(0, 1, 0).cross(f).normalize(), u = f.clone().cross(r).normalize();
  for (let i = 0; i < n; i++) { const d = 2.5 + hash(i) * 9, x = (hash(i + 31) - 0.5) * d * 0.9, y0 = (hash(i + 77) - 0.5) * d * 1.5;
    const y = ((y0 / (d * 1.5) + 0.5 + t * (0.02 + 0.03 * hash(i + 5))) % 1 - 0.5) * d * 1.5;
    spr(camera.position.clone().addScaledVector(f, d).addScaledVector(r, x + Math.sin(t * 0.7 + i) * 0.15).addScaledVector(u, y), 0.022 * d * (0.6 + hash(i + 3)), hex, op * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7)))); }
}
const BEAMS = []; for (let i = 0; i < 5; i++) { const b = beam.clone(); b.material = beam.material.clone(); scene.add(b); b.visible = false; BEAMS.push(b); }
function folkBeam(i, from, to, op = 0.3) { const b = BEAMS[i]; b.visible = true; b.position.copy(from); b.lookAt(to); b.material.opacity = op; }
const moonBeams = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#9fb8ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(m); m.visible = false; moonBeams.push(m); }
function moonThroughBoards(op = 1) { return; // (disabled: read as solid slabs)
  [[5.4, 0.3], [6.6, -0.2], [7.8, 0.1]].forEach(([y, r], i) => { const m = moonBeams[i]; m.visible = true; m.position.copy(RM).add(V(-RMW + 7, y - 2.4, 1.4)); m.scale.set(14, 0.35, 3.6); m.rotation.set(r * 0.4, 0, -0.33); m.material.opacity = 0.06 * op; });
}
const zoomPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amt: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float amt;varying vec2 vUv;void main(){vec2 c=vec2(.5,.45);vec2 d=vUv-c;vec4 s=vec4(0.);for(int i=0;i<16;i++){float k=float(i)/15.;s+=texture2D(tDiffuse,c+d*(1.-amt*k));}gl_FragColor=s/16.;}' });
composer.addPass(zoomPass);
const fishPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float k;varying vec2 vUv;void main(){vec2 c=vec2(.5,.42);vec2 d=vUv-c;d.y*=1.78;float r=length(d);vec2 dd=d*(1.-k*r*r*1.4);dd.y/=1.78;gl_FragColor=texture2D(tDiffuse,c+dd);}' });
composer.addPass(fishPass);

// ---------------------------------------------------------------- shots
const CUTZ = new Set(); const SZ = (t0, fn, md) => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
const RP = (x, y, z) => RM.clone().add(V(x, y, z));
const PORCH = ODOOR.clone().add(V(0, 0, -2.6));
const SEAT = [RP(-3.4, 1.9, -7.0), RP(0, 1.9, -7.0), RP(3.4, 1.9, -7.0)];   // dad, ollie, mom on the couch
function family(t, clip = 'sitStill', faces = ['neutral', 'scared', 'neutral']) { [zdad, ollie, zmom].forEach((c, i) => P(c, SEAT[i], 0, clip, t + i * 0.4, faces[i])); }
const FAM_DOOR = [RP(-3.2, 0.04, 4.6), RP(0, 0.04, 5.6), RP(3.2, 0.04, 4.6)];   // family facing the open door, for the reveal

// ===== HOOK =====
SZ(0, (lt, t) => {   // dive over the dark, foggy town down to the boarded-up house
  setODoor(0); const k = sm(clamp01(lt / 2.6)), k2 = Math.pow(k, 0.85);
  cam(vlerp(V(-120, 70, -60), ODOOR.clone().add(V(-9, 6.5, -24)), k2).add(V(0, Math.sin(k * Math.PI) * 10, 0)), vlerp(V(-200, 0, 40), ODOOR.clone().add(V(-2, 5, 0)), k), lerp(56, 42, k));
  zoomPass.uniforms.amt.value = 0.06 * Math.sin(Math.PI * clamp01(lt / 2.6)) ** 2; fogBank(OH.clone().add(V(0, 0, -20)), t, 22, 50);
  focus = OH.clone().add(V(0, 0, -12)); span = lerp(70, 26, k);
  if (t > WT('H1', 5) - 0.1) { ovKind = 'rule'; ovT0 = WT('H1', 5) - 0.1; }
}, 'night');
S(WT('H1', 11) - 0.1, (lt, t) => {   // "you lock the door" — three locks, a hand in shadow
  setRoomProps(t, {}); locks.forEach((l, i) => { l.rotation.z = clamp01((lt - 0.15 - i * 0.28) / 0.12) * Math.PI / 2; });
  const lk = locks[1].position; glowL(lk.clone().add(V(-1.4, 0.6, -2.4)), '#ffb070', 5); cam(vlerp(lk.clone().add(V(-1.6, 0.6, -3.4)), lk.clone().add(V(-1.2, 0.4, -2.8)), sm(lt / 1.2)), lk.clone(), 40);
  focus = RP(0, 0, 6); span = 10; subj = [lk.clone()];
}, 'room');
S(L.H2 - 0.1, (lt, t) => {   // "Because that's when they come out." — a figure in the fog with one burning eye
  const fp = V(-150, 0.04, 37); P(finn, fp, -Math.PI / 2, 'flash', t, 'scared'); flashOn(fp.clone().add(V(-14, 0, Math.sin(t * 0.8) * 4)), 1);
  fogBank(fp.clone().add(V(-8, 0, 0)), t, 22, 26, '#7f94b8', 0.2);
  cam(vlerp(V(-178, 3.2, 34), V(-176, 3.0, 34.5), sm(lt / 1.6)), fp.clone().add(V(0, 3.2, 0)), 40);
  focus = fp.clone(); span = 18; subj = [];
}, 'night');
// ===== THE ROUTINE =====
S(L.R1 - 0.1, (lt, t) => {   // "Every night, my mom checks the locks three times."
  setRoomProps(t, {}); P(zmom, RP(2.4, 0.04, RMD - 2.4), 0.25, 'checkLock', t, 'neutral'); moonThroughBoards();
  cam(vlerp(RP(-3, 5.8, 1.5), RP(-2.4, 5.4, 3), sm(lt / 3.4)), RP(1.6, 4.6, RMD - 1), 44);
  focus = RP(0, 0, 4); span = 12; subj = [headOf(zmom)];
}, 'room');
S(WT('R1', 9) - 0.1, (lt, t) => {   // "My dad boards up the windows." — silhouette against the moonlit boards
  setRoomProps(t, {}); P(zdad, RP(-RMW + 2.4, 0.04, 0.4), -Math.PI / 2, 'hammerIt', t, 'neutral'); moonThroughBoards(1.4);
  cam(vlerp(RP(-RMW + 12, 5.2, 7), RP(-RMW + 11, 5.2, 6), sm(lt / 2)), RP(-RMW + 1.5, 5.0, 0.3), 46);
  focus = RP(-RMW + 3, 0, 0); span = 10; subj = [headOf(zdad)];
}, 'room');
S(WT('R1', 15) - 0.1, (lt, t) => {   // "And we sit in the dark, and we listen." — the family on the couch, candle, faces lost in shadow
  setRoomProps(t, {}); family(t); moonThroughBoards();
  cam(vlerp(RP(-1.5, 8.6, -10.4), RP(-1.0, 8.2, -10.2), sm(lt / 2.6)), RP(0.6, 3.2, 3), 50);
  focus = RP(0, 0, -5); span = 12; subj = [headOf(ollie)];
}, 'room');
// ===== FOOTSTEPS =====
S(L.S1 - 0.1, (lt, t) => {   // "Last night, I heard footsteps." — sneakers on wet road, the beam swinging
  const fp = V(-170, 0.04, 37); P(finn, fp, -Math.PI / 2, 'flash', t, 'scared'); flashOn(fp.clone().add(V(-14, 0, Math.sin(t * 1.4) * 5)), 1);
  fogBank(fp, t, 20, 22, '#7f94b8', 0.18);
  cam(vlerp(fp.clone().add(V(-5, 0.9, 3.2)), fp.clone().add(V(-4.2, 0.8, 2.6)), sm(lt / 2)), fp.clone().add(V(0, 0.9, 0)), 46);
  focus = fp.clone(); span = 14; subj = [fp.clone().add(V(0, 1, 0))];
}, 'night');
S(WT('S1', 5) - 0.1, (lt, t) => {   // "Slow ones." — seen between the window boards: a shape on the lawn
  setODoor(0); const fp = ODOOR.clone().add(V(-6, -1.38, -22)); P(finn, fp, Math.PI / 2 + 0.5, 'flash', t, 'scared'); flashOn(ODOOR.clone().add(V(-6, 2, 0)), 1);
  fogBank(fp, t, 18, 18, '#7f94b8', 0.16);
  cam(vlerp(OH.clone().add(V(4.2, 5.5, -9.0)), OH.clone().add(V(4.2, 5.5, -9.05)), sm(lt / 2)), fp.clone().add(V(0, 3, 0)), 34);
  focus = fp.clone(); span = 18; ovKind = ''; subj = [];
}, 'night');
S(WT('S1', 7) - 0.1, (lt, t) => {   // "Getting closer." — the light finds the window, slices into the dark room
  setRoomProps(t, {}); family(t, 'sitStill', ['scared', 'scared', 'scared']); moonThroughBoards();
  const sweep = Math.sin(lt * 1.6) * 0.5; [0, 1].forEach(i => folkBeam(i, RP(-RMW - 6, 6.2 + i * 1.2, 2 + sweep * 3), RP(6, 4 + i, -4 + sweep * 6), 0.18));
  cam(vlerp(RP(6, 5.4, 6), RP(5, 5.2, 4.6), sm(lt / 1.4)), RP(-4, 5, -2), 48);
  focus = RP(0, 0, -2); span = 14; subj = [headOf(ollie)];
}, 'room');
// ===== THE KNOCKS =====
S(L.S2 - 0.1, (lt, t) => {   // "Then a knock."
  const kt = WT('S2', 2) + 0.05 - (L.S2 - 0.1), j = lt > kt ? Math.exp(-(lt - kt) * 14) * Math.sin((lt - kt) * 60) : 0;
  setRoomProps(t, { jolt: j, gap: 0.6 }); moonThroughBoards();
  const dp = RP(0, 4.8, RMD); cam(vlerp(dp.clone().add(V(1.2, 0.4, -7.5)), dp.clone().add(V(0.8, 0.2, -6.6)), sm(lt / 0.9)), dp, 40); shake = Math.abs(j) * 0.25;
  if (lt > kt) { ovKind = 'knock'; ovT0 = t - lt + kt; for (let i = 0; i < 8; i++) spr(dp.clone().add(V((hash(i) - 0.5) * 3, 2.4 - (lt - kt) * 2 * hash(i + 3), -0.6)), 0.12, '#d8c8b0', 0.4 * clamp01(1 - (lt - kt))); }
  focus = RP(0, 0, 6); span = 10; subj = [dp];
}, 'room');
S(L.S3 - 0.1, (lt, t) => {   // "Three knocks." — the family flinches on each one
  const k0 = WT('S3', 1) + 0.1 - (L.S3 - 0.1); let j = 0; for (let i = 0; i < 3; i++) { const d = lt - k0 - i * 0.32; if (d > 0) j += Math.exp(-d * 14) * Math.sin(d * 60); }
  setRoomProps(t, { jolt: j, gap: 0.6 }); family(t, lt > k0 ? 'sitFlinch' : 'sitStill', ['scared', 'scared', 'scared']); moonThroughBoards();
  cam(vlerp(RP(1.5, 8.4, -10.4), RP(1.0, 8.0, -10.2), sm(lt / 1.4)), RP(0, 3.8, 4), 52); shake = Math.abs(j) * 0.2;
  if (lt > k0) { ovKind = 'knock3'; ovT0 = t - lt + k0; }
  focus = RP(0, 0, -6); span = 10; subj = [headOf(ollie)];
}, 'room');
S(L.M1 - 0.1, (lt, t) => {   // "My mom whispered, don't you dare open that door." — her face, under-lit by the candle
  setRoomProps(t, { gap: 0.5 }); family(t, 'sitStill', ['scared', 'scared', 'scared']); P(zmom, SEAT[2], -Math.PI / 2 - 0.25, 'sitStill', t, 'scared'); P(ollie, SEAT[1], Math.PI / 2 + 0.2, 'sitStill', t, 'scared');
  candleL.intensity = 0;
  cam(vlerp(RP(11, 5.6, -5.2), RP(9.6, 5.4, -5.6), sm(lt / 2.6)), headOf(zmom).add(V(0, -0.6, 0)), 40); subj = [headOf(zmom)];
  focus = RP(0, 0, -6); span = 8;
}, 'room');
S(L.V1 - 0.1, (lt, t) => {   // "Then a voice. Help me, please. I'm lost." — the light under the door, two shadows of feet
  setRoomProps(t, { gap: 0.9 }); moonThroughBoards();
  const dp = RP(0, 0.2, RMD - 0.4); cam(vlerp(dp.clone().add(V(0.4, 0.6, -5.4)), dp.clone().add(V(0.2, 0.45, -3.6)), sm(lt / 3.2)), dp, 36);
  focus = RP(0, 0, 6); span = 8; subj = [dp];
}, 'room');
S(L.V2 - 0.1, (lt, t) => {   // "It sounded like a kid. Like me." — Ollie, half in shadow
  setRoomProps(t, { gap: 0.6 }); family(t, 'sitStill', ['scared', 'curious', 'scared']); P(ollie, SEAT[1], Math.PI / 2 + 0.4, 'sitStill', t, 'curious'); candleL.intensity = 0;
  cam(vlerp(RP(8.5, 5.2, -4.2), RP(7.4, 5.0, -4.8), sm(lt / 2)), headOf(ollie).add(V(0, -0.5, 0)), 40); subj = [headOf(ollie)];
  focus = RP(0, 0, -6); span = 8;
}, 'room');
// ===== THE PEEPHOLE =====
S(L.P1 - 0.1, (lt, t) => {   // "I looked through the peephole." — Ollie at the door, from behind
  setRoomProps(t, { gap: 0.6 }); moonThroughBoards(); const op = RP(0.2, 0.04, RMD - 2.2); P(ollie, op, 0, 'peek', t, 'scared');
  const pp = peep.position.clone(); cam(vlerp(op.clone().add(V(-1.6, 5.6, -6)), pp.clone().add(V(-0.4, 0.3, -1.6)), sm(clamp01(lt / 2.0))), pp, 40);
  focus = RP(0, 0, 6); span = 8; subj = [pp];
}, 'room');
S(WT('P1', 7) - 0.1, (lt, t) => {   // "...the scariest thing I've ever seen." — through the peephole: a face, lit from below
  setODoor(0); const fp = PORCH.clone().add(V(0.2, 0, -2.2)); P(finn, fp, 0.05, 'flash', t, 'scared');
  const h = headOf(finn); flashOn(h.clone().add(V(0, 1.6, 0.6)), 0.3); finn.rArm.rotation.x = -1.2;
  cam(vlerp(ODOOR.clone().add(V(0.3, 4.9, -0.2)), ODOOR.clone().add(V(0.3, 4.9, -0.3)), sm(lt / 6)), h.clone().add(V(0, -0.2, 0)), lerp(80, 66, sm(lt / 8)));
  fishPass.uniforms.k.value = 0.55; ovKind = 'peep'; ovT0 = WT('P1', 7) - 0.1;
  focus = fp.clone(); span = 10; subj = [h];
}, 'porch');
S(WT('P2', 13) - 0.1, (lt, t) => {   // "staring right at me." — extreme close, it leans in
  setODoor(0); const fp = PORCH.clone().add(V(0.2, 0, -1.7 + 0.4 * sm(lt / 1.4))); P(finn, fp, 0.05, 'flash', t, 'scared');
  const h = headOf(finn); flashOn(h.clone().add(V(0, 1.6, 0.6)), 0.3); finn.rArm.rotation.x = -1.2;
  cam(ODOOR.clone().add(V(0.3, 4.9, -0.3)), h.clone().add(V(0, -0.2, 0)), 56); fishPass.uniforms.k.value = 0.7; ovKind = 'peep'; ovT0 = -9;
  focus = fp.clone(); span = 10; subj = [h];
}, 'porch');
S(L.D1 - 0.1, (lt, t) => {   // "My dad grabbed a bat. My mom grabbed me."
  setRoomProps(t, { gap: 0.6 }); moonThroughBoards(); const dp = RP(-3, 0.04, RMD - 4.4), op = RP(0.2, 0.04, RMD - 2.6), mp = RP(1.4, 0.04, RMD - 4.2);
  P(zdad, dp, 0.2, 'batUp', t, 'yell'); zdad.bat.visible = true;
  const grab = lt > WT('D1', 5) - (L.D1 - 0.1); P(ollie, op, grab ? Math.PI - 0.4 : 0, grab ? 'shock' : 'peek', t, 'scared'); P(zmom, mp, faceTo(mp, op), grab ? 'hugKid' : 'idle', t, 'scared');
  cam(vlerp(RP(2.5, 6.2, -2.5), RP(2, 6.0, -1.2), sm(lt / 2.4)), RP(-0.6, 4.6, RMD - 3.4), 48);
  focus = RP(0, 0, 6); span = 10; subj = [headOf(zdad)];
}, 'room');
S(L.D2 - 0.1, (lt, t) => {   // "And the thing outside started crying."
  setODoor(0); const fp = PORCH.clone().add(V(0.4, 0, 0.4)); P(finn, fp, 0.2, 'cry', t, 'cry'); flashOn(fp.clone().add(V(1.5, -1.4, -3)), 0.35);
  fogBank(PORCH.clone().add(V(0, 0, -10)), t, 16, 20, '#7f94b8', 0.18);
  cam(vlerp(fp.clone().add(V(4.5, 4.2, -9)), fp.clone().add(V(3.8, 4.0, -7.6)), sm(lt / 1.8)), fp.clone().add(V(0, 3.6, 0)), 44);
  focus = fp.clone(); span = 12; subj = [headOf(finn)];
}, 'porch');
// ===== THE DOOR =====
S(L.O1 - 0.1, (lt, t) => {   // "That's when I did the dumbest thing..." — a green hand on the top lock
  setRoomProps(t, { gap: 0.6 }); locks.forEach((l, i) => { l.rotation.z = clamp01((lt - 1.6 - i * 0.28) / 0.12) * Math.PI / 2; });
  const lk = locks[2].position; glowL(lk.clone().add(V(-1.4, 0.6, -2.4)), '#ffb070', 5); cam(vlerp(lk.clone().add(V(-1.8, 0.2, -3.4)), lk.clone().add(V(-1.4, 0.1, -2.8)), sm(lt / 2.4)), lk.clone().add(V(0, -0.6, 0)), 42);
  focus = RP(0, 0, 6); span = 8; subj = [lk.clone()];
}, 'room');
const OPEN_T = WT('O1', 11) - 0.05;
S(WT('O1', 10) - 0.1, (lt, t) => {   // "I opened the door." — it swings in: a blinding flashlight, a silhouette
  const k = sm(clamp01((t - OPEN_T) / 0.9)); setRoomProps(t, { open: k, gap: 0.6 * (1 - k) }); moonThroughBoards();
  P(ollie, RP(-2.8, 0.04, RMD - 3.2), 0.3, 'idle', t, 'scared');
  const fp = RP(0.4, 0.04, RMD + 2.4); P(finn, fp, Math.PI, 'flash', t, 'scared'); if (k > 0.2) flashOn(RP(-0.4, 4.6, RMD - 4), k);
  cam(vlerp(RP(-3.6, 6.6, RMD - 12), RP(-3.2, 6.4, RMD - 11), sm(lt / 2)), RP(0, 4.4, RMD + 1), 46);
  focus = RP(0, 0, 6); span = 10; subj = [headOf(ollie)];
}, 'room');
// "It screamed. I screamed. My whole family screamed."
S(L.O2 - 0.05, (lt, t) => { setRoomProps(t, { open: 1 }); const fp = RP(0.4, 0.04, RMD + 2.4); P(finn, fp, Math.PI, 'screamUp', t, 'shock'); flashOn(RP(-0.4, 4.6, RMD - 4), 1); finn.holder.position.y += Math.sin(t * 40) * 0.05;
  camOn(finn, 'close', lt, 1.0, { yaw: 0, zoom: 1.2, push: 0.9 }); shake = 0.12; focus = fp.clone(); span = 8; ovKind = 'flash'; ovT0 = L.O2 - 0.05; }, 'room');
S(WT('O2', 2) - 0.08, (lt, t) => { setRoomProps(t, { open: 1 }); const op = RP(-0.6, 0.04, RMD - 3.6); P(ollie, op, 0, 'screamUp', t, 'shock'); const fp = RP(0.4, 0.04, RMD + 2.4); P(finn, fp, Math.PI, 'screamUp', t, 'shock'); flashOn(RP(-0.6, 0.2, RMD - 6), 0.8);
  cam(op.clone().add(V(-1.2, 5.6, -4.6)), headOf(finn).add(V(0, -0.6, 0)), 46); shake = 0.12; focus = op.clone(); span = 8; subj = [headOf(finn)]; }, 'room');
S(WT('O2', 4) - 0.08, (lt, t) => { setRoomProps(t, { open: 1 }); FAM_DOOR.forEach((p, i) => P([zdad, ollie, zmom][i], p, 0, 'screamUp', t + i * 0.1, 'shock')); zdad.bat.visible = true;
  const fp = RP(0.4, 0.04, RMD + 2.4); P(finn, fp, Math.PI, 'screamUp', t, 'shock'); flashOn(RP(Math.sin(t * 20) * 4, 0.4, 2), 1);
  cam(RP(5.5, 6.4, RMD + 7), RP(0, 4.4, 4.6), 52); shake = 0.14; focus = RP(0, 0, 6); span = 12; subj = [headOf(ollie)]; }, 'room');
// ===== THE TWIST =====
SZ(L.T1 - 0.1, (lt, t) => {   // "Because standing there was a real, live, human kid." — lights on: just a scared kid
  setRoomProps(t, { open: 1, lightsOn: true }); const fp = RP(0.4, 0.04, RMD + 1.4); P(finn, fp, Math.PI, 'idle', t, lt < 1.2 ? 'scared' : 'sad');
  cam(vlerp(RP(-1.2, 5.0, RMD - 6.5), RP(-0.8, 4.8, RMD - 5.2), sm(lt / 3)), headOf(finn).add(V(0, -0.6, 0)), 44);
  focus = RP(0, 0, 6); span = 10; subj = [headOf(finn)];
}, 'reveal');
SZ(L.T2 - 0.15, (lt, t) => {   // "And we're zombies." — the reverse shot: green skin, stitches, a bat
  setRoomProps(t, { open: 1, lightsOn: true }); FAM_DOOR.forEach((p, i) => P([zdad, ollie, zmom][i], p, 0, i === 1 ? 'wave' : 'idle', t + i * 0.3, ['shock', 'smile', 'shock'][i])); zdad.bat.visible = true;
  cam(vlerp(RP(0, 5.2, RMD + 3.4), RP(0, 5.0, RMD + 1.8), sm(lt / 1.6)), RP(0, 4.4, 4.6), 46);
  focus = RP(0, 0, 4); span = 10; subj = [headOf(ollie)]; if (lt < 0.3) { ovKind = 'flashR'; ovT0 = L.T2 - 0.15; }
}, 'reveal');
// ===== AFTER =====
const WD = V(-150, 0, -40);
SZ(L.W1 - 0.1, (lt, t) => {   // "He got lost in the woods." — flashback: Finn alone among the pines
  P(finn, WD, 0.6, 'flash', t, 'scared'); flashOn(WD.clone().add(V(8, 1, 10)), 1); fogBank(WD, t, 22, 22, '#7f94b8', 0.2);
  cam(vlerp(WD.clone().add(V(-6, 3.4, 12)), WD.clone().add(V(-5, 3.6, 10)), sm(lt / 1.6)), WD.clone().add(V(0, 3.4, 0)), 44);
  focus = WD.clone(); span = 18; subj = [headOf(finn)];
}, 'night');
S(WT('W1', 6) - 0.1, (lt, t) => {   // "He was scared of us." — Finn backing into the doorframe
  setRoomProps(t, { open: 1, lightsOn: true }); const fp = RP(0.4, 0.04, RMD + 1.4); P(finn, fp, Math.PI, 'shock', t, 'scared');
  cam(vlerp(RP(0.4, 5.0, RMD - 6.5), RP(0.4, 4.8, RMD - 5.5), sm(lt / 1.4)), headOf(finn).add(V(0, -1.0, 0)), 44); focus = RP(0, 0, 6); span = 10; subj = [headOf(finn)];
}, 'reveal');
S(WT('W1', 11) - 0.1, (lt, t) => {   // "We were scared of him." — the zombies huddled behind the couch
  setRoomProps(t, { open: 1, lightsOn: true }); [RP(-1.8, 0.04, -9.6), RP(0, 0.04, -9.8), RP(1.8, 0.04, -9.6)].forEach((p, i) => P([zdad, ollie, zmom][i], p, 0, 'cover', t + i * 0.2, 'scared'));
  cam(vlerp(RP(0, 6.4, -1), RP(0, 6.0, -2.4), sm(lt / 1.4)), RP(0, 4.0, -9), 46); focus = RP(0, 0, -8); span = 10; subj = [headOf(ollie)];
}, 'reveal');
const ROAD = x => V(x, 0.04, 36.5);
function procession(x, t, lt) { const c = ROAD(x); P(finn, c, Math.PI / 2, 'flash', t, 'smile'); flashOn(c.clone().add(V(14, 0, 0)), 0.8);
  [[zdad, -2.6, -1.8], [ollie, -1.2, 2.0], [zmom, -3.2, 1.8]].forEach(([z, dx, dz], i) => P(z, c.clone().add(V(dx, 0, dz)), Math.PI / 2, 'zombieArms', t + i * 0.5, i === 1 ? 'smile' : 'neutral')); zdad.bat.visible = false; }
S(L.W2 - 0.1, (lt, t) => {   // "So we did what zombies do best." — arms out, in the fog, around a tiny flashlight
  procession(-120, t, lt); fogBank(ROAD(-115), t, 20, 24, '#7f94b8', 0.18);
  cam(vlerp(ROAD(-100).add(V(0, 4.4, -14)), ROAD(-101).add(V(0, 4.2, -12.5)), sm(lt / 2)), ROAD(-120).add(V(0, 3.2, 0)), 46);
  focus = ROAD(-120); span = 16; subj = [headOf(finn)];
}, 'night');
S(WT('W2', 7) - 0.1, (lt, t) => {   // "We walked him home."
  procession(40, t, lt); fogBank(ROAD(45), t, 20, 24, '#7f94b8', 0.18);
  cam(vlerp(ROAD(34).add(V(0, 6.5, -13)), ROAD(35).add(V(0, 6.2, -12)), sm(lt / 1.6)), ROAD(40).add(V(0, 3, 0)), 46);
  focus = ROAD(40); span = 16; subj = [headOf(finn)];
}, 'night');
S(WT('W2', 11) - 0.1, (lt, t) => {   // "Very slowly." — a lamp-lit stretch, the group barely moved
  procession(150 + lt * 0.6, t, lt); fogBank(ROAD(150), t, 20, 24, '#7f94b8', 0.18);
  cam(ROAD(150).add(V(26, 4, -3)), ROAD(150).add(V(0, 3.2, 0.5)), 30);
  focus = ROAD(150); span = 16; subj = [headOf(finn)];
}, 'night');
S(L.W3 - 0.1, (lt, t) => {   // "His mom fainted."
  porchF.intensity = 14; const mp = FDOOR.clone().add(V(0, 0, -1.6)); const ft = 0.7;
  if (lt < ft) P(fmom, mp, Math.PI, 'faint', t, 'yell'); else lie(fmom, mp.clone().add(V(0, 0.3, -3.2)), 'sleep', Math.PI);
  const c = FDOOR.clone().add(V(0, -1.38, -9)); P(finn, c.clone().add(V(0, 0, 2.4)), 0, 'wave', t, 'smile');
  [[zdad, -2.6, 0], [ollie, 2.4, 0.6], [zmom, -4.6, -0.6]].forEach(([z, dx, dz], i) => P(z, c.clone().add(V(dx, 0, dz)), 0, 'zombieArms', t + i * 0.5, 'smile'));
  cam(vlerp(FDOOR.clone().add(V(7, 4.6, -15)), FDOOR.clone().add(V(6, 4.8, -13.5)), sm(lt / 1.4)), FDOOR.clone().add(V(0, 2.8, -2.6)), 46);
  focus = FDOOR.clone().add(V(0, 0, -4)); span = 14; subj = [headOf(fmom)];
}, 'porch');
SZ(L.F1 - 0.1, (lt, t) => {   // "Now he visits every Friday." — daylight, the family waving from the porch
  setODoor(1); const c = PORCH.clone(); P(finn, c.clone().add(V(0, 0, -1.2)), Math.PI, 'wave', t, 'laugh');
  [[zdad, -2.8, 1.2], [ollie, 0, 1.6], [zmom, 2.8, 1.2]].forEach(([z, dx, dz], i) => P(z, c.clone().add(V(dx, 0, dz)), Math.PI, 'wave', t + i * 0.3, 'laugh'));
  cam(vlerp(c.clone().add(V(3, 5, -14)), c.clone().add(V(2.4, 4.8, -12.5)), sm(lt / 2)), c.clone().add(V(0, 3.6, 0)), 46);
  focus = c.clone(); span = 14; subj = [headOf(ollie)];
}, 'day');
S(WT('F1', 5) - 0.1, (lt, t) => {   // "And my mom still checks the locks three times every night."
  setRoomProps(t, {}); locks.forEach((l, i) => { l.rotation.z = clamp01((lt - 0.9 - i * 0.28) / 0.12) * Math.PI / 2; });
  const lk = locks[1].position; glowL(lk.clone().add(V(-1.4, 0.6, -2.4)), '#ffb070', 5); cam(vlerp(lk.clone().add(V(-2.0, 0.6, -3.8)), lk.clone().add(V(-1.6, 0.4, -3.2)), sm(lt / 2.6)), lk.clone(), 42);
  focus = RP(0, 0, 6); span = 10; subj = [headOf(zmom)];
}, 'room');
S(L.F2 - 0.1, (lt, t) => {   // "Not to keep the monsters out." — mom peering between the boards
  setRoomProps(t, {}); moonThroughBoards(1.3); P(zmom, RP(-RMW + 2.2, 0.04, 0.6), -Math.PI / 2, 'peek', t, 'scared');
  cam(vlerp(RP(-RMW + 7, 5.6, 4.4), RP(-RMW + 6, 5.6, 3.6), sm(lt / 1.6)), RP(-RMW + 1, 6.2, 0.4), 44);
  focus = RP(-RMW + 3, 0, 0); span = 10; subj = [headOf(zmom)];
}, 'room');
S(WT('F2', 6) - 0.1, (lt, t) => {   // "To keep the humans from finding out where we live." — torches sweep the street outside
  setODoor(0); folk.slice(0, 4).forEach((f, i) => { const p = ROAD(-206 + i * 4.5).add(V(0, 0, (i % 2) * 2.4 - 1)); P(f, p, (hash(i) - 0.5) * 0.8, 'flash', t + i, 'stare');
    folkBeam(i, handP(f).add(V(0, 0.2, 0)), OH.clone().add(V((hash(i + 2) - 0.5) * 16 + Math.sin(t * 0.9 + i) * 6, 4 + Math.sin(t * 0.7 + i) * 3, -9)), 0.32); });
  fogBank(ROAD(-200), t, 18, 24, '#7f94b8', 0.18);
  cam(vlerp(ROAD(-196).add(V(2, 4.6, -11)), ROAD(-196).add(V(1.6, 4.4, -9.6)), sm(lt / 3)), OH.clone().add(V(0, 5, -9)), 50);
  focus = ROAD(-200); span = 18; subj = [];
}, 'night');
S(L.F3 - 0.1, (lt, t) => {   // "So if you're ever lost in our town, knock three times. We probably won't bite." — Ollie, to camera
  setODoor(1); porchO.intensity = 50; const op = PORCH.clone().add(V(0, 0, 0.9)); P(ollie, op, Math.PI, lt > 3.4 ? 'wave' : 'idle', t, lt > 3.2 ? 'grin' : 'smile'); glowL(headOf(ollie).add(V(0.6, 0.4, -3)), '#ffc27a', 30);
  cam(vlerp(op.clone().add(V(0.4, 4.6, -6.4)), op.clone().add(V(0.3, 4.6, -5.2)), sm(lt / 4)), headOf(ollie).add(V(0, -0.5, 0)), 42);
  focus = op.clone(); span = 10; subj = [headOf(ollie)];
}, 'porch');
S(LE.F3 + 0.3, (lt, t) => {   // end card over the house in the fog
  setODoor(0); porchO.intensity = 40; fogBank(OH.clone().add(V(0, 0, -20)), t, 22, 40);
  cam(vlerp(ODOOR.clone().add(V(-6, 6, -26)), ODOOR.clone().add(V(-8, 9, -34)), sm(lt / 3)), ODOOR.clone().add(V(0, 5, 0)), 46);
  focus = OH.clone(); span = 30; ovKind = 'end'; ovT0 = LE.F3 + 0.3; capOff = true;
}, 'night');

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false;
  flashSpot.intensity = 0; beam.visible = false; BEAMS.forEach(b => (b.visible = false)); moonBeams.forEach(m => (m.visible = false)); porchF.intensity = 0; porchO.intensity = 0; fishPass.uniforms.k.value = 0; zoomPass.uniforms.amt.value = 0; zdad.bat.visible = false; setODoor(0); setRoomProps(t, {}); gap.visible = gapGlow.visible = false; candleL.intensity = 0;
  SPR.forEach(s => (s.visible = false)); BOLT.forEach(b => (b.visible = false)); sprI = 0; boltI = 0; fxL.forEach(l => (l.intensity = 0)); fxLI = 0;
  shake = 0; subj = []; ovKind = ''; capOff = false;
  applyMode(sh.mode);
  sh.fn(lt, t);
  if (MODE === 'night' || MODE === 'porch') motes(t, '#b8c8ff', 18, 0.25); if (MODE === 'room') motes(t, '#9fb4e8', 16, 0.18); if (MODE === 'day') motes(t, '#fff1c4', 20, 0.3);
  { let z = zoomPass.uniforms.amt.value; if (CUTZ.has(si) && lt < 0.16) z = Math.max(z, 0.11 * (1 - lt / 0.16));
    if (si + 1 < SHOTS.length && CUTZ.has(si + 1)) { const d = SHOTS[si + 1].t0 - t; if (d < 0.14) z = Math.max(z, 0.11 * (1 - d / 0.14)); }
    zoomPass.uniforms.amt.value = z; }
  const cp = camera.position;
  folk.forEach(f => {
    if (!f.holder.visible || f.keep) return;
    if (subj.some(q => q.distanceTo(f.holder.position) < 4.2)) return;
    const bb = new THREE.Box3().setFromObject(f.holder);
    if (bb.distanceToPoint(cp) < 3.5) { f.holder.visible = false; return; }
    if (subj.some(q => { const r = new THREE.Ray(cp, q.clone().sub(cp).normalize()); const hit = r.intersectBox(bb.clone().expandByScalar(0.3), new THREE.Vector3()); return hit && hit.distanceTo(cp) < q.distanceTo(cp) - 1; })) f.holder.visible = false;
  });
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 160); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 360 }); sun.shadow.camera.updateProjectionMatrix();
  { const cd = camera.getWorldDirection(new THREE.Vector3()); cd.y = 0; cd.normalize();
    const tgt = subj.length ? subj[0].clone() : focus.clone().add(V(0, 4, 0));
    rim.target.position.copy(tgt); rim.position.copy(tgt).addScaledVector(cd, 60).add(V(0, 38, 0));
    const fd = camera.position.distanceTo(tgt);
    bokeh.enabled = CINE && subj.length > 0 && fd < 16;
    if (bokeh.enabled) { bokeh.uniforms.focus.value = fd; bokeh.uniforms.aperture.value = 0.008 * clamp01(1.5 - fd / 16); bokeh.uniforms.maxblur.value = 0.013; }
    grade.uniforms.seed.value = (t * 30) % 97; }
  composer.render();
  overlay(ovKind, t, t - ovT0);
  let wi = -1; WORDS.forEach((w, i) => { if (t >= w.t) wi = i; });
  const capEl = document.getElementById('cap');
  const lastEnd = TIMING.lines.reduce((a, l) => (l.start <= t ? l.end : a), 0);
  if (capOff || wi < 0 || t > lastEnd + 0.35) { capEl.textContent = ''; }
  else { const w = WORDS[wi], k = clamp01((t - w.t) / 0.09); capEl.textContent = w.w; capEl.className = w.hot ? 'hot' : ''; capEl.style.fontSize = w.hot ? 'calc(150 * 100vw / 1080)' : '';
    capEl.style.color = ''; capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, k)})`; }
}
window.dbg = t => { renderAt(t); return { cam: camera.position.toArray().map(v => +v.toFixed(1)) }; };

const _rc = new THREE.Raycaster();
// ---------------------------------------------------------------- auto-framing: frameOn(character, kind, {yaw, low, fov}) -> camera that sees the face, keeps it above the captions, never sits inside scenery
const VIS_H = { close: 3.6, medium: 7.2, full: 11, wide: 26 };
function frameOn(ch, kind = 'medium', o = {}) {
  const fov = o.fov || ({ close: 34, medium: 38, full: 42, wide: 48 })[kind];
  ch.holder.updateMatrixWorld(true);
  const s = ch.holder.scale.y, head = ch.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.7 * s, 0));
  const vh = VIS_H[kind] * s * (o.zoom || 1);
  // face sits ~22% above frame centre -> clear of the caption band at 63% height
  const look = head.clone().add(new THREE.Vector3(0, (o.up ?? -0.22) * vh, 0));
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
const NAMED = { ollie, finn, zmom, zdad };
function isCharMesh(o) { while (o) { if (chars.some(c => c.holder === o)) return true; o = o.parent; } return false; }
function visibleMeshes() { const out = []; scene.traverseVisible(o => { if (o.isMesh || o.isInstancedMesh) out.push(o); }); return out; }
window.qaAt = t => {
  renderAt(t); const flags = [], cp = camera.position.clone(), meshes = visibleMeshes();
  const statics = meshes.filter(m => !isCharMesh(m) && m.material && !m.material.transparent);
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
