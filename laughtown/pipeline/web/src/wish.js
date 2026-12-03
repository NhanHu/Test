// "The Wish Machine" — pick 1, 2 or 3. Whoever you pick gets one wish.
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
import WORDS from './wish_words.json';
import TIMING from './wish_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 4242;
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

CL.flex = loop3('flex', 0.9, { RightArm: [-20, 0, -95], LeftArm: [-20, 0, 95], Head: [0, -10, 0] }, { RightArm: [-30, 0, -100], LeftArm: [-30, 0, 100], Head: [0, 10, 0], pos: [0, 0.05, 0] });
CL.wave = loop3('wave', 0.6, { RightArm: [-150, 0, -30], LeftArm: [0, 0, 6], Head: [0, 0, 6] }, { RightArm: [-150, 0, -6], LeftArm: [0, 0, 6], Head: [0, 0, -6], pos: [0, 0.04, 0] });
CL.shyWave = loop3('shyWave', 1.0, { RightArm: [-70, 0, -10], LeftArm: [10, 0, 8], Head: [8, 16, 6], Torso: [3, 0, 0] }, { RightArm: [-74, 0, 6], LeftArm: [10, 0, 8], Head: [10, 12, 8], Torso: [4, 0, 0], pos: [0, 0.02, 0] });
CL.wishPray = loop3('wishPray', 1.6, { RightArm: [-100, 0, 24], LeftArm: [-100, 0, -24], Head: [-6, 0, 0], Torso: [-2, 0, 0] }, { RightArm: [-104, 0, 26], LeftArm: [-104, 0, -26], Head: [-8, 0, 0], Torso: [-3, 0, 0], pos: [0, 0.03, 0] });
CL.liftOne = loop3('liftOne', 1.2, { RightArm: [-172, 0, -4], LeftArm: [-10, 0, 40], Torso: [-4, 0, 0], Head: [-16, 0, 0], LeftLeg: [-10, 0, 0], RightLeg: [10, 0, 0] }, { RightArm: [-174, 0, -4], LeftArm: [-14, 0, 46], Torso: [-5, 0, 0], Head: [-18, 0, 0], LeftLeg: [-10, 0, 0], RightLeg: [10, 0, 0], pos: [0, 0.04, 0] });
CL.iceCream = loop3('iceCream', 1.4, { RightArm: [-112, 0, 30], LeftArm: [0, 0, 6], Head: [6, 10, 0] }, { RightArm: [-116, 0, 32], LeftArm: [0, 0, 6], Head: [8, 12, 0], pos: [0, 0.02, 0] });
CL.shock2 = loop3('shock2', 0.5, { RightArm: [-100, 0, 20], LeftArm: [-30, 0, 30], Torso: [-6, 0, 0], Head: [-8, 0, 0] }, { RightArm: [-104, 0, 22], LeftArm: [-34, 0, 34], Torso: [-7, 0, 0], Head: [-10, 0, 0], pos: [0, 0.03, 0] });
CL.reachDoor = loop3('reachDoor', 1.0, { RightArm: [-84, 0, 6], LeftArm: [0, 0, 6], Torso: [6, 0, 0], Head: [4, 0, 0] }, { RightArm: [-86, 0, 6], LeftArm: [0, 0, 6], Torso: [7, 0, 0], Head: [5, 0, 0] });
CL.kick = loop3('kick', 0.5, { LeftLeg: [-40, 0, 10], RightLeg: [20, 0, -10], LeftArm: [0, 0, 20], RightArm: [0, 0, -20] }, { LeftLeg: [20, 0, 10], RightLeg: [-40, 0, -10], LeftArm: [0, 0, 20], RightArm: [0, 0, -20] });
CL.superman = loop3('superman', 1.2, { RightArm: [-170, 0, -6], LeftArm: [-170, 0, 6], Torso: [70, 0, 0], Head: [-50, 0, 0], LeftLeg: [10, 0, 0], RightLeg: [14, 0, 0] }, { RightArm: [-172, 0, -6], LeftArm: [-172, 0, 6], Torso: [72, 0, 0], Head: [-52, 0, 0], LeftLeg: [14, 0, 0], RightLeg: [10, 0, 0], pos: [0, 0.2, 0] });
CL.holdString = loop3('holdString', 2.4, { RightArm: [-120, 0, -10], LeftArm: [0, 0, 6], Head: [-10, 0, 0] }, { RightArm: [-122, 0, -10], LeftArm: [0, 0, 6], Head: [-12, 4, 0], pos: [0, 0.02, 0] });
CL.sadIdle = loop3('sadIdle', 2.4, { RightArm: [4, 0, -4], LeftArm: [4, 0, 4], Head: [18, 0, 0], Torso: [6, 0, 0] }, { RightArm: [4, 0, -4], LeftArm: [4, 0, 4], Head: [20, 6, 0], Torso: [7, 0, 0], pos: [0, -0.03, 0] });

