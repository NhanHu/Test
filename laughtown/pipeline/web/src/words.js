// "Last Words" — in this town you only get 10,000 words for your whole life.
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
import ASSETS_B64 from './words_model.js';
import { makeClip } from './animations.js';
import WORDS from './words_words.json';
import TIMING from './words_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 4004;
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
const CINE = params.get('cine') === '1', ANIME = params.get('anime') === '1';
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
  OnAir: new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: new THREE.Color('#ff2a2a'), emissiveIntensity: 2.5 }),
  Brass: new THREE.MeshStandardMaterial({ color: '#B08A3E', roughness: 0.35, metalness: 0.7 }),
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
  Straw: '#E2C46B', TargetRed: '#D23B2E', Awning: '#E5533D', AwningW: '#FFFFFF', Crate: '#B98A52', Apple: '#D83A2E', Cloth: '#F4EFE6', Cake: '#F6D7E2', Ribbon: '#E5533D', WallStone: '#A9A397', GateWood: '#7A5233', Desk: '#9C6B3F', CounterBody: '#2B2533', CounterDark: '#1A1620', Dial: '#F3EEDC', Stone2: '#B7AE9C', StoneDark: '#8F8676', RoofSlate: '#4A5160', ClockDial: '#F3EEDC', ShopWall: '#E9C9A0', ShopTrim: '#FFFFFF', Cardboard: '#C49A62', CardboardDark: '#A87F4A', Tape: '#D9C8A0', CanMetal: '#7D8590', Sheet: '#7FA7D9', Pillow: '#FFFFFF', PhoneBody: '#202228', PhoneScreen: '#000000', FlashBody: '#E5533D', StageWood: '#B9834F', StageDark: '#7A5233', StageSkirt: '#C0392B', Backdrop: '#2F3E6E', Frame: '#E8B931', Podium: '#8A5A35', MicBlack: '#202228', MicGrille: '#9AA0A8', Flower1: '#F4A7C0', Flower2: '#FFFFFF', Vine: '#4F8F3A', ArchWhite: '#F4F1EA', Console: '#3A3D44', Fabric: '#5B7DB1', Cushion: '#6F8FC4', TVBody: '#1E2026', TVScreen: '#000000', Plate: '#FFFFFF', Cup: '#E5533D', FloatBase: '#3D7BF0', FloatTrim: '#F2C230', Petal: '#FF7FAF', Balloon1: '#E5333D', Balloon2: '#F2C230', Balloon3: '#47B26B', Page: '#FFF8E6', BookCover: '#2F5D8A', MenuRed: '#C0392B', Wheel: '#2A2B30',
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
function drawFace(k, beard = false, iris = 'brown') {
  return canvasTex(512, 512, g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (beard) { g.fillStyle = 'rgba(74,50,34,0.92)'; g.beginPath(); g.moveTo(118, 270); g.quadraticCurveTo(120, 430, 256, 452); g.quadraticCurveTo(392, 430, 394, 270); g.quadraticCurveTo(330, 318, 256, 300); g.quadraticCurveTo(182, 318, 118, 270); g.fill();
      g.beginPath(); g.ellipse(256, 300, 92, 24, 0, Math.PI, 2 * Math.PI); g.fill(); g.fillStyle = 'rgba(74,50,34,0.92)'; g.beginPath(); g.moveTo(166, 296); g.quadraticCurveTo(256, 262, 346, 296); g.quadraticCurveTo(256, 284, 166, 296); g.fill(); }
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
    else if (k === 'grin') { eye(200, 236, 20, 32); eye(312, 236, 20, 32); openSmile(292, 66, 52); }
  });
}
const FACES = {};
const FACE_KEYS = ['neutral', 'hopeful', 'smile', 'awe', 'laugh', 'empty', 'proud', 'sad', 'scared', 'shock', 'curious', 'determined', 'smirk', 'grin', 'breath', 'yell', 'talk', 'talk2', 'cry', 'crysmile', 'sleep', 'bored', 'stare'];
const faceMat = map => new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
for (const k of FACE_KEYS) { FACES[k] = faceMat(drawFace(k)); FACES['b_' + k] = faceMat(drawFace(k, true)); }
function faceFor(o, k) { if (!ANIME) return FACES[(o.beard ? 'b_' : '') + k]; const key = (o.eyes || 'brown') + '|' + (o.beard ? 1 : 0) + '|' + k; if (!FACES[key]) FACES[key] = faceMat(drawFace(k, !!o.beard, o.eyes || 'brown')); return FACES[key]; }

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
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'Shop', 'CardBox', 'TrashCan', 'Bed', 'Desk', 'DeskLamp', 'Chair', 'Phone', 'Stage', 'Podium', 'Arch', 'RadioDesk', 'Couch', 'TV', 'DinnerTable', 'Float', 'Book', 'Menu', 'Crate']) kit[n] = bake(G(n));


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

// ================================================================ LAST WORDS (story body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));
const D2R = Math.PI / 180;
const WT = (line, i) => { const ws = WORDS.filter(w => w.line === line); return ws[Math.min(i, ws.length - 1)].t; };
const spoken = (line, t) => WORDS.filter(w => w.line === line && w.t <= t).length;
const LEO_WORDS = WORDS.filter(w => w.leo);
const cornerVal = t => 400 - LEO_WORDS.filter(w => w.t <= t).length;

// ---------------------------------------------------------------- extra clips (gestures only — nobody walks or runs)
CL.sign1 = loop3('sign1', 0.9, { RightArm: [-82, 0, 34], LeftArm: [-118, 0, -18], Head: [4, 0, 0] }, { RightArm: [-96, 0, 24], LeftArm: [-104, 0, -28], Head: [2, 0, 4], pos: [0, 0.02, 0] });
CL.sign2 = loop3('sign2', 0.8, { RightArm: [-92, 0, 22], LeftArm: [-92, 0, -22], Head: [6, 0, 0] }, { RightArm: [-70, 0, 34], LeftArm: [-112, 0, -30], Head: [4, 0, -4], pos: [0, 0.02, 0] });
CL.sign3 = loop3('sign3', 1.0, { RightArm: [-138, 0, 32], LeftArm: [-60, 0, -10], Head: [-2, 0, 0] }, { RightArm: [-120, 0, 14], LeftArm: [-74, 0, -22], Head: [0, 0, 5], pos: [0, 0.02, 0] });
CL.sign4 = loop3('sign4', 0.7, { RightArm: [-150, 0, -26], LeftArm: [-150, 0, 26], Head: [-6, 0, 0] }, { RightArm: [-120, 0, -6], LeftArm: [-120, 0, 6], Head: [-2, 0, 0], pos: [0, 0.03, 0] });
CL.tapChest = makeClip('tapChest', 1.2, [
  at(0, { RightArm: [-48, 0, 30], LeftArm: [2, 0, 6], Head: [-2, 0, 0] }),
  at(0.15, { RightArm: [-70, 0, 42], LeftArm: [2, 0, 6], Head: [-2, 0, 0] }),
  at(0.3, { RightArm: [-58, 0, 34], LeftArm: [2, 0, 6], Head: [-2, 0, 0] }),
  at(0.45, { RightArm: [-70, 0, 42], LeftArm: [2, 0, 6], Head: [-2, 0, 0] }),
  at(0.75, { RightArm: [-64, 0, 40], LeftArm: [2, 0, 6], Head: [-4, 0, 4] }),
  at(1.2, { RightArm: [-64, 0, 40], LeftArm: [2, 0, 6], Head: [-4, 0, 4] }),
]);
CL.tapLoop = loop3('tapLoop', 0.5, { RightArm: [-60, 0, 34], LeftArm: [2, 0, 6], Head: [-2, 0, 0] }, { RightArm: [-72, 0, 42], LeftArm: [2, 0, 6], Head: [-3, 0, 2] });
CL.raiseTap = loop3('raiseTap', 0.6, { RightArm: [-66, 0, 38], LeftArm: [-4, 0, 6], Head: [-8, 0, 0] }, { RightArm: [-74, 0, 42], LeftArm: [-4, 0, 6], Head: [-10, 0, 0] });
CL.handUp = loop3('handUp', 1.6, { RightArm: [-172, 0, -8], LeftArm: [2, 0, 6], Head: [-10, 0, 0] }, { RightArm: [-170, 0, -12], LeftArm: [3, 0, 8], Head: [-12, 0, 0], pos: [0, 0.03, 0] });
const SIT = { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0] };
CL.sit = loop3('sit', 2.4, { ...SIT, LeftArm: [-30, 0, 4], RightArm: [-30, 0, -4], pos: [0, 0.15, 0] }, { ...SIT, LeftArm: [-32, 0, 4], RightArm: [-32, 0, -4], Head: [-3, 6, 0], pos: [0, 0.17, 0] });
CL.sitKid = loop3('sitKid', 2.4, { ...SIT, LeftArm: [-30, 0, 4], RightArm: [-30, 0, -4], pos: [0, 0.65, 0] }, { ...SIT, LeftArm: [-32, 0, 4], RightArm: [-32, 0, -4], Head: [-3, 6, 0], pos: [0, 0.67, 0] });
CL.sitRead = loop3('sitRead', 2.0, { ...SIT, RightArm: [-48, 0, 10], LeftArm: [-48, 0, -10], Head: [8, 0, 0], Torso: [4, 0, 0], pos: [0, 0.15, 0] }, { ...SIT, RightArm: [-49, 0, 10], LeftArm: [-49, 0, -10], Head: [10, 0, 4], Torso: [5, 0, 0], pos: [0, 0.16, 0] });
CL.sitTalk = loop3('sitTalk', 1.4, { ...SIT, RightArm: [-50, 0, -6], LeftArm: [-30, 0, 4], Head: [0, -14, 0], pos: [0, 0.15, 0] }, { ...SIT, RightArm: [-62, 0, -10], LeftArm: [-30, 0, 4], Head: [2, -18, 0], pos: [0, 0.16, 0] });
CL.sitSign = loop3('sitSign', 0.8, { ...SIT, RightArm: [-92, 0, 22], LeftArm: [-92, 0, -22], Head: [6, 0, 0], pos: [0, 0.65, 0] }, { ...SIT, RightArm: [-72, 0, 32], LeftArm: [-110, 0, -28], Head: [4, 0, -4], pos: [0, 0.66, 0] });
CL.sitBaby = loop3('sitBaby', 0.5, { ...SIT, RightArm: [-80, 0, -6], LeftArm: [-120, 0, 20], Head: [-6, 0, 6], pos: [0, 0.65, 0] }, { ...SIT, RightArm: [-86, 0, -6], LeftArm: [-140, 0, 30], Head: [-10, 0, -6], pos: [0, 0.72, 0] });
CL.sitEat = loop3('sitEat', 1.2, { ...SIT, RightArm: [-62, 0, 6], LeftArm: [-40, 0, -4], Head: [14, 0, 0], pos: [0, 0.15, 0] }, { ...SIT, RightArm: [-90, 0, 10], LeftArm: [-40, 0, -4], Head: [10, 0, 0], pos: [0, 0.15, 0] });
CL.sitEatKid = loop3('sitEatKid', 1.2, { ...SIT, RightArm: [-62, 0, 6], LeftArm: [-40, 0, -4], Head: [16, 0, 0], pos: [0, 0.65, 0] }, { ...SIT, RightArm: [-88, 0, 10], LeftArm: [-40, 0, -4], Head: [12, 0, 0], pos: [0, 0.65, 0] });
CL.sitSad = loop3('sitSad', 2.4, { ...SIT, RightArm: [-28, 0, 4], LeftArm: [-28, 0, -4], Head: [24, 0, 0], Torso: [8, 0, 0], pos: [0, 0.65, 0] }, { ...SIT, RightArm: [-29, 0, 4], LeftArm: [-29, 0, -4], Head: [26, 0, 0], Torso: [9, 0, 0], pos: [0, 0.65, 0] });
CL.sleepIn = loop3('sleepIn', 3.0, { Head: [8, 0, 10], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4] }, { Head: [8, 0, 12], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4], pos: [0, 0.03, 0] });
CL.read = loop3('read', 2.0, { RightArm: [-72, 0, 10], LeftArm: [-72, 0, -10], Head: [16, 0, 0] }, { RightArm: [-73, 0, 10], LeftArm: [-73, 0, -10], Head: [18, 0, 4] });
CL.yawn = loop3('yawn', 2.0, { RightArm: [-150, 0, -30], LeftArm: [-150, 0, 30], Head: [-16, 0, 0], Torso: [-6, 0, 0] }, { RightArm: [-160, 0, -34], LeftArm: [-160, 0, 34], Head: [-20, 0, 0], Torso: [-8, 0, 0], pos: [0, 0.05, 0] });
CL.doze = loop3('doze', 2.6, { Head: [18, 0, 22], Torso: [6, 0, 0], RightArm: [4, 0, -2], LeftArm: [4, 0, 2] }, { Head: [20, 0, 26], Torso: [7, 0, 0], RightArm: [4, 0, -2], LeftArm: [4, 0, 2], pos: [0, -0.04, 0] });
CL.podium = loop3('podium', 1.1, { RightArm: [-66, 0, 8], LeftArm: [-66, 0, -8], Head: [2, -6, 0], Torso: [4, 0, 0] }, { RightArm: [-80, 0, -18], LeftArm: [-66, 0, -8], Head: [0, 8, 0], Torso: [4, 0, 0], pos: [0, 0.03, 0] });
CL.podiumGrip = loop3('podiumGrip', 2.0, { RightArm: [-60, 0, 8], LeftArm: [-60, 0, -8], Head: [4, 0, 0], Torso: [3, 0, 0] }, { RightArm: [-61, 0, 8], LeftArm: [-61, 0, -8], Head: [3, 0, 0], Torso: [3, 0, 0], pos: [0, 0.01, 0] });
CL.card = loop3('card', 1.4, { RightArm: [-112, 0, -6], LeftArm: [-112, 0, 6], Head: [-4, 0, 0] }, { RightArm: [-114, 0, -6], LeftArm: [-114, 0, 6], Head: [-4, 6, 0], pos: [0, 0.02, 0] });
CL.menu = loop3('menu', 1.0, { RightArm: [-62, 0, 10], LeftArm: [-62, 0, -10], Head: [14, 0, 0], Torso: [-2, 0, 0] }, { RightArm: [-64, 0, 10], LeftArm: [-64, 0, -10], Head: [16, 4, 0], Torso: [-2, 0, 0], pos: [0, 0.02, 0] });
CL.stare = loop3('stare', 3.0, { RightArm: [-58, 0, 10], LeftArm: [-58, 0, -10], Torso: [12, 0, 0], Head: [-12, 0, 0] }, { RightArm: [-58, 0, 10], LeftArm: [-58, 0, -10], Torso: [13, 0, 0], Head: [-13, 0, 0], pos: [0, -0.01, 0] });
CL.write = loop3('write', 0.6, { RightArm: [-58, 0, 6], LeftArm: [-50, 0, -12], Torso: [14, 0, 0], Head: [24, 0, 0] }, { RightArm: [-62, 10, 2], LeftArm: [-50, 0, -12], Torso: [15, 0, 0], Head: [25, 3, 0], pos: [0, -0.01, 0] });
CL.standOnChair = loop3('standOnChair', 0.5, { RightArm: [-150, 0, -20], LeftArm: [-90, 0, -20], Head: [-12, 0, 0] }, { RightArm: [-135, 0, -10], LeftArm: [-110, 0, -30], Head: [-14, 0, 4], pos: [0, 0.06, 0] });
CL.groom = loop3('groom', 2.0, { RightArm: [-60, 0, 20], LeftArm: [-60, 0, -20], Head: [2, 0, 0] }, { RightArm: [-61, 0, 20], LeftArm: [-61, 0, -20], Head: [0, 4, 0], pos: [0, 0.02, 0] });
CL.standUp = makeClip('standUp', 1.0, [
  at(0, { ...SIT, LeftArm: [-30, 0, 4], RightArm: [-30, 0, -4], pos: [0, 0.15, 0] }),
  at(0.35, { LeftLeg: [-40, 0, 0], RightLeg: [-40, 0, 0], Torso: [24, 0, 0], LeftArm: [-20, 0, 4], RightArm: [-20, 0, -4], pos: [0, -0.3, 0.3] }),
  at(0.8, { Torso: [2, 0, 0], LeftArm: [2, 0, 6], RightArm: [2, 0, -6] }),
  at(1.0, { LeftArm: [2, 0, 6], RightArm: [2, 0, -6] }),
]);
CL.crossed = loop3('crossed', 1.6, { RightArm: [-75, 0, 32], LeftArm: [-70, 0, -32], Torso: [-4, 0, 0], Head: [-6, 14, 0] }, { RightArm: [-76, 0, 32], LeftArm: [-71, 0, -32], Torso: [-5, 0, 0], Head: [-8, 16, 0], pos: [0, 0.02, 0] });
ONCE.add('tapChest'); ONCE.add('standUp');

