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
  const br = Math.sin(t * 2.2 + (o.ph || 0)), wph = o.walk ? t * o.walk * Math.PI * 2 : 0, bounce = o.walk ? Math.abs(Math.sin(wph)) * 16 : o.bounce ? Math.abs(Math.sin(t * o.bounce)) * 26 : 0;
  if (o.walk) { const sw = Math.sin(wph); P = { ...P, lL: [0.6 * sw, 0.55 * Math.max(0, -sw)], lR: [-0.6 * sw, 0.55 * Math.max(0, sw)], aL: [P.aL[0], P.aL[1] + 0.35 * sw, P.aL[2]], aR: [P.aR[0], P.aR[1] - 0.35 * sw, P.aR[2]], lean: P.lean + 0.12 }; }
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
  if (O.hat === 'curls') { for (let i = 0; i < 11; i++) { const a = Math.PI * (0.95 + i * 0.11); fillS(O.hatC, () => g.arc(headX + Math.cos(a) * (headR + 4), headY - 6 + Math.sin(a) * (headR + 4), 34, 0, 7)); } fillS(O.hatC, () => { g.arc(headX, headY - 22, headR + 2, Math.PI * 1.03, Math.PI * 1.97); g.closePath(); }); g.fillStyle = '#ff5aa0'; g.strokeStyle = INKC; g.lineWidth = 7; g.beginPath(); g.ellipse(headX + 62, headY - 92, 26, 16, -0.5, 0, 7); g.fill(); g.stroke(); }
  if (O.shades) { g.fillStyle = '#16182c'; g.strokeStyle = INKC; g.lineWidth = 7; for (const dx of [-38, 38]) { g.beginPath(); g.roundRect(headX + dx - 33, headY - 26, 66, 42, 14); g.fill(); } g.lineWidth = 9; g.beginPath(); g.moveTo(headX - 6, headY - 12); g.lineTo(headX + 6, headY - 12); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; for (const dx of [-50, 26]) { g.beginPath(); g.ellipse(headX + dx, headY - 14, 8, 5, -0.5, 0, 7); g.fill(); } }
  if (O.tag) { g.fillStyle = '#fff'; g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath(); g.roundRect(bx + 26, by - 56, 62, 34, 6); g.fill(); g.stroke(); g.fillStyle = '#e8344a'; g.font = '900 16px Cap'; g.fillText('HI!', bx + 44, by - 33); }
  if (O.hat === 'bun') { fillS(O.hatC, () => { g.arc(headX, headY - 20, headR + 2, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); }); fillS(O.hatC, () => g.arc(headX, headY - headR - 22, 38, 0, 7)); }
  for (const [sd, s] of [['L', 1], ['R', -1]]) if (front(s)) arm(sd, s);
  if (o.walk > 2.5) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 8; for (let i = 0; i < 4; i++) { const yy = chestY + i * 60 + 20, xx = cx - bodyW - 40 - (i % 2) * 30; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - 70 - ((t * 9 + i) % 1) * 40, yy); g.stroke(); } }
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
  let P = blendP(POSE[prev[1]], POSE[cur[1]], k);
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
const SHOP = bean({ skin: '#c98a5a', shirt: '#e8448a', bw: 1.1, hat: 'curls', hatC: '#3a2214', shoes: '#ffd84a', shades: true });
const CASH = bean({ skin: '#f2d2b4', shirt: '#3a8ad8', bw: 0.95, hat: 'cap', hatC: '#ffd84a', shoes: '#2a2a40', tag: true });
const COP = bean({ skin: '#e8b88e', shirt: '#2a4ab8', belt: '#16182c', badge: true, bw: 1.05, hat: 'police', hatC: '#1e2f8a' });
// ---------------------------------------------------------------- MEGA MART (bright superstore)
const STORE = new THREE.Group(); scene.add(STORE);
{ const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 140).rotateX(-Math.PI / 2), toon('#ffffff', { map: canvasTex(256, 256, (c, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#e9eef4' : '#f7f9fb'; c.fillRect(x * 32, y * 32, 32, 32); } c.strokeStyle = 'rgba(120,130,150,0.25)'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } }, [22, 34]) })); fl.position.set(0, 0, -30); fl.receiveShadow = true; STORE.add(fl);
  const wallM = toon('#f4e8d0'); for (const [w, h, x, z, ry] of [[90, 22, 0, -100, 0], [140, 22, -45, -30, Math.PI / 2], [140, 22, 45, -30, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM); m.position.set(x, 11, z); m.rotation.y = ry; m.receiveShadow = true; STORE.add(m); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(90, 140).rotateX(Math.PI / 2), toon('#dfe4ec')); ceil.position.set(0, 22, -30); STORE.add(ceil);
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (let z = -95; z < 30; z += 10) for (const x of [-24, -10, 10, 24]) { const l = new THREE.Mesh(BX(5, 0.2, 1.2), lampM); l.position.set(x, 21.8, z); STORE.add(l); } }
// shelves with instanced products (lots of colour, like a real aisle)
const AISLE_X = [-10, 10]; const SHELF_X = [-17, -3, 3, 17];
{ const shelfM = toon('#c8cdd6'), boxG = new THREE.BoxGeometry(1, 1, 1); const prods = []; const PAL = ['#e8344a', '#ffd84a', '#3a8ad8', '#3aa45a', '#ff8a2a', '#9b5de5', '#22a6b3', '#f07ab0', '#ffffff', '#5a3a22'];
  for (const sx of SHELF_X) for (let seg = 0; seg < 5; seg++) { const z0 = -78 + seg * 12.5, sg = new THREE.Group(); sg.position.set(sx, 0, z0); STORE.add(sg);
    T(BX(3, 9.6, 12), '#aab2c0', [0, 4.8, 0], sg, 0.05); for (let k = 0; k < 5; k++) T(BX(3.6, 0.25, 12), '#e8ecf2', [0, 0.5 + k * 2.1, 0], sg, 0.02);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) for (const side of [-1, 1]) { if (hash(sx * 7 + seg * 13 + k * 3 + i + side) < 0.12) continue; const h = 0.8 + hash(i + k * 9 + seg) * 0.9, w = 0.8 + hash(i * 3 + k) * 0.5;
      prods.push({ p: V(sx + side * 1.1, 0.65 + k * 2.1 + h / 2, z0 - 5.3 + i * 1.3), s: V(1.0, h, w), c: PAL[Math.floor(hash(sx + seg * 31 + k * 7 + i * 3 + side) * PAL.length)] }); } }
  const im = new THREE.InstancedMesh(boxG, new THREE.MeshToonMaterial({ gradientMap: RAMP }), prods.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  prods.forEach((o, i) => { m4.compose(o.p, q, o.s); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(o.c)); }); im.castShadow = im.receiveShadow = true; STORE.add(im);
  const imo = new THREE.InstancedMesh(inflate(boxG, 0.03), INKM, prods.length); prods.forEach((o, i) => { m4.compose(o.p, q, o.s); imo.setMatrixAt(i, m4); }); STORE.add(imo);
  // hanging aisle signs
  for (const [x, txt, c] of [[-10, 'ELECTRONICS', '#3a8ad8'], [10, 'HOME & KITCHEN', '#e8344a']]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(400, 90, (q2, w, h) => { q2.fillStyle = c; q2.fillRect(0, 0, w, h); q2.fillStyle = '#fff'; q2.font = '900 48px Cap'; q2.textAlign = 'center'; q2.fillText(txt, w / 2, 64); }) })); sg.position.set(x, 15, -20); STORE.add(sg); for (const zz of [-0.9, 0.9]) T(new THREE.CylinderGeometry(0.04, 0.04, 6, 6), '#9aa2b0', [x + zz * 3.5, 19, -20], STORE, 0); } }
