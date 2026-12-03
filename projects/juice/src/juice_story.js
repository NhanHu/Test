// ================================================================ THE DANCING PLAGUE (story body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));
const WT = (line, i) => { const ws = WORDS.filter(w => w.line === line); return ws[Math.min(i, ws.length - 1)].t; };
const addBox = (parent, size, pos, col, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat('c', col)); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };


// ================================================================ "BUT I WORE THE JUICE" — toon engine
const folk = [];
bokeh.enabled = false;
const RAMP = new THREE.DataTexture(new Uint8Array([88, 88, 88, 255, 168, 168, 168, 255, 255, 255, 255, 255]), 3, 1); RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true;
const TM = {}; const toon = (c, o = {}) => { const k = c + JSON.stringify(Object.keys(o)); if (!o.map && TM[k]) return TM[k]; const m = new THREE.MeshToonMaterial({ color: c, gradientMap: RAMP, ...o }); if (!o.map) TM[k] = m; return m; };
const INKM = new THREE.MeshBasicMaterial({ color: '#10122a', side: THREE.BackSide, fog: false });
function inflate(geo, w) { const g = geo.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return g; }
function T(geo, c, pos, parent = scene, w = 0.045, o = {}) { const m = new THREE.Mesh(geo, typeof c === 'string' ? toon(c, o) : c); if (pos) m.position.set(...pos); m.castShadow = true; m.receiveShadow = true; parent.add(m); if (w) { const ol = new THREE.Mesh(inflate(geo, w), INKM); m.add(ol); } return m; }
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// ---------------------------------------------------------------- faces
const FACE = {};
function face(name, f) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; FACE[name] = new THREE.MeshToonMaterial({ map: t, transparent: true, gradientMap: RAMP, depthWrite: false }); }
const K = '#10122a';
const eye = (g, x, y, rx = 40, ry = 50, px = 0, py = 0, pr = 20) => { g.fillStyle = '#fff'; g.strokeStyle = K; g.lineWidth = 11; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = K; g.beginPath(); g.arc(x + px, y + py, pr, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + pr * 0.35, y + py - pr * 0.4, pr * 0.32, 0, 7); g.fill(); };
const brow = (g, x1, y1, x2, y2) => { g.strokeStyle = K; g.lineWidth = 14; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const blush = (g, a = 0.45) => { g.fillStyle = `rgba(255,120,120,${a})`; g.beginPath(); g.ellipse(150, 320, 40, 22, 0, 0, 7); g.ellipse(362, 320, 40, 22, 0, 0, 7); g.fill(); };
const mouthO = (g, x, y, rx, ry) => { g.fillStyle = '#5a1a24'; g.strokeStyle = K; g.lineWidth = 11; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(x, y + ry * 0.45, rx * 0.55, ry * 0.35, 0, 0, 7); g.fill(); };
const smileLine = (g, x, y, w, d) => { g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + d, x + w, y); g.stroke(); };
const grinMouth = (g, x, y, w, d) => { g.fillStyle = '#5a1a24'; g.strokeStyle = K; g.lineWidth = 11; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + d * 2, x + w, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - w * 0.7, y + 2, w * 1.4, 14); };
face('neutral', g => { eye(g, 196, 236, 38, 48, 4, 4); eye(g, 316, 236, 38, 48, 4, 4); smileLine(g, 256, 340, 34, 10); });
face('talk', g => { eye(g, 196, 236, 38, 48, 4, 4); eye(g, 316, 236, 38, 48, 4, 4); mouthO(g, 256, 345, 30, 22); });
face('grin', g => { eye(g, 196, 236, 38, 48, 6, 2); eye(g, 316, 236, 38, 48, 6, 2); brow(g, 160, 168, 228, 176); brow(g, 284, 176, 352, 168); grinMouth(g, 256, 322, 80, 34); blush(g, 0.35); });
face('sly', g => { eye(g, 196, 240, 38, 40, 8, 6); eye(g, 316, 240, 38, 40, 8, 6); g.fillStyle = '#e8b48a'; g.fillRect(150, 190, 220, 34); brow(g, 156, 196, 236, 210); brow(g, 276, 210, 356, 196); g.strokeStyle = K; g.lineWidth = 12; g.beginPath(); g.moveTo(206, 340); g.quadraticCurveTo(266, 370, 310, 326); g.stroke(); });
face('squint', g => { g.strokeStyle = K; g.lineWidth = 14; g.beginPath(); g.moveTo(160, 210); g.lineTo(226, 240); g.lineTo(160, 268); g.moveTo(352, 210); g.lineTo(286, 240); g.lineTo(352, 268); g.stroke();
  g.fillStyle = '#7fd0ff'; g.strokeStyle = K; g.lineWidth = 6; for (const x of [178, 334]) { g.beginPath(); g.moveTo(x, 280); g.quadraticCurveTo(x - 18, 330, x, 345); g.quadraticCurveTo(x + 18, 330, x, 280); g.fill(); g.stroke(); }
  g.fillStyle = 'rgba(255,80,60,0.45)'; g.beginPath(); g.ellipse(256, 236, 150, 70, 0, 0, 7); g.fill(); mouthO(g, 256, 360, 40, 18); });
