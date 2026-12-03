// ================================================================ TICK TOWN — 90 s film
const L = Object.fromEntries(TIMING.lines.map(l => [l.id, l.start]));
const shake = (t, a) => V(Math.sin(t * 0.9) * a * 0.35, Math.sin(t * 0.7 + 1) * a * 0.25, 0);   // steady: slow float only
let focus = V(0, 0, 0), span = 24;
function cam(pos, look, fov = 42, sh = 0.02, t = 0) { camera.position.copy(pos).add(shake(t, sh)); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look); }
const sm = x => ease(x);

// ---------------- cast for this film
mayor.rArm.remove(net);                                        // Mayor Gus has no net in this story
const pip = makeChar({ skin: '#F2C9A8', shirt: '#E5533D', sleeves: true, pants: '#2B3A67', shoes: '#F4F4F4', hair: 'Spiky', hairColor: '#C8642A', face: 'smile', scale: 0.9 });
const baker = makeChar({ skin: '#D9A066', shirt: '#FFFFFF', sleeves: true, pants: '#3B3B44', hair: 'ChefHat', hairColor: '#FFFFFF', band: '#FFFFFF', face: 'smile' });
const keyGroup = (() => { const g = new THREE.Group();
  for (const [slot, geo] of Object.entries(kit.GoldKey)) { const m = new THREE.Mesh(geo, slot === 'Gold' ? mat('k', '#F2C230', { metalness: 0.75, roughness: 0.22, emissive: new THREE.Color('#5a3d00'), emissiveIntensity: 0.4 }) : mat('k', '#5b4a1e')); m.castShadow = true; g.add(m); }
  scene.add(g); return g; })();
function keyAt(parent, pos, rot = [0, 0, 0], s = 1) { parent.add(keyGroup); keyGroup.position.copy(pos); keyGroup.rotation.set(...rot); keyGroup.scale.setScalar(s); keyGroup.visible = true; }

// ---------------- freeze effect: ice-tint a character's materials
const ICE = new THREE.Color('#bfe6ff');
function setFrozen(ch, k) {
  if (!ch.meshes) { ch.meshes = []; ch.root.traverse(m => { if (m.isMesh && m !== ch.face) ch.meshes.push({ m, orig: m.material }); }); }
  if (k <= 0.001) { if (ch.iced) { ch.meshes.forEach(e => (e.m.material = e.orig)); ch.iced = false; } return; }
  ch.meshes.forEach(e => {
    if (!e.ice) e.ice = e.orig.clone();
    e.ice.color.copy(e.orig.color).lerp(ICE, 0.72 * k); e.ice.emissive = new THREE.Color('#6fb8ff'); e.ice.emissiveIntensity = 0.22 * k;
    e.ice.roughness = lerp(0.72, 0.18, k); e.ice.metalness = 0.1 * k; e.m.material = e.ice;
  });
  ch.iced = true;
}
// slow-down: walking that decelerates to a stop at `stop` seconds
const slowT = (lt, stop) => (lt >= stop ? stop / 2 : lt - lt * lt / (2 * stop));

// ---------------- clocks: hours as decimal (23.983 = 11:59)
const wallClock = (() => {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5, emissive: new THREE.Color('#fff0c8'), emissiveIntensity: 0.35 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 16, 64), mat('k', '#C99A2E', { metalness: 0.7, roughness: 0.3 }));
  const mk = (len, w) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.08), mat('c', '#1f1f24')); h.geometry.translate(0, len * 0.42, 0); h.position.z = 0.08; g.add(h); return h; };
  const hourH = mk(1.6, 0.22), minH = mk(2.3, 0.14), secH = mk(2.4, 0.05); secH.material = mat('c', '#D7263D');
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), mat('c', '#2b2b2b')); hole.rotation.x = Math.PI / 2; hole.position.set(0, -1.1, 0.06);
  g.add(face, rim, hole); g.position.set(VX, 5.6, -50.2); groups.vault.add(g);
  return { g, hourH, minH, secH, hole };
})();
// gears on the clock-room walls (slowly turning)
const gears = [];
for (const [x, y, z, s, ry] of [[VX - 4.6, 8.8, -50.1, 1.5, 0], [VX + 4.5, 9.6, -50.1, 1.9, 0], [VX + 3.3, 3.2, -50.1, 1.1, 0], [VX - 3.9, 3.6, -50.1, 1.2, 0], [VX - 8.3, 11.5, -40, 1.6, Math.PI / 2], [VX + 8.3, 11.5, -40, 1.6, -Math.PI / 2], [VX - 8.3, 12, -24, 1.3, Math.PI / 2], [VX + 8.3, 12, -24, 1.3, -Math.PI / 2]]) {
  const g = meshGroup(kit.Gear, { Gold: '#C99A2E', Metal: '#4a3f33' }); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const spin = new THREE.Group(); spin.add(g); groups.vault.add(spin); gears.push({ g, dir: gears.length % 2 ? 1 : -1, s });
}
let clockHours = 23.98, tickRate = 1;
function setClocks(h) {
  const mins = (h % 1) * 60, hr12 = h % 12;
  const ma = -(mins / 60) * Math.PI * 2, ha = -(hr12 / 12) * Math.PI * 2, sa = -((mins % 1) * 60 / 60) * Math.PI * 2;
  hands[0].rotation.z = ma; hands[1].rotation.z = ha;
  wallClock.minH.rotation.z = ma; wallClock.hourH.rotation.z = ha; wallClock.secH.rotation.z = Math.round(sa / (Math.PI / 30)) * (Math.PI / 30);
}
const HM = (hh, mm, ss = 0) => hh + mm / 60 + ss / 3600;

