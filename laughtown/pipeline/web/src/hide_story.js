// ================================================================ HIDE DAY — Episode 1 (story body)
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const LE = Object.fromEntries(TIMING.lines.map(l => [l.id, l.end]));
const D2R = Math.PI / 180;
function arc(n, cx, cz, r0, r1, a0, a1, minGap, avoid = []) {
  const out = [];
  for (let i = 0; out.length < n && i < 800; i++) {
    const a = range(a0, a1), r = range(r0, r1), p = V(cx + Math.sin(a) * r, 0, cz + Math.cos(a) * r);
    if (out.every(m => m.distanceTo(p) > minGap) && avoid.every(([q, d]) => p.distanceTo(q) > d)) out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------- extra clips for this story (gestures only)
CL.drawMap = loop3('drawMap', 0.9, { RightArm: [-58, 0, 8], LeftArm: [-40, 0, -6], Torso: [16, 0, 0], Head: [22, 0, 0] }, { RightArm: [-62, 8, 4], LeftArm: [-40, 0, -6], Torso: [17, 0, 0], Head: [24, 4, 0], pos: [0, -0.02, 0] });
CL.flash = loop3('flash', 1.2, { RightArm: [-96, 0, -4], LeftArm: [-30, 0, -14], Head: [-4, -6, 0] }, { RightArm: [-99, 0, -4], LeftArm: [-32, 0, -14], Head: [-6, -8, 0], pos: [0, 0.03, 0] });
const KNEEL = { LeftLeg: [94, 0, 0], RightLeg: [94, 0, 0] };
CL.boxPeek = loop3('boxPeek', 1.4, { ...KNEEL, RightArm: [-78, 0, 6], LeftArm: [-78, 0, -6], Torso: [-4, 0, 0], Head: [-4, 0, 6], pos: [0, -1.85, 0] }, { ...KNEEL, RightArm: [-80, 0, 6], LeftArm: [-80, 0, -6], Torso: [-4, 0, 0], Head: [-6, 0, -4], pos: [0, -1.8, 0] });
CL.boxThumb = loop3('boxThumb', 0.8, { ...KNEEL, RightArm: [-150, 0, -12], LeftArm: [-78, 0, -6], Head: [-8, 0, 8], pos: [0, -1.85, 0] }, { ...KNEEL, RightArm: [-156, 0, -12], LeftArm: [-80, 0, -6], Head: [-10, 0, 6], pos: [0, -1.75, 0] });
CL.boxHide = loop3('boxHide', 0.7, { ...KNEEL, RightArm: [-98, 0, 26], LeftArm: [-98, 0, -26], Torso: [4, 0, 0], Head: [-4, 0, 0], pos: [0, -2.05, 0] }, { ...KNEEL, RightArm: [-100, 0, 27], LeftArm: [-100, 0, -27], Torso: [5, 0, 0], Head: [-5, 0, 0], pos: [0, -2.08, 0] });
CL.finger = loop3('finger', 0.9, { RightArm: [-150, 0, -14], LeftArm: [-10, 0, 8], Torso: [4, 0, 0], Head: [6, 0, 0] }, { RightArm: [-146, 0, -14], LeftArm: [-10, 0, 8], Torso: [5, 0, 0], Head: [8, 0, 0], pos: [0, 0.03, 0] });
CL.shush = loop3('shush', 1.2, { RightArm: [-128, 0, 30], LeftArm: [-10, 0, 8], Torso: [10, 0, 0], Head: [6, 0, 0] }, { RightArm: [-130, 0, 31], LeftArm: [-10, 0, 8], Torso: [12, 0, 0], Head: [8, 0, 0], pos: [0, -0.02, 0] });
CL.whisper = loop3('whisper', 1.6, { RightArm: [-40, 0, -6], LeftArm: [-40, 0, 6], Torso: [20, 0, 0], Head: [-4, 0, 0] }, { RightArm: [-42, 0, -6], LeftArm: [-42, 0, 6], Torso: [22, 0, 0], Head: [-6, 0, 0], pos: [0, -0.04, 0] });
CL.glasses = loop3('glasses', 1.4, { RightArm: [-150, 0, 34], LeftArm: [-30, 0, -20], Head: [-4, 0, 0] }, { RightArm: [-152, 0, 35], LeftArm: [-30, 0, -20], Head: [-6, 0, 0], pos: [0, 0.02, 0] });
CL.crossed = loop3('crossed', 1.6, { RightArm: [-75, 0, 32], LeftArm: [-70, 0, -32], Torso: [-4, 0, 0], Head: [-6, 14, 0] }, { RightArm: [-76, 0, 32], LeftArm: [-71, 0, -32], Torso: [-5, 0, 0], Head: [-8, 16, 0], pos: [0, 0.02, 0] });
CL.jumpScare = makeClip('jumpScare', 1.0, [
  at(0, { Head: [24, 0, 0], LeftArm: [4, 0, 6], RightArm: [4, 0, -6], Torso: [8, 0, 0] }),
  at(0.45, { Head: [26, 0, 0], LeftArm: [4, 0, 6], RightArm: [4, 0, -6], Torso: [8, 0, 0] }),
  at(0.6, { Head: [-6, 0, 0], LeftArm: [-40, 0, 40], RightArm: [-40, 0, -40], Torso: [-10, 0, 0], pos: [0, 0.8, 0] }),
  at(1.0, { Head: [-4, 0, 0], LeftArm: [-36, 0, 36], RightArm: [-36, 0, -36], Torso: [-8, 0, 0], pos: [0, 0.0, 0] }),
]);
CL.peekUp = loop3('peekUp', 1.0, { ...KNEEL, RightArm: [-110, 0, 6], LeftArm: [-110, 0, -6], Torso: [6, 0, 0], Head: [-4, 0, 0], pos: [0, -1.6, 0] }, { ...KNEEL, RightArm: [-112, 0, 6], LeftArm: [-112, 0, -6], Torso: [6, 0, 0], Head: [-6, 0, 4], pos: [0, -1.55, 0] });
CL.yellWave = loop3('yellWave', 0.42, { LeftArm: [-170, 0, 32], RightArm: [-170, 0, -32], Head: [-8, 0, 0], Torso: [-4, 0, 0] }, { LeftArm: [-150, 0, 46], RightArm: [-150, 0, -46], Head: [-12, 0, 0], Torso: [-6, 0, 0], pos: [0, 0.12, 0] });
CL.recoil = loop3('recoil', 0.3, { LeftArm: [-120, 0, 18], RightArm: [-120, 0, -18], Torso: [-16, 0, 0], Head: [-22, 0, 0] }, { LeftArm: [-122, 0, 18], RightArm: [-122, 0, -18], Torso: [-17, 0, 0], Head: [-23, 0, 0], pos: [0, 0.03, 0] });
CL.phone = loop3('phone', 1.6, { RightArm: [-78, 0, 6], LeftArm: [-4, 0, 6], Head: [22, 0, 0], Torso: [4, 0, 0] }, { RightArm: [-79, 0, 6], LeftArm: [-4, 0, 6], Head: [23, 0, 0], Torso: [4, 0, 0], pos: [0, -0.01, 0] });
CL.sadLook = loop3('sadLook', 2.0, { RightArm: [2, 0, -4], LeftArm: [2, 0, 4], Head: [26, 0, 0], Torso: [6, 0, 0] }, { RightArm: [3, 0, -4], LeftArm: [3, 0, 4], Head: [28, 0, 0], Torso: [7, 0, 0], pos: [0, -0.02, 0] });
CL.pose1 = loop3('pose1', 1.2, { RightArm: [-30, 0, -40], LeftArm: [-10, 0, 20], Head: [-6, -10, 0] }, { RightArm: [-32, 0, -42], LeftArm: [-12, 0, 22], Head: [-6, -12, 0], pos: [0, 0.03, 0] });
CL.pose2 = loop3('pose2', 1.2, { RightArm: [-75, 0, 32], LeftArm: [-70, 0, -32], Head: [-8, 8, 0], Torso: [-4, 0, 0] }, { RightArm: [-76, 0, 32], LeftArm: [-71, 0, -32], Head: [-8, 10, 0], Torso: [-5, 0, 0], pos: [0, 0.03, 0] });
CL.pose3 = loop3('pose3', 0.5, { RightArm: [-40, 0, -14], LeftArm: [-40, 0, 14], Head: [8, 0, 6], Torso: [6, 0, 0] }, { RightArm: [-42, 0, -16], LeftArm: [-42, 0, 16], Head: [8, 0, -6], Torso: [6, 0, 0], pos: [0, -0.04, 0] });
ONCE.add('jumpScare');

// ---------------------------------------------------------------- cast (all new designs)
const milo = makeChar({ skin: '#8D5A34', shirt: '#3F7A4F', sleeves: true, pants: '#C8B48C', shoes: '#5A3A22', hair: 'Short', hairColor: '#17151a', face: 'smile' });
const zara = makeChar({ skin: '#F2C49B', shirt: '#26252B', sleeves: true, pants: '#2F4A6E', shoes: '#1a1a1e', hair: 'Bob', hairColor: '#B5271B', face: 'smirk' });
const bo = makeChar({ skin: '#E8B98F', shirt: '#F2C230', sleeves: true, pants: '#7D8590', shoes: '#F4F4F4', hair: 'Messy', hairColor: '#6B4A2B', band: '#6B4A2B', face: 'scared' });
const grandma = makeChar({ skin: '#F0D2B6', shirt: '#D98BA6', sleeves: true, pants: '#8A6B8F', shoes: '#5A3A22', hair: 'TallBun', hairColor: '#C9C9C9', band: '#8A6B8F', face: 'determined', scale: 0.92 });
function glassesOn(ch, col = '#1c1c22') {
  const gm = mat('c', col);
  for (const s of [-1, 1]) for (const [w, h, x, y] of [[0.42, 0.06, 0, 0.18], [0.42, 0.06, 0, -0.18], [0.06, 0.36, -0.21, 0], [0.06, 0.36, 0.21, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gm); b.position.set(s * 0.27 + x, 0.74 + y, 0.67); ch.head.add(b); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), gm); br.position.set(0, 0.78, 0.67); ch.head.add(br);
}
glassesOn(milo); glassesOn(grandma, '#8A6B8F');
{ // Milo: sweater vest over a white collar shirt
  const col = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 0.1), mat('c', '#FFFFFF')); col.position.set(0, 2.2, 0.5); milo.torso.add(col);
  const pen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), mat('c', '#2F5D8A')); pen.position.set(0.55, 1.75, 0.53); milo.torso.add(pen); }
{ // Zara: red bandana, white tee under a black jacket
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 1.42), mat('c', '#E5333D')); band.position.set(0, 1.08, 0.02); zara.head.add(band);
  const tee = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.0, 0.06), mat('c', '#F4F4F2')); tee.position.set(0, 1.12, 0.5); zara.torso.add(tee); }
{ // Bo: oversized hoodie with a hood and pocket
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.75), mat('c', '#D9A91E')); hood.position.set(0, 2.15, -0.5); hood.castShadow = true; bo.torso.add(hood);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 0.06), mat('c', '#D9A91E')); pocket.position.set(0, 0.55, 0.52); bo.torso.add(pocket);
  for (const s of [-1, 1]) { const str = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), mat('c', '#FFFFFF')); str.position.set(s * 0.25, 1.75, 0.53); bo.torso.add(str); } }
{ const sh = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.7, 1.08), mat('c', '#C9A7D9')); sh.position.set(0, 1.95, 0); grandma.torso.add(sh); } // shawl
const zaraFlash = hold(zara, kit.Flashlight, {}, [Math.PI, 0, 0], 1.2);
const miloPhone = hold(milo, kit.Phone, {}, [Math.PI / 2, 0, 0], 1.0);
// flashlight beam (spot) — follows the prop
const beam = new THREE.SpotLight(0xfff2c0, 0, 40, 0.38, 0.5, 1.2); beam.castShadow = false; scene.add(beam, beam.target);
const beamCone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
scene.add(beamCone);
function aimBeam(fromObj, k = 1, len = 9) {
  const p = fromObj.localToWorld(new THREE.Vector3(0, 1.4, 0)), q = fromObj.localToWorld(new THREE.Vector3(0, 10, 0));
  beam.position.copy(p); beam.target.position.copy(q); beam.intensity = 160 * k;
  beamCone.visible = k > 0; beamCone.material.opacity = 0.12 * k; const d = q.clone().sub(p).normalize();
  beamCone.position.copy(p).addScaledVector(d, len / 2); beamCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); beamCone.scale.set(1, len / 9, 1);
}

