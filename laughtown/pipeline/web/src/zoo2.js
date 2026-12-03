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
import ASSETS_B64 from './zoo2_model.js';
import { makeClip } from './animations.js';
import WORDS from './zoo2_words.json';
import TIMING from './zoo2_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 6262;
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
Object.assign(DEF, {"CatTan": "#D9B47A", "CatDark": "#B8915A", "Collar": "#2F6FE0", "Bulldog": "#C9A27A", "BullDark": "#8A6A4A", "DogBrown": "#A0703F", "DogLight": "#E8D2B0", "DogEar": "#6A4422", "Tongue": "#E0607A", "KitWhite": "#FAF6F0", "FlameTip": "#FFD24A", "KitRed": "#D8344A", "BearBrown": "#7A5232", "BearLight": "#C9A27A", "YutGreen": "#4F8A6A", "Feather": "#D8C27A", "FeatherRed": "#C8503A", "Fur": "#F4F1EA", "FurPink": "#F7B6C8", "Eye": "#15151A", "PengBlack": "#24262E", "PengWhite": "#F6F6F2", "Beak": "#F29A2E", "Panda": "#F7F7F2", "PandaBlack": "#1E1F24", "FoxOrange": "#E8742A", "FoxWhite": "#FBF3E6", "ShellGreen": "#4E9A4A", "ShellDark": "#2F6B33", "TurtleSkin": "#9BC46A", "EleGrey": "#9AA3AE", "EleDark": "#6F7782", "Tusk": "#F4EBD8", "DragonGold": "#F5C431", "DragonDeep": "#D9961C", "DragonWing": "#FFD86B", "Horn": "#FFF1C4", "Fence": "#A0703F", "FenceDark": "#7A5230", "Grass2": "#6CC24A", "Rock": "#8C8C94", "AqFrame": "#E8EEF4", "FishA": "#FF8C42", "FishB": "#F2C230", "FishC": "#E05AA0", "DinoGreen": "#5FAE4E", "DinoBelly": "#C9E39A", "Tooth": "#FFFFFF", "CageBlack": "#1A1A22", "CageBar": "#2C2C36", "GateStone": "#E9DCC2", "GateRed": "#C8402E", "GateGreen": "#3E8E4E", "IslandRock": "#8A6E58", "IslandDark": "#6A5242", "Leaves": "#5DAE47"});
Object.assign(SPECIAL, { Flame: new THREE.MeshStandardMaterial({ color: '#FF7A3A', emissive: '#FF5A10', emissiveIntensity: 1.8, roughness: 0.6 }), DragonGold: new THREE.MeshStandardMaterial({ color: '#F5C431', roughness: 0.35, metalness: 0.6, envMapIntensity: 1.1 }), DragonDeep: new THREE.MeshStandardMaterial({ color: '#D9961C', roughness: 0.35, metalness: 0.6, envMapIntensity: 1.0 }), DragonWing: new THREE.MeshStandardMaterial({ color: '#FFD86B', roughness: 0.4, metalness: 0.4, envMapIntensity: 1.0, side: THREE.DoubleSide }),
  AqGlass: new THREE.MeshStandardMaterial({ color: '#9FE3FF', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.4, envMapIntensity: 2.5 }), AqWater: new THREE.MeshStandardMaterial({ color: '#2F8FD8', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.8, emissive: '#0a3a66', emissiveIntensity: 0.4 }) });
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
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color(); const outIM = [];
  for (const [slot, geo] of Object.entries(baked)) {
    const im = new THREE.InstancedMesh(geo, SPECIAL[slot] || SPECIAL.inst, items.length);
    items.forEach((it, i) => {
      q.setFromAxisAngle(V(0, 1, 0), it.rotY || 0); s.setScalar(it.scale || 1);
      im.setMatrixAt(i, m4.compose(it.pos, q, s));
      if (!SPECIAL[slot] || SPECIAL[slot] === SPECIAL.inst) im.setColorAt(i, col.set((it.colors && it.colors[slot]) || DEF[slot] || '#ffffff'));
    });
    im.castShadow = cast; im.receiveShadow = receive; im.computeBoundingSphere(); scene.add(im); outIM.push(im);
  }
  return outIM;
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
for (const n of ['House_A', 'House_B', 'Tree', 'Pine', 'Bush', 'Lamp', 'Cloud', 'Sign', 'Shop', 'CardBox', 'TrashCan', 'Bed', 'Desk', 'DeskLamp', 'Chair', 'Phone', 'Couch', 'TV', 'Book', 'Menu', 'Crate', 'Airplane', 'Clipboard', 'Letter', 'Mailbox2', 'Stage', 'Podium', 'CityHall', 'Fountain', 'Car', 'Truck', 'Scroll', 'WishMachine', 'Coin', 'IceCream', 'DoorSlab', 'Bunny', 'Penguin', 'Panda', 'Fox', 'Turtle', 'Elephant', 'Habitat', 'Aquarium', 'Dino', 'MysteryCage', 'ZooGate', 'SkyIsland', 'EgyptCat', 'Frenchie', 'Dog', 'Kitsune', 'Bear', 'Yutyrannus']) kit[n] = bake(G(n));
{ const gd = G('GoldDragon'); for (const w of ['DragonWingL', 'DragonWingR']) { const o = G(w); kit[w + 'Pos'] = o.position.clone(); o.parent.remove(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); kit[w] = bake(o); } kit.GoldDragon = bake(gd); }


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

// ================================================================ FOLLOWER ZOO (story body)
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

// ---------------------------------------------------------------- cast: a zookeeper and a few visitors
const keeper = makeChar({ skin: '#D9A066', shirt: '#C9A66B', sleeves: false, pants: '#5A4636', shoes: '#3a2a1e', hair: 'Cap', hairColor: '#2A1B12', band: '#3E8E4E', face: 'grin' });
const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#1A1A1F'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Buzz', 'SpaceBuns', 'Messy'];
const folk = [];
for (let i = 0; i < 6; i++) folk.push(makeChar({ kid: true, skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.5, pants: pick(PANTS), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'smile', scale: range(0.92, 1.0) }));
addBox(keeper.torso, [0.5, 0.4, 0.06], [0.5, 2.5, 0.53], '#3E8E4E');

