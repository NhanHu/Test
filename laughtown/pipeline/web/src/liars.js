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
import WORDS from './liars_words.json';
import TIMING from './liars_timing.json';

(async () => {
const W = 1080, H = 1920, FPS = 30, END = TIMING.total;
const params = new URLSearchParams(location.search);
const SCALE = +(params.get('scale') || 1);
const RW = Math.round(W * SCALE), RH = Math.round(H * SCALE);
await Promise.all(['900 80px Cap', '400 80px Sign', '700 80px Hand'].map(f => document.fonts.load(f)));

// ---------------------------------------------------------------- utils
let seed = 4141;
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

// ================================================================ LIE TOWERS (story body)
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
const me = makeChar({ kid: true, skin: '#D9A066', shirt: '#E5533D', sleeves: true, pants: '#2E3A5C', shoes: '#F4F4F4', hair: 'Spiky', hairColor: '#231712', band: '#231712', face: 'smirk' });
const granny = makeChar({ skin: '#F0D2B6', shirt: '#C98BB9', sleeves: true, pants: '#6E5A7C', shoes: '#4A3426', hair: 'Bun', hairColor: '#ECECEC', face: 'smile', scale: 0.94 });
const dave = makeChar({ skin: '#F2C49B', shirt: '#3D7BF0', sleeves: true, pants: '#3B3B44', shoes: '#2a2a30', hair: 'Short', hairColor: '#7A4A24', face: 'grin', beard: true });
const wife = makeChar({ skin: '#B97A48', shirt: '#F2B632', sleeves: false, pants: '#2F5D50', shoes: '#F4F4F4', hair: 'Bob', hairColor: '#2A1B12', face: 'proud' });
const newKid = makeChar({ kid: true, skin: '#CFE3BE', shirt: '#F4F4F4', sleeves: true, pants: '#5C6BC0', shoes: '#F4F4F4', hair: 'Short', hairColor: '#1A1A1F', band: '#1A1A1F', face: 'smile' });
const folk = [];
const antenna = new THREE.Group(); newKid.head.add(antenna);
for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), mat('c', '#7FD17A')); st.position.set(s * 0.38, 2.2, 0); st.rotation.z = -s * 0.35; antenna.add(st);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshStandardMaterial({ color: '#B8FF7A', emissive: '#7CFF3A', emissiveIntensity: 1.6 })); ball.position.set(s * 0.66, 2.95, 0); antenna.add(ball); }

