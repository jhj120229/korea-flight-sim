// 건물: OpenStreetMap에 등록된 건물과, 등록이 안 된 곳을 도로를 따라 채운 지어낸 건물로 만든 8 km 타일. data-tools/buildings/bld.cpp 참고
import * as T from '../lib/three.module.js';
import { inPoly } from './geo.js?v=08d9b54b';
import { json, gz } from './get.js?v=08d9b54b';
const X0 = -272000, Y0 = -312000, S = 8000, NX = 69, fr = v => v - Math.floor(v);
const lin = a => a.map(s => new T.Color(s).toArray());
const COL = { apt: lin(['#e9e6de', '#e3e4e2', '#ddd5c6', '#d6dadd', '#e6dccb']), tall: lin(['#9fb0bd', '#7f909e', '#b9c0c4', '#a89f92', '#c9c5bb', '#6d7f90']), big: lin(['#c2c7ca', '#b9bcb6', '#d3d0c8', '#7893ab', '#aab0b0', '#c9c3b6', '#98a59c']), mid: lin(['#b8b4aa', '#6f9a82', '#a9aaa8', '#c9c4b9', '#9aa3a8', '#7ea08d', '#b39f8d']), low: lin(['#6d9a80', '#a7a49b', '#8f5f4c', '#c7c3b8', '#5d7f9f', '#7f8a86', '#a66a50', '#8a8f94', '#79a08a']) };
export const SKIP = [[-35046, 168261, 45], [-45117, 172615, 40], [139417, -98915, 30], [96114, -15804, 40], [151791, -92140, 45]]; // landmarks.js가 따로 만드는 곳
const kindOf = (k, h, w, d) => { const a = w * d; return k === 1 && h > 13 ? 'apt' : h > 24 ? 'tall' : k === 2 || a > 900 ? 'big' : h > 8.5 || a > 260 ? 'mid' : 'low'; };
const VS = `precision highp float; attribute vec2 position; attribute vec2 p; attribute vec3 s; attribute vec3 c; uniform vec2 o; uniform float inv,mn; varying vec3 vc; void main(){ float a=s.z*3.14159265; vec2 h=s.xy*255.*.25; vec2 q=position*h, r=vec2(cos(a),sin(a)); vec2 w=p*32767.5+o+vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x); vc=c; gl_Position=h.x*h.y*4.<mn?vec4(2.,2.,0.,1.):vec4(w*inv,0.,1.); }`;
const VP = `precision highp float; attribute vec2 position; attribute vec3 c; uniform vec2 o; uniform float inv; varying vec3 vc; void main(){ vc=c; gl_Position=vec4((position+o)*inv,0.,1.); }`, FS = `precision highp float; varying vec3 vc; void main(){ gl_FragColor=vec4(sqrt(vc),1.); }`;
export class Buildings {
  constructor(world) { this.w = world; this.ix = null; this.t = new Map(); this.busy = 0; this.s = new T.Scene(); this.s.matrixAutoUpdate = false; this.quad = new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); this.idx = new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); }
  async load() { const d = await json('data/bld/index.json'); this.ix = new Set(d.k); }
  key(x, y) { return Math.floor((y - Y0) / S) * 100 + Math.floor((x - X0) / S); }
  has(x, y) { return !!this.ix && x >= X0 && x < 280000 && y >= Y0 && y < 792000; } // 자료 범위(타일 69×138칸). world.js 땅 셰이더의 식과 같아야 한다
  get(x, y) { const k = this.key(x, y), t = this.t.get(k); if (t === undefined) this.ask(k); return t || null; }
  ask(k) {
    if (this.busy >= 4) return; this.busy++; this.t.set(k, null);
    gz(`data/bld/${k}.gz`).then(b => { const d = this.parse(b, k); this.t.set(k, d); this.w.roads.lv[0].stale = this.w.roads.lv[1].stale = true; }).catch(e => { console.warn(e); setTimeout(() => this.t.get(k) === null && this.t.delete(k), 5000); }).finally(() => this.busy--);
  }
  parse(b, key) {
    const u = new Uint32Array(b.buffer, b.byteOffset, 3 + 514), n = u[0], m = u[1], np = u[2], cs = u.slice(3, 260), pc = u.slice(260, 517), ox = X0 + key % 100 * S, oy = Y0 + Math.floor(key / 100) * S; let o = 517 * 4; const take = c => b.subarray(o, o += c), xl = take(n), yl = take(n), hi = take(n), w = take(n), d = take(n), a = take(n), hh = take(n), k = take(n), h0 = take(m), h1 = take(m), pk = take(m), pn = take(m), x0 = take(np), x1 = take(np), y0 = take(np), y1 = take(np);
    const x = new Float32Array(n), y = new Float32Array(n), h = new Float32Array(n), kd = new Array(n), c = new Array(n), P = [], ap = this.w.data.filter(p => Math.hypot(p.x - ox - S / 2, p.y - oy - S / 2) < p.rad + 7000), sk = SKIP.filter(q => Math.hypot(q[0] - ox - S / 2, q[1] - oy - S / 2) < 7000), out = (X, Y) => ap.some(p => inPoly(X, Y, p.world)) || sk.some(q => Math.hypot(q[0] - X, q[1] - Y) < q[2]);
    const pick = (t, X, Y) => { const L = COL[t]; return L[fr(Math.sin((t === 'apt' ? Math.floor(X / 260) * 71 + Math.floor(Y / 260) * 37 : X * 12.99 + Y * 78.2)) * 43758.5) * L.length | 0]; };
    for (let j = 0; j < 256; j++) for (let i = cs[j]; i < cs[j + 1]; i++) { x[i] = (j & 15) * 500 + (xl[i] | (hi[i] & 15) << 8) * .5; y[i] = (j >> 4) * 500 + (yl[i] | (hi[i] >> 4) << 8) * .5; h[i] = hh[i] <= 100 ? hh[i] * .5 : 50 + (hh[i] - 100) * 1.6; const X = ox + x[i], Y = oy + y[i]; if (out(X, Y)) { h[i] = 0; continue; } kd[i] = kindOf(k[i], h[i], w[i] * .5, d[i] * .5); c[i] = pick(kd[i], X, Y); }
    for (let i = 0, q = 0; i < m; i++) { const p = []; let X = 0, Y = 0; for (let e = pn[i]; e--; q++) { X += (x0[q] | x1[q] << 8) << 16 >> 16; Y += (y0[q] | y1[q] << 8) << 16 >> 16; X = X << 16 >> 16; Y = Y << 16 >> 16; p.push([(X & 65535) * .25 - 1000, (Y & 65535) * .25 - 1000]); } const H = (h0[i] | h1[i] << 8) * .25; let ar = 0, mx = 0, my = 0; p.forEach((v, e) => { const z = p[(e + 1) % p.length]; ar += (v[0] * z[1] - z[0] * v[1]) / 2; mx += v[0] / p.length; my += v[1] / p.length; }); if (out(ox + mx, oy + my)) { P.push(null); continue; } const t = kindOf(pk[i], H, ar, 1); P.push({ p, h: H, t, ar, x: mx, y: my, c: pick(t, ox + mx, oy + my), f: T.ShapeUtils.triangulateShape(p.map(v => new T.Vector2(v[0], v[1])), []) }); }
    const D = { ox, oy, n, x, y, w, d, a, h, kd, c, cs, pc, P }; D.m = this.build(D); return D;
  }
  build(D) { // 멀리서 볼 땅 무늬용 지붕
    const u = { o: { value: new T.Vector2() }, inv: { value: 1 }, mn: { value: 0 } }, M = v => new T.RawShaderMaterial({ vertexShader: v, fragmentShader: FS, uniforms: u, depthTest: false, depthWrite: false, side: T.DoubleSide }), out = [], add = (g, m) => { g.boundingSphere = new T.Sphere(new T.Vector3(), 1); const h = new T.Mesh(g, m); h.frustumCulled = false; h.matrixAutoUpdate = false; h.visible = false; this.s.add(h); out.push(h); };
    const p = new Uint16Array(D.n * 2), s = new Uint8Array(D.n * 3), c = new Uint8Array(D.n * 3); let q = 0; for (let i = 0; i < D.n; i++) { if (!D.h[i]) continue; p[q * 2] = D.x[i] * 2; p[q * 2 + 1] = D.y[i] * 2; s[q * 3] = D.w[i]; s[q * 3 + 1] = D.d[i]; s[q * 3 + 2] = D.a[i]; for (let e = 0; e < 3; e++) c[q * 3 + e] = D.c[i][e] * 235; q++; }
    if (q) { const g = new T.InstancedBufferGeometry(), A = (n, a, k) => g.setAttribute(n, new T.InstancedBufferAttribute(a.slice(0, q * k), k, true)); g.setAttribute('position', this.quad); g.setIndex(this.idx); A('p', p, 2); A('s', s, 3); A('c', c, 3); g.instanceCount = q; add(g, M(VS)); }
    const X = [], C = [], I = []; for (const b of D.P) if (b) { const z = X.length / 2; for (const v of b.p) { X.push(v[0], v[1]); C.push(b.c[0] * 235, b.c[1] * 235, b.c[2] * 235); } for (const f of b.f) I.push(z + f[0], z + f[1], z + f[2]); }
    if (I.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(X, 2)); g.setAttribute('c', new T.BufferAttribute(new Uint8Array(C), 3, true)); g.setIndex(I); add(g, M(VP)); } return { u, out };
  }
  // roads.js가 땅 무늬를 새로 그릴 때 같은 자리의 지붕도 그린다
  draw(R, l, size, i, rt) {
    if (i > 1) return; for (const D of this.t.values()) if (D) { const v = D.ox < l.x + size / 2 && D.ox + S > l.x - size / 2 && D.oy < l.y + size / 2 && D.oy + S > l.y - size / 2, m = D.m; for (const h of m.out) h.visible = v; m.u.o.value.set(D.ox - l.x, D.oy - l.y); m.u.inv.value = 2 / size; m.u.mn.value = i ? 90 : 0; } rt.viewport.set(i * l.N, 0, l.N, l.N); rt.scissor.copy(rt.viewport); R.setRenderTarget(rt); R.render(this.s, l.cam ||= new T.Camera());
  }
  update(x, y, alt) {
    if (!this.ix) return; const L = []; const r = alt > 9000 ? 0 : 11000; if (r) for (let j = Math.floor((y - r - Y0) / S); j <= Math.floor((y + r - Y0) / S); j++) for (let i = Math.floor((x - r - X0) / S); i <= Math.floor((x + r - X0) / S); i++) { const k = j * 100 + i; if (i >= 0 && i < NX && j >= 0 && this.ix.has(k) && !this.t.has(k)) L.push([Math.hypot(X0 + (i + .5) * S - x, Y0 + (j + .5) * S - y), k]); }
    L.sort((a, b) => a[0] - b[0]); for (const q of L) this.ask(q[1]);
    if (this.t.size > 14) for (const [k, D] of this.t) if (D && Math.hypot(D.ox + S / 2 - x, D.oy + S / 2 - y) > 30000) { for (const h of D.m.out) { this.s.remove(h); if (h.geometry.isInstancedBufferGeometry) { h.geometry.deleteAttribute('position'); h.geometry.setIndex(null); } h.geometry.dispose(); h.material.dispose(); } this.t.delete(k); }
  }
  // 한 변 L m 칸 안의 건물. 아직 못 받았으면 null
  cell(x, y, L) {
    if (!this.ix.has(this.key(x + 1, y + 1))) return { D: null, R: [], P: [] }; const D = this.get(x + 1, y + 1); if (!D) return null; const a = Math.round((x - D.ox) / 500), b = Math.round((y - D.oy) / 500), k = L / 500, R = [], P = []; for (let j = b; j < b + k; j++) for (let i = a; i < a + k; i++) { const c = j * 16 + i; for (let q = D.cs[c]; q < D.cs[c + 1]; q++) if (D.h[q]) R.push(q); for (let q = D.pc[c]; q < D.pc[c + 1]; q++) if (D.P[q]) P.push(D.P[q]); } return { D, R, P };
  }
  // 외곽이 복잡한 건물을 그대로 세운 모형 (칸의 남서쪽 구석 기준)
  mesh(P, D, x0, y0, mat, z) {
    const p = [], n = [], b = [], c = [], ax = D.ox - x0, ay = D.oy - y0; let lo = 1e9, hi = -1e9; const v = (x, y, h, nx, ny, nz, u, yr, H, s, C) => { p.push(x, h, -y); n.push(nx, ny, nz); b.push(u, yr, H, s); c.push(C[0], C[1], C[2]); };
    for (const q of P) { let g = 1e9; const X = D.ox + q.x, Y = D.oy + q.y; for (const e of [[0, 0], [0, 1], [0, .5]]) { const f = q.p[Math.floor(e[1] * (q.p.length - 1))]; g = Math.min(g, z(D.ox + f[0], D.oy + f[1])); } if (g < .6) continue; const H = q.h, s = fr(X * .137 + Y * .311), C = q.c, t = g + H; lo = Math.min(lo, g); hi = Math.max(hi, t); let u = 0; const N = q.p.length;
      for (let i = 0; i < N; i++) { const a = q.p[i], e = q.p[(i + 1) % N], dx = e[0] - a[0], dy = e[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, nz = dx / l, A = [a[0] + ax, a[1] + ay], E = [e[0] + ax, e[1] + ay], u1 = u + l; for (const [W, h, y] of [[A, u, -2], [E, u1, -2], [E, u1, H], [A, u, -2], [E, u1, H], [A, u, H]]) v(W[0], W[1], g + y, nx, 0, nz, h, y, H, s, C); u = u1; }
      for (const f of q.f) for (const i of f) v(q.p[i][0] + ax, q.p[i][1] + ay, t, 0, 1, 0, 0, H, H, s, C);
      if (H > 26 && inPoly(q.x, q.y, q.p)) { // 옥상 기계실
        const w = Math.min(7, Math.sqrt(q.ar) * .2), cx = q.x + ax, cy = q.y + ay, K = [[-w, -w], [w, -w], [w, w], [-w, w]], N4 = [[0, 1], [1, 0], [0, -1], [-1, 0]];
        for (let i = 0; i < 4; i++) { const a = K[i], e = K[(i + 1) % 4]; for (const [W, y] of [[a, 0], [e, 0], [e, 4.5], [a, 0], [e, 4.5], [a, 4.5]]) v(cx + W[0], cy + W[1], t + y, N4[i][0], .5, N4[i][1], 0, H + y, H, s, C); }
        for (const i of [0, 1, 2, 0, 2, 3]) v(cx + K[i][0], cy + K[i][1], t + 4.5, 0, 1, 0, 0, H, H, s, C); }
    }
    if (!p.length) return null; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aB', new T.Float32BufferAttribute(b, 4)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.computeBoundingSphere(); const m = new T.Mesh(G, mat); m.userData.own = true; return m;
  }
}