face('shock', g => { eye(g, 190, 230, 46, 60, 0, 0, 12); eye(g, 322, 230, 46, 60, 0, 0, 12); brow(g, 150, 150, 226, 140); brow(g, 286, 140, 362, 150); mouthO(g, 256, 355, 32, 42); });
face('happy', g => { g.strokeStyle = K; g.lineWidth = 14; g.beginPath(); g.arc(196, 250, 34, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(350, 250); g.arc(316, 250, 34, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); grinMouth(g, 256, 320, 70, 38); blush(g); });
face('scared', g => { eye(g, 196, 236, 40, 50, 0, 8, 14); eye(g, 316, 236, 40, 50, 0, 8, 14); brow(g, 160, 180, 226, 162); brow(g, 286, 162, 352, 180); g.strokeStyle = K; g.lineWidth = 10; g.beginPath(); g.moveTo(206, 350); for (let i = 0; i < 6; i++) g.lineTo(216 + i * 18, i % 2 ? 340 : 358); g.stroke(); g.fillStyle = '#9fdcff'; g.beginPath(); g.ellipse(380, 170, 14, 22, 0, 0, 7); g.fill(); });
face('stern', g => { eye(g, 196, 240, 36, 36, -4, 4, 16); eye(g, 316, 240, 36, 36, -4, 4, 16); brow(g, 160, 196, 230, 206); brow(g, 282, 206, 352, 196); smileLine(g, 256, 345, 30, -4); });
face('glasses', g => { eye(g, 196, 240, 30, 36, 0, 2, 14); eye(g, 316, 240, 30, 36, 0, 2, 14); g.strokeStyle = K; g.lineWidth = 9; g.beginPath(); g.arc(196, 240, 52, 0, 7); g.moveTo(368, 240); g.arc(316, 240, 52, 0, 7); g.moveTo(248, 236); g.lineTo(264, 236); g.stroke(); smileLine(g, 256, 345, 30, 10); blush(g, 0.3); });
face('glassesShock', g => { eye(g, 196, 240, 34, 42, 0, 0, 10); eye(g, 316, 240, 34, 42, 0, 0, 10); g.strokeStyle = K; g.lineWidth = 9; g.beginPath(); g.arc(196, 240, 54, 0, 7); g.moveTo(370, 240); g.arc(316, 240, 54, 0, 7); g.stroke(); mouthO(g, 256, 358, 26, 34); });
// ---------------------------------------------------------------- 2D cartoon characters (hand-drawn style, redrawn every frame) on camera-facing cards in the 3D world
const CHARS = [];
const CW = 760, CHH = 800, CARD_W = 3.6 * 760 / 512, CARD_H = CARD_W * CHH / CW;   // card size in world units
const PX = CARD_W / CW;   // world units per canvas px
function shade(hex, k) { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * (k > 0 ? 0.95 : 1.08)), Math.max(0, Math.min(1, h.l + k))); return '#' + c.getHexString(); }
function bean(o) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CHH; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H).translate(0, CARD_H / 2, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false, side: THREE.DoubleSide }));
  card.renderOrder = 2; const root = new THREE.Group(); root.add(card); scene.add(root);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false })); sh.scale.set(1.3 * (o.bw || 1), 1, 0.6); sh.position.y = 0.03; root.add(sh);
  const ch = { o, root, card, cv, g: cv.getContext('2d'), tex, flip: 1, hands: { L: [0, 0], R: [0, 0] }, headPx: [CW / 2, 200] };
  CHARS.push(ch); return ch;
}
const INKC = '#14152b';
function drawChar(ch, P, fc, t, o) {
  const g = ch.g, O = ch.o, bw = O.bw || 1; g.clearRect(0, 0, CW, CHH); g.lineCap = g.lineJoin = 'round';
  const br = Math.sin(t * 2.2 + (o.ph || 0)), bounce = o.bounce ? Math.abs(Math.sin(t * o.bounce)) * 26 : 0;
  const lean = P.lean * 60 + 4 * br, sway = (o.sway ?? 0.03) * 120 * Math.sin(t * 1.1 + (o.ph || 0));
  const footY = CHH - 34, hipY = footY - 150 - bounce, cx = CW / 2 + sway * 0.4;
  const bodyH = 210, bodyW = 118 * bw, chestY = hipY - bodyH + 40;
  const headR = 112, headX = cx + lean * 0.9 + P.tilt * 18 + sway * 0.6, headY = chestY - headR + 30 - P.tilt * 10 + 3 * br;
  const rim = MODE === 'day' ? '#ffffff' : MODE === 'grey' ? '#fff3d0' : '#9fe8ff';
  const stroke = (pts, w = 15) => { g.strokeStyle = INKC; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else pts.slice(1).forEach(p => g.lineTo(...p)); g.stroke(); };
  // legs (thin ink strokes with a little knee bend) + shoes
  for (const [sd, s] of [['L', 1], ['R', -1]]) { const l = sd === 'L' ? P.lL : P.lR; const hx = cx + s * 34 * bw, kx = hx + s * 6 - l[0] * 50, ky = hipY + 78 - Math.abs(l[0]) * 30, fx = hx + s * 10 - l[0] * 20 + l[1] * 30, fy = footY - l[1] * 30;
    stroke([[hx, hipY], [kx, ky], [fx, fy]], 14); g.fillStyle = shade(O.shoes || INKC, 0); g.strokeStyle = INKC; g.lineWidth = 8; g.beginPath(); g.ellipse(fx + s * 14, fy + 6, 32, 17, 0, 0, 7); g.fill(); g.stroke(); }
  // arms: angles from the pose (out + forward fold into a screen angle), elbow bend
  const arm = (sd, s) => { const a = sd === 'L' ? P.aL : P.aR; const wob = (o.wave && sd === 'R') ? 0.35 * Math.sin(t * 9) : 0;
    const sx = cx + lean * 0.5 + s * (bodyW - 14), sy = chestY + 40; const ang = (a[1] + wob) + Math.max(0, -a[0]) * 0.9, len1 = 92, len2 = 88;
    const ex = sx + s * Math.sin(ang) * len1, ey = sy + Math.cos(ang) * len1 * (1 - Math.max(0, -a[0]) * 0.12);
    const ang2 = ang - a[2] * 1.0 * (ang > 1.6 ? -1 : 1); const hx = ex + s * Math.sin(ang2) * len2, hy = ey + Math.cos(ang2) * len2;
    stroke([[sx, sy], [ex, ey], [hx, hy]], 13); g.fillStyle = INKC; g.beginPath(); g.arc(hx, hy, 17, 0, 7); g.fill(); ch.hands[sd] = [hx, hy]; };
  const front = s => (s === 1 ? P.aL : P.aR)[0] < -1.0;   // arms raised toward camera draw over the body
  for (const [sd, s] of [['L', 1], ['R', -1]]) if (!front(s)) arm(sd, s);
  // body: a soft bean with cel shading, rim light and a thick outline
  const bx = cx + lean * 0.5, by = hipY - bodyH / 2 + 10;
  g.save(); g.beginPath(); g.ellipse(bx, by, bodyW, bodyH / 2 + 8, lean * 0.004, 0, 7); g.closePath();
  const gr = g.createLinearGradient(bx - bodyW, by - bodyH / 2, bx + bodyW, by + bodyH / 2); gr.addColorStop(0, shade(O.shirt, 0.08)); gr.addColorStop(0.55, O.shirt); gr.addColorStop(1, shade(O.shirt, -0.12)); g.fillStyle = gr; g.fill();
  g.clip(); g.fillStyle = 'rgba(10,8,40,0.22)'; g.beginPath(); g.ellipse(bx + bodyW * 0.55, by + 30, bodyW * 0.75, bodyH * 0.7, 0, 0, 7); g.fill();
  g.strokeStyle = rim; g.globalAlpha = 0.85; g.lineWidth = 10; g.beginPath(); g.ellipse(bx - 5, by + 2, bodyW - 6, bodyH / 2 + 2, 0, Math.PI * 1.05, Math.PI * 1.45); g.stroke(); g.globalAlpha = 1;
  if (O.belt) { g.fillStyle = O.belt; g.fillRect(bx - bodyW, by + bodyH * 0.22, bodyW * 2, 22); }
  if (O.zip) { g.strokeStyle = shade(O.shirt, -0.2); g.lineWidth = 5; g.beginPath(); g.moveTo(bx, by - bodyH / 2); g.lineTo(bx, by + bodyH / 2); g.stroke(); }
  if (O.badge) { g.fillStyle = '#ffd84a'; g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 9 : 20; g.lineTo(bx - 40 + Math.cos(a) * r, by - 40 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
  g.restore(); g.strokeStyle = INKC; g.lineWidth = 11; g.beginPath(); g.ellipse(bx, by, bodyW, bodyH / 2 + 8, lean * 0.004, 0, 7); g.stroke();
  // head
  g.save(); g.beginPath(); g.arc(headX, headY, headR, 0, 7); const hg = g.createRadialGradient(headX - 40, headY - 50, 20, headX, headY, headR * 1.1); hg.addColorStop(0, shade(O.skin, 0.07)); hg.addColorStop(0.7, O.skin); hg.addColorStop(1, shade(O.skin, -0.1)); g.fillStyle = hg; g.fill();
  g.clip(); g.fillStyle = 'rgba(10,8,40,0.16)'; g.beginPath(); g.arc(headX + 70, headY + 40, headR, 0, 7); g.fill();
  const fimg = (FACE[fc] || FACE.neutral).map.image; g.drawImage(fimg, headX - headR * 1.12, headY - headR * 1.05, headR * 2.24, headR * 2.24);
  g.strokeStyle = rim; g.globalAlpha = 0.8; g.lineWidth = 9; g.beginPath(); g.arc(headX, headY, headR - 5, Math.PI * 0.95, Math.PI * 1.4); g.stroke(); g.globalAlpha = 1; g.restore();
  g.strokeStyle = INKC; g.lineWidth = 11; g.beginPath(); g.arc(headX, headY, headR, 0, 7); g.stroke();
  // hats
  const fillS = (c, f) => { g.fillStyle = c; g.strokeStyle = INKC; g.lineWidth = 10; g.beginPath(); f(); g.fill(); g.stroke(); };
  if (O.hat === 'beanie') { fillS(O.hatC, () => { g.arc(headX, headY - 18, headR + 4, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); }); fillS(O.hatC2, () => g.roundRect(headX - headR - 10, headY - 52, headR * 2 + 20, 40, 18)); fillS(O.hatC2, () => g.arc(headX, headY - headR - 30, 24, 0, 7));
    g.strokeStyle = shade(O.hatC, -0.15); g.lineWidth = 5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(headX + i * 26, headY - 56); g.lineTo(headX + i * 22, headY - headR + 6); g.stroke(); } }
  if (O.hat === 'cap') { fillS(O.hatC, () => { g.arc(headX, headY - 30, headR - 4, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); }); fillS(shade(O.hatC, -0.08), () => g.ellipse(headX + 50, headY - 44, 78, 16, 0.08, 0, 7)); }
  if (O.hat === 'police') { fillS(O.hatC, () => { g.moveTo(headX - 92, headY - 70); g.lineTo(headX - 112, headY - 150); g.lineTo(headX + 112, headY - 150); g.lineTo(headX + 92, headY - 70); g.closePath(); }); fillS(INKC, () => g.ellipse(headX, headY - 66, 110, 18, 0, 0, Math.PI)); fillS('#ffd84a', () => { for (let i = 0; i < 4; i++) { const a = i * 1.5708; g.lineTo(headX + Math.cos(a) * 18, headY - 110 + Math.sin(a) * 18); } g.closePath(); }); }
  if (O.hat === 'bun') { fillS(O.hatC, () => { g.arc(headX, headY - 20, headR + 2, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); }); fillS(O.hatC, () => g.arc(headX, headY - headR - 22, 38, 0, 7)); }
  for (const [sd, s] of [['L', 1], ['R', -1]]) if (front(s)) arm(sd, s);
  ch.headPx = [headX, headY]; ch.tex.needsUpdate = true;
}
const pxToWorld = (ch, x, y) => ch.card.localToWorld(V((x / CW - 0.5) * CARD_W, (1 - y / CHH) * CARD_H, 0.05));
// poses: arms [fwd(x), out(z), elbow], legs [hip, knee]
const POSE = {
  idle: { lean: 0, tilt: 0, aL: [0.08, 0.16, -0.15], aR: [0.08, 0.16, -0.15], lL: [0, 0], lR: [0, 0] },
  squeeze: { lean: -0.08, tilt: -0.25, aL: [-0.5, 0.25, -1.5], aR: [-2.75, 0.05, -1.05], lL: [0, 0], lR: [0, 0] },
  explain: { lean: 0.06, tilt: 0.1, aL: [-0.2, 0.2, -0.4], aR: [-1.3, 0.35, -0.7], lL: [0, 0], lR: [-0.1, 0.2] },
  rubEyes: { lean: 0.15, tilt: 0.2, aL: [-1.75, 0.3, -2.25], aR: [-1.75, 0.3, -2.25], lL: [-0.15, 0.3], lR: [0, 0] },
  photoUp: { lean: -0.15, tilt: -0.5, aL: [-2.5, 0.12, -0.5], aR: [-2.5, 0.12, -0.5], lL: [0, 0], lR: [0, 0] },
  lookPhoto: { lean: 0.12, tilt: 0.35, aL: [-1.1, 0.15, -1.2], aR: [-1.1, 0.15, -1.2], lL: [0, 0], lR: [0, 0] },
  cheer: { lean: -0.1, tilt: -0.2, aL: [-0.3, 2.5, -0.5], aR: [-0.3, 2.5, -0.5], lL: [-0.4, 0.8], lR: [0, 0] },
  bag: { lean: -0.05, tilt: 0, aL: [-0.15, 0.25, -0.3], aR: [-0.7, 0.3, -0.5], lL: [0, 0], lR: [0, 0] },
  wave: { lean: -0.05, tilt: 0.15, aL: [-0.15, 0.25, -0.3], aR: [-0.3, 2.5, -0.6], lL: [0, 0], lR: [0, 0] },
  handsUp: { lean: -0.12, tilt: -0.1, aL: [-0.4, 2.5, -1.1], aR: [-0.4, 2.5, -1.1], lL: [0, 0], lR: [0, 0] },
  point: { lean: 0.05, tilt: 0, aL: [0.05, 0.2, -0.2], aR: [-1.55, 0.5, -0.05], lL: [0, 0], lR: [0, 0] },
  cheeks: { lean: -0.1, tilt: -0.1, aL: [-0.7, 1.15, -1.75], aR: [-0.7, 1.15, -1.75], lL: [0, 0], lR: [0, 0] },
  shrug: { lean: 0, tilt: 0.25, aL: [-0.6, 0.9, -1.9], aR: [-0.6, 0.9, -1.9], lL: [0, 0], lR: [0, 0] },
  type: { lean: 0.15, tilt: 0.3, aL: [-1.1, 0.25, -0.9], aR: [-1.1, 0.25, -0.9], lL: [0, 0], lR: [0, 0] },
  arms: { lean: -0.05, tilt: 0, aL: [-1.0, 0.6, -1.9], aR: [-1.0, 0.6, -1.9], lL: [0, 0], lR: [0, 0] },
  sneak: { lean: 0.25, tilt: -0.1, aL: [-0.9, 0.4, -1.6], aR: [-0.9, 0.4, -1.6], lL: [-0.6, 0.9], lR: [0.2, 0.3] },
};
const blendP = (a, b, k) => { const r = {}; for (const key of Object.keys(a)) r[key] = Array.isArray(a[key]) ? a[key].map((v, i) => lerp(v, b[key][i], k)) : lerp(a[key], b[key], k); return r; };
function act(ch, lt, keys, o = {}) {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= lt) i++;
  const cur = keys[i], prev = keys[Math.max(0, i - 1)]; const k = i === 0 ? 1 : ease(clamp01((lt - cur[0]) / (cur[3] || 0.35)));
  const P = blendP(POSE[prev[1]], POSE[cur[1]], k);
  let fc = cur[2] || 'neutral'; if (o.talk) fc = Math.floor(NOW * 7) % 2 ? 'talk' : (cur[2] === 'talk' ? 'neutral' : cur[2]);
  ch.root.visible = true; drawChar(ch, P, fc, NOW, o);
  // the card always faces the camera; mirror it when the character faces screen-left
  const yaw = Math.atan2(camera.position.x - ch.root.position.x, camera.position.z - ch.root.position.z); ch.card.rotation.y = yaw - ch.root.rotation.y;
  const fwd = V(Math.sin(ch.root.rotation.y), 0, Math.cos(ch.root.rotation.y)), right = V(Math.cos(yaw), 0, -Math.sin(yaw)); ch.flip = fwd.dot(right) < -0.25 ? -1 : 1; ch.card.scale.x = ch.flip;
  ch.root.updateMatrixWorld(true);
}
function place(ch, p, ry) { ch.root.position.copy(p); ch.root.rotation.set(0, ry, 0); ch.root.visible = true; }
const handW = (ch, sd = 'R') => pxToWorld(ch, ...ch.hands[sd]);
const headW = ch => pxToWorld(ch, ...ch.headPx);
// cast
const WH = bean({ skin: '#f0c49a', shirt: '#7a4ac8', zip: true, bw: 1.25, hat: 'beanie', hatC: '#ff8a2a', hatC2: '#ffd8a0', shoes: '#ffffff' });   // the "invisible" man
const JO = bean({ skin: '#a8714a', shirt: '#2fae7a', bw: 0.85, hat: 'cap', hatC: '#d8344a', shoes: '#2a2a40' });   // his friend
const TEL = bean({ skin: '#f7d8c0', shirt: '#f2b632', bw: 0.95, hat: 'bun', hatC: '#6a3a1a' });   // bank teller
const COP = bean({ skin: '#e8b88e', shirt: '#2a4ab8', belt: '#16182c', badge: true, bw: 1.05, hat: 'police', hatC: '#1e2f8a' });   // detective
// props
const lemon = new THREE.Group(); { const b = T(new THREE.SphereGeometry(0.42, 20, 14), '#ffd93a', null, lemon, 0.03); b.scale.set(1, 0.78, 0.78); for (const x of [-0.45, 0.45]) T(new THREE.SphereGeometry(0.1, 8, 6), '#ffd93a', [x, 0, 0], lemon, 0.015); T(new THREE.BoxGeometry(0.05, 0.16, 0.05), '#3a8a3a', [0, 0.36, 0], lemon, 0.01); } scene.add(lemon);
const bigLemon = lemon.clone(); scene.add(bigLemon);
const cam1 = new THREE.Group(); { T(BX(0.95, 0.65, 0.55), '#2a2a34', null, cam1, 0.03); T(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 16).rotateX(Math.PI / 2), '#111', [0.15, 0, 0.34], cam1, 0.02); T(BX(0.25, 0.14, 0.05), '#fff6c0', [-0.25, 0.2, 0.29], cam1, 0.01); T(BX(0.6, 0.06, 0.4), '#e8e8e8', [0, -0.33, 0], cam1, 0.01); } scene.add(cam1);
const photoT = canvasTex(256, 300, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9dfe8'; g.fillRect(20, 20, w - 40, w - 40); g.fillStyle = '#c4ccd8'; g.fillRect(20, 150, w - 40, 6); g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(128, 90, 26, 0, 7); g.fill(); });
const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), new THREE.MeshToonMaterial({ map: photoT, gradientMap: RAMP, side: THREE.DoubleSide })); scene.add(photo);
const bag = new THREE.Group(); { const b = T(new THREE.SphereGeometry(0.6, 20, 14), '#d9c9a0', null, bag, 0.035); b.scale.set(1, 1.1, 0.9); T(new THREE.CylinderGeometry(0.12, 0.25, 0.3, 12), '#c9b98a', [0, 0.7, 0], bag, 0.02); const d = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#2a8a3a'; g.font = '900 110px Cap'; g.textAlign = 'center'; g.fillText('$', 64, 104); }), transparent: true })); d.position.set(0, 0, 0.56); bag.add(d); } scene.add(bag);
const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshToonMaterial({ gradientMap: RAMP, side: THREE.DoubleSide, map: canvasTex(200, 260, (g, w, h) => { g.fillStyle = '#f6efd8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8862a'; g.font = '700 30px Hand'; g.textAlign = 'center'; g.fillText('secret', w / 2, 100); g.fillText('message', w / 2, 140); g.fillStyle = '#e8c87a'; g.font = '900 60px Cap'; g.fillText('🍋', w / 2, 220); }) })); scene.add(paper);
const PROPS = [lemon, bigLemon, cam1, photo, bag, paper];
const drops = (p, t, n = 10, hex = '#ffe56a') => { for (let i = 0; i < n; i++) { const k = ((t * 1.6 + i / n) % 1); spr(p.clone().add(V((hash(i) - 0.5) * 0.6, -k * 1.4, (hash(i + 5) - 0.5) * 0.6 + 0.4)), 0.16, hex, 1 - k); } };