// ---------------------------------------------------------------- the street + lie towers
{ const grassT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6cc84e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#63bd46', '#76d258', '#5fb442', '#80d862'], 3); }, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const roadT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#50535b'; g.fillRect(0, 0, w, h); speckle(g, w, h, 4000, ['#484b53', '#585b63', '#44474f'], 2); g.fillStyle = '#F2D45C'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y + 20, 10, 70); g.fillStyle = '#fff'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h); }, [1, 40]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 700), new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, -60); road.receiveShadow = true; scene.add(road);
  const walkT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4e6ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9ccd2'; g.lineWidth = 3; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [1, 140]);
  for (const s of [-1, 1]) { const wk = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 700), new THREE.MeshStandardMaterial({ map: walkT, roughness: 0.9 })); wk.rotation.x = -Math.PI / 2; wk.position.set(s * 9.2, 0.05, -60); wk.receiveShadow = true; scene.add(wk); }
  const pines = [], trees = [], lamps = [], bushes = [];
  for (let i = 0; i < 260; i++) { const s = rnd() < 0.5 ? -1 : 1; pines.push({ pos: V(s * range(46, 200), 0, range(-420, 200)), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  for (let k = -9; k <= 6; k++) for (const s of [-1, 1]) { trees.push({ pos: V(s * 11.8, 0, k * 22 + 11), rotY: range(0, 6), scale: range(0.8, 1.05) }); if (k % 2 === 0) lamps.push({ pos: V(s * 8.2, 0.05, k * 22 + 11), rotY: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
  scatter(kit.Pine, pines); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps);
  const clouds = []; for (let i = 0; i < 18; i++) clouds.push({ pos: V(range(-260, 260), range(80, 120), range(-400, 200)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
}
const HB = new THREE.Box3().setFromObject(meshGroup(kit.House_A)); const HSZ = HB.getSize(new THREE.Vector3());
const FH = 3.6;
const WALLS = ['#9FC7B5', '#F2D4A0', '#C9D8F0', '#F0C2C2', '#D9E8B0', '#E8D0F0', '#FFE7B0', '#BFE3F2'];
const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227'];
const TOWERS = [];
function tower(x, z, rotY, base, o = {}) {
  const wall = o.wall || pick(WALLS), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  const house = meshGroup(rnd() < 0.5 ? kit.House_A : kit.House_B, { Wall: wall, Roof: pick(ROOFS), Door: pick(DOORS) }); g.add(house);
  const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = wall; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(0, h - 8, w, 8); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 0, w, 4);
    for (const x0 of [34, 148]) { c.fillStyle = '#FFFFFF'; c.fillRect(x0 - 6, 28, 86, 66); c.fillStyle = '#8FCBF2'; c.fillRect(x0, 34, 74, 54); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x0 + 6, 38, 18, 46); c.fillStyle = '#FFFFFF'; c.fillRect(x0 + 35, 34, 4, 54); c.fillRect(x0, 59, 74, 4); } }, [2, 1]);
  const w = HSZ.x * 0.84, d = HSZ.z * 0.84;
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); box.castShadow = box.receiveShadow = true; box.scale.set(w, 1, d); g.add(box);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.2, 0.3), mat('c', pick(DOORS))); door.position.set(0, 2.1, d / 2 + 0.1); g.add(door);
  const tw = { g, house, box, tex, door, base, n: base, x, z, wall, fwd: V(Math.sin(rotY), 0, Math.cos(rotY)) }; TOWERS.push(tw); setFloors(tw, base); return tw;
}
function setFloors(tw, n) { tw.n = n; const h = Math.max(n, 0.0001) * FH; tw.box.scale.y = h; tw.box.position.y = h / 2; tw.box.visible = n > 0.01; tw.door.visible = n > 0.5; tw.tex.repeat.set(2, Math.max(n, 0.01)); tw.house.position.y = Math.max(n, 0) * FH; }
const topOf = tw => V(tw.x, tw.n * FH + HSZ.y, tw.z);
const frontOf = (tw, d = 4) => V(tw.x, 0.04, tw.z).addScaledVector(tw.fwd, HSZ.z / 2 + d);
// the street: random liars everywhere, plus the four we meet
let myT, grannyT, daveT, kidT;
for (let k = -9; k <= 6; k++) for (const side of [-1, 1]) {
  const x = side * 19, z = k * 22, ry = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  if (side < 0 && k === 0) myT = tower(x, z, ry, 2, { wall: '#C9D8F0' });
  else if (side > 0 && k === -1) grannyT = tower(x, z, ry, 0, { wall: '#F0C2C2' });
  else if (side < 0 && k === -3) daveT = tower(x, z, ry, 39, { wall: '#FFE7B0' });
  else if (side > 0 && k === 1) kidT = tower(x, z, ry, 0, { wall: '#D9E8B0' });
  else tower(x, z, ry, Math.floor(Math.pow(hash(k * 7 + side * 3 + 40), 2.2) * 14));
}
// the mayor: a monster tower at the end of the street, wrapped in its own storm
const mayorT = tower(0, -300, 0, 340, { wall: '#E8D0F0' }); mayorT.g.scale.setScalar(2.2);
const stormG = new THREE.Group(); scene.add(stormG);
{ const cm = new THREE.MeshStandardMaterial({ color: '#5a5f72', roughness: 1 }); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 30 + hash(i) * 16; const s = new THREE.Mesh(new THREE.SphereGeometry(12 + hash(i + 5) * 10, 16, 10), cm); s.position.set(Math.cos(a) * r, 190 + (hash(i + 9) - 0.5) * 22, Math.sin(a) * r); s.scale.y = 0.6; stormG.add(s); } stormG.position.set(0, 0, -300); }
// moving truck by the new kid's house
const truck = meshGroup(kit.Truck); truck.position.copy(frontOf(kidT, 1)).add(V(-6.5, 0, 10)); truck.rotation.y = 0; scene.add(truck);
// space: stars + a planet below
const stars = new THREE.Points((() => { const g = new THREE.BufferGeometry(); const p = []; for (let i = 0; i < 2600; i++) { const u = hash(i * 1.7) * 2 - 1, a = hash(i * 3.3) * Math.PI * 2, r = 1600; const s = Math.sqrt(1 - u * u); p.push(Math.cos(a) * s * r, u * r, Math.sin(a) * s * r); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false }));
scene.add(stars);
const planetT = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#2f7fd6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? 'rgba(90,170,80,0.9)' : 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(hash(i) * w, hash(i + 7) * h, 20 + hash(i + 3) * 90, 10 + hash(i + 4) * 40, hash(i + 5) * 3, 0, 7); g.fill(); } });
const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ map: planetT, roughness: 0.9, emissive: '#1a3a6a', emissiveIntensity: 0.25, fog: false })); scene.add(planet);
const dust = [];
function puff(p, t, t0, n = 20, r = 7) { const d = t - t0; if (d < 0 || d > 1.1) return; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; spr(p.clone().add(V(Math.cos(a) * (2 + d * r), 0.8 + d * 2 + hash(i) * 1.5, Math.sin(a) * (2 + d * r))), 2.2 + d * 2.5, '#fff7ea', 0.75 * (1 - d / 1.1)); } }
function popTo(tw, t, t0, from, to, dur = 0.28) { const k = clamp01((t - t0) / dur); setFloors(tw, t < t0 ? from : from + (to - from) * (k >= 1 ? 1 : backOut(k))); if (t >= t0 && t < t0 + 0.35) shake = Math.max(shake, 0.45 * (1 - (t - t0) / 0.35)); puff(V(tw.x, 0, tw.z), t, t0); }
const backOut = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