const SKINS = ['#F6D2B0', '#EDBB8E', '#D9A066', '#B97A48', '#8D5A34', '#5E3B22', '#F2C49B'];
const SHIRTS = ['#E5533D', '#3D7BF0', '#F2B632', '#47B26B', '#9B5DE5', '#F07AB0', '#22A6B3', '#FF8C42', '#5C6BC0', '#EEEEEE', '#C0392B', '#7FD1AE'];
const PANTS = ['#2E3A5C', '#3B3B44', '#5A4636', '#1F4E79', '#6B6B78', '#2F5D50', '#C8B48C'];
const HAIRC = ['#2A1B12', '#4A2E1E', '#7A4A24', '#C98B3A', '#E8C76A', '#B5451B', '#1A1A1F'];
const HAIRS = ['Short', 'Spiky', 'Bob', 'Bun', 'Beanie', 'Cap', 'Short', 'Bob', 'Buzz', 'SpaceBuns'];
const folk = [];
for (let i = 0; i < 16; i++) folk.push(makeChar({ skin: pick(SKINS), shirt: pick(SHIRTS), sleeves: rnd() < 0.4, pants: pick(PANTS), shoes: pick(['#2a2a30', '#f4f4f4', '#6b3e26']), hair: pick(HAIRS), hairColor: pick(HAIRC), band: pick(SHIRTS), face: 'neutral', scale: range(0.95, 1.03) }));

// ---------------------------------------------------------------- the Counter (monster rig)
function dialTex(eyes) {
  return canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#F3EEDC'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.fillStyle = '#2a2430'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Sign';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 228 : 218; g.fillRect(0, 0, 0, 0); g.save(); g.translate(256, 256); g.rotate(a); g.fillRect(-2, -240, 4, 240 - r0 + 6); g.restore(); }
    if (eyes) { g.strokeStyle = '#2a2430'; g.lineWidth = 10; g.beginPath(); for (let k = 0; k <= 8; k++) { const x = 150 + k * 26.5, y = 352 + (k % 2 ? 16 : -6); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  });
}
const COUNTER_S = 1.0;
const counter = (() => {
  const g = G('CounterMonster').clone(true);
  g.traverse(m => { if (m.isMesh) { const n = m.material.name; m.material = SPECIAL[n] || mat('m', DEF[n] || '#333'); m.castShadow = m.receiveShadow = true; } });
  const holder = new THREE.Group(); holder.add(g); holder.scale.setScalar(COUNTER_S); scene.add(holder);
  const by = n => g.getObjectByName(n);
  const parts = { torso: by('CTorso'), head: by('CHead'), la: by('CLArm'), ra: by('CRArm'), lf: by('CLFore'), rf: by('CRFore'), ll: by('CLLeg'), rl: by('CRLeg') };
  const rest = {}; for (const [k, o] of Object.entries(parts)) rest[k] = o.quaternion.clone();
  holder.updateMatrixWorld(true);
  const dial = by('CDial'), c = dial.getWorldPosition(new THREE.Vector3()), local = parts.head.worldToLocal(c.clone());
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.85, 48), new THREE.MeshStandardMaterial({ map: dialTex(true), roughness: 0.6 }));
  face.position.copy(local).add(new THREE.Vector3(0, 0, 0.66)); parts.head.add(face);
  const handM = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.1), mat('m', '#1A1620')); handM.geometry.translate(0, 1.4, 0);
  const handH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 0.1), mat('m', '#1A1620')); handH.geometry.translate(0, 0.9, 0);
  for (const h of [handM, handH]) { h.position.copy(face.position).add(new THREE.Vector3(0, 0, 0.08)); parts.head.add(h); }
  const eyeM = SPECIAL.EyeRed, eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), eyeM); e.scale.set(1, 1.3, 0.4); e.position.copy(face.position).add(new THREE.Vector3(s * 1.45, 0.55, 0.12)); parts.head.add(e); eyes.push(e); }
  return { holder, parts, rest, face, handM, handH, eyes };
})();
const CP = { // poses (deg): torso/head/arms/forearms/legs
  idle:   { torso: [2, 0, 0], head: [6, 0, 0], la: [-4, 0, 6], ra: [-4, 0, -6], lf: [-10, 0, 0], rf: [-10, 0, 0] },
  search: { torso: [26, 0, 0], head: [18, 0, 0], la: [-18, 0, 8], ra: [-34, 0, -6], lf: [-24, 0, 0], rf: [-30, 0, 0] },
  peer:   { torso: [32, 0, 0], head: [14, 0, 0], la: [-10, 0, 8], ra: [-60, 0, -2], lf: [-20, 0, 0], rf: [-26, 0, 0] },
  turn:   { torso: [8, 0, 0], head: [-8, 70, 0], la: [-6, 0, 8], ra: [-6, 0, -8], lf: [-14, 0, 0], rf: [-14, 0, 0] },
  reach:  { torso: [14, 0, 0], head: [10, 0, 0], la: [-10, 0, 10], ra: [-112, 0, -4], lf: [-6, 0, 0], rf: [-18, 0, 0] },
};
const _e = new THREE.Euler(), _qq = new THREE.Quaternion();
function counterPose(a, b = a, k = 0, t = 0, extra = {}) {
  const A = CP[a], B = CP[b], mix = (x = [0, 0, 0], y = [0, 0, 0]) => x.map((v, i) => lerp(v, y[i], k));
  for (const part of ['torso', 'head', 'la', 'ra', 'lf', 'rf', 'll', 'rl']) {
    const e = mix(A[part], B[part]); const ex = extra[part] || [0, 0, 0];
    const sway = part === 'torso' ? Math.sin(t * 1.3) * 1.5 : part === 'head' ? Math.sin(t * 0.9 + 1) * 3 : (part === 'la' || part === 'ra') ? Math.sin(t * 1.1 + (part === 'la' ? 0 : 2)) * 3 : 0;
    counter.parts[part].quaternion.copy(counter.rest[part]).multiply(_qq.setFromEuler(_e.set((e[0] + ex[0] + sway) * D2R, (e[1] + ex[1]) * D2R, (e[2] + ex[2]) * D2R, 'YXZ')));
  }
  const tick = Math.floor(t);   // minute hand jumps once a second; hour hand creeps
  counter.handM.rotation.z = -tick * 0.55 - 0.3; counter.handH.rotation.z = -t * 0.12 + 1.2;
  SPECIAL.EyeRed.emissiveIntensity = 6 + Math.sin(t * 5) * 1.0;
  counter.holder.visible = true;
}
function placeCounter(x, z, rotY) { counter.holder.position.set(x, 0, z); counter.holder.rotation.y = rotY; }