// ---------------------------------------------------------------- cast
const leo = makeChar({ kid: true, skin: '#E8B98F', shirt: '#3F8F5A', sleeves: true, pants: '#3B4A63', shoes: '#F4F4F4', hair: 'Messy', hairColor: '#5A3A22', band: '#5A3A22', face: 'neutral' });
const mia = makeChar({ kid: true, skin: '#E8B98F', shirt: '#F2C230', sleeves: false, pants: '#F2C230', shoes: '#E5533D', hair: 'SpaceBuns', hairColor: '#5A3A22', face: 'smile', scale: 0.8 });
const dad = makeChar({ skin: '#E0AC84', shirt: '#7D8590', sleeves: true, pants: '#3B3B44', shoes: '#4A3426', hair: 'Short', hairColor: '#4A3226', face: 'neutral', beard: true });
const mom = makeChar({ skin: '#E8B98F', shirt: '#E99AB4', sleeves: true, pants: '#5C6BC0', shoes: '#F4F4F4', hair: 'Bun', hairColor: '#6B4A2B', face: 'smile' });
const ray = makeChar({ skin: '#F0D2B6', shirt: '#F4F1EA', sleeves: true, pants: '#6E5A4C', shoes: '#4A3426', hair: 'Short', hairColor: '#E8E8E8', face: 'laugh', scale: 0.95 });
const brad = makeChar({ kid: true, skin: '#F6D2B0', shirt: '#A9BFDC', sleeves: true, pants: '#1F3A6E', shoes: '#1a1a1e', hair: 'Short', hairColor: '#E8C76A', face: 'smirk' });
const dj = makeChar({ skin: '#8D5A34', shirt: '#9B5DE5', sleeves: true, pants: '#2E3A5C', shoes: '#f4f4f4', hair: 'Beanie', hairColor: '#17151a', band: '#F2C230', face: 'grin' });
const bride = makeChar({ skin: '#D9A066', shirt: '#FFFFFF', sleeves: true, pants: '#FFFFFF', shoes: '#FFFFFF', hair: 'Bob', hairColor: '#2A1B12', face: 'smile' });
const groom = makeChar({ skin: '#F2C49B', shirt: '#26252B', sleeves: true, pants: '#26252B', shoes: '#1a1a1e', hair: 'Short', hairColor: '#7A4A24', face: 'smile' });
const baby = makeChar({ kid: true, skin: '#E8B98F', shirt: '#7FD1AE', sleeves: false, pants: '#7FD1AE', shoes: '#ffffff', hair: 'Messy', hairColor: '#5A3A22', band: '#5A3A22', face: 'laugh', scale: 0.55 });
const kidA = makeChar({ kid: true, skin: '#B97A48', shirt: '#E5533D', sleeves: true, pants: '#2E3A5C', hair: 'Spiky', hairColor: '#1A1A1F', face: 'stare' });
const kidB = makeChar({ kid: true, skin: '#F6D2B0', shirt: '#3D7BF0', sleeves: true, pants: '#5A4636', hair: 'Bob', hairColor: '#B5451B', face: 'stare' });
const woman = makeChar({ skin: '#B97A48', shirt: '#22A6B3', sleeves: true, pants: '#2E3A5C', hair: 'TallBun', hairColor: '#2A1B12', band: '#22A6B3', face: 'talk' });
const waiter = makeChar({ skin: '#F2C49B', shirt: '#FFFFFF', sleeves: false, pants: '#26252B', hair: 'ChefHat', hairColor: '#ffffff', band: '#ffffff', face: 'bored' });
const littleLeo = makeChar({ kid: true, skin: '#E8B98F', shirt: '#9FC7E5', sleeves: true, pants: '#9FC7E5', shoes: '#9FC7E5', hair: 'Messy', hairColor: '#5A3A22', band: '#5A3A22', face: 'smile', scale: 0.62 });
function glassesOn(ch, col = '#1c1c22') {
  const gm = mat('c', col);
  for (const s of [-1, 1]) for (const [w, h, x, y] of [[0.42, 0.06, 0, 0.18], [0.42, 0.06, 0, -0.18], [0.06, 0.36, -0.21, 0], [0.06, 0.36, 0.21, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gm); b.position.set(s * 0.27 + x, 0.74 + y, 0.67); ch.head.add(b); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), gm); br.position.set(0, 0.78, 0.67); ch.head.add(br);
}
glassesOn(ray, '#8A6B3F');
leo.opts.eyes = 'brown'; mia.opts.eyes = 'green'; mom.opts.eyes = 'blue'; brad.opts.eyes = 'blue'; littleLeo.opts.eyes = 'brown'; baby.opts.eyes = 'brown'; bride.opts.eyes = 'amber'; kidB.opts.eyes = 'green'; ray.opts.eyes = 'grey';
leo.dy = 2.25; woman.dy = 2.9; mom.dy = 2.3; mia.dy = 2.4; waiter.dy = 2.6; dj.dy = 2.1;
const addBox = (parent, size, pos, col, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat('c', col)); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
{ // Leo: hoodie with hood + pocket
  addBox(leo.torso, [1.8, 0.55, 0.7], [0, 1.95, -0.5], '#357A4C'); addBox(leo.torso, [1.3, 0.5, 0.06], [0, 0.45, 0.52], '#357A4C');
  for (const s of [-1, 1]) addBox(leo.torso, [0.06, 0.55, 0.06], [s * 0.25, 1.6, 0.53], '#FFFFFF'); }
{ // Dad: grey sweater with a collar
  addBox(dad.torso, [1.2, 0.3, 0.08], [0, 2.18, 0.5], '#FFFFFF'); }
{ // Mom: cardigan stripe
  addBox(mom.torso, [0.5, 2.2, 0.06], [0, 1.1, 0.51], '#FFFFFF'); }
{ // Ray: vest
  for (const s of [-1, 1]) addBox(ray.torso, [0.7, 2.1, 0.06], [s * 0.6, 1.1, 0.51], '#8A5A35'); }
{ // Brad: sailor collar + bow
  addBox(brad.torso, [2.04, 0.5, 1.04], [0, 1.82, 0], '#1F3A6E'); addBox(brad.torso, [0.5, 0.3, 0.1], [0, 1.6, 0.54], '#E5333D'); }
{ // Groom: bow tie + white shirt; bride: veil
  addBox(groom.torso, [0.6, 1.9, 0.06], [0, 1.0, 0.51], '#FFFFFF'); addBox(groom.torso, [0.5, 0.22, 0.1], [0, 1.85, 0.55], '#E5333D');
  const veil = addBox(bride.head, [1.7, 1.6, 0.12], [0, 0.5, -0.75], '#F7F7FF'); veil.material = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, roughness: 0.9 }); }
{ // DJ: headphones
  addBox(dj.head, [1.7, 0.18, 0.3], [0, 1.45, 0], '#202228'); for (const s of [-1, 1]) addBox(dj.head, [0.25, 0.6, 0.6], [s * 0.82, 0.7, 0], '#202228'); }
{ // waiter apron
  addBox(waiter.torso, [1.6, 1.8, 0.06], [0, 0.4, 0.51], '#E5533D'); }

const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F', '#D0D0D0'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob', 'Buzz', 'SpaceBuns', 'TallBun', 'Messy'];
const folk = [];
for (let i = 0; i < 44; i++) { const kid = i % 4 === 3; folk.push(makeChar({ kid, skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.5, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'neutral', scale: kid ? range(0.85, 0.95) : range(0.95, 1.03) })); folk[i].base = Math.floor(range(1200, 9600)); }