// checkout lane (counter runs along z at x = 0)
const CO = V(0, 0, 14);
const coG = new THREE.Group(); coG.position.copy(CO); coG.scale.y = 0.68; STORE.add(coG);
{ T(BX(12, 3.6, 3.2), '#3a8ad8', [0, 1.8, 0], coG, 0.05); T(BX(12.2, 0.3, 3.4), '#e8ecf2', [0, 3.75, 0], coG, 0.03); T(BX(7, 0.12, 2.4), '#2a2a34', [-2.4, 3.95, 0], coG, 0.02);
  T(BX(1.4, 1.4, 1.6), '#2a2a34', [3.2, 4.6, -0.5], coG, 0.03); T(BX(0.6, 1.4, 0.6), '#2a2a34', [4.6, 4.5, 0.6], coG, 0.02);
  T(BX(4, 4.5, 0.8), '#e8344a', [-8.2, 2.25, 1.0], coG, 0.04); for (let i = 0; i < 12; i++) T(BX(0.5, 0.7, 0.3), ['#ffd84a', '#3aa45a', '#9b5de5', '#ff8a2a'][i % 4], [-9.6 + Math.floor(i / 4) * 0.9, 1 + (i % 4) * 0.9, 1.5], coG, 0.01);
  T(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), '#9aa2b0', [5.6, 6.6, -1.2], coG, 0.02);
  const num = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(96, 96, (c, w, h) => { c.fillStyle = '#ffd84a'; c.fillRect(0, 0, w, h); c.fillStyle = '#16182c'; c.font = '900 70px Cap'; c.textAlign = 'center'; c.fillText('7', 48, 74); }) })); num.position.set(5.6, 10, -1.2); coG.add(num);
  T(BX(12, 7, 0.4), '#f4e8d0', [0, 3.5, -6.5], coG, 0.04); }