// ---------------------------------------------------------------- light modes: BRIGHT
const SKY = {
  blue: gradientTex([[0, '#3a8cf0'], [0.42, '#7cbff7'], [0.8, '#c6e6ff'], [1, '#eef8ff']]),
  storm: gradientTex([[0, '#3a3f58'], [0.5, '#6a7290'], [1, '#c6cfe0']]),
  space: gradientTex([[0, '#02030a'], [0.6, '#070a1e'], [1, '#14204a']]),
};
let MODE = '', REDK = 0;
function applyMode(m) {
  MODE = m;
  const set = (bg, fog, hc, hg, hi, sc, si, env, exp, bs, bt) => {
    scene.background = SKY[bg]; scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = env;
    renderer.toneMappingExposure = exp; bloom.strength = bs; bloom.threshold = bt;
  };
  if (m === 'day') set('blue', [0xd6ecff, 300, 900], 0xffffff, 0x8aa070, 1.12, 0xfff1dc, 3.4, 0.3, 0.98, 0.12, 1.15);
  if (m === 'storm') set('storm', [0xaab4c8, 300, 1000], 0xdde4f4, 0x6a7060, 1.05, 0xe6ecff, 2.5, 0.28, 0.98, 0.2, 1.1);
  if (m === 'space') set('space', [0x000000, 9000, 20000], 0xc8d4ff, 0x30384a, 0.8, 0xfff4e4, 2.6, 0.22, 0.95, 0.18, 1.15);
  rim.intensity = 2.4; rim.color.set(0xffffff);
  grade.uniforms.sat.value = 1.24; grade.uniforms.vig.value = m === 'space' ? 0.42 : 0.2;
}
let CHIP = null; const chip = (t0, txt) => { CHIP = { t0, txt }; };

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
  if (CHIP) { const k = clamp01((t - CHIP.t0) / 0.18); h += `<div style="position:absolute;left:0;right:0;top:19.5%;text-align:center;opacity:${k};transform:scale(${lerp(1.2, 1, ease(k))})"><span style="display:inline-block;background:#fff;color:#111;border-radius:${px(40)};padding:${px(12)} ${px(32)};font:900 ${px(46)} Cap;box-shadow:0 ${px(8)} ${px(20)} rgba(0,0,0,.35)">${CHIP.txt}</span></div>`; }
  if (kind === 'flash') h += `<div class="full" style="background:#fff6e0;opacity:${0.55 * clamp01(1 - lt / 0.22)}"></div>`;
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
const CUTZ = new Set(); const SZ = (t0, fn, md = 'day') => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
const cut = id => L[id] - 0.1;
const MYF = frontOf(myT, 3.5), GRF = frontOf(grannyT, 3.5), DVF = frontOf(daveT, 3.5), KDF = frontOf(kidT, 3.5);
const ROCKET = WT('B3', 2) + 0.42;
// ===== HOOK: BOOM — my house jumps a floor =====
SZ(0, (lt, t) => {
  popTo(myT, t, 0.02, 2, 3); popTo(myT, t, WT('H1', 9), 3, 4);
  if (t > 0.04 && t < 0.3) { ovKind = 'flash'; ovT0 = 0.04; }
  P(me, MYF, faceTo(MYF, V(0, 0, MYF.z + 4)) + 0.6, t < 1.2 ? 'shock' : 'shrug', t, t < 1.2 ? 'shock' : 'smirk');
  const k = sm(clamp01(lt / 3.6)); const c = MYF.clone();
  cam(vlerp(c.clone().add(V(13, 2.2, 7)), c.clone().add(V(10.5, 2.6, 5.5)), k), V(myT.x, myT.n * FH * 0.62 + 3, myT.z), 52);
  focus = V(myT.x, 0, myT.z); span = 26; subj = [headOf(me)];
  hdr(0, 'IN THIS TOWN…', 'every <span class="y">LIE</span> = +1 FLOOR 🏢', { pulse: true });
  chip(0.15, `🤥 “I did my homework” · 🏢 ${Math.round(myT.n) + 1} FLOORS`);
});
// ===== GRANDMA: never lied, one floor =====
SZ(cut('A1'), (lt, t) => {
  P(granny, GRF, faceTo(GRF, V(0, 0, GRF.z + 6)) - 0.5, 'wave', t, 'smile');
  const c = GRF.clone(); const k = sm(clamp01(lt / 2.2));
  cam(vlerp(c.clone().add(V(-19, 6.5, 9)), c.clone().add(V(-16, 6, 7.5)), k), c.clone().add(V(3, 5.5, -1)), 48);
  focus = V(grannyT.x, 0, grannyT.z); span = 22; subj = [headOf(granny)];
  hdr(cut('A1'), 'GRANDMA 👵', 'never lied · <span class="y">1 FLOOR</span>'); if (t > WT('A1', 4)) chip(WT('A1', 4), '🏠 1 FLOOR');
});
// ===== MR. DAVE: forty floors =====
SZ(cut('A2'), (lt, t) => {
  const c = DVF.clone(); const wp = c.clone().add(V(0, 0, 2.2)), dp = c.clone().add(V(0, 0, -2.2));
  P(dave, dp, faceTo(dp, wp) + 0.7, 'thumbs', t, 'grin'); P(wife, wp, faceTo(wp, dp) - 0.7, 'palms', t + 0.4, 'proud');
  const T1 = WT('A2', 8) - 0.35, up = sm(clamp01((t - T1) / 1.5));
  const top = topOf(daveT); const base = c.clone().add(V(13, 3.5, 2));
  cam(vlerp(base, base.clone().add(V(20, 18, 6)), up), vlerp(c.clone().add(V(0, 4, 0)), top.clone().add(V(0, -6, 0)), up), lerp(46, 58, up));
  focus = vlerp(c, V(daveT.x, 60, daveT.z), up); span = lerp(18, 80, up); subj = up < 0.2 ? [headOf(dave), headOf(wife)] : [];
  hdr(cut('A2'), 'MR. DAVE 🍝', '“I <span class="y">LOVE</span> your cooking”');
  if (t > T1) chip(T1, `🏢 ${Math.max(1, Math.round(1 + 39 * clamp01((t - T1) / 1.4)))} FLOORS`);
});
// ===== THE MAYOR: his own weather =====
SZ(cut('A3'), (lt, t) => {
  stormG.visible = true; const k = sm(clamp01(lt / 2.0)); const M = V(0, 0, -300);
  cam(vlerp(V(6, 4, -150), V(5, 6, -170), k), V(0, lerp(120, 170, k), -300), 54);
  for (const [i, a] of [[0, 0.3], [1, 0.9], [2, 1.6]]) { const tt = (t * 1.6 + a) % 2; if (tt < 0.22) { const p0 = M.clone().add(V(Math.cos(a * 4) * 30, 188, Math.sin(a * 4) * 30)); bolt(p0, p0.clone().add(V(Math.sin(a * 9) * 22, -70, 10)), t, { r: 0.9 }); glowL(p0.clone().add(V(0, -20, 0)), '#cfe0ff', 900); } }
  focus = V(0, 0, -260); span = 90;
  hdr(cut('A3'), 'THE MAYOR 🏛️', 'his house has its own <span class="y">WEATHER</span> ⛈️'); chip(cut('A3') + 0.2, '🏢 ??? FLOORS');
}, 'storm');
// ===== THE NEW KID =====
SZ(cut('B1'), (lt, t) => {
  P(newKid, KDF, faceTo(KDF, V(0, 0, KDF.z - 4)) + 0.4, 'shyWave', t, 'smile');
  const c = KDF.clone(); const k = sm(clamp01(lt / 3.8));
  cam(vlerp(c.clone().add(V(-15, 5, -8)), c.clone().add(V(-11, 4.2, -5.5)), k), c.clone().add(V(1.5, 3.6, 0.5)), 46);
  focus = V(kidT.x, 0, kidT.z); span = 24; subj = [headOf(newKid)];
  hdr(cut('B1'), 'THE NEW KID 📦', '<span class="y">1 FLOOR</span> · never lied once'); if (t > WT('B1', 6)) chip(WT('B1', 6), '🏠 1 FLOOR · 0 LIES');
});
const MEP = KDF.clone().add(V(-4.2, 0, -1.2));
SZ(cut('B2'), (lt, t) => {   // over my shoulder: "are you human?"
  P(newKid, KDF, faceTo(KDF, MEP), 'idle', t, 'smile'); P(me, MEP, faceTo(MEP, KDF), 'curious', t, 'curious');
  const k = sm(clamp01(lt / 1.8)); const dk = KDF.clone().sub(MEP).normalize(), sd = V(dk.z, 0, -dk.x); const sh0 = MEP.clone().addScaledVector(dk, -6.5).addScaledVector(sd, 2.8).add(V(0, 5.4, 0));
  cam(vlerp(sh0, sh0.clone().addScaledVector(dk, 0.9), k), headOf(newKid).add(V(0, -0.3, 0)), 40);
  focus = KDF.clone(); span = 14; subj = [headOf(newKid)];
  hdr(cut('B2'), 'ME:', '“are you <span class="y">HUMAN</span>?” 🤨');
});
SZ(cut('B3'), (lt, t) => {   // close on him: "yes" — a little too perfect
  P(newKid, KDF, faceTo(KDF, MEP), 'nod', t, t > WT('B3', 2) ? 'grin' : 'smile'); const h = headOf(newKid), k = sm(clamp01(lt / 1.2)); const dk = MEP.clone().sub(KDF).normalize(), sd = V(dk.z, 0, -dk.x);
  cam(vlerp(h.clone().addScaledVector(dk, 8).addScaledVector(sd, -3.4).add(V(0, 0.4, 0)), h.clone().addScaledVector(dk, 6.4).addScaledVector(sd, -2.6).add(V(0, 0.3, 0)), k), h.clone().add(V(0, -0.9, 0)), 40);
  focus = KDF.clone(); span = 12; subj = [h];
  hdr(cut('B3'), 'HIM:', '“<span class="y">YES</span>” 🙂');
});
// ===== BOOM: his house rockets into the sky =====
const rocketN = t => t < ROCKET ? 0 : 6 + 520 * Math.pow(clamp01((t - ROCKET) / 2.3), 2.2) + 26 * (t - ROCKET);
SZ(ROCKET - 0.04, (lt, t) => {
  setFloors(kidT, rocketN(t)); antenna.visible = true;
  P(newKid, KDF, faceTo(KDF, MEP) + 0.3, 'cheer', t, 'evil'); P(me, MEP, faceTo(MEP, KDF), 'shock', t, 'shock');
  if (lt < 0.3) { ovKind = 'flash'; ovT0 = ROCKET; } shake = 0.5 * clamp01(1 - lt / 1.2) + 0.08;
  puff(V(kidT.x, 0, kidT.z), t, ROCKET, 30, 12);
  const top = topOf(kidT), k = sm(clamp01(lt / 2.0));
  const cp = V(-3, 6 + 46 * k, kidT.z - 58); cam(cp, V(kidT.x, lerp(14, 110, sm(clamp01(lt / 1.6))), kidT.z), 58);
  focus = V(kidT.x, 0, kidT.z); span = 60;
  hdr(ROCKET, 'HE LIED…', 'he’s <span class="y">NOT HUMAN</span> 👽', { pulse: true, big: 90 }); chip(ROCKET + 0.1, `🏢 ${Math.round(rocketN(t)) + 1} FLOORS`);
});
// ===== SPACE: we still can't see the top =====
const SPACE = cut('C1');
function spaceShot(lt, t, o = {}) {
  setFloors(kidT, rocketN(t) + 300); antenna.visible = true; stars.visible = true; planet.visible = true;
  const top = topOf(kidT); stars.position.copy(top); planet.scale.setScalar(1400); planet.position.copy(top).add(V(0, -1900, 0)); planet.rotation.y = t * 0.02;
  const roofP = top.clone().add(V(0, -0.3, 0)); P(newKid, roofP, Math.PI / 2 + 0.2, 'wave', t, 'evil'); newKid.holder.scale.setScalar(1);
  const a = 0.6 + (t - SPACE) * 0.12; const r = o.r ?? 22;
  cam(top.clone().add(V(Math.cos(a) * r, (o.h ?? 7) + Math.sin(t * 0.5), Math.sin(a) * r)), top.clone().add(V(0, o.ly ?? 2.5, 0)), 56);
  focus = top.clone(); span = 40; subj = [headOf(newKid)];
}
SZ(SPACE, (lt, t) => { spaceShot(lt, t); hdr(SPACE, '🚀 STILL GOING…', 'we can’t see <span class="y">THE TOP</span>'); chip(SPACE + 0.1, `🏢 ${(Math.round(rocketN(t) + 300) + 1).toLocaleString('en-US')} FLOORS`); }, 'space');
SZ(cut('E1'), (lt, t) => {
  spaceShot(lt, t, { r: 30, h: 10, ly: -3 });
  if (t < WT('E1', 7)) hdr(cut('E1'), 'COMMENT 👇', 'your <span class="y">BIGGEST LIE</span> 🤥', { pulse: true });
  else hdr(WT('E1', 7), 'HOW TALL', 'is <span class="y">YOUR</span> house? 🏢', { pulse: true });
}, 'space');

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false; antenna.visible = false; stars.visible = false; planet.visible = false; stormG.visible = false; dust.length = 0;
  HDR = null; CARDS = []; CHIP = null; RAYS.forEach(r => (r.visible = false)); zoomPass.uniforms.amt.value = 0;
  SPR.forEach(s => (s.visible = false)); BOLT.forEach(b => (b.visible = false)); sprI = 0; boltI = 0; fxL.forEach(l => (l.intensity = 0)); fxLI = 0;
  shake = 0; subj = []; ovKind = ''; capOff = false; REDK = 0;
  TOWERS.forEach(tw => setFloors(tw, tw.base));
  applyMode(sh.mode);
  sh.fn(lt, t);
  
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
const NAMED = { me, newKid };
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