// ---------------------------------------------------------------- props held in hands
const book = hold(dad, kit.Book, {}, [Math.PI / 2 + 0.5, Math.PI, 0], 1.3);
const menu = hold(ray, kit.Menu, {}, [Math.PI / 2 + 0.25, Math.PI, 0], 0.95);
const sandwich = (() => { const g = new THREE.Group();
  addBox(g, [0.9, 0.18, 0.9], [0, 0, 0], '#E8C27A'); addBox(g, [0.95, 0.08, 0.95], [0, 0.13, 0], '#5DB648'); addBox(g, [0.85, 0.08, 0.85], [0, 0.21, 0], '#D83A2E'); addBox(g, [0.9, 0.18, 0.9], [0, 0.34, 0], '#E8C27A');
  g.position.copy(KHAND); g.rotation.set(Math.PI / 2, 0, 0); g.userData.s = 1; baby.rArm.add(g); g.visible = false; baby.props.push(g); return g; })();
function cardTex(lines, bg = '#FFFFFF', fg = '#16161c') {
  return canvasTex(512, 360, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#16161c'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = lines.length > 1 ? 110 : 140; g.font = `400 ${fs}px Sign`;
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.0)); });
}
const DJ_CARDS = [cardTex(['GOOD', 'MORNING!']), cardTex(['TRAFFIC:', 'FINE']), cardTex(['NEXT', 'SONG'])];
const djCard = (() => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshStandardMaterial({ map: DJ_CARDS[0], roughness: 0.8, side: THREE.DoubleSide }));
  p.rotation.x = Math.PI / 2; p.position.set(-0.75, 0, 0); g.add(p); g.userData.plane = p; g.position.copy(HAND).add(V(0, -0.2, 0.3)); g.userData.s = 1; dj.rArm.add(g); g.visible = false; dj.props.push(g); return g; })();

// ---------------------------------------------------------------- overhead word counters (badges)
const fmtN = n => Math.max(0, Math.round(n)).toLocaleString('en-US');
const badgeCache = new Map();
function badgeTex(text, red, gold) {
  const key = text + red + gold; if (badgeCache.has(key)) return badgeCache.get(key);
  const t = canvasTex(512, 220, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(14, 22, w - 28, h - 30, 56); g.fill();
    g.fillStyle = red ? '#E5333D' : gold ? '#F2C230' : '#1C2133'; g.beginPath(); g.roundRect(10, 8, w - 20, h - 30, 56); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 12; g.beginPath(); g.roundRect(16, 14, w - 32, h - 42, 50); g.stroke();
    g.fillStyle = gold ? '#16161c' : '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = text.length > 5 ? 112 : 138; g.font = `900 ${fs}px Cap`; g.fillText(text, w / 2, (h - 22) / 2 + 6);
  });
  badgeCache.set(key, t); return t;
}
const badgeMat = () => new THREE.SpriteMaterial({ map: badgeTex('0', false), transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
const allBadges = [];
function badge(ch, val, o = {}) {
  if (!ch.badge) { ch.badge = new THREE.Sprite(badgeMat()); ch.badge.renderOrder = 5; fgScene.add(ch.badge); allBadges.push(ch.badge); }
  const b = ch.badge, s = ch.holder.scale.y * (o.s || 1);
  const text = typeof val === 'string' ? val : fmtN(val);
  b.material.map = badgeTex(text, !!o.red, !!o.gold); b.material.needsUpdate = true;
  ch.holder.updateMatrixWorld(true);
  const hp = ch.head.getWorldPosition(new THREE.Vector3());
  const pop = o.pop ? 1 + 0.35 * Math.max(0, 1 - o.pop / 0.15) : 1;
  b.position.copy(hp).add(V(0, (o.dy ?? ch.dy ?? 1.9) * ch.holder.scale.y, 0));
  if (o.shake) b.position.x += Math.sin(NOW * 60) * 0.05 * o.shake;
  b.scale.set(1.75 * s * pop, 0.75 * s * pop, 1); b.visible = true; b.material.opacity = o.op ?? 1;
}
// value that ticks down while a character "talks" (rate words/s, starting at lt0)
const ticking = (base, lt, rate, lt0 = 0) => base - Math.max(0, Math.floor((lt - lt0) * rate));
const sinceTick = (lt, rate, lt0 = 0) => lt < lt0 ? 9 : ((lt - lt0) % (1 / rate));
function mouth(ch, on, alt = 'talk2', t = NOW) { return on && Math.floor(t * 8) % 2 === 0 ? 'talk' : alt; }

// ---------------------------------------------------------------- world: the town square
{
  const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#5aad41', '#6cc252', '#57a63e', '#74c95a'], 3); }, [30, 30]);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const plazaT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#D8D2C4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#C2BBAA'; g.lineWidth = 4; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } speckle(g, w, h, 3000, ['#cfc8b8', '#e0dacd', '#c9c2b2'], 2); }, [10, 10]);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(36, 64), new THREE.MeshStandardMaterial({ map: plazaT, roughness: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; scene.add(plaza);
  const WALLS = ['#9FC7B5', '#F2D4A0', '#C9D8F0', '#F0C2C2', '#D9E8B0', '#E8D0F0', '#FFE7B0'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], lamps = [], pines = [];
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2 + 0.1, r = 48, p = V(Math.sin(a) * r, 0, Math.cos(a) * r);
    (i % 2 ? hA : hB).push({ pos: p, rotY: a + Math.PI, colors: { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) } });
    const a2 = a + Math.PI / 18; trees.push({ pos: V(Math.sin(a2) * 40, 0, Math.cos(a2) * 40), rotY: range(0, 6), scale: range(1.0, 1.35) });
    lamps.push({ pos: V(Math.sin(a2) * 34, 0.04, Math.cos(a2) * 34), rotY: a2 });
  }
  for (let i = 0; i < 300; i++) { const a = range(0, 6.283), r = range(66, 170); pines.push({ pos: V(Math.sin(a) * r, 0, Math.cos(a) * r), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  scatter(kit.House_A, hA); scatter(kit.House_B, hB); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); scatter(kit.Pine, pines);
  const clouds = []; for (let i = 0; i < 18; i++) clouds.push({ pos: V(range(-200, 200), range(70, 110), range(-280, 200)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-80, -260, 90], [80, -280, 110], [0, -320, 130], [260, 40, 110], [-260, 0, 120]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
}
// stage + podium + banner
const SZ = -14, STAGE_Y = 2.2;
const stage = meshGroup(kit.Stage); stage.position.set(0, 0, SZ); scene.add(stage);
const podium = meshGroup(kit.Podium); podium.position.set(0, STAGE_Y, SZ + 3.4); scene.add(podium); podium.children.forEach(m => { if (m.name === 'MicBlack' || m.name === 'MicGrille') m.visible = false; });
const LEO_POD = V(0, STAGE_Y + 0.02, SZ + 1.7), BRAD_POD = V(0, STAGE_Y + 0.02, SZ + 1.7);
const bannerTex = canvasTex(1100, 500, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2F3E6E'); gr.addColorStop(1, '#1d2647'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFE23B'; g.font = '400 190px Sign'; g.fillText('SPEECH DAY', w / 2, 170);
  g.fillStyle = '#FFFFFF'; g.font = '900 72px Cap'; g.fillText('BEST SPEECH WINS', w / 2, 320); g.fillStyle = '#FFE23B'; g.font = '900 96px Cap'; g.fillText('400 WORDS', w / 2, 418);
});
const banner = new THREE.Mesh(new THREE.PlaneGeometry(22, 10), new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.8, emissive: new THREE.Color('#ffffff'), emissiveMap: bannerTex, emissiveIntensity: 0.25 }));
banner.position.set(0, 8.4, SZ - 5.28); scene.add(banner);
const bunting = [];
{ const cols = ['#E5333D', '#F2C230', '#3D7BF0', '#47B26B', '#F07AB0'];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) { const x = -26 + i * 2.5, z = k ? 12 : 26, y = 13 - Math.sin(i / 21 * Math.PI) * 2.6;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 3), mat('b', cols[i % 5])); f.position.set(x, y, z); f.rotation.x = Math.PI; f.rotation.y = 0.3; scene.add(f); bunting.push(f); } }
// sign-up poster
const POSTER = V(16, 0, 14);
const poster = meshGroup(kit.Sign); poster.position.copy(POSTER); poster.rotation.y = -0.5; scene.add(poster);
const posterTex = canvasTex(700, 380, (g, w, h) => { g.fillStyle = '#FFF8E6'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#C0392B'; g.font = '400 112px Sign'; g.fillText('SPEECH DAY', w / 2, 95); g.fillStyle = '#16161c'; g.font = '900 46px Cap'; g.fillText('SATURDAY · TOWN SQUARE', w / 2, 190);
  g.fillStyle = '#2F5D8A'; g.font = '900 58px Cap'; g.fillText('WIN 400 WORDS!', w / 2, 290); });
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.8), new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8 })); p.position.set(0, 4.2, 0.15); poster.add(p); }
// sign-up table
const SIGNUP = V(-16, 0, 10);
const signDesk = meshGroup(kit.Desk); signDesk.position.copy(SIGNUP); signDesk.rotation.y = 0.5; scene.add(signDesk);
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(256, 190, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa3c0'; g.lineWidth = 2; for (let y = 40; y < h; y += 26) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); } g.fillStyle = '#16161c'; g.font = '400 30px Sign'; g.fillText('SPEAKERS', 60, 26); g.font = '700 26px Hand'; g.fillText('1. Brad', 20, 64); g.fillText('2. Leo', 20, 90); }), roughness: 0.9 }));
sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 3.17, 0); signDesk.add(sheet);
// gag sets in the square (hidden unless their shot runs)
const ARCH = V(-12, 0, 8), STARE = V(9, 0, 8), FLOAT = V(2, 0, 6);
const arch = meshGroup(kit.Arch); arch.position.copy(ARCH); arch.rotation.y = 0.35; scene.add(arch);
const crate = meshGroup(kit.Crate); crate.position.copy(STARE); scene.add(crate);
const floatG = meshGroup(kit.Float); floatG.position.copy(FLOAT); floatG.rotation.y = -0.2; scene.add(floatG);
const floatBanner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(900, 160, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#E5333D'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 120px Sign'; g.fillText('FIRST WORD!', w / 2, h / 2 + 6); }), roughness: 0.8 }));
floatBanner.position.set(0, 1.7, 2.62); floatG.add(floatBanner);
const gagSets = [arch, crate, floatG];
const chairs = [];
function chairAt(p, rotY) { const c = meshGroup(kit.Chair); c.position.copy(p); c.rotation.y = rotY; scene.add(c); chairs.push(c); return c; }
const FAM = { mom: V(-7.5, 0.04, -1), mia: V(-4.6, 0.04, -1), dad: V(-1.7, 0.04, -1) };
for (const p of Object.values(FAM)) chairAt(p, Math.PI);
// crowd marks in front of the stage (facing the stage)
const CROWD = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) { const x = -17 + c * 4.25 + (r % 2) * 1.8 + range(-0.5, 0.5), z = 3 + r * 3.6 + range(-0.4, 0.4); if (Math.abs(x + 4.6) < 5 && z < 5) continue; CROWD.push(V(x, 0.04, z)); }
const STAGE_LOOK = V(0, 6, SZ + 1);