// ---------------------------------------------------------------- sets
const tex2 = canvasTex;
function room(o) { const g = new THREE.Group(); g.position.copy(o.at); scene.add(g); const W2 = o.w / 2, D = o.d;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(o.w, D).rotateX(-Math.PI / 2), toon('#ffffff', { map: o.floor })); fl.position.set(0, 0, D / 2 - 4); fl.receiveShadow = true; g.add(fl);
  const back = new THREE.Mesh(BX(o.w, 16, 0.5), toon('#ffffff', { map: o.wall })); back.position.set(0, 8, -4); back.receiveShadow = true; g.add(back); back.add(new THREE.Mesh(inflate(back.geometry, 0.04), INKM));
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(BX(0.5, 16, D), toon('#ffffff', { map: o.wall })); sw.position.set(s * W2, 8, D / 2 - 4); sw.receiveShadow = true; g.add(sw); }
  T(BX(o.w, 0.6, 0.3), o.trim || '#ffffff', [0, 0.3, -3.6], g, 0.03);
  return g; }
const stripes = (a, b, n = 16) => tex2(256, 256, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n, h); } g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 400; i++) g.fillRect(hash(i) * w, hash(i + 9) * h, 3, 2); }, [3, 2]);
const checker = (a, b) => tex2(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 32, y * 32, 32, 32); } }, [7, 7]);
const planks = (c1, c2) => tex2(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(((i * 97) % 200), i * 32, 3, 32); } }, [6, 6]);
// 1) KITCHEN at night
const KIT = V(0, 0, 0); const kit_ = room({ at: KIT, w: 26, d: 22, wall: stripes('#f2d56a', '#e8c656'), floor: checker('#2fb8a8', '#f4f4ee'), trim: '#ffffff' });
{ const g = kit_; T(BX(12, 4, 3), '#2fb8a8', [-5, 2, -2.3], g); T(BX(12.4, 0.4, 3.3), '#f4f0e6', [-5, 4.2, -2.2], g); for (let i = 0; i < 4; i++) T(BX(2.6, 2.6, 0.1), '#29a090', [-9.5 + i * 3, 2, -0.75], g, 0.02);
  T(BX(10, 3.4, 1.6), '#2fb8a8', [-5, 11.5, -3.0], g); T(BX(3.6, 7.6, 3), '#8ad8f0', [7.5, 3.8, -2.2], g); T(BX(0.25, 2.2, 0.3), '#d8e8f0', [6.1, 5.5, -0.6], g, 0.02);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.6), new THREE.MeshBasicMaterial({ map: tex2(256, 200, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1440'); gr.addColorStop(1, '#3a4a9a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(190, 50, 22, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 30; i++) c.fillRect(hash(i) * w, hash(i + 3) * h * 0.7, 2, 2); }) })); win.position.set(-5, 7.6, -3.7); g.add(win);
  for (const [w, h, x, y] of [[6.6, 0.4, 0, 2.5], [6.6, 0.4, 0, -2.5], [0.4, 5.4, -3.1, 0], [0.4, 5.4, 3.1, 0], [0.25, 4.8, 0, 0]]) T(BX(w, h, 0.4), '#ffffff', [-5 + x, 7.6 + y, -3.5], g, 0.02);
  T(new THREE.ConeGeometry(1.4, 1.1, 24, 1, true), '#2fb8a8', [1, 12.6, 3], g, 0.04); T(new THREE.CylinderGeometry(0.04, 0.04, 3, 6), '#16182c', [1, 14.6, 3], g, 0);
  const bulbK = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff2c0' })); bulbK.position.set(1, 12.1, 3); g.add(bulbK);
  const plates = T(BX(1.6, 1.1, 0.2), '#ffffff', [2.8, 8.0, -3.6], g, 0.02); }
// ---------------------------------------------------------------- set dressing (kitchen)
{ const g = kit_; const K0 = 0;
  // painted wall: soft vertical gradient + wear
  // curtains
  for (const s of [-1, 1]) { const c = T(new THREE.CylinderGeometry(0.55, 0.85, 5.6, 12, 1, true), '#e8344a', [-5 + s * 3.6, 7.4, -3.2], g, 0.04, { side: THREE.DoubleSide }); c.scale.z = 0.35; }
  T(new THREE.CylinderGeometry(0.08, 0.08, 9, 8).rotateZ(Math.PI / 2), '#6a3a1a', [-5, 10.3, -3.3], g, 0.02);
  // wall clock
  const ck = T(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 32).rotateX(Math.PI / 2), '#ffffff', [5.5, 11.5, -3.6], g, 0.05); T(new THREE.TorusGeometry(1.0, 0.1, 8, 32), '#e8344a', [5.5, 11.5, -3.45], g, 0.02);
  for (const [w, h, r] of [[0.08, 0.6, 0.6], [0.08, 0.8, -1.2]]) { const hd = T(BX(w, h, 0.05), '#16182c', [5.5, 11.5, -3.4], g, 0); hd.geometry.translate(0, h / 2, 0); hd.rotation.z = r; }
  // hanging pans on a rail
  T(new THREE.CylinderGeometry(0.06, 0.06, 6, 8).rotateZ(Math.PI / 2), '#c8a24a', [-5, 13.6, -3.0], g, 0.02);
  for (let i = 0; i < 4; i++) { const p = T(new THREE.CylinderGeometry(0.55 - i * 0.06, 0.45, 0.25, 20), i % 2 ? '#d8834a' : '#5a6a7a', [-7.2 + i * 1.5, 12.6 - i * 0.1, -2.95], g, 0.03); p.rotation.x = Math.PI / 2; T(BX(0.12, 0.9, 0.08), '#3a3a44', [-7.2 + i * 1.5, 13.2, -3.0], g, 0.015); }
  // potted plant, fruit bowl, toaster, jars on the counter
  T(new THREE.CylinderGeometry(0.55, 0.42, 0.8, 16), '#d8834a', [-10, 4.8, -2.6], g, 0.03); for (let i = 0; i < 7; i++) { const lf = T(new THREE.SphereGeometry(0.38, 10, 8), i % 2 ? '#3aa45a' : '#2f8a4a', [-10 + Math.cos(i) * 0.45, 5.6 + (i % 3) * 0.35, -2.6 + Math.sin(i) * 0.3], g, 0.02); lf.scale.set(0.6, 1.3, 0.4); lf.rotation.z = Math.cos(i * 2) * 0.7; }
  T(new THREE.SphereGeometry(0.9, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#f4f0e6', [-1.6, 5.2, -2.2], g, 0.03); for (let i = 0; i < 5; i++) { const l2 = T(new THREE.SphereGeometry(0.32, 12, 10), '#ffd93a', [-1.6 + Math.cos(i * 1.3) * 0.5, 5.0 + (i > 2 ? 0.35 : 0), -2.2 + Math.sin(i * 1.3) * 0.4], g, 0.02); l2.scale.set(1, 0.8, 0.8); }
  T(BX(1.4, 1.0, 0.9), '#c8ccd8', [-8, 4.9, -2.4], g, 0.03); for (const x of [-8.3, -7.7]) T(BX(0.35, 0.06, 0.6), '#16182c', [x, 5.42, -2.4], g, 0.01);
  for (let i = 0; i < 3; i++) { T(new THREE.CylinderGeometry(0.32, 0.32, 0.8 + i * 0.15, 14), ['#f2b632', '#e8344a', '#3a8ad8'][i], [-4 + i * 0.75, 4.8 + i * 0.07, -2.9], g, 0.02); T(new THREE.CylinderGeometry(0.34, 0.34, 0.15, 14), '#5a3a22', [-4 + i * 0.75, 5.25 + i * 0.15, -2.9], g, 0.01); }
  // cabinet handles + upper cabinet doors
  for (let i = 0; i < 4; i++) { T(BX(0.5, 0.12, 0.15), '#c8a24a', [-9.5 + i * 3, 3.0, -0.65], g, 0.01); T(BX(2.3, 3.0, 0.1), '#29a090', [-8.75 + i * 2.5, 11.5, -2.15], g, 0.02); }
  // fridge magnets + note
  for (let i = 0; i < 5; i++) T(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12).rotateX(Math.PI / 2), ['#e8344a', '#ffd84a', '#3a8ad8', '#3aa45a', '#ff8a2a'][i], [6.4 + (i % 3) * 0.7, 6.2 - Math.floor(i / 3) * 0.8, -0.65], g, 0.01);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshToonMaterial({ gradientMap: RAMP, map: canvasTex(110, 130, (c, w, h) => { c.fillStyle = '#fff8c0'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3a8a'; c.font = '700 22px Hand'; c.fillText('BUY', 12, 34); c.fillText('LEMONS', 12, 62); c.fillText('🍋🍋🍋', 8, 100); }) })); note.position.set(8.2, 6.0, -0.66); g.add(note);
  // rug
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40).rotateX(-Math.PI / 2), toon('#ffffff', { map: canvasTex(256, 256, (c, w, h) => { for (let r = 6; r > 0; r--) { c.fillStyle = r % 2 ? '#e8344a' : '#f2b632'; c.beginPath(); c.arc(128, 128, r * 21, 0, 7); c.fill(); } }) })); rug.position.set(-1.5, 0.04, 3.2); rug.receiveShadow = true; g.add(rug);
  // chair + table corner
  T(BX(2.2, 0.3, 2.2), '#c8834a', [6, 2.6, 4], g, 0.03); for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) T(BX(0.2, 2.6, 0.2), '#8a5a32', [6 + x, 1.3, 4 + z], g, 0.015); T(BX(2.2, 2.4, 0.25), '#c8834a', [6, 4.0, 5.0], g, 0.03);
}
// warm halo around the kitchen lamp + window moonlight shaft
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,230,160,0.9)'); gr.addColorStop(0.4, 'rgba(255,200,120,0.25)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(6); halo.position.copy(KIT).add(V(1, 12.0, 3)); scene.add(halo);
const shaft = new THREE.Mesh(new THREE.PlaneGeometry(6, 14), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(150,180,255,0.25)'); gr.addColorStop(1, 'rgba(150,180,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); 
gtao.enabled = true; gtao.blendIntensity = 0.55;


const kLamp = new THREE.PointLight('#ffd49a', 0, 26, 1.4); kLamp.position.copy(KIT).add(V(1, 11.5, 3)); scene.add(kLamp);
// 2) BANK (daytime)
const BANK = V(200, 0, 0); const bank_ = room({ at: BANK, w: 30, d: 24, wall: stripes('#e8eef8', '#dfe6f2', 10), floor: checker('#e8e2d4', '#d2cab8'), trim: '#c8a24a' });
{ const g = bank_; T(BX(16, 4.2, 2.2), '#8a5a32', [0, 2.1, 1.5], g); T(BX(16.4, 0.4, 2.6), '#c8a24a', [0, 4.4, 1.5], g, 0.03);
  for (let i = 0; i < 5; i++) T(BX(0.15, 4.4, 0.15), '#c8a24a', [-8 + i * 4, 6.7, 1.6], g, 0.015);
  const glass = new THREE.Mesh(BX(16, 4.4, 0.08), new THREE.MeshToonMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.25, gradientMap: RAMP, depthWrite: false })); glass.position.set(0, 6.7, 1.6); g.add(glass);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshBasicMaterial({ map: tex2(512, 112, (c, w, h) => { c.fillStyle = '#1e3a8a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8a24a'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#ffd84a'; c.font = '900 64px Cap'; c.textAlign = 'center'; c.fillText('★ CITY BANK ★', w / 2, 80); }) })); sign.position.set(0, 12.2, -3.7); g.add(sign);
  for (const x of [-11, 11]) { T(new THREE.CylinderGeometry(0.9, 1.0, 15, 16), '#f4f0e6', [x, 7.5, -2.6], g, 0.04); }
  for (const x of [-9, -3, 3, 9]) { T(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 8), '#c8a24a', [x, 1.3, 9], g, 0.02); T(new THREE.SphereGeometry(0.25, 10, 8), '#c8a24a', [x, 2.7, 9], g, 0.02); }
  const rope = T(new THREE.CylinderGeometry(0.08, 0.08, 18, 8).rotateZ(Math.PI / 2), '#c8342a', [0, 2.3, 9], g, 0.015); }
// security camera in the bank corner
const SEC = new THREE.Group(); { T(BX(0.3, 1.4, 0.3), '#d8d8e0', [0, 0.6, 0], SEC, 0.02); const body = T(BX(1.0, 0.7, 1.7), '#f4f4f8', [0, 0, 0.6], SEC, 0.03); T(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16).rotateX(Math.PI / 2), '#16182c', [0, 0, 1.5], SEC, 0.02); const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); led.position.set(0.35, 0.22, 1.4); SEC.add(led); }
SEC.position.copy(BANK).add(V(-13, 13, -2)); SEC.rotation.set(0.45, 0.7, 0); scene.add(SEC);
// 3) LIVING ROOM (night) with the TV news
const LIV = V(400, 0, 0); const liv_ = room({ at: LIV, w: 26, d: 22, wall: stripes('#c8a8e8', '#bc9cde', 12), floor: planks('#a8744a', '#9a6a42'), trim: '#ffffff' });
{ const g = liv_; T(BX(8, 2.2, 3), '#d8344a', [-5, 1.6, 0], g); T(BX(8, 3, 1), '#c82a3e', [-5, 3.4, -1.3], g); for (const x of [-9.3, -0.7]) T(BX(1, 2.4, 3), '#c82a3e', [x, 2.2, 0], g, 0.03);
  T(BX(5, 2.4, 2), '#6a4a2a', [6, 1.2, -2], g); const tvB = T(BX(5.2, 3.6, 1.2), '#2a2a34', [6, 4.4, -2.2], g, 0.04);
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), new THREE.MeshBasicMaterial({ map: tex2(200, 150, (c, w, h) => { c.fillStyle = '#0a1440'; c.fillRect(0, 0, w, h); }) })); pw.position.set(-1, 9.5, -3.7); g.add(pw); }
const tvCanvas = document.createElement('canvas'); tvCanvas.width = 480; tvCanvas.height = 330; const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace;
const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.15), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })); tvScreen.position.copy(LIV).add(V(6, 4.45, -1.58)); scene.add(tvScreen);
const tvScreen2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.15), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })); scene.add(tvScreen2);
function drawTV(t, mode) { const g = tvCanvas.getContext('2d'), w = 480, h = 330; g.fillStyle = mode === 'news' ? '#1a2a6a' : '#203a2a'; g.fillRect(0, 0, w, h);
  // cartoon CCTV still of the man: purple bean, orange beanie, big grin
  g.save(); g.translate(w / 2, h / 2 + 30); g.fillStyle = '#7a4ac8'; g.beginPath(); g.ellipse(0, 90, 80, 70, 0, 0, 7); g.fill(); g.fillStyle = '#f0c49a'; g.beginPath(); g.arc(0, -10, 70, 0, 7); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(0, -20, 72, Math.PI, 0); g.fill();
  g.fillStyle = '#10122a'; g.beginPath(); g.arc(-24, 0, 9, 0, 7); g.arc(24, 0, 9, 0, 7); g.fill(); g.strokeStyle = '#10122a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 18, 26, 0.2, Math.PI - 0.2); g.stroke(); g.restore();
  if (mode === 'news') { g.fillStyle = '#d8344a'; g.fillRect(0, h - 70, w, 70); g.fillStyle = '#fff'; g.font = '900 34px Cap'; g.textAlign = 'center'; g.fillText('HAVE YOU SEEN THIS MAN?', w / 2, h - 26); g.fillStyle = '#ffd84a'; g.fillRect(0, 0, 140, 40); g.fillStyle = '#d8344a'; g.font = '900 26px Cap'; g.fillText('● LIVE', 70, 30); }
  else { g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2); g.fillStyle = '#ff3a3a'; g.font = '900 26px Cap'; g.textAlign = 'left'; g.fillText((Math.floor(t * 2) % 2 ? '● ' : '  ') + 'REC', 16, 36); g.fillStyle = '#fff'; g.font = '700 22px Cap'; g.textAlign = 'right'; g.fillText('01/06/95  14:47', w - 14, h - 16); }
  tvTex.needsUpdate = true; }
