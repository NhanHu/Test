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
import ASSETS_B64 from './dark_model.js';
import { makeClip } from './animations.js';
import WORDS from './dark_words.json';
import TIMING from './dark_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 5150;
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
  Crystal: new THREE.MeshStandardMaterial({ color: '#9feaff', roughness: 0.1, metalness: 0.1, emissive: new THREE.Color('#4fd6ff'), emissiveIntensity: 1.2 }),
  inst: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
};
const DEF = {
  Wall: '#9FC7B5', Trim: '#FFFFFF', Roof: '#5B6170', Window: '#a9d8f5', Door: '#B5533C', Foundation: '#8E8A84',
  Porch: '#CDBBA0', Metal: '#3A3D44', Trunk: '#7A5233', Leaves: '#5DB648', PineLeaves: '#2F7A45', Bush: '#4FA43F',
  Lamp: '#FFF4C8', Brick: '#A9553F', Cloud: '#FFFFFF', Wood: '#8A5A35', SignBoard: '#FFFFFF',
  Rock: '#8C8F96', RockDark: '#5F626A', Plinth: '#BDB6A8', Moss: '#5E8C3A', Grip: '#5A3A22', HammerHead: '#4B5260',
  String: '#EDE6D6', PanBlack: '#2A2B30', HatBand: '#ffffff', GolemStone: '#8B8F86', GolemDark: '#6C7068', Rust: '#8A4B2A', RustDark: '#5E3420',
  Straw: '#E2C46B', TargetRed: '#D23B2E', Awning: '#E5533D', AwningW: '#FFFFFF', Crate: '#B98A52', Apple: '#D83A2E', Cloth: '#F4EFE6', Cake: '#F6D7E2', Ribbon: '#E5533D', WallStone: '#A9A397', GateWood: '#7A5233', Desk: '#9C6B3F', CounterBody: '#2B2533', CounterDark: '#1A1620', Dial: '#F3EEDC', Stone2: '#B7AE9C', StoneDark: '#8F8676', RoofSlate: '#4A5160', ClockDial: '#F3EEDC', ShopWall: '#E9C9A0', ShopTrim: '#FFFFFF', Cardboard: '#C49A62', CardboardDark: '#A87F4A', Tape: '#D9C8A0', CanMetal: '#7D8590', Sheet: '#7FA7D9', Pillow: '#FFFFFF', PhoneBody: '#202228', PhoneScreen: '#000000', FlashBody: '#E5533D', StageWood: '#B9834F', StageDark: '#7A5233', StageSkirt: '#C0392B', Backdrop: '#2F3E6E', Frame: '#E8B931', Podium: '#8A5A35', MicBlack: '#202228', MicGrille: '#9AA0A8', Flower1: '#F4A7C0', Flower2: '#FFFFFF', Vine: '#4F8F3A', ArchWhite: '#F4F1EA', Console: '#3A3D44', Fabric: '#5B7DB1', Cushion: '#6F8FC4', TVBody: '#1E2026', TVScreen: '#000000', Plate: '#FFFFFF', Cup: '#E5533D', FloatBase: '#3D7BF0', FloatTrim: '#F2C230', Petal: '#FF7FAF', Balloon1: '#E5333D', Balloon2: '#F2C230', Balloon3: '#47B26B', Page: '#FFF8E6', BookCover: '#2F5D8A', MenuRed: '#C0392B', Wheel: '#2A2B30', PlaneBody: '#F4F6FA', PlaneStripe: '#E5533D', PlaneWin: '#2A3550', PlaneWing: '#C9CFD8', NLBase: '#E8DCC8', Steel: '#9AA3AE', StoveWhite: '#F2F2F0', Burner: '#2A2B30', PotRed: '#C0392B', Board: '#B98A52', Clip: '#9AA0A8', Paper: '#FBF8EF', FrameWood: '#8A5A35', PhotoSlot: '#ffffff', MailBlue: '#2F5D8A',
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
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'Shop', 'CardBox', 'TrashCan', 'Bed', 'Desk', 'DeskLamp', 'Chair', 'Phone', 'Couch', 'TV', 'DinnerTable', 'Book', 'Menu', 'Crate', 'Airplane', 'Nightlight', 'Stove', 'Pot', 'Clipboard', 'Frame', 'Letter', 'Mailbox2']) kit[n] = bake(G(n));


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

// ================================================================ THE DARK HOUSE (story body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));
const WT = (line, i) => { const ws = WORDS.filter(w => w.line === line); return ws[Math.min(i, ws.length - 1)].t; };
const addBox = (parent, size, pos, col, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat('c', col)); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

// ---------------------------------------------------------------- clips (gestures only — nobody walks or runs)
const SIT = { LeftLeg: [-90, 0, 0], RightLeg: [-90, 0, 0] };
CL.sit = loop3('sit', 2.4, { ...SIT, LeftArm: [-30, 0, 4], RightArm: [-30, 0, -4], pos: [0, 0.15, 0] }, { ...SIT, LeftArm: [-32, 0, 4], RightArm: [-32, 0, -4], Head: [-3, 6, 0], pos: [0, 0.17, 0] });
CL.sitTalk = loop3('sitTalk', 1.4, { ...SIT, RightArm: [-50, 0, -6], LeftArm: [-30, 0, 4], Head: [0, -14, 0], pos: [0, 0.15, 0] }, { ...SIT, RightArm: [-62, 0, -10], LeftArm: [-30, 0, 4], Head: [2, -18, 0], pos: [0, 0.16, 0] });
CL.sitFrame = loop3('sitFrame', 2.2, { ...SIT, RightArm: [-62, 0, 8], LeftArm: [-62, 0, -8], Head: [14, 0, 0], pos: [0, 0.15, 0] }, { ...SIT, RightArm: [-63, 0, 8], LeftArm: [-63, 0, -8], Head: [12, 0, 6], pos: [0, 0.16, 0] });
CL.lie = loop3('lie', 3.0, { Head: [4, 0, 6], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4] }, { Head: [4, 0, 8], LeftArm: [-10, 0, 4], RightArm: [-10, 0, -4], pos: [0, 0.03, 0] });
CL.lieHug = loop3('lieHug', 1.2, { Head: [-6, 0, -8], LeftArm: [-80, 0, -30], RightArm: [-80, 0, 30] }, { Head: [-6, 0, -12], LeftArm: [-84, 0, -32], RightArm: [-84, 0, 32], pos: [0, 0.02, 0] });
CL.argue = loop3('argue', 0.7, { RightArm: [-100, 0, -10], LeftArm: [-20, 0, 30], Torso: [6, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-130, 0, 10], LeftArm: [-30, 0, 34], Torso: [10, 0, 0], Head: [-8, 0, 4], pos: [0, 0.04, 0] });
CL.argue2 = loop3('argue2', 0.8, { RightArm: [-40, 0, -40], LeftArm: [-40, 0, 40], Torso: [4, 0, 0], Head: [-6, 0, 0] }, { RightArm: [-70, 0, -50], LeftArm: [-70, 0, 50], Torso: [8, 0, 0], Head: [-10, 0, -4], pos: [0, 0.04, 0] });
CL.whistle = loop3('whistle', 2.0, { RightArm: [4, 0, -4], LeftArm: [4, 0, 4], Head: [-14, 30, 0] }, { RightArm: [4, 0, -4], LeftArm: [4, 0, 4], Head: [-18, 38, 4], pos: [0, 0.03, 0] });
CL.handHold = loop3('handHold', 2.4, { RightArm: [-24, 0, 28], LeftArm: [4, 0, 6], Head: [4, 20, 0] }, { RightArm: [-25, 0, 29], LeftArm: [4, 0, 6], Head: [4, 26, 0], pos: [0, 0.02, 0] });
CL.handHoldL = loop3('handHoldL', 2.4, { LeftArm: [-24, 0, -28], RightArm: [4, 0, -6], Head: [4, -20, 0] }, { LeftArm: [-25, 0, -29], RightArm: [4, 0, -6], Head: [4, -26, 0], pos: [0, 0.02, 0] });
CL.push = loop3('push', 0.9, { RightArm: [-90, 0, 30], LeftArm: [-90, 0, -30], Torso: [8, 0, 0], Head: [-6, 0, 0] }, { RightArm: [-96, 0, 18], LeftArm: [-96, 0, -18], Torso: [10, 0, 0], Head: [-8, 0, 0], pos: [0, 0.03, 0] });
CL.stir = loop3('stir', 0.7, { RightArm: [-58, 10, 6], LeftArm: [-30, 0, -6], Torso: [8, 0, 0], Head: [18, 0, 0] }, { RightArm: [-62, -10, 14], LeftArm: [-30, 0, -6], Torso: [8, 0, 0], Head: [20, 0, 4] });
CL.fan = loop3('fan', 0.35, { RightArm: [-110, 0, -20], LeftArm: [-40, 0, 10], Head: [-6, 0, 0], Torso: [-4, 0, 0] }, { RightArm: [-120, 0, 20], LeftArm: [-40, 0, 10], Head: [-6, 0, 0], Torso: [-4, 0, 0] });
CL.read2 = loop3('read2', 2.0, { RightArm: [-78, 0, 12], LeftArm: [-78, 0, -12], Head: [14, 0, 0] }, { RightArm: [-79, 0, 12], LeftArm: [-79, 0, -12], Head: [16, 0, 4] });
CL.write = loop3('write', 0.6, { RightArm: [-70, 0, 26], LeftArm: [-70, 0, -10], Head: [20, 0, 0] }, { RightArm: [-74, 12, 22], LeftArm: [-70, 0, -10], Head: [22, 4, 0], pos: [0, -0.01, 0] });
CL.whisper = loop3('whisper', 1.2, { RightArm: [-110, 0, -40], LeftArm: [4, 0, 6], Torso: [10, 0, 0], Head: [6, 14, 0] }, { RightArm: [-112, 0, -42], LeftArm: [4, 0, 6], Torso: [11, 0, 0], Head: [8, 18, 0], pos: [0, -0.02, 0] });
CL.peekWall = loop3('peekWall', 2.0, { Torso: [6, 0, -14], Head: [0, 0, -8], RightArm: [-30, 0, 14], LeftArm: [4, 0, 6] }, { Torso: [7, 0, -16], Head: [2, 0, -10], RightArm: [-32, 0, 14], LeftArm: [4, 0, 6], pos: [0, -0.02, 0] });
CL.reach = makeClip('reach', 1.4, [at(0, { RightArm: [-20, 0, -6], Head: [16, 0, 0] }), at(0.7, { RightArm: [-70, 0, 6], Torso: [12, 0, 0], Head: [20, 0, 0] }), at(1.4, { RightArm: [-74, 0, 6], Torso: [14, 0, 0], Head: [22, 0, 0] })]);
CL.dropBoard = makeClip('dropBoard', 1.0, [at(0, { RightArm: [-70, 0, 26], LeftArm: [-70, 0, -10], Head: [20, 0, 0] }), at(0.25, { RightArm: [-20, 0, 20], LeftArm: [-20, 0, -10], Head: [-20, 0, 0], Torso: [-6, 0, 0] }), at(1.0, { RightArm: [-14, 0, 22], LeftArm: [-14, 0, -12], Head: [-28, 0, 0], Torso: [-8, 0, 0] })]);
CL.lookUpAwe = loop3('lookUpAwe', 2.0, { Head: [-26, 0, 0], RightArm: [-10, 0, -10], LeftArm: [-10, 0, 10], Torso: [-4, 0, 0] }, { Head: [-30, 6, 0], RightArm: [-12, 0, -12], LeftArm: [-12, 0, 12], Torso: [-5, 0, 0], pos: [0, 0.02, 0] });
CL.yawnStretch = loop3('yawnStretch', 2.0, { RightArm: [-160, 0, -30], LeftArm: [-160, 0, 30], Head: [-16, 0, 0] }, { RightArm: [-168, 0, -34], LeftArm: [-168, 0, 34], Head: [-20, 0, 0], pos: [0, 0.05, 0] });
CL.pour = loop3('pour', 1.6, { RightArm: [-84, 0, 18], LeftArm: [-84, 0, -18], Torso: [10, 0, 0], Head: [16, 0, 0] }, { RightArm: [-88, 0, 14], LeftArm: [-88, 0, -14], Torso: [11, 0, 0], Head: [18, 0, 0], pos: [0, -0.01, 0] });
CL.handOnShoulder = loop3('handOnShoulder', 2.4, { RightArm: [-70, 0, 46], LeftArm: [4, 0, 6], Head: [6, 16, 0] }, { RightArm: [-71, 0, 46], LeftArm: [4, 0, 6], Head: [6, 20, 0], pos: [0, 0.02, 0] });
CL.pointLaugh = loop3('pointLaugh', 0.5, { RightArm: [-90, 0, 0], LeftArm: [-30, 0, 30], Torso: [-6, 0, 0], Head: [-8, 0, 0] }, { RightArm: [-92, 0, 0], LeftArm: [-36, 0, 36], Torso: [4, 0, 0], Head: [6, 0, 0], pos: [0, -0.05, 0] });
ONCE.add('reach'); ONCE.add('dropBoard');