// ---------------------------------------------------------------- world
const TOWER_S = 1.5;
const lantern = [], bunting = [];
let countdownText = '2:00:00', countdownRed = false;
const tower = meshGroup(kit.ClockTower); tower.scale.setScalar(TOWER_S); scene.add(tower);
{ const dt = dialTex(false);
  for (let ang = 0; ang < 4; ang++) {
    const a = ang * Math.PI / 2, d = new THREE.Mesh(new THREE.CircleGeometry(3.9, 48), new THREE.MeshStandardMaterial({ map: dt, roughness: 0.6, emissive: new THREE.Color('#fff3cf'), emissiveIntensity: 0 }));
    d.position.set(Math.sin(a) * 5.82, 33.5, Math.cos(a) * 5.82); d.rotation.y = a; tower.add(d); d.name = 'TowerDial'; lantern.push(d);
    for (const [len, w] of [[3.0, 0.22], [2.0, 0.34]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.08), mat('m', '#1A1620')); h.geometry.translate(0, len / 2 - 0.3, 0); h.position.copy(d.position).add(new THREE.Vector3(Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08)); h.rotation.y = a; h.rotation.z = len > 2.5 ? -0.2 : -2.0; tower.add(h); }
  }
}
// countdown board under the front clock
const cdCanvas = document.createElement('canvas'); cdCanvas.width = 1024; cdCanvas.height = 384;
const cdTex = new THREE.CanvasTexture(cdCanvas); cdTex.colorSpace = THREE.SRGBColorSpace;
const cdMat = new THREE.MeshStandardMaterial({ map: cdTex, emissiveMap: cdTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.4, roughness: 0.5 });
const cdBoard = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.2), cdMat); cdBoard.position.set(0, 24.5 * TOWER_S, 4.5 * TOWER_S + 0.06); scene.add(cdBoard);
const cdFrame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.8, 0.3), mat('m', '#1A1620')); cdFrame.position.set(0, 24.5 * TOWER_S, 4.5 * TOWER_S - 0.1); scene.add(cdFrame);
let cdLast = '';
function drawCountdown() {
  const key = countdownText + countdownRed; if (key === cdLast) return; cdLast = key;
  const g = cdCanvas.getContext('2d'); g.fillStyle = '#111018'; g.fillRect(0, 0, 1024, 384);
  g.fillStyle = countdownRed ? '#ff3030' : '#ffb21e'; g.font = `400 ${countdownText.length > 7 ? 250 : 300}px Sign`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(countdownText, 512, 205);
  cdTex.needsUpdate = true;
}
const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
// door glow eyes (teaser)
const doorEyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), SPECIAL.EyeRed); e.scale.set(1, 1.3, 0.4); e.position.set(s * 1.2, 12.5, 7.75); scene.add(e); doorEyes.push(e); }
// shops around the square
const BAKERY = V(-23, 0, 6), SCHOOL = V(23, 0, 6);
const bakery = meshGroup(kit.Shop, { Awning: '#E5533D' }); bakery.position.copy(BAKERY); bakery.rotation.y = Math.PI / 2; scene.add(bakery);
const school = meshGroup(kit.Shop, { Awning: '#3D7BF0', ShopWall: '#D9A090' }); school.position.copy(SCHOOL); school.rotation.y = -Math.PI / 2; scene.add(school);
function signBoard(lines, opts = {}) {
  const grp = meshGroup(kit.Sign);
  const tex = canvasTex(1120, 600, (g, w, h) => {
    g.fillStyle = opts.bg || '#ffffff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = opts.border || '#D7263D'; g.lineWidth = 26; g.strokeRect(22, 22, w - 44, h - 44);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, size, col, y]) => { g.fillStyle = col; g.font = `400 ${size}px Sign`; g.fillText(txt, w / 2, y); });
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.75), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.position.set(0, 4.2, 0.135); grp.add(face); scene.add(grp); return grp;
}
function wallSign(text, col, pos, rotY) {
  const tex = canvasTex(1024, 220, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '400 150px Sign'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(9, 1.9, 0.3), [mat('m', '#ffffff'), mat('m', '#ffffff'), mat('m', '#ffffff'), mat('m', '#ffffff'), new THREE.MeshStandardMaterial({ map: tex }), mat('m', '#ffffff')]);
  m.position.copy(pos); m.rotation.y = rotY; scene.add(m);
}
wallSign('BAKERY', '#C0392B', V(BAKERY.x + 5.35, 8.0, BAKERY.z), Math.PI / 2);
wallSign('SCHOOL', '#2F5D8A', V(SCHOOL.x - 5.35, 8.0, SCHOOL.z), -Math.PI / 2);
const hideSign = signBoard([['HIDE DAY', 170, '#D7263D', 210], ['YOU TURN 18? YOU HIDE.', 64, '#2b2b2b', 420]], { border: '#2b2b2b' });
hideSign.position.set(-9, 0, 20); hideSign.rotation.y = 0.35; hideSign.scale.setScalar(1.25);
// Bo's hiding spot: big box beside the school with trash cans
const BOX = V(13.5, 0.04, 12.5);
const cardbox = meshGroup(kit.CardBox); cardbox.position.copy(BOX); cardbox.rotation.y = -0.3; cardbox.scale.setScalar(1.5); scene.add(cardbox);
scatter(kit.TrashCan, [{ pos: V(16.6, 0.04, 15.4), rotY: 0.4 }, { pos: V(16.9, 0.04, 9.8), rotY: 1.2 }]);
{
  const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#62b847'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#58ab3f', '#6cc24f', '#5fb444', '#72c957'], 3); }, [140, 140]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#c6bdad', '#d6cebf', '#c1b8a8'], 2); g.fillStyle = '#bfb6a6'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w / 2, h / 2, w / 2, 5); }, [24, 24]);
  const pave = new THREE.Mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 })); pave.rotation.x = -Math.PI / 2; pave.position.y = 0.04; pave.receiveShadow = true; scene.add(pave);
  const WALLS = ['#A8D5C2', '#F4DFA0', '#C9B8E8', '#A9CBEF', '#F4B9B2', '#CFE3A8', '#F2CFA0', '#E8E8E0', '#B7D8E8'];
  const ROOFS = ['#56606E', '#8A4A3A', '#4A4F5C', '#6E5A4C', '#3F5A73', '#A35A44'];
  const DOORS = ['#B5533C', '#2F5D8A', '#3F7A4F', '#7A3F7A', '#C9A227', '#FFFFFF'];
  const hA = [], hB = [], trees = [], lamps = [], pines = [];
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2 + 0.1, r = 46, p = V(Math.sin(a) * r, 0, Math.cos(a) * r);
    (i % 2 ? hA : hB).push({ pos: p, rotY: a + Math.PI, colors: { Wall: pick(WALLS), Roof: pick(ROOFS), Door: pick(DOORS) } });
    const a2 = a + Math.PI / 18; trees.push({ pos: V(Math.sin(a2) * 38, 0, Math.cos(a2) * 38), rotY: range(0, 6), scale: range(1.0, 1.35) });
    lamps.push({ pos: V(Math.sin(a2) * 33, 0.04, Math.cos(a2) * 33), rotY: a2 });
  }
  for (let i = 0; i < 300; i++) { const a = range(0, 6.283), r = range(64, 170); pines.push({ pos: V(Math.sin(a) * r, 0, Math.cos(a) * r), rotY: range(0, 6), scale: range(1.6, 3.0) }); }
  scatter(kit.House_A, hA); scatter(kit.House_B, hB); scatter(kit.Tree, trees); scatter(kit.Lamp, lamps); scatter(kit.Pine, pines);
  const clouds = []; for (let i = 0; i < 18; i++) clouds.push({ pos: V(range(-200, 200), range(70, 110), range(-280, 200)), rotY: range(-0.3, 0.3), scale: range(3, 6) });
  scatter(kit.Cloud, clouds, { cast: false, receive: false });
  for (const [x, z, r] of [[-80, -260, 90], [80, -280, 110], [0, -320, 130], [260, 40, 110], [-260, 0, 120]]) { const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), mat('hill', '#5ea94a')); hill.scale.y = 0.35; hill.position.set(x, -4, z); scene.add(hill); }
}
const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff6dc', toneMapped: false })); moon.position.set(-120, 150, -260); scene.add(moon);