const bigSign = new THREE.Mesh(new THREE.PlaneGeometry(26, 4), new THREE.MeshBasicMaterial({ map: canvasTex(640, 100, (c, w, h) => { c.fillStyle = '#e8344a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd84a'; c.font = '900 76px Cap'; c.textAlign = 'center'; c.fillText('★ MEGA MART ★', w / 2, 76); }) })); bigSign.position.set(0, 18, -99.5); STORE.add(bigSign);
// register screen (canvas, redrawn) + card reader screen
const regC = document.createElement('canvas'); regC.width = 256; regC.height = 160; const regT = new THREE.CanvasTexture(regC); regT.colorSpace = THREE.SRGBColorSpace;
const regS = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94), new THREE.MeshBasicMaterial({ map: regT, toneMapped: false })); regS.position.copy(CO).add(V(3.2, 3.23, 0.32)); regS.rotation.y = 0; scene.add(regS);
function drawReg(txt, sub, col = '#7fffa0') { const g = regC.getContext('2d'); g.fillStyle = '#0a1a10'; g.fillRect(0, 0, 256, 160); g.fillStyle = col; g.font = '900 30px Cap'; g.textAlign = 'center'; g.fillText(sub || 'TOTAL', 128, 50); g.font = '900 54px Cap'; g.fillText(txt, 128, 118); regT.needsUpdate = true; }
// props
const PROPS = [];
const billT = canvasTex(512, 220, (c, w, h) => { c.fillStyle = '#cfe8c0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f6a3a'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 3; c.strokeRect(26, 26, w - 52, h - 52);
  c.fillStyle = '#2f6a3a'; c.font = '900 46px Cap'; c.textAlign = 'center'; c.fillText('1,000,000', w / 2, 74); c.font = '700 22px Cap'; c.fillText('ONE MILLION DOLLARS', w / 2, 194); c.font = '900 40px Cap'; c.fillText('$1M', 70, 120); c.fillText('$1M', w - 70, 120);
  c.fillStyle = '#9cc890'; c.beginPath(); c.ellipse(w / 2, 128, 52, 52, 0, 0, 7); c.fill(); c.strokeStyle = '#2f6a3a'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#2f6a3a'; c.beginPath(); c.arc(w / 2, 118, 18, 0, 7); c.fill(); c.beginPath(); c.ellipse(w / 2, 160, 30, 18, 0, Math.PI, 0); c.fill(); });
const mkBill = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.03), new THREE.MeshToonMaterial({ map: billT, gradientMap: RAMP, side: THREE.DoubleSide })); scene.add(m); PROPS.push(m); return m; };
const BILL = mkBill(), BILLS = [mkBill(), mkBill(), mkBill(), mkBill()];
const stampT = canvasTex(400, 160, (c, w, h) => { c.strokeStyle = '#e8344a'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#e8344a'; c.font = '900 52px Cap'; c.textAlign = 'center'; c.fillText('NOT REAL', w / 2, 72); c.font = '900 34px Cap'; c.fillText('NO SUCH THING', w / 2, 126); });
const STAMP = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), new THREE.MeshBasicMaterial({ map: stampT, transparent: true, side: THREE.DoubleSide, depthTest: false })); STAMP.renderOrder = 5; scene.add(STAMP); PROPS.push(STAMP);
const cardT = (a, b) => canvasTex(160, 100, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.beginPath(); c.roundRect(0, 0, w, h, 12); c.fill(); c.fillStyle = '#fff'; c.font = '900 22px Cap'; c.fillText('GIFT CARD', 14, 36); c.fillStyle = '#ffd84a'; c.fillRect(14, 56, 34, 26); });
const CARDS2 = [cardT('#9b5de5', '#e8448a'), cardT('#22a6b3', '#3aa45a')].map(t => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshToonMaterial({ map: t, gradientMap: RAMP, side: THREE.DoubleSide })); scene.add(m); PROPS.push(m); return m; });
const PURSE = new THREE.Group(); { T(BX(1.6, 1.1, 0.7), '#ff8ac0', [0, 0, 0], PURSE, 0.04); T(new THREE.TorusGeometry(0.55, 0.08, 8, 20, Math.PI), '#e8448a', [0, 0.55, 0], PURSE, 0.02); T(BX(0.3, 0.25, 0.1), '#ffd84a', [0, 0.25, 0.38], PURSE, 0.01); } scene.add(PURSE); PROPS.push(PURSE);
// shopping cart + loot
const CART = new THREE.Group(); { const wire = toon('#c8ccd8'); const bk = new THREE.Group(); CART.add(bk);
  for (const [w, h, d, x, y, z] of [[2.6, 0.1, 3.6, 0, 1.4, 0], [2.6, 1.6, 0.1, 0, 2.2, 1.8], [2.6, 1.6, 0.1, 0, 2.2, -1.8], [0.1, 1.6, 3.6, 1.3, 2.2, 0], [0.1, 1.6, 3.6, -1.3, 2.2, 0]]) { const m = new THREE.Mesh(BX(w, h, d), new THREE.MeshToonMaterial({ color: '#c8ccd8', gradientMap: RAMP, transparent: true, opacity: 0.55 })); m.position.set(x, y, z); bk.add(m); }
  for (const [x, y, z, w, h, d] of [[1.3, 3.0, 0, 0.12, 0.12, 3.7], [-1.3, 3.0, 0, 0.12, 0.12, 3.7], [0, 3.0, 1.8, 2.7, 0.12, 0.12], [0, 3.0, -1.8, 2.7, 0.12, 0.12], [0, 3.4, 2.2, 2.4, 0.18, 0.18]]) T(BX(w, h, d), '#e8344a', [x, y, z], CART, 0.02);
  for (const [x, z] of [[-1.1, -1.5], [1.1, -1.5], [-1.1, 1.5], [1.1, 1.5]]) { T(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), '#9aa2b0', [x, 0.75, z], CART, 0); T(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12).rotateZ(Math.PI / 2), '#2a2a34', [x, 0.28, z], CART, 0.015); } }