const siren = [new THREE.PointLight('#ff2a3a', 0, 40, 1.2), new THREE.PointLight('#2a5aff', 0, 40, 1.2)]; siren.forEach(l => scene.add(l));
// 4) INTERROGATION room
const INT = V(600, 0, 0); const int_ = room({ at: INT, w: 24, d: 20, wall: stripes('#8a96a8', '#808c9e', 8), floor: checker('#5a6270', '#4e5664'), trim: '#3a404c' });
{ const g = int_; T(BX(8, 0.4, 4), '#6a4a2a', [0, 3.4, 1], g); for (const [x, z] of [[-3.6, -0.6], [3.6, -0.6], [-3.6, 2.6], [3.6, 2.6]]) T(BX(0.35, 3.2, 0.35), '#4a3420', [x, 1.6, z], g, 0.02);
  T(new THREE.ConeGeometry(1.6, 1.2, 24, 1, true), '#3a404c', [0, 12.5, 1], g, 0.04); T(BX(3, 3, 2), '#2a2a34', [6.5, 3.8, -1], g); T(BX(2.4, 3.4, 2.4), '#5a5a64', [6.5, 1.0, -1], g); }
const intL = new THREE.SpotLight('#fff0c8', 0, 30, 0.7, 0.5, 1.2); intL.position.copy(INT).add(V(0, 12, 1)); intL.target.position.copy(INT).add(V(0, 0, 1)); scene.add(intL, intL.target);