// ---------------------------------------------------------------- the zoo: 1,000 habitats in a grid, an avenue with string lights, the gate
const HILLS = [], EXT = [], OLDZ = [];   // EXT: rows 26-35 added for the 500-animal reveal (shown from M1 on); OLDZ: things they replace
const HX = k => (k < 0 ? -1 : 1) * (9.5 + 13 * (Math.abs(k) - 1)), HZ = j => 34 - 13 * j;   // columns k = ±1..±7, rows j = 0..
const HAB = (k, j) => V(HX(k), 0.02, HZ(j));
const H001 = HAB(-1, 0), H002 = HAB(1, 0);
{
  const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#5aad41', '#6cc252', '#57a63e', '#74c95a'], 3); }, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pathT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#e3cfa6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#d9c49a', '#ead8b4', '#cfb98e'], 2); }, [1, 30]);
  const avenue = new THREE.Mesh(new THREE.PlaneGeometry(8, 520), new THREE.MeshStandardMaterial({ map: pathT, roughness: 0.9 })); avenue.rotation.x = -Math.PI / 2; avenue.position.set(0, 0.03, -190); avenue.receiveShadow = true; scene.add(avenue);
  for (let j = 0; j < 36; j++) { const lane = new THREE.Mesh(new THREE.PlaneGeometry(190, 2.6), avenue.material); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.025, HZ(j) + 6.5); lane.receiveShadow = true; scene.add(lane); if (j >= 26) EXT.push(lane); }
  const habs = [], habs2 = []; for (let j = 0; j < 36; j++) for (const k of [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]) (j < 26 ? habs : habs2).push({ pos: HAB(k, j), rotY: 0 });
  scatter(kit.Habitat, habs); EXT.push(...scatter(kit.Habitat, habs2));
  const gate = meshGroup(kit.ZooGate); gate.position.set(0, 0, 52); scene.add(gate);
  const banT = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#F4E6C4'; g.fillRect(0, 0, w, h); g.font = '900 112px Cap, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#C8402E'; g.fillText('FOLLOWER ZOO', w / 2, 122); });
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.1), new THREE.MeshBasicMaterial({ map: banT })); ban.position.set(0, 12, 52 + 1.3); scene.add(ban);
  const pines = [], pinesB = [], trees = [], lamps = [], bushes = [], clouds = [];
  for (let i = 0; i < 300; i++) { const a = rnd() * Math.PI * 2, r = range(130, 330); const p = V(Math.sin(a) * r, 0, Math.cos(a) * r - 120); if (Math.abs(p.x) < 104 && p.z < 60 && p.z > -320) continue; if (p.x > 95 && p.x < 175 && p.z < 40 && p.z > -200) continue; (Math.abs(p.x) < 112 && p.z > -440 ? pinesB : pines).push({ pos: p, rotY: range(0, 6), scale: range(1.8, 3.2) }); }
  const lamps2 = []; for (let j = 0; j < 36; j += 2) { const a = j < 26 ? lamps : lamps2; a.push({ pos: V(-4.6, 0.05, HZ(j) + 4), rotY: -Math.PI / 2 }); a.push({ pos: V(4.6, 0.05, HZ(j) + 4), rotY: Math.PI / 2 }); }
  for (let i = 0; i < 40; i++) bushes.push({ pos: V(pick([-100, 100]) + range(-2, 2), 0, range(-300, 40)), rotY: range(0, 6), scale: range(0.9, 1.4) });
  for (const x of [-14, 14]) trees.push({ pos: V(x, 0, 50), rotY: 0, scale: 1.2 });
  scatter(kit.Pine, pines); OLDZ.push(...scatter(kit.Pine, pinesB)); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); EXT.push(...scatter(kit.Lamp, lamps2)); scatter(kit.Bush, bushes);
  for (let i = 0; i < 14; i++) clouds.push({ pos: V(range(-260, 260), range(80, 120), range(-360, 60)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-150, -380, 130], [150, -400, 140], [0, -460, 160]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); HILLS.push([hill, z]); }
}
// string lights: bulbs hanging in catenaries across the avenue, row after row
const BULB = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.1), toneMapped: false }), 26 * 14);
{ const m4 = new THREE.Matrix4(); let n = 0; for (let j = 0; j < 26; j += 2) { const z = HZ(j) + 4; for (let i = 0; i < 14; i++) { const u = i / 13, x = -4.2 + 8.4 * u, y = 8.6 - 1.6 * Math.sin(Math.PI * u); m4.makeTranslation(x, y, z); BULB.setMatrixAt(n++, m4); }
  for (let i = 0; i < 14 && n < BULB.count; i++) { const u = i / 13, x = 4.4, zz = z - 13 * 2 * u + 0.0, y = 8.6 - 1.2 * Math.sin(Math.PI * u); m4.makeTranslation(x, y, zz); BULB.setMatrixAt(n++, m4); } }
  BULB.count = n; scene.add(BULB); }

// ---------------------------------------------------------------- name signs (canvas boards on the habitat sign posts)
function signTex(num, name, gold = false) { return canvasTex(512, 170, (g, w, h) => {
  g.fillStyle = gold ? '#F5C431' : '#F4E6C4'; g.fillRect(0, 0, w, h); g.strokeStyle = gold ? '#B07A10' : '#7A5230'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
  g.textAlign = 'center'; g.fillStyle = '#7A5230'; g.font = '800 40px Cap, sans-serif'; g.fillText('HABITAT #' + num, w / 2, 56);
  g.fillStyle = name === 'EMPTY' ? '#9A8A70' : (gold ? '#6A3A00' : '#C8402E'); g.font = '900 ' + (name.length > 13 ? 40 : name.length > 10 ? 46 : name.length > 8 ? 54 : 66) + 'px Cap, sans-serif'; g.fillText(name, w / 2, 135); }); }