// ---------------- jar states (clock room)
let jarFill = () => 1;          // per-jar fill function of jar z (1 = glowing)
const jarState = { fill: z => 1 };

// ---------------- shots
const SHOTS = [];
const S = (t0, mode, fn) => SHOTS.push({ t0, mode, fn });
const runZ = (t0, t, v = 11, z0 = 0) => z0 + v * (t - t0);

// 1. HOOK — night plaza, everyone freezes (flash-forward), push in to the clock at 11:59
S(0, 'night', (lt, t) => {
  setClocks(HM(23, 59, 0) + lt / 3600);
  const fr = sm((lt - 2.55) / 0.55);
  for (let i = 0; i < 18; i++) { const f = folk[i], a = i * 2.399, r = 5 + (i % 6) * 2.2;
    const x = Math.cos(a) * r * 1.4, z = -122 + Math.sin(a) * r * 0.55, dir = i % 2 ? 0.9 : -0.9;
    const wt = fr > 0 ? 2.55 : lt; place(f, x + dir * 0.9 * wt, 0.05, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    pose(f, 'walk', i * 0.13 + wt, fr > 0.5 ? 'shock' : 'neutral'); setFrozen(f, fr); }
  cam(vlerp(V(5.5, 2.6, -98), V(2.2, 4.2, -108), sm(lt / 4)), vlerp(V(0, 6, -130), V(0, 15, -165), sm(lt / 4)), 46, 0.01, t);
  grade.uniforms.flash.value = fr > 0 && fr < 1 ? 0.18 * Math.sin(fr * Math.PI) : 0;
  focus = V(0, 0, -128); span = 40;
});
// 2. Act 1 — Tick Town, day, crane down the main street toward City Hall
S(L.T02, 'day', (lt, t) => {
  setClocks(HM(10, 10) + lt * 0.002);
  for (let i = 0; i < 10; i++) { const f = folk[i]; const side = i % 2 ? 1 : -1, z = 30 - i * 9 + (side > 0 ? -1 : 1) * lt * 1.6;
    place(f, side * 9.6, 0.3, z, side > 0 ? Math.PI : 0); pose(f, 'walk', t + i * 0.2, 'smile'); }
  cam(vlerp(V(0, 24, 62), V(0, 13, 40), sm(lt / 3.6)), V(0, 6, -100), 48, 0.01, t);
  focus = V(0, 0, 10); span = 55;
});
// 3. "It makes time" — clock tower face, time-lapse spin, low angle
S(L.T02 + 3.6, 'day', (lt, t) => {
  setClocks(HM(10, 10) + lt * 1.3);
  cam(vlerp(V(4, 6, -128), V(3, 7.5, -135), sm(lt / 2.3)), V(0, 17.6, -165), 40, 0.01, t);
  focus = V(0, 0, -150); span = 40;
});
// 4. Mayor Gus winds the clock with the golden key (clock room)
S(L.T03, 'vault', (lt, t) => {
  setClocks(HM(23, 0) + lt * 0.01);
  place(mayor, VX, 0, -47.7, Math.PI); pose(mayor, 'idle', lt, 'smile');
  mayor.rArm.quaternion.setFromEuler(eTmp.set(-128 * D2R, 0, -6 * D2R, 'YXZ'));
  scene.updateMatrixWorld(true);
  keyAt(mayor.rArm, V(0, -2.05, 0.2), [Math.PI / 2 + 0.2, lt * 4.2, 0], 0.9);
  addRot(mayor.head, 0, 62 * sm((lt - 0.8) / 0.5), 0);
  cam(vlerp(V(VX - 6.6, 4.4, -45.6), V(VX - 6.0, 4.5, -46.2), sm(lt / 3.6)), V(VX - 0.2, 4.9, -48.9), 46, 0.01, t);
});
// 5. Pip, late for everything — day street, sprinting
S(L.T04, 'day', (lt, t) => {
  setClocks(HM(8, 5));
  const z = runZ(0, lt, 10, -2);
  place(pip, 9.4, 0.3, z, 0); pose(pip, 'run', t, lt < 2 ? 'shock' : 'smile');
  for (let i = 0; i < 3; i++) { const f = folk[10 + i]; place(f, -9.5, 0.3, z + 8 - i * 6, Math.PI); pose(f, 'walk', t + i, 'neutral'); }
  cam(V(6.6, 2.2, z + 9.5), V(8.8, 4.2, z), 40, 0.02, t);
  focus = V(9, 0, z); span = 22;
});
// 6. The key is gone — clock room at night, Mayor horrified, clock slowing
S(L.T05, 'vault', (lt, t) => {
  setClocks(HM(23, 54) + lt * 0.0008);
  place(mayor, VX + 0.6, 0, -46.6, faceTo(V(VX + 0.6, 0, -46.6), V(VX - 3.6, 0, -40.4)) + 0.15); pose(mayor, 'cover', lt, lt < 0.6 ? 'curious' : 'shock');
  cam(vlerp(V(VX - 4.0, 4.5, -39.8), V(VX - 3.3, 4.5, -41.0), sm(lt / 4)), V(VX + 0.5, 4.3, -47), 42, 0.01, t);
});
// 7. Townsfolk slowing to a stop on the night street
S(L.T06, 'night', (lt, t) => {
  setClocks(HM(23, 59));
  for (let i = 0; i < 8; i++) { const f = folk[i + 4]; const side = i % 2 ? 1 : -1, z0 = 6 - i * 5.5;
    const tt = slowT(lt, 3.1); place(f, side * (i % 4 < 2 ? 9.5 : 3.5), side > 0 && i % 4 < 2 ? 0.3 : 0.03, z0 + tt * 1.6, 0);
    pose(f, 'walk', tt + i * 0.17, lt > 2.4 ? 'shock' : 'neutral'); setFrozen(f, sm((lt - 1.4) / 1.8) * 0.85); }
  cam(V(1.5, 2.4, 22), V(0, 3.8, -6), 46, 0.01, t);
  focus = V(0, 0, -6); span = 30;
});
// 8. Pip runs — Biscuit has the key (front tracking, dog in front)
function dogRun(t, speed = 1) {
  dog.holder.visible = true;
  dog.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 16 * speed + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7; });
  dog.body.position.y = Math.abs(Math.sin(t * 16 * speed)) * 0.18;
  dog.tail.quaternion.copy(dog.tail0); addRot(dog.tail, 0, 0, Math.sin(t * 24) * 35);
  dog.head.quaternion.copy(dog.head0); addRot(dog.head, Math.sin(t * 16) * 5, 0, 0);
}
S(L.T07, 'night', (lt, t) => {
  setClocks(HM(23, 59, 5));
  const dz = runZ(0, lt, 10.5, 2), pz = dz - 6.5;
  dog.holder.position.set(-1.0, 0.03, dz); dog.holder.rotation.y = 0; dogRun(t);
  keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  place(pip, 1.0, 0.03, pz, 0); pose(pip, 'run', t, 'angry');
  cam(V(2.6, 2.7, dz + 9.8), V(-0.3, 2.5, dz - 3.6), 46, 0.02, t);
  focus = V(0, 0, dz - 3); span = 22;
});
// 9. Biscuit thinks it's a game — side tracking, tail wagging
S(L.T08 + 2.2, 'night', (lt, t) => {
  setClocks(HM(23, 59, 10));
  const dz = runZ(-2.2, lt, 10.5, 2 + 10.5 * (L.T08 + 2.2 - L.T07)), pz = dz - 5.5;
  dog.holder.position.set(-1.0, 0.03, dz); dog.holder.rotation.y = 0; dogRun(t);
  keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  place(pip, 0.6, 0.03, pz, 0); pose(pip, 'run', t, 'scared');
  cam(V(-10.4, 2.7, dz + 0.5), V(0.2, 2.5, dz - 2.9), 46, 0.02, t);
  focus = V(0, 0, dz - 2); span = 24;
});
// 10. Problem two — the key flies into the fountain; Pip fishes it out
const FOUNT = V(0, 0, -128);
S(L.T09, 'night', (lt, t) => {
  setClocks(HM(23, 59, 18));
  const dogZ = lerp(-118, -122.6, sm(lt / 0.6));
  dog.holder.position.set(1.8, 0.03, dogZ); dog.holder.rotation.y = Math.PI + 0.2; dogRun(t, lt < 0.7 ? 1 : 0.15);
  if (lt < 0.45) keyAt(dog.head, V(0.15, 0.42, 1.75), [0, Math.PI / 2, Math.PI / 2], 0.8);
  else if (lt < 1.25) { const k = (lt - 0.45) / 0.8; keyAt(scene, V(lerp(1.6, 0.4, k), 2.2 + Math.sin(k * Math.PI) * 3.2 - k * 1.4, lerp(-124, -128.4, k)), [lt * 9, lt * 6, 0], 0.9); }
  else if (lt < 2.6) { keyGroup.visible = false; }
  else { const k = sm((lt - 2.6) / 0.8); keyAt(scene, V(-0.9, lerp(0.7, 3.4, k), -124.9), [0.4, lt * 2, 0.3], 0.9); }
  puffs.forEach((p, i) => { const k = (lt - 1.25 - i * 0.02) / 0.6; p.visible = k > 0 && k < 1; if (p.visible) { p.position.set(0.4 + (hash(i) - 0.5) * 2.2 * k, 1.0 + Math.sin(k * Math.PI) * (1 + hash(i, 1) * 1.5), -128.4 + (hash(i, 2) - 0.5) * 2 * k); p.scale.setScalar(0.4 + k * 0.6); p.material.color.set('#bfe9ff'); p.material.opacity = 0.85 * (1 - k); } });
  const px = lerp(-6, -1.2, sm((lt - 0.8) / 1.2));
  place(pip, px, 0.05, -122.6, faceTo(V(px, 0, -122.6), FOUNT)); pose(pip, lt < 2.0 ? 'run' : 'reach', lt, lt < 2.6 ? 'scared' : 'smile');
  cam(V(-7.5, 3.4, -113.5), V(-0.5, 2.4, -126), 44, 0.01, t);
  focus = V(0, 0, -126); span = 22;
});
// 11a. Problem three — frozen people everywhere; Pip weaves through them
const FROZEN_POS = Array.from({ length: 16 }, (_, i) => [(hash(i) - 0.5) * 22, -133 - hash(i, 1) * 16]);
function frozenCrowd(k = 1, faceKind = 'shock') {
  FROZEN_POS.forEach(([x, z], i) => { const f = folk[i]; if (Math.abs(x) < 2.2 && z > -150) x += x < 0 ? -2.4 : 2.4;
    place(f, x, 0.05, z, (hash(i, 3) - 0.5) * 3); pose(f, 'walk', hash(i, 4) * 1.0, faceKind); setFrozen(f, k); });
}
S(L.T10, 'night', (lt, t) => {
  setClocks(HM(23, 59, 30));
  frozenCrowd();
  const pz = lerp(-129, -146, lt / 2.7), px = Math.sin(lt * 3.2) * 2.2;
  place(pip, px, 0.05, pz, Math.PI + Math.cos(lt * 3.2) * 0.45); pose(pip, 'run', t, 'scared');
  keyAt(pip.rArm, V(0, -2.0, 0.25), [Math.PI / 2, 0, 0], 0.7);
  cam(V(px * 0.4 + 2.5, 3.6, pz + 8.5), V(px * 0.6, 3.6, pz - 3), 46, 0.02, t);
  focus = V(0, 0, pz - 3); span = 24;
});
// 11b. City Hall is locked tight
S(L.T10 + 2.7, 'night', (lt, t) => {
  setClocks(HM(23, 59, 34));
  frozenCrowd();
  place(pip, 0.2, 1.2, -158.3, Math.PI); pose(pip, lt < 0.4 ? 'run' : 'reach', lt, lt < 1.2 ? 'angry' : 'scared');
  addRot(pip.torso, 0, Math.sin(lt * 18) * 3 * sm((lt - 0.5) / 0.3), 0);
  cam(V(-0.7, 3.5, -150.6), V(0.4, 3.7, -159.5), 46, 0.01, t);
  focus = V(0, 0, -156); span = 22;
});
// 12. Squeezes in through a window (exterior side window)
S(L.T11, 'night', (lt, t) => {
  setClocks(HM(23, 59, 38));
  const k = sm((lt - 1.0) / 1.2);
  const rx = lerp(-16.5, -11.4, clamp01(lt / 1.0));
  const x = lt < 1.0 ? rx : lerp(-11.4, -12, k), y = lt < 1.0 ? 0.05 : 0.05 + 2.45 * Math.sin(k * Math.PI / 2) + 0.7 * Math.sin(k * Math.PI), z = lt < 1.0 ? lerp(-151.5, -156.6, lt) : lerp(-156.6, -160.2, k);
  place(pip, x, y, z, lt < 1.0 ? faceTo(V(-16.5, 0, -151.5), V(-11.4, 0, -156.6)) : Math.PI - 0.1); pose(pip, lt < 1.0 ? 'run' : 'reach', lt < 1.0 ? t : lt, 'curious');
  if (lt >= 1.0) addRot(pip.torso, 35 * k, 0, 0);
  if (k > 0.78) pip.holder.visible = false;
  cam(vlerp(V(-21.5, 3.0, -145.5), V(-18.5, 3.8, -150.5), sm((lt - 2.0) / 2.1)), V(-11.2, 3.6, -159.0), 46, 0.01, t);
  focus = V(-10, 0, -156); span = 22;
});
// 13. Inside: the clock's real secret — aisle of glowing jars
S(L.T11 + 4.1, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 42));
  place(pip, VX, 0, lerp(22, 14, lt / 4.9), Math.PI); pose(pip, 'walk', t, 'curious');
  addRot(pip.head, 0, Math.sin(lt * 1.2) * 35, 0);
  cam(vlerp(V(VX + 0.8, 7.5, 36), V(VX + 0.6, 6.2, 28), sm(lt / 4.9)), V(VX, 5, -20), 46, 0.01, t);
});
// 14. One jar for every person in town — slow pan along a shelf
S(L.T12 + 4.0, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 46));
  const z = lerp(4, -12, lt / 4.1);
  cam(V(VX - 2.2, 4.4, z), V(VX - 7.4, 4.0, z - 5), 44, 0.01, t);
});
// 15. Every jar is empty... except one: Pip's
S(L.T13, 'vault', (lt, t) => {
  setClocks(HM(23, 59, 49));
  jarState.fill = z => 1 - clamp01((lt * 26 - (40 - z)) / 6);
  place(pip, VX - 1.4, 0, -36.5, Math.PI + 0.25); pose(pip, 'idle', lt, lt < 1.2 ? 'shock' : 'curious');
  cam(vlerp(V(VX + 1.2, 6.5, -16), V(VX + 0.5, 4.2, -38.5), sm((lt - 0.6) / 2.6)), V(VX, 3.6, -44), 42, 0.01, t);
});
// 16. Ten seconds to midnight — wall clock close-up
S(L.T14, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 50) + lt / 3600);
  cam(vlerp(V(VX + 1.2, 5.4, -43.4), V(VX + 0.7, 5.5, -45.0), sm(lt / 3.8)), V(VX, 5.6, -50.2), 40, 0.01, t);
});
// 17. The choice — Pip holds his jar in front of the clock
S(L.T14 + 3.8, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 54) + lt / 3600);
  jarOne.grp.position.set(VX, 2.4, -44); jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', lt, lt < 1.5 ? 'scared' : 'angry');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), 0);
  cam(vlerp(V(VX - 1.5, 4.9, -49.3), V(VX - 1.0, 4.8, -48.6), sm(lt / 3.3)), headPos(pip).add(V(0, -0.3, 0)), 42, 0.01, t);
});
// 18. He doesn't even hesitate — lid off, heroic low angle
S(L.T15, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  setClocks(HM(23, 59, 58) + lt / 3600);
  jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', lt, 'angry');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), sm((lt - 0.5) / 0.6));
  cam(V(VX - 2.4, 1.7, -49.3), V(VX + 0.2, 4.5, -45.6), 46, 0.01, t);
});
// 19. The clock ticks, the town wakes... and Pip freezes
S(L.T16, 'vault', (lt, t) => {
  jarState.fill = () => 0;
  const k = sm(lt / 1.2);
  setClocks(HM(23, 59, 59) + (lt > 1.2 ? (lt - 1.2) / 3600 : 0));
  jarOne.grp.visible = false;
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', 0.2, lt < 1.7 ? 'angry' : 'shock');
  scene.updateMatrixWorld(true);
  showPipJar(pip.rArm, V(-0.7, -2.0, 0.55), 1);
  const src = pipJar.grp.getWorldPosition(V()).add(V(0, 0.9, 0)), dst = V(VX, 5.6, -50.0);
  const list = []; for (let i = 0; i < 70; i++) { const u = ((lt * 1.6 + i / 70) % 1); if (lt > 1.3) continue;
    list.push({ pos: vlerp(src, dst, u).add(V(Math.sin(i * 1.7 + lt * 9) * 0.25 * (1 - u), Math.sin(u * Math.PI) * 0.8, 0)), s: 0.22 * (1 - u * 0.6) }); }
  setMass(list);
  wallClock.g.children[0].material.emissiveIntensity = 0.35 + 1.6 * Math.max(0, Math.sin(clamp01((lt - 1.0) / 0.8) * Math.PI));
  grade.uniforms.flash.value = lt > 1.1 && lt < 1.6 ? 0.3 * Math.sin((lt - 1.1) / 0.5 * Math.PI) : 0;
  setFrozen(pip, sm((lt - 1.6) / 1.2));
  cam(V(VX + 4.2, 4.4, -39.5), V(VX - 0.4, 4.6, -47.5), 46, 0.01, t);
});
// 20. Mayor Gus gives one second of his own (plaza, thawing crowd)
function giveOrb(ch, lt, start, i0, list) { const k = (lt - start) / 1.6; if (k <= 0) return;
  const p = ch.torso.localToWorld(V(0, 1.2, 0.7)); const dst = V(0, 17.8, -165);
  const u = sm(k); list.push({ pos: vlerp(p, dst, u * u).add(V(Math.sin(k * 7 + i0) * 0.4, Math.sin(u * Math.PI) * 2.5, 0)), s: 0.42 * (k < 0.15 ? k / 0.15 : 1) }); }