// ---- Milo's room (interior set far away at R0)
const R0 = V(-220, 0, 0);
const room = new THREE.Group(); room.position.copy(R0); scene.add(room);
const winGlass = new THREE.MeshStandardMaterial({ color: '#9fd2ff', emissive: new THREE.Color('#bfe3ff'), emissiveIntensity: 0.9, roughness: 0.2 });
const lampLight = new THREE.PointLight(0xffd59a, 0, 30, 1.4);
const mapTex = canvasTex(768, 512, (g, w, h) => {
  g.fillStyle = '#F3E7C9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9b48a'; g.lineWidth = 3;
  for (let i = 0; i < w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let j = 0; j < h; j += 64) { g.beginPath(); g.moveTo(0, j); g.lineTo(w, j); g.stroke(); }
  g.fillStyle = '#8f8676'; g.fillRect(350, 220, 70, 70); g.fillStyle = '#2b2b2b'; g.font = '400 30px Sign'; g.fillText('TOWER', 340, 210);
  g.fillStyle = '#C0392B'; g.fillRect(90, 230, 110, 60); g.fillStyle = '#2F5D8A'; g.fillRect(580, 230, 110, 60);
  g.fillStyle = '#2b2b2b'; g.fillText('BAKERY', 80, 220); g.fillText('SCHOOL', 570, 220);
  g.strokeStyle = '#D7263D'; g.lineWidth = 8; for (const [x, y] of [[140, 120], [620, 380], [300, 420], [520, 110]]) { g.beginPath(); g.moveTo(x - 18, y - 18); g.lineTo(x + 18, y + 18); g.moveTo(x + 18, y - 18); g.lineTo(x - 18, y + 18); g.stroke(); }
  g.setLineDash([12, 10]); g.lineWidth = 5; g.beginPath(); g.moveTo(140, 120); g.bezierCurveTo(300, 60, 420, 140, 520, 110); g.stroke();
});
{
  const floorT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#B98A5A'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? '#AE7F50' : '#C29463'; g.fillRect(0, y, w, 30); } }, [4, 4]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.05; floor.receiveShadow = true; room.add(floor);
  const wallM = mat('room', '#9FB8D9'), trimM = mat('room', '#FFFFFF');
  const back = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 0.5), wallM); back.position.set(0, 7, -11); back.receiveShadow = true; room.add(back);
  // left wall with a window hole (built from 4 pieces)
  for (const [w, h, y, z] of [[22, 4.5, 2.25, 0], [22, 4.0, 12, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, h, w), wallM); m.position.set(-11, y, z); room.add(m); }
  for (const [w, z] of [[8.5, -6.75], [8.5, 6.75]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, w), wallM); m.position.set(-11, 7.25, z); room.add(m); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(5, 5.5), winGlass); glass.position.set(-11.3, 7.25, 0); glass.rotation.y = Math.PI / 2; room.add(glass); glass.name = 'RoomWindow';
  for (const [w, h, y, z] of [[5.6, 0.35, 10.0, 0], [5.6, 0.35, 4.5, 0], [0.35, 5.8, 7.25, -2.7], [0.35, 5.8, 7.25, 2.7], [0.25, 5.5, 7.25, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, w), trimM); m.position.set(-10.7, y, z); room.add(m); }
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 22), mat('room', '#EEF1F6')); ceil.position.set(0, 14, 0); room.add(ceil);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.5, 14, 22), wallM); right.position.set(11, 7, 0); room.add(right);
  const posterT = canvasTex(256, 360, (g) => { g.fillStyle = '#222a44'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#ffcf3a'; g.font = '400 54px Sign'; g.textAlign = 'center'; g.fillText('SPACE', 128, 120); g.fillText('CAMP', 128, 185); g.beginPath(); g.arc(128, 270, 50, 0, 7); g.fill(); });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), new THREE.MeshStandardMaterial({ map: posterT })); poster.position.set(-6, 8, -10.7); room.add(poster);
  const bed = meshGroup(kit.Bed); bed.position.set(6.5, 0.05, -5.5); room.add(bed);
  const desk = meshGroup(kit.Desk); desk.position.set(-4, 0.05, -8.6); room.add(desk);
  const chair = meshGroup(kit.Chair); chair.position.set(-4, 0.05, -5.8); chair.rotation.y = Math.PI; room.add(chair);
  const lampM = meshGroup(kit.DeskLamp); lampM.position.set(-6.6, 3.15, -9.3); room.add(lampM);
  lampLight.position.set(-6.6, 5.2, -8.6); room.add(lampLight);
  const mapP = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.9 })); mapP.rotation.x = -Math.PI / 2; mapP.position.set(-3.6, 3.27, -8.5); mapP.rotation.z = 0.08; room.add(mapP);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4, 32), mat('room', '#D96A6A')); rug.rotation.x = -Math.PI / 2; rug.position.set(1, 0.07, 1); room.add(rug);
  const roomBox = meshGroup(kit.CardBox); roomBox.position.set(3.2, 0.05, 3.4); roomBox.rotation.y = 0.2; roomBox.scale.setScalar(1.5); room.add(roomBox); room.userData.box = roomBox;
}
const windowEyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), SPECIAL.EyeRed); e.scale.set(1, 1.3, 0.4); e.position.copy(R0).add(V(-13.5 + 0, 7.6, s * 0.75)); scene.add(e); windowEyes.push(e); }
const windowFace = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), new THREE.MeshStandardMaterial({ map: dialTex(true), roughness: 0.7, emissive: new THREE.Color('#2a1010'), emissiveIntensity: 0.3 }));
windowFace.position.copy(R0).add(V(-13.7, 7.3, 0)); windowFace.rotation.y = Math.PI / 2; scene.add(windowFace);

// ---- inside the box (tiny dim set)
const B0 = V(220, 0, 0);
const boxInside = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.6, 4.6), new THREE.MeshStandardMaterial({ color: '#A8783F', roughness: 1, side: THREE.BackSide }));
boxInside.position.copy(B0).add(V(0, 2.8, 0)); scene.add(boxInside);
const slit = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.12), new THREE.MeshBasicMaterial({ color: '#d8c49a' })); slit.position.copy(B0).add(V(0, 5.3, 2.28)); slit.rotation.y = Math.PI; scene.add(slit);
const boxLight = new THREE.PointLight(0xffd9a0, 0, 12, 1.5); boxLight.position.copy(B0).add(V(0, 5.0, 1.6)); scene.add(boxLight);
const boxShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5.4), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0 }));
boxShadow.position.copy(B0).add(V(1.4, 2.8, -2.28)); scene.add(boxShadow);

// ---- pick screen studio
const P0 = V(0, 0, 420);
const studio = new THREE.Group(); studio.position.copy(P0); scene.add(studio);
{ const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), mat('studio', '#2A2046')); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; floor.receiveShadow = true; studio.add(floor);
  for (const [x, col] of [[-5.4, '#3D7BF0'], [0, '#E5333D'], [5.4, '#F2C230']]) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 1.2, 32), mat('studio', '#EDEAF5')); ped.position.set(x, 0.6, 0); ped.castShadow = ped.receiveShadow = true; studio.add(ped);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.25, 32), new THREE.MeshStandardMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 1.2 })); ring.position.set(x, 1.15, 0); studio.add(ring);
  }
}
{ const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: '#241a44', side: THREE.BackSide })); dome.position.copy(P0); scene.add(dome); }
const studioLight = new THREE.SpotLight(0xffffff, 0, 80, 0.7, 0.6, 1); studioLight.position.copy(P0).add(V(0, 26, 14)); studioLight.target.position.copy(P0).add(V(0, 3, 0)); scene.add(studioLight, studioLight.target);