// ---------------------------------------------------------------- cast (original cartoon eyes, warm cinematic look)
const nico = makeChar({ kid: true, skin: '#C98E62', shirt: '#7B4FC9', sleeves: true, pants: '#2E3550', shoes: '#F4F4F4', hair: 'Spiky', hairColor: '#231712', band: '#231712', face: 'neutral' });
const littleNico = makeChar({ kid: true, skin: '#C98E62', shirt: '#F2C230', sleeves: true, pants: '#F2C230', shoes: '#F2C230', hair: 'Spiky', hairColor: '#231712', band: '#231712', face: 'scared', scale: 0.58 });
const mom = makeChar({ skin: '#C98E62', shirt: '#3FA7A0', sleeves: false, pants: '#3FA7A0', shoes: '#F4F4F4', hair: 'Bun', hairColor: '#231712', face: 'smile' });
const dad = makeChar({ skin: '#B8794C', shirt: '#2F5D8A', sleeves: true, pants: '#3B3B44', shoes: '#4A3426', hair: 'Short', hairColor: '#1A1210', face: 'neutral', beard: true });
const rose = makeChar({ skin: '#F0D2B6', shirt: '#C98BB9', sleeves: true, pants: '#6E5A7C', shoes: '#4A3426', hair: 'Bun', hairColor: '#ECECEC', face: 'smile', scale: 0.94 });
const fenn = makeChar({ skin: '#E8B98F', shirt: '#9FC7E5', sleeves: true, pants: '#9FC7E5', shoes: '#9FC7E5', hair: 'Short', hairColor: '#D0D0D0', face: 'neutral' });
const mrP = makeChar({ skin: '#F2C49B', shirt: '#E5533D', sleeves: true, pants: '#2E3A5C', hair: 'Short', hairColor: '#7A4A24', face: 'grin' });
const mrsP = makeChar({ skin: '#D9A066', shirt: '#F07AB0', sleeves: false, pants: '#5C6BC0', hair: 'Bob', hairColor: '#2A1B12', face: 'laugh' });
const jackM = makeChar({ skin: '#8D5A34', shirt: '#47B26B', sleeves: true, pants: '#3B3B44', hair: 'Buzz', hairColor: '#17151a', face: 'yell' });
const jackF = makeChar({ skin: '#B97A48', shirt: '#F2B632', sleeves: true, pants: '#2F5D50', hair: 'TallBun', hairColor: '#2A1B12', band: '#F2B632', face: 'yell' });
const inspector = makeChar({ skin: '#F2C49B', shirt: '#55585F', sleeves: true, pants: '#3B3D44', shoes: '#1a1a1e', hair: 'Short', hairColor: '#4A3226', face: 'neutral' });
const kidA = makeChar({ kid: true, skin: '#F6D2B0', shirt: '#E5533D', sleeves: true, pants: '#2E3A5C', hair: 'Short', hairColor: '#E8C76A', face: 'laugh' });
const kidB = makeChar({ kid: true, skin: '#8D5A34', shirt: '#3D7BF0', sleeves: true, pants: '#5A4636', hair: 'Bob', hairColor: '#17151a', face: 'laugh' });
const kidC = makeChar({ kid: true, skin: '#EDBB8E', shirt: '#47B26B', sleeves: false, pants: '#2E3A5C', hair: 'SpaceBuns', hairColor: '#B5451B', face: 'smirk' });
function glassesOn(ch, col, dark = false) {
  const gm = dark ? new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.15, metalness: 0.6 }) : mat('c', col);
  for (const s of [-1, 1]) {
    if (dark) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.06), gm); l.position.set(s * 0.27, 0.74, 0.68); ch.head.add(l); }
    else for (const [w, h, x, y] of [[0.42, 0.06, 0, 0.18], [0.42, 0.06, 0, -0.18], [0.06, 0.36, -0.21, 0], [0.06, 0.36, 0.21, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gm); b.position.set(s * 0.27 + x, 0.74 + y, 0.67); ch.head.add(b); }
  }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), gm); br.position.set(0, 0.78, 0.68); ch.head.add(br);
}
glassesOn(fenn, '#000', true); glassesOn(inspector, '#1c1c22'); glassesOn(rose, '#8A6B3F');
{ addBox(nico.torso, [1.8, 0.55, 0.7], [0, 1.95, -0.5], '#6A42B0'); addBox(nico.torso, [1.3, 0.5, 0.06], [0, 0.45, 0.52], '#6A42B0');
  for (const s of [-1, 1]) addBox(nico.torso, [0.06, 0.55, 0.06], [s * 0.25, 1.6, 0.53], '#FFFFFF');
  addBox(littleNico.torso, [1.8, 0.4, 0.6], [0, 1.9, -0.45], '#E8B21E');
  addBox(inspector.torso, [0.5, 1.9, 0.06], [0, 1.0, 0.51], '#FFFFFF'); addBox(inspector.torso, [0.22, 1.5, 0.08], [0, 1.0, 0.55], '#8A2A2A');
  addBox(mom.torso, [0.6, 0.5, 0.06], [-0.5, 1.5, 0.51], '#2E8A84');
  addBox(dad.torso, [1.2, 0.3, 0.08], [0, 2.18, 0.5], '#FFFFFF'); }