// ---------------------------------------------------------------- cast
const max = makeChar({ kid: true, skin: '#EDBB8E', shirt: '#E5533D', sleeves: true, pants: '#2E3A5C', shoes: '#F4F4F4', hair: 'Cap', hairColor: '#4A2E1E', band: '#C0392B', face: 'grin' });
const zoe = makeChar({ kid: true, skin: '#B97A48', shirt: '#9B5DE5', sleeves: false, pants: '#5C3D8A', shoes: '#ffffff', hair: 'SpaceBuns', hairColor: '#2A1B12', face: 'smile' });
const leo = makeChar({ kid: true, skin: '#F6D2B0', shirt: '#F2B632', sleeves: true, pants: '#3B6EA8', shoes: '#F4F4F4', hair: 'Short', hairColor: '#C98B3A', face: 'smile' });
const ben = makeChar({ kid: true, skin: '#D9A066', shirt: '#3D7BF0', sleeves: false, pants: '#3B3B44', hair: 'Spiky', hairColor: '#17151a', face: 'grin' });
const zmom = makeChar({ skin: '#B97A48', shirt: '#47B26B', sleeves: false, pants: '#2F5D50', hair: 'Bun', hairColor: '#2A1B12', face: 'bored' });
const KIDS = [max, zoe, leo], KCOL = ['#E5533D', '#9B5DE5', '#F2B632'], KNAME = ['MAX', 'ZOE', 'LEO'];
const cone = hold(max, kit.IceCream, {}, [Math.PI / 2, 0, 0], 0.9);
const coinL = hold(leo, kit.Coin, {}, [0, 0, 0], 1.1);
const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F', '#D0D0D0'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob', 'Buzz', 'SpaceBuns', 'TallBun', 'Messy'];
const folk = [];
for (let i = 0; i < 24; i++) { const kid = i % 3 !== 0; folk.push(makeChar({ kid, skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.5, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'neutral', scale: kid ? range(0.92, 1.0) : range(0.95, 1.03) })); }
function bigArms(ch, k) { for (const a of [ch.lArm, ch.rArm]) a.scale.set(1 + 0.75 * k, 1 + 0.22 * k, 1 + 0.75 * k); ch.torso.scale.set(1 + 0.18 * k, 1, 1 + 0.18 * k); }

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
  scatter(kit.Pine, pines); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); scatter(kit.Bush, bushes);
  const clouds = []; for (let i = 0; i < 14; i++) clouds.push({ pos: V(range(-220, 220), range(70, 110), range(-300, 100)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-120, -260, 110], [120, -280, 120], [0, -330, 140]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
  for (const [x, z, r] of [[-30, 32, 0.2], [34, 31, -0.1]]) { const c = meshGroup(kit.Car, { CarBody: pick(['#3D7BF0', '#F2B632', '#47B26B']) }); c.position.set(x, 0.04, z); c.rotation.y = Math.PI / 2 + r; scene.add(c); }
}
// ---------------------------------------------------------------- the machine, its screen, the door house, the bush, the school sign
const M0 = V(0, 0, -4);
const machine = meshGroup(kit.WishMachine); machine.position.copy(M0); scene.add(machine);
const MP = (x, y, z) => M0.clone().add(V(x, y, z));          // machine-local point (machine faces +z)
const SCR = {};
function scrTex(key) {
  if (SCR[key]) return SCR[key];
  const lines = {
    idle: [['★ WISH ★', 120, '#FFE23B'], ['INSERT COIN', 64, '#ffffff']],
    rule: [['1 COIN', 110, '#ffffff'], ['=', 70, '#FFE23B'], ['1 WISH', 110, '#ffffff']],
    catch: [['WISH', 96, '#ffffff'], ['GRANTED*', 96, '#7CFFB2'], ['*not the way you meant it', 40, '#FF8A8A']],
    max: [['STRONGEST KID', 70, '#ffffff'], ['IN THE WORLD', 70, '#ffffff'], ['✓ GRANTED', 90, '#7CFFB2']],
    zoe: [['FLY', 140, '#ffffff'], ['✓ GRANTED', 90, '#7CFFB2']],
    leo: [['PROCESSING', 80, '#ffffff'], ['. . .', 90, '#FFE23B']],
    off: [],
    nobody: [['NOBODY HAS', 72, '#ffffff'], ['EVER WISHED', 72, '#ffffff'], ['FOR SOMEONE', 72, '#FFE23B'], ['ELSE.', 72, '#FFE23B']],
    fixed: [['ALL WISHES', 80, '#ffffff'], ['FIXED ♥', 100, '#FF8AC8']],
  }[key];
  const tx = canvasTex(640, 420, (g, w, h) => {
    g.fillStyle = key === 'off' ? '#05040a' : '#140c2e'; g.fillRect(0, 0, w, h);
    if (key !== 'off') { g.strokeStyle = 'rgba(160,120,255,0.25)'; g.lineWidth = 2; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
    const tot = lines.reduce((a, l) => a + l[1] * 1.12, 0); let y = h / 2 - tot / 2;
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (const [s, sz, c] of lines) { g.font = `900 ${sz}px Cap`; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 18; g.fillText(s, w / 2, y); y += sz * 1.12; }
  });
  tx.colorSpace = THREE.SRGBColorSpace; SCR[key] = tx; return tx;
}
const scrMat = new THREE.MeshBasicMaterial({ map: scrTex('idle'), toneMapped: false });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.36), scrMat); screen.position.copy(MP(0, 5.2, 1.77)); scene.add(screen);
function setScreen(key, bright = 1) { scrMat.map = scrTex(key); scrMat.color.setScalar(bright * 1.15); }
const COIN = meshGroup(kit.Coin); scene.add(COIN); COIN.visible = false;
const SLOT = MP(-1.0, 3.2, 2.15), TRAY = MP(1.0, 2.1, 2.1);
// a house off the square with a door Max can rip off
const DH = V(-30, 0, 8);
{ const g = meshGroup(kit.House_A, { Wall: '#F2D4A0', Roof: '#8A4A3A', Door: '#B5533C' }); g.position.copy(DH); g.rotation.y = Math.PI / 2; scene.add(g); }
const door = meshGroup(kit.DoorSlab); door.scale.set(0.76, 0.7, 1); scene.add(door);
const DOORH = V(-25.4, 0.72, 11.15);                       // hinge
function setDoor(k, t) { // 0 = closed, >0 flying off toward the street
  if (k <= 0) { door.position.copy(DOORH); door.rotation.set(0, Math.PI / 2, 0); return; }
  door.position.copy(DOORH).add(V(14 * k, 9 * k - 9 * k * k * 0.9, -2 * k)); door.rotation.set(k * 6, Math.PI / 2 + k * 3, k * 4);
}
const BUSH = V(-16, 0, 25);
{ const b = meshGroup(kit.Bush); b.position.copy(BUSH); b.scale.setScalar(1.6); scene.add(b); }
const signT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#F2C230'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1E1A2B'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1E1A2B'; g.font = '900 96px Cap'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SCHOOL →', w / 2, h / 2 + 4); });
{ const s = new THREE.Mesh(new THREE.BoxGeometry(5, 2.5, 0.2), [mat('c', '#1E1A2B'), mat('c', '#1E1A2B'), mat('c', '#1E1A2B'), mat('c', '#1E1A2B'), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.7 }), mat('c', '#F2C230')]); s.position.set(22, 6.2, 29.5); s.castShadow = true; scene.add(s);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), mat('c', '#8A8F98')); pole.position.set(22, 3, 29.4); scene.add(pole); }
const strMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), mat('c', '#f4f4f4')); scene.add(strMesh); strMesh.visible = false;
function stringBetween(a, b) { const d = b.clone().sub(a); strMesh.visible = true; strMesh.position.copy(a).addScaledVector(d, 0.5); strMesh.scale.set(1, d.length(), 1); strMesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
const footP = ch => ch.root.getObjectByName('LeftLeg').localToWorld(V(0, -1.5, 0));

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
  warm: gradientTex([[0, '#5ea6ee'], [0.42, '#9fcdf3'], [0.78, '#f6dcbc'], [1, '#ffcf9e']]),
  red: gradientTex([[0, '#1a0508'], [0.35, '#5a0d14'], [0.7, '#a3201c'], [1, '#e0553a']]),
};
let MODE = '', REDK = 0;
function applyMode(m) {
  MODE = m;
  const set = (bg, fog, hc, hg, hi, sc, si, env, exp, bs, bt) => {
    scene.background = SKY[bg]; scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = env;
    renderer.toneMappingExposure = exp; bloom.strength = bs; bloom.threshold = bt;
  };
  if (m === 'day') set('warm', [0xf3d8bc, 120, 480], 0xffe2c4, 0x7d8a5a, 1.05, 0xffc27e, 3.1, 0.28, 0.93, 0.28, 1.04);
  if (m === 'red') set('red', [0x6a1a1a, 50, 260], 0xffa090, 0x5a2020, 1.15, 0xff6a4a, 2.2, 0.14, 1.04, 0.5, 0.95);
  if (m === 'mix') { set('warm', [0xf0b98e, 60, 320], 0xffc9a0, 0x8a5a40, 1.05, 0xffb470, 3.3, 0.28, 1.02, 0.4, 1.0);
    const k = REDK; scene.background = k > 0.5 ? SKY.red : SKY.warm; hemi.color.set(0xffc9a0).lerp(new THREE.Color(0xff7a6a), k); hemi.intensity = lerp(1.05, 0.75, k); sun.color.set(0xffb470).lerp(new THREE.Color(0xff5a3a), k); sun.intensity = lerp(3.3, 1.6, k); scene.fog.color.set(0xf0b98e).lerp(new THREE.Color(0x6a1a1a), k); }
  rim.intensity = m === 'red' ? 3.0 : 2.6; rim.color.set(m === 'red' ? 0xff6a5a : 0xffd9a8);
  grade.uniforms.sat.value = 1.2; grade.uniforms.vig.value = m === 'red' ? 0.5 : 0.36;
}