// ---------------------------------------------------------------- light modes
const SKY = {
  day: scene.background,
  sunrise: gradientTex([[0, '#3a6fd0'], [0.5, '#8fb6ec'], [0.78, '#ffc59a'], [1, '#ffe3b8']]),
  dusk: gradientTex([[0, '#2a3f8f'], [0.45, '#7a5fae'], [0.78, '#f29a6b'], [1, '#ffd29a']]),
  night: gradientTex([[0, '#070b1e'], [0.55, '#121a3a'], [0.85, '#1f2b55'], [1, '#2b3966']]),
  studio: gradientTex([[0, '#1a1236'], [1, '#3b2a6b']]),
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
  if (m === 'sunrise') set('sunrise', [0xffd9b8, 140, 500], 0xffd9c0, 0x8a9a66, 1.3, 0xffc890, 3.0, 0.3, 0.8, 0.24, 1.5);
  if (m === 'dusk') set('dusk', [0xe0a088, 120, 460], 0xb9a3e0, 0x5a4a5a, 1.0, 0xffa66a, 2.2, 0.25, 3.0, 0.3, 1.2);
  if (m === 'night') set('night', [0x111a36, 90, 380], 0x5a6aa8, 0x1a1a2a, 0.55, 0x9fb4ff, 0.9, 0.12, 4.0, 0.42, 0.95, 1.05);
  if (m === 'room') set('day', null, 0xfff3e0, 0x8a7a66, 1.4, 0xfff1dc, 1.6, 0.4, 0.6, 0.22, 1.6, 1.0);
  if (m === 'roomNight') set('night', null, 0x4a5a98, 0x1a1a2a, 0.45, 0x9fb4ff, 0.15, 0.1, 4.0, 0.45, 0.95, 1.05);
  if (m === 'box') set('night', null, 0x8a6a4a, 0x2a1a10, 0.35, 0xffffff, 0.0, 0.05, 0.6, 0.4, 1.0, 1.0);
  if (m === 'studio') set('studio', null, 0xe0d8ff, 0x3a3060, 1.35, 0xfff4e6, 2.0, 0.35, 0.6, 0.18, 2.2, 0.92);
  winGlass.transparent = m === 'roomNight'; winGlass.opacity = m === 'roomNight' ? 0.35 : 1; winGlass.color.set(m === 'roomNight' ? '#0d1430' : '#9fd2ff'); winGlass.emissive.set(m === 'roomNight' ? '#0b1230' : '#bfe3ff'); winGlass.emissiveIntensity = m === 'roomNight' ? 0.6 : 0.9;
  lampLight.intensity = m === 'roomNight' ? 40 : m === 'room' ? 5 : 0; boxLight.intensity = m === 'box' ? 3 : 0; studioLight.intensity = m === 'studio' ? 90 : 0;
  moon.visible = m === 'night'; lantern.forEach(l => (l.material.emissiveIntensity = m === 'night' ? 0.25 : 0));
}

// ---------------------------------------------------------------- overlays (pick screen + end card)
const wrapEl = document.getElementById('wrap');
const ov = document.createElement('div'); ov.id = 'ov'; wrapEl.appendChild(ov);
const css = document.createElement('style'); css.textContent = `
#ov{position:absolute;inset:0;pointer-events:none;font-family:Cap,sans-serif;color:#fff}
#ov .t{position:absolute;left:0;right:0;text-align:center;-webkit-text-stroke:calc(12*100vw/1080) #111;paint-order:stroke fill;text-shadow:0 calc(8*100vw/1080) 0 rgba(0,0,0,.45);font-weight:900}
#ov .n{position:absolute;top:73%;width:30%;text-align:center;font:900 calc(64*100vw/1080)/1.05 Cap,sans-serif;-webkit-text-stroke:calc(10*100vw/1080) #111;paint-order:stroke fill}
#ov .n b{display:block;font-size:calc(110*100vw/1080);color:#FFE23B}
#ov .cd{position:absolute;left:50%;top:12.5%;transform:translate(-50%,-50%);width:calc(190*100vw/1080);height:calc(190*100vw/1080);border-radius:50%;background:#E5333D;border:calc(10*100vw/1080) solid #fff;display:flex;align-items:center;justify-content:center;font:900 calc(130*100vw/1080)/1 Cap,sans-serif;box-shadow:0 calc(10*100vw/1080) 0 rgba(0,0,0,.35)}
#ov .rule{position:absolute;left:6%;right:6%;top:87%;text-align:center;font:900 calc(46*100vw/1080)/1.25 Cap,sans-serif;-webkit-text-stroke:calc(8*100vw/1080) #111;paint-order:stroke fill}
#ov .rule span{color:#FFE23B}
#ov .shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,.15),rgba(0,0,0,.75))}
`; document.head.appendChild(css);
function overlay(kind, t) {
  if (kind === 'pick') {
    const n = t < 1.3 ? 2 : t < 2.6 ? 1 : 0, seg = n === 2 ? t : n === 1 ? t - 1.3 : t - 2.6;
    const pop = () => 1 + 0.3 * Math.max(0, 1 - seg / 0.18);
    ov.innerHTML = `<div class="t" style="top:20%;font-size:calc(96*100vw/1080);line-height:1">PICK YOUR<br><span style="color:#FFE23B;font-size:calc(130*100vw/1080)">CHARACTER</span></div>
      <div class="cd" style="transform:translate(-50%,-50%) scale(${pop()})">${n || 'GO'}</div>
      <div class="n" style="left:3%"><b>1</b>MILO</div><div class="n" style="left:35%"><b>2</b>ZARA</div><div class="n" style="left:67%"><b>3</b>BO</div>
      <div class="rule">If yours dies, you have to <span>LIKE</span> ❤️</div>`;
  } else if (kind === 'end') {
    const k = clamp01(t / 0.35), s = lerp(1.3, 1, k);
    ov.innerHTML = `<div class="shade" style="opacity:${k}"></div>
      <div class="t" style="top:30%;font-size:calc(150*100vw/1080);transform:scale(${s});opacity:${k}">PART <span style="color:#FFE23B">2</span></div>
      <div class="t" style="top:44%;font-size:calc(62*100vw/1080);opacity:${clamp01((t - 0.5) / 0.3)}">COMING SOON</div>
      <div class="t" style="top:80%;font-size:calc(58*100vw/1080);line-height:1.2;opacity:${clamp01((t - 1.0) / 0.3)}">Picked <span style="color:#E5333D">ZARA</span>?<br>You know what to do 👍</div>`;
  } else ov.innerHTML = '';
}

// ---------------------------------------------------------------- camera + shots
let focus = V(0, 0, 0), span = 24, subj = [], shake = 0, ovKind = '', capOff = false, blackout = false;
function cam(pos, look, fov = 42) {
  const s = shake ? V(Math.sin(NOW * 53) * shake, Math.sin(NOW * 41 + 1) * shake * 0.7, Math.sin(NOW * 37 + 2) * shake * 0.5) : V(0, 0, 0);
  camera.position.copy(pos).add(s); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look.clone().add(s.multiplyScalar(0.5)));
}
const SHOTS = [];
const S = (t0, fn, md = 'day', meta = {}) => SHOTS.push({ t0, fn, mode: md, meta });
const sm = ease;
const crowdAt = (marks, clip, face, look) => folk.forEach((f, i) => { const m = marks[i]; if (!m) return; place(f, m.x, 0.04, m.z, faceTo(m, look)); pose(f, typeof clip === 'function' ? clip(i) : clip, NOW + i * 0.37, typeof face === 'function' ? face(i) : face); });
const M_SUN = arc(12, 0, 4, 18, 28, -1.0, 1.0, 3.0, [[BOX, 4], [V(-9, 0, 20), 4]]);
const TRIO = { m: V(-4.4, 0.04, 22.4), z: V(0, 0.04, 21.4), b: V(4.4, 0.04, 22.4) };
const RM = p => R0.clone().add(p);

// ===== PICK SCREEN (0 – 2.95) =====
S(0, (lt, t) => {
  const ped = (ch, x, clip, face, ry) => { place(ch, P0.x + x, 1.25, P0.z, ry); pose(ch, clip, t, face); };
  ped(milo, -5.4, 'glasses', 'smirk', 0.2); ped(zara, 0, 'pose2', 'smirk', 0); ped(bo, 5.4, 'pose3', 'scared', -0.2);
  cam(vlerp(P0.clone().add(V(0, 5.6, 21.5)), P0.clone().add(V(0, 5.5, 20.5)), sm(lt / 2.9)), P0.clone().add(V(0, 4.4, 0)), 58);
  focus = P0.clone(); span = 16; ovKind = 'pick'; capOff = true;
}, 'studio', { back: true });