// held props
const clip = hold(inspector, kit.Clipboard, {}, [Math.PI / 2 + 0.6, Math.PI, 0], 1.1);
const letterTex = canvasTex(400, 520, (g, w, h) => { g.fillStyle = '#FBF8EF'; g.fillRect(0, 0, w, h); g.fillStyle = '#C0392B'; g.font = '900 40px Cap'; g.textAlign = 'center'; g.fillText('NOTICE', w / 2, 70);
  g.fillStyle = '#16161c'; g.font = '700 30px Hand'; ['Your house has been', 'DARK for 1 year.', '', 'It will be given to a', 'family who will', 'make it glow in:'].forEach((l, i) => g.fillText(l, w / 2, 140 + i * 42));
  g.fillStyle = '#C0392B'; g.font = '900 64px Cap'; g.fillText('7 DAYS', w / 2, 455); });
const letter = hold(dad, kit.Letter, {}, [Math.PI / 2 + 0.3, Math.PI, 0], 1.0);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.05), new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.9 })); p.position.set(0, -0.03, 1.05); p.rotation.y = Math.PI; letter.add(p); }
const photoTex = canvasTex(260, 340, (g, w, h) => { g.fillStyle = '#E8D5B0'; g.fillRect(0, 0, w, h); g.fillStyle = '#F0D2B6'; g.fillRect(80, 80, 100, 100); g.fillStyle = '#ECECEC'; g.fillRect(70, 60, 120, 34); g.fillStyle = '#16161c'; g.beginPath(); g.arc(110, 125, 8, 0, 7); g.arc(150, 125, 8, 0, 7); g.fill(); g.strokeStyle = '#16161c'; g.lineWidth = 6; g.beginPath(); g.arc(130, 150, 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); g.fillStyle = '#5C6BC0'; g.fillRect(60, 185, 140, 130); });
const frame = hold(rose, kit.Frame, {}, [Math.PI / 2 + 0.2, Math.PI, 0], 1.0);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.65), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.8 })); p.position.set(0, -0.09, 1.0); p.rotation.y = Math.PI; frame.add(p); }
const chefHat = (ch) => { const g = new THREE.Group(); addBox(g, [1.5, 0.4, 1.4], [0, 0.2, 0], '#ffffff'); const top = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 10), mat('c', '#ffffff')); top.scale.set(1, 0.8, 1); top.position.y = 0.9; g.add(top); g.position.set(0, 1.45, 0); ch.head.add(g); g.visible = false; ch.props.push(g); g.userData.s = 1; return g; };
const hatM = chefHat(mom), hatD = chefHat(dad);

const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F', '#D0D0D0'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob', 'Buzz', 'SpaceBuns', 'TallBun', 'Messy'];
const folk = [];
for (let i = 0; i < 26; i++) { const kid = i % 3 === 2; folk.push(makeChar({ kid, skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.5, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'neutral', scale: kid ? range(0.85, 0.95) : range(0.95, 1.03) })); }

// ---------------------------------------------------------------- the street (road along z; houses face the road)
const HX = 17, HSP = 20;
{
  const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#5aad41', '#6cc252', '#57a63e', '#74c95a'], 3); }, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const roadT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#4b4e56'; g.fillRect(0, 0, w, h); speckle(g, w, h, 4000, ['#44474f', '#53565e', '#3f424a'], 2); g.fillStyle = '#F2D45C'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y + 20, 10, 70); g.fillStyle = '#ddd'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h); }, [1, 30]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 600), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.03; road.receiveShadow = true; scene.add(road);
  const walkT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#dcdee3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3c6cc'; g.lineWidth = 3; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [1, 120]);
  for (const s of [-1, 1]) { const wk = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 600), new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.9 })); wk.rotation.x = -Math.PI / 2; wk.position.set(s * 9.2, 0.05, 0); wk.receiveShadow = true; scene.add(wk); }
  const pines = [], trees = [], lamps = [], bushes = [];
  for (let i = 0; i < 220; i++) { const s = rnd() < 0.5 ? -1 : 1; pines.push({ pos: V(s * range(40, 160), 0, range(-260, 220)), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) { trees.push({ pos: V(s * 11.6, 0, k * HSP + 10), rotY: range(0, 6), scale: range(0.8, 1.05) }); if (k % 2 === 0) lamps.push({ pos: V(s * 8.2, 0.05, k * HSP + 10), rotY: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); bushes.push({ pos: V(s * 11.5, 0, k * HSP - 4), rotY: range(0, 6), scale: range(0.8, 1.2) }); }
  scatter(kit.Pine, pines); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); scatter(kit.Bush, bushes);
  const clouds = []; for (let i = 0; i < 14; i++) clouds.push({ pos: V(range(-220, 220), range(70, 110), range(-300, 200)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-120, -300, 110], [120, -320, 120], [0, -360, 140]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
}
const WALLS = ['#9FC7B5', '#F2D4A0', '#C9D8F0', '#F0C2C2', '#D9E8B0', '#E8D0F0', '#FFE7B0'];
const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
const houses = [];
const DARK_WIN = new THREE.Color('#1b2130'), WARM = new THREE.Color('#ffc46b');
function makeHouse(side, k, o = {}) {
  const g = meshGroup((k + side) % 2 ? kit.House_A : kit.House_B, { Wall: o.wall || pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) });
  const x = side * HX, z = k * HSP; g.position.set(x, 0, z); g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(g);
  const wm = new THREE.MeshStandardMaterial({ color: DARK_WIN.clone(), emissive: WARM.clone(), emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
  g.children.forEach(m => { if (m.name === 'Window') m.material = wm; });
  const front = V(x - side * 7.5, 0, z);
  const h = { g, wm, side, k, base: o.glow ?? range(0.8, 2.2), front, light: null, door: V(x - side * 4.8, 0.04, z) };
  if (o.light) { h.light = new THREE.PointLight(0xffc27a, 0, 30, 1.6); h.light.position.copy(front).add(V(-side * 1.5, 4.5, 0)); scene.add(h.light); }
  houses.push(h); return h;
}
for (let k = -5; k <= 5; k++) for (const side of [-1, 1]) {
  if (k === 0 || (k === -1)) continue;
  makeHouse(side, k);
}
const home = makeHouse(1, 0, { glow: 0, light: true, wall: '#C9D8F0' });
const parkers = makeHouse(-1, 0, { glow: 7, light: true, wall: '#F0C2C2' });
const jacksons = makeHouse(1, -1, { glow: 1.6, light: true, wall: '#D9E8B0' });
const roseHouse = makeHouse(-1, -1, { glow: 3.2, light: true, wall: '#E8D0F0' });
const glowOverride = new Map();
function houseGlow(mode) {
  const night = mode === 'dusk' || mode === 'night';
  for (const h of houses) {
    const gv = glowOverride.has(h) ? glowOverride.get(h) : h.base;
    const v = night ? gv : gv * 0.25;
    h.wm.emissiveIntensity = v * 0.32; h.wm.color.copy(DARK_WIN).lerp(WARM, Math.min(1, v / 6));
    if (h.light) h.light.intensity = night ? Math.min(70, v * 5) : 0;
  }
}
// porch light for the Jacksons
const porch = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 3 }));
porch.position.copy(jacksons.door).add(V(-1, 5.4, 2.2)); scene.add(porch);
const porchL = new THREE.PointLight(0xffc27a, 0, 18, 1.6); porchL.position.copy(porch.position).add(V(-1, -0.5, 0)); scene.add(porchL);
// light beams from blazing windows (additive fake volumetrics), shown at the climax
const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,220,150,0.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const beams = new THREE.Group(); scene.add(beams);
for (const [y, zz] of [[3.0, -3], [3.0, 3], [6.6, -3], [6.6, 3], [3.0, 0], [6.6, 0]]) {
  const b = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 24, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.35 }));
  b.position.set(-0.5, y - 1.2, zz); b.rotation.set(0, 0, -Math.PI / 2 - 0.08); beams.add(b);
}
beams.visible = false;
// airplane
const plane = meshGroup(kit.Airplane); plane.scale.setScalar(2.2); scene.add(plane); plane.visible = false;
function flyAround(center, r, y, a, bank = 0.5) { plane.visible = true; plane.position.set(center.x + Math.sin(a) * r, y, center.z + Math.cos(a) * r); plane.rotation.set(0, a + Math.PI, 0); plane.rotateZ(-bank); }
// mailbox at home
const mbox = meshGroup(kit.Mailbox2); mbox.position.set(10.8, 0.04, -3.6); scene.add(mbox);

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
  if (o.window) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.5), new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color(o.window), emissiveIntensity: 1.0, roughness: 0.2 })); gl.position.set(o.wx || -5, 7.5, -D2 + 0.3); g.add(gl); g.userData.glass = gl;
    for (const [w, h, x, y] of [[5.6, 0.4, 0, 2.4], [5.6, 0.4, 0, -2.4], [0.4, 5.2, -2.7, 0], [0.4, 5.2, 2.7, 0], [0.25, 4.6, 0, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), mat('room', '#FFFFFF')); m.position.set((o.wx || -5) + x, 7.5 + y, -D2 + 0.35); g.add(m); } }
  const light = new THREE.PointLight(o.light || 0xffd2a0, 0, 40, 1.4); light.position.set(0, H - 2, 2); g.add(light); g.userData.light = light;
  return g;
}
const woodT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#B98A5A'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? '#AE7F50' : '#C29463'; g.fillRect(0, y, w, 30); } }, [4, 4]);
const tileT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#F4F1EA' : '#D9D2C4'; g.fillRect(x * 32, y * 32, 32, 32); } }, [5, 5]);
const carpetT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6A5A8A'; g.fillRect(0, 0, w, h); speckle(g, w, h, 3000, ['#73639a', '#5f507c'], 2); }, [4, 4]);
// Nico's bedroom
const NR = V(-400, 0, 0);
const nRoom = room(NR, { w: 20, d: 18, wall: '#7A8FC4', floor: carpetT, window: '#1b2140', wx: 5, light: 0xffd2a0 });
const nightL = meshGroup(kit.Nightlight); nightL.scale.setScalar(1.3);
const bulbMat = SPECIAL.Bulb.clone(); nightL.children.forEach(m => { if (m.name === 'Bulb') m.material = bulbMat; });
const bulbLight = new THREE.PointLight(0xffc878, 0, 30, 1.5);
{ const bed = meshGroup(kit.Bed); bed.position.set(-2, 0.04, -3.6); bed.rotation.y = Math.PI; nRoom.add(bed);
  const ns = meshGroup(kit.Crate); ns.position.set(-7.4, 0.04, -1.2); nRoom.add(ns);
  nightL.position.set(-7.4, 1.64, -1.2); nRoom.add(nightL); bulbLight.position.set(-7.0, 3.4, -0.4); nRoom.add(bulbLight);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 3.8), mat('room', '#E5533D')); blanket.position.set(-2, 2.55, -1.8); blanket.castShadow = blanket.receiveShadow = true; nRoom.add(blanket);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), new THREE.MeshStandardMaterial({ map: canvasTex(320, 420, (g, w, h) => { g.fillStyle = '#1b2140'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFE9A0'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, 0, 7); g.fill(); } g.fillStyle = '#F2C230'; g.beginPath(); g.arc(220, 110, 40, 0, 7); g.fill(); }) })); poster.position.set(-7, 8, -8.7); nRoom.add(poster);
  const desk = meshGroup(kit.Desk); desk.position.set(6, 0.04, -6.6); nRoom.add(desk); }
const BED_N = NR.clone().add(V(-2, 2.3, -1.4));
const NSTAND = NR.clone().add(V(-7.4, 0.04, -4.8)); const NLW = NR.clone().add(V(-7.4, 0, -1.2)); const NROT = faceTo(NSTAND, NLW);
function lie(ch, p, face, clip = 'lie', rotY = 0) { place(ch, p.x, p.y, p.z, 0); pose(ch, clip, NOW, face); ch.holder.rotation.set(-Math.PI / 2, rotY, 0, 'YXZ'); }
// hallway
const HW = V(-400, 0, 300);
const hall = room(HW, { w: 12, d: 22, wall: '#D9C7A8', floor: woodT, light: 0xffd2a0 });
{ for (const z of [-6, 3]) { const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 8, 4), mat('room', '#8A5A35')); door.position.set(-5.8, 4, z); hall.add(door); }
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), new THREE.MeshStandardMaterial({ map: photoTex })); fr.position.set(0, 8, -10.7); hall.add(fr);
  const lamp = meshGroup(kit.DeskLamp); lamp.position.set(4.2, 0.04, -9); hall.add(lamp); }