const SIGNS = {};
function sign(key, at, num, name, gold) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.33), new THREE.MeshBasicMaterial({ map: signTex(num, name, gold), color: new THREE.Color(0.95, 0.95, 0.95) })); m.position.copy(at).add(V(0, 3.0, 5.74)); scene.add(m); SIGNS[key] = m; return m; }
// the residents (from the comments on the first Zoo video)
const RES = [
  { key: 'abriana', k: -1, num: '001', name: 'ABRIANA', kind: 'Fox', c: '@baby_ironstark', q: 'Abriana but can I be a red fox' },
  { key: 'jeniel', k: 1, num: '002', name: 'JENIEL', kind: 'Dog', c: '@pochy_aviation_lover', q: 'Jeniel and as a DOG' },
  { key: 'gab', k: -2, num: '003', name: '@gab0ssx_x', kind: 'EgyptCat', s: 1.45, c: '@gab0ssx_x', q: 'Can I please have an Egyptian cat' },
  { key: 'emilia', k: 2, num: '004', name: 'EMILIA', kind: 'Frenchie', gold: true, c: '@emilia_b0rcz', q: 'i want a golden frenchie' },
  { key: 'red', k: -3, num: '005', name: '@redluvzclovers', kind: 'Kitsune', c: '@redluvzclovers', q: 'i want a kitsune' },
  { key: 'scald', k: 3, num: '006', name: '@scaldthedragon', kind: 'Yutyrannus', s: 0.62, c: '@scaldthedragon', q: 'Can i be a Yutyrannus' },
  { key: 'tom', k: -4, num: '007', name: 'TOM', kind: 'Bear', s: 1.6, c: '@Tomnguyen_shr', q: 'Bear pls' },
  { key: 'iris', k: 4, num: '008', name: 'IRIS', kind: 'Elephant', gold: true, s: 0.75, c: '@iris427329', q: 'Iris' },
];
const MONT = [['@thomastee_hee', 'Penguin'], ['@dallas80104', 'Bunny'], ['@diva.ibrahim2005', 'Turtle'], ['@annie806946', 'Panda'], ['@fraaaizaa', 'Fox'], ['@imyr_jhaira', 'Bunny'], ['@eliezerpaz51', 'Penguin'], ['@caleb_gunn_2', 'Panda']];
const CRE = ['Bunny', 'Penguin', 'Panda', 'Fox', 'Turtle', 'Elephant'];
function goldify(g) { g.traverse(o => { if (o.isMesh && o.name !== 'Eye' && o.name !== 'PengWhite' && o.name !== 'EyeHi') o.material = SPECIAL.DragonGold; }); return g; }
const crit = {};
function critter(key, kind, at, gold = false, s = 1.15) { const g = meshGroup(kit[kind]); if (gold) goldify(g); g.position.copy(at); g.scale.setScalar(s); scene.add(g); crit[key] = { g, base: at.clone(), s, ph: hash(Object.keys(crit).length) * 6.28 }; return g; }
function bob(key, t, amp = 0.25, spin = 0.25) { const c = crit[key]; if (!c) return; const g = c.g; g.visible = true; const ph = t * 4 + c.ph; g.position.copy(c.base).add(V(0, Math.abs(Math.sin(ph)) * amp, 0)); g.rotation.y = Math.sin(t * 0.9 + c.ph) * spin; g.scale.set(c.s * (1 + 0.04 * Math.sin(ph * 2)), c.s * (1 - 0.04 * Math.sin(ph * 2)), c.s); }
const HH = {};
RES.forEach(r => { HH[r.key] = HAB(r.k, 0); sign(r.key, HH[r.key], r.num, r.name, !!r.gold); critter(r.key, r.kind, HH[r.key].clone().add(V((r.k < 0 ? 1 : -1) * 2.9, 0.3, 1.6)), !!r.gold, r.s ?? 1.15); });
MONT.forEach(([n, kind], i) => { const k = [-4, -3, -2, -1, 1, 2, 3, 4][i]; const p = HAB(k, 1); sign('m' + i, p, String(9 + i).padStart(3, '0'), n, false); critter('m' + i, kind, p.clone().add(V(0, 0.3, 0)), false, 1.1); });
for (let j = 2; j < 5; j++) for (const k of [-4, -3, -2, -1, 1, 2, 3, 4]) OLDZ.push(sign(`e${k}_${j}`, HAB(k, j), String(j * 8 + k + 5).padStart(3, '0'), 'EMPTY'));
const gift = new THREE.Group(); { addBox(gift, [3, 3, 3], [0, 1.5, 0], '#E5533D'); addBox(gift, [3.1, 3.1, 0.5], [0, 1.5, 0], '#FFE23B'); addBox(gift, [0.5, 3.1, 3.1], [0, 1.5, 0], '#FFE23B'); addBox(gift, [1.6, 0.6, 0.6], [0, 3.3, 0], '#FFE23B'); } gift.position.copy(HAB(4, 0)).add(V(-2.9, 0.3, 1.6)); scene.add(gift);
const allCrit = () => Object.values(crit);