// ---------------------------------------------------------------- interiors
function room(origin, o) {
  const g = new THREE.Group(); g.position.copy(origin); scene.add(g);
  const W2 = o.w / 2, D2 = o.d / 2, H = o.h || 14;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), new THREE.MeshStandardMaterial({ map: o.floor, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; floor.receiveShadow = true; g.add(floor);
  const wm = mat('room', o.wall);
  const back = new THREE.Mesh(new THREE.BoxGeometry(o.w, H, 0.5), wm); back.position.set(0, H / 2, -D2); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.5, H, o.d), wm); side.position.set(s * W2, H / 2, 0); side.receiveShadow = true; g.add(side); }
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.4, o.d), mat('room', '#EEF1F6')); ceil.position.set(0, H, 0); g.add(ceil);
  const base = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.6, 0.6), mat('room', '#FFFFFF')); base.position.set(0, 0.3, -D2 + 0.3); g.add(base);
  if (o.window) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.5), new THREE.MeshStandardMaterial({ color: '#9fd2ff', emissive: new THREE.Color(o.window), emissiveIntensity: 1.0, roughness: 0.2 })); gl.position.set(o.wx || -5, 7.5, -D2 + 0.3); g.add(gl); g.userData.glass = gl;
    for (const [w, h, x, y] of [[5.6, 0.4, 0, 2.4], [5.6, 0.4, 0, -2.4], [0.4, 5.2, -2.7, 0], [0.4, 5.2, 2.7, 0], [0.25, 4.6, 0, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), mat('room', '#FFFFFF')); m.position.set((o.wx || -5) + x, 7.5 + y, -D2 + 0.35); g.add(m); } }
  const light = new THREE.PointLight(o.light || 0xffe2b8, 0, 40, 1.4); light.position.set(0, H - 2, 2); g.add(light); g.userData.light = light;
  return g;
}
const woodT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#B98A5A'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? '#AE7F50' : '#C29463'; g.fillRect(0, y, w, 30); } }, [4, 4]);
const tileT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#F4F1EA' : '#2A2B30'; g.fillRect(x * 32, y * 32, 32, 32); } }, [5, 5]);
const carpetT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3A3550'; g.fillRect(0, 0, w, h); speckle(g, w, h, 3000, ['#443e5c', '#332f47'], 2); }, [4, 4]);
// radio booth
const RB = V(-260, 0, 0);
const booth = room(RB, { w: 20, d: 18, wall: '#3B4A63', floor: carpetT, light: 0xffb0b0 });
{ const d = meshGroup(kit.RadioDesk); d.position.set(0, 0.04, -3); booth.add(d);
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.4), mat('room', i % 2 ? '#2A3040' : '#323a4e')); p.position.set(-7.5 + i * 3, 8.5, -8.7); booth.add(p); } }
const DJ_P = RB.clone().add(V(0, 0.04, -0.4));
// diner
const DN = V(260, 0, 0);
const diner = room(DN, { w: 22, d: 18, wall: '#F2D4A0', floor: tileT, window: '#fff3d6', wx: 5 });
{ const t = meshGroup(kit.Desk, { Desk: '#C0392B' }); t.position.set(0, 0.04, -3); diner.add(t);
  for (const [x, col] of [[-4, '#FFFFFF'], [2, '#FFFFFF']]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 20), mat('room', col)); p.position.set(x * 0.4, 3.24, -3.3); diner.add(p); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshStandardMaterial({ map: canvasTex(600, 200, (g, w, h) => { g.fillStyle = '#C0392B'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '400 120px Sign'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText("RAY'S DINER", w / 2, h / 2 + 6); }), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2 })); sign.position.set(-4, 10, -8.7); diner.add(sign); }
const RAY_P = DN.clone().add(V(0, 0.04, -5.4)), WAITER_P = DN.clone().add(V(5.2, 0.04, -2.0));
// the family house (living room + dining table)
const H0 = V(0, 0, 440);
const house = room(H0, { w: 30, d: 22, wall: '#C9D8F0', floor: woodT, window: '#cfe8ff', wx: 8 });
{ const couch = meshGroup(kit.Couch); couch.position.set(-6, 0.04, -6.5); house.add(couch);
  const tv = meshGroup(kit.TV); tv.position.set(-6, 0.04, 6); tv.rotation.y = Math.PI; house.add(tv);
  const table = meshGroup(kit.DinnerTable); table.position.set(7, 0.04, 1); house.add(table);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(5, 32), mat('room', '#D96A6A')); rug.rotation.x = -Math.PI / 2; rug.position.set(-6, 0.06, 0); house.add(rug);
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), new THREE.MeshStandardMaterial({ map: canvasTex(300, 220, (g, w, h) => { g.fillStyle = '#8A5A35'; g.fillRect(0, 0, w, h); g.fillStyle = '#bfe3ff'; g.fillRect(16, 16, w - 32, h - 32); g.fillStyle = '#5DB648'; g.fillRect(16, 140, w - 32, 64); g.fillStyle = '#F2C230'; g.beginPath(); g.arc(220, 70, 28, 0, 7); g.fill(); }) })); frame.position.set(-6, 8.5, -10.7); house.add(frame); }
const TBL = H0.clone().add(V(7, 0, 1));
const SEAT = { dad: TBL.clone().add(V(-1.4, 0.04, -3.4)), mia: TBL.clone().add(V(2.4, 0.04, -3.4)), mom: TBL.clone().add(V(-6.2, 0.04, 0)), leo: TBL.clone().add(V(6.2, 0.04, 0)) };
const SEAT_R = { dad: 0, mia: 0, mom: Math.PI / 2, leo: -Math.PI / 2 };
for (const [k, p] of Object.entries(SEAT)) { const c = meshGroup(kit.Chair); c.position.copy(p).sub(H0); c.rotation.y = SEAT_R[k]; house.add(c); }
const COUCH = H0.clone().add(V(-6, 0, -6.5));
// high chair for the home video
const VID = V(0, 0, -440);
const vidRoom = room(VID, { w: 22, d: 18, wall: '#F0E2C2', floor: woodT, window: '#fff3d6', wx: 5 });
{ const hc = meshGroup(kit.Chair, { Desk: '#FFFFFF' }); hc.position.set(0, 0.04, -2); hc.rotation.y = 0; hc.scale.setScalar(0.75); vidRoom.add(hc);
}
const BABY_P = VID.clone().add(V(0, 0.04 - 0.1, -2));
// bedroom (flashback)
const BR = V(440, 0, 0);
const bedroom = room(BR, { w: 20, d: 18, wall: '#9FB8D9', floor: woodT, window: '#0d1430', wx: 5, light: 0xffc27a });
{ const bed = meshGroup(kit.Bed); bed.position.set(0, 0.04, -3.4); bed.rotation.y = Math.PI; bedroom.add(bed);
  const ch = meshGroup(kit.Chair); ch.position.set(3.7, 0.04, -4.2); ch.rotation.y = -Math.PI / 2; bedroom.add(ch);
  const ns = meshGroup(kit.Crate); ns.position.set(-3.9, 0.04, -6.6); bedroom.add(ns);
  const lamp = meshGroup(kit.DeskLamp); lamp.position.set(-3.9, 1.64, -6.6); bedroom.add(lamp);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 3.6), mat('room', '#7FA7D9')); blanket.position.set(0, 2.55, -1.6); blanket.castShadow = blanket.receiveShadow = true; bedroom.add(blanket);
  const stars = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9FB8D9'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFE9A0'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 5, 0, 7); g.fill(); } });
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(19, 13), new THREE.MeshStandardMaterial({ map: stars, roughness: 0.9 })); sw.position.set(0, 7, -8.72); bedroom.add(sw); }
const bedLamp = new THREE.PointLight(0xffb866, 0, 30, 1.3); bedLamp.position.copy(BR).add(V(-3.9, 4.6, -5.6)); scene.add(bedLamp);
const BED_LEO = BR.clone().add(V(0, 2.25, -1.9)), BED_DAD = BR.clone().add(V(3.7, 0.04, -4.2));
function lieDown(t, face) { place(littleLeo, BED_LEO.x, BED_LEO.y, BED_LEO.z, 0); pose(littleLeo, 'sleepIn', t, face); littleLeo.holder.rotation.set(-Math.PI / 2, 0, 0); }

// ---------------------------------------------------------------- light modes
const SKY = {
  day: scene.background,
  golden: gradientTex([[0, '#3a6fd0'], [0.5, '#8fb6ec'], [0.8, '#ffc59a'], [1, '#ffe3b8']]),
  dusk: gradientTex([[0, '#2a3f8f'], [0.45, '#7a5fae'], [0.78, '#f29a6b'], [1, '#ffd29a']]),
  warm: gradientTex([[0, '#d98a73'], [0.4, '#eaa283'], [0.75, '#f4bd92'], [1, '#f9d7b0']]),
  night: gradientTex([[0, '#070b1e'], [0.55, '#121a3a'], [0.85, '#1f2b55'], [1, '#2b3966']]),
};
let MODE = '';
function applyMode(m) {
  if (m === MODE) return; MODE = m;
  const set = (bg, fog, hc, hg, hi, sc, si, env, lampI, bs, bt, exp = 0.98) => {
    scene.background = SKY[bg]; scene.fog = fog ? new THREE.Fog(fog[0], fog[1], fog[2]) : null;
    hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = env;
    SPECIAL.Lamp.emissiveIntensity = lampI; bloom.strength = bs; bloom.threshold = bt; renderer.toneMappingExposure = exp;
  };
  if (m === 'day') set('day', [0xbfdffb, 150, 520], 0xcfe8ff, 0x8aa866, 1.5, 0xfff1dc, 3.4, 0.35, 0.6, 0.22, 1.7);
  if (m === 'golden') set('golden', [0xffd9b8, 140, 500], 0xffd9c0, 0x8a9a66, 1.35, 0xffc890, 3.1, 0.3, 0.8, 0.24, 1.5);
  if (m === 'room') set('day', null, 0xfff3e0, 0x8a7a66, 1.55, 0xfff1dc, 1.2, 0.45, 0.6, 0.2, 1.6, 1.0);
  if (m === 'studio') set('night', null, 0x9aa8d8, 0x3a3060, 1.05, 0xffffff, 0.2, 0.3, 0.6, 0.3, 1.2, 1.0);
  if (m === 'vhs') set('day', null, 0xfff0d8, 0x8a7a66, 1.7, 0xfff1dc, 1.0, 0.5, 0.6, 0.2, 1.6, 1.05);
  if (m === 'roomNight') set('night', null, 0x5a6aa8, 0x1a1a2a, 0.5, 0x9fb4ff, 0.12, 0.12, 4.0, 0.4, 0.95, 1.05);
  if (m === 'bedtime') set('night', null, 0x6a5a88, 0x2a1a1a, 0.55, 0x9fb4ff, 0.1, 0.12, 4.0, 0.35, 0.95, 1.08);
  for (const r of [booth, diner, house, vidRoom, bedroom]) r.userData.light.intensity = 0;
  if (m === 'studio') booth.userData.light.intensity = 60;
  if (m === 'room') { diner.userData.light.intensity = 10; house.userData.light.intensity = 26; }
  if (m === 'vhs') vidRoom.userData.light.intensity = 18;
  if (m === 'roomNight') house.userData.light.intensity = 18;
  bedLamp.intensity = m === 'bedtime' ? 28 : 0;
  grade.uniforms.sat.value = m === 'bedtime' ? 0.85 : m === 'vhs' ? 0.9 : 1.12;
  if (CINE) {   // warm sunset look (user reference): peach sky, warm haze, golden key, warm shadows
    const outdoor = m === 'day' || m === 'golden';
    if (outdoor) {
      scene.background = SKY.warm; scene.fog = new THREE.Fog(0xf0b98e, 45, 300);
      hemi.color.set(0xffc9a0); hemi.groundColor.set(0x8a5a40); hemi.intensity = 1.05;
      sun.color.set(0xffb470); sun.intensity = 3.3; scene.environmentIntensity = 0.28;
      renderer.toneMappingExposure = 1.02; bloom.strength = 0.32; bloom.threshold = 1.05;
    } else { hemi.intensity *= 0.75; sun.intensity *= 1.1; scene.environmentIntensity *= 0.8; bloom.strength += 0.08; bloom.threshold = Math.max(1.0, bloom.threshold - 0.35);
      hemi.color.lerp(new THREE.Color(0xffc9a0), 0.35); }
    rim.intensity = { day: 2.6, golden: 2.6, room: 1.3, studio: 2.0, vhs: 0, roomNight: 1.4, bedtime: 1.1 }[m] ?? 1.4;
    rim.color.set(outdoor ? 0xffd9a8 : m === 'bedtime' || m === 'roomNight' ? 0x9fb0ff : 0xffe2c0);
    grade.uniforms.sat.value *= m === 'vhs' ? 1 : 1.04; grade.uniforms.vig.value += m === 'vhs' ? 0 : 0.1;
  }
  grade.uniforms.vig.value = m === 'bedtime' ? 0.55 : m === 'vhs' ? 0.45 : 0.28;
}