// kitchen + living room (one big room)
const KT = V(-400, 0, -300);
const kitchen = room(KT, { w: 30, d: 22, wall: '#F2D4A0', floor: tileT, window: '#ffcf9a', wx: 8 });
const stove = meshGroup(kit.Stove); stove.position.set(6, 0.04, -8.4); kitchen.add(stove);
const pot = meshGroup(kit.Pot); pot.position.set(4.9, 3.2, -8.6); kitchen.add(pot);
const couch = meshGroup(kit.Couch); couch.position.set(-7, 0.04, -6.5); kitchen.add(couch);
const table = meshGroup(kit.DinnerTable); table.position.set(-6, 0.04, 2.5); table.scale.setScalar(0.8); kitchen.add(table);
const smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshStandardMaterial({ color: '#3a3a3e', transparent: true, opacity: 0.6, roughness: 1 })); s.visible = false; kitchen.add(s); smoke.push(s); }
// neighbour's bedroom (the sunglasses gag)
const FB = V(400, 0, 0);
const fRoom = room(FB, { w: 20, d: 18, wall: '#9FB8D9', floor: woodT, window: '#fff2c8', wx: 4, light: 0xfff0c8 });
{ const bed = meshGroup(kit.Bed); bed.position.set(-2.5, 0.04, -3.4); bed.rotation.y = Math.PI; fRoom.add(bed);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 3.8), mat('room', '#5C6BC0')); blanket.position.set(-2.5, 2.55, -1.6); blanket.castShadow = blanket.receiveShadow = true; fRoom.add(blanket); }
const BED_F = FB.clone().add(V(-2.5, 2.3, 0.0));
const sunBeam = new THREE.SpotLight(0xfff0c0, 0, 40, 0.7, 0.4, 1.2); sunBeam.position.copy(FB).add(V(4, 7.5, -8.2)); sunBeam.target.position.copy(BED_F); scene.add(sunBeam, sunBeam.target);
// Grandma Rose's living room
const GR = V(400, 0, 300);
const gRoom = room(GR, { w: 22, d: 18, wall: '#F0C2C2', floor: woodT, window: '#ffcf9a', wx: 5, light: 0xffc890 });
{ const c = meshGroup(kit.Couch); c.position.set(-2, 0.04, -5.6); gRoom.add(c);
  const lamp = meshGroup(kit.DeskLamp); lamp.position.set(5.5, 0.04, -7.0); lamp.scale.setScalar(1.6); gRoom.add(lamp); }
const COUCH_R = GR.clone().add(V(-2, 0.04, -5.4));

// ---------------------------------------------------------------- light modes (warm cinematic, user's reference)
const SKY = {
  warm: gradientTex([[0, '#d98a73'], [0.4, '#eaa283'], [0.75, '#f4bd92'], [1, '#f9d7b0']]),
  dusk: gradientTex([[0, '#2c2550'], [0.4, '#6b4a7e'], [0.72, '#d97a68'], [1, '#f4b07e']]),
  night: gradientTex([[0, '#0a0b1e'], [0.5, '#1a1638'], [0.82, '#3a2848'], [1, '#5c3a48']]),
};
let MODE = '';
function applyMode(m) {
  if (m === MODE) return; MODE = m;
  const set = (bg, fog, hc, hg, hi, sc, si, env, exp, bs, bt) => {
    scene.background = bg ? SKY[bg] : new THREE.Color('#000'); scene.fog = fog ? new THREE.Fog(fog[0], fog[1], fog[2]) : null;
    hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = env;
    renderer.toneMappingExposure = exp; bloom.strength = bs; bloom.threshold = bt;
  };
  if (m === 'day') set('warm', [0xf0b98e, 45, 300], 0xffc9a0, 0x8a5a40, 1.05, 0xffb470, 3.3, 0.28, 1.02, 0.32, 1.05);
  if (m === 'dusk') set('dusk', [0x9a6878, 50, 320], 0xb090c0, 0x3a2a30, 0.8, 0xff9a5a, 1.6, 0.16, 1.0, 0.4, 1.0);
  if (m === 'night') set('night', [0x2a2238, 50, 280], 0x5a5a90, 0x1a1420, 0.5, 0x9fb0ff, 0.5, 0.08, 1.05, 0.42, 1.0);
  if (m === 'room') set(null, null, 0xffd9b0, 0x7a5a48, 1.15, 0xffc890, 0.8, 0.3, 1.02, 0.3, 1.1);
  if (m === 'roomNight') set(null, null, 0x6a6aa8, 0x1a1420, 0.4, 0x9fb0ff, 0.15, 0.08, 1.0, 0.4, 1.0);
  if (m === 'roomBlack') set(null, null, 0x3a4a88, 0x0a0a14, 0.12, 0x6a7aff, 0.05, 0.02, 1.05, 0.4, 0.9);
  if (m === 'roomBlaze') set(null, null, 0xffd9a0, 0x8a6a48, 1.25, 0xffc070, 0.6, 0.3, 1.0, 0.4, 1.0);
  if (m === 'roomCalm') set(null, null, 0x6a72b8, 0x1a1420, 0.55, 0x9fb0ff, 0.2, 0.1, 1.0, 0.4, 1.0);
  if (m === 'flash') set(null, null, 0xffcf9a, 0x6a4a30, 0.55, 0xffc070, 0.2, 0.12, 1.0, 0.45, 1.0);
  for (const r of [nRoom, hall, kitchen, fRoom, gRoom]) r.userData.light.intensity = 0;
  bulbLight.intensity = 0; bulbMat.emissiveIntensity = 0; sunBeam.intensity = 0; porchL.intensity = 0;
  if (m === 'room') { hall.userData.light.intensity = 26; kitchen.userData.light.intensity = 30; gRoom.userData.light.intensity = 34; fRoom.userData.light.intensity = 10; nRoom.userData.light.intensity = 20; }
  if (m === 'roomNight') { bulbLight.intensity = 22; bulbMat.emissiveIntensity = 2.6; hall.userData.light.intensity = 5; }
  if (m === 'roomBlaze') { nRoom.userData.light.intensity = 42; }
  if (m === 'roomCalm') { hall.userData.light.intensity = 8; nRoom.userData.glass.material.emissive.set('#ffc46b'); nRoom.userData.glass.material.emissiveIntensity = 0.9; } else { nRoom.userData.glass.material.emissive.set('#1b2140'); nRoom.userData.glass.material.emissiveIntensity = 1.0; }
  if (m === 'flash') { bulbLight.intensity = 30; bulbMat.emissiveIntensity = 3.2; }
  rim.intensity = { roomCalm: 1.2, day: 2.6, dusk: 2.4, night: 1.6, room: 1.3, roomNight: 1.2, roomBlack: 0.5, roomBlaze: 2.0, flash: 1.2 }[m] ?? 1.4;
  rim.color.set(m === 'day' ? 0xffd9a8 : m === 'night' || m === 'roomBlack' || m === 'roomNight' ? 0x9fb0ff : 0xffcf9a);
  grade.uniforms.sat.value = m === 'flash' ? 0.75 : 1.14; grade.uniforms.vig.value = m === 'flash' ? 0.6 : m === 'roomBlack' ? 0.55 : 0.38;
  houseGlow(m);
}