// ---------------------------------------------------------------- 500 FOLLOWERS: every habitat gets an animal and a name sign (names = real commenters)
const FNAMES = ["@aangel._fv", "@the.amx_", "@alexcordeel", "@anguka_ayemi_3", "@_adharva__08", "@yknow_ronakk", "@parknathanlee", "@nian3721935969", "@rook.mason", "@penelope715860", "@ethancurrie08", "@noahjayden67", "@monkeybugsy19", "@james94084122", "@chi_guy7", "@seabass5590", "@n0thing_w0ng", "@348_arthur", "@louislimzherui", "@yomoo_06", "@gigle.monster", "@aliju_anik", "@alireemibraheem", "@the_scarlett_woolf", "@caitlyn_bm17", "@mss_xpensive", "@theyfw.mtthw", "@vivian.mammy", "@cherry_blossom_kt", "@blake_boucher1260", "@andrei_67sg", "@szakalszabo", "@de.epdeep9052", "@molly_link13_", "@manix_xja", "@herbert.collett", "@molaramatar", "@vanshagg_9032", "@lacey_rose1234", "@alfredneret", "@loli_marwan1916", "@thejozieshow", "@brooke_shshsh", "@ha_yden868", "@ballwcguy", "@cute__besti_squad", "@moejoe938", "@walkerwinters_2034", "@myah_k_", "@cinnamonroll342", "@jonna.s_1507", "@matyh.15", "@ailizia_corol", "@sage_is_still_sage", "@gus_.wp", "@alien_cat_00", "@julieaskenberg", "@rosemv2026", "@the1and0nlypxtr8ck", "@jr3d671", "@luptakova.timea", "@graningerp", "@inesochbosse", "@mdjaffarali.mh", "@anna.beasley.eq", "@barrettburke10", "@blakeneman", "@boglarkaboldizsar", "@brookie_cookie_9967", "@tamira_varbanova", "@sandyy.1438", "@asyaymisim15", "@jmoneyyyy_00", "@narin_naghi", "@marinagftg_2034", "@gemmathebest121", "@laure_helsen", "@mss_10330", "@lugosigergely", "@juan_soda2", "@oscar19mc", "@harper_christine8", "@_name.aymaan", "@its_prime_jennie", "@szoverficsekk", "@mooniilovesyou", "@anna_xdtdance", "@amelia.v.nielsen16", "@younis.ashraf03", "@vihansatoru", "@elizabethorizzy1122", "@cheer_by_alberte", "@weiaunchoong", "@dancy_sophia", "@elianna9sanchez", "@hussainishazain", "@squshy_felicia", "@ur_gurl_blake", "@ivomiraruseva", "@maphumi4", "@om_muhammad_hajer", "@eva_kokko015", "@r1nsangii1", "@stefania_baiata", "@deluluuisstheesoluluuu", "@tudorpriveghiu", "@ava_is_here1234", "@mayukhbhattacharyya_14", "@kenanqawasmi", "@marta.berzkalne", "@sutton189128", "@max.spors", "@maevebible", "@adam_chalabi1", "@julian_ch12321", "@_raleighdoll_", "@ky2_thatdog", "@keshonjackson_", "@kaverirengasamy", "@charchar12350", "@ghost_sniper_01234", "@jackson.s27", "@stan_tudor2014", "@mariasalazar9132", "@radwanahmadosman", "@dylan.pringles", "@sieeraela", "@mysha.bentley2008", "@averysundae14", "@privatelifeof_jaci", "@igobychiqui", "@c_mcubanito", "@maecmorris", "@green.duval", "@loveyhockey", "@saige_misty", "@leah_the_drama_queen", "@modance102", "@kylerkicks_ocfc", "@imjaelynomgyutong", "@valentina_dasilvagoncalves", "@bellabutler1402", "@bhagath_vyga", "@nelaculakova_", "@miskhyari", "@_saorim", "@ben_ji676767", "@shabbesha___", "@mia_jz29", "@enrique_tingle", "@neeta.vishwakarma.908", "@14ar.ham", "@_rica.e", "@aubreesausa", "@lilygonzales8838", "@victoriaandino58", "@lovanza17", "@ajwa_khalifa_ch", "@altheaseledio", "@aggeloskoulelhs", "@only1taz2173", "@natasha_palm_beach", "@macih2913", "@zo_win_zxo", "@jaxonc162026", "@hudson_bagley7", "@sydamyn076", "@king_jordan.jesus", "@snapking_rj", "@midnight_queen_02", "@saketh.ponnaluri", "@_strawberry._.short.cake_", "@samar57282", "@koky592017", "@juss_12_19", "@ms_.sinna868", "@pascallsimona", "@bobotokage", "@usrrr_ira", "@flower_feo", "@_aisha_411656", "@iam.yahyakhan1", "@isel_321", "@starboiii____ash.789", "@whyfarzam345", "@_rinhlui.khiangte_", "@muhammad_aeriqin", "@savinaminkova", "@rodinaelomdah", "@ahmad5338463", "@eliz_l67l", "@nicolasboldys1567", "@catherine58538", "@joel.limje", "@esp_gku", "@reviewup_19", "@simply_titu_", "@mateiandreinicolescu", "@kefirjake_23lover", "@harshdeepsingh2541", "@oakleyp213", "@mira.al6767", "@amelie_daisy_dancer", "@ishitasehgal2013", "@zhenyu0189", "@amberstirling16", "@fran_cesca1993", "@girlsessories", "@esmae_1612", "@emily_jarrett", "@millierose5795", "@bex_douglas", "@minniemoo_xo", "@andrei977810", "@safiya_orchid", "@star_667789", "@godwinamensah851", "@sid_yamalgoat", "@lin_mah_ra_3", "@samjayne41", "@evitagima", "@natalie_gaborova3", "@lscootering", "@keks_travel", "@lml_boss_vaiphei_0", "@rt_mangaka", "@viki_25_kiwi", "@lam_lam1114", "@lord.frank14", "@ema240236", "@jabouc64456", "@sjsaujon", "@bigmama_kenna", "@dayana8869_", "@jorgennoah", "@byrlin4_life", "@leratomotsilanyane", "@nikolka_oficial256", "@makisigapolto", "@anuparnamagic", "@faridamwagih17", "@yanai_nisim_lavi", "@itz_mexis11", "@reneemtran", "@_.priyavarshini", "@alfailakawi_hamad", "@yousif75629", "@mejia_maryjane", "@aibarys1811", "@whi_speringvoid", "@ts1893hi", "@xavibarajas68", "@mxshi_ccp", "@4d_w4ith77", "@supriya_tiwari123456", "@lilylight._.601", "@devon.huien", "@erichards1877", "@jerrylien_", "@bagutkarsh", "@lcx23_09", "@rohan_eternal", "@may_be.aarav", "@gekomaxeater30000", "@emi.xd13"];
const FKINDS = [['Bunny', 1.1], ['Penguin', 1.1], ['Panda', 1.1], ['Fox', 1.15], ['Turtle', 1.1], ['Elephant', 0.75], ['EgyptCat', 1.45], ['Frenchie', 1.15], ['Dog', 1.15], ['Kitsune', 1.15], ['Bear', 1.5], ['Yutyrannus', 0.6]];
const FIELD = [];
{ const MK = [-4, -3, -2, -1, 1, 2, 3, 4]; const used = new Set(RES.map(r => r.k + ',0').concat(MK.map(k => k + ',1')));
  const slots = []; for (let j = 0; j < 36; j++) for (const k of [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -7, 7]) if (!used.has(k + ',' + j)) slots.push([k, j]);
  for (let i = 0; i < 484; i++) { const [k, j] = slots[i]; const [kind, s0] = FKINDS[Math.floor(hash(i * 7 + 3) * FKINDS.length)]; const gold = hash(i * 11 + 5) < 0.06;
    const p = HAB(k, j).add(V((hash(i * 3 + 1) < 0.5 ? -1 : 1) * (2.6 + hash(i * 23) * 1.2), 0.3, 0.6 + (hash(i * 5 + 2) - 0.5) * 2.4));
    FIELD.push({ k, j, p, kind, s: s0 * (0.92 + 0.16 * hash(i * 13)), gold, ry: (hash(i * 17) - 0.5) * 1.2, ph: hash(i * 19) * 6.28, d: j * 0.045 + (Math.abs(k) - 1) * 0.02, num: String(17 + i).padStart(3, '0'), name: FNAMES[i] || null }); } }
// instanced animals, one InstancedMesh per kind x gold x material slot
const FGRP = [];
{ const by = {}; FIELD.forEach(f => (by[f.kind + (f.gold ? '|g' : '')] ||= []).push(f)); const col = new THREE.Color();
  for (const [key, items] of Object.entries(by)) { const [kind, g] = key.split('|'); const ims = [];
    for (const [slot, geo] of Object.entries(kit[kind])) { const eye = slot === 'Eye' || slot === 'EyeHi' || slot === 'PengWhite';
      const m = g && !eye ? SPECIAL.DragonGold : (SPECIAL[slot] || SPECIAL.inst); const im = new THREE.InstancedMesh(geo, m, items.length);
      if (m === SPECIAL.inst) items.forEach((_, i) => im.setColorAt(i, col.set(DEF[slot] || '#ffffff')));
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); ims.push(im); }
    FGRP.push({ items, ims }); } }
// name signs: atlases of sign boards, merged into a few meshes
const FSIGNS = [];
{ function drawSign(g, num, name) { g.fillStyle = '#F4E6C4'; g.fillRect(0, 0, 512, 170); g.strokeStyle = '#7A5230'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 158);
    g.textAlign = 'center'; g.fillStyle = '#7A5230'; g.font = '800 40px Cap, sans-serif'; g.fillText('HABITAT #' + num, 256, 56);
    const txt = name || 'CLAIM ME 👇'; g.fillStyle = name ? '#C8402E' : '#9A8A70'; let fs = 66; do { g.font = `900 ${fs}px Cap, sans-serif`; fs -= 2; } while (g.measureText(txt).width > 470 && fs > 20); g.fillText(txt, 256, 135); }
  function atlas(items, cw) { const cols = Math.floor(2048 / cw), ch = Math.round(cw / 3.0118), rows = Math.floor(2048 / ch), per = cols * rows;
    for (let a = 0; a * per < items.length; a++) { const part = items.slice(a * per, (a + 1) * per); const H2 = 2048;
      const tex = canvasTex(2048, H2, (g) => { part.forEach((f, i) => { g.save(); g.translate((i % cols) * cw, Math.floor(i / cols) * ch); g.scale(cw / 512, ch / 170); drawSign(g, f.num, f.name); g.restore(); }); });
      const pos = [], uv = [], idx = []; part.forEach((f, i) => { const c = HAB(f.k, f.j).add(V(0, 3.0, 5.74)); const u0 = (i % cols) * cw / 2048, u1 = u0 + cw / 2048, v0 = 1 - Math.floor(i / cols) * ch / H2, v1 = v0 - ch / H2; const b = pos.length / 3;
        pos.push(c.x - 2, c.y - 0.665, c.z, c.x + 2, c.y - 0.665, c.z, c.x + 2, c.y + 0.665, c.z, c.x - 2, c.y + 0.665, c.z); uv.push(u0, v1, u1, v1, u1, v0, u0, v0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.95, 0.95, 0.95) })); m.frustumCulled = false; scene.add(m); FSIGNS.push(m); } }
  const near = FIELD.filter(f => f.j <= 5), far = FIELD.filter(f => f.j > 5); atlas(near, 512); atlas(far, 256); }
