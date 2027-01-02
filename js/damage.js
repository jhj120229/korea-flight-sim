// 부분 파손: 부딪힌 자리, 속도, 상대의 단단함으로 어디가 얼마나 부서지는지 정하고, 잘린 날개와 떨어져 나간 조각을 그린다
import * as T from '../lib/three.module.js';
import { clamp } from './geo.js?v=08d9b54b';
import { body } from './solid.js?v=08d9b54b';
const v = new T.Vector3(), u = new T.Vector3(), M4 = new T.Matrix4(), R = (a = 1) => (Math.random() - .5) * 2 * a;
// 상대의 단단함. 0 차·장비·안테나, 1 탑승교·조명탑, 2 건물, 3 세워 둔 비행기
export const hard = s => s.k === 'p' ? 3 : 'bc'.includes(s.k) && s.n !== '탑승교' ? 2 : s.k === 'j' || s.n === '탑승교' || s.n === '조명탑' ? 1 : 0;
// h: { s, x, y, z, b: [x, y, z, r, 부위] } → { dead } 또는 { cut, stop, v }
export function strike(a, h) {
  const B = body(a.t.id), b = h.b, H = hard(h.s), V = a.vel.length(), sd = b[0] < 0 ? -1 : 1, d = a.dm, o = { by: h.s.n, at: b, hit: true }, r = { v: V, H, stop: false, cut: false };
  const turn = k => { a.w.y += -sd * Math.min(.35, V * .008) * k; a.vel.multiplyScalar(1 - Math.min(.35, .05 + .06 * H) * k); };
  if (b[4] === 'w') { const f = Math.min(.985, Math.abs(b[0]) / B.hs - .012), s = [6, 4, 3][Math.min(H, 2)];
    if (V < s) r.stop = true; else if (V < [25, 15, 10][Math.min(H, 2)] ? f > (H ? .72 : .55) : f > .28) { r.cut = a.lose('w', sd, Math.max(f, .3), { ...o, fire: V > 45 && f < .55 ? 30 : 0 }); turn(1); } else { a.lose('x', sd, f, { ...o, leak: 3 }); d.n++; turn(.5); r.stop = H > 0; if (H > 1 && V > 30) r.dead = true; } }
  else if (b[4] === 's') { if (V < 4) r.stop = true; else { r.cut = a.lose('s', sd, Math.max(.2, Math.abs(b[0]) / B.hb - .03), o); turn(.5); } }
  else if (b[4] === 'v') { if (V < 4) r.stop = true; else { const y = Math.max(b[1] - .25, B.fy[0] + .6); r.cut = a.lose('v', 0, clamp((y - B.fy[0]) / (B.fy[1] - B.fy[0]), 0, .95), { ...o, y, tt: B.S[0][1] > y }); turn(.3); } }
  else if (b[4] === 'e') { if (V < 3) r.stop = true; else if (H > 1 && V > 45) r.dead = true; else { r.cut = a.lose('e', sd, 1, { ...o, fire: V > 20 ? 25 : 0, leak: V > 20 ? 2 : 0 }); turn(.8); r.stop = H > 0 && V < 18; } }
  else if (b[4] === 'g') { if (V < 6) r.stop = true; else if (V > 15 || H) { r.cut = a.lose('g', 0, 1, o); a.vel.multiplyScalar(.9); } }
  else { if (H > 1 && V >= 16 || H === 1 && V >= 30) r.dead = true; else if (V < 4) r.stop = true; else { r.cut = a.lose('h', 0, 1, { ...o, leak: V > 40 ? 3 : 0, fire: V > 65 ? 20 : 0 }); if (V > 25) a.lose('g', 0, 1, { quiet: true }); a.vel.multiplyScalar(H ? .3 : .85); r.stop = H > 0; } }
  return r;
}
// 비행기끼리 부딪혔을 때: L은 meet()이 찾은 내 쪽 자리, V는 서로의 빠르기. 닿은 부분만 부서진다
export function clash(a, L, V, by) {
  const B = body(a.t.id), r = { cut: false }, air = !a.onGround; if (V < 3) return r; let sd = 0;
  for (const [k, x, y, z] of L) { const o = { by, at: [x, y, z], hit: true, hush: true, force: true }, i = x < 0 ? -1 : 1; if (k !== 'f') sd ||= i;
    if (k === 'w') { const f = Math.min(.985, Math.abs(x) / B.hs - .012), g = Math.max(f, V < 20 ? .85 : V < 80 ? .72 : .4); if (!a.lose('w', i, g, { ...o, fire: V > 80 && g < .6 ? 25 : 0 }) && a.dm.w[i > 0 ? 1 : 0] === 1) a.lose('x', i, f, o); }
    else if (k === 's') a.lose('s', i, Math.max(.25, Math.abs(x) / B.hb - .03), o);
    else if (k === 'v') { const q = Math.max(y - .25, B.fy[0] + .6); a.lose('v', 0, clamp((q - B.fy[0]) / (B.fy[1] - B.fy[0]), 0, .95), { ...o, y: q, tt: B.S[0][1] > q }); }
    else if (k === 'e') a.lose('e', i, 1, { ...o, fire: V > 20 ? 25 : 0, leak: V > 20 ? 2 : 0 });
    else a.lose('h', 0, 1, { ...o, leak: V > 40 ? 3 : 0, fire: V > 100 ? 15 : 0 }); r.cut = true; }
  a.w.y -= sd * Math.min(.3, V * .006); if (air) a.w.z -= sd * Math.min(.4, V * .006); a.vel.multiplyScalar(air ? 1 - Math.min(.08, V * .0006) : .6); return r;
}
export const fresh = () => ({ w: [1, 1], s: [1, 1], fy: 99, fin: 1, e: [false, false], gear: false, hull: false, leak: 0, left: 0, fire: 0, at: null, n: 0 });
// 다른 비행기(함께 비행, 세워 둔 것)의 파손 모습을 d에 맞춘다. o: { scar, was }, a: { t, pos, q, vel, fixed }
export function wear(o, model, a, d, still) {
  let w = o.was; if (d.w[0] > w.w[0] || d.w[1] > w.w[1] || d.s[0] > w.s[0] || d.s[1] > w.s[1] || d.fy > w.fy || w.hull && !d.hull || w.at && !d.at) { o.scar.clear(); w = o.was = fresh(); } let n = 0;
  for (const i of [0, 1]) for (const k of 'ws') if (d[k][i] < w[k][i]) { o.scar.cut(model, a, { p: k, side: i || -1, f: d[k][i], still }); w[k][i] = d[k][i]; n++; }
  if (d.fy < w.fy) { o.scar.cut(model, a, { p: 'v', side: 0, y: d.fy, still }); w.fy = d.fy; n++; }
  if (d.at && (!w.at || Math.hypot(...d.at.map((q, i) => q - w.at[i])) > .5)) { o.scar.dent(model, a, d.at, d.hull ? 2.4 : 1.5, d.hull ? .8 : .5); w.at = d.at.slice(); n++; } w.hull = d.hull; return n;
}
const TORN = [0x4c4f52, 0x8d9296, 0x2a2b2c].map(c => new T.MeshStandardMaterial({ color: c, roughness: .6, metalness: .5, side: T.DoubleSide }));
// 끝으로 갈수록 얇고 뾰족해지는 판
const shard = (l, h, w) => { const g = new T.BoxGeometry(l, h, w, 2, 1, 1), p = g.attributes.position, a = R(.45), c = R(h * 1.5); for (let i = 0; i < p.count; i++) { const f = p.getX(i) / l + .5, k = 1 - f * (.55 + .4 * f); p.setY(i, p.getY(i) * k + c * f * f); p.setZ(i, p.getZ(i) * k + a * w * f); } g.computeVertexNormals(); return g; };
export class Scar {
  constructor(scene, smoke, height, water) { this.scene = scene; this.s = smoke; this.h = height; this.w = water; this.L = []; this.P = []; this.old = []; this.geo = []; this.add = []; }
  rel(g, q) { return M4.copy(g.matrixWorld).invert().multiply(q.matrixWorld); }
  box(g, q) { q.geometry.boundingBox || q.geometry.computeBoundingBox(); return q.geometry.boundingBox.clone().applyMatrix4(this.rel(g, q)); }
  // 재질을 잘린 면까지만 그리게 바꾼다. 원래 재질은 clear()에서 되돌린다
  clip(q, pl) { const one = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.clippingPlanes = [...(m.clippingPlanes || []), pl]; c.clipShadows = true; return c; }; return Array.isArray(q.material) ? q.material.map(one) : one(q.material); }
  cut(model, a, e) {
    const g = model.group, B = body(a.t.id), t = new T.Vector3(), sd = e.side > 0 ? 1 : -1, sz = B.S[0][2] - B.cg - .6, k = e.p; if (!a.fixed) { g.position.copy(a.pos); g.quaternion.copy(a.q); } g.updateWorldMatrix(true, true);
    const C = k === 'v' ? e.y : e.f * (k === 'w' ? B.hs : B.hb), loc = k === 'v' ? new T.Plane(new T.Vector3(0, -1, 0), C) : new T.Plane(new T.Vector3(-sd, 0, 0), C), inv = loc.clone().negate(), pl = new T.Plane(), pick = [];
    g.traverse(q => { if (q.isSprite) { q.getWorldPosition(t); g.worldToLocal(t); const out = k === 'v' ? t.y > C && t.z > 0 : t.x * sd > C && (k === 'w' ? t.z < sz : t.z >= sz); if (out) pick.push(q); return; } if (!q.isMesh || q.isInstancedMesh || q.userData.torn) return; const b = this.box(g, q), rear = b.min.z > sz; if (k === 'v' ? b.max.y > C && b.min.z > 0 : (sd > 0 ? b.max.x : -b.min.x) > C && rear === (k === 's')) pick.push(q); });
    const f = new T.Group(), I = new T.Plane(), bb = new T.Box3(); for (const q of pick) { if (q.isMesh) { bb.union(this.box(g, q)); const m = new T.Mesh(q.geometry, this.clip(q, I)); m.matrixAutoUpdate = false; m.matrix.copy(this.rel(g, q)); m.castShadow = true; f.add(m); this.old.push([q, q.material]); q.material = this.clip(q, pl); } else { this.old.push([q, null, q.material.clippingPlanes]); q.material.clippingPlanes = [pl]; } }
    this.L.push({ g, loc, pl }); this.stump(g, B, k, sd, C);
    if (f.children.length && !e.still) { // 떨어져 나간 조각
      if (k === 'v') bb.min.y = C; else if (sd > 0) bb.min.x = C; else bb.max.x = -C; const c = bb.getCenter(new T.Vector3()), P = new T.Group(); f.position.copy(c).negate(); P.add(f); P.position.copy(c).applyQuaternion(a.q).add(a.pos); P.quaternion.copy(a.q); this.scene.add(P); const V = a.vel.length(), sz2 = bb.getSize(new T.Vector3());
      this.P.push({ P, f, I, inv, r: Math.max(.25, Math.min(sz2.x, sz2.y, sz2.z) * .5), t: 0, still: false, v: a.vel.clone().multiplyScalar(.6).add(v.set(sd * (k === 'v' ? 0 : 2 + V * .03), 2 + V * .05, 0).applyQuaternion(a.q)), w: new T.Vector3(R(.5), R(1) + V * .01 * sd, sd * -(.6 + V * .012)) }); if (this.P.length > 6) this.scene.remove(this.P.shift().P); }
    this.sync();
  }
  // 찢어진 단면: 길이가 제각각인 판 조각
  stump(g, B, k, sd, C) {
    const W = k === 'w' ? B.W : k === 's' ? B.S : null, G = new T.Group(); let n = 13, y = 0, z = 0, ch = 2, th = .2;
    if (W) { let i = 0; while (i < W.length - 2 && C > W[i + 1][0]) i++; const a = W[i], b = W[i + 1], f = clamp((C - a[0]) / (b[0] - a[0] || 1), 0, 1), q = a.map((x, j) => x + (b[j] - x) * f); y = q[1]; z = q[2] - B.cg; ch = q[3]; th = Math.max(.08, q[3] * (q[4] || .1)); } else { const F = B.fins[B.fins.length > 1 ? 1 : 0]; let i = 0; while (i < F.length - 2 && C > F[i + 1][1]) i++; const a = F[i], b = F[i + 1], f = clamp((C - a[1]) / (b[1] - a[1] || 1), 0, 1); z = a[2] + (b[2] - a[2]) * f - B.cg; ch = a[3] + (b[3] - a[3]) * f; th = .22; }
    for (let i = 0; i < n; i++) { const s = (i + .5) / n, p = Math.sqrt(s) * (1 - s) * 2.6, len = ch * .02 + Math.random() ** 2 * Math.min(.7, ch * .13), m = new T.Mesh(shard(len + .15, Math.max(.02, th * p * (.3 + Math.random() * .45)), ch / n * (1 + Math.random() * .8)), TORN[i % 3]); m.userData.torn = true; m.castShadow = true; m.position.set(len * .5 - .075, R(th * .1), ch * s); m.rotation.set(0, R(.22), R(.16)); G.add(m); }
    G.position.set(k === 'v' ? 0 : sd * C, k === 'v' ? C : y, z); if (k === 'v') G.rotation.z = Math.PI / 2; else if (sd < 0) G.scale.x = -1; g.add(G); this.add.push(G);
  }
  // 우그러짐: 닿은 점 둘레의 면을 부딪힌 방향으로 밀어 넣는다
  dent(model, a, p, rad, depth) {
    const g = model.group, dir = v.copy(a.vel).applyQuaternion(a.q.clone().invert()).negate(); if (dir.lengthSq() < .01) dir.set(0, 0, 1); dir.normalize(); const D = dir.clone(), c = new T.Vector3(p[0], p[1], p[2]); g.updateMatrixWorld(true);
    g.traverse(q => { if (!q.isMesh || q.isInstancedMesh || q.userData.torn || this.box(g, q).distanceToPoint(c) > rad) return; const m = this.rel(g, q).clone(), im = m.clone().invert(), G = q.geometry.clone(), P = G.attributes.position; let hit = 0;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const d = v.distanceTo(c); if (d > rad) continue; const e = (1 - d / rad) ** 1.5 * depth * (.65 + .7 * Math.abs(Math.sin(v.x * 37.1 + v.y * 51.7 + v.z * 23.9))); v.addScaledVector(D, e).applyMatrix4(im); P.setXYZ(i, v.x, v.y, v.z); hit++; }
      if (!hit) return G.dispose(); const n0 = G.attributes.normal?.clone(); G.computeVertexNormals(); if (n0) { const N = G.attributes.normal, O = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - O.getX(i)) + Math.abs(P.getY(i) - O.getY(i)) + Math.abs(P.getZ(i) - O.getZ(i)) < 1e-5) N.setXYZ(i, n0.getX(i), n0.getY(i), n0.getZ(i)); } this.geo.push([q, q.geometry, G]); q.geometry = G; });
  }
  sync() { for (const l of this.L) l.pl.copy(l.loc).applyMatrix4(l.g.matrixWorld); for (const p of this.P) { p.P.updateMatrixWorld(true); p.I.copy(p.inv).applyMatrix4(p.f.matrixWorld); } }
  update(dt) {
    for (const p of this.P) { if (p.still) continue; p.t += dt; const g = this.h(p.P.position.x, p.P.position.z), wet = this.w(p.P.position.x, p.P.position.z); p.v.multiplyScalar(Math.exp(-.12 * dt)); p.v.y -= 9.8 * dt; p.P.position.addScaledVector(p.v, dt); const l = p.w.length(); if (l > .001) p.P.quaternion.multiply(new T.Quaternion().setFromAxisAngle(u.copy(p.w).divideScalar(l), l * dt));
      if (p.P.position.y < g + p.r) { if (wet) { p.P.position.y = Math.max(p.P.position.y, g - .3); p.v.multiplyScalar(Math.exp(-2.2 * dt)); p.v.y = Math.max(p.v.y, -.4); p.w.multiplyScalar(Math.exp(-2 * dt)); continue; } p.P.position.y = g + p.r; if (p.v.y < -2.5) { p.v.y *= -.25; p.w.multiplyScalar(.6); } else { p.v.y = 0; const q = Math.exp(-1.7 * dt); p.v.x *= q; p.v.z *= q; p.w.multiplyScalar(Math.exp(-4 * dt)); // 눕는다
        u.set(0, 1, 0).applyQuaternion(p.P.quaternion); const up = u.y < 0 ? -1 : 1, Q = new T.Quaternion().setFromUnitVectors(u, v.set(0, up, 0)); p.P.quaternion.premultiply(new T.Quaternion().slerp(Q, Math.min(1, dt * 4))); if (Math.hypot(p.v.x, p.v.z) < .3 && Math.abs(u.y) > .995) p.still = true; } if (Math.random() < dt * 25 && p.v.lengthSq() > 30) this.s.puff(p.P.position.x, g + .2, p.P.position.z, R(3), 2 + Math.random() * 3, R(3), .25, .5, 2); } }
    this.sync();
  }
  // 새는 연료, 불, 물보라
  trail(a, dt) {
    const d = a.dm, s = this.s, B = body(a.t.id), p = (x, y, z) => v.set(x, y, z).applyQuaternion(a.q).add(a.pos); this.c = (this.c || 0) + dt * 70; const n = Math.min(8, Math.floor(this.c)); this.c -= n;
    for (let j = 0; j < n; j++) { const f = -dt * j / Math.max(n, 1);
      for (const i of [0, 1]) if (d.w[i] < 1 && d.leak > 0 && a.fuel > 0 && a.gs > 12) { const x = (i ? 1 : -1) * d.w[i] * B.hs; p(x, 0, this.zt(B, d.w[i] * B.hs)).addScaledVector(a.vel, f); s.puff(v.x, v.y, v.z, a.vel.x * .6 + R(1.5), a.vel.y * .6 + R(1.5), a.vel.z * .6 + R(1.5), .45, 1.5, -1); }
      for (const i of [0, 1]) if (d.e[i] && Math.random() < .5) { const e = a.t.engB || [5.1, -2.75, -2]; p((i ? 1 : -1) * e[0], e[1], e[2] + 2).addScaledVector(a.vel, f); const hot = d.fire > 0; if (hot || Math.random() < .35) s.puff(v.x, v.y, v.z, a.vel.x * .3 + R(1.5), a.vel.y * .3 + 2, a.vel.z * .3 + R(1.5), hot ? 1.2 : .8, hot ? 2.4 : 2.6, hot ? 1.1 : .2); }
      if (d.fire > 0 && d.at && !(a.dip > 0)) { p(...d.at).addScaledVector(a.vel, f); s.puff(v.x, v.y, v.z, a.vel.x * .35 + R(1.5), a.vel.y * .35 + 2.5, a.vel.z * .35 + R(1.5), 1.3, 2.6, 1.3); }
      if (a.dip > 0 && a.gs > 3) { const k = Math.min(1, a.gs / 55), q = clamp(a.t.length / 40, .5, 1.6), z = R(.3) * a.t.length, i = Math.random() < .5 ? -1 : 1; for (let m = 0; m < 3; m++) { p(i * (1 + Math.random()) * q, a.body[5].p.y + .4, z + R(3)).addScaledVector(a.vel, f); s.puff(v.x, this.h(v.x, v.z) + .2, v.z, a.vel.x * .45 - Math.cos(a.hdg * .01745) * -i * (3 + 13 * k) * Math.random(), (2 + 12 * k) * (.4 + Math.random()), a.vel.z * .45 + Math.sin(a.hdg * .01745) * i * (3 + 13 * k) * Math.random(), (.7 + 1.5 * k) * q, 1.1 + k, -1); } } }
  }
  zt(B, x) { const W = B.W; let i = 0; while (i < W.length - 2 && x > W[i + 1][0]) i++; const a = W[i], b = W[i + 1], f = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[2] + a[3] * .8 + (b[2] + b[3] * .8 - a[2] - a[3] * .8) * f - B.cg; }
  clear() {
    for (let i = this.old.length - 1; i >= 0; i--) { const [q, m, p] = this.old[i]; if (m) { if (!Array.isArray(q.material)) q.material.dispose(); q.material = m; } else q.material.clippingPlanes = p ?? null; } for (let i = this.geo.length - 1; i >= 0; i--) { const [q, g, n] = this.geo[i]; q.geometry = g; n.dispose(); }
    for (const G of this.add) { G.removeFromParent(); G.children.forEach(m => m.geometry.dispose()); } for (const p of this.P) { this.scene.remove(p.P); p.f.children.forEach(m => [].concat(m.material).forEach(q => q.dispose())); } this.old = []; this.geo = []; this.add = []; this.P = []; this.L = [];
  }
}
