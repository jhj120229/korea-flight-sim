// 부딪히는 것들: 기체의 실제 모양(동체, 날개, 꼬리, 엔진)과 건물·탑승교·장비·조명탑·관제탑·시내 건물이 닿았는지 살핀다
// 공항 안의 물체는 공항 좌표(x 동, y 북, m)로 두고 높이는 공항 표고부터 잰다
import { SHAPE } from './aircraft.js?v=08d9b54b';
import { TYPES } from './types.js?v=08d9b54b';
import { inPoly, clamp, D2R } from './geo.js?v=08d9b54b';
const H = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const seg = (S, v, k) => { let i = 0; while (i < S.length - 2 && v > S[i + 1][k]) i++; const a = S[i], b = S[i + 1], t = clamp((v - a[k]) / (b[k] - a[k] || 1), 0, 1); return a.map((q, j) => lerp(q, b[j] ?? q, t)); };
// ---------- 기체 모양 ----------
// tubes: [앞뒤 위치, x, y, 반폭, 반높이] 단면, wings: [x, y, 앞전, 시위, 두께비], fins: 같은 꼴을 y로 따라간다
const bodies = new Map();
export function body(id) {
  if (bodies.has(id)) return bodies.get(id); const s = SHAPE[id], t = TYPES[id], cg = s.cg, tubes = [], wings = [], fins = [];
  if (s.tubes) { for (const b of s.tubes) tubes.push({ two: !!b.two, st: b.st.map(q => [q[0], q[1], q[2], q[3], q[4]]) }); for (const f of s.fins) fins.push(f.s.map(q => [(f.x || 0) + q[0], ...q.slice(1, 5)])); if (s.swing) wings.push(s.glove.map(q => q.slice(0, 5))); }
  else { tubes.push({ st: s.fus.map(q => [q[0], 0, (q[2] + q[3]) / 2, q[1], (q[2] - q[3]) / 2]) }); for (const e of s.engs || [s.eng]) if (e.s !== undefined) tubes.push({ e: true, two: e.x > .1, st: [[e.s, e.x, e.y, e.r, e.r], [e.s + e.L * .6, e.x, e.y, e.r, e.r], [e.s + e.L, e.x, e.y, e.r * .5, e.r * .5]] }); fins.push(s.fin.map(q => [0, q[0], q[1], q[2], q[3]])); if (s.wlet) wings.push([s.wing[s.wing.length - 1], ...s.wlet].map(q => q.slice(0, 5))); }
  wings.push(s.wing.map(q => q.slice(0, 5)), s.stab.map(q => q.slice(0, 5)));
  let tg = 'f'; const P = [], put = (x, y, z, r, two) => { P.push([x, y, z - cg, r, tg]); if (two && x > .05) P.push([-x, y, z - cg, r, tg]); }, st = Math.max(.9, t.span / 44);
  for (const b of tubes) { tg = !s.tubes && b !== tubes[0] ? 'e' : 'f'; const S = b.st, L = S[S.length - 1][0]; for (let z = S[0][0]; z <= L + .01;) { const q = seg(S, z, 0), r = Math.min(q[3], q[4]), e = q[4] - r; for (const k of e > .3 ? [-e, e] : [0]) put(q[1], q[2] + k, z, r, b.two); if (z >= L) break; z = Math.min(L, z + Math.max(.6, r * .8)); } }
  for (const W of wings) { tg = W === wings[wings.length - 1] ? 's' : 'w'; const a = W[0][0], b = W[W.length - 1][0], n = Math.max(1, Math.ceil((b - a) / st)); for (let i = 0; i <= n; i++) { const q = seg(W, lerp(a, b, i / n), 0), r = Math.max(.18, q[3] * q[4] * .45), m = Math.max(2, Math.ceil(q[3] / 2.6)); for (let k = 0; k <= m; k++) put(q[0], q[1], q[2] + r * .6 + (q[3] - r * 1.2) * k / m, r, true); } }
  tg = 'v'; for (const F of fins) { const a = F[0][1], b = F[F.length - 1][1], n = Math.max(1, Math.ceil((b - a) / st)); for (let i = 0; i <= n; i++) { const q = seg(F, lerp(a, b, i / n), 1), r = .22; for (let k = 0; k <= 2; k++) put(q[0], q[1], q[2] + r + (q[3] - r * 2) * k / 2, r, true); } }
  const g = t.gear, gy = -g.main[1] - .2, feet = [[g.main[0], g.main[1] + .6, g.main[2], .5, 'g'], [-g.main[0], g.main[1] + .6, g.main[2], .5, 'g'], [g.nose[0], g.nose[1] + .5, g.nose[2], .4, 'g']];
  // 길을 고를 때 쓰는 성긴 점: 날개 끝과 앞전, 기수, 꼬리
  const W = s.wing, ln = [], tip = W[W.length - 1]; for (const k of [-1, 1]) { for (const f of [.45, .72, .9]) { const q = seg(W, tip[0] * f, 0); ln.push([k * q[0], q[1], q[2] - cg, .4], [k * q[0], q[1], q[2] + q[3] - cg, .4]); } ln.push([k * (t.span / 2 - .3), tip[1], tip[2] + tip[3] * .5 - cg, .5]); const q = s.stab[s.stab.length - 1]; ln.push([k * q[0], q[1], q[2] + q[3] * .6 - cg, .4]); }
  for (const z of [0, .05, .16, .3, .6, .8, 1]) ln.push([0, z === 1 ? .8 : -.2, s.L * z - cg, z && z < 1 ? 1 : .2]);
  const wg = s.wing.map(q => q.slice(0, 5)), sb = s.stab.map(q => q.slice(0, 5)), o = { id, cg, L: s.L, W: wg, S: sb, hs: Math.max(t.span / 2, wg[wg.length - 1][0]), hb: sb[sb.length - 1][0], fy: [Math.min(...fins.map(f => f[0][1])), Math.max(...fins.map(f => f[f.length - 1][1]))], tubes, wings, fins, pts: P, probe: ln, feet, gy, R: Math.max(...P.map(q => H(q[0], q[1], q[2]) + q[3])) }; bodies.set(id, o); return o;
}
// 기체 좌표의 공 (x, y, z, r)이 기체에 닿는지
export function inBody(B, x, y, z, r, dm) { // 닿은 부위 이름('f' 동체, 'e' 엔진, 'w', 's', 'v')이나 false. dm: 이미 떨어져 나간 부분
  const a = Math.abs(x), s = z + B.cg; if (s < -r - 2 || s > B.L + r + 4) return false;
  for (const t of B.tubes) { const S = t.st; if (s < S[0][0] - r || s > S[S.length - 1][0] + r) continue; const q = seg(S, s, 0), u = (t.two ? a : x) - (t.two ? q[1] : 0), v = y - q[2]; if ((u / (q[3] + r)) ** 2 + (v / (q[4] + r)) ** 2 < 1) return t.e ? 'e' : 'f'; }
  for (const W of B.wings) { const tl = W === B.wings[B.wings.length - 1]; if (a > W[W.length - 1][0] + r || dm && a - r > (tl ? dm.s : dm.w)[x > 0 ? 1 : 0] * (tl ? B.hb : B.hs)) continue; const q = seg(W, a, 0); if (s > q[2] - r && s < q[2] + q[3] + r && Math.abs(y - q[1]) < q[3] * q[4] * .5 + .08 + r) return tl ? 's' : 'w'; }
  for (const F of B.fins) { if (dm && y - r > dm.fy || y < F[0][1] - r || y > F[F.length - 1][1] + r) continue; const q = seg(F, y, 1); if (s > q[2] - r && s < q[2] + q[3] + r && Math.abs((q[0] ? a : x) - q[0]) < .15 + r) return 'v'; } return false;
}
// ---------- 물체 하나: 다각형(P) 또는 원(r) 기둥 ----------
export const box = (x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), X = l / 2, Y = w / 2; return [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].map(([f, q]) => [x + f * c + q * s, y + f * s - q * c]); }; // a: 동쪽에서 반시계
export function make(o) { if (o.P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of o.P) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } o.x = (a + c) / 2; o.y = (b + d) / 2; o.R = H(c - a, d - b) / 2; } else o.R = o.r; return o; }
const edge = (P, x, y) => { let m = 1e18; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1]; let t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const u = a[0] + dx * t - x, v = a[1] + dy * t - y; m = Math.min(m, u * u + v * v); } return Math.sqrt(m); };
const within = (s, x, y) => inPoly(x, y, s.P) && !(s.h || []).some(q => inPoly(x, y, q));
export const gap = (s, x, y) => s.P ? within(s, x, y) ? 0 : Math.min(edge(s.P, x, y), ...(s.h || []).map(q => edge(q, x, y))) : Math.max(0, H(x - s.x, y - s.y) - s.r); // 물체까지의 거리
const touch = (s, x, y, z, r) => { if (z + r < s.y0 || z - r > s.y1) return false; const dx = x - s.x, dy = y - s.y, q = s.R + r; if (dx * dx + dy * dy > q * q) return false; return s.P ? within(s, x, y) || edge(s.P, x, y) < r || (s.h || []).some(e => edge(e, x, y) < r) : true; };
// ---------- 공항 하나의 물체들 ----------
export class Solids {
  constructor() { this.L = []; this.G = new Map(); this.J = []; this.off = []; this.mesh = {}; this.lt = null; this.on = new Set(); }
  // 자리 하나(40 m 칸) 가까이에 있는 건물만 모아 둔다. 길을 고를 때 수천 자리를 빠르게 본다
  walls(x, y) { const i = Math.floor(x / 40), j = Math.floor(y / 40), k = i * 8192 + j; let w = (this.wc ||= new Map()).get(k); if (!w) { const X = i * 40 + 20, Y = j * 40 + 20; w = []; for (const s of this.near(X, Y, 80)) if (s.k === 'b' && gap(s, X, Y) < 80) w.push(s); this.wc.set(k, w); } return w; }
  add(o) { this.wc = null; this.L.push(make(o)); this.put(o); return o; }
  put(o) { const C = 80; o.c = []; for (let i = Math.floor((o.x - o.R) / C); i <= Math.floor((o.x + o.R) / C); i++) for (let j = Math.floor((o.y - o.R) / C); j <= Math.floor((o.y + o.R) / C); j++) { const k = i * 4096 + j; o.c.push(k); this.G.has(k) ? this.G.get(k).add(o) : this.G.set(k, new Set([o])); } }
  take(o) { for (const k of o.c) this.G.get(k)?.delete(o); }
  near(x, y, r) { const C = 80, o = new Set(); for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++) for (const s of this.G.get(i * 4096 + j) || []) if (!s.off && H(s.x - x, s.y - y) < s.R + r) o.add(s); return o; }
  // 기종 id를 (x, y)에 진행 방향 h(북에서 시계, rad)로 세웠을 때 닿는 물체들. fix: 치울 수 없는 것(건물)만 성긴 점으로 본다
  at(id, x, y, h, m = 0, fix = false, out = null) {
    const B = body(id), N = fix ? this.walls(x, y) : this.near(x, y, B.R + m); if (!(N.size ?? N.length)) return out || false; const s = Math.sin(h), c = Math.cos(h);
    for (const o of N) { if (o.J?.off) continue; if (o.R > 40 && gap(o, x, y) > B.R + m) continue; for (const q of fix ? B.probe : B.pts) if (touch(o, x + q[0] * c - q[2] * s, y - q[0] * s - q[2] * c, q[1] + B.gy, q[3] + m)) { if (!out) return true; out.add(o); break; } if (!fix && !out?.has(o)) for (const q of B.feet) if (touch(o, x + q[0] * c - q[2] * s, y - q[0] * s - q[2] * c, q[1] + B.gy, q[3] + m)) { if (!out) return true; out.add(o); break; } }
    return out || false;
  }
  // ---------- 치우기와 되돌리기 ----------
  attr(k, n = 'position') { return this.mesh[k]?.geometry?.attributes[n]; }
  hide(s) {
    if (s.off) return; s.off = true; this.off.push(s); s.old = []; for (const [k, a, b] of s.rng || []) { const t = this.attr(k); if (!t || b <= a) continue; s.old.push([k, a, t.array.slice(a, b)]); for (let i = a + 3; i < b; i += 3) for (let e = 0; e < 3; e++) t.array[i + e] = t.array[a + e]; t.addUpdateRange(a, b - a); t.needsUpdate = true; }
    if (s.li && this.lt) { for (const i of s.li) this.lt.array[i * 2] = 0; this.lt.needsUpdate = true; }
  }
  restore() { // 새 비행을 시작할 때 모두 제자리로
    for (const s of this.off) { s.off = false; for (const [k, a, v] of s.old) { const t = this.attr(k); t.array.set(v, a); t.addUpdateRange(a, v.length); t.needsUpdate = true; } if (s.li && this.lt) { for (const i of s.li) this.lt.array[i * 2] = s.lz; this.lt.needsUpdate = true; } } this.off = [];
    for (const j of this.J) if (j.th || j.sc !== 1 || j.off) { j.off = false; j.gt = j.gs = undefined; this.pose(j, 0, 1); } this.on.clear();
  }
  // 탑승교: 기둥(A)을 중심으로 돌리고 길이를 줄인다
  bridge(j) { Object.assign(j, { th: 0, sc: 1, off: false }); j.S = j.segs.map(q => this.add({ k: 'j', n: '탑승교', P: q.P, y0: q.y0, y1: q.y1, J: j })); this.J.push(j); }
  turn(j, P, th, sc) { const c = Math.cos(th), s = Math.sin(th), [ux, uy] = j.u; return P.map(([X, Y]) => { const x = X - j.A[0], y = Y - j.A[1], f = x * ux + y * uy, d = f > 2 ? 2 + (f - 2) * sc - f : 0, a = x + ux * d, b = y + uy * d; return [j.A[0] + a * c - b * s, j.A[1] + a * s + b * c]; }); }
  pose(j, th, sc) {
    j.th = th; j.sc = sc; const c = Math.cos(th), s = Math.sin(th), [ux, uy] = j.u, [ax, ay] = j.A; j.old ||= {};
    for (const [k, a, b] of j.rng) { const t = this.attr(k), n = this.attr(k, 'normal'); if (!t || b <= a) continue; const o = j.old[k] ||= [t.array.slice(a, b), n.array.slice(a, b)]; for (let i = 0; i < b - a; i += 3) { const x = o[0][i] - ax, y = -o[0][i + 2] - ay, f = x * ux + y * uy, d = f > 2 ? 2 + (f - 2) * sc - f : 0, X = x + ux * d, Y = y + uy * d; t.array[a + i] = ax + X * c - Y * s; t.array[a + i + 2] = -(ay + X * s + Y * c); const p = o[1][i], q = -o[1][i + 2]; n.array[a + i] = p * c - q * s; n.array[a + i + 2] = -(p * s + q * c); } for (const e of [t, n]) { e.addUpdateRange(a, b - a); e.needsUpdate = true; } }
    j.S.forEach((q, i) => { this.take(q); q.P = this.turn(j, j.segs[i].P, th, sc); make(q); this.put(q); });
  }
  // 탑승교를 비켜 세울 자리를 고른다. free(다각형, y0, y1): 그 자리가 비었는지
  dodge(j, free, slow) {
    let g = null; out: for (const a of [0, 10, 20, 30, 42, 55, 70, 85, 100, 120, 145]) for (const sc of [1, .8, .62, .5]) for (const k of a ? [1, -1] : [1]) { const th = k * a * D2R; if (j.segs.every(q => free(this.turn(j, q.P, th, sc), q.y0, q.y1))) { g = [th, sc]; break out; } }
    if (!g) { j.off = true; for (const q of j.S) this.hide(q); this.hide({ rng: j.rng, k: 'x' }); return; } if (!slow) return this.pose(j, ...g); [j.gt, j.gs] = g; this.on.add(j);
  }
  get busy() { return this.on.size > 0; }
  update(dt) { for (const j of this.on) { const m = (a, b, r) => a + clamp(b - a, -r * dt, r * dt), sc = m(j.sc, j.gs, .11), th = Math.abs(sc - j.gs) < .02 || j.gs > .95 ? m(j.th, j.gt, .16) : j.th; this.pose(j, th, sc); if (th === j.gt && sc === j.gs) this.on.delete(j); } }
}
// 자세 A의 기체와 자세 B의 기체가 m보다 가까운지 (땅 위, [x, y, h])
export function overlap(ia, a, ib, b, m = 0) {
  const A = body(ia), B = body(ib); if (H(a[0] - b[0], a[1] - b[1]) > A.R + B.R + m) return false; const s = Math.sin(b[2]), c = Math.cos(b[2]), S = Math.sin(a[2]), C = Math.cos(a[2]), dy = B.gy - A.gy;
  for (const q of B.pts) { const x = b[0] + q[0] * c - q[2] * s - a[0], y = b[1] - q[0] * s - q[2] * c - a[1]; if (inBody(A, x * C - y * S, q[1] + dy, -(x * S + y * C), q[3] + m)) return true; } return false;
}
// ---------- 따로 만든 유명 건물 ----------
const LM = [[-35046, 168261, .12, '롯데월드타워', 1, [[0, 42, 46], [42, 200, 35], [200, 340, 31], [340, 440, 26], [440, 500, 21], [500, 555, 16]]], [151791, -92140, .35, '엘시티', 1, [[0, 412, 33]]], [-45117, 172615, 0, 'N서울타워', 0, [[0, 6, 13], [6, 103, 6.5], [103, 136, 14.5], [136, 205, 3.4], [205, 236, 1]]], [139417, -98915, 0, '부산타워', 0, [[0, 5, 9], [5, 86, 4.2], [86, 112, 9.2], [112, 119, 1.5]]], [96114, -15804, 0, '83타워', 0, [[0, 14, 26], [14, 32, 10], [32, 112, 7], [112, 156, 17], [156, 202, 2.4]]]];
// 이미 떨어져 나간 자리인지
export const lost = (d, B, q) => !!d && (q[4] === 'w' ? Math.abs(q[0]) > d.w[q[0] > 0 ? 1 : 0] * B.hs : q[4] === 's' ? Math.abs(q[0]) > d.s[q[0] > 0 ? 1 : 0] * B.hb : q[4] === 'v' && q[1] > d.fy);
// ---------- 비행 중 판정 ----------
export class Hits {
  constructor(world, apts) { this.w = world; this.apts = apts; this.reset(); }
  reset() { this.x = 1e9; this.N = []; this.skip = null; this.t = 0; }
  city(X, Y, r, far = 150) { // 시내 건물: 화면에 그리는 것과 같은 자료와 같은 땅 높이를 쓴다
    const B = this.w.scenery?.B, out = []; if (!B?.ix) return out; const z = (x, y) => this.w.terrainHeight(x, y), seen = new Set();
    for (let y = Math.floor((Y - r) / 500) * 500; y <= Y + r; y += 500) for (let x = Math.floor((X - r) / 500) * 500; x <= X + r; x += 500) { const D = B.t.get(B.key(x + 1, y + 1)); if (!D) continue; const i = Math.floor((x + 1 - D.ox) / 500), j = Math.floor((y + 1 - D.oy) / 500), c = j * 16 + i; if (i < 0 || j < 0 || i > 15 || j > 15) continue;
      for (let q = D.cs[c]; q < D.cs[c + 1]; q++) { const h = D.h[q]; if (!h) continue; const a = D.w[q] * .5, b = D.d[q] * .5, x0 = D.ox + D.x[q], y0 = D.oy + D.y[q], R = H(a, b) / 2; if (H(x0 - X, y0 - Y) > far + R) continue; const t = D.a[q] / 256 * Math.PI; let g = z(x0, y0); if (Math.max(a, b) > 24) { const e = Math.max(a, b) / 2, u = a > b ? t : t + Math.PI / 2; g = Math.min(g, z(x0 + Math.cos(u) * e, y0 + Math.sin(u) * e), z(x0 - Math.cos(u) * e, y0 - Math.sin(u) * e)); } if (g < .6) continue; const co = Math.cos(t), si = Math.sin(t); out.push(make({ k: 'c', n: '건물', P: [[-a, -b], [a, -b], [a, b], [-a, b]].map(([e, f]) => [x0 + (e * co - f * si) / 2, y0 + (e * si + f * co) / 2]), y0: g - 3, y1: g + h })); }
      for (let q = D.pc[c]; q < D.pc[c + 1]; q++) { const p = D.P[q]; if (!p || seen.has(p)) continue; seen.add(p); const P = p.p.map(v => [D.ox + v[0], D.oy + v[1]]), s = make({ k: 'c', n: '건물', P, y0: 0, y1: 0 }); if (H(s.x - X, s.y - Y) > far + s.R) continue; let g = 1e9; for (const f of [0, .5, 1]) { const v = P[Math.floor(f * (P.length - 1))]; g = Math.min(g, z(v[0], v[1])); } if (g < .6) continue; s.y0 = g - 3; s.y1 = g + p.h; out.push(s); } }
    return out;
  }
  town(A, X, Y, far) { // 공항 안에 있는 시내 자료 건물도 길을 고를 때 피하게 한다 (X, Y는 월드 좌표)
    const S = A.sol, p = A.p, K = S.tk ||= new Set(); for (const s of this.city(X, Y, far + 30, far)) { const k = Math.round(s.x) + ',' + Math.round(s.y); if (K.has(k) || H(s.x - p.x, s.y - p.y) > p.rad) continue; K.add(k); S.add({ k: 'b', n: '건물', P: s.P.map(v => [v[0] - p.x, v[1] - p.y]), y0: s.y0 - p.elev, y1: s.y1 - p.elev }); }
  }
  gather(X, Y) {
    const o = []; for (const A of this.apts) if (A.sol && Math.abs(A.p.x - X) < A.p.rad + 300 && Math.abs(A.p.y - Y) < A.p.rad + 300) for (const s of A.sol.near(X - A.p.x, Y - A.p.y, 150)) o.push([s, A.p.x, A.p.y, A.p.elev]);
    for (const s of this.city(X, Y, 350)) o.push([s, 0, 0, 0]);
    for (const [x, y, a, n, sq, L] of LM) if (H(x - X, y - Y) < 250) { const g = Math.max(0, this.w.terrainHeight(x, y)) - 1; for (const [y0, y1, r] of L) o.push([make(sq ? { k: 'c', n, P: box(x, y, a, r * 2, r * 2), y0, y1 } : { k: 'c', n, x, y, r, y0, y1 }), 0, 0, g]); } return o;
  }
  point(x, y, z, r = .3) { // 월드 좌표의 점(x 동, y 북, z 높이)이 닿은 물체
    if (H(x - this.x, y - this.y) > 90) { this.x = x; this.y = y; this.N = this.gather(x, y); } for (const [s, ox, oy, oz] of this.N) if (!s.off && !s.J?.off && touch(s, x - ox, y - oy, z - oz, r)) return s; return null;
  }
  // 지금 기체와 닿은 것 하나. 시작할 때 이미 닿아 있던 것(탑승교)은 한 번 떨어진 뒤부터 센다
  check(a) {
    if (a.agl > 640) { this.skip ||= new Set(); return null; } const X = a.pos.x, Y = -a.pos.z, B = body(a.t.id); if (H(X - this.x, Y - this.y) > 50 || (this.t += 1) > 90) { this.x = X; this.y = Y; this.t = 0; this.N = this.gather(X, Y); }
    let W = null, hit = null, Q = null; const dm = a.dm, RK = { f: 5, e: 4, w: 3, s: 2, v: 2, g: 1 }; const first = !this.skip, S = this.skip ||= new Set(), now = first || S.size ? new Set() : null;
    for (const e of this.N) { const [s, ox, oy, oz] = e; if (s.off || s.J?.off || H(s.x + ox - X, s.y + oy - Y) > s.R + B.R || a.pos.y - B.R > s.y1 + oz || a.pos.y + B.R < s.y0 + oz) continue; if (s.R > 40 && gap(s, X - ox, Y - oy) > B.R) continue;
      if (!W) { const { x, y, z, w } = a.q, m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; Q = (a.gearPos > .5 ? [...B.pts, ...B.feet] : B.pts).filter(q => !lost(dm, B, q)); W = Q.map(q => [X + m[0] * q[0] + m[1] * q[1] + m[2] * q[2], Y - m[6] * q[0] - m[7] * q[1] - m[8] * q[2], a.pos.y + m[3] * q[0] + m[4] * q[1] + m[5] * q[2], q[3]]); }
      const id = s.J || s; for (let i = 0; i < W.length; i++) { const q = W[i]; if (!touch(s, q[0] - ox, q[1] - oy, q[2] - oz, q[3] * .92)) continue; if (first) S.add(id); if (now) now.add(id); if (S.has(id)) break; const b = Q[i], k = RK[b[4]]; if (!hit || k > RK[hit.b[4]] || k === RK[hit.b[4]] && b[4] === 'w' && Math.abs(b[0]) < Math.abs(hit.b[0])) hit = { s, id, x: q[0], y: q[2], z: -q[1], b }; } }
    if (S.size) for (const s of S) if (!now.has(s)) S.delete(s); return hit;
  }
}