S(L.T17, 'night', (lt, t) => {
  setClocks(HM(0, 0, 3) + lt / 3600);
  frozenCrowd(1 - sm(lt / 1.4), lt < 1.0 ? 'shock' : 'smile');
  place(mayor, 0.6, 0.05, -121.5, 0.2); pose(mayor, lt < 1.1 ? 'idle' : 'present', lt, lt < 1.1 ? 'curious' : 'smile');
  scene.updateMatrixWorld(true);
  const list = []; giveOrb(mayor, lt, 1.2, 0, list); setMass(list);
  cam(vlerp(V(2.4, 4.8, -114.8), V(2.0, 4.7, -116.2), sm(lt / 3.2)), V(0.5, 4.6, -121.5), 42, 0.01, t);
  focus = V(0, 0, -122); span = 22;
});
// 21. Then Grandma, the baker... the whole town (wide)
S(L.T17 + 3.25, 'night', (lt, t) => {
  setClocks(HM(0, 0, 6) + lt / 3600);
  frozenCrowd(0, 'smile');
  place(mayor, 0.6, 0.05, -121.5, 0.2); pose(mayor, 'present', lt, 'smile');
  place(gran, -4.2, 0.05, -119.5, 0.3); pose(gran, 'present', lt, 'smile');
  place(baker, 4.6, 0.05, -119.2, -0.3); pose(baker, 'present', lt, 'smile');
  scene.updateMatrixWorld(true);
  const list = []; giveOrb(gran, lt, 0.1, 1, list); giveOrb(baker, lt, 0.6, 2, list);
  folk.slice(0, 16).forEach((f, i) => giveOrb(f, lt, 1.1 + hash(i, 9) * 1.2, i + 3, list));
  setMass(list);
  cam(vlerp(V(0, 5.5, -101), V(0, 10.5, -97), sm(lt / 3.8)), vlerp(V(0, 5, -125), V(0, 11, -150), sm(lt / 3.8)), 48, 0.01, t);
  focus = V(0, 0, -128); span = 36;
});
// 22. One second each — the seconds pour down onto frozen Pip
S(L.T18, 'vault', (lt, t) => {
  jarState.fill = z => clamp01((lt * 30 - (z + 40)) / 8);
  setClocks(HM(0, 0, 9) + lt / 3600);
  place(pip, VX + 0.3, 0, -45.6, Math.PI); pose(pip, 'reach', 0.2, 'shock'); setFrozen(pip, 1 - sm((lt - 0.9) / 1.3));
  const list = []; for (let i = 0; i < 90; i++) { const u = ((lt * 0.9 + hash(i)) % 1); list.push({ pos: V(VX + (hash(i, 1) - 0.5) * 3.2 * (1 - u), 14.5 - u * 10.2, -45.6 + (hash(i, 2) - 0.5) * 3 * (1 - u)), s: 0.2 + hash(i, 3) * 0.15 }); }
  setMass(list);
  cam(V(VX - 3.8, 3.4, -40.2), V(VX + 0.2, 5.2, -45.6), 46, 0.01, t);
});
// 23. Pip opens his eyes... and he's early (clock now 11:58)
S(L.T19, 'vault', (lt, t) => {
  jarState.fill = () => 1;
  setClocks(HM(23, 58) + lt / 3600);
  place(pip, VX + 0.3, 0, -45.6, 0); pose(pip, lt < 1.6 ? 'idle' : 'cheer', lt, lt < 0.7 ? 'neutral' : 'laugh');
  place(mayor, VX - 2.4, 0, -42.8, Math.PI - 0.6); pose(mayor, 'laugh', lt, 'laughTear');
  place(gran, VX + 2.6, 0, -42.4, Math.PI + 0.6); pose(gran, 'laugh', lt + 0.2, 'laugh');
  cam(vlerp(V(VX + 0.6, 4.6, -40.4), V(VX + 0.4, 4.5, -41.6), sm(lt / 4.3)), V(VX + 0.2, 4.3, -45.6), 44, 0.01, t);
});
// 24a. The whole town celebrates in the plaza
S(L.T20, 'night', (lt, t) => {
  setClocks(HM(23, 58, 30) + lt / 3600);
  place(pip, 0, 0.05, -118, 0); pose(pip, 'cheer', lt, 'laugh');
  place(mayor, -2.6, 0.05, -119.5, 0.3); pose(mayor, 'laughHard', lt, 'laughTear');
  place(gran, 2.6, 0.05, -119.2, -0.3); pose(gran, 'cheer', lt + 0.15, 'laugh');
  place(baker, 5.2, 0.05, -120.5, -0.4); pose(baker, 'cheer', lt + 0.3, 'laugh');
  dog.holder.visible = true; dog.holder.position.set(-1.6, 0.05, -116.2); dog.holder.rotation.y = 0.4; dogRun(t * 0.3, 0.2);
  for (let i = 0; i < 20; i++) { const f = folk[i], a = i * 2.399, r = 6 + (i % 5) * 2; place(f, Math.cos(a) * r * 1.4, 0.05, -127 + Math.sin(a) * r * 0.4, faceTo(V(Math.cos(a) * r * 1.4, 0, -127), V(0, 0, -104))); pose(f, i % 2 ? 'cheer' : 'laugh', t + i * 0.1, 'laugh'); }
  const list = []; for (let i = 0; i < 120; i++) list.push({ pos: V((hash(i) - 0.5) * 40, (lt * (1.5 + hash(i, 1) * 2) + hash(i, 2) * 20) % 20, -122 + (hash(i, 3) - 0.5) * 26), s: 0.25 + hash(i, 4) * 0.25 });
  setMass(list);
  cam(vlerp(V(0.9, 5.2, -105.5), V(0.6, 5.0, -107.5), sm(lt / 3.7)), V(0, 3.6, -119), 46, 0.01, t);
  focus = V(0, 0, -120); span = 26;
});
// 24b. Crane up to the glowing clock (ends on 11:58)
S(L.T20 + 3.75, 'night', (lt, t) => {
  setClocks(HM(23, 58, 34) + lt / 3600);
  const u = sm(lt / (END - L.T20 - 3.75));
  place(pip, 0, 0.05, -118, 0); pose(pip, 'cheer', lt + 3.75, 'laugh');
  for (let i = 0; i < 24; i++) { const f = folk[i], a = i * 2.399, r = 6 + (i % 5) * 2; place(f, Math.cos(a) * r * 1.4, 0.05, -124 + Math.sin(a) * r * 0.5, 0); pose(f, i % 2 ? 'cheer' : 'laugh', t + i * 0.1, 'laugh'); }
  const list = []; for (let i = 0; i < 140; i++) list.push({ pos: V((hash(i) - 0.5) * 44, (lt * (1.5 + hash(i, 1) * 2) + hash(i, 2) * 24) % 24, -124 + (hash(i, 3) - 0.5) * 30), s: 0.25 + hash(i, 4) * 0.3 });
  setMass(list);
  cam(vlerp(V(0, 4, -104), V(0, 15.5, -132), u), vlerp(V(0, 4.5, -120), V(0, 17.6, -165), u), 46, 0.01, t);
  focus = V(0, 0, -135); span = 40;
});