// ---------------------------------------------------------------- overlays (end card)
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(12*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(0,0,0,.05),rgba(0,0,0,.7))}
#ov .flash{position:absolute;inset:0;background:#fff3d6}
#ov .black{position:absolute;inset:0;background:#000}
`; document.head.appendChild(css);
function overlay(kind, t, lt) {
  if (kind === 'flash') ov.innerHTML = `<div class="flash" style="opacity:${clamp01(1 - lt / 0.35)}"></div>`;
  else if (kind === 'black') ov.innerHTML = `<div class="black" style="opacity:${clamp01(0.7 - lt * 0.12)}"></div>`;
  else if (kind === 'letter') { const k = clamp01(lt / 0.3), s2 = lerp(0.85, 1, k), r = lerp(-6, -3, k);
    ov.innerHTML = `<div style="position:absolute;left:21%;right:21%;top:10%;aspect-ratio:400/520;background:#FBF8EF;border-radius:calc(10*100vw/1080);box-shadow:0 calc(30*100vw/1080) calc(60*100vw/1080) rgba(0,0,0,.5);transform:rotate(${r}deg) scale(${s2});opacity:${k};text-align:center;color:#16161c;font-family:Hand,cursive"><div style="font:900 calc(48*100vw/1080) Cap;color:#C0392B;margin-top:9%">NOTICE</div><div style="font:700 calc(38*100vw/1080)/1.25 Hand;margin-top:6%">Your house has been<br><b>DARK</b> for 1 year.<br><br>It will be given to a<br>family who will<br>make it glow in:</div><div style="font:900 calc(88*100vw/1080) Cap;color:#C0392B;margin-top:5%">7 DAYS</div></div>`; }
  else if (kind === 'end') {
    const k = clamp01(lt / 0.35), s = lerp(1.25, 1, k);
    ov.innerHTML = `<div class="shade" style="opacity:${k}"></div>
      <div class="t" style="top:16%;font-size:calc(74*100vw/1080);line-height:1.15;opacity:${k};transform:scale(${s})">How bright would</div>
      <div class="t" style="top:24%;font-size:calc(124*100vw/1080);line-height:1.05;color:#FFC46B;opacity:${clamp01((lt - 0.3) / 0.3)};transform:scale(${lerp(1.3, 1, clamp01((lt - 0.3) / 0.3))})">YOUR HOUSE<br>GLOW?</div>
      <div class="t" style="top:83%;font-size:calc(56*100vw/1080);opacity:${clamp01((lt - 0.9) / 0.3)}">Tell me below</div>`;
  } else ov.innerHTML = '';
}

// ---------------------------------------------------------------- camera + shots
let focus = V(0, 0, 0), span = 24, subj = [], shake = 0, ovKind = '', ovT0 = 0, capOff = false;
function cam(pos, look, fov = 42) {
  const s = shake ? V(Math.sin(NOW * 53) * shake, Math.sin(NOW * 41 + 1) * shake * 0.7, Math.sin(NOW * 37 + 2) * shake * 0.5) : V(0, 0, 0);
  camera.position.copy(pos).add(s); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look.clone().add(s.multiplyScalar(0.5)));
}
const SHOTS = [];
const S = (t0, fn, md = 'dusk') => SHOTS.push({ t0, fn, mode: md });
const sm = ease;
const P = (ch, p, rotY, clip, t, face) => { place(ch, p.x, p.y, p.z, rotY); pose(ch, clip, t, face); };
const headOf = ch => ch.head.getWorldPosition(new THREE.Vector3());
function talk(on, alt = 'smile') { return on && Math.floor(NOW * 8) % 2 === 0 ? 'awe' : alt; }
const HOMEF = home.front, PARKF = parkers.front;

// ===== HOOK: the glowing street (0 – 7) =====
S(0, (lt, t) => {   // crane down the street at dusk: every window glowing, one dark house
  folk.slice(0, 6).forEach((f, i) => { const p = V(i % 2 ? -5 : 5, 0.04, -30 + i * 9); P(f, p, i % 2 ? 0.6 : -0.6, 'idle', t + i, 'smile'); });
  cam(vlerp(V(0, 26, 70), V(0, 15, 44), sm(lt / 4.6)), V(0, 3, -10), 46);
  focus = V(0, 0, 10); span = 60;
});
S(L.R2 - 0.1, (lt, t) => {   // "The more love, the brighter the windows." — a family silhouetted in a glowing window
  const h = houses.find(x => x.side === -1 && x.k === 1); glowOverride.set(h, 2 + 3 * sm(lt / 1.8)); houseGlow('dusk');
  const w = h.front.clone(); cam(vlerp(w.clone().add(V(12, 4.2, 6)), w.clone().add(V(9, 4.6, 4)), sm(lt / 2)), w.clone().add(V(-2, 4.6, 0)), 40);
  focus = w.clone(); span = 20;
});
// ===== the Parkers: neighbours sleep in sunglasses =====
S(L.G1 - 0.1, (lt, t) => {   // newlyweds' house blazing
  const pf = PARKF.clone(); P(mrP, pf.clone().add(V(1.5, 0.04, -1.6)), Math.PI / 2 + 0.4, 'hug', t, 'grin'); P(mrsP, pf.clone().add(V(1.5, 0.04, 1.6)), Math.PI / 2 - 0.4, 'hug', t, 'laugh');
  glowOverride.set(parkers, 7 + Math.sin(t * 3) * 0.3); houseGlow('dusk');
  cam(vlerp(pf.clone().add(V(16, 5.5, 6)), pf.clone().add(V(13, 5.2, 4.5)), sm(lt / 2.2)), pf.clone().add(V(-2, 5, 0)), 44);
  focus = pf.clone(); span = 18; subj = [headOf(mrP), headOf(mrsP)];
});
S(WT('G1', 10) - 0.1, (lt, t) => {   // "the neighbors sleep in sunglasses"
  lie(fenn, BED_F, 'smirk'); sunBeam.intensity = 70; fRoom.userData.glass.material.emissiveIntensity = 1.6;
  const fh = headOf(fenn); cam(vlerp(fh.clone().add(V(2.6, 4.4, 3.2)), fh.clone().add(V(2.0, 3.6, 2.5)), sm(lt / 2)), fh.clone().add(V(0, 0.2, 0.6)), 44);
  focus = FB.clone(); span = 12; subj = [headOf(fenn)];
}, 'roomNight');
// ===== the Jacksons argue: porch light flickers =====
S(L.G2 - 0.1, (lt, t) => {
  const d = jacksons.door.clone().add(V(-2.6, 0, 0));
  P(jackM, d.clone().add(V(0, 0, -1.8)), Math.PI / 2 - 0.9 + Math.PI / 2, 'argue', t, 'yell'); P(jackF, d.clone().add(V(0, 0, 1.8)), -0.9 + Math.PI / 2 - Math.PI, 'argue2', t + 0.3, 'yell');
  jackM.holder.rotation.y = faceTo(jackM.holder.position, jackF.holder.position); jackF.holder.rotation.y = faceTo(jackF.holder.position, jackM.holder.position);
  const fl = (Math.floor(t * 11) % 4 === 0 || Math.floor(t * 7) % 5 === 1) ? 0.08 : 1; porch.material.emissiveIntensity = 1.6 * fl; porchL.intensity = 18 * fl;
  glowOverride.set(jacksons, 1.6 * (0.4 + 0.6 * fl)); houseGlow('dusk');
  cam(vlerp(d.clone().add(V(-13, 5.6, 1.5)), d.clone().add(V(-11.5, 5.4, 1.2)), sm(lt / 2.6)), d.clone().add(V(0, 4.6, 0)), 40);
  focus = d.clone(); span = 14; subj = [headOf(jackM), headOf(jackF)];
});
S(WT('G2', 8) - 0.1, (lt, t) => {   // "Everybody knows. Nobody says anything." — neighbours whistling, looking away
  const c = V(-4, 0.04, -26);
  [0, 1, 2].forEach(i => P(folk[i], c.clone().add(V(-3 + i * 3.2, 0, i % 2 ? 0.8 : 0)), Math.PI * 0.5 + 0.3, i === 1 ? 'whistle' : 'pockets', t + i, i === 1 ? 'smirk' : 'neutral'));
  const fl = (Math.floor(t * 11) % 4 === 0) ? 0.08 : 1; porch.material.emissiveIntensity = 1.6 * fl; porchL.intensity = 18 * fl;
  cam(vlerp(c.clone().add(V(9, 5.2, 5)), c.clone().add(V(8, 5.0, 4)), sm(lt / 2.6)), c.clone().add(V(0, 4.2, 0)), 44);
  focus = c.clone(); span = 12; subj = [headOf(folk[1])];
});
// ===== Grandma Rose and Grandpa's picture =====
S(L.G3 - 0.1, (lt, t) => {   // her house, third brightest
  glowOverride.set(roseHouse, 3.2 + 0.4 * sm(lt / 2)); houseGlow('dusk');
  const f = roseHouse.front.clone(); cam(vlerp(f.clone().add(V(18, 7, 10)), f.clone().add(V(15, 6, 8)), sm(lt / 3)), f.clone().add(V(-3, 5, 0)), 44);
  focus = f.clone(); span = 18;
});
S(WT('G3', 14) - 0.1, (lt, t) => {   // "She talks to Grandpa's picture every night."
  P(rose, COUCH_R, 0, 'sitFrame', t, talk(true, 'smile')); show(frame);
  camOn(rose, 'medium', lt, 2.6, { yaw: 24, zoom: 1.05, up: 0.0, push: 0.85 });
  focus = GR.clone(); span = 12;
}, 'room');
// ===== Valentine's Day: airplanes fly around us =====
S(L.G4 - 0.1, (lt, t) => {
  houses.forEach(h => glowOverride.set(h, h === home ? 0 : 6)); houseGlow('night');
  flyAround(V(0, 0, 0), 40, 30, 1.0 + lt * 0.7, 0.55);
  cam(vlerp(V(-40, 42, 90), V(-30, 40, 80), sm(lt / 3)), V(0, 12, 0), 50);
  focus = V(0, 0, 0); span = 70;
}, 'night');

// ===== Me? I'm Nico. And my house is the only dark one. =====
const NICO_YARD = HOMEF.clone().add(V(-3.2, 0.04, 2.5));
S(L.E1 - 0.12, (lt, t) => {
  P(nico, NICO_YARD, -Math.PI / 2 + 0.3, lt < 1.3 ? 'idle' : 'shrug', lt < 1.3 ? t : lt - 1.3, lt < 1.3 ? 'smile' : 'empty');
  camOn(nico, 'medium', lt, 1.6, { yaw: 14, zoom: 1.15, up: 0.0, push: 0.88 });
  focus = NICO_YARD.clone(); span = 12;
});
S(WT('E1', 4) - 0.1, (lt, t) => {   // the reveal: the only dark house on a glowing street
  P(nico, NICO_YARD, Math.PI / 2 + 0.2, 'idle', t, 'empty');
  cam(vlerp(V(-6, 6, 32), V(-5, 6.5, 26), sm(lt / 2)), V(10, 5.5, 0), 46);
  focus = HOMEF.clone(); span = 26; subj = [headOf(nico)];
});
S(L.E2 - 0.08, (lt, t) => {   // kids at school call it the dead house
  const c = V(-6, 0.04, 6);
  P(kidA, c, Math.PI / 2 + 0.3, 'pointLaugh', t, 'laugh'); P(kidB, c.clone().add(V(-1.2, 0, 2.8)), Math.PI / 2 + 0.1, 'rexLaugh', t + 0.2, 'laugh'); P(kidC, c.clone().add(V(-0.8, 0, -2.8)), Math.PI / 2 + 0.5, 'raiseLaugh', t + 0.4, 'smirk');
  cam(vlerp(c.clone().add(V(8.5, 4.8, 1.5)), c.clone().add(V(7.6, 4.6, 1.2)), sm(lt / 1.8)), c.clone().add(V(0, 3.8, 0)), 44);
  focus = c.clone(); span = 12; subj = [headOf(kidA), headOf(kidB)];
}, 'day');
S(L.E3 - 0.08, (lt, t) => {   // "Mom works nights. Dad works mornings."
  const m = HW.clone().add(V(-1.6, 0.04, -2)), d = HW.clone().add(V(1.6, 0.04, -2));
  P(mom, m, 0.6, lt < 1.6 ? 'idle' : 'yawnStretch', t, lt < 1.6 ? 'empty' : 'breath'); P(dad, d, -0.6, 'idle', t, 'neutral');
  cam(vlerp(HW.clone().add(V(0, 6.2, 9)), HW.clone().add(V(0, 6.0, 7.5)), sm(lt / 3)), HW.clone().add(V(0, 5, -2)), 46);
  focus = HW.clone(); span = 12; subj = [headOf(mom), headOf(dad)];
}, 'room');
S(WT('E3', 6) - 0.1, (lt, t) => {   // "They only see each other in the hallway."
  const m = HW.clone().add(V(-1.4, 0.04, -2)), d = HW.clone().add(V(1.4, 0.04, -2));
  P(mom, m, Math.PI / 2, 'nod', t, 'smile'); P(dad, d, -Math.PI / 2, 'nod', t + 0.5, 'smile');
  camOn(mom, 'medium', lt, 2.2, { yaw: 70, zoom: 1.4, up: 0.0 });
  focus = HW.clone(); span = 10;
}, 'room');
S(WT('E3', 14) - 0.1, (lt, t) => {   // "I figured that was why." — Nico watching from his door
  P(nico, HW.clone().add(V(-4.6, 0.04, 3.6)), Math.PI / 2 + 0.4, 'peekWall', t, 'sad');
  camOn(nico, 'medium', lt, 1.8, { yaw: 16, zoom: 1.1, up: 0.0, push: 0.88 });
  focus = HW.clone(); span = 10;
}, 'room');
// ===== the nightlight =====
S(L.P1 - 0.1, (lt, t) => {   // Nico in bed, the nightlight blazing
  lie(nico, BED_N, lt < 2.6 ? 'neutral' : 'scared', 'lieHug');
  cam(vlerp(NR.clone().add(V(4.5, 7.6, 6.5)), NR.clone().add(V(3.6, 7.0, 5.2)), sm(lt / 4.5)), NR.clone().add(V(-4.2, 2.6, -2.6)), 48);
  focus = NR.clone(); span = 12; subj = [headOf(nico)];
}, 'roomNight');
S(L.P2 - 0.1, (lt, t) => {   // "Like a tiny sun." — the bulb close up
  const b = nightL.getWorldPosition(new THREE.Vector3()).add(V(0, 1.1, 0)); bulbMat.emissiveIntensity = 2.0 + Math.sin(t * 2) * 0.15; bulbLight.intensity = 16;
  cam(vlerp(b.clone().add(V(3.6, 1.4, 5.6)), b.clone().add(V(3.0, 1.2, 4.6)), sm(lt / 2.6)), b.clone().add(V(0, 0.4, 0)), 40);
  focus = NR.clone(); span = 10; subj = [b];
}, 'roomNight');
S(WT('P2', 11) - 0.1, (lt, t) => {   // "Mom says it's a really good bulb." — Mom in the doorway, shrug
  P(mom, NR.clone().add(V(5, 0.04, -1)), -0.9, 'shrug', lt * 0.8, 'smile');
  camOn(mom, 'medium', lt, 2.6, { yaw: 10, zoom: 1.1, up: 0.0, push: 0.88 });
  focus = NR.clone(); span = 12;
}, 'roomNight');
// ===== the letter =====
S(L.I1 - 0.1, (lt, t) => {   // Dad opens the letter, Mom reads over his shoulder
  const d = KT.clone().add(V(-6, 0.04, 6.8)), m = KT.clone().add(V(-8.2, 0.04, 6.2));
  P(dad, d, Math.PI, 'read2', t, 'empty'); show(letter); P(mom, m, Math.PI - 0.5, 'curious', t, 'scared');
  cam(vlerp(KT.clone().add(V(-4, 6.4, -1.5)), KT.clone().add(V(-4.6, 6.2, -0.4)), sm(lt / 2.4)), d.clone().add(V(-0.8, 4.6, 0)), 42);
  focus = KT.clone(); span = 14; subj = [headOf(dad), headOf(mom)];
}, 'room');
S(WT('I1', 4) - 0.1, (lt, t) => {   // the notice, close
  const d = KT.clone().add(V(-6, 0.04, 6.8)); P(dad, d, Math.PI, 'read2', t, 'empty'); show(letter);
  camOn(dad, 'medium', lt, 3.5, { yaw: 8, zoom: 1.2, up: 0.0 });
  focus = KT.clone(); span = 10; ovKind = 'letter'; ovT0 = WT('I1', 4) - 0.1;
}, 'room');
S(WT('I1', 17) - 0.1, (lt, t) => {   // "...gives it to a family who'll make it glow." — Mom and Dad worried
  const d = KT.clone().add(V(-6, 0.04, 6.8)), m = KT.clone().add(V(-8.2, 0.04, 6.2));
  P(dad, d, Math.PI, 'read2', t, 'sad'); show(letter); P(mom, m, Math.PI - 0.5, 'curious', t, 'sad');
  camOn(mom, 'medium', lt, 2.4, { yaw: -10, zoom: 1.2, up: 0.0 });
  focus = KT.clone(); span = 10;
}, 'room');
S(L.I2 - 0.1, (lt, t) => {   // "We had one week." — the dark house at dusk, push in
  cam(vlerp(HOMEF.clone().add(V(-17, 4.6, 3)), HOMEF.clone().add(V(-13.5, 5.0, 2.4)), sm(lt / 1.4)), HOMEF.clone().add(V(4, 5.4, 0)), 46);
  focus = HOMEF.clone(); span = 18;
});
// ===== I tried everything =====
S(L.X1 - 0.1, (lt, t) => {   // Nico pushes their hands together on the couch
  const m = KT.clone().add(V(-8.6, 0.04, -5.2)), d = KT.clone().add(V(-5.4, 0.04, -5.2)), n = KT.clone().add(V(-7, 0.04, -1.6));
  P(mom, m, 0, 'sit', t, 'empty'); P(dad, d, 0, 'sit', t + 0.6, 'empty'); P(nico, n, Math.PI, 'push', t, 'determined');
  cam(vlerp(KT.clone().add(V(-3.5, 6.0, 5.5)), KT.clone().add(V(-4, 5.8, 4.4)), sm(lt / 2)), KT.clone().add(V(-7, 3.8, -4)), 44);
  focus = KT.clone(); span = 12; subj = [headOf(mom), headOf(dad)];
}, 'room');
S(WT('X1', 4) - 0.1, (lt, t) => {   // they hold hands, awkwardly
  const m = KT.clone().add(V(-8.2, 0.04, -5.2)), d = KT.clone().add(V(-5.8, 0.04, -5.2));
  P(mom, m, 0.2, 'handHold', t, 'smile'); P(dad, d, -0.2, 'handHoldL', t, 'smile'); mom.holder.position.y += 0;
  pose(mom, 'sit', t, 'smile'); pose(dad, 'sit', t, 'smile');
  camOn(dad, 'medium', lt, 1.6, { yaw: -30, zoom: 1.6, up: 0.0 });
  focus = KT.clone(); span = 10;
}, 'room');
S(WT('X1', 10) - 0.15, (lt, t) => {   // "Nothing." — outside: still dark
  cam(vlerp(HOMEF.clone().add(V(-16, 3.6, 9)), HOMEF.clone().add(V(-15, 3.4, 8)), sm(lt / 1.3)), HOMEF.clone().add(V(2, 5.6, 0)), 44);
  focus = HOMEF.clone(); span = 16;
});
S(L.X2 - 0.1, (lt, t) => {   // the cooking class — chef hats, smoke
  const m = KT.clone().add(V(2.4, 0.04, -7.4)), d = KT.clone().add(V(9.6, 0.04, -7.4));
  P(mom, m, Math.PI / 2 + 0.35, 'stir', t, 'determined'); P(dad, d, -Math.PI / 2 - 0.35, lt > 1.7 ? 'fan' : 'curious', t, lt > 1.7 ? 'shock' : 'curious'); show(hatM); show(hatD);
  const burn = clamp01((lt - 1.6) / 0.8);
  smoke.forEach((s, i) => { const ph = ((t * 0.45 + i / smoke.length) % 1); s.visible = burn > 0; s.position.set(4.9 + Math.sin(i * 2.1 + t) * 0.5 * ph, 4.4 + ph * 7, -8.6 + Math.cos(i * 1.3) * 0.4); s.scale.setScalar((0.5 + ph * 1.8) * burn); s.material.opacity = 0.65 * (1 - ph) * burn; });
  cam(vlerp(KT.clone().add(V(6, 6.6, 7.5)), KT.clone().add(V(6, 6.4, 6.0)), sm(lt / 3.9)), KT.clone().add(V(6, 5, -7.2)), 50);
  focus = KT.clone(); span = 12; subj = [headOf(mom), headOf(dad)]; shake = burn * 0.03;
}, 'room');
// ===== the inspector =====
const INSP = HOMEF.clone().add(V(-6, 0.04, -2.2));
S(L.X3 - 0.1, (lt, t) => {
  P(inspector, INSP, Math.PI / 2 - 0.2, 'idle', t, 'neutral'); show(clip);
  cam(vlerp(INSP.clone().add(V(-1.5, 5.6, 13)), INSP.clone().add(V(-1.2, 5.4, 11)), sm(lt / 3)), INSP.clone().add(V(2.0, 5, -1.0)), 46);
  focus = INSP.clone(); span = 18; subj = [headOf(inspector)];
}, 'night');
S(WT('X3', 10) - 0.1, (lt, t) => {   // "Our windows were black."
  cam(vlerp(HOMEF.clone().add(V(-10, 6.6, 2)), HOMEF.clone().add(V(-8.4, 6.6, 1.6)), sm(lt / 1.6)), HOMEF.clone().add(V(1, 6.2, 0)), 42);
  focus = HOMEF.clone(); span = 14;
}, 'night');
S(WT('X3', 14) - 0.1, (lt, t) => {   // "He started writing."
  P(inspector, INSP, Math.PI / 2 - 0.2, 'write', t, 'neutral'); show(clip);
  camOn(inspector, 'medium', lt, 1.6, { yaw: 26, zoom: 1.1, up: 0.0 });
  focus = INSP.clone(); span = 10;
}, 'night');
// ===== the whisper in the hallway =====
S(L.C1 - 0.1, (lt, t) => {
  const m = HW.clone().add(V(-1.2, 0.04, -3)), d = HW.clone().add(V(1.4, 0.04, -3));
  P(mom, m, Math.PI / 2, 'whisper', t, 'sad'); P(dad, d, -Math.PI / 2, 'idle', t, 'sad');
  P(nico, HW.clone().add(V(-4.4, 0.04, 4.2)), Math.PI / 2 + 0.5, 'peekWall', t, 'curious');
  cam(vlerp(HW.clone().add(V(-3.2, 5.6, 10)), HW.clone().add(V(-2.8, 5.4, 8.8)), sm(lt / 3.3)), HW.clone().add(V(0, 4.6, -3)), 44);
  focus = HW.clone(); span = 12; subj = [headOf(mom), headOf(dad)];
}, 'roomNight');
S(L.C2 - 0.1, (lt, t) => {   // "He's still scared." — Dad close
  const d = HW.clone().add(V(1.4, 0.04, -3)); P(dad, d, -Math.PI / 2, 'idle', t, 'sad');
  camOn(dad, 'close', lt, 1.6, { yaw: 24, zoom: 1.2, up: -0.05 });
  focus = HW.clone(); span = 10;
}, 'roomNight');
// ===== the nightlight goes off =====
S(L.C3 - 0.1, (lt, t) => {   // Nico in his room, looking at the nightlight
  P(nico, NSTAND, NROT + 0.5, 'idle', t, 'scared');
  camOn(nico, 'medium', lt, 2.6, { yaw: 30, zoom: 1.15, up: 0.0, push: 0.86 });
  focus = NR.clone(); span = 10;
}, 'roomNight');
S(WT('C3', 11) - 0.1, (lt, t) => {   // "And for the first time in seven years..." — reaching for it
  P(nico, NSTAND, NROT, 'reach', lt * 0.7, 'determined');
  const b = nightL.getWorldPosition(new THREE.Vector3()).add(V(0, 1.0, 0));
  bulbMat.emissiveIntensity = 2.0; const nh = headOf(nico); cam(vlerp(NR.clone().add(V(-4.6, 6.0, 5.0)), NR.clone().add(V(-5.0, 5.8, 4.0)), sm(lt / 3.2)), nh.clone().add(V(0, -1.4, 0)), 46);
  focus = NR.clone(); span = 10; subj = [headOf(nico)];
}, 'roomNight');
S(WT('C3', 22) + 0.15, (lt, t) => {   // click — dark. "It went dark. Really dark."
  P(nico, NSTAND, NROT + 0.6, 'idle', t, 'scared');
  camOn(nico, 'close', lt, 3.6, { yaw: 20, zoom: 1.25, up: -0.05, push: 0.9 });
  focus = NR.clone(); span = 10; ovKind = 'black'; ovT0 = WT('C3', 22) + 0.15;
}, 'roomBlack');
// ===== every window exploded with light =====
S(WT('C5', 7) - 0.2, (lt, t) => {   // the house blazes (outside)
  const k = clamp01(lt / 0.35); glowOverride.set(home, 12 * k); houseGlow('night'); beams.visible = k > 0.1; beams.children.forEach(b => (b.material.opacity = 0.32 * k));
  beams.position.set(0, 0, 0);
  cam(vlerp(HOMEF.clone().add(V(-24, 4.5, 9)), HOMEF.clone().add(V(-20, 4.8, 7)), sm(lt / 2.6)), HOMEF.clone().add(V(4, 6, 0)), 48);
  focus = HOMEF.clone(); span = 22; ovKind = 'flash'; ovT0 = WT('C5', 7) - 0.2; shake = 0.06 * clamp01(1 - lt);
}, 'night');
S(LE.C5 + 0.3, (lt, t) => {   // inside: Nico's room flooded with gold
  P(nico, NSTAND, NROT + 1.2, 'lookUpAwe', t, 'awe');
  camOn(nico, 'medium', lt, 1.6, { yaw: 10, zoom: 1.1, up: 0.0, push: 0.86 });
  focus = NR.clone(); span = 10;
}, 'roomBlaze');
// ===== the inspector drops his clipboard; the street comes out; an airplane flies around us =====
S(L.C6 - 0.1, (lt, t) => {
  glowOverride.set(home, 12); houseGlow('night');
  P(inspector, INSP, Math.PI / 2 - 0.2, 'dropBoard', lt * 1.3, 'shock');
  const fall = clamp01((lt - 0.35) / 0.4); show(clip, fall > 0 ? 0 : 1);
  camOn(inspector, 'medium', lt, 1.8, { yaw: 30, zoom: 1.2, up: 0.0 });
  focus = INSP.clone(); span = 12;
}, 'night');
S(WT('C6', 5) - 0.1, (lt, t) => {   // the whole street came outside
  glowOverride.set(home, 12); houseGlow('night'); beams.visible = true;
  folk.forEach((f, i) => { if (i < 20) { const p = V(-5 + (i % 5) * 2.6 + (i > 9 ? 1.2 : 0), 0.04, -12 + Math.floor(i / 5) * 6 + (i % 2) * 1.2); P(f, p, faceTo(p, HOMEF) + range(-0.2, 0.2) * 0, 'lookUpAwe', t + i * 0.3, 'awe'); } });
  P(nico, HOMEF.clone().add(V(-2, 0.04, 6)), -Math.PI / 2 - 0.3, 'lookUpAwe', t, 'awe');
  cam(vlerp(V(-10, 6.5, 26), V(-9, 6.8, 22), sm(lt / 2.2)), V(5, 5, -2), 48);
  focus = V(0, 0, 0); span = 26;
}, 'night');
S(WT('C6', 10) - 0.1, (lt, t) => {   // "And an airplane flew around us."
  glowOverride.set(home, 12); houseGlow('night'); beams.visible = true;
  flyAround(HOMEF, 46, 40, 2.4 + lt * 0.6, 0.6);
  cam(vlerp(HOMEF.clone().add(V(-60, 26, 30)), HOMEF.clone().add(V(-54, 27, 26)), sm(lt / 2.8)), HOMEF.clone().add(V(0, 18, 0)), 50);
  focus = HOMEF.clone(); span = 40;
}, 'night');
// ===== the truth: flashback =====
S(L.T1 - 0.2, (lt, t) => {   // little Nico, four, scared in bed; Mom and Dad each with a hand on the nightlight
  lie(littleNico, NR.clone().add(V(-2, 2.3, -2.2)), 'scared', 'lieHug');
  const b = nightL.getWorldPosition(new THREE.Vector3());
  { const mp = NLW.clone().add(V(-1.4, 0.04, -2.6)), dp = NLW.clone().add(V(2.0, 0.04, -2.8)); P(mom, mp, faceTo(mp, NLW), 'pour', t, 'proud'); P(dad, dp, faceTo(dp, NLW), 'pour', t + 0.4, 'proud'); }
  cam(vlerp(NR.clone().add(V(1.5, 7.6, 7.5)), NR.clone().add(V(0.8, 7.2, 6.4)), sm(lt / 3.6)), b.clone().add(V(0.5, 2.6, -1.2)), 48);
  focus = NR.clone(); span = 12; subj = [headOf(mom), headOf(dad)];
}, 'flash');
S(WT('T1', 13) - 0.1, (lt, t) => {   // "every bit of their glow, into one tiny bulb"
  const b = nightL.getWorldPosition(new THREE.Vector3()).add(V(0, 1.1, 0)); bulbMat.emissiveIntensity = 2.0 + 1.2 * sm(lt / 2); bulbLight.intensity = 16;
  { const mp = NLW.clone().add(V(-1.4, 0.04, -2.6)); P(mom, mp, faceTo(mp, NLW), 'pour', t, 'proud'); }
  cam(vlerp(b.clone().add(V(3.4, 1.4, 5.2)), b.clone().add(V(2.8, 1.2, 4.4)), sm(lt / 2.4)), b.clone().add(V(-0.8, 0.6, 0)), 42);
  focus = NR.clone(); span = 10; subj = [b];
}, 'flash');
S(WT('T1', 22) - 0.1, (lt, t) => {   // "So I'd never be scared." — little Nico falls asleep, smiling
  lie(littleNico, NR.clone().add(V(-2, 2.3, -2.2)), lt > 0.8 ? 'smile' : 'neutral', 'lie');
  const h = headOf(littleNico);
  cam(vlerp(h.clone().add(V(1.5, 3.6, 3.2)), h.clone().add(V(1.2, 3.0, 2.6)), sm(lt / 1.8)), h, 42);
  focus = NR.clone(); span = 10;
}, 'flash');
S(L.T2 - 0.1, (lt, t) => {   // "Our house was never dark." — the street, our house brightest
  glowOverride.set(home, 9); houseGlow('night'); beams.visible = false;
  cam(vlerp(V(-4, 22, 58), V(-2, 18, 44), sm(lt / 3)), V(6, 4, 0), 46);
  focus = V(0, 0, 10); span = 50;
}, 'night');
S(WT('T2', 5) - 0.1, (lt, t) => {   // "It was all just in my room." — Nico's window, warm
  glowOverride.set(home, 9); houseGlow('night');
  cam(vlerp(HOMEF.clone().add(V(-20, 6, 4)), HOMEF.clone().add(V(-17, 6.2, 3.4)), sm(lt / 1.8)), HOMEF.clone().add(V(2, 6.2, -1)), 42);
  focus = HOMEF.clone(); span = 14;
}, 'night');
// ===== now I sleep with the lights off =====
S(L.F1 - 0.2, (lt, t) => {
  lie(nico, BED_N, 'sleep', 'lie');
  cam(vlerp(NR.clone().add(V(3.5, 7.4, 4.5)), NR.clone().add(V(2.8, 7.0, 3.6)), sm(lt / 2)), BED_N.clone().add(V(0, 0.4, -2.4)), 44);
  focus = NR.clone(); span = 10; subj = [headOf(nico)];
}, 'roomCalm');
S(L.F2 - 0.1, (lt, t) => {   // "Mom says it was a really good bulb." — Mom in the doorway, smiling
  P(mom, NR.clone().add(V(5, 0.04, -1)), -0.9, 'idle', t, 'proud'); P(dad, NR.clone().add(V(7.4, 0.04, 0.6)), -0.9, 'handOnShoulder', t, 'smile');
  camOn(mom, 'medium', lt, 2.0, { yaw: 12, zoom: 1.35, up: 0.0, push: 0.9 });
  focus = NR.clone(); span = 12;
}, 'roomCalm');
S(LE.F2 + 0.3, (lt, t) => {   // end: the house glowing on the street, end card
  glowOverride.set(home, 9); houseGlow('night');
  cam(vlerp(HOMEF.clone().add(V(-30, 9, 14)), HOMEF.clone().add(V(-26, 9, 12)), sm(lt / 3)), HOMEF.clone().add(V(2, 6, 0)), 46);
  focus = HOMEF.clone(); span = 24; capOff = true; if (lt > 0.4) { ovKind = 'end'; ovT0 = LE.F2 + 0.7; }
}, 'night');

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); });
  folk.forEach(f => (f.keep = false)); plane.visible = false; beams.visible = false; smoke.forEach(s => (s.visible = false));
  porch.material.emissiveIntensity = 3; glowOverride.clear();
  shake = 0; subj = []; ovKind = ''; capOff = false;
  MODE = ''; applyMode(sh.mode);
  if (sh.mode === 'dusk' || sh.mode === 'night') porchL.intensity = 14;
  sh.fn(lt, t);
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
const NAMED = { nico, mom, dad, rose };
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