const backOut = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
let REV = 1e9;
function fieldAt(t, on) {
  FSIGNS.forEach(m => (m.visible = on && t >= REV)); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (const G of FGRP) { G.ims.forEach(im => (im.visible = on)); if (!on) continue;
    G.items.forEach((f, i) => { const r = clamp01((t - REV - f.d) / 0.35); const k = r <= 0 ? 0.0001 : backOut(r); const ph = t * 4 + f.ph;
      p.copy(f.p); p.y += r >= 1 ? Math.abs(Math.sin(ph)) * 0.22 : 0; q.setFromAxisAngle(V(0, 1, 0), f.ry + Math.sin(t * 0.9 + f.ph) * 0.2);
      sc.set(f.s * k * (1 + 0.04 * Math.sin(ph * 2)), f.s * k * (1 - 0.04 * Math.sin(ph * 2)), f.s * k); m4.compose(p, q, sc); G.ims.forEach(im => im.setMatrixAt(i, m4));
      if (r > 0 && r < 0.5 && on) spr(f.p.clone().add(V(0, 1.6, 0)), 2.4 * (1 - r), f.gold ? '#ffe28a' : '#ffffff', 0.6 * (1 - 2 * r)); });
    G.ims.forEach(im => (im.instanceMatrix.needsUpdate = true)); } }