// ---------------------------------------------------------------- overlays: corner counter, home-video frame, end card
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const cc = document.createElement('div'); cc.id = 'cc'; wrapEl.appendChild(cc);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#cc{position:absolute;right:4.5%;top:4.2%;min-width:calc(190*100vw/1080);padding:calc(10*100vw/1080) calc(26*100vw/1080);box-sizing:border-box;text-align:center;border-radius:calc(48*100vw/1080);background:#1C2133;border:calc(8*100vw/1080) solid #fff;font:900 calc(74*100vw/1080)/1 Cap,sans-serif;color:#fff;box-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.35);transform-origin:100% 0}
#cc .ring{position:absolute;inset:calc(-34*100vw/1080);border:calc(12*100vw/1080) solid #FFE23B;border-radius:50%}
#ov .vhs{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.10) 0 2px,transparent 2px 6px)}
#ov .rec{position:absolute;left:7%;top:6%;font:900 calc(60*100vw/1080)/1 Cap,sans-serif;color:#fff;-webkit-text-stroke:calc(4*100vw/1080) #111;paint-order:stroke fill}
#ov .rec i{display:inline-block;width:calc(44*100vw/1080);height:calc(44*100vw/1080);border-radius:50%;background:#ff2a2a;margin-right:calc(18*100vw/1080);vertical-align:middle}
#ov .stamp{position:absolute;left:7%;bottom:8%;font:900 calc(48*100vw/1080)/1.2 Cap,sans-serif;color:#fff;-webkit-text-stroke:calc(4*100vw/1080) #111;paint-order:stroke fill}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(12*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(0,0,0,.05),rgba(0,0,0,.7))}
#ov .flash{position:absolute;inset:0;background:#fff}
`; document.head.appendChild(css);
let ccLast = '';
function corner(t, show) {
  if (!show) { cc.style.display = 'none'; return; }
  const v = cornerVal(t), last = LEO_WORDS.filter(w => w.t <= t).pop(), since = last ? t - last.t : 9;
  const pop = 1 + 0.12 * Math.max(0, 1 - since / 0.12);
  const ringK = t >= WT('F2', 3) - 0.1 ? clamp01((t - (WT('F2', 3) - 0.1)) / 0.35) : 0;
  const big = 1 + 0.35 * ringK;
  cc.style.display = 'block'; cc.style.transform = `scale(${pop * big})`; cc.style.background = v <= 12 ? '#E5333D' : '#1C2133';
  const html = fmtN(v) + (ringK > 0 ? `<div class="ring" style="opacity:${ringK};transform:scale(${lerp(1.6, 1, ringK)})"></div>` : '');
  if (html !== ccLast) { cc.innerHTML = html; ccLast = html; }
}
function overlay(kind, t, lt) {
  if (kind === 'vhs') {
    const s = Math.floor(lt + 3) % 60, m = 12 + Math.floor((lt + 3) / 60);
    ov.innerHTML = `<div class="vhs"></div><div class="rec"><i style="opacity:${Math.floor(t * 2) % 2 ? 1 : 0.25}"></i>REC</div><div class="stamp">PLAY ▶<br>JUN 14 &nbsp;00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}</div>`;
  } else if (kind === 'flash') { ov.innerHTML = `<div class="flash" style="opacity:${clamp01(1 - lt / 0.25)}"></div>`; }
  else if (kind === 'end') {
    const k = clamp01(lt / 0.35), s = lerp(1.25, 1, k);
    ov.innerHTML = `<div class="shade" style="opacity:${k}"></div>
      <div class="t" style="top:16%;font-size:calc(70*100vw/1080);line-height:1.15;opacity:${k};transform:scale(${s})">What would <span style="color:#FFE23B">YOU</span> say<br>with your</div>
      <div class="t" style="top:29%;font-size:calc(124*100vw/1080);line-height:1.05;color:#FFE23B;opacity:${clamp01((lt - 0.35) / 0.3)};transform:scale(${lerp(1.3, 1, clamp01((lt - 0.35) / 0.3))})">LAST 3<br>WORDS?</div>
      <div class="t" style="top:83%;font-size:calc(56*100vw/1080);opacity:${clamp01((lt - 1.0) / 0.3)}">Comment them below</div>`;
  } else ov.innerHTML = '';
}

// ---------------------------------------------------------------- camera + shots
let focus = V(0, 0, 0), span = 24, subj = [], shake = 0, ovKind = '', ovT0 = 0, capOff = false, cornerOn = true;
function cam(pos, look, fov = 42) {
  const s = shake ? V(Math.sin(NOW * 53) * shake, Math.sin(NOW * 41 + 1) * shake * 0.7, Math.sin(NOW * 37 + 2) * shake * 0.5) : V(0, 0, 0);
  camera.position.copy(pos).add(s); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look.clone().add(s.multiplyScalar(0.5)));
}
const SHOTS = [];
const S = (t0, fn, md = 'day', meta = {}) => SHOTS.push({ t0, fn, mode: md, meta });
const sm = ease;
const P = (ch, p, rotY, clip, t, face) => { place(ch, p.x, p.y, p.z, rotY); pose(ch, clip, t, face); };
const headOf = ch => ch.head.getWorldPosition(new THREE.Vector3());
function crowdAt(clip, face, n = 44, opts = {}) {
  folk.forEach((f, i) => { if (i >= n) return; const m = CROWD[i]; if (!m) return; place(f, m.x, m.y, m.z, Math.PI + faceTo(V(0, 0, 0), V(-m.x * 0.25, 0, 0)) * 0 + Math.atan2(-m.x, -(m.z - SZ)) * 0.6 - Math.atan2(-m.x, -(m.z - SZ)) * 0 + 0);
    f.holder.rotation.y = Math.atan2(0 - m.x, SZ - m.z); const c = typeof clip === 'function' ? clip(i, f) : clip; pose(f, c, NOW + i * 0.37, typeof face === 'function' ? face(i, f) : face);
    if (opts.badges) badge(f, f.base - (opts.drop ? Math.floor(NOW * 2 + i) % 7 : 0), { s: 0.9 }); });
}
function family(seatedDad = true, opts = {}) {
  P(mom, FAM.mom, Math.PI, 'sit', NOW, opts.momFace || 'neutral');
  if (seatedDad) P(dad, FAM.dad, Math.PI, 'sit', NOW + 0.5, opts.dadFace || 'neutral');
  if (!opts.miaUp) P(mia, FAM.mia, Math.PI, 'sitKid', NOW + 1, opts.miaFace || 'neutral');
  if (opts.badges) { badge(mom, 6240); if (seatedDad) badge(dad, 3); badge(mia, opts.miaVal ?? 4310); }
}
function badgeCam(ch, lt, dur, o = {}) { camOn(ch, o.kind || 'medium', lt, dur, { up: o.up ?? 0.02, zoom: o.zoom ?? 1.15, yaw: o.yaw ?? 18, push: o.push ?? 0.9, low: o.low }); }

// ===== HOOK: the rule (0 – 4.1) =====
const WOMAN = V(-4, 0.04, 22);
S(0, (lt, t) => {   // a woman mid-sentence; her number ticks with every word
  P(woman, WOMAN, -1.25, 'nod', t, mouth(woman, true));
  const n = ticking(4218, lt, 3.2); badge(woman, n, { pop: sinceTick(lt, 3.2) });
  badgeCam(woman, lt, 2.2, { yaw: 26, zoom: 1.2 });
  focus = WOMAN.clone(); span = 12;
});
S(2.1, (lt, t) => {   // high wide: everyone in the square has a number
  folk.forEach((f, i) => { if (i >= 30) return; const a = i * 2.4, r = 6 + (i % 6) * 4.2, p = V(Math.sin(a) * r, 0.04, Math.cos(a) * r + 6); place(f, p.x, p.y, p.z, a + Math.PI + range(-0.6, 0.6) * 0); pose(f, i % 3 ? 'idle' : 'nod', t + i * 0.3, i % 3 ? 'neutral' : mouth(f, true)); badge(f, f.base - (i % 3 ? 0 : Math.floor(lt * 3)), { s: 1.35 }); });
  cam(vlerp(V(4, 30, 46), V(3, 26, 40), sm(lt / 2.0)), V(0, 2, 8), 50);
  focus = V(0, 0, 8); span = 34;
});
// ===== "Every word comes off the number over your head." =====
S(L.R2 - 0.05, (lt, t) => {
  const p = V(-6, 0.04, 18); P(folk[5], p, 0.3, 'shrug', lt * 0.8, mouth(folk[5], lt < 1.6));
  const n = ticking(3120, lt, 4); badge(folk[5], n, { pop: sinceTick(lt, 4) });
  badgeCam(folk[5], lt, 2.2, { yaw: -18, zoom: 1.05, push: 0.82 });
  focus = p.clone(); span = 10;
});
// ===== weddings take two words =====
S(L.R3 - 0.05, (lt, t) => {
  const a = ARCH.clone(), bp = a.clone().add(V(-1.6, 0.04, 1.4)), gp = a.clone().add(V(1.6, 0.04, 1.4)); arch.visible = true;
  const ido = WT('R3', 5), same = WT('R3', 7);
  P(bride, bp, 1.2, 'groom', t, t > ido - 0.05 && t < ido + 0.45 ? 'talk' : 'smile'); P(groom, gp, -1.2, 'groom', t, t > same - 0.05 && t < same + 0.4 ? 'talk' : 'smile');
  badge(bride, t < ido ? 2803 : t < ido + 0.25 ? 2802 : 2801, { pop: t - ido }); badge(groom, t < same ? 1950 : 1949, { pop: t - same });
  const c = a.clone().add(V(-3.0, 5.6, 18.5)); cam(vlerp(c, c.clone().add(V(1.0, -0.2, -1.8)), sm(lt / 3)), a.clone().add(V(0, 5.2, 1)), 42);
  focus = a.clone(); span = 12; subj = [headOf(bride), headOf(groom)];
});
// ===== the DJ with cards =====
S(L.R4 - 0.05, (lt, t) => {
  P(dj, DJ_P, 0, 'card', t, 'grin'); show(djCard); djCard.userData.plane.material.map = DJ_CARDS[lt < 2.4 ? 0 : 1]; badge(dj, 0, { red: true });
  cam(vlerp(RB.clone().add(V(-4.5, 6.4, 11)), RB.clone().add(V(-3.6, 6.2, 9.4)), sm(lt / 2.6)), DJ_P.clone().add(V(0, 5.6, 0)), 44);
  focus = DJ_P.clone(); span = 12; subj = [headOf(dj)];
}, 'studio');
S(WT('R4', 9) - 0.1, (lt, t) => {   // "He still does the morning show. With cards." — close on the card
  P(dj, DJ_P, 0, 'card', t, 'grin'); show(djCard); djCard.userData.plane.material.map = DJ_CARDS[lt < 1.4 ? 1 : 2]; badge(dj, 0, { red: true });
  badgeCam(dj, lt, 2.8, { yaw: 14, zoom: 1.35, up: -0.05 });
  focus = DJ_P.clone(); span = 10;
}, 'studio');
// ===== Grandpa Ray reads the whole menu =====
S(L.R5 - 0.05, (lt, t) => {
  P(ray, RAY_P, 0, 'menu', t, 'laugh'); show(menu); const n = ticking(9000, lt, 2.5); badge(ray, n, { gold: true, pop: sinceTick(lt, 2.5) });
  badgeCam(ray, lt, 3.0, { yaw: 12, zoom: 1.35, push: 0.88, up: 0.04 });
  focus = DN.clone(); span = 12;
}, 'room');
S(WT('R5', 7) - 0.1, (lt, t) => {   // "Now he reads the whole menu out loud" — Ray close, number racing down
  P(ray, RAY_P, 0, 'menu', t, mouth(ray, true, 'laugh')); show(menu); const n = ticking(8968, lt, 6); badge(ray, n, { gold: true, pop: sinceTick(lt, 6) });
  badgeCam(ray, lt, 2.2, { yaw: -14, zoom: 1.0, up: 0.06 }); waiter.holder.visible = false;
  focus = RAY_P.clone(); span = 10;
}, 'room');
S(WT('R5', 15) - 0.1, (lt, t) => {   // "just because he can" — the bored waiter
  P(waiter, WAITER_P, -1.0, 'crossed', t, 'bored'); P(ray, RAY_P, 0, 'menu', t, mouth(ray, true, 'laugh')); show(menu); badge(waiter, 640);
  camOn(waiter, 'medium', lt, 1.6, { yaw: 10, zoom: 1.0, up: 0.0 });
  focus = WAITER_P.clone(); span = 10;
}, 'room');
// ===== staring contests =====
const STA = STARE.clone().add(V(0, 0.04, -2.4)), STB = STARE.clone().add(V(0, 0.04, 2.4));
S(L.R6 - 0.05, (lt, t) => {
  crate.visible = true;
  P(kidA, STA, 0, 'stare', t, 'stare'); P(kidB, STB, Math.PI, 'stare', t + 1, 'stare'); badge(kidA, 5320); badge(kidB, 5318);
  const c = STARE.clone().add(V(15, 5.4, 0)); cam(vlerp(c, c.clone().add(V(-1.6, 0.2, 0)), sm(lt / 1.2)), STARE.clone().add(V(0, 4.4, 0)), 42);
  focus = STARE.clone(); span = 10; subj = [headOf(kidA), headOf(kidB)];
});
S(L.R6 + 1.2, (lt, t) => {
  crate.visible = true;
  P(kidA, STA, 0, 'stare', t, 'stare'); P(kidB, STB, Math.PI, 'stare', t + 1, 'stare');
  const h = headOf(kidB); cam(vlerp(h.clone().add(V(3.6, 0.3, -7.0)), h.clone().add(V(3.2, 0.3, -6.2)), sm(lt / 1.2)), h.clone().add(V(0, -0.5, 0)), 38);
  focus = STARE.clone(); span = 10;
});
// ===== a parade for a baby's first word =====
S(L.R7 - 0.05, (lt, t) => {
  floatG.visible = true; floatG.updateMatrixWorld(true);
  const bp = floatG.localToWorld(V(-1.0, 2.9, 0.4)); P(baby, bp, -0.2, 'cheer', t, 'laugh'); badge(baby, 9999, { gold: true, s: 1.8 });
  crowdAt((i) => i % 2 ? 'cheer' : 'clap', i => i % 3 ? 'laugh' : 'grin', 18);
  folk.forEach((f, i) => { if (i < 18) { const a = Math.PI * 0.55 + i * 0.1, r = 9 + (i % 3) * 2.2; const p = V(FLOAT.x + Math.sin(a) * r, 0.04, FLOAT.z + Math.cos(a) * r); place(f, p.x, p.y, p.z, faceTo(p, FLOAT)); } });
  const c = FLOAT.clone().add(V(-2, 7.5, 15)); cam(vlerp(c, c.clone().add(V(0.4, -0.6, -2.6)), sm(lt / 3.3)), FLOAT.clone().add(V(-0.6, 5.0, 0)), 46);
  focus = FLOAT.clone(); span = 18; subj = [headOf(baby)];
}, 'day');

// ===== Me? I'm Leo. (exception) =====
const LEO_SQ = V(-10, 0.04, 6);
S(L.E1 - 0.12, (lt, t) => {
  P(leo, LEO_SQ, 0.2, lt < 1.3 ? 'idle' : 'shrug', lt < 1.3 ? t : (lt - 1.3), lt < 1.3 ? 'smile' : 'empty');
  badge(leo, 12, { red: true, pop: lt - 0.6 });
  badgeCam(leo, lt, 2.8, { yaw: 12, zoom: 1.0, push: 0.85 });
  focus = LEO_SQ.clone(); span = 10;
});
// "I talked so much as a baby..." — Mom on the couch with the remote, looking at the TV
S(L.E2 - 0.08, (lt, t) => {
  const mp = COUCH.clone().add(V(-1.6, 0.04, 0.2)); P(mom, mp, 0, 'sit', t, 'smile'); badge(mom, 6240);
  const lp = COUCH.clone().add(V(1.6, 0.04, 0.2)); P(leo, lp, 0, 'sitKid', t, 'empty'); badge(leo, 12, { red: true });
  cam(vlerp(H0.clone().add(V(-6.5, 6.2, 4.5)), H0.clone().add(V(-6.3, 6.0, 3.6)), sm(lt / 4.4)), H0.clone().add(V(-6, 4.0, -6.5)), 48);
  focus = COUCH.clone(); span = 12; subj = [headOf(mom), headOf(leo)];
}, 'room');
// home video: baby Leo describing a sandwich, his number falling like a slot machine
S(L.E3 - 0.08, (lt, t) => {
  P(baby, BABY_P, 0, 'sitBaby', t, mouth(baby, true, 'laugh')); show(sandwich, 1);
  const n = Math.floor(lerp(10000, 600, clamp01(lt / 4.2))); badge(baby, n, { s: 1.5, dy: 2.4 });
  camOn(baby, 'medium', lt, 4.2, { yaw: 14, zoom: 1.25, up: 0.05, push: 0.85 });
  focus = VID.clone(); span = 10; ovKind = 'vhs'; ovT0 = L.E3; subj = [headOf(baby)];
}, 'vhs');
// ===== the plants: hand signs =====
const LEO_YARD = V(-12, 0.04, 14);
S(L.P1 - 0.08, (lt, t) => {
  P(leo, LEO_YARD, 0.25, lt < 1.6 ? 'sign1' : 'sign3', t, 'determined'); badge(leo, 12, { red: true });
  badgeCam(leo, lt, 3.4, { yaw: 22, zoom: 1.2, push: 0.9 });
  focus = LEO_YARD.clone(); span = 10;
});
S(L.P2 - 0.08, (lt, t) => {   // Mia copies him
  const mp = LEO_YARD.clone().add(V(3.4, 0, 0.6));
  P(leo, LEO_YARD, 0.9, 'sign2', t, 'smile'); P(mia, mp, -2.0, 'sign2', t + 0.25, 'grin'); badge(mia, 4310); badge(leo, 12, { red: true });
  const c = LEO_YARD.clone().add(V(1.7, 5.2, 12.5)); cam(vlerp(c, c.clone().add(V(0, -0.2, -1.2)), sm(lt / 2)), LEO_YARD.clone().add(V(1.7, 3.4, 0.3)), 42);
  focus = LEO_YARD.clone(); span = 10; subj = [headOf(leo), headOf(mia)];
});
S(L.P3 - 0.08, (lt, t) => {   // "This is our favorite. Two taps on the chest." — to camera
  const tap0 = WT('P3', 4) - 0.1;
  P(leo, LEO_YARD, 0.15, lt < tap0 - L.P3 + 0.08 ? 'idle' : 'tapChest', lt < tap0 - L.P3 + 0.08 ? t : t - tap0, 'smile'); badge(leo, 12, { red: true });
  camOn(leo, 'medium', lt, 3.6, { yaw: 4, zoom: 1.15, push: 0.85, up: 0.0 });
  focus = LEO_YARD.clone(); span = 10;
});
// ===== Dad never talks =====
S(L.P4 - 0.08, (lt, t) => {   // the dinner table, Dad in the middle
  P(dad, SEAT.dad, 0, 'sitEat', t, 'neutral'); P(mom, SEAT.mom, Math.PI / 2, 'sitTalk', t, mouth(mom, true)); P(leo, SEAT.leo, -Math.PI / 2, 'sitEatKid', t + 0.4, 'neutral'); P(mia, SEAT.mia, 0, 'sitEatKid', t + 0.9, 'smile');
  badge(dad, 3, { red: true }); badge(mom, ticking(6240, lt, 3)); badge(mia, 4310); badge(leo, 12, { red: true });
  const c = TBL.clone().add(V(1.5, 8.4, 14.5)); cam(vlerp(c, c.clone().add(V(-0.6, -0.6, -2.0)), sm(lt / 2.6)), TBL.clone().add(V(0, 4.0, -1.0)), 46);
  focus = TBL.clone(); span = 14; subj = [headOf(dad)];
}, 'room');
S(WT('P4', 4) - 0.1, (lt, t) => {   // push in on Dad's 3
  P(dad, SEAT.dad, 0, 'sitEat', t, 'neutral'); badge(dad, 3, { red: true, pop: lt - 0.1 });
  P(mia, SEAT.mia, 0, 'sitEatKid', t + 0.9, 'smile'); badge(mia, 4310);
  badgeCam(dad, lt, 1.6, { yaw: 16, zoom: 1.0, push: 0.8 });
  focus = SEAT.dad.clone(); span = 10;
}, 'room');
S(L.P5 - 0.08, (lt, t) => {   // saving them my whole life
  P(dad, SEAT.dad, 0, 'sitEat', t, 'sad'); badge(dad, 3, { red: true });
  P(leo, SEAT.leo, -Math.PI / 2, 'sitEatKid', t, 'neutral');
  camOn(dad, 'medium', lt, 3.4, { yaw: -22, zoom: 1.15, push: 0.85, up: 0.0 });
  focus = SEAT.dad.clone(); span = 10;
}, 'room');
S(L.P6 - 0.08, (lt, t) => {   // Leo: "I used to think he just didn't have anything to say to me."
  P(leo, SEAT.leo, -Math.PI / 2, 'sitSad', t, 'sad'); badge(leo, 12, { red: true });
  P(dad, SEAT.dad, 0, 'sitEat', t, 'neutral');
  camOn(leo, 'medium', lt, 3.2, { yaw: 28, zoom: 1.15, push: 0.85, up: 0.0 });
  focus = SEAT.leo.clone(); span = 10;
}, 'room');

// ===== Speech Day =====
S(L.I1 - 0.25, (lt, t) => {   // the poster
  poster.updateMatrixWorld(true); const pc = poster.localToWorld(V(0, 4.2, 0.2)); const n = V(0, 0, 1).applyQuaternion(poster.quaternion);
  cam(vlerp(pc.clone().addScaledVector(n, 13).add(V(0, -0.5, 0)), pc.clone().addScaledVector(n, 8.5), sm(lt / 2.0)), pc, 42);
  focus = POSTER.clone(); span = 10; ovKind = 'flash'; ovT0 = L.I1 - 0.25;
});
S(L.I2 - 0.08, (lt, t) => {   // the stage and the prize banner, people gathering
  crowdAt((i) => i % 4 ? 'idle' : 'lookUp', 'neutral', 30, { badges: false });
  cam(vlerp(V(14, 9, 30), V(11, 8.5, 24), sm(lt / 2.6)), V(0, 7, SZ), 46);
  focus = V(0, 0, 2); span = 26;
});
S(WT('I2', 12) - 0.12, (lt, t) => {   // "The best speech wins four hundred words." — banner close
  cam(vlerp(V(-2, 7.0, SZ + 13), V(-1.4, 7.6, SZ + 10.5), sm(lt / 2.4)), V(0, 7.4, SZ - 5), 44);
  focus = V(0, 0, SZ); span = 14;
});
S(L.I3 - 0.08, (lt, t) => {   // Leo signs up
  const lp = SIGNUP.clone().add(V(-0.8, 0.04, 2.4)); P(leo, lp, Math.PI + 0.5, 'write', t, 'determined'); badge(leo, 12, { red: true });
  signDesk.updateMatrixWorld(true);
  cam(vlerp(SIGNUP.clone().add(V(-6.5, 6.5, -5)), SIGNUP.clone().add(V(-5.4, 6.2, -4.2)), sm(lt / 1.4)), lp.clone().add(V(0.5, 3.6, -0.8)), 44);
  focus = SIGNUP.clone(); span = 10; subj = [headOf(leo)];
});
S(WT('I3', 3) - 0.08, (lt, t) => {   // "Everyone laughed."
  crowdAt((i) => i % 3 === 0 ? 'rexPoint' : i % 3 === 1 ? 'rexLaugh' : 'raiseLaugh', 'laugh', 24);
  folk.forEach((f, i) => { if (i < 24) { const m = CROWD[i]; f.holder.rotation.y = faceTo(m, SIGNUP); } });
  cam(vlerp(SIGNUP.clone().add(V(4, 6, 6)), SIGNUP.clone().add(V(5, 6.2, 7.2)), sm(lt / 1.4)), V(-6, 4.5, 8), 50);
  focus = V(-6, 0, 8); span = 18; shake = 0.04;
});
S(WT('I3', 6) - 0.1, (lt, t) => {   // "Twelve words isn't a speech. It's a sentence." — Brad
  const bp = SIGNUP.clone().add(V(4.5, 0.04, 4.2)); P(brad, bp, faceTo(bp, SIGNUP), 'rexLaugh', t, 'laugh'); badge(brad, 52640, { gold: true });
  camOn(brad, 'medium', lt, 2.6, { yaw: 18, zoom: 1.1, push: 0.85 });
  focus = bp.clone(); span = 10;
});
// ===== Brad's nine-minute boat speech =====
S(L.X1 - 0.08, (lt, t) => {
  P(brad, BRAD_POD, 0, 'podium', t, mouth(brad, true, 'smirk')); badge(brad, ticking(52640, lt, 9), { gold: true });
  const bh = headOf(brad); cam(vlerp(bh.clone().add(V(1.6, 1.6, 9.5)), bh.clone().add(V(1.4, 1.4, 8.0)), sm(lt / 1.6)), bh.clone().add(V(0, 0.2, 0)), 40);
  focus = BRAD_POD.clone(); span = 12;
});
S(WT('X1', 3) - 0.1, (lt, t) => {   // "Nine minutes about his boat." — time-lapse feel: the number races
  P(brad, BRAD_POD, 0, 'podium', t * 2, mouth(brad, true, 'smirk', t * 2)); badge(brad, ticking(52600, lt, 220), { gold: true });
  crowdAt((i) => i % 2 ? 'yawn' : 'idle', 'bored', 20);
  cam(vlerp(V(9, 7, 16), V(7, 7, 12), sm(lt / 1.6)), V(0, 6, SZ + 2), 48);
  focus = V(0, 0, 0); span = 22;
});
S(WT('X1', 8) - 0.1, (lt, t) => {   // "Three people fell asleep." — three dozers in the front row
  crowdAt('idle', 'bored', 24);
  const SL = [V(-1.5, 0.04, 4.2), V(2.0, 0.04, 4.0), V(5.4, 0.04, 4.4)];
  [0, 1, 2].forEach(k => { const f = folk[k]; place(f, SL[k].x, SL[k].y, SL[k].z, Math.PI); pose(f, 'doze', t + k * 0.7, 'sleep'); f.keep = true; });
  for (let i = 3; i < 24; i++) { const m = CROWD[i]; if (m.z < 7.5) folk[i].holder.visible = false; }
  cam(vlerp(V(2.0, 5.6, -5.5), V(2.0, 5.4, -4.6), sm(lt / 1.8)), V(2.0, 4.3, 4.2), 50);
  focus = V(2, 0, 4); span = 12; subj = [];
});
// ===== my turn =====
S(L.X2 - 0.08, (lt, t) => {   // the crowd from behind Leo
  P(leo, LEO_POD, 0, 'podiumGrip', t, 'scared'); badge(leo, 12, { red: true }); family(true, { badges: false });
  crowdAt('idle', 'neutral', 44);
  cam(vlerp(V(4.2, 9.4, SZ + 0.4), V(3.8, 9.2, SZ + 1.2), sm(lt / 2.4)), V(-1, 3.4, 12), 50);
  focus = V(0, 0, 6); span = 26; subj = [];
}, 'day', { back: true });
S(WT('X2', 9) - 0.1, (lt, t) => {   // "My number said twelve."
  P(leo, LEO_POD, 0, 'podiumGrip', t, 'scared'); badge(leo, 12, { red: true, pop: lt - 0.2 });
  badgeCam(leo, lt, 1.4, { yaw: -10, zoom: 1.0, push: 0.85, up: 0.06 });
  focus = LEO_POD.clone(); span = 10;
});
S(L.X3 - 0.08, (lt, t) => {   // "I counted every single one." — a breath
  P(leo, LEO_POD, 0, 'podiumGrip', t, 'breath'); badge(leo, 12, { red: true });
  camOn(leo, 'close', lt, 1.6, { yaw: 8, zoom: 1.2, push: 0.92, up: -0.05 });
  focus = LEO_POD.clone(); span = 10;
});
// ===== the twelve words (one cut every two words) =====
const C1W = WORDS.filter(w => w.line === 'C1');
const leoTwelve = t => 12 - C1W.filter(w => w.t <= t).length;
const C1SHOT = [
  (lt, t) => { P(leo, LEO_POD, 0, 'podiumGrip', t, 'determined'); badgeCam(leo, lt, 2, { yaw: 10, zoom: 1.0, push: 0.9, up: 0.06 }); },
  (lt, t) => { family(true, { dadFace: 'curious', badges: true }); crowdAt('idle', 'curious', 20); camOn(dad, 'medium', lt, 2, { yaw: -18, zoom: 1.3 }); },
  (lt, t) => { P(leo, LEO_POD, 0, 'podiumGrip', t, 'determined'); badgeCam(leo, lt, 2, { yaw: -20, zoom: 0.95, push: 0.88, up: 0.06 }); },
  (lt, t) => { crowdAt('idle', i => i % 2 ? 'curious' : 'neutral', 44); family(true); cam(vlerp(V(7, 9, SZ + 7), V(6.4, 8.7, SZ + 8), sm(lt / 2)), V(-1, 3.6, 10), 50); },
  (lt, t) => { P(leo, LEO_POD, 0, 'podiumGrip', t, 'breath'); badgeCam(leo, lt, 2, { yaw: 6, zoom: 0.9, push: 0.85, up: 0.06 }); },
  (lt, t) => { family(true, { miaFace: 'hopeful' }); camOn(mia, 'medium', lt, 2, { yaw: 15, zoom: 1.5, up: 0.0 }); },
];
const pairs = [0, 2, 4, 6, 8, 10].map(i => C1W[i].t - 0.12);
pairs.forEach((t0, k) => S(t0, (lt, t) => {
  C1SHOT[k](lt, t);
  const v = leoTwelve(t), lw = C1W.filter(w => w.t <= t).pop();
  if (leo.holder.visible) badge(leo, v, { red: true, pop: lw ? t - lw.t : 9, shake: v <= 3 ? 1 : 0 });
  focus = V(0, 0, SZ + 6); span = 16;
}));
// "Zero."
S(L.C2 - 0.15, (lt, t) => {
  P(leo, LEO_POD, 0, 'podiumGrip', t, 'determined'); badge(leo, 0, { red: true, pop: lt - 0.1, s: 1.15 });
  badgeCam(leo, lt, 1.6, { yaw: 0, zoom: 0.85, push: 0.92, up: -0.06 });
  focus = LEO_POD.clone(); span = 10; ovKind = 'flash'; ovT0 = L.C2 - 0.15;
});
// ===== and then I signed =====
S(L.C3 - 0.08, (lt, t) => {
  P(leo, LEO_POD.clone().add(V(0, 0, 0)), 0, lt < 2 ? 'sign1' : 'sign4', t, 'determined'); badge(leo, 0, { red: true });
  family(true, { badges: false }); crowdAt('idle', 'curious', 44);
  cam(vlerp(V(6, 10.5, 9), V(5, 10, 6), sm(lt / 2.4)), V(0, 6.2, SZ + 1), 44);
  focus = V(0, 0, SZ + 4); span = 18; subj = [headOf(leo)];
});
S(WT('C3', 5) - 0.1, (lt, t) => {
  P(leo, LEO_POD, 0, lt < 1.3 ? 'sign2' : 'sign3', t, 'determined'); badge(leo, 0, { red: true });
  camOn(leo, 'medium', lt, 2.6, { yaw: 10, zoom: 1.3, push: 0.9, up: 0.0 });
  focus = LEO_POD.clone(); span = 10;
});
// ===== Mia stands on her chair and says it out loud =====
S(L.C4 - 0.08, (lt, t) => {
  family(true, { miaUp: true, badges: false }); P(mia, FAM.mia.clone().add(V(0, 2.15, 0)), Math.PI, 'standOnChair', t, mouth(mia, true, 'yell'));
  badge(mia, ticking(4310, lt, 3.4), { pop: sinceTick(lt, 3.4) }); crowdAt('idle', 'awe', 30);
  folk.forEach((f, i) => { if (i < 30) f.holder.rotation.y = faceTo(CROWD[i], FAM.mia); });
  camOn(mia, 'medium', lt, 3.0, { yaw: 22, zoom: 1.5, up: 0.05, push: 0.85 });
  focus = FAM.mia.clone(); span = 12;
});
S(WT('C4', 12) - 0.1, (lt, t) => {   // "She spent three hundred of her own words that day."
  family(true, { miaUp: true, badges: false }); P(mia, FAM.mia.clone().add(V(0, 2.15, 0)), Math.PI, 'standOnChair', t, mouth(mia, true, 'yell'));
  badge(mia, ticking(4290, lt, 28), { pop: sinceTick(lt, 28) }); crowdAt('idle', 'awe', 44);
  folk.forEach((f, i) => { if (i < 44) f.holder.rotation.y = faceTo(CROWD[i], FAM.mia); });
  cam(vlerp(V(5, 10, -5), V(4.4, 9.6, -4), sm(lt / 2.6)), FAM.mia.clone().add(V(0, 4.5, 2)), 48);
  focus = FAM.mia.clone(); span = 18; subj = [headOf(mia)];
});
// ===== one hand. then ten. then the whole square. =====
S(L.C5 - 0.08, (lt, t) => {   // one hand
  crowdAt((i) => i === 7 ? 'handUp' : 'idle', (i) => i === 7 ? 'hopeful' : 'awe', 44);
  camOn(folk[7], 'medium', lt, 1.5, { yaw: 20, zoom: 1.5, push: 0.9, up: 0.1 });
  focus = CROWD[7].clone(); span = 12;
});
S(WT('C5', 8) - 0.1, (lt, t) => {   // ten
  crowdAt((i) => i < 12 && i % 1 === 0 && [1, 3, 5, 7, 9, 11, 14, 16, 18, 20].includes(i) ? 'handUp' : 'idle', 'hopeful', 44);
  cam(vlerp(V(-6, 7, -2), V(-5, 7.4, -1), sm(lt / 1.2)), V(0, 4, 12), 50);
  focus = V(0, 0, 10); span = 22; subj = [];
}, 'day', { back: true });
S(WT('C5', 10) - 0.1, (lt, t) => {   // the whole square, from the stage
  P(leo, LEO_POD, 0, 'podiumGrip', t, 'awe'); family(true, { badges: false });
  crowdAt('handUp', 'hopeful', 44);
  cam(vlerp(V(5.5, 11.5, SZ + 1.5), V(5.0, 12.5, SZ + 2.0), sm(lt / 2.0)), V(-1, 3.0, 12), 54);
  focus = V(0, 0, 8); span = 28;
}, 'day', { back: true });
// "Two taps on the chest."
S(L.C6 - 0.08, (lt, t) => {
  crowdAt((i) => 'raiseTap', 'smile', 44); family(true, { momFace: 'crysmile' });
  cam(vlerp(V(9, 10.5, SZ + 6), V(8.4, 10.1, SZ + 7), sm(lt / 1.4)), V(-2, 4.0, 8), 50);
  focus = V(0, 0, 10); span = 24;
});
S(WT('C6', 3) - 0.1, (lt, t) => {   // Leo taps back, tearing up
  P(leo, LEO_POD, 0, 'tapChest', lt, 'crysmile'); badge(leo, 0, { red: true });
  camOn(leo, 'close', lt, 1.8, { yaw: 8, zoom: 1.4, push: 0.88, up: -0.02 });
  focus = LEO_POD.clone(); span = 10;
});
// ===== Dad stood up =====
const DAD_UP = FAM.dad.clone();
S(L.C7 - 0.08, (lt, t) => {
  family(false, { momFace: 'crysmile', miaFace: 'awe' }); crowdAt('idle', 'awe', 44);
  P(dad, DAD_UP, Math.PI, 'standUp', lt * 0.9, 'neutral'); badge(dad, 3, { red: true });
  folk.forEach((f, i) => { if (i < 44) f.holder.rotation.y = faceTo(CROWD[i], DAD_UP); });
  camOn(dad, 'full', lt, 1.4, { yaw: -12, zoom: 1.1, push: 0.9 });
  focus = DAD_UP.clone(); span = 14;
});
S(WT('C7', 4) - 0.1, (lt, t) => {   // "Everybody went quiet."
  family(false); P(dad, DAD_UP, Math.PI, 'idle', t, 'neutral'); crowdAt('idle', 'awe', 44);
  folk.forEach((f, i) => { if (i < 44) f.holder.rotation.y = faceTo(CROWD[i], DAD_UP); });
  cam(vlerp(V(10, 11, SZ + 7), V(9.2, 10.6, SZ + 8), sm(lt / 1.8)), V(-2, 3.5, 3), 48);
  focus = V(0, 0, 8); span = 24; subj = [headOf(dad)];
});
S(WT('C7', 7) - 0.1, (lt, t) => {   // "His number said three."
  family(false); P(dad, DAD_UP, Math.PI, 'idle', t, 'neutral'); badge(dad, 3, { red: true, pop: lt - 0.3, s: 1.1 });
  badgeCam(dad, lt, 1.8, { yaw: 12, zoom: 1.0, push: 0.82 });
  focus = DAD_UP.clone(); span = 10;
});
// ===== "Proud of you." =====
S(L.D0 - 0.15, (lt, t) => {
  const DW = WORDS.filter(w => w.line === 'D0'), n = DW.filter(w => w.t <= t).length, lw = DW.filter(w => w.t <= t).pop();
  family(false); P(dad, DAD_UP, Math.PI, 'nod', t, n > 0 && n < 3 ? 'talk' : n >= 3 ? 'proud' : 'neutral');
  badge(dad, 3 - n, { red: true, pop: lw ? t - lw.t : 9 });
  badgeCam(dad, lt, 2.4, { yaw: -8, zoom: 0.92, push: 0.88 });
  focus = DAD_UP.clone(); span = 10; capOff = lt > 1.6;
});
S(LE.D0 + 0.5, (lt, t) => {   // Leo on stage, crying-smiling
  P(leo, LEO_POD, 0, 'tapLoop', t, 'crysmile'); badge(leo, 0, { red: true });
  camOn(leo, 'close', lt, 2.0, { yaw: -6, zoom: 1.2, push: 0.9, up: -0.05 });
  focus = LEO_POD.clone(); span = 10; capOff = true;
});
S(LE.D0 + 1.7, (lt, t) => {   // wide, golden: the whole square still tapping
  applyMode('golden'); P(leo, LEO_POD, 0, 'tapLoop', t, 'crysmile'); family(false, { momFace: 'crysmile', miaFace: 'grin' }); P(dad, DAD_UP, Math.PI, 'tapLoop', t, 'proud');
  crowdAt('raiseTap', 'smile', 44);
  cam(vlerp(V(18, 14, 34), V(16, 15, 31), sm(lt / 2)), V(0, 4, -2), 48);
  focus = V(0, 0, 4); span = 28; capOff = true;
}, 'golden');

// ===== That night, Mom told me where Dad's words went. =====
S(L.B1 - 0.15, (lt, t) => {
  const mp = COUCH.clone().add(V(-1.6, 0.04, 0.2)), lp = COUCH.clone().add(V(1.6, 0.04, 0.2));
  P(mom, mp, 0.35, 'sitTalk', t, mouth(mom, true)); P(leo, lp, -0.35, 'sitKid', t, 'curious');
  badge(mom, ticking(6190, lt, 3), { pop: sinceTick(lt, 3) }); badge(leo, 0, { red: true });
  cam(vlerp(H0.clone().add(V(-5.6, 6.0, 4.0)), H0.clone().add(V(-5.8, 5.8, 3.0)), sm(lt / 2.6)), H0.clone().add(V(-6, 4.0, -6.5)), 46);
  focus = COUCH.clone(); span = 12; subj = [headOf(mom), headOf(leo)];
}, 'roomNight');
// flashback: Dad reading bedtime stories, his number falling night after night
const BED_NIGHTS = [[B => 8140], [B => 6020], [B => 3870], [B => 1210]];
S(L.B2 - 0.08, (lt, t) => {
  P(dad, BED_DAD, -Math.PI / 2, 'sitRead', t, mouth(dad, true, 'smile')); show(book);
  lieDown(t, lt < 1.6 ? 'smile' : 'sleep');
  badge(dad, ticking(8140, lt, 3.0), { pop: sinceTick(lt, 3.0) });
  cam(vlerp(BR.clone().add(V(-3.2, 7.6, 7.0)), BR.clone().add(V(-2.6, 7.2, 5.8)), sm(lt / 3)), BR.clone().add(V(1.6, 3.8, -4.0)), 46);
  focus = BR.clone(); span = 12; subj = [headOf(dad), headOf(littleLeo)];
}, 'bedtime');
S(WT('B2', 4) - 0.1, (lt, t) => {   // another night, another story (lower number)
  P(dad, BED_DAD, -Math.PI / 2, 'sitRead', t, mouth(dad, true, 'smile')); show(book);
  lieDown(t, 'sleep');
  badge(dad, ticking(4630, lt, 4.0), { pop: sinceTick(lt, 4.0) });
  badgeCam(dad, lt, 1.8, { yaw: 30, zoom: 1.05, push: 0.85, low: true, up: 0.06 });
  focus = BR.clone(); span = 10;
}, 'bedtime');
S(L.B3 - 0.08, (lt, t) => {   // "Almost nine thousand words." — the number runs down to 3
  P(dad, BED_DAD, -Math.PI / 2, 'sitRead', t, mouth(dad, lt < 1.7, 'proud')); show(book);
  lieDown(t, 'sleep');
  const v = Math.max(3, Math.floor(lerp(1210, 3, clamp01(lt / 1.6)))); badge(dad, v, { red: v <= 12, pop: v === 3 ? lt - 1.6 : 9 });
  badgeCam(dad, lt, 2.6, { yaw: -24, zoom: 1.0, push: 0.85, low: true, up: 0.06 });
  focus = BR.clone(); span = 10;
}, 'bedtime');
S(WT('B3', 4) - 0.1, (lt, t) => {   // "All of them for me." — Dad tucks the book away, little Leo asleep
  P(dad, BED_DAD, -Math.PI / 2, 'sit', t, 'proud'); badge(dad, 3, { red: true });
  lieDown(t, 'sleep');
  cam(vlerp(BR.clone().add(V(0.6, 8.2, 2.2)), BR.clone().add(V(0.5, 7.6, 1.2)), sm(lt / 1.8)), BR.clone().add(V(0.6, 2.8, -4.6)), 44);
  focus = BR.clone(); span = 10;
}, 'bedtime');

// ===== the reveal: the corner number =====
const LEO_END = V(-3, STAGE_Y + 0.02, SZ + 3.0);
S(L.F1 - 0.1, (lt, t) => {   // Leo speaks to camera on the empty stage at golden hour; his number = the corner number
  P(leo, LEO_END, 0.1, 'nod', t, mouth(leo, true, 'smile')); badge(leo, cornerVal(t), { pop: 9 });
  badgeCam(leo, lt, 2.8, { yaw: 6, zoom: 1.05, push: 0.88 });
  focus = LEO_END.clone(); span = 10;
}, 'golden');
S(L.F2 - 0.1, (lt, t) => {
  P(leo, LEO_END, 0.1, 'shrug', lt * 0.7, 'smile'); const v = cornerVal(t); badge(leo, v, { red: v <= 12 });
  badgeCam(leo, lt, 2.4, { yaw: -14, zoom: 0.95, push: 0.85, up: -0.04 });
  focus = LEO_END.clone(); span = 10;
}, 'golden');
S(L.F3 - 0.1, (lt, t) => {   // "Dad spent his words on me. So I spent mine on you." — Dad joins him
  const dp = LEO_END.clone().add(V(-3.4, 0, -0.6));
  P(dad, dp, 0.35, 'idle', t, 'proud'); badge(dad, 0, { red: true }); P(leo, LEO_END, 0.1, 'nod', t, mouth(leo, true, 'smile'));
  const v = cornerVal(t); badge(leo, v, { red: v <= 12 });
  const c = LEO_END.clone().add(V(-1.7, 6.0, 18)); cam(vlerp(c, c.clone().add(V(0, -0.2, -2.0)), sm(lt / 2.8)), LEO_END.clone().add(V(-1.7, 4.6, 0)), 42);
  focus = LEO_END.clone(); span = 12; subj = [headOf(leo), headOf(dad)];
}, 'golden');
S(LE.F3 + 0.15, (lt, t) => {   // the last two taps, to you
  P(leo, LEO_END, 0.05, 'tapChest', lt - 0.5, 'crysmile'); badge(leo, 0, { red: true });
  camOn(leo, 'medium', lt, 3.6, { yaw: 0, zoom: 1.0, push: 0.85, up: -0.05 });
  focus = LEO_END.clone(); span = 10; capOff = true; if (lt > 1.6) { ovKind = 'end'; ovT0 = LE.F3 + 1.75; }
}, 'golden');

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.props.forEach(p => (p.visible = false)); });
  allBadges.forEach(b => (b.visible = false)); gagSets.forEach(g => (g.visible = false));
  folk.forEach(f => (f.keep = false));
  shake = 0; subj = []; ovKind = ''; capOff = false; cornerOn = true;
  applyMode(sh.mode);
  sh.fn(lt, t);
  const cp = camera.position;
  bunting.forEach(b => (b.visible = b.position.distanceTo(cp) > 9));
  folk.forEach(f => {
    if (!f.holder.visible || f.keep) return;
    if (subj.some(q => q.distanceTo(f.holder.position) < 4.2)) return;
    const bb = new THREE.Box3().setFromObject(f.holder);
    if (bb.distanceToPoint(cp) < 3.5) { f.holder.visible = false; if (f.badge) f.badge.visible = false; return; }
    if (subj.some(q => { const r = new THREE.Ray(cp, q.clone().sub(cp).normalize()); const hit = r.intersectBox(bb.clone().expandByScalar(0.3), new THREE.Vector3()); return hit && hit.distanceTo(cp) < q.distanceTo(cp) - 1; })) { f.holder.visible = false; if (f.badge) f.badge.visible = false; }
  });
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 160); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 360 }); sun.shadow.camera.updateProjectionMatrix();
  if (CINE) {
    const cd = camera.getWorldDirection(new THREE.Vector3()); cd.y = 0; cd.normalize();
    const tgt = subj.length ? subj[0].clone() : focus.clone().add(V(0, 4, 0));
    rim.target.position.copy(tgt); rim.position.copy(tgt).addScaledVector(cd, 60).add(V(0, 38, 0));
    const fd = camera.position.distanceTo(tgt);
    bokeh.enabled = subj.length > 0 && fd < 16;
    if (bokeh.enabled) { bokeh.uniforms.focus.value = fd; bokeh.uniforms.aperture.value = 0.008 * clamp01(1.5 - fd / 16); bokeh.uniforms.maxblur.value = 0.013; }
    grade.uniforms.seed.value = (t * 30) % 97;
  }
  composer.render();
  overlay(ovKind, t, t - ovT0);
  corner(t, cornerOn && ovKind !== 'end');
  let wi = -1; WORDS.forEach((w, i) => { if (t >= w.t) wi = i; });
  const capEl = document.getElementById('cap');
  const lastEnd = TIMING.lines.reduce((a, l) => (l.start <= t ? l.end : a), 0);
  if (capOff || wi < 0 || t > lastEnd + 0.35) { capEl.textContent = ''; }
  else { const w = WORDS[wi], k = clamp01((t - w.t) / 0.09); capEl.textContent = w.w; capEl.className = w.hot ? 'hot' : ''; capEl.style.fontSize = w.hot ? 'calc(150 * 100vw / 1080)' : '';
    capEl.style.color = w.leo ? '' : '#9FD2FF'; capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, k)})`; }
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
const NAMED = { leo, mia, dad, mom };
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