// ---------------------------------------------------------------- overlays
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(12*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(0,0,0,.05),rgba(0,0,0,.7))}
#ov .flash{position:absolute;inset:0}
#ov .badge{position:absolute;transform:translate(-50%,-50%);border-radius:50%;border:calc(10*100vw/1080) solid #fff;display:flex;align-items:center;justify-content:center;font-weight:900;box-shadow:0 calc(10*100vw/1080) 0 rgba(0,0,0,.35)}
#ov .name{position:absolute;transform:translate(-50%,0);font-weight:900;-webkit-text-stroke:calc(8*100vw/1080) #111;paint-order:stroke fill;white-space:nowrap}
`; document.head.appendChild(css);
const px = n => `calc(${n}*100vw/1080)`;
let BADGES = null;   // {k: [0..1 per kid], t0} when the pick badges are up
function badgeHTML(i, x, y, s, extra = '') {
  return `<div class="badge" style="left:${x}%;top:${y}%;width:${px(170 * s)};height:${px(170 * s)};background:${KCOL[i]};font-size:${px(120 * s)};${extra}">${i + 1}</div>`;
}
function proj(p) { const v = p.clone().project(camera); return [(v.x + 1) * 50, (1 - v.y) * 50]; }
function overlay(kind, t, lt) {
  let h = '';
  if (BADGES) KIDS.forEach((c, i) => { const k = BADGES.k[i]; if (k <= 0) return; const [x, y] = proj(headOf(c).add(V(0, 2.6 * c.holder.scale.y, 0)));
    const pop = lerp(1.5, 1, ease(clamp01(k / 0.6))) * (BADGES.hi === i ? 1.25 : 1); h += badgeHTML(i, x, y, pop, `opacity:${clamp01(k * 3)}`);
    if (BADGES.names) h += `<div class="name" style="left:${x}%;top:${y + 6.2}%;font-size:${px(52)};color:${KCOL[i]}">${KNAME[i]}</div>`; });
  if (kind === 'pick') {
    const k = clamp01(lt / 0.3);
    h += `<div class="t" style="top:5%;font-size:${px(118)};opacity:${k};transform:scale(${lerp(1.3, 1, ease(k))})">PICK ONE</div>`;
  }
  if (kind === 'count') {
    const n = 5 - Math.floor(lt), f = lt % 1, s = lerp(1.6, 1, ease(clamp01(f / 0.25)));
    h += `<div class="t" style="top:5%;font-size:${px(118)}">PICK ONE</div>`;
    if (n >= 1) h += `<div class="t" style="top:60%;font-size:${px(260)};color:#FFE23B;transform:scale(${s});opacity:${1 - clamp01((f - 0.8) / 0.2) * 0.4}">${n}</div>`;
  }
  if (kind === 'num') {   // "#1 MAX" title card
    const i = ovIdx, k = clamp01(lt / 0.25), s = lerp(1.6, 1, ease(k));
    h += `<div class="shade" style="opacity:${0.6 * k}"></div>` + badgeHTML(i, 50, 30, 2.0 * s, `opacity:${k}`) +
      `<div class="t" style="top:42%;font-size:${px(150)};color:${KCOL[i]};opacity:${clamp01((lt - 0.15) / 0.2)}">${KNAME[i]}</div>`;
  }
  if (kind === 'verdict') {
    const i = ovIdx, good = i === 2, k = clamp01(lt / 0.2), s = lerp(2.4, 1, ease(k));
    h += badgeHTML(i, 50, 14, 1.2, `opacity:${k}`) + `<div class="t" style="top:20%;font-size:${px(180)};transform:scale(${s}) rotate(-8deg);opacity:${k};color:${good ? '#7CFFB2' : '#FF4A3A'}">${good ? '✓ WIN' : '✗ FAIL'}</div>`;
  }
  if (kind === 'flash' || kind === 'flashG') { const c = kind === 'flash' ? '#fff6e0' : '#f0e0ff'; h += `<div class="flash" style="background:${c};opacity:${clamp01(1 - lt / 0.45)}"></div>`; }
  if (kind === 'end') {
    const k = clamp01(lt / 0.35), s = lerp(1.25, 1, k);
    h += `<div class="shade" style="opacity:${k * 0.8}"></div>
      <div class="t" style="top:5%;font-size:${px(92)};opacity:${k};transform:scale(${s})">Who did you pick?</div>
      <div class="t" style="top:80%;font-size:${px(66)};line-height:1.15;opacity:${clamp01((lt - 0.8) / 0.3)}">What would <span style="color:#FFE23B">YOU</span><br>wish for? 👇</div>`;
  }
  ov.innerHTML = h;
}
let ovIdx = 0;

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

let MACHINE_DARK = false;
// ---------------------------------------------------------------- atmosphere: floating motes, god rays, zoom-blur transitions
function motes(t, hex = '#fff1c4', n = 26, op = 0.4) {   // soft glowing dust drifting in front of the camera
  const f = camera.getWorldDirection(new THREE.Vector3()), r = V(0, 1, 0).cross(f).normalize(), u = f.clone().cross(r).normalize();
  for (let i = 0; i < n; i++) { const d = 2.5 + hash(i) * 9, x = (hash(i + 31) - 0.5) * d * 0.9, y0 = (hash(i + 77) - 0.5) * d * 1.5;
    const y = ((y0 / (d * 1.5) + 0.5 + t * (0.03 + 0.04 * hash(i + 5))) % 1 - 0.5) * d * 1.5;
    const p = camera.position.clone().addScaledVector(f, d).addScaledVector(r, x + Math.sin(t * 0.7 + i) * 0.15).addScaledVector(u, y);
    spr(p, 0.025 * d * (0.6 + hash(i + 3)), hex, op * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7)))); }
}
const rayTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
const RAYS = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 1, 24, 1, true), new THREE.MeshBasicMaterial({ map: rayTex, color: '#fff1c8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.visible = false; scene.add(m); RAYS.push(m); }
function godRay(i, base, h, r, op, hex = '#fff1c8') { const m = RAYS[i]; m.visible = true; m.position.copy(base).add(V(0, h / 2, 0)); m.scale.set(r * 0.35, h, r * 0.35); m.material.opacity = op * 0.5; m.material.color.set(hex); }
const zoomPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, amt: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float amt;varying vec2 vUv;void main(){vec2 c=vec2(.5,.48);vec2 d=vUv-c;vec4 s=vec4(0.);for(int i=0;i<16;i++){float k=float(i)/15.;s+=texture2D(tDiffuse,c+d*(1.-amt*k));}gl_FragColor=s/16.;}' });
composer.addPass(zoomPass);
// ---------------------------------------------------------------- shots
const PL = [V(-3.0, 0.04, 7), V(0, 0.04, 7.5), V(3.0, 0.04, 7)];      // the pick line-up in front of the machine
const CUTZ = new Set();          // shot start times that get a zoom-blur transition
const SZ = (t0, fn, md = 'day') => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
function lineup(t, lt, faces = ['grin', 'smile', 'smile'], clips = ['flex', 'wave', 'shyWave']) { KIDS.forEach((c, i) => P(c, PL[i], -0.18 * (i - 1), clips[i], t + i * 0.3, faces[i])); }
function crowdRing(n, t, face = 'neutral', clip = 'idle', o = {}) {
  for (let i = 0; i < n; i++) { const f = folk[i], a = -1.1 + (i / (n - 1)) * 2.2 + (hash(i) - 0.5) * 0.08, r = (o.r || 15) + (i % 3) * 3.2;
    const p = M0.clone().add(V(Math.sin(a) * r, 0.04, Math.cos(a) * r)); if (o.skip && o.skip(p)) continue;
    P(f, p, faceTo(p, M0) + (hash(i + 3) - 0.5) * 0.3, typeof clip === 'function' ? clip(i) : clip, t + i * 0.37, typeof face === 'function' ? face(i) : face); }
}
const kidHead = i => headOf(KIDS[i]);
const WT2 = (l, i) => WT(l, i);

// ===== PICK (0 – 12.2) =====
S(0, (lt, t) => {   // aerial dive from above the town, through the rooftops, down onto the three kids
  setScreen('idle'); lineup(t, lt); crowdRing(20, t, 'smile', 'idle', { r: 19, skip: q => q.z > 2 });
  const k = sm(clamp01(lt / 1.75)), k2 = Math.pow(k, 0.8);
  const pos = vlerp(V(60, 95, 140), V(0, 5.2, 30), k2).add(V(Math.sin(k * Math.PI) * -18, Math.sin(k * Math.PI) * 6, 0));
  const look = vlerp(V(0, 0, -10), V(0, 3.6, 7), k);
  cam(pos, look, lerp(58, 40, k)); zoomPass.uniforms.amt.value = 0.08 * Math.sin(Math.PI * clamp01(lt / 1.75)) ** 2;
  focus = V(0, 0, 4); span = lerp(70, 18, k); subj = lt > 1.4 ? [kidHead(1)] : [];
  BADGES = { k: [1, 2, 4].map(w => t - WT('P1', w) + 0.05), hi: -1 };
  godRay(0, M0.clone().add(V(0, 0, 0)), 70, 7, 0.22);
  if (lt > 1.7) ovKind = 'pick'; ovT0 = 1.7;
});
S(WT('P1', 5) - 0.1, (lt, t) => {   // "Whoever you pick gets one wish." — slow push across the line-up, badges up
  setScreen('idle'); lineup(t, lt); crowdRing(20, t, 'smile', 'idle', { r: 19, skip: q => q.z > 2 });
  cam(vlerp(V(-1.5, 5.2, 30), V(1.0, 4.8, 28), sm(lt / 4)), V(0, 3.6, 7), 40);
  focus = V(0, 0, 6); span = 16; subj = [kidHead(1)];
  BADGES = { k: [9, 9, 9], hi: -1, names: true }; ovKind = 'pick'; ovT0 = -9; godRay(0, M0.clone(), 70, 7, 0.2);
});
S(LE.P2 + 0.15, (lt, t) => {   // countdown 5..1 — each kid begs for the pick as it counts
  setScreen('idle'); const n = Math.floor(lt), hi = n % 3;
  lineup(t, lt, ['grin', 'smile', 'smile'].map((f, i) => (i === hi ? 'laugh' : f)), ['flex', 'wave', 'shyWave'].map((c, i) => (i === hi ? 'cheer' : c)));
  crowdRing(20, t, 'smile', 'idle', { r: 19, skip: q => q.z > 2 });
  cam(vlerp(V(0, 5.0, 29), V(0, 4.6, 26.5), sm(lt / 5.2)), V(0, 3.6, 7), 40);
  focus = V(0, 0, 6); span = 16; subj = [kidHead(1)];
  BADGES = { k: [9, 9, 9], hi, names: true }; ovKind = 'count'; ovT0 = LE.P2 + 0.15; godRay(0, M0.clone(), 70, 7, 0.2);
});
S(L.P3 - 0.05, (lt, t) => {   // "Got it? Remember your number." — camera rises up past them toward the machine
  setScreen('idle'); lineup(t, lt, ['smile', 'smile', 'smile'], ['idle', 'idle', 'idle']); crowdRing(20, t, 'smile', 'idle', { r: 19, skip: q => q.z > 2 });
  const k = sm(lt / 2.2); cam(vlerp(V(0, 4.6, 26.5), V(0, 10, 20), k), vlerp(V(0, 3.6, 7), MP(0, 6, 0), k), 42);
  focus = V(0, 0, 4); span = 18; subj = [kidHead(1)];
  BADGES = { k: [9, 9, 9].map(v => v * (1 - k)), hi: -1, names: true };
});
// ===== THE MACHINE =====
SZ(L.W1 - 0.1, (lt, t) => {   // "Yesterday, a wish machine landed in the middle of our town." — it drops out of the sky in a beam of light
  const land = WT('W1', 6) - (L.W1 - 0.1), k = clamp01(lt / land);
  machine.position.copy(M0).add(V(0, 60 * (1 - k) * (1 - k), 0)); screen.position.copy(MP(0, 5.2, 1.77)).add(V(0, 60 * (1 - k) * (1 - k), 0)); setScreen('idle', k > 0.99 ? 1 : 0.3);
  crowdRing(24, t, lt > land ? 'awe' : 'shock', lt > land ? 'lookUp' : 'shock');
  godRay(0, M0.clone(), 120, 6 + 2 * k, 0.35 + 0.3 * (lt > land ? clamp01(1 - (lt - land) / 1.5) : k));
  const after = lt - land; if (after > 0 && after < 0.8) { shock(M0.clone().add(V(0, 0.3, 0)), after / 0.8, '#ffe8b0'); shake = 0.3 * (1 - after / 0.8); }
  if (after > 0) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, d = 4 + after * 9; spr(M0.clone().add(V(Math.cos(a) * d, 0.6 + hash(i) * 1.5, Math.sin(a) * d)), 2.2 * clamp01(1 - after / 1.8), '#e8d6b8', 0.5 * clamp01(1 - after / 1.8)); }
  cam(vlerp(V(-20, 7, 34), V(-16, 6, 30), sm(lt / 3)), M0.clone().add(V(0, 6 + 10 * (1 - k), 0)), 48);
  focus = M0.clone(); span = 30; if (after > 0 && after < 0.3) { ovKind = 'flash'; ovT0 = L.W1 - 0.1 + land; }
});
S(L.W2 - 0.1, (lt, t) => {   // "One coin." — macro on the coin slot
  setScreen('idle'); const k = clamp01(lt / 0.8); COIN.visible = true;
  COIN.position.copy(SLOT).add(V(0.0, 0.0, 1.4 * (1 - k))); COIN.rotation.set(0, 0, Math.PI / 2 + lt * 0.5); COIN.scale.setScalar(1.2);
  cam(vlerp(SLOT.clone().add(V(2.2, 0.9, 4.2)), SLOT.clone().add(V(1.5, 0.6, 3.0)), sm(lt / 1.2)), SLOT.clone().add(V(0.2, 0, 0.4)), 40);
  focus = M0.clone(); span = 10; subj = [SLOT.clone()];
});
S(WT('W2', 2) - 0.1, (lt, t) => {   // "One wish. But there's a catch. It always grants your wish... just not the way you meant it." — the screen
  const tc = WT('W2', 4) - (WT('W2', 2) - 0.1), tg = WT('W2', 8) - (WT('W2', 2) - 0.1);
  setScreen(lt < tc ? 'rule' : 'catch', lt > tc && lt < tc + 0.25 ? 0.4 + 0.6 * hash(Math.floor(t * 30)) : 1);
  crowdRing(24, t, 'curious', 'idle');
  const sc = MP(0, 5.2, 1.77);
  cam(vlerp(sc.clone().add(V(0.0, -0.3, 7.5)), sc.clone().add(V(0, -0.1, 4.6)), sm(lt / 4.5)), sc, 40);
  focus = M0.clone(); span = 12; subj = [sc]; if (lt > tg) swirl(sc.clone().add(V(0, 0, 0.5)), t, '#ffe7a0', 2.4, 14, 1.2);
});
// ===== #1 MAX =====
SZ(L.N1 - 0.25, (lt, t) => {   // "Number one. Max." — title card over Max
  setScreen('idle'); P(max, MP(-1.2, 0.04, 6.2), 0.15, 'flex', t, 'grin'); crowdRing(24, t, 'smile', 'idle');
  camOn(max, 'full', lt, 1.5, { yaw: 20, zoom: 0.9, push: 0.85 }); ovKind = 'num'; ovIdx = 0; ovT0 = L.N1 - 0.2;
  focus = M0.clone(); span = 12;
});
S(L.M1 - 0.1, (lt, t) => {   // "He wished to be the strongest kid in the world." — hands together at the machine, the wish fires
  const tw = WT('M1', 4) - (L.M1 - 0.1); setScreen(lt > tw ? 'max' : 'idle');
  const mp = MP(-1.0, 0.04, 4.6); P(max, mp, Math.PI, 'wishPray', t, lt > tw ? 'grin' : 'determined'); bigArms(max, sm((lt - tw - 0.2) / 0.6));
  if (lt > tw) { swirl(headOf(max).add(V(0, -1, 0)), t, '#ffe7a0', 2.0, 22, 3); glowL(headOf(max).add(V(0, 1, 2)), '#ffd27a', 50); }
  cam(vlerp(MP(-10, 5.2, 16), MP(-9, 5.0, 14.5), sm(lt / 2.4)), MP(-0.8, 4.2, 4.4), 44);
  focus = mp.clone(); span = 12; subj = [headOf(max)]; if (lt > tw && lt < tw + 0.4) { ovKind = 'flash'; ovT0 = t - lt + tw; }
});
const CARP = V(14, 0.04, 14);
const liftCar = meshGroup(kit.Car, { CarBody: '#3D7BF0' }); scene.add(liftCar); liftCar.visible = false;
S(L.M2 - 0.1, (lt, t) => {   // "And it worked. He lifted a car with one hand." — car over his head, the crowd gasps
  setScreen('max'); bigArms(max, 1); P(max, CARP, 0.4, 'liftOne', t, 'laugh');
  const k = sm(clamp01((lt - 0.8) / 0.8)); liftCar.visible = true;
  const hp = handP(max); liftCar.position.copy(vlerp(CARP.clone().add(V(3.2, 0, 2.5)), hp.clone().add(V(0, 0.6, 0)), k)); liftCar.rotation.set(0, 0.6, 0.15 * k);
  crowdRing(24, t, 'shock', 'shock', { skip: q => q.distanceTo(CARP) < 7 });
  cam(vlerp(CARP.clone().add(V(-5, 2.6, 20)), CARP.clone().add(V(-4, 2.2, 18)), sm(lt / 2.6)), CARP.clone().add(V(0, 5.5 + 2 * k, 0)), 50);
  focus = CARP.clone(); span = 16; subj = [headOf(max)];
});
S(L.M3 - 0.1, (lt, t) => {   // "Then he tried to eat his ice cream. Crushed."
  bigArms(max, 1); const mp = V(8, 0.04, 20); const tc = WT('M3', 8) - (L.M3 - 0.1) - 0.08;
  P(max, mp, -0.3, lt < tc ? 'iceCream' : 'shock2', t, lt < tc ? 'grin' : 'shock');
  if (lt < tc) show(cone); else { const h = handP(max), k = lt - tc; for (let i = 0; i < 18; i++) { const a = hash(i) * 6.28, d = k * 3 * (0.4 + hash(i + 4)); spr(h.clone().add(V(Math.cos(a) * d, 0.5 + Math.sin(a) * d * 0.6 - k * k * 4, Math.sin(a * 1.3) * d)), 0.35, i % 2 ? '#F7A8C8' : '#A8F0D0', clamp01(1 - k / 1.2)); } }
  camOn(max, 'full', lt, 2.0, { yaw: 25, zoom: 0.95, push: 0.85 }); shake = lt > tc && lt < tc + 0.3 ? 0.12 : 0;
  focus = mp.clone(); span = 10;
});
S(WT('M3', 9) - 0.1, (lt, t) => {   // "He tried to open a door. Gone."
  bigArms(max, 1); const mp = V(-22.6, 0.74, 9.0); const tg = WT('M3', 15) - (WT('M3', 9) - 0.1) - 0.1;
  P(max, mp, -Math.PI / 2 - 0.35, lt < tg ? 'reachDoor' : 'shock2', t, lt < tg ? 'smile' : 'shock'); setDoor(lt < tg ? 0 : sm(clamp01((lt - tg) / 1.0)), t);
  cam(vlerp(V(-14, 4.6, -1), V(-15, 4.4, 0.5), sm(lt / 2.5)), V(-23.4, 2.8, 10.0), 44); if (lt > tg && lt < tg + 0.4) shake = 0.15;
  focus = mp.clone(); span = 14; subj = [headOf(max)];
});
const HF = V(-11, 0.04, 22);
S(WT('M3', 16) - 0.1, (lt, t) => {   // "He tried to high five his best friend." — and launches him
  bigArms(max, 1); const th = WT('M3', 20) - (WT('M3', 16) - 0.1);
  P(max, HF, Math.PI / 2, 'highFive', t, 'grin');
  const bp = HF.clone().add(V(3.0, 0, 0));
  if (lt < th) P(ben, bp, -Math.PI / 2, 'highFive', t, 'grin');
  else { const k = clamp01((lt - th) / 0.9); const p = vlerp(bp, BUSH.clone().add(V(0, 1.5, 0)), k).add(V(0, Math.sin(k * Math.PI) * 9, 0)); P(ben, p, -Math.PI / 2, 'fall', t, 'shock'); ben.holder.rotation.x = -k * 7; }
  if (lt > th && lt < th + 0.4) { const m = handP(max); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; spr(m.clone().add(V(0, Math.cos(a), Math.sin(a)).multiplyScalar(1.4 * (lt - th) / 0.4)), 0.35, '#fff1c4', 1 - (lt - th) / 0.4); } }
  cam(vlerp(HF.clone().add(V(-1, 6.5, 22)), HF.clone().add(V(-2, 6.8, 20.5)), sm(lt / 2.2)), HF.clone().add(V(-1.5, 3.6, 0.5)), 50);
  focus = HF.clone(); span = 14; subj = [headOf(max)];
});
S(L.M4 - 0.1, (lt, t) => {   // "His best friend is still in the bushes." — legs sticking out of the bush
  bigArms(max, 1); place(ben, BUSH.x, 5.4, BUSH.z, 0.4); pose(ben, 'kick', t, 'shock'); ben.holder.rotation.x = Math.PI;
  P(max, BUSH.clone().add(V(5.2, 0, 1.5)), faceTo(BUSH.clone().add(V(5.2, 0, 1.5)), BUSH.clone().add(V(0, 0, 6))), 'shrug', t, 'sad');
  cam(vlerp(BUSH.clone().add(V(2.6, 4.6, 18)), BUSH.clone().add(V(2.4, 4.2, 16)), sm(lt / 2.6)), BUSH.clone().add(V(2.4, 3.0, 0)), 44);
  focus = BUSH.clone(); span = 12; subj = [BUSH.clone().add(V(0, 3, 0))];
  if (lt > 1.3) { ovKind = 'verdict'; ovIdx = 0; ovT0 = L.M4 + 1.2; }
});
// ===== #2 ZOE =====
SZ(L.N2 - 0.25, (lt, t) => {   // "Number two. Zoe."
  setScreen('idle'); P(zoe, MP(1.2, 0.04, 6.2), -0.15, 'wave', t, 'smile'); crowdRing(24, t, 'smile', 'idle');
  camOn(zoe, 'full', lt, 1.5, { yaw: -20, zoom: 0.9, push: 0.85 }); ovKind = 'num'; ovIdx = 1; ovT0 = L.N2 - 0.2;
  focus = M0.clone(); span = 12;
});
S(L.Z1 - 0.1, (lt, t) => {   // "She wished she could fly." — the wish fires, she lifts off the ground
  const tw = WT('Z1', 3) - (L.Z1 - 0.1); setScreen(lt > tw ? 'zoe' : 'idle');
  const zp = MP(1.0, 0.04 + Math.max(0, lt - tw) * 1.8, 4.6); P(zoe, zp, Math.PI, lt > tw ? 'float' : 'wishPray', t, lt > tw ? 'awe' : 'determined');
  if (lt > tw) { swirl(headOf(zoe).add(V(0, -1.5, 0)), t, '#e6c8ff', 2.0, 22, 3); glowL(headOf(zoe).add(V(0, 1, 2)), '#d8b0ff', 50); }
  cam(vlerp(MP(10, 4.4, 16), MP(9, 5.0, 14.5), sm(lt / 2)), zp.clone().add(V(0, 3.6, 0)), 44);
  focus = M0.clone(); span = 12; subj = [headOf(zoe)]; if (lt > tw && lt < tw + 0.4) { ovKind = 'flash'; ovT0 = t - lt + tw; }
});
S(L.Z2 - 0.1, (lt, t) => {   // "And she flew. Over the houses, over the trees, over everything." — a soaring aerial chase
  const k = lt / 5.0, x = lerp(0, 120, k), y = 10 + 30 * sm(clamp01(k * 1.3)), z = lerp(4, -40, k);
  const zp = V(x, y + Math.sin(t * 2) * 0.4, z); P(zoe, zp, faceTo(V(0, 0, 4), V(120, 0, -40)), 'superman', t, 'laugh'); zoe.holder.rotation.x = 0;
  for (let i = 0; i < 10; i++) spr(zp.clone().add(V(-i * 0.9 - 1, 3 + Math.sin(i + t * 4) * 0.3, i * 0.3)), 0.5 * (1 - i / 10), '#e6c8ff', 0.6 * (1 - i / 10));
  cam(zp.clone().add(V(-9, 5, 10)), zp.clone().add(V(2, 2.6, -1)), 50); zoomPass.uniforms.amt.value = 0.012;
  focus = zp.clone().setY(0); span = 40; subj = [headOf(zoe)];
});
S(L.Z3 - 0.1, (lt, t) => {   // "But the machine never said anything about landing." — tiny Zoe, way up, flailing
  const zp = V(40, 46 + Math.sin(t * 1.4) * 0.6, -20); P(zoe, zp, 0.4, 'fall', t, 'scared');
  cam(vlerp(zp.clone().add(V(-6, -9, 22)), zp.clone().add(V(-8, -12, 30)), sm(lt / 2.6)), zp.clone().add(V(0, 2, 0)), 46);
  focus = zp.clone().setY(0); span = 30; subj = [headOf(zoe)];
});
const SCH = V(20, 0.04, 31);
S(L.Z4 - 0.1, (lt, t) => {   // "Now her mom walks her to school on a string. Like a balloon."
  P(zmom, SCH, Math.PI / 2, 'holdString', t, 'bored'); const hp = handP(zmom);
  const zp = SCH.clone().add(V(1.6 + Math.sin(t * 0.9) * 0.6, 9.5, -0.6)); P(zoe, zp, Math.PI / 2 + Math.sin(t * 0.8) * 0.25, 'float', t, 'sad'); zoe.holder.rotation.z = Math.sin(t * 1.1) * 0.12;
  stringBetween(hp, footP(zoe));
  cam(vlerp(SCH.clone().add(V(-7, 5.5, 13.5)), SCH.clone().add(V(-6, 6.0, 12.5)), sm(lt / 3)), SCH.clone().add(V(1.0, 7.0, 0)), 54);
  focus = SCH.clone(); span = 14; subj = [headOf(zmom), headOf(zoe)];
  if (lt > 2.4) { ovKind = 'verdict'; ovIdx = 1; ovT0 = L.Z4 + 2.3; }
});
// ===== #3 LEO =====
SZ(L.N3 - 0.25, (lt, t) => {   // "Number three. Leo."
  setScreen('idle'); P(leo, MP(0, 0.04, 6.6), 0, 'shyWave', t, 'smile'); crowdRing(24, t, 'smile', 'idle');
  camOn(leo, 'full', lt, 1.5, { yaw: 12, zoom: 0.9, push: 0.85 }); ovKind = 'num'; ovIdx = 2; ovT0 = L.N3 - 0.2;
  focus = M0.clone(); span = 12;
});
S(L.L1 - 0.1, (lt, t) => {   // "Leo looked at Max." — Max, sad, giant arms
  bigArms(max, 1); const lp = MP(0, 0.04, 7); P(leo, lp, -0.9, 'idle', t, 'curious'); const mp = MP(-5, 0.04, 9.5); P(max, mp, faceTo(mp, lp), 'sadIdle', t, 'sad');
  cam(vlerp(MP(7, 4.4, 20), MP(6.4, 4.2, 18.5), sm(lt / 1.6)), MP(-2.5, 3.4, 8), 44);
  focus = lp.clone(); span = 12; subj = [headOf(leo), headOf(max)];
});
S(WT('L1', 4) - 0.1, (lt, t) => {   // "He looked at Zoe." — floating on her string, mom bored
  const lp = MP(0, 0.04, 7); P(leo, lp, 0.9, 'lookUp', t, 'curious'); const mp = MP(6, 0.04, 9); P(zmom, mp, faceTo(mp, lp), 'holdString', t, 'bored');
  const zp = mp.clone().add(V(0.8, 9, -0.6)); P(zoe, zp, faceTo(mp, lp), 'float', t, 'sad'); stringBetween(handP(zmom), footP(zoe));
  cam(vlerp(MP(-6, 4.0, 22), MP(-5.5, 3.8, 20.5), sm(lt / 1.4)), MP(3.6, 6.4, 8), 50);
  focus = lp.clone(); span = 14; subj = [headOf(leo)];
});
S(WT('L1', 8) - 0.1, (lt, t) => {   // "Then he put in his coin." — macro: coin into the slot
  setScreen('idle'); const k = clamp01(lt / 0.75); const lp = MP(-2.8, 0.04, 5.0); P(leo, lp, Math.PI - 0.75, 'touch', t, 'determined');
  COIN.visible = k < 1; COIN.position.copy(SLOT).add(V(0, 0, 1.0 * (1 - k))); COIN.rotation.set(0, 0, Math.PI / 2); COIN.scale.setScalar(1.2);
  cam(vlerp(SLOT.clone().add(V(3.4, 1.2, 3.0)), SLOT.clone().add(V(2.8, 1.0, 2.4)), sm(lt / 1.2)), SLOT.clone().add(V(-0.6, 0, 0.5)), 44);
  focus = M0.clone(); span = 10; subj = [SLOT.clone()];
});
S(L.L2 - 0.1, (lt, t) => {   // "I wish everyone's wish worked the way they meant it." — eyes closed, hands together
  setScreen('leo'); const lp = MP(-0.6, 0.04, 5.4); P(leo, lp, Math.PI - 0.95, 'wishPray', t, lt > 0.6 ? 'sleep' : 'determined');
  swirl(headOf(leo).add(V(0, -1, 0)), t * 0.6, '#fff1c4', 2.2, 18, 2.6);
  cam(vlerp(MP(4.6, 4.6, 2.9), MP(4.0, 4.5, 3.1), sm(lt / 2.6)), headOf(leo).add(V(0, -0.8, 0)), 46); subj = [headOf(leo)];
  focus = M0.clone(); span = 10;
});
S(L.L3 - 0.1, (lt, t) => {   // "The machine went quiet. Then the screen said something it had never said before."
  const tq = WT('L3', 6) - (L.L3 - 0.1); const on = lt > tq; setScreen(on ? (hash(Math.floor(t * 12)) > 0.4 ? 'nobody' : 'off') : 'off', on ? 0.7 : 1); MACHINE_DARK = !on;
  const lp = MP(-0.4, 0.04, 6); P(leo, lp, Math.PI, 'idle', t, on ? 'awe' : 'curious'); crowdRing(24, t, 'curious', 'idle', { r: 16 });
  cam(vlerp(MP(0, 2.6, 16), MP(0, 3.4, 11), sm(lt / 4)), MP(0, 5.4, 0), 46);
  focus = M0.clone(); span = 18; subj = [headOf(leo)];
});
S(L.L4 - 0.1, (lt, t) => {   // "Nobody has ever wished for someone else." — the screen, full frame, golden light
  setScreen('nobody', 1.1); const sc = MP(0, 5.2, 1.77); godRay(0, M0.clone(), 90, 6, 0.4 * sm(lt / 1));
  cam(vlerp(sc.clone().add(V(0, -0.2, 6.0)), sc.clone().add(V(0, -0.1, 4.2)), sm(lt / 2.2)), sc, 40); swirl(sc.clone().add(V(0, 0, 0.8)), t, '#fff1c4', 2.6, 16, 1.4);
  focus = M0.clone(); span = 10; subj = [sc];
});
S(L.L5 - 0.1, (lt, t) => {   // "Max got his hands back."
  setScreen('fixed'); const k = sm(clamp01((lt - 0.3) / 0.8)); bigArms(max, 1 - k); const mp = MP(-5, 0.04, 9.5);
  P(max, mp, 0.4, k < 1 ? 'shock2' : 'cheer', t, k < 1 ? 'shock' : 'laugh'); swirl(headOf(max).add(V(0, -1.5, 0)), t, '#fff1c4', 1.8, 16, 2.4);
  camOn(max, 'full', lt, 1.7, { yaw: 15, zoom: 0.95, push: 0.85 });
  focus = mp.clone(); span = 10;
});
S(WT('L5', 5) - 0.1, (lt, t) => {   // "Zoe finally landed." — into her mom's arms
  setScreen('fixed'); const mp = MP(6, 0.04, 9); const k = sm(clamp01(lt / 1.0));
  P(zmom, mp, faceTo(mp, MP(0, 0, 14)), k < 1 ? 'holdString' : 'hug', t, k < 1 ? 'bored' : 'laugh');
  const zp = vlerp(mp.clone().add(V(0.8, 9, -0.6)), mp.clone().add(V(1.6, 0.04, 1.2)), k); P(zoe, zp, faceTo(zp, mp), k < 1 ? 'float' : 'hug', t, 'laugh');
  if (k < 1) stringBetween(handP(zmom), footP(zoe));
  cam(vlerp(mp.clone().add(V(-1, 5.4, 19)), mp.clone().add(V(-0.8, 5.0, 17.5)), sm(lt / 1.6)), mp.clone().add(V(0.8, 4.4, 0.5)), 46);
  focus = mp.clone(); span = 12; subj = [headOf(zoe)];
});
S(WT('L5', 8) - 0.1, (lt, t) => {   // "And Leo's coin rolled right back out." — down the chute, into his hand
  setScreen('fixed'); const lp = MP(-1.0, 0.04, 5.6); P(leo, lp, Math.PI - 0.6, lt > 1.2 ? 'palmUp' : 'idle', t, lt > 1.2 ? 'awe' : 'curious');
  const k = clamp01(lt / 1.2); COIN.visible = true; COIN.scale.setScalar(1.2);
  COIN.position.copy(vlerp(TRAY.clone().add(V(0, 0.2, -0.4)), TRAY.clone().add(V(0, 0.3, 0.8)), k)).add(V(0, Math.abs(Math.sin(k * 9)) * 0.3 * (1 - k), 0)); COIN.rotation.set(0, 0, Math.PI / 2 + k * 12);
  cam(vlerp(TRAY.clone().add(V(3.4, 1.6, 3.8)), TRAY.clone().add(V(2.6, 1.3, 3.0)), sm(lt / 1.6)), TRAY.clone().add(V(-0.2, 0.4, 0.4)), 42);
  focus = M0.clone(); span = 10; subj = [TRAY.clone()];
});
S(L.L6 - 0.1, (lt, t) => {   // "He still has his wish." — Leo holds the coin up to the light
  setScreen('fixed'); const lp = MP(0, 0.04, 8); P(leo, lp, 0.2, 'holdUp', t, 'smile'); show(coinL);
  spr(handP(leo).add(V(0, 0.6, 0.2)), 1.2 + 0.4 * Math.sin(t * 6), '#ffe7a0', 0.7); glowL(handP(leo).add(V(0, 1, 1.4)), '#ffd27a', 30);
  camOn(leo, 'full', lt, 1.5, { yaw: 20, zoom: 0.8, push: 0.85, low: true });
  focus = lp.clone(); span = 10; if (lt > 0.6) { ovKind = 'verdict'; ovIdx = 2; ovT0 = L.L6 + 0.5; }
});
S(L.L7 - 0.1, (lt, t) => {   // "He's saving it." — pockets it, smirk
  setScreen('fixed'); const lp = MP(0, 0.04, 8); P(leo, lp, 0.2, lt < 0.6 ? 'holdUp' : 'pockets', t, 'smirk'); if (lt < 0.6) show(coinL);
  camOn(leo, 'medium', lt, 1.2, { yaw: 22, zoom: 0.95, push: 0.88 });
  focus = lp.clone(); span = 10;
});
SZ(L.F1 - 0.4, (lt, t) => {   // end: back to the line-up, everyone fixed, the town cheering
  setScreen('fixed'); lineup(t, lt, ['laugh', 'laugh', 'smirk'], ['cheer', 'cheer', 'thumbs']); crowdRing(24, t, 'laugh', i => (i % 2 ? 'cheer' : 'clap'), { r: 19, skip: q => q.z > 2 });
  const k = sm(lt / 4); cam(vlerp(V(0, 5.0, 28), V(0, 6.4, 32), k), V(0, 3.6, 6), 42);
  focus = V(0, 0, 6); span = 18; subj = [kidHead(1)]; godRay(0, M0.clone(), 70, 7, 0.22);
  BADGES = { k: [9, 9, 9], hi: -1, names: true }; capOff = lt > 0.3 ? false : false; ovKind = 'end'; ovT0 = L.F1 - 0.4;
  if (lt > 3.4) { for (let i = 0; i < 40; i++) { const ph = (t * 0.5 + hash(i)) % 1; spr(V((hash(i + 3) - 0.5) * 30, 18 - ph * 18, (hash(i + 7) - 0.5) * 12 + 6), 0.45, ['#E5533D', '#9B5DE5', '#F2B632', '#47B26B', '#3D7BF0'][i % 5], 0.9); } }
});

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false;
  machine.position.copy(M0); screen.position.copy(MP(0, 5.2, 1.77)); BADGES = null; COIN.visible = false; liftCar.visible = false; setDoor(0); strMesh.visible = false; RAYS.forEach(r => (r.visible = false)); bigArms(max, 0); MACHINE_DARK = false; zoomPass.uniforms.amt.value = 0;
  SPR.forEach(s => (s.visible = false)); BOLT.forEach(b => (b.visible = false)); sprI = 0; boltI = 0; fxL.forEach(l => (l.intensity = 0)); fxLI = 0;
  shake = 0; subj = []; ovKind = ''; capOff = false; REDK = 0;
  applyMode(sh.mode);
  sh.fn(lt, t);
  if (sh.mode === 'mix') applyMode('mix');
  SPECIAL.Bulb.emissiveIntensity = MACHINE_DARK ? 0 : 1.6 + 0.8 * Math.sin(t * 9);
  if (sh.mode === 'day') motes(t);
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
window.dbg = t => { renderAt(t); return { cam: camera.position.toArray().map(v => +v.toFixed(1)), max: max.holder.position.toArray().map(v => +v.toFixed(1)), ben: ben.holder.position.toArray().map(v => +v.toFixed(1)), box: new THREE.Box3().setFromObject(leo.holder).getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(1)) }; };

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
const NAMED = { max, zoe, leo, ben };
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