// ===== HOOK =====
S(L.H1 - 0.05, (lt, t) => {
  countdownText = '2:00:00';
  crowdAt(M_SUN, 'lookUp', 'awe', V(0, 30, 0));
  cam(vlerp(V(6, 5, 30), V(5, 7, 27), sm(lt / 1.8)), V(0, 32, 0), 58);
  focus = V(0, 0, 14); span = 34;
}, 'sunrise', { back: true });
S(L.H1 + 1.75, (lt, t) => {
  countdownText = fmt(7200 - Math.floor(lt * 3));
  const b = cdBoard.position; cam(vlerp(b.clone().add(V(2.5, -5.5, 27)), b.clone().add(V(2.0, -5, 24.5)), sm(lt / 1.7)), b.clone().add(V(0, -1.5, 0)), 40);
  focus = V(0, 0, 8); span = 20;
}, 'sunrise');
S(L.H2 - 0.05, (lt, t) => {   // something in the tower door: two red eyes
  doorEyes.forEach(e => (e.visible = true)); SPECIAL.EyeRed.emissiveIntensity = 9 * sm((lt - 0.3) / 0.4);
  cam(vlerp(V(2, 6, 34), V(1.5, 7, 29), sm(lt / 1.6)), V(0, 11, 7), 40); subj = [V(0, 11, 7)];
  focus = V(0, 0, 8); span = 14;
}, 'sunrise');
S(L.H3 - 0.05, (lt, t) => {   // teens hiding: one behind a trash can, one under the awning
  const C = V(12, 4.6, 23.5), a = V(17.5, 0.04, 14.1);
  cardbox.visible = false;
  place(folk[0], a.x, a.y, a.z, faceTo(a, C)); pose(folk[0], 'peekUp', t, 'scared'); folk[0].keep = true;
  cam(vlerp(C, V(12.6, 4.4, 22.2), sm(lt / 2.0)), V(17, 3.6, 14.6), 40);
  focus = V(14, 0, 12); span = 16;
}, 'day');
S(L.H4 - 0.05, (lt, t) => {
  crowdAt(M_SUN, i => (i % 2 ? 'shock' : 'lookUp'), 'scared', V(-9, 0, 20));
  const s = hideSign.position;
  cam(vlerp(s.clone().add(V(3, 4.5, 15)), s.clone().add(V(2.4, 4.8, 12.5)), sm(lt / 1.4)), s.clone().add(V(0, 5.2, 0)), 42); subj = [s.clone().add(V(0, 5, 0))];
  focus = s.clone(); span = 16;
}, 'day');

// ===== SETUP =====
S(L.S1 - 0.1, (lt, t) => {   // the trio on their birthday
  place(milo, TRIO.m.x, TRIO.m.y, TRIO.m.z, 0.35); pose(milo, 'idle', t, 'smile');
  place(zara, TRIO.z.x, TRIO.z.y, TRIO.z.z, 0); pose(zara, 'pose2', t, 'grin');
  place(bo, TRIO.b.x, TRIO.b.y, TRIO.b.z, -0.35); pose(bo, 'pose3', t, 'scared');
  cam(vlerp(V(0.5, 5.4, 38.5), V(0.4, 5.3, 37.2), sm(lt / 2.2)), V(0, 4.4, 22), 58);
  focus = V(0, 0, 22); span = 14; subj = [V(0, 5, 22)];
}, 'sunrise');
S(L.S2 - 0.08, (lt, t) => { place(milo, TRIO.m.x, TRIO.m.y, TRIO.m.z, 0.35); pose(milo, 'pose1', t, 'smirk'); camOn(milo, 'medium', lt, 1.1, { yaw: 15, zoom: 1.25 }); focus = TRIO.m.clone(); span = 12; }, 'sunrise');
S(L.S3 - 0.08, (lt, t) => { place(zara, TRIO.z.x, TRIO.z.y, TRIO.z.z, 0); pose(zara, 'crossed', t, 'smirk'); camOn(zara, 'medium', lt, 1.2, { yaw: 18, low: true, zoom: 1.3 }); focus = TRIO.z.clone(); span = 12; }, 'sunrise');
S(L.S4 - 0.08, (lt, t) => {   // Bo jumps at his own shadow
  place(bo, TRIO.b.x, TRIO.b.y, TRIO.b.z, -0.35); pose(bo, 'jumpScare', lt * 0.8, lt < 0.9 ? 'curious' : 'shock');
  camOn(bo, 'full', lt, 2.0, { yaw: 25, push: 0.95 }); focus = TRIO.b.clone(); span = 12;
}, 'sunrise');
S(L.S5 - 0.1, (lt, t) => {   // the clock tower starts counting
  countdownText = fmt(7200 - Math.floor(lt));
  cam(vlerp(V(-8, 2.5, 34), V(-7, 3, 31), sm(lt / 2.4)), V(0, 34, 0), 56);
  focus = V(0, 0, 14); span = 34;
}, 'sunrise', { back: true });
S(L.S6 - 0.08, (lt, t) => {
  countdownText = fmt(7199 - Math.floor(lt * 2)); shake = 0;
  const b = cdBoard.position; cam(vlerp(b.clone().add(V(0, -3.5, 26)), b.clone().add(V(0, -3.2, 24)), sm(lt / 1.0)), b.clone().add(V(0, -1.2, 0)), 40);
  focus = V(0, 0, 8); span = 18;
}, 'sunrise');

// ===== PREPARATION (Milo's room) =====
S(L.R1 - 0.1, (lt, t) => {
  place(milo, RM(V(-3.6, 0.05, -5.6)).x, 0.05, RM(V(-3.6, 0, -5.6)).z, Math.PI); pose(milo, 'drawMap', t, 'determined');
  cam(vlerp(RM(V(3.8, 6.6, -4.2)), RM(V(3.0, 6.5, -4.6)), sm(lt / 1.5)), RM(V(-3.6, 4.4, -6.6)), 46);
  focus = RM(V(0, 0, -4)); span = 14;
}, 'room', { back: true });
S(L.R1 + 1.45, (lt, t) => {   // map insert
  place(milo, RM(V(-3.6, 0.05, -5.6)).x, 0.05, RM(V(-3.6, 0, -5.6)).z, Math.PI); pose(milo, 'drawMap', t, 'determined');
  milo.holder.visible = false;
  cam(vlerp(RM(V(-3.6, 9.0, -6.6)), RM(V(-3.6, 8.0, -7.2)), sm(lt / 1.3)), RM(V(-3.6, 3.1, -8.5)), 40);
  focus = RM(V(-3, 0, -8)); span = 10;
}, 'room', { back: true });
S(L.R2 - 0.1, (lt, t) => {
  room.userData.box.visible = false;
  const p = RM(V(-2, 0.05, 2)); place(zara, p.x, p.y, p.z, -0.15); pose(zara, 'flash', t, 'grin'); show(zaraFlash);
  zara.holder.updateMatrixWorld(true); aimBeam(zaraFlash, sm((lt - 0.4) / 0.15));
  cam(vlerp(RM(V(4.5, 6.4, 9.5)), RM(V(4.0, 6.3, 8.6)), sm(lt / 1.4)), p.clone().add(V(-0.6, 5.0, 0)), 52); focus = p.clone(); span = 12;
}, 'room');
S(L.R3 - 0.1, (lt, t) => {
  const b = room.userData.box, p = b.getWorldPosition(new THREE.Vector3()); place(bo, p.x, 0.05, p.z, 0.2); pose(bo, lt < 0.6 ? 'boxPeek' : 'boxThumb', t, lt < 0.6 ? 'curious' : 'proud');
  cam(vlerp(p.clone().add(V(2.0, 6.2, 9.5)), p.clone().add(V(1.6, 6.0, 8.2)), sm(lt / 1.8)), p.clone().add(V(0, 4.2, 0)), 42);
  focus = p.clone(); span = 12;
}, 'room');
S(L.R4 - 0.1, (lt, t) => {   // grandma and the three listeners
  const g = GR.clone(); place(grandma, g.x, g.y, g.z, faceTo(g, RM(V(1.5, 0, -0.5)))); pose(grandma, 'finger', t, 'determined');
  room.userData.box.visible = false;
  const kids = [[milo, V(-1.2, 0, 3.0), 'neutral'], [zara, V(0.5, 0, 0.5), 'curious'], [bo, V(2.2, 0, -2.0), 'scared']];
  for (const [c, o, f] of kids) { const p = RM(o); place(c, p.x, 0.05, p.z, faceTo(p, g)); pose(c, 'idle', t, f); }
  cam(vlerp(RM(V(9.8, 10.5, 9.2)), RM(V(9.2, 10.2, 8.5)), sm(lt / 1.6)), RM(V(-2.2, 3.6, -0.8)), 58);
  focus = RM(V(0, 0, -1)); span = 14;
}, 'room', { back: true });
const GR = RM(V(-6.0, 0.05, -1.8));
S(L.R5 - 0.08, (lt, t) => { place(grandma, GR.x, GR.y, GR.z, 0.9); pose(grandma, 'finger', t, 'determined'); camOn(grandma, 'medium', lt, 1.0, { yaw: 12 }); focus = GR.clone(); span = 10; }, 'room');
S(L.R6 - 0.08, (lt, t) => { place(grandma, GR.x, GR.y, GR.z, 0.9); pose(grandma, 'shush', t, 'breath'); camOn(grandma, 'close', lt, 1.0, { yaw: 38 }); focus = GR.clone(); span = 10; }, 'room');
S(L.R7 - 0.08, (lt, t) => { place(grandma, GR.x, GR.y, GR.z, 0.9); pose(grandma, 'whisper', t, 'scared'); camOn(grandma, 'close', lt, 1.3, { yaw: 0, push: 0.8 }); focus = GR.clone(); span = 10; }, 'room');