// ---------------------------------------------------------------- set dressing (bank, living room, interrogation)
{ const g = bank_; for (const x of [-13, 13]) { T(new THREE.CylinderGeometry(0.9, 0.7, 1.6, 16), '#c8834a', [x, 0.8, 5], g, 0.03); for (let i = 0; i < 6; i++) { const lf = T(new THREE.SphereGeometry(0.7, 10, 8), '#3aa45a', [x + Math.cos(i) * 0.6, 2.4 + (i % 3) * 0.6, 5 + Math.sin(i) * 0.5], g, 0.02); lf.scale.set(0.5, 1.4, 0.4); lf.rotation.z = Math.cos(i * 2) * 0.6; } }
  for (const [x, txt, c] of [[-7, 'SAVE 4%', '#3a8ad8'], [7, 'OPEN 9–5', '#e8344a']]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshToonMaterial({ gradientMap: RAMP, map: canvasTex(150, 200, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = '900 30px Cap'; q.textAlign = 'center'; q.fillText(txt, w / 2, 110); q.strokeStyle = '#fff'; q.lineWidth = 6; q.strokeRect(8, 8, w - 16, h - 16); }) })); p.position.set(x, 9, -3.7); g.add(p); }
  const clk = T(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 32).rotateX(Math.PI / 2), '#ffffff', [0, 15.3, -3.6], g, 0.05); T(new THREE.TorusGeometry(1.1, 0.12, 8, 32), '#c8a24a', [0, 15.3, -3.45], g, 0.02);
  T(BX(2, 0.9, 1.4), '#2a2a34', [-4, 4.95, 1.4], g, 0.02); T(BX(1.8, 1.2, 0.1), '#7fd0a0', [-4, 5.9, 1.0], g, 0.02); T(BX(1.2, 0.35, 1), '#e8e8e8', [3, 4.8, 1.2], g, 0.02); }
{ const g = liv_; T(BX(1.2, 2.4, 1.2), '#6a4a2a', [-11, 1.2, -2], g, 0.03); T(new THREE.ConeGeometry(1.1, 1.4, 20, 1, true), '#f2b632', [-11, 4.4, -2], g, 0.03); T(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), '#16182c', [-11, 3.0, -2], g, 0);
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshToonMaterial({ gradientMap: RAMP, map: canvasTex(160, 120, (q, w, h) => { q.fillStyle = '#8ac8ff'; q.fillRect(0, 0, w, h); q.fillStyle = '#3aa45a'; q.beginPath(); q.moveTo(0, h); q.lineTo(50, 50); q.lineTo(100, 90); q.lineTo(140, 40); q.lineTo(w, h); q.fill(); q.fillStyle = '#ffd84a'; q.beginPath(); q.arc(120, 30, 14, 0, 7); q.fill(); q.strokeStyle = '#8a5a32'; q.lineWidth = 12; q.strokeRect(0, 0, w, h); }) })); fr.position.set(-5, 9.4, -3.7); g.add(fr);
  const rug2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 7).rotateX(-Math.PI / 2), toon('#ffffff', { map: canvasTex(256, 160, (q, w, h) => { q.fillStyle = '#3a8ad8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#ffd84a'; q.lineWidth = 10; q.strokeRect(14, 14, w - 28, h - 28); }) })); rug2.position.set(0, 0.04, 3); g.add(rug2);
  for (let i = 0; i < 3; i++) T(new THREE.SphereGeometry(0.4, 12, 10), ['#f2b632', '#e8344a', '#3aa45a'][i], [-7 + i * 1.6, 3.4, -0.5], g, 0.02); }
{ const g = int_; const mirror = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), new THREE.MeshToonMaterial({ color: '#1a2030', gradientMap: RAMP })); mirror.position.set(-4, 8, -3.7); g.add(mirror);
  for (const [w, h, x, y] of [[8.6, 0.3, -4, 9.7], [8.6, 0.3, -4, 6.3], [0.3, 3.6, -8.2, 8], [0.3, 3.6, 0.2, 8]]) T(BX(w, h, 0.3), '#3a404c', [x, y, -3.6], g, 0.02);
  const fl = T(BX(1.6, 2.2, 0.3), '#e8d090', [4.5, 4.1, 2.2], g, 0.02); fl.rotation.x = -Math.PI / 2; fl.position.y = 3.62;
  T(new THREE.CylinderGeometry(0.35, 0.3, 0.7, 14), '#f4f0e6', [-2.6, 3.95, 1.2], g, 0.02);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), new THREE.MeshToonMaterial({ gradientMap: RAMP, map: canvasTex(100, 130, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8344a'; q.fillRect(0, 0, w, 30); q.fillStyle = '#fff'; q.font = '900 18px Cap'; q.textAlign = 'center'; q.fillText('APRIL', w / 2, 22); q.fillStyle = '#16182c'; q.font = '900 54px Cap'; q.fillText('20', w / 2, 95); q.fillStyle = '#888'; q.font = '700 14px Cap'; q.fillText('1995', w / 2, 120); }) })); cal.position.set(6.5, 9, -3.7); g.add(cal); }

// ---------------------------------------------------------------- lighting looks (cel-shaded storybook)
const SKY = { night: gradientTex([[0, '#0a1440'], [1, '#3a4a9a']]), day: gradientTex([[0, '#8ac8ff'], [1, '#e8f6ff']]), grey: gradientTex([[0, '#2a2e3a'], [1, '#4a5060']]) };
let MODE = '', REDK = 0;
function applyMode(m) {
  MODE = m; scene.fog = null;
  const set = (bg, hc, hg, hi, sc, si, exp, bs) => { scene.background = SKY[bg]; hemi.color.set(hc); hemi.groundColor.set(hg); hemi.intensity = hi; sun.color.set(sc); sun.intensity = si; scene.environmentIntensity = 0; renderer.toneMappingExposure = exp; bloom.strength = bs; bloom.threshold = 0.95; };
  kLamp.intensity = 0; siren.forEach(l => (l.intensity = 0)); intL.intensity = 0;
  if (m === 'night') { set('night', '#6a80ff', '#1a1c48', 1.0, '#9ab0ff', 1.6, 1.0, 0.25); kLamp.intensity = 70; }
  if (m === 'day') set('day', '#f4f8ff', '#b8a890', 0.95, '#fff4e0', 1.7, 0.95, 0.08);
  if (m === 'livNight') set('night', '#7a70d8', '#2a2048', 1.05, '#c0b0ff', 1.2, 1.0, 0.3);
  if (m === 'grey') { set('grey', '#c0c8d8', '#3a404c', 0.9, '#fff0d0', 1.1, 0.95, 0.1); intL.intensity = 60; }
  rim.intensity = 1.6; rim.color.set(m === 'day' ? '#ffffff' : '#8fe0ff');
  grade.uniforms.sat.value = 1.15; grade.uniforms.vig.value = 0.28;
}
const backOut = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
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
  if (kind === 'cctv') h += `<div class="full" style="background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 3px,transparent 3px 7px);box-shadow:inset 0 0 ${px(160)} rgba(0,0,0,.7)"></div><div style="position:absolute;left:5%;top:24%;font:900 ${px(54)} Cap;color:#ff3a3a">${Math.floor(t * 2) % 2 ? '●' : '&nbsp;'} REC</div><div style="position:absolute;right:5%;top:24%;font:700 ${px(44)} Cap;color:#fff">CAM 2</div><div style="position:absolute;right:5%;bottom:6%;font:700 ${px(46)} Cap;color:#fff">01/06/95 14:${47 + Math.floor((t - 23) / 1)}:${String(Math.floor((t * 7) % 60)).padStart(2, '0')}</div>`;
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
const CUTZ = new Set(); const SZ = (t0, fn, md = 'night') => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
const cut = id => L[id] - 0.1;
const KP = KIT.clone().add(V(-4, 0, 1.8)), KJ = KIT.clone().add(V(1.6, 0, 2.6));
const holdAt = (obj, ch, sd = 'R', off = V(0, -0.1, 0.25)) => { obj.visible = true; const h = handW(ch, sd); obj.position.copy(h).add(off).addScaledVector(camera.position.clone().sub(h).normalize(), 0.8); };
// ===== HOOK: the lemon over the face =====
SZ(0, (lt, t) => {
  place(WH, KP, 0.25); act(WH, lt, [[0, 'squeeze', 'sly']]); holdAt(lemon, WH, 'R', V(0, 0.1, 0.2)); lemon.rotation.set(0.4, t, 0.3); drops(handW(WH, 'R').add(V(0, -0.1, 0.2)), t, 12);
  const h = headW(WH), k = sm(clamp01(lt / 2.6)); cam(vlerp(h.clone().add(V(1.6, 0.6, 6.4)), h.clone().add(V(1.1, 0.4, 5.2)), k), h.clone().add(V(0, 0.3, 0)), 40);
  focus = KP; span = 14; subj = [h]; hdr(0, 'PITTSBURGH · 1995 📼', 'the secret to being <span class="y">INVISIBLE</span>', { pulse: true });
});
S(2.7, (lt, t) => {
  place(WH, KP, 0.25); act(WH, lt + 3, [[0, 'squeeze', 'sly']]); holdAt(lemon, WH, 'R', V(0, 0.1, 0.2)); drops(handW(WH, 'R').add(V(0, -0.1, 0.2)), t, 12);
  const k = sm(clamp01(lt / 2.8)); cam(vlerp(KIT.clone().add(V(4.5, 6.5, 15)), KIT.clone().add(V(2.5, 6, 12.5)), k), KP.clone().add(V(0, 3.6, 0)), 44);
  focus = KP; span = 18; subj = [headW(WH)]; hdr(0, 'PITTSBURGH · 1995 📼', 'the secret to being <span class="y">INVISIBLE</span>');
});
// ===== "Lemon juice." =====
SZ(cut('H2'), (lt, t) => {
  bigLemon.visible = true; const c = KIT.clone().add(V(-1, 5, 6)); bigLemon.position.copy(c); bigLemon.rotation.set(0.3, t * 2.2, 0.2); bigLemon.scale.setScalar(2.2 * backOut(clamp01(lt / 0.35)));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + t * 1.5; spr(c.clone().add(V(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0)), 0.25, '#fff4a0', 0.8); }
  cam(vlerp(c.clone().add(V(0, 0.3, 7.2)), c.clone().add(V(0, 0.2, 6.0)), sm(clamp01(lt / 1))), c, 40); focus = c; span = 10;
  hdr(cut('H2'), '🍋 LEMON JUICE 🍋', '', { pulse: true, big: 92 });
});
// ===== the friend explains: invisible ink =====
SZ(cut('A1'), (lt, t) => {
  place(JO, KJ, -0.55); act(JO, lt, [[0, 'explain', 'talk']], { talk: true, ph: 1 }); paper.visible = true; paper.position.copy(handW(JO, 'L')).add(V(-0.2, 0.55, 0.3)); paper.rotation.set(0, -0.3, 0.08);
  place(WH, KP.clone().add(V(1.2, 0, 0)), 0.65); act(WH, lt, [[0, 'idle', 'neutral'], [1.2, 'arms', 'neutral']]);
  const k = sm(clamp01(lt / 2.6)); const c = KJ.clone().add(V(-1.4, 3.6, 0)); cam(vlerp(c.clone().add(V(3.4, 1.2, 9.5)), c.clone().add(V(2.6, 1.0, 8.2)), k), c, 42);
  focus = KJ; span = 16; subj = [headW(JO)]; hdr(cut('A1'), 'HIS FRIEND SAID 🤓', 'lemon juice = <span class="y">INVISIBLE INK</span>');
});
SZ(WT('A1', 9) - 0.1, (lt, t) => {
  place(JO, KJ, -0.55); act(JO, lt, [[0, 'point', 'grin']], { ph: 1 }); place(WH, KP.clone().add(V(1.2, 0, 0)), 0.65); act(WH, lt, [[0, 'idle', 'neutral'], [0.9, 'cheer', 'happy']], { bounce: lt > 0.9 ? 9 : 0 });
  const k = sm(clamp01(lt / 2.6)); const c = KIT.clone().add(V(-0.6, 3.8, 2.2)); cam(vlerp(c.clone().add(V(0.6, 1.4, 12)), c.clone().add(V(0.4, 1.0, 10.5)), k), c, 44);
  focus = c; span = 16; subj = [headW(JO), headW(WH)]; hdr(WT('A1', 9) - 0.1, 'RUB IT ON YOUR FACE…', 'cameras <span class="y">CAN’T SEE YOU</span> 🤫');
});
// ===== it burned =====
SZ(cut('A2'), (lt, t) => {
  place(WH, KP, 0.25); const T2 = WT('A2', 8) - L.A2;
  act(WH, lt, [[0, 'rubEyes', 'squint'], [T2, 'sneak', 'sly']], { sway: 0.12 }); if (lt < T2) drops(headW(WH).add(V(0, -0.2, 0.9)), t, 6, '#9fdcff');
  const h = headW(WH), k = sm(clamp01(lt / 3.4)); cam(vlerp(h.clone().add(V(-1.8, 0.3, 6.0)), h.clone().add(V(-1.2, 0.2, 5.0)), k), h.clone().add(V(0, -0.4, 0)), 42); shake = lt < T2 ? 0.04 : 0;
  focus = KP; span = 12; subj = [h];
  if (lt < T2) hdr(cut('A2'), 'IT BURNED 😭', 'he could barely <span class="y">SEE</span>'); else hdr(WT('A2', 8) - 0.1, 'BUT HE TESTED IT 🧪', 'anyway…');
});
// ===== the Polaroid test =====
const FLASH = WT('A3', 3);
SZ(cut('A3'), (lt, t) => {
  place(WH, KP, 0.25); act(WH, lt, [[0, 'photoUp', 'grin']]); cam1.visible = true; cam1.position.copy(handW(WH, 'R')).lerp(handW(WH, 'L'), 0.5).add(V(0, 0.3, 0)); cam1.rotation.set(-1.25, 0.25, 0);
  if (t > FLASH && t < FLASH + 0.3) { ovKind = 'flash'; ovT0 = FLASH; glowL(cam1.position, '#ffffff', 400); }
  const k = sm(clamp01(lt / 1.6)); cam(vlerp(KP.clone().add(V(3.5, 3.0, 8.5)), KP.clone().add(V(2.8, 3.2, 7.4)), k), KP.clone().add(V(0, 5.4, 0)), 46);
  focus = KP; span = 14; subj = [headW(WH)]; hdr(cut('A3'), 'THE POLAROID TEST 📸', '');
});
SZ(WT('A3', 6) - 0.15, (lt, t) => {
  place(WH, KP, 0.25); act(WH, lt, [[0, 'lookPhoto', 'neutral'], [0.6, 'lookPhoto', 'shock'], [1.3, 'cheer', 'happy']], { bounce: lt > 1.3 ? 9 : 0 }); photo.visible = true;
  photo.position.copy(handW(WH, 'R')).lerp(handW(WH, 'L'), 0.5).add(V(0, -0.35, 0)).addScaledVector(camera.position.clone().sub(handW(WH, 'R')).normalize(), 0.9); photo.rotation.set(0, 0.25 + Math.PI, 0); if (lt > 1.3) { photo.position.copy(handW(WH, 'R')).add(V(0, 0.6, 0)); }
  const h = headW(WH); cam(h.clone().add(V(0.8, -0.2, 5.8)), h.clone().add(V(0, -0.9, 0)), 44);
  focus = KP; span = 12; subj = [h]; hdr(WT('A3', 6) - 0.15, 'HE WASN’T IN IT 😲', '(he pointed it at the ceiling)'); chip(WT('A3', 6), '📸 BLANK PHOTO');
});
// ===== the bank: no mask =====
const BW = BANK.clone().add(V(-0.4, 0, 6)), BT = BANK.clone().add(V(1.4, 3.0, -0.4));
SZ(cut('B1'), (lt, t) => {
  place(WH, BW, Math.PI - 0.15); act(WH, lt, [[0, 'bag', 'grin']]); bag.visible = true; holdAt(bag, WH, 'R', V(0, -0.55, 0)); bag.rotation.set(0, Math.sin(t * 3) * 0.2, 0);
  place(TEL, BT, 0.1); act(TEL, lt, [[0, 'idle', 'glasses'], [0.8, 'handsUp', 'glassesShock']], { ph: 2 });
  const k = sm(clamp01(lt / 4.2)); const c = BANK.clone().add(V(0, 4.2, 3)); cam(vlerp(BANK.clone().add(V(4, 5.2, 17)), BANK.clone().add(V(3, 5.0, 15)), k), BANK.clone().add(V(0.2, 4.0, 2.5)), 46);
  focus = c; span = 20; subj = [headW(WH), headW(TEL)]; hdr(cut('B1'), '2 BANKS · <span class="y">NO MASK</span> 🏦', 'just lemon juice'); chip(cut('B1') + 0.3, '🍋 INVISIBLE MODE: ON');
}, 'day');
// ===== CCTV: he smiles at the camera =====
SZ(cut('B2'), (lt, t) => {
  place(WH, BW, Math.PI - 0.15 + 0.0); WH.root.rotation.y = Math.atan2(SEC.position.x - BW.x, SEC.position.z - BW.z); act(WH, lt, [[0, 'wave', 'grin']], { wave: true, bounce: 6 }); bag.visible = true; holdAt(bag, WH, 'L', V(0, -0.55, 0));
  place(TEL, BT, 0.1); act(TEL, lt, [[0, 'handsUp', 'glassesShock']], { ph: 2 });
  const sp = SEC.position.clone().add(V(0.6, -0.6, 1.4)); cam(sp, BW.clone().add(V(0, 2.6, 0)), 50 - lt * 3); ovKind = 'cctv'; ovT0 = cut('B2');
  focus = BW; span = 20; hdr(cut('B2'), 'HE SMILED 😁', 'at the <span class="y">SECURITY CAMERAS</span>');
}, 'day');
// ===== on the news =====
SZ(cut('C1'), (lt, t) => {
  drawTV(t, 'news'); const s = tvScreen.position; const k = sm(clamp01(lt / 2.2));
  cam(vlerp(s.clone().add(V(-6, 1.5, 9)), s.clone().add(V(-1.0, 0.2, 5.2)), k), s.clone().add(V(0, 0, 0)), 44); focus = LIV; span = 20;
  hdr(cut('C1'), 'MONTHS LATER… 📺', 'his face was on the <span class="y">NEWS</span>');
}, 'livNight');
SZ(WT('C1', 8) - 0.1, (lt, t) => {
  drawTV(t, 'news'); const fl = Math.sin(t * 9) > 0; siren[0].intensity = fl ? 260 : 0; siren[1].intensity = fl ? 0 : 260; siren[0].position.copy(LIV).add(V(-3, 8, 6)); siren[1].position.copy(LIV).add(V(3, 8, 6));
  place(COP, LIV.clone().add(V(-1, 0, 3)), 0.15); act(COP, lt, [[0, 'arms', 'stern']]);
  const k = sm(clamp01(lt / 2)); cam(vlerp(LIV.clone().add(V(2.5, 4.2, 12.5)), LIV.clone().add(V(1.8, 4.0, 10.5)), k), LIV.clone().add(V(-1, 4.0, 3)), 44);
  focus = LIV; span = 16; subj = [headW(COP)]; hdr(WT('C1', 8) - 0.1, 'ARRESTED 🚔', 'in <span class="y">UNDER AN HOUR</span>'); chip(WT('C1', 8), `⏱️ 00:${String(Math.min(59, Math.floor(lt * 26))).padStart(2, '0')}`);
}, 'livNight');
// ===== the tape =====
const IW = INT.clone().add(V(-1.5, 0, 3.8)), IC = INT.clone().add(V(1.8, 0, 3.4));
SZ(cut('C2'), (lt, t) => {
  drawTV(t, 'cctv'); tvScreen2.visible = true; tvScreen2.position.copy(INT).add(V(6.5, 3.8, 0.02)); tvScreen2.scale.setScalar(0.55);
  place(COP, IC, -0.9); act(COP, lt, [[0, 'point', 'stern']]); place(WH, IW, 0.8); act(WH, lt, [[0, 'idle', 'neutral'], [0.9, 'idle', 'shock']]);
  const k = sm(clamp01(lt / 2)); cam(vlerp(INT.clone().add(V(0.2, 5.6, 15.5)), INT.clone().add(V(0.2, 5.3, 13.5)), k), INT.clone().add(V(0.2, 3.9, 3.2)), 46);
  focus = INT; span = 16; subj = [headW(COP), headW(WH)]; hdr(cut('C2'), 'THE TAPE 📼', 'they showed him the <span class="y">FOOTAGE</span>');
}, 'grey');
SZ(cut('C3'), (lt, t) => {
  place(WH, IW, 0.8); act(WH, lt, [[0, 'cheeks', 'shock'], [0.4, 'shrug', 'talk']], { talk: lt > 0.4 });
  const h = headW(WH); const k = sm(clamp01(lt / 0.3)); cam(vlerp(h.clone().add(V(1.8, 0.2, 7)), h.clone().add(V(1.2, 0.1, 4.6)), k), h.clone().add(V(0, -0.4, 0)), 42); shake = lt < 0.3 ? 0.08 : 0;
  focus = INT; span = 12; subj = [h]; hdr(cut('C3'), '“BUT I WORE', 'THE <span class="y">JUICE</span>!” 🍋', { pulse: true, big: 96 });
}, 'grey');
// ===== this really happened =====
SZ(cut('E1'), (lt, t) => {
  drawTV(t, 'cctv'); tvScreen2.visible = true; tvScreen2.position.copy(INT).add(V(6.5, 3.8, 0.02)); tvScreen2.scale.setScalar(0.55);
  place(COP, IC, -0.9); act(COP, lt, [[0, 'arms', 'stern'], [2.5, 'shrug', 'neutral']]); place(WH, IW, 0.8); act(WH, lt, [[0, 'shrug', 'neutral'], [2.0, 'squeeze', 'sly']]);
  if (lt > 2.0) { holdAt(lemon, WH, 'R', V(0, 0.1, 0.2)); drops(handW(WH, 'R').add(V(0, -0.1, 0.2)), t, 10); }
  const k = sm(clamp01(lt / 6)); cam(vlerp(INT.clone().add(V(0.2, 6.2, 17.5)), INT.clone().add(V(0.2, 5.4, 14.5)), k), INT.clone().add(V(0.2, 3.9, 3.2)), 46);
  focus = INT; span = 18; subj = [headW(WH)];
  if (t < WT('E1', 10)) hdr(cut('E1'), 'THIS REALLY HAPPENED 📜', 'it inspired the <span class="y">DUNNING–KRUGER</span> effect 🧠');
  else hdr(WT('E1', 10), 'COMMENT 👇', 'the <span class="y">DUMBEST</span> thing you believed 🍋', { pulse: true });
}, 'grey');

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false; CHARS.forEach(c => (c.root.visible = false)); PROPS.forEach(p => { p.visible = false; p.scale.setScalar(1); }); tvScreen2.visible = false; tvScreen2.scale.setScalar(1);
  HDR = null; CARDS = []; CHIP = null; RAYS.forEach(r => (r.visible = false)); zoomPass.uniforms.amt.value = 0;
  SPR.forEach(s => (s.visible = false)); BOLT.forEach(b => (b.visible = false)); sprI = 0; boltI = 0; fxL.forEach(l => (l.intensity = 0)); fxLI = 0;
  shake = 0; subj = []; ovKind = ''; capOff = false; REDK = 0;
  applyMode(sh.mode);
  sh.fn(lt, t); sprI = 0; sh.fn(lt, t);   // 2nd pass: character cards face the camera this shot just set
  if (ovKind === 'cctv') { grade.uniforms.sat.value = 0.35; }
  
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
window.dbg = t => { renderAt(t); const h = handW(WH, 'R'); return { cam: camera.position.toArray().map(v => +v.toFixed(1)), bag: bag.visible, bp: bag.position.toArray().map(v => +v.toFixed(2)), lem: lemon.visible, lp: lemon.position.toArray().map(v => +v.toFixed(2)), hand: h.toArray().map(v => +v.toFixed(2)), hpx: WH.hands.R, card: WH.card.visible }; };