// Pip's jar held in hand (separate from the pedestal jar)
const pipJar = (() => { const grp = jarOne.grp.clone(true); grp.scale.setScalar(1.0); scene.add(grp);
  const lid = grp.children[1], orb = grp.children[2]; return { grp, lid, orb }; })();
function showPipJar(parent, pos, open) {
  parent.add(pipJar.grp); pipJar.grp.position.copy(pos); pipJar.grp.rotation.set(-Math.PI / 2 + 0.25, 0, 0); pipJar.grp.visible = true;
  pipJar.lid.position.set(-open * 0.9, open * 0.7, open * 0.4); pipJar.lid.rotation.z = open * 1.4;
  pipJar.orb.scale.setScalar(1 + open * 0.8); pipJar.orb.visible = true;
}

// ---------------------------------------------------------------- frame
const sunPos = new THREE.Vector3();
function renderAt(t) {
  NOW = t;
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t0 <= t) si++;
  const sh = SHOTS[si], lt = t - sh.t0;
  chars.forEach(c => { c.holder.visible = false; setFrozen(c, 0); });
  heroBubbles.forEach(b => (b.visible = false)); puffs.forEach(p => (p.visible = false));
  dog.holder.visible = false; massBubbles.count = 0; grade.uniforms.flash.value = 0;
  keyGroup.visible = false; pipJar.grp.visible = false; jarOne.grp.visible = true;
  jarOne.lid.position.set(0, 0, 0); jarOne.lid.rotation.set(0, 0, 0); jarOne.orb.visible = true; jarOne.orb.scale.setScalar(1.3);
  cloth.visible = false; lawSign.visible = true; entrySign.visible = true;
  wallClock.g.children[0].material.emissiveIntensity = 0.35;
  jarState.fill = () => 1;
  applyMode(sh.mode);
  if (t >= L.T14 + 3.8) jarOne.grp.visible = false;
  sh.fn(lt, t);
  if (sh.mode === 'vault') {
    vaultJars.forEach((j, i) => {
      const f = clamp01(jarState.fill(j.pos.z));
      jarLids.setMatrixAt(i, _m4.compose(j.pos, _q.identity(), _s.setScalar(1)));
      jarOrbs.setMatrixAt(i, _m4.compose(V(j.pos.x, j.pos.y + 0.5, j.pos.z), _q.identity(), _s.setScalar(Math.max(0.0001, f * (0.85 + j.seed * 0.25)))));
    });
    jarLids.instanceMatrix.needsUpdate = true; jarOrbs.instanceMatrix.needsUpdate = true;
    gears.forEach((g, i) => { g.g.rotation.z = g.dir * t * 0.6 / g.s; });
  }
  moon.position.copy(camera.position).add(V(-160, 220, -380));
  stars.position.copy(camera.position);
  { const texel = (2 * span) / sun.shadow.mapSize.x;
    const right = V(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right).normalize();
    const fx = Math.round(focus.dot(right) / texel) * texel, fy = Math.round(focus.dot(up) / texel) * texel, fz = focus.dot(SUN_DIR);
    const snapped = right.multiplyScalar(fx).add(up.multiplyScalar(fy)).add(SUN_DIR.clone().multiplyScalar(fz));
    sun.target.position.copy(snapped); sunPos.copy(snapped).addScaledVector(SUN_DIR, 140); sun.position.copy(sunPos); }
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix();
  composer.render();
}

renderAt(+(params.get('t') || 0));
window.renderAt = renderAt;
window.END = END; window.FPS = FPS;
window.SHOT_STARTS = SHOTS.map(s => s.t0);
window.ready = true;
})().catch(e => { document.body.dataset.error = String(e.stack || e); console.error(e); });