// ===== THE HUNT =====
S(L.C1 - 0.1, (lt, t) => { countdownText = '0:00:00'; countdownRed = Math.floor(lt * 6) % 2 === 0;
  const b = cdBoard.position; cam(vlerp(b.clone().add(V(0, -4.5, 32)), b.clone().add(V(0, -4.2, 30)), sm(lt / 0.8)), b.clone().add(V(0, -1.5, 0)), 40); focus = V(0, 0, 8); span = 18;
}, 'day');
const CT = V(0, 0, 13);
S(L.C2 - 0.1, (lt, t) => {   // the Counter stands before the tower door
  countdownText = '0:00:00'; countdownRed = true;
  placeCounter(CT.x, CT.z, 0); counterPose('idle', 'idle', 0, t);
  shake = 0.08 * (1 - sm(lt / 0.5));
  cam(vlerp(V(3, 1.4, 37), V(2.5, 1.6, 34), sm(lt / 2.1)), V(0, 16, 13), 56);
  focus = V(0, 0, 16); span = 26;
}, 'day', { back: true });
S(L.C3 - 0.05, (lt, t) => {   // clock-face close: tick, tock
  placeCounter(CT.x, CT.z, 0); counterPose('idle', 'idle', 0, t, { head: [0, 0, Math.sin(lt * 6) * 6] });
  counter.holder.updateMatrixWorld(true); const f = counter.face.getWorldPosition(new THREE.Vector3());
  cam(vlerp(f.clone().add(V(0.4, -1.5, 13)), f.clone().add(V(0.3, -1.2, 11)), sm(lt / 1.0)), f.clone(), 40);
  focus = CT.clone(); span = 20;
}, 'day');
S(L.C4 - 0.1, (lt, t) => {   // checks the bakery
  const p = V(-9.0, 0, 6.5); placeCounter(p.x, p.z, -Math.PI / 2); counterPose('idle', 'peer', sm(lt / 0.6), t);
  cam(vlerp(V(-4, 9, 33), V(-5, 9.5, 31), sm(lt / 1.7)), V(-12, 13, 6), 58);
  focus = V(-12, 0, 8); span = 24;
}, 'day', { back: true });
S(L.C5 - 0.1, (lt, t) => {   // checks the school
  const p = V(9.0, 0, 3.0); placeCounter(p.x, p.z, Math.PI / 2); counterPose('idle', 'peer', sm(lt / 0.6), t);
  cam(vlerp(V(4, 9, 31), V(5, 9.5, 29), sm(lt / 1.5)), V(12, 13, 4), 58);
  focus = V(12, 0, 6); span = 24;
}, 'day', { back: true });
const CBX = V(8.2, 0, 8.6);
S(L.C6 - 0.1, (lt, t) => {   // stops next to the box (low angle from behind the trash cans)
  placeCounter(CBX.x, CBX.z, faceTo(CBX, BOX) + 0.3); counterPose('idle', 'search', sm((lt - 0.8) / 0.8), t);
  cam(vlerp(V(25, 4, 30), V(24, 4.5, 28.5), sm(lt / 2.4)), V(10.5, 10, 10), 60);
  focus = V(12, 0, 12); span = 20;
}, 'day', { back: true });
S(L.C7 - 0.08, (lt, t) => {   // inside the box: Bo holds his breath, a long shadow passes the slit
  place(bo, B0.x, 0.04, B0.z, 0); pose(bo, 'boxHide', t, 'breath');
  boxShadow.material.opacity = 0.55 * Math.sin(clamp01(lt / 1.0) * Math.PI);
  bo.holder.updateMatrixWorld(true); const hp = bo.head.getWorldPosition(new THREE.Vector3()).add(V(0, 0.7, 0));
  cam(vlerp(hp.clone().add(V(0.6, 0.35, 1.75)), hp.clone().add(V(0.5, 0.3, 1.6)), sm(lt / 1.0)), hp.clone().add(V(0, 0.05, 0)), 72);
  focus = B0.clone(); span = 6;
}, 'box');
const ZR = V(BAKERY.x + 3.2, 9.25, BAKERY.z - 0.5);   // Zara on the bakery roof, near the front parapet
S(L.C8 - 0.1, (lt, t) => {
  place(zara, ZR.x, ZR.y, ZR.z, Math.PI / 2 + 0.35); pose(zara, lt < 1.5 ? 'peekUp' : 'idle', t, lt < 1.5 ? 'scared' : 'determined');
  camOn(zara, 'full', lt, 3.2, { yaw: 20 }); focus = ZR.clone().setY(0); span = 14;
}, 'day');
S(L.C9 - 0.08, (lt, t) => {
  place(zara, ZR.x, ZR.y, ZR.z, Math.PI / 2 + 0.35); pose(zara, 'yellWave', t, 'yell');
  camOn(zara, 'full', lt, 1.0, { yaw: -15, low: true }); focus = ZR.clone().setY(0); span = 14;
}, 'day');
S(L.C10 - 0.1, (lt, t) => {   // the Counter turns; Bo peeks out, safe
  placeCounter(CBX.x, CBX.z, faceTo(CBX, BOX) + 0.3);
  if (lt < 0.85) { counterPose('turn', 'turn', 0, t); counter.holder.updateMatrixWorld(true); const f = counter.face.getWorldPosition(new THREE.Vector3());
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(counter.face.getWorldQuaternion(new THREE.Quaternion())); n.y = 0; n.normalize();
    cam(f.clone().addScaledVector(n, 14).add(V(0, -4, 0)), f, 44); focus = CBX.clone(); span = 22; }
  else { counterPose('turn', 'turn', 0, t); const p = BOX.clone(); place(bo, p.x, 0.04, p.z, -0.3 + 0.6); pose(bo, 'boxPeek', t, 'empty');
    cam(vlerp(p.clone().add(V(5.0, 5.6, 8.0)), p.clone().add(V(4.4, 5.4, 7.0)), sm((lt - 0.85) / 1.0)), p.clone().add(V(0, 4.4, 0)), 42); focus = p.clone(); span = 12; }
}, 'day');
S(L.C11 - 0.1, (lt, t) => {   // Zara wasn't. The clock face rises over the parapet; cut to black
  place(zara, ZR.x, ZR.y, ZR.z, -Math.PI / 2 + 0.2); pose(zara, 'recoil', t, 'shock');
  const cp = V(BAKERY.x + 10.5, 0, BAKERY.z - 0.5); placeCounter(cp.x, cp.z, -Math.PI / 2); counterPose('reach', 'reach', 0, t);
  counter.holder.position.y = -7 + 7 * sm(lt / 0.6);
  cam(vlerp(V(ZR.x - 7.5, ZR.y + 3.2, ZR.z + 1.5), V(ZR.x - 6.6, ZR.y + 3.4, ZR.z + 1.3), sm(lt / 0.7)), V(ZR.x + 2.5, ZR.y + 5.6, ZR.z - 0.2), 58);
  blackout = lt > 0.75; focus = ZR.clone().setY(0); span = 18;
}, 'day', { back: true });