const LOOT = []; { const mk = (geo, c, p) => { const m = T(geo, c, p, CART, 0.03); LOOT.push(m); return m; };
  const tvb = mk(BX(2.2, 1.6, 0.4), '#2a2a34', [0, 2.7, -0.6]); const scr = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.4), new THREE.MeshBasicMaterial({ color: '#3a8ad8' })); scr.position.z = 0.21; tvb.add(scr);
  mk(BX(1.4, 0.9, 1.0), '#f4f4f8', [-0.5, 2.0, 0.8]); mk(BX(0.5, 1.9, 0.5), '#9b5de5', [0.8, 2.6, 0.9]); mk(new THREE.SphereGeometry(0.45, 14, 10), '#ffd84a', [0.6, 2.0, -0.2]); mk(BX(0.9, 0.7, 0.7), '#ff8a2a', [-0.6, 3.1, 0.2]); mk(BX(0.8, 1.2, 0.4), '#3aa45a', [0.5, 3.3, 0.5]); }
scene.add(CART); PROPS.push(CART);
// ---------------------------------------------------------------- lighting looks
const SKY = { day: gradientTex([[0, '#f4f6fa'], [1, '#ffffff']]) };
let MODE = '', REDK = 0;
function applyMode(m) {
  MODE = m; scene.fog = new THREE.Fog('#eef2f8', 70, 160); scene.background = SKY.day;
  hemi.color.set('#ffffff'); hemi.groundColor.set('#c8c0b0'); hemi.intensity = 1.0; sun.color.set('#fff6e8'); sun.intensity = 1.6; scene.environmentIntensity = 0; renderer.toneMappingExposure = 0.95;
  bloom.strength = 0.08; bloom.threshold = 0.97; rim.intensity = 1.4; rim.color.set('#ffffff'); grade.uniforms.sat.value = 1.18; grade.uniforms.vig.value = 0.22;
  if (m === 'flash') { renderer.toneMappingExposure = 1.05; }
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
    h += `<div class="t y" style="top:20.5%;font-size:${px(HDR.big ?? 76)};white-space:nowrap;opacity:${k};transform:scale(${lerp(1.25, 1, ease(k)) * pul})">${HDR.a}</div>`;
    if (HDR.b) h += `<div class="t" style="top:${HDR.big ? 27.6 : 26.4}%;font-size:${px(58)};opacity:${clamp01((t - HDR.t0 - 0.12) / 0.18)}">${HDR.b}</div>`; }
  CARDS.forEach((c, i) => { const k = clamp01((t - c.t0) / 0.2);
    h += `<div style="position:absolute;left:${c.x ?? 8}%;right:${c.r ?? 8}%;top:${c.y}%;opacity:${k};transform:translateY(${(1 - ease(k)) * 30}px) scale(${c.big ? 1.06 : 1});background:#fff;border-radius:${px(28)};padding:${px(18)} ${px(26)};box-shadow:0 ${px(10)} ${px(30)} rgba(0,0,0,.35);display:flex;gap:${px(18)};align-items:center;font-family:Cap,sans-serif">
      <div style="flex:none;width:${px(70)};height:${px(70)};border-radius:50%;background:${c.col || '#F07AB0'};color:#fff;font:900 ${px(36)} Cap;display:flex;align-items:center;justify-content:center">${c.u[1].toUpperCase()}</div>
      <div style="flex:1;min-width:0"><div style="font:800 ${px(40)} Cap;color:#111">${c.u}</div><div style="font:600 ${px(c.big ? 52 : 46)} Cap;color:#222;line-height:1.15">${c.q}</div></div>
      ${c.likes != null ? `<div style="flex:none;text-align:center;color:#E0245E;font:900 ${px(34)} Cap">❤️<br>${c.likes}</div>` : ''}</div>`; });
  if (CHIP) { const k = clamp01((t - CHIP.t0) / 0.18); h += `<div style="position:absolute;left:0;right:0;top:33%;text-align:center;opacity:${k};transform:scale(${lerp(1.2, 1, ease(k))})"><span style="display:inline-block;background:#fff;color:#111;border-radius:${px(40)};padding:${px(12)} ${px(32)};font:900 ${px(46)} Cap;box-shadow:0 ${px(8)} ${px(20)} rgba(0,0,0,.35)">${CHIP.txt}</span></div>`; }
  if (kind === 'rewind') h += `<div class="full" style="background:repeating-linear-gradient(0deg,rgba(255,255,255,.12) 0 4px,transparent 4px 9px);backdrop-filter:hue-rotate(40deg)"></div><div style="position:absolute;left:0;right:0;top:44%;text-align:center;font:900 ${px(110)} Cap;color:#fff;-webkit-text-stroke:${px(10)} #111;paint-order:stroke fill;opacity:${clamp01(1 - lt / 0.45)}">⏪ REWIND</div>`;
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
const CUTZ = new Set(); const SZ = (t0, fn, md = 'day') => { CUTZ.add(SHOTS.length); S(t0, fn, md); };
const cut = id => L[id] - 0.08;
const CAP = CO.clone().add(V(1.3, 0.6, -2.4)), SHP = CO.clone().add(V(-1.5, 0, 2.9)), REG = CO.clone().add(V(3.2, 4.0, 0));
const faceL = Math.PI / 2, faceR = -Math.PI / 2;   // look toward +x / -x
const onCounter = (obj, p, ry = 0) => { obj.visible = true; obj.position.copy(p); obj.rotation.set(-Math.PI / 2, 0, ry); };
const inHand = (obj, ch, sd, off = V(0, 0.1, 0)) => { obj.visible = true; const h = handW(ch, sd); obj.position.copy(h).add(off).addScaledVector(camera.position.clone().sub(h).normalize(), 0.6); obj.lookAt(camera.position); };
const loot = n => LOOT.forEach((m, i) => (m.visible = i < n));
const cartAt = (p, ry) => { CART.visible = true; CART.position.copy(p); CART.rotation.set(0, ry, 0); };
// ===== 0: SLAM — "Do you have change for a million dollar bill?" =====
const SLAM = 0.12;
S(0, (lt, t) => {
  place(SHOP, SHP, faceL); act(SHOP, lt, [[0, 'point', 'sly']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, lt, [[0, 'idle', 'neutral'], [0.25, 'handsUp', 'shock']], { ph: 2 });
  const k = backOut(clamp01((t - SLAM) / 0.22)); const bp0 = CO.clone().add(V(0.4, 2.8, 0.7)), bp = bp0.clone().add(V(0, (1 - Math.min(k, 1)) * 1.6, 0)); onCounter(BILL, bp, 0.15);
  if (t > SLAM && t < SLAM + 0.3) { ovKind = 'flash'; ovT0 = SLAM; shake = 0.35 * (1 - (t - SLAM) / 0.3); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + t; spr(bp.clone().add(V(Math.cos(a) * 1.8, 0.2, Math.sin(a) * 1.1)), 0.25, '#fff4a0', clamp01(1.2 - lt)); }
  const z = sm(clamp01(lt / 1.0)); cam(vlerp(CO.clone().add(V(-0.3, 4.9, 6.6)), CO.clone().add(V(-0.3, 4.6, 5.5)), z), CO.clone().add(V(0.3, 3.5, -0.8)), 54);
  focus = bp; span = 10; hdr(-0.3, 'CHANGE FOR A', '<span class="y">$1,000,000</span> BILL? 💵', { pulse: true, big: 84 });
});
SZ(WT('H1', 6) - 0.1, (lt, t) => {   // the cashier's face
  place(SHOP, SHP, faceL); act(SHOP, lt + 1, [[0, 'point', 'sly']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, lt + 1, [[0, 'handsUp', 'shock']], { ph: 2 }); onCounter(BILL, CO.clone().add(V(0.4, 2.8, 0.7)), 0.15);
  const k = sm(clamp01(lt / 1.2)); const h = headW(CASH); cam(vlerp(h.clone().add(V(-2.5, 0.6, 7.5)), h.clone().add(V(-1.8, 0.3, 5.6)), k), h.clone().add(V(-0.5, -0.8, 0)), 46);
  focus = CAP; span = 10; subj = [h]; hdr(0, 'CHANGE FOR A', '<span class="y">$1,000,000</span> BILL? 💵', { big: 84 });
});
// ===== rewind: the cart dash =====
const RUN0 = cut('H2'), RUN1 = WT('H2', 7) - 0.1;
SZ(RUN0, (lt, t) => {   // sprinting down the electronics aisle toward camera, loot piling in
  const zz = lerp(-62, -26, clamp01(lt / (RUN1 - RUN0))); const p = V(-10, 0, zz); place(SHOP, p, 0); act(SHOP, lt, [[0, 'bag', 'grin']], { walk: 3.2, ph: 1 });
  cartAt(p.clone().add(V(0, 0, 3.4)), 0); loot(Math.min(6, 1 + Math.floor(lt * 2.4)));
  cam(V(-8.6, 8.2, zz + 12), V(-10, 4.2, zz), 50); focus = p; span = 16; subj = [headW(SHOP)];
  if (lt < 0.45) { ovKind = 'rewind'; ovT0 = RUN0; }
  hdr(RUN0, 'IN THIS TOWN… 🛒', 'she went <span class="y">SHOPPING</span>'); chip(RUN0 + 0.2, `🛒 $${Math.min(1675, Math.round(lt * 520)).toLocaleString('en-US')}`);
});
SZ(RUN1, (lt, t) => {   // side tracking past the shelves
  const zz = lerp(-48, -14, clamp01(lt / (cut('A1') - RUN1))); const p = V(10, 0, zz); place(SHOP, p, 0); act(SHOP, lt, [[0, 'cheer', 'happy']], { walk: 3.6, ph: 1 });
  cartAt(p.clone().add(V(0, 0, 3.4)), 0); loot(6); CART.position.y = Math.abs(Math.sin(t * 11)) * 0.12;
  cam(V(15.5, 5.2, zz + 4), V(10, 3.2, zz + 1.5), 52); focus = p; span = 16; subj = [headW(SHOP)];
  hdr(RUN1, 'SHE FILLED HER CART 🛒', 'with <span class="y">$1,675</span> of stuff'); chip(RUN1, `🛒 $${Math.min(1675, Math.round(900 + lt * 520)).toLocaleString('en-US')}`);
});
// ===== she paid with one bill =====
SZ(cut('A1'), (lt, t) => {
  drawReg('$1,675.00'); place(SHOP, SHP, faceL); act(SHOP, lt, [[0, 'idle', 'sly'], [0.5, 'point', 'grin']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, lt, [[0, 'arms', 'neutral']], { ph: 2 });
  cartAt(SHP.clone().add(V(-3.6, 0, 0.8)), faceL); loot(6);
  if (lt > 0.5) { inHand(BILL, SHOP, 'R', V(0.3, 0.1, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t * 2; spr(BILL.position.clone().add(V(Math.cos(a) * 1.4, Math.sin(a) * 0.8, 0)), 0.2, '#fff4a0', 0.8); } }
  const k = sm(clamp01(lt / 2.3)); cam(vlerp(CO.clone().add(V(-0.4, 6.4, 14)), CO.clone().add(V(-0.2, 6.0, 11.5)), k), CO.clone().add(V(-0.1, 4.6, 0)), 50);
  focus = CO; span = 14; subj = [headW(SHOP), headW(CASH)];
  hdr(cut('A1'), 'SHE PAID WITH 1 BILL', '<span class="y">ONE MILLION</span> DOLLARS 💵'); chip(cut('A1') + 0.1, '🧾 TOTAL $1,675');
});
// ===== problem: it doesn't exist =====
SZ(cut('A2'), (lt, t) => {   // cashier holds it up to the light
  place(CASH, CAP, faceR); act(CASH, lt, [[0, 'lookPhoto', 'neutral'], [0.6, 'photoUp', 'stern']], { ph: 2 }); inHand(BILL, CASH, 'R', V(-0.2, 0.5, 0));
  const h = headW(CASH); const k = sm(clamp01(lt / 1.4)); cam(vlerp(h.clone().add(V(-1.0, -1.2, 6.5)), h.clone().add(V(-0.6, -1.6, 5.2)), k), h.clone().add(V(0, 0.5, 0)), 48);
  glowL(h.clone().add(V(0, 4, 0)), '#ffffff', 40); focus = CAP; span = 10; subj = [h];
  hdr(cut('A2'), 'PROBLEM ❌', '');
});
SZ(WT('A2', 2) - 0.1, (lt, t) => {   // close on the bill: NOT REAL stamp
  const c = CO.clone().add(V(0, 6, 4)); BILL.visible = true; BILL.position.copy(c); BILL.rotation.set(0, 0, Math.sin(t * 2) * 0.05); BILL.scale.setScalar(1.3);
  const sk = clamp01((t - WT('A2', 3)) / 0.18); if (sk > 0) { STAMP.visible = true; STAMP.position.copy(c).add(V(0, 0, 0.1)); STAMP.rotation.set(0, 0, -0.25); STAMP.scale.setScalar(lerp(2.2, 1.3, ease(sk))); if (sk < 1) shake = 0.25; }
  cam(c.clone().add(V(0, 0, lerp(4.4, 3.8, sm(clamp01(lt / 2))))), c, 50); focus = c; span = 6;
  hdr(WT('A2', 2) - 0.1, 'PROBLEM ❌', 'the $1M bill <span class="y">DOESN’T EXIST</span>');
});
// ===== gift cards: $2.32 =====
SZ(cut('B1'), (lt, t) => {
  place(SHOP, SHP, faceL); act(SHOP, lt, [[0, 'explain', 'grin'], [1.2, 'point', 'grin']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, lt, [[0, 'arms', 'stern']], { ph: 2 });
  inHand(CARDS2[0], SHOP, 'R', V(0.2, 0.2, 0)); if (lt > 0.4) inHand(CARDS2[1], SHOP, 'R', V(0.5, 0.0, 0));
  drawReg(lt < 1.1 ? 'SWIPE…' : '$2.32', lt < 1.1 ? 'GIFT CARD' : 'BALANCE', lt < 1.1 ? '#7fffa0' : '#ffd84a');
  const k = sm(clamp01(lt / 1.8)); cam(vlerp(CO.clone().add(V(-2.5, 6, 11)), CO.clone().add(V(-2, 5.8, 9)), k), CO.clone().add(V(-0.8, 4.6, 0.8)), 48);
  focus = CO; span = 12; subj = [headW(SHOP)]; hdr(cut('B1'), 'SO SHE TRIED', '<span class="y">GIFT CARDS</span> 💳');
});
SZ(WT('B1', 5) - 0.1, (lt, t) => {   // the screen: $2.32 DECLINED
  const blink = Math.floor(t * 4) % 2; drawReg('$2.32', blink ? 'DECLINED' : 'BALANCE', blink ? '#ff4a4a' : '#ffd84a');
  const s = regS.position; cam(s.clone().add(V(0.2, 0.2, lerp(3.2, 2.4, sm(clamp01(lt / 2))))), s, 40); focus = s; span = 5;
  hdr(WT('B1', 5) - 0.1, 'TOTAL BALANCE:', '<span class="y">$2.32</span> 😭', { pulse: true, big: 88 }); chip(WT('B1', 7), '💳 DECLINED');
});
// ===== asked again =====
SZ(cut('B2'), (lt, t) => {
  place(SHOP, SHP, faceL); act(SHOP, lt, [[0, 'point', 'happy']], { ph: 1, bounce: 5 }); place(CASH, CAP, faceR); act(CASH, lt, [[0, 'arms', 'stern']], { ph: 2 }); inHand(BILL, SHOP, 'R', V(0.3, 0.1, 0));
  const h = headW(SHOP); const k = sm(clamp01(lt / 1.8)); cam(vlerp(h.clone().add(V(2.4, 0.2, 7)), h.clone().add(V(1.8, 0.1, 5.4)), k), h.clone().add(V(0.6, -0.6, 0)), 46);
  focus = SHP; span = 10; subj = [h]; hdr(cut('B2'), 'THEN SHE ASKED AGAIN 🥺', 'can you <span class="y">BREAK</span> it?');
});
// ===== police: two more in her purse =====
SZ(cut('C1'), (lt, t) => {   // the cop walks in
  const p = CO.clone().add(V(lerp(-8.5, -4.2, ease(clamp01(lt / 1.1))), 0, 3.4)); place(COP, p, faceL); act(COP, lt, [[0, 'arms', 'stern']], { walk: lt < 1.1 ? 1.6 : 0, ph: 3 });
  place(SHOP, SHP, faceR); act(SHOP, lt, [[0, 'idle', 'scared']], { ph: 1 }); PURSE.visible = true; PURSE.position.copy(handW(SHOP, 'L')).add(V(0, -0.5, 0.4));
  const k = sm(clamp01(lt / 1.3)); cam(vlerp(CO.clone().add(V(-2.8, 5.6, 15)), CO.clone().add(V(-2.8, 5.4, 13)), k), CO.clone().add(V(-2.8, 4.0, 2.4)), 50);
  focus = p; span = 14; subj = [headW(COP), headW(SHOP)]; hdr(cut('C1'), 'THE POLICE CAME 🚔', '');
});
const PURSE_T = WT('C1', 2) - 0.1;
SZ(PURSE_T, (lt, t) => {   // purse opens: two more bills fly out
  const c = CO.clone().add(V(-5, 3.2, 6)); PURSE.visible = true; PURSE.position.copy(c); PURSE.rotation.set(0.3, 0.4, Math.sin(t * 20) * 0.05 * clamp01(1 - lt));
  BILLS.slice(0, 2).forEach((b, i) => { const k = clamp01((lt - 0.15 - i * 0.18) / 0.6); b.visible = k > 0; b.position.copy(c).add(V((i ? 1 : -1) * k * 1.6, 0.5 + k * 2.0 - k * k * 0.6, k * 0.8)); b.rotation.set(0.2, (i ? -0.4 : 0.4) + k * 0.5, (i ? 1 : -1) * k * 0.8); });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + t * 2; spr(c.clone().add(V(Math.cos(a) * 2.2, 1.5 + Math.sin(a) * 1.2, 0.6)), 0.22, '#fff4a0', clamp01(lt * 2) * 0.8); }
  cam(c.clone().add(V(0.3, 1.4, lerp(6.4, 5.4, sm(clamp01(lt / 2))))), c.clone().add(V(0, 1.4, 0)), 48); focus = c; span = 8; shake = lt < 0.3 ? 0.12 : 0;
  hdr(PURSE_T, 'IN HER PURSE 👜', '<span class="y">2 MORE</span> MILLION DOLLAR BILLS', { pulse: true }); chip(PURSE_T + 0.3, '💵 x2');
});
// ===== this really happened — ends on the opening frame so it loops =====
SZ(cut('E1'), (lt, t) => {
  place(SHOP, SHP, faceL); act(SHOP, lt, [[0, 'shrug', 'neutral'], [1.6, 'point', 'sly']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, lt, [[0, 'arms', 'stern']], { ph: 2 });
  place(COP, CO.clone().add(V(-4.3, 0, 3.4)), faceL); act(COP, lt, [[0, 'arms', 'stern']], { ph: 3 }); onCounter(BILL, CO.clone().add(V(0.4, 2.8, 0.7)), 0.15);
  const T = L.E1 + (WT('E1', 3) - L.E1), k = sm(clamp01(lt / 2));
  cam(vlerp(CO.clone().add(V(-1.4, 6.8, 16.5)), CO.clone().add(V(-1.2, 6.5, 14)), k), CO.clone().add(V(-1.2, 4.4, 0.8)), 50);
  focus = CO; span = 14; subj = [headW(SHOP), headW(CASH)];
  if (t < WT('E1', 3)) hdr(cut('E1'), 'THIS REALLY HAPPENED 📜', 'Georgia, <span class="y">2004</span>'); else hdr(WT('E1', 3), 'COMMENT 👇', 'what would YOU buy with <span class="y">$1M</span>?', { pulse: true });
});
SZ(END - 0.75, (lt, t) => {   // loop bridge: the same framing as frame 1, bill on the counter
  place(SHOP, SHP, faceL); act(SHOP, 0, [[0, 'point', 'sly']], { ph: 1 }); place(CASH, CAP, faceR); act(CASH, 0, [[0, 'idle', 'neutral']], { ph: 2 });
  const bp = CO.clone().add(V(0.4, 2.8 + 1.6, 0.7)); onCounter(BILL, bp, 0.15); cam(CO.clone().add(V(-0.3, 4.9, 6.6)), CO.clone().add(V(0.3, 3.5, -0.8)), 54); focus = bp; span = 10;
  hdr(cut('E1'), 'COMMENT 👇', 'what would YOU buy with <span class="y">$1M</span>?');
});
// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.holder.rotation.x = 0; c.holder.rotation.z = 0; c.props.forEach(p => (p.visible = false)); if (c.mark) c.mark.visible = false; });
  folk.forEach(f => (f.keep = false)); shield.visible = false; ring.visible = false; CHARS.forEach(c => (c.root.visible = false)); PROPS.forEach(p => { p.visible = false; p.scale.setScalar(1); p.rotation.set(0, 0, 0); }); CART.position.y = 0; drawReg('READY', 'LANE 7');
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
