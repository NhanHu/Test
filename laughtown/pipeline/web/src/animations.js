// Keyframe animation library for blocky (R6-style) characters.
// Joints: Root (position = whole-body offset), Torso, Head, LeftArm, RightArm, LeftLeg, RightLeg.
// Rotations are Euler degrees [x, y, z] in Three.js space (Y up, character faces +Z):
//   arm/leg x < 0  -> swings forward      torso x > 0 -> leans forward
//   LeftArm z > 0  -> raises out to side  RightArm z < 0 -> raises out to side
import * as THREE from 'three';

const D = THREE.MathUtils.DEG2RAD;

/**
 * Build a clip from a list of keyed poses.
 * keys: [{ t: seconds, Torso: [x,y,z], RightArm: [...], pos: [x,y,z] (Root offset) }, ...]
 * Joints missing from a key hold their neighbouring values (or rest pose if never keyed).
 */
// Smooth spline through keyed values (cubic Hermite with Catmull-Rom tangents, non-uniform times).
// Looping clips (first value == last value at t == duration) wrap their tangents so the cycle is seamless.
function spline(times, vals, loop, duration) {
  const n = times.length;
  const tangent = i => {
    let i0 = i - 1, i1 = i + 1, t0, t1;
    if (loop) {
      if (i === 0 || i === n - 1) { i0 = n - 2; i1 = 1; t0 = times[n - 2] - duration; t1 = times[1]; return vals[i1].map((v, c) => (v - vals[i0][c]) / (t1 - t0)); }
    }
    i0 = Math.max(0, i0); i1 = Math.min(n - 1, i1);
    return vals[i1].map((v, c) => (v - vals[i0][c]) / ((times[i1] - times[i0]) || 1));
  };
  const m = times.map((_, i) => tangent(i));
  return t => {
    let i = 0; while (i < n - 2 && t > times[i + 1]) i++;
    const h = times[i + 1] - times[i] || 1, s = Math.min(1, Math.max(0, (t - times[i]) / h));
    const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
    return vals[i].map((v, c) => h00 * v + h10 * h * m[i][c] + h01 * vals[i + 1][c] + h11 * h * m[i + 1][c]);
  };
}
const SAMPLE_RATE = 60;
const same = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);