// ===== AFTERMATH + CLIFFHANGER =====
S(L.D1 - 0.15, (lt, t) => {   // the flashlight on the roof, still on (dusk)
  const fp = V(ZR.x - 0.5, ZR.y + 0.35, ZR.z + 1.2);
  const fl = zaraFlash; zara.holder.visible = false; scene.attach(fl); fl.visible = true; fl.scale.setScalar(1.2);
  fl.position.copy(fp); fl.rotation.set(Math.PI / 2, 0, -0.9 + Math.sin(lt * 2.2) * 0.12 * Math.exp(-lt));
  fl.updateMatrixWorld(true); aimBeam(fl, 1, 7);
  cam(vlerp(fp.clone().add(V(-2.6, 4.2, 3.2)), fp.clone().add(V(-2.2, 3.7, 2.7)), sm(lt / 1.4)), fp.clone().add(V(0.5, 0, -0.5)), 46);
  focus = fp.clone().setY(0); span = 10;
}, 'dusk');
S(L.D1 + 1.35, (lt, t) => {   // Milo and Bo, heads down
  const m = V(ZR.x - 2.0, ZR.y, ZR.z + 3.2), b = V(ZR.x + 1.6, ZR.y, ZR.z + 3.2);
  place(milo, m.x, m.y, m.z, Math.PI * 0.9); pose(milo, 'sadLook', t, 'sad'); place(bo, b.x, b.y, b.z, -Math.PI * 0.9); pose(bo, 'sadLook', t, 'sad');
  cam(vlerp(V(ZR.x, ZR.y + 6.2, ZR.z - 9.0), V(ZR.x, ZR.y + 6.0, ZR.z - 8.0), sm(lt / 1.2)), V(ZR.x, ZR.y + 4.2, ZR.z + 2.8), 46);
  focus = ZR.clone().setY(0); span = 12;
}, 'dusk');
S(L.D2 - 0.1, (lt, t) => {   // night: twelve hours left
  countdownText = fmt(12 * 3600 - Math.floor(lt)); countdownRed = false;
  cam(vlerp(V(-12, 4, 36), V(-9, 6, 32), sm(lt / 2.1)), V(0, 30, 0), 56);
  focus = V(0, 0, 14); span = 34;
}, 'night', { back: true });
const MP = RM(V(2.5, 0.05, -2.5));
S(L.D3 - 0.1, (lt, t) => {   // phone buzz in the dark room
  place(milo, MP.x, MP.y, MP.z, -0.6); pose(milo, 'phone', t, lt < 0.6 ? 'neutral' : 'curious'); show(miloPhone);
  cam(vlerp(RM(V(-0.5, 6.8, 8.5)), RM(V(-0.2, 6.7, 7.5)), sm(lt / 1.8)), MP.clone().add(V(0, 4.4, 0)), 44); focus = MP.clone(); span = 12;
}, 'roomNight');
// phone screen insert
const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.7), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
scene.add(phoneScreen);
const phoneCanvas = document.createElement('canvas'); phoneCanvas.width = 410; phoneCanvas.height = 850;
const phoneTex = new THREE.CanvasTexture(phoneCanvas); phoneTex.colorSpace = THREE.SRGBColorSpace; phoneScreen.material.map = phoneTex;
let phoneKey = '';
function drawPhone(stage) {
  if (phoneKey === stage) return; phoneKey = stage; const g = phoneCanvas.getContext('2d');
  g.fillStyle = '#0d0f18'; g.fillRect(0, 0, 410, 850); g.fillStyle = '#9aa3c0'; g.font = '400 44px Sign'; g.textAlign = 'center'; g.fillText('11:58 PM', 205, 90);
  g.fillStyle = '#1e2233'; g.fillRect(20, 140, 370, 120); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = '400 40px Sign'; g.fillText('ZARA', 110, 190); g.fillStyle = '#9aa3c0'; g.font = '400 28px Sign'; g.fillText('1 new message', 110, 232);
  g.fillStyle = '#E5333D'; g.beginPath(); g.arc(62, 200, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '400 36px Sign'; g.textAlign = 'center'; g.fillText('Z', 62, 213);
  if (stage === 'msg') { g.fillStyle = '#2E7BF6'; const x = 30, y = 330, w = 350, h = 170; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); g.fillStyle = '#fff'; g.font = '400 46px Sign'; g.textAlign = 'left'; g.fillText("I'm outside.", 56, 400); g.fillText('Let me in.', 56, 462); }
  phoneTex.needsUpdate = true;
}
S(L.D3 + 1.75, (lt, t) => {
  place(milo, MP.x, MP.y, MP.z, -0.6); pose(milo, 'phone', t, 'curious'); show(miloPhone); milo.holder.updateMatrixWorld(true);
  drawPhone('notif'); phoneScreen.visible = true;
  const ph = miloPhone; ph.updateMatrixWorld(true); const c = ph.localToWorld(new THREE.Vector3(0, 0.6, -0.08)), n = ph.localToWorld(new THREE.Vector3(0, 0.6, -1)).sub(c).normalize();
  phoneScreen.position.copy(c); phoneScreen.lookAt(c.clone().add(n));
  cam(vlerp(c.clone().addScaledVector(n, 3.2), c.clone().addScaledVector(n, 2.6), sm(lt / 1.4)), c, 40);
  focus = MP.clone(); span = 8;
}, 'roomNight');
S(L.D4 - 0.1, (lt, t) => {
  place(milo, MP.x, MP.y, MP.z, -0.6); pose(milo, 'phone', t, 'scared'); show(miloPhone); milo.holder.updateMatrixWorld(true);
  drawPhone('msg'); phoneScreen.visible = true;
  const ph = miloPhone; ph.updateMatrixWorld(true); const c = ph.localToWorld(new THREE.Vector3(0, 0.6, -0.08)), n = ph.localToWorld(new THREE.Vector3(0, 0.6, -1)).sub(c).normalize();
  phoneScreen.position.copy(c); phoneScreen.lookAt(c.clone().add(n));
  cam(vlerp(c.clone().addScaledVector(n, 2.4), c.clone().addScaledVector(n, 2.0), sm(lt / 1.0)), c, 40);
  focus = MP.clone(); span = 8;
}, 'roomNight');
S(L.D4 + 1.1, (lt, t) => {   // the window: two red eyes and a clock face outside
  place(milo, MP.x, MP.y, MP.z, -Math.PI / 2 - 0.3); pose(milo, 'recoil', t, 'shock');
  const k = sm((lt - 0.35) / 0.5); windowEyes.forEach(e => { e.visible = true; e.scale.set(k, 1.3 * k, 0.4 * k); }); windowFace.visible = k > 0.01; windowFace.material.opacity = 1;
  cam(vlerp(RM(V(8.5, 6.8, 6.0)), RM(V(7.8, 6.9, 5.2)), sm(lt / 2.2)), RM(V(-3.0, 5.6, -1.4)), 56);
  focus = RM(V(-4, 0, 0)); span = 14; capOff = lt > 1.2; ovKind = NOW >= L.E1 - 0.2 ? 'end' : '';
}, 'roomNight', { back: true });

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
const blackEl = document.createElement('div'); blackEl.style.cssText = 'position:absolute;inset:0;background:#000;display:none'; wrapEl.insertBefore(blackEl, document.getElementById('cap'));
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; c.props.forEach(p => (p.visible = false)); });
  if (zaraFlash.parent !== zara.rArm) { zara.rArm.add(zaraFlash); zaraFlash.position.copy(HAND); zaraFlash.rotation.set(Math.PI, 0, 0); }
  counter.holder.visible = false; counter.holder.position.y = 0; doorEyes.forEach(e => (e.visible = false)); windowEyes.forEach(e => (e.visible = false)); windowFace.visible = false;
  phoneScreen.visible = false; beam.intensity = 0; beamCone.visible = false; boxShadow.material.opacity = 0;
  folk.forEach(f => (f.keep = false));
  shake = 0; subj = []; ovKind = ''; capOff = false; blackout = false; countdownRed = false;
  room.userData.box.visible = sh.mode !== 'roomNight'; cardbox.visible = true;
  applyMode(sh.mode);
  sh.fn(lt, t);
  drawCountdown();
  const cp = camera.position;
  bunting.forEach(b => (b.visible = b.position.distanceTo(cp) > 9));
  folk.forEach(f => {
    if (!f.holder.visible || f.keep) return;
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
  composer.render();
  blackEl.style.display = blackout ? 'block' : 'none';
  overlay(ovKind, ovKind === 'end' ? t - (L.E1 - 0.2) : t);
  let wi = -1; WORDS.forEach((w, i) => { if (t >= w.t) wi = i; });
  const capEl = document.getElementById('cap');
  const lastEnd = TIMING.lines.reduce((a, l) => (l.start <= t ? l.end : a), 0);
  if (capOff || wi < 0 || t > lastEnd + 0.35) { capEl.textContent = ''; }
  else { const w = WORDS[wi], k = clamp01((t - w.t) / 0.09); capEl.textContent = w.w; capEl.className = w.hot ? 'hot' : ''; capEl.style.fontSize = w.hot ? 'calc(150 * 100vw / 1080)' : '';
    capEl.style.transform = `translate(-50%,-50%) scale(${lerp(1.28, 1, k)})`; }
}