// the legendary golden dragon on its sky island
const ISLE = V(0, 62, -150);
const isle = meshGroup(kit.SkyIsland); isle.position.copy(ISLE); isle.scale.setScalar(1.6); scene.add(isle);
const dragon = new THREE.Group(); scene.add(dragon); const dBody = meshGroup(kit.GoldDragon); dragon.add(dBody);
const wings = ['DragonWingL', 'DragonWingR'].map(n => { const w = meshGroup(kit[n]); w.position.copy(kit[n + 'Pos']); dragon.add(w); return w; });
dragon.position.copy(ISLE).add(V(0, 1.3, 10)); dragon.scale.setScalar(1.25);
const plaqT = canvasTex(1024, 220, (g, w, h) => { g.fillStyle = '#F5C431'; g.fillRect(0, 0, w, h); g.strokeStyle = '#B07A10'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18); g.textAlign = 'center'; g.fillStyle = '#6A3A00'; g.font = '800 54px Cap, sans-serif'; g.fillText('👑 LEGENDARY GOLDEN DRAGON 👑', w / 2, 74); g.font = '900 96px Cap, sans-serif'; g.fillStyle = '#C8402E'; g.fillText('@caleb_gunn_2', w / 2, 180); });
const plaque = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: plaqT })); plaque.position.copy(ISLE).add(V(0, 3.2, 19.5)); scene.add(plaque);
for (const x of [-7, 7]) addBox(scene, [0.5, 3.4, 0.5], [ISLE.x + x, ISLE.y + 1.6, ISLE.z + 19.3], '#B07A10');
function dragonAt(t, o = {}) { const f = Math.sin(t * (o.fast ? 9 : 3.2)); wings[0].rotation.z = -0.25 + 0.55 * f; wings[1].rotation.z = 0.25 - 0.55 * f; dBody.position.y = 0.25 * Math.sin(t * 2); dragon.rotation.y = o.rot ?? 0; }
// milestone attractions, east of the grid
const AQ = V(135, 0, 10), DZ = V(135, 0, -70), CG = V(135, 0, -150);
{ const a = meshGroup(kit.Aquarium); a.position.copy(AQ); scene.add(a);
  const aqT = canvasTex(512, 100, (g, w, h) => { g.fillStyle = '#2F8FD8'; g.fillRect(0, 0, w, h); g.font = '900 70px Cap, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('AQUARIUM', w / 2, 76); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.5), new THREE.MeshBasicMaterial({ map: aqT })); s.position.copy(AQ).add(V(0, 12.4, 7.38)); scene.add(s);
  const pal = []; for (let i = 0; i < 10; i++) pal.push({ pos: DZ.clone().add(V(range(-22, 22), 0, range(-20, 14))), rotY: range(0, 6), scale: range(1.2, 1.8) }); scatter(kit.Tree, pal);
  const rocks = new THREE.Mesh(new THREE.CylinderGeometry(26, 28, 0.6, 24), mat('dz', '#C9A66B')); rocks.position.copy(DZ).add(V(0, 0.3, 0)); rocks.receiveShadow = true; scene.add(rocks);
  const cg = meshGroup(kit.MysteryCage); cg.position.copy(CG); scene.add(cg); }
const dino = meshGroup(kit.Dino); dino.position.copy(DZ); dino.scale.setScalar(1.3); scene.add(dino);
const qTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '900 230px Cap, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#FFE23B'; g.strokeStyle = '#6a5200'; g.lineWidth = 10; g.strokeText('?', w / 2, 210); g.fillText('?', w / 2, 210); });
const qMark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: qTex, transparent: true, color: new THREE.Color(1.8, 1.8, 1.8), toneMapped: false, depthWrite: false })); scene.add(qMark); qMark.visible = false;
const eyesTex = canvasTex(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ff3a2a'; for (const x of [70, 186]) { g.beginPath(); g.ellipse(x, 32, 30, 14, 0, 0, 6.3); g.fill(); } g.fillStyle = '#ffd0a0'; for (const x of [70, 186]) { g.beginPath(); g.ellipse(x, 32, 8, 10, 0, 0, 6.3); g.fill(); } });
const cageEyes = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: eyesTex, transparent: true, color: new THREE.Color(2.2, 2.2, 2.2), toneMapped: false })); cageEyes.position.copy(CG).add(V(0, 9.8, 1.0)); scene.add(cageEyes); cageEyes.visible = false;
const spotDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.6, 0.6), transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false })); spotDisc.rotation.x = -Math.PI / 2; spotDisc.position.copy(H001).add(V(0, 0.36, 0)); scene.add(spotDisc); spotDisc.visible = false;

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
  dusk: gradientTex([[0, '#2f2d6e'], [0.35, '#6a4f9e'], [0.68, '#d98a7a'], [0.86, '#f6b880'], [1, '#ffd9a0']]),
  cage: gradientTex([[0, '#0d0b1c'], [0.5, '#221a3a'], [1, '#4a2f4a']]),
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
  if (m === 'dusk') set('dusk', [0xd9a6a0, 140, 520], 0xffd2b8, 0x5a5a7a, 1.0, 0xffb07a, 2.8, 0.3, 0.98, 0.32, 1.0);
  if (m === 'cage') set('cage', [0x221a30, 40, 200], 0x8a7ab0, 0x201828, 0.7, 0x9a8ad0, 1.2, 0.18, 1.0, 0.45, 0.95);
  if (m === 'red') set('red', [0x6a1a1a, 50, 260], 0xffa090, 0x5a2020, 1.15, 0xff6a4a, 2.2, 0.14, 1.04, 0.5, 0.95);
  if (m === 'mix') { set('warm', [0xf0b98e, 60, 320], 0xffc9a0, 0x8a5a40, 1.05, 0xffb470, 3.3, 0.28, 1.02, 0.4, 1.0);
    const k = REDK; scene.background = k > 0.5 ? SKY.red : SKY.warm; hemi.color.set(0xffc9a0).lerp(new THREE.Color(0xff7a6a), k); hemi.intensity = lerp(1.05, 0.75, k); sun.color.set(0xffb470).lerp(new THREE.Color(0xff5a3a), k); sun.intensity = lerp(3.3, 1.6, k); scene.fog.color.set(0xf0b98e).lerp(new THREE.Color(0x6a1a1a), k); }
  rim.intensity = m === 'red' ? 3.0 : 2.6; rim.color.set(m === 'red' ? 0xff6a5a : 0xffd9a8);
  grade.uniforms.sat.value = 1.2; grade.uniforms.vig.value = m === 'red' ? 0.5 : 0.36;
}
// ---------------------------------------------------------------- overlays: the two-line header up top (like the follower-town format)
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(11*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(7*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .y{color:#FFE23B} #ov .full{position:absolute;inset:0}
`; document.head.appendChild(css);
const px = n => `calc(${n}*100vw/1080)`;
let HDR = null, CARDS = [];
function overlay(kind, t, lt) {
  let h = '';
  if (HDR) { const k = clamp01((t - HDR.t0) / 0.18), pul = HDR.pulse ? 1 + 0.035 * Math.sin(t * 8) : 1;
    h += `<div class="t y" style="top:6.5%;font-size:${px(HDR.big ?? 76)};white-space:nowrap;opacity:${k};transform:scale(${lerp(1.25, 1, ease(k)) * pul})">${HDR.a}</div>`;
    if (HDR.b) h += `<div class="t" style="top:${HDR.big ? 13.8 : 12.6}%;font-size:${px(58)};opacity:${clamp01((t - HDR.t0 - 0.12) / 0.18)}">${HDR.b}</div>`; }
  CARDS.forEach((c, i) => { const k = clamp01((t - c.t0) / 0.2);
    h += `<div style="position:absolute;left:${c.x ?? 8}%;right:${c.r ?? 8}%;top:${c.y}%;opacity:${k};transform:translateY(${(1 - ease(k)) * 30}px) scale(${c.big ? 1.06 : 1});background:#fff;border-radius:${px(28)};padding:${px(18)} ${px(26)};box-shadow:0 ${px(10)} ${px(30)} rgba(0,0,0,.35);display:flex;gap:${px(18)};align-items:center;font-family:Cap,sans-serif">
      <div style="flex:none;width:${px(70)};height:${px(70)};border-radius:50%;background:${c.col || '#F07AB0'};color:#fff;font:900 ${px(36)} Cap;display:flex;align-items:center;justify-content:center">${c.u[1].toUpperCase()}</div>
      <div style="flex:1;min-width:0"><div style="font:800 ${px(40)} Cap;color:#111">${c.u}</div><div style="font:600 ${px(c.big ? 52 : 46)} Cap;color:#222;line-height:1.15">${c.q}</div></div>
      ${c.likes != null ? `<div style="flex:none;text-align:center;color:#E0245E;font:900 ${px(34)} Cap">❤️<br>${c.likes}</div>` : ''}</div>`; });
  if (kind === 'flash') h += `<div class="full" style="background:#fff6e0;opacity:${clamp01(1 - lt / 0.4)}"></div>`;
  ov.innerHTML = h;
}
const hdr = (t0, a, b, o = {}) => { HDR = { t0, a, b, ...o }; };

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
const CUTZ = new Set(); const SZ = (t0, fn, md = 'dusk') => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
function allBob(t) { for (const k of Object.keys(crit)) bob(k, t); }
const card = (t0, u, q, y, o = {}) => CARDS.push({ t0, u, q, y, ...o });
// a reveal: creature pops into its habitat on cue
function reveal(key, t, T0) { const c = crit[key]; if (t < T0) { c.g.visible = false; return; } const k = clamp01((t - T0) / 0.35); c.g.scale.multiplyScalar(k < 1 ? ease(k) : 1);
  if (k < 1) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, r = 1 + k * 4.5; spr(c.base.clone().add(V(Math.cos(a) * r, 2 + Math.sin(a * 2) * 0.6, Math.sin(a) * r)), 0.45, '#fff1a0', 1 - k); } }
function habShot(r, lt, t, T0, o = {}) { const p = HH[r.key], sp = SIGNS[r.key].position.clone(); allBob(t); reveal(r.key, t, T0);
  const side = r.k < 0 ? 1 : -1, zo = r.key === 'emilia' ? -4.5 : 0; cam(vlerp(p.clone().add(V(side * 7.5, 7.5, 18 + zo)), p.clone().add(V(side * 6.4, 7, 15.5 + zo)), sm(lt / 2)), (r.key === 'emilia' ? p.clone().add(V(-2.4, 1.8, 2.2)) : p.clone().add(V(side * 1.4, 2.4, 2.8))), 46);
  focus = p; span = 16; subj = [sp]; hdr(t0OfShot, `#${r.num} · ${r.name.startsWith('@') ? r.name : r.name}`, o.sub || ''); card(t0OfShot + 0.15, r.c, r.q, 22, { col: o.col }); }
let t0OfShot = 0; const SH = (t0, fn, md) => S(t0, (lt, t) => { t0OfShot = t0; fn(lt, t); }, md); const SHZ = (t0, fn, md) => SZ(t0, (lt, t) => { t0OfShot = t0; fn(lt, t); }, md);
const cut = id => L[id] - 0.1;
// ===== OPEN =====
SZ(0, (lt, t) => {   // dive back into the zoo — the front row is full now
  allBob(t); gift.visible = false; const D = cut('U2'), k = sm(clamp01(lt / D)), k2 = Math.pow(k, 0.85);
  cam(vlerp(V(40, 150, -260), V(0, 18, 64), k2).add(V(Math.sin(k * Math.PI) * 30, Math.sin(k * Math.PI) * 20, 0)), vlerp(V(0, 0, -110), V(0, 2, 30), k), lerp(58, 50, k));
  zoomPass.uniforms.amt.value = 0.07 * Math.sin(Math.PI * clamp01(lt / D)) ** 2; godRay(0, V(-30, 0, -80), 90, 12, 0.14);
  focus = vlerp(V(0, 0, -100), V(0, 0, 32), k); span = lerp(140, 50, k); hdr(0.3, 'ZOO UPDATE #1 🐾', 'the first <span class="y">RESIDENTS</span> moved in');
});
S(cut('U2'), (lt, t) => {   // "You asked. We built it." — the comments float up over the habitats
  allBob(t); gift.visible = false; cam(vlerp(V(-20, 10, 52), V(16, 10, 52), lt / 2.0), V(0, 2, 30), 50); focus = V(0, 0, 32); span = 40;
  hdr(cut('U2'), lt < 0.9 ? 'YOU ASKED 💬' : 'WE BUILT IT 🔨', '');
  card(cut('U2') + 0.05, '@redluvzclovers', 'i want a kitsune', 22, { col: '#9B5DE5' }); card(cut('U2') + 0.3, '@Tomnguyen_shr', 'Bear pls', 33, { col: '#3D7BF0', x: 18, r: 4 }); card(cut('U2') + 0.55, '@gab0ssx_x', 'Can I please have an Egyptian cat', 44, { col: '#F2B632', x: 4, r: 14 });
});
// ===== THE RESIDENTS =====
const R = Object.fromEntries(RES.map(r => [r.key, r]));
SHZ(cut('N1'), (lt, t) => habShot(R.abriana, lt, t, WT('N1', 4), { sub: 'red fox 🦊', col: '#E5533D' }));
SH(cut('N2'), (lt, t) => habShot(R.jeniel, lt, t, WT('N2', 3), { sub: 'dog 🐶', col: '#47B26B' }));
SH(cut('N3'), (lt, t) => habShot(R.gab, lt, t, WT('N3', 5), { sub: 'royal Egyptian cat 🐱', col: '#F2B632' }));
SH(cut('N4'), (lt, t) => habShot(R.emilia, lt, t, WT('N4', 4), { sub: '<span class="y">GOLDEN</span> Frenchie ✨', col: '#22A6B3' }));
SH(cut('N5'), (lt, t) => { habShot(R.red, lt, t, WT('N5', 4), { sub: 'kitsune · <span class="y">9 tails</span> 🔥', col: '#9B5DE5' }); glowL(HH.red.clone().add(V(0, 4, 3)), '#ff8a40', 8); });
SH(cut('N6'), (lt, t) => habShot(R.scald, lt, t, WT('N6', 3), { sub: 'Yutyrannus 🦖 (feathered T-rex)', col: '#5C6BC0' }));
SH(cut('N7'), (lt, t) => habShot(R.tom, lt, t, WT('N7', 3), { sub: 'bear 🐻', col: '#3D7BF0' }));
SH(cut('N8'), (lt, t) => {   // Iris: a gift box... pop! a golden baby elephant
  const T0 = WT('N8', 4); gift.visible = t < T0; if (t < T0) { gift.rotation.z = 0.06 * Math.sin(t * 22) * clamp01((t - T0 + 1) / 1); }
  habShot(R.iris, lt, t, T0, { sub: t < T0 ? '🎁 a surprise…' : 'a <span class="y">GOLDEN</span> baby elephant 🐘', col: '#F07AB0' });
  if (t > T0 && t < T0 + 0.35) { ovKind = 'flash'; ovT0 = T0; }
});
// ===== THE DRAGON =====
SZ(cut('D1'), (lt, t) => {   // "But the most liked comment wasn't even asking for anything." — rising up toward the sky island
  allBob(t); gift.visible = false; dragonAt(t); const k = sm(clamp01(lt / 3.6));
  cam(vlerp(V(4, 8, 58), V(8, 40, 20), k), vlerp(V(0, 4, 20), ISLE.clone().add(V(0, 6, 0)), k), 50); godRay(0, V(ISLE.x, ISLE.y - 30, ISLE.z), 60, 14, 0.14, '#ffe6a0');
  focus = vlerp(V(0, 0, 30), ISLE, k); span = 60; hdr(cut('D1'), '👑 MOST LIKED COMMENT', '');
});
S(cut('D2'), (lt, t) => {   // the comment itself, likes counting up to 21
  dragonAt(t); const a = 0.2 + lt * 0.12, c = ISLE.clone().add(V(0, 4, 0)); cam(c.clone().add(V(Math.sin(a) * 60, 6, Math.cos(a) * 60)), c, 46); focus = ISLE; span = 30;
  const n = Math.round(21 * clamp01((t - WT('D2', 9)) / 0.9)); hdr(cut('D1'), '👑 MOST LIKED COMMENT', '');
  card(cut('D2') + 0.05, '@caleb_gunn_2', 'Nobodys liking it but its still the most no?', 24, { big: true, likes: n, col: '#E5533D' });
});
const DRG = WT('D3', 6);
SZ(cut('D3'), (lt, t) => {   // "Caleb, you were right. The golden dragon is yours." — the dragon and his name plaque
  dragonAt(t, { fast: t > DRG }); const dp = dragon.position.clone(); const k = sm(clamp01(lt / 3.6));
  cam(vlerp(ISLE.clone().add(V(16, 10, 60)), ISLE.clone().add(V(10, 13, 46)), k), vlerp(ISLE.clone().add(V(0, 4, 18)), dp.clone().add(V(0, 8, 3)), k), 46);
  if (t > DRG && t < DRG + 0.4) { ovKind = 'flash'; ovT0 = DRG; shake = 0.12; }
  if (t > DRG) for (let i = 0; i < 18; i++) { const a = t * 0.8 + i * 0.9, r = 8 + (i % 5) * 2; spr(dp.clone().add(V(Math.cos(a) * r, 4 + (i % 7) * 1.4, Math.sin(a) * r)), 0.35, '#ffe28a', 0.45); }
  glowL(dp.clone().add(V(0, 10, 10)), '#ffd070', 50); godRay(0, V(ISLE.x, ISLE.y - 30, ISLE.z), 60, 14, 0.12, '#ffe6a0');
  focus = ISLE; span = 30; hdr(cut('D3'), 'GOLDEN DRAGON 🐉', 'belongs to <span class="y">@caleb_gunn_2</span>', { pulse: t > DRG, big: 80 });
});
// ===== 500 FOLLOWERS: 500 ANIMALS =====
const UNL = WT('M1', 5); REV = WT('M1', 9);
function confetti(c, t, t0, n = 40) { const d = t - t0; if (d < 0 || d > 2.2) return; const cols = ['#FFE23B', '#E5533D', '#3D7BF0', '#47B26B', '#F07AB0'];
  for (let i = 0; i < n; i++) { const v = V((hash(i) - 0.5) * 16, 10 + hash(i + 3) * 8, (hash(i + 6) - 0.5) * 16); spr(c.clone().addScaledVector(v, d).add(V(0, -9 * d * d, 0)), 0.45, cols[i % 5], clamp01(1 - d / 2.2)); } }
const fieldCount = t => 16 + FIELD.filter(f => t >= REV + f.d + 0.1).length;
SZ(cut('M1'), (lt, t) => {   // "And you just hit five hundred followers." — confetti over the (still mostly empty) zoo
  allBob(t); gift.visible = false; const k = sm(clamp01(lt / 2.4)); cam(vlerp(V(0, 30, 80), V(0, 46, 96), k), V(0, 0, 10), 50);
  if (t > UNL && t < UNL + 0.35) { ovKind = 'flash'; ovT0 = UNL; } confetti(V(0, 6, 34), t, UNL, 60); confetti(V(-20, 6, 20), t, UNL + 0.15, 40); confetti(V(20, 6, 20), t, UNL + 0.3, 40);
  focus = V(0, 0, 20); span = 60; hdr(cut('M1'), t < UNL ? '🎉 YOU HIT…' : '🎉 500 FOLLOWERS', t < UNL ? '' : 'so we filled <span class="y">THE ZOO</span>', { pulse: t > UNL });
});
S(REV - 0.3, (lt, t) => {   // "So we filled the zoo with five hundred animals." — they pop in row after row, camera pulls up and back
  allBob(t); gift.visible = false; const k = sm(clamp01(lt / 2.6)); scene.fog.near = 300; scene.fog.far = 900;
  cam(vlerp(V(0, 34, 70), V(0, 120, 110), k), vlerp(V(0, 0, 0), V(0, 0, -170), k), 50);
  focus = vlerp(V(0, 0, 0), V(0, 0, -170), k); span = lerp(70, 230, k);
  const n = fieldCount(t); hdr(REV - 0.3, `🐾 ${n} ANIMALS`, n >= 500 ? 'one for <span class="y">EVERY</span> follower' : 'and counting…', { pulse: n >= 500, big: 84 });
});
SZ(cut('M2'), (lt, t) => {   // "Every commenter got a cage with their name on it." — low dolly past the name signs
  allBob(t); gift.visible = false; const z = HZ(0); const x = lerp(-61.5, -74.5, sm(clamp01(lt / 3.4)));
  cam(V(x + 5, 5.2, z + 21), V(x, 3.0, z + 5.7), 40); focus = V(x, 0, z); span = 26;
  hdr(cut('M2'), 'EVERY COMMENTER 🏷️', 'got a <span class="y">CAGE</span> with their NAME');
});
SZ(WT('M2', 10) - 0.1, (lt, t) => {   // "Find yours." — fast flyover down the avenue
  allBob(t); gift.visible = false; const z = lerp(30, -230, sm(clamp01(lt / 1.6))); scene.fog.near = 220; scene.fog.far = 700;
  cam(V(0, 26, z + 34), V(0, 0, z - 30), 52); focus = V(0, 0, z - 20); span = 70;
  hdr(WT('M2', 10) - 0.1, 'FIND YOUR NAME 🔎', 'pause & <span class="y">LOOK</span>', { pulse: true });
});
SZ(cut('E1'), (lt, t) => {   // "Next stop, one thousand. Share this to unlock it." — the mystery cage
  qMark.visible = t < WT('E1', 4); qMark.position.copy(CG).add(V(0, 9.8 + 0.3 * Math.sin(t * 3), 0)); qMark.scale.setScalar(5 + 0.3 * Math.sin(t * 4));
  if (t >= WT('E1', 4)) cageEyes.visible = Math.sin(t * 2.2) > -0.85;
  glowL(CG.clone().add(V(0, 7, 4)), '#ffe23b', 60);
  cam(vlerp(CG.clone().add(V(0, 6, 34)), CG.clone().add(V(0, 7, 20)), sm(clamp01(lt / 3.4))), CG.clone().add(V(0, 8, 0)), 44); qMark.lookAt(camera.position); shake = t > WT('E1', 7) ? 0.02 : 0;
  focus = CG; span = 24;
  if (t < WT('E1', 4)) hdr(cut('E1'), 'NEXT: 1,000 FOLLOWERS', 'opens <span class="y">THE CAGE ❓</span>');
  else hdr(WT('E1', 4), 'SHARE THIS ➡️', 'to <span class="y">UNLOCK</span> it 🔓', { pulse: true, big: 84 });
}, 'cage');
SZ(WT('E1', 9) - 0.1, (lt, t) => {   // "And comment the creature you want." — slow pan over the full zoo
  allBob(t); gift.visible = false; const z = HZ(2); const x = lerp(-40, 40, lt / 3.4);
  cam(V(x, 26, z + 36), V(x + 2, 0, z - 8), 46); focus = V(x, 0, z); span = 40;
  hdr(WT('E1', 9) - 0.1, 'COMMENT 👇', 'the <span class="y">CREATURE</span> you want');
});

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false;
  HDR = null; CARDS = []; RAYS.forEach(r => (r.visible = false)); zoomPass.uniforms.amt.value = 0; gift.visible = true; gift.rotation.set(0, 0, 0); qMark.visible = false; cageEyes.visible = false; spotDisc.visible = false; dino.rotation.set(0, 0, 0); dino.position.copy(DZ); wings[0].rotation.set(0, 0, 0); wings[1].rotation.set(0, 0, 0);
  allCrit().forEach(c => { c.g.visible = true; c.g.position.copy(c.base); c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(c.s); });
  SPR.forEach(s => (s.visible = false)); BOLT.forEach(b => (b.visible = false)); sprI = 0; boltI = 0; fxL.forEach(l => (l.intensity = 0)); fxLI = 0;
  shake = 0; subj = []; ovKind = ''; capOff = false; REDK = 0;
  const late = t >= cut('M1') - 0.2; EXT.forEach(m => (m.visible = late)); OLDZ.forEach(m => (m.visible = !late)); HILLS.forEach(([h, z]) => (h.position.z = late ? z - 190 : z));
  applyMode(sh.mode);
  fieldAt(t, late);
  sh.fn(lt, t);
  if (sh.mode === 'mix') applyMode('mix');
  motes(t, sh.mode === 'cage' ? '#c8b8ff' : '#ffe6b0');
  { let z = zoomPass.uniforms.amt.value; if (CUTZ.has(si) && lt < 0.16) z = Math.max(z, 0.11 * (1 - lt / 0.16));
    if (si + 1 < SHOTS.length && CUTZ.has(si + 1)) { const d = SHOTS[si + 1].t0 - t; if (d < 0.14) z = Math.max(z, 0.11 * (1 - d / 0.14)); }
    zoomPass.uniforms.amt.value = z; }
  const cp = camera.position;
  folk.forEach(f => {
    if (!f.holder.visible || f.keep) return;
    const fh = f.head.getWorldPosition(new THREE.Vector3()); if (subj.some(q => q.distanceTo(f.holder.position) < 4.2 || q.distanceTo(fh) < 4.2)) return;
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
const NAMED = { keeper };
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