export function makeClip(name, duration, keys) {
  const joints = new Set();
  keys.forEach(k => Object.keys(k).forEach(j => j !== 't' && j !== 'pos' && joints.add(j)));
  const tracks = [];
  const dense = (kk, get) => {
    const ts = kk.map(k => k.t), vs = kk.map(get);
    if (ts.length < 3) return { times: ts, values: vs };
    const loop = same(vs[0], vs[vs.length - 1]) && Math.abs(ts[ts.length - 1] - duration) < 1e-6 && ts[0] === 0;
    const f = spline(ts, vs, loop, duration), times = [], values = [];
    const n = Math.max(2, Math.round((ts[ts.length - 1] - ts[0]) * SAMPLE_RATE));
    for (let i = 0; i <= n; i++) { const t = ts[0] + (ts[ts.length - 1] - ts[0]) * i / n; times.push(t); values.push(f(t)); }
    return { times, values };
  };
  for (const j of joints) {
    const kk = keys.filter(k => k[j]);
    const { times, values } = dense(kk, k => k[j]);
    const flat = [];
    for (const e of values) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] * D, e[1] * D, e[2] * D, 'YXZ')); flat.push(q.x, q.y, q.z, q.w); }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${j}.quaternion`, times, flat));
  }
  const pk = keys.filter(k => k.pos);
  if (pk.length) {
    const { times, values } = dense(pk, k => k.pos);
    tracks.push(new THREE.VectorKeyframeTrack('Root.position', times, values.flat()));
  }
  return new THREE.AnimationClip(name, duration, tracks);
}

const rest = { Torso: [0, 0, 0], Head: [0, 0, 0], LeftArm: [0, 0, 0], RightArm: [0, 0, 0], LeftLeg: [0, 0, 0], RightLeg: [0, 0, 0], pos: [0, 0, 0] };
const at = (t, pose) => ({ ...rest, ...pose, t });

export const CLIPS = {
  idle: () => makeClip('idle', 2.4, [
    at(0,   { Torso: [0, 0, 0],   LeftArm: [0, 0, 4],  RightArm: [0, 0, -4], Head: [0, 0, 0] }),
    at(1.2, { Torso: [-2, 0, 0],  LeftArm: [3, 0, 7],  RightArm: [3, 0, -7], Head: [-3, 8, 0], pos: [0, 0.03, 0] }),
    at(2.4, { Torso: [0, 0, 0],   LeftArm: [0, 0, 4],  RightArm: [0, 0, -4], Head: [0, 0, 0] }),
  ]),

  walk: () => makeClip('walk', 1.0, [
    at(0,    { LeftArm: [35, 0, 3],  RightArm: [-35, 0, -3], LeftLeg: [-35, 0, 0], RightLeg: [35, 0, 0], Torso: [3, 4, 0] }),
    at(0.25, { LeftArm: [0, 0, 3],   RightArm: [0, 0, -3],   pos: [0, 0.12, 0], Torso: [3, 0, 0] }),
    at(0.5,  { LeftArm: [-35, 0, 3], RightArm: [35, 0, -3],  LeftLeg: [35, 0, 0], RightLeg: [-35, 0, 0], Torso: [3, -4, 0] }),
    at(0.75, { LeftArm: [0, 0, 3],   RightArm: [0, 0, -3],   pos: [0, 0.12, 0], Torso: [3, 0, 0] }),
    at(1.0,  { LeftArm: [35, 0, 3],  RightArm: [-35, 0, -3], LeftLeg: [-35, 0, 0], RightLeg: [35, 0, 0], Torso: [3, 4, 0] }),
  ]),

  run: () => makeClip('run', 0.6, [
    at(0,    { LeftArm: [70, 0, 6],  RightArm: [-70, 0, -6], LeftLeg: [-60, 0, 0], RightLeg: [55, 0, 0], Torso: [12, 8, 0], Head: [-8, -6, 0] }),
    at(0.15, { LeftArm: [0, 0, 6],   RightArm: [0, 0, -6],   pos: [0, 0.35, 0], Torso: [12, 0, 0], Head: [-8, 0, 0] }),
    at(0.3,  { LeftArm: [-70, 0, 6], RightArm: [70, 0, -6],  LeftLeg: [55, 0, 0], RightLeg: [-60, 0, 0], Torso: [12, -8, 0], Head: [-8, 6, 0] }),
    at(0.45, { LeftArm: [0, 0, 6],   RightArm: [0, 0, -6],   pos: [0, 0.35, 0], Torso: [12, 0, 0], Head: [-8, 0, 0] }),
    at(0.6,  { LeftArm: [70, 0, 6],  RightArm: [-70, 0, -6], LeftLeg: [-60, 0, 0], RightLeg: [55, 0, 0], Torso: [12, 8, 0], Head: [-8, -6, 0] }),
  ]),

  jump: () => makeClip('jump', 1.4, [
    at(0,    {}),
    at(0.25, { pos: [0, -0.35, 0], Torso: [18, 0, 0], LeftArm: [40, 0, 10], RightArm: [40, 0, -10], LeftLeg: [-30, 0, 0], RightLeg: [-30, 0, 0], Head: [-12, 0, 0] }),
    at(0.45, { pos: [0, 1.6, 0],  LeftArm: [-165, 0, 15], RightArm: [-165, 0, -15], LeftLeg: [10, 0, 0], RightLeg: [-20, 0, 0], Head: [-10, 0, 0] }),
    at(0.7,  { pos: [0, 2.4, 0],  LeftArm: [-150, 0, 30], RightArm: [-150, 0, -30], LeftLeg: [-25, 0, 0], RightLeg: [-25, 0, 0], Torso: [-4, 0, 0] }),
    at(0.95, { pos: [0, 0.9, 0],  LeftArm: [-60, 0, 50], RightArm: [-60, 0, -50], LeftLeg: [-15, 0, 0], RightLeg: [-15, 0, 0] }),
    at(1.1,  { pos: [0, -0.3, 0], Torso: [15, 0, 0], LeftArm: [20, 0, 25], RightArm: [20, 0, -25], LeftLeg: [-25, 0, 0], RightLeg: [-25, 0, 0], Head: [-10, 0, 0] }),
    at(1.4,  {}),
  ]),

  wave: () => makeClip('wave', 1.6, [
    at(0,   { RightArm: [0, 0, -150], Head: [0, -8, -6], LeftArm: [0, 0, 5], Torso: [0, 0, 3] }),
    at(0.4, { RightArm: [0, 0, -120], Head: [0, -10, -9], LeftArm: [0, 0, 5], Torso: [0, 0, 4] }),
    at(0.8, { RightArm: [0, 0, -165], Head: [0, -8, -6], LeftArm: [0, 0, 5], Torso: [0, 0, 3] }),
    at(1.2, { RightArm: [0, 0, -120], Head: [0, -10, -9], LeftArm: [0, 0, 5], Torso: [0, 0, 4] }),
    at(1.6, { RightArm: [0, 0, -150], Head: [0, -8, -6], LeftArm: [0, 0, 5], Torso: [0, 0, 3] }),
  ]),

  dance: () => makeClip('dance', 2.0, [
    at(0,   { Torso: [0, 20, 6],  LeftArm: [0, 0, 160], RightArm: [0, 0, -30], Head: [0, -10, 8],  LeftLeg: [0, 0, 8],  pos: [0, 0, 0] }),
    at(0.25,{ Torso: [0, 0, 0],   LeftArm: [-90, 0, 20], RightArm: [-90, 0, -20], Head: [0, 0, 0], pos: [0, 0.25, 0] }),
    at(0.5, { Torso: [0, -20, -6],LeftArm: [0, 0, 30], RightArm: [0, 0, -160], Head: [0, 10, -8], RightLeg: [0, 0, -8], pos: [0, 0, 0] }),
    at(0.75,{ Torso: [0, 0, 0],   LeftArm: [-90, 0, 20], RightArm: [-90, 0, -20], pos: [0, 0.25, 0] }),
    at(1.0, { Torso: [6, 0, 0],   LeftArm: [-170, 0, 25], RightArm: [-170, 0, -25], Head: [-15, 0, 0], pos: [0, -0.2, 0], LeftLeg: [-20, 0, 0], RightLeg: [-20, 0, 0] }),
    at(1.25,{ Torso: [-6, 0, 0],  LeftArm: [0, 0, 110], RightArm: [0, 0, -110], Head: [10, 0, 0], pos: [0, 0.5, 0], LeftLeg: [0, 0, 15], RightLeg: [0, 0, -15] }),
    at(1.5, { Torso: [6, 0, 0],   LeftArm: [-170, 0, 25], RightArm: [-170, 0, -25], Head: [-15, 0, 0], pos: [0, -0.2, 0], LeftLeg: [-20, 0, 0], RightLeg: [-20, 0, 0] }),
    at(1.75,{ Torso: [0, 10, 3],  LeftArm: [0, 0, 120], RightArm: [0, 0, -60], pos: [0, 0.2, 0] }),
    at(2.0, { Torso: [0, 20, 6],  LeftArm: [0, 0, 160], RightArm: [0, 0, -30], Head: [0, -10, 8],  LeftLeg: [0, 0, 8],  pos: [0, 0, 0] }),
  ]),
};
