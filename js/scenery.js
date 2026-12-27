// 카메라 둘레의 입체 건물과 나무. 땅 무늬(world.js)에 그려진 건물·숲과 같은 자리에 세우고, 멀어지면 무늬로 자연스럽게 이어진다
import * as T from '../lib/three.module.js';
import { clamp, smooth, rng, inPoly } from './geo.js?v=2f74caf7';
import { Buildings } from './buildings.js?v=2f74caf7';
const X0 = -272000, Y0 = -312000, S = 24000, fr = v => v - Math.floor(v);
// 화질별 [보이는 거리 m]: 60 m 넘는 빌딩, 고층, 저층, 나무 / 나무 간격
const RAD = { sk: [10000, 13000, 16000], hi: [2400, 4200, 7000], lo: [900, 1500, 2400], tr: [650, 1000, 1500] }, GAP = [19, 15, 12.5], CELL = { sk: 2000, hi: 1000, lo: 500, tr: 500 };
function boxGeo(roof) { // 밑면이 0, 높이 1인 상자. roof: 옥상 설비 / 박공지붕
  const p = [], n = [], q = (a, b, c, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1; for (const e of [a, b, c, a, c, d]) { p.push(...e); n.push(N[0] / l, N[1] / l, N[2] / l); } };
  const box = (x, z, y0, y1, w, d) => { const a = x - w, b = x + w, c = z - d, e = z + d; q([a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e]); q([b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c]); q([b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e]); q([a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c]); q([a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c]); };
  box(0, 0, -.12, 1, .5, .5); if (roof) { box(.0, .22, 1, 1.07, .3, .1); box(0, -.22, 1, 1.07, .3, .1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
}
function gableGeo() { // 박공지붕 집
  const g = boxGeo(false), p = [...g.attributes.position.array], n = [...g.attributes.normal.array]; p.length = n.length = 24 * 3; for (let i = 1; i < p.length; i += 3) if (p[i] > .5) p[i] = .62;
  const t = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N); p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) n.push(...N.map(q => q / l)); };
  const e = .56, y = .6, A = [-e, y, e], B = [e, y, e], C = [e, y, -e], D = [-e, y, -e], E = [-e, 1, 0], F = [e, 1, 0]; t(A, B, F); t(A, F, E); t(C, D, E); t(C, E, F); t(B, C, F); t(D, A, E);
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return o;
}
function treeGeo(k) { // k 0: 활엽수(둥근 수관), 1: 침엽수(원뿔 두 겹)
  const p = [], n = [], c = [], r = rng(k + 4), add = (a, sh) => { for (const [x, y, z] of a) { p.push(x, y, z); const l = Math.hypot(x, .35, z) || 1; n.push(x / l * .8, .6, z / l * .8); const v = sh ?? .5 + y * .62; c.push(v, v, v); } };
  const tr = (y1, w) => { for (let i = 0; i < 3; i++) { const a = i * 2.094, b = a + 2.094, A = [Math.cos(a) * w, 0, Math.sin(a) * w], B = [Math.cos(b) * w, 0, Math.sin(b) * w], P = [0, y1, 0]; add([B, A, P], .28); } };
  if (k) { tr(.3, .05); for (const [y0, y1, w] of [[.16, .72, .5], [.48, 1, .34]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + y0 * 3, b = a + 1.0472; add([[Math.cos(b) * w, y0, Math.sin(b) * w], [Math.cos(a) * w, y0, Math.sin(a) * w], [0, y1, 0]]); } }
  else { tr(.45, .06); const R = [[.22, .3], [.5, .5], [.8, .38]].map(([y, w], j) => Array.from({ length: 6 }, (_, i) => { const a = (i + j * .5) / 6 * 6.2832, q = w * (.85 + r() * .3); return [Math.cos(a) * q, y + (r() - .5) * .08, Math.sin(a) * q]; })), top = [.03, 1, .02], bot = [0, .16, 0]; for (let i = 0; i < 6; i++) { const m = (i + 1) % 6; add([R[0][m], R[0][i], R[1][i]]); add([R[0][m], R[1][i], R[1][m]]); add([R[1][m], R[1][i], R[2][m]]); add([R[1][i], R[2][i], R[2][m]]); add([R[2][m], R[2][i], top]); add([R[0][i], R[0][m], bot], .35); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
export class Scenery {
  constructor(world, tex) { // tex: {dense, low, forest} 무늬를 그릴 때 쓴 건물 자리와 숲 무늬
    this.w = world; this.B = new Buildings(world); this.tx = tex; this.cells = { sk: new Map(), hi: new Map(), lo: new Map(), tr: new Map() }; this.root = new T.Group(); world.scene.add(this.root); this.night = world.uNight; this.uR = { sk: { value: 1 }, hi: { value: 1 }, lo: { value: 1 }, tr: { value: 1 } };
    const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LUT[i] = v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; } const F = this.fo = new Float32Array(512 * 512); for (let i = 0; i < F.length; i++) F[i] = LUT[tex.forest[i * 4 + 1]];
    const fade = `vec3 ip=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; float fd=smoothstep(uR,uR*.78,distance(ip,cameraPosition)); transformed.y*=fd; if(fd<.002) transformed=vec3(0.);`;
    const bm = (key, bay, poly) => { const m = new T.MeshLambertMaterial({ vertexColors: !!poly }); m.onBeforeCompile = s => { s.uniforms.uR = this.uR[key]; s.uniforms.uNight = this.night; s.vertexShader = (poly ? 'attribute vec4 aB; ' : '') + 'uniform float uR; varying vec3 vB,vN; varying float vS,vH;\n' + s.vertexShader.replace('#include <begin_vertex>', poly ? `#include <begin_vertex>
 vB=aB.xyx; vH=aB.z; vS=aB.w; vN=normal; float fd=smoothstep(uR,uR*.78,distance((modelMatrix*vec4(position,1.)).xyz,cameraPosition)); transformed.y-=max(aB.y,0.)*(1.-fd); if(fd<.002) transformed=vec3(0.);` : `#include <begin_vertex>\n vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vB=position*sc; vH=sc.y; vN=normal; vS=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.311); ${fade}`);
      s.fragmentShader = 'uniform float uNight; varying vec3 vB,vN; varying float vS,vH; float gW,gL;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        gW=0.; gL=0.; vec3 roofC=diffuseColor.rgb;
        if(vN.y<.4&&vB.y<vH*1.001){ diffuseColor.rgb=mix(roofC,vec3(.62,.6,.56),${key !== 'lo' ? '.45' : '.72'}); vec2 g=vec2((abs(vN.x)>.5?vB.z:vB.x)/${bay}+20.,vB.y/2.9); vec2 f=fract(g), i=floor(g), w=fwidth(g); float d=max(w.x,w.y);
          float bl=step(.12,vS)*${key !== 'lo' ? 'step(.55,vS)' : '0.'}; vec2 a=smoothstep(vec2(.14,.26)-w,vec2(.14,.26)+w,f)*(1.-smoothstep(vec2(.86,.8)-w,vec2(.86,.8)+w,f)); gW=mix(a.x*a.y,.36,smoothstep(.45,1.1,d)); float band=mix(smoothstep(.3-w.y,.3+w.y,f.y)*(1.-smoothstep(.82-w.y,.82+w.y,f.y)),.5,smoothstep(.45,1.1,w.y)); gW=mix(gW,band*.9,bl);
          gW*=step(vB.y,vH-.6); vec3 gc=mix(vec3(.09,.12,.15),vec3(.2,.27,.34),fract(i.y*.37+vS)*.5+.2); diffuseColor.rgb=mix(diffuseColor.rgb,gc,gW*.82); diffuseColor.rgb*=.72+.28*smoothstep(0.,9.,vB.y);
          float h=fract(sin(dot(i+floor(vS*97.),vec2(12.98,78.23)))*43758.5); gL=gW*mix(step(.62,h),.34,smoothstep(.5,1.4,d)); }
        else diffuseColor.rgb*=.92;`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=uNight*gL*mix(vec3(1.,.74,.42),vec3(.82,.9,1.),step(.6,vS))*.62;`); }; return m; };
    const tm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); tm.onBeforeCompile = s => { s.uniforms.uR = this.uR.tr; s.vertexShader = 'uniform float uR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + fade); };
    this.g = { slab: boxGeo(true), box: boxGeo(false), gab: gableGeo(), t0: treeGeo(0), t1: treeGeo(1) }; this.m = { sk: bm('sk', '3.4'), hi: bm('hi', '3.4'), lo: bm('lo', '2.6'), tr: tm }; this.mp = { sk: bm('sk', '3.4', 1), hi: bm('hi', '3.4', 1), lo: bm('lo', '2.6', 1) }; this.m.sk.customProgramCacheKey = () => 'ih'; this.mp.sk.customProgramCacheKey = this.mp.hi.customProgramCacheKey = () => 'ph'; this.mp.lo.customProgramCacheKey = () => 'pl';
    const [c, g] = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; return [c, c.getContext('2d', { willReadFrequently: true })]; })(); this.cv = c; this.cg = g;
  }
  // 지형 셰이더와 같은 식으로 도시·숲 정도를 구한다
  at(x, y, o) {
    const w = this.w, F = this.fo, n = y - Y0, e = x - X0, f = (L, a, b) => F[(Math.min(511, fr(b / L) * 512 | 0)) * 512 + Math.min(511, fr(a / L) * 512 | 0)], n1 = f(6000, e, n), n2 = (f(1200, e, n) + f(1200, e + 7, n + 5) + f(1200, e - 6, n + 7) + f(1200, e + 2, n - 8)) / 4, nz = n1 + n2 - .62;
    const G = w.grid, a = clamp(e / G.C, 1, G.NX - 3), b = clamp(n / G.C, 1, G.NY - 3), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * G.NX + i, H = w.H, W = w.forest, m = (A, k) => (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + G.NX] * (1 - u) + A[k + G.NX + 1] * u) * v;
    const gx = (m(H, k + 1) - m(H, k - 1)) / 500 * 2.3, gy = (m(H, k + G.NX) - m(H, k - G.NX)) / 500 * 2.3; o.sl = 1 - 1 / Math.sqrt(gx * gx + gy * gy + 1);
    const cv = w.coverLerp(x, y); o.wt = cv[1] + nz * .12; const ue = cv[0] + nz * .55; o.u = smooth(.36, .5, ue) * (1 - smooth(.1, .2, o.sl)); o.d = smooth(.72, .98, cv[0] + (n1 - .33) * .5); o.f = smooth(.34, .6, m(W, k) / 255 + nz * .5 + smooth(.12, .3, o.sl) * .5); return o;
  }
  // 도로·철도·강이 지나는 자리 지도 (한 변 L m)
  mask(x, y, L) {
    const g = this.cg, R = this.w.roads, k = 256 / L; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; const cx = x + L / 2, cy = y + L / 2, key = Math.floor((cy - Y0) / S) * 100 + Math.floor((cx - X0) / S), ox = X0 + key % 100 * S, oy = Y0 + Math.floor(key / 100) * S;
    for (const [M, has] of [[R.a, R.ia], [R.b, R.ib]]) { if (!has.has(key)) continue; const d = M.get(key); if (!d) return null; if (!d.bb) { const B = d.bb = new Uint16Array(d.L * 4); for (let i = 0; i < d.L; i++) { let a = 65535, b = 65535, c = 0, e = 0; for (let j = d.o[i]; j < d.o[i + 1]; j++) { a = Math.min(a, d.x[j]); b = Math.min(b, d.y[j]); c = Math.max(c, d.x[j]); e = Math.max(e, d.y[j]); } B.set([a, b, c, e], i * 4); } }
      const x0 = (x - ox) * 2 - 60, y0 = (y - oy) * 2 - 60, x1 = x0 + L * 2 + 120, y1 = y0 + L * 2 + 120, B = d.bb; for (let i = 0; i < d.L; i++) { if (B[i * 4] > x1 || B[i * 4 + 1] > y1 || B[i * 4 + 2] < x0 || B[i * 4 + 3] < y0 || d.c[i] & 32) continue; g.beginPath(); for (let j = d.o[i]; j < d.o[i + 1]; j++) g.lineTo((d.x[j] * .5 + ox - x) * k, (d.y[j] * .5 + oy - y) * k); if (d.c[i] === 20) g.fill(); else if (d.c[i] !== 21) { g.lineWidth = Math.max(1.4, (Math.max(d.w[i] / 4, 4) + 3) * k); g.stroke(); } } }
    const Q = this.B.has(x + 1, y + 1) && L <= 500 && this.B.cell(x, y, L); if (Q?.D) { const D = Q.D, ax = D.ox - x, ay = D.oy - y; for (const i of Q.R) { const a = D.a[i] / 256 * Math.PI, c = Math.cos(a), s = Math.sin(a), w = D.w[i] * .25 + 2, h = D.d[i] * .25 + 2, X = D.x[i] + ax, Y = D.y[i] + ay; g.beginPath(); for (const [e, f] of [[-w, -h], [w, -h], [w, h], [-w, h]]) g.lineTo((X + e * c - f * s) * k, (Y + e * s + f * c) * k); g.fill(); } g.lineWidth = 3 * k; for (const p of Q.P) { g.beginPath(); for (const v of p.p) g.lineTo((v[0] + ax) * k, (v[1] + ay) * k); g.closePath(); g.fill(); g.stroke(); } }
    const D = g.getImageData(0, 0, 256, 256).data; return (a, b) => { const i = (a - x) * k | 0, j = (b - y) * k | 0; return i >= 0 && j >= 0 && i < 256 && j < 256 && D[(j * 256 + i) * 4] > 90; };
  }
  make(kind, ci, cj) {
    const L = CELL[kind], x0 = X0 + ci * L, y0 = Y0 + cj * L, w = this.w, r = rng(ci * 7919 + cj * 104729 + 13), o = {}, out = { slab: [], box: [], gab: [], t0: [], t1: [] }; if (x0 > 286000 || y0 < Y0 + 500) return [];
    let near = null, nd = 1e9; for (const p of w.data) { const d = Math.hypot(p.x - x0 - L / 2, p.y - y0 - L / 2); if (d < p.rad + 4500) { near = p; nd = Math.max(0, d - p.rad * .75); } }
    const real = this.B.has(x0 + 1, y0 + 1); if (!this.B.ix) return null; if (!real && kind === 'sk') return []; if (real && kind !== 'tr') return this.real(kind, x0, y0, L); if (real && !this.B.cell(x0, y0, L)) return null;
    // 도시도 숲도 없는 칸은 도로 지도를 그리지 않고 넘긴다
    let any = false; for (let i = 0; i < 6 && !any; i++) for (let j = 0; j < 6; j++) { this.at(x0 + (i + .5) * L / 6, y0 + (j + .5) * L / 6, o); if (kind === 'tr' ? w.terrainHeight(x0 + (i + .5) * L / 6, y0 + (j + .5) * L / 6) > .5 : o.u > .2) { any = true; break; } } if (!any) return [];
    const M = this.mask(x0, y0, L); if (!M) return null;
    const free = (x, y) => !M(x, y) && !(near && inPoly(x, y, near.world)), put = (k, x, y, sx, h, sz, rot, c) => { const z = w.terrainHeight(x, y); if (z > .6) out[k].push(x - x0, z, y0 - y, sx, h, sz, rot, c[0], c[1], c[2]); };
    if (kind !== 'tr') for (const [list, D, dn] of [[this.tx.dense, 2000, 1], [this.tx.low, 1500, 0]]) {
      if (kind === 'hi' && !dn) continue; const k = D / 1024, a0 = Math.floor((x0 - X0) / D), b0 = Math.floor((y0 - Y0) / D);
      for (let b = b0; b * D < y0 - Y0 + L; b++) for (let a = a0; a * D < x0 - X0 + L; a++) { const ox = X0 + a * D, oy = Y0 + b * D; for (const [px, py, pw, ph, t, c] of list) {
        if ((t < 2) !== (kind === 'hi')) continue; const X = ox + (px + pw / 2) * k, Y = oy + (py + ph / 2) * k; if (X < x0 || Y < y0 || X >= x0 + L || Y >= y0 + L) continue; this.at(X, Y, o); if (o.u < .55 || o.wt > .4 || o.sl > .16 || (o.d > .5) !== !!dn) continue;
        const cap = near ? 9 + nd / 28 : 999, W = pw * k, Hh = ph * k, h0 = fr(Math.sin(px * 12.9 + py * 78.2 + a * 3.7 + b * 9.1) * 43758.5);
        if (t === 0) { // 아파트: 긴 판상형을 두 동으로 나눈다
          const v = Hh > W, l = v ? Hh : W, s = v ? W : Hh, bl = fr(Math.sin(Math.floor(px / 64) * 91.7 + Math.floor(py / 64) * 47.3 + a * 13.1 + b * 7.7) * 9871.3), fl = Math.min(cap, (12 + Math.floor(bl * 14)) * 2.9 + (h0 > .7 ? 8.7 : 0)); for (const q of [-1, 1]) { const len = l / 2 - 5, cx = X + (v ? 0 : q * l / 4), cy = Y + (v ? q * l / 4 : 0); let ok = true; for (let e = -.5; e <= .5; e += .25) for (const f of [-.5, .5]) if (!free(cx + (v ? f * s : e * len), cy + (v ? e * len : f * s))) ok = false; if (ok) put('slab', cx, cy, v ? s : len, fl, v ? len : s, 0, c); } }
        else { const H = t === 1 ? Math.min(cap, 16 + h0 * h0 * 88) : Math.min(cap, 4 + h0 * (dn ? 11 : 7)); if (![[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, 0]].every(([e, f]) => free(X + e * W * .95, Y + f * Hh * .95))) continue; put(t === 1 ? 'box' : H < 7 && h0 > .12 ? 'gab' : 'box', X, Y, W, H, Hh, 0, c); }
      } }
    }
    else { const s = GAP[w.q]; for (let y = y0; y < y0 + L; y += s) for (let x = x0; x < x0 + L; x += s) { const a = x + r() * s, b = y + r() * s, q = r(), z = r(), v = r(); this.at(a, b, o); if (o.wt > .42) continue; const pr = o.f > .5 ? .93 * (1 - o.u) : o.u > .4 ? .05 : .012; if (q > pr || !free(a, b)) continue; if (!real && o.u > .4 && this.built(a, b, o.d > .5)) continue; const con = v > (o.f > .5 ? .62 : .8), h = (o.f > .5 ? 7 : 5) + z * 6, c = con ? [.055 + z * .02, .11 + z * .03, .05] : [.085 + v * .05, .15 + z * .05, .05]; put(con ? 't1' : 't0', a, b, h * (con ? .62 : .9), h, h * (con ? .62 : .9), v * 6.28, c); } }
    return this.inst(kind, out, x0, y0, L);
  }
  // 실제 건물 한 칸
  real(kind, x0, y0, L) {
    const Q = this.B.cell(x0, y0, L); if (!Q) return null; if (!Q.D) return []; const w = this.w, D = Q.D, out = { slab: [], box: [], gab: [] }, cls = (h, big) => h >= 60 ? 'sk' : h >= 17 || big ? 'hi' : 'lo', z = (x, y) => w.terrainHeight(x, y);
    for (const i of Q.R) { const h = D.h[i], a = D.w[i] * .5, b = D.d[i] * .5; if (cls(h, a * b > 1100) !== kind) continue; const X = D.ox + D.x[i], Y = D.oy + D.y[i], r = D.a[i] / 256 * Math.PI, c = D.c[i]; let g = z(X, Y); if (Math.max(a, b) > 24) { const e = Math.max(a, b) / 2, t = a > b ? r : r + Math.PI / 2, u = Math.cos(t) * e, v = Math.sin(t) * e; g = Math.min(g, z(X + u, Y + v), z(X - u, Y - v)); } if (g < .6) continue;
      const k = D.kd[i] === 'apt' && h > 24 ? 'slab' : D.kd[i] === 'low' && h < 6 && a * b < 170 && (D.x[i] * 7.3 + D.y[i] * 3.1) % 1 < .55 ? 'gab' : 'box'; out[k].push(X - x0, g, y0 - Y, a, k === 'gab' ? h * 1.25 : h, b, r, c[0], c[1], c[2]); }
    const res = this.inst(kind, out, x0, y0, L), P = Q.P.filter(p => cls(p.h, p.ar > 1100) === kind), m = P.length ? this.B.mesh(P, D, x0, y0, this.mp[kind], z) : null; if (m) { m.position.set(x0, 0, -y0); m.matrixAutoUpdate = false; m.updateMatrix(); res.push(m); } return res;
  }
  inst(kind, out, x0, y0, L) {
    const res = [], Mx = this.m[kind]; for (const g in out) { const A = out[g], n = A.length / 10; if (!n) continue; const me = new T.InstancedMesh(this.g[g], Mx, n), E = me.instanceMatrix.array, C = new Float32Array(n * 3); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const p = i * 10, e = i * 16, c = Math.cos(A[p + 6]), s = Math.sin(A[p + 6]); E[e] = c * A[p + 3]; E[e + 2] = -s * A[p + 3]; E[e + 5] = A[p + 4]; E[e + 8] = s * A[p + 5]; E[e + 10] = c * A[p + 5]; E[e + 1] = E[e + 4] = E[e + 3] = E[e + 6] = E[e + 7] = E[e + 9] = E[e + 11] = 0; E[e + 12] = A[p]; E[e + 13] = A[p + 1]; E[e + 14] = A[p + 2]; E[e + 15] = 1; lo = Math.min(lo, A[p + 1]); hi = Math.max(hi, A[p + 1] + A[p + 4]); C[i * 3] = A[p + 7]; C[i * 3 + 1] = A[p + 8]; C[i * 3 + 2] = A[p + 9]; }
      me.instanceColor = new T.InstancedBufferAttribute(C, 3); me.position.set(x0, 0, -y0); me.matrixAutoUpdate = false; me.updateMatrix(); me.boundingSphere = new T.Sphere(new T.Vector3(L / 2, (lo + hi) / 2, -L / 2), Math.hypot(L * .75, (hi - lo) / 2)); res.push(me); }
    return res;
  }
  built(x, y, dense) { const D = dense ? 2000 : 1500, k = 1024 / D, px = fr((x - X0) / D) * 1024, py = fr((y - Y0) / D) * 1024, I = dense ? (this.i1 ||= this.index(this.tx.dense)) : (this.i0 ||= this.index(this.tx.low)); return (I[(py >> 6) * 16 + (px >> 6)] || []).some(q => px > q[0] - 2.5 * k && px < q[0] + q[2] + 2.5 * k && py > q[1] - 2.5 * k && py < q[1] + q[3] + 2.5 * k); }
  index(L) { const I = []; for (const q of L) (I[(q[1] >> 6) * 16 + (q[0] >> 6)] ||= []).push(q); return I; }
  update(cam, all) {
    const w = this.w, x = cam.position.x, y = -cam.position.z, agl = cam.position.y - Math.max(0, w.terrainHeight(x, y)); if (!w.roads.ia) return; this.B.update(x, y, cam.position.y);
    let budget = all ? 1e9 : 3; const t0 = performance.now();
    if (this.q !== w.q) { this.q = w.q; for (const k in this.cells) { for (const [c, m] of this.cells[k]) this.drop(k, c, m); } }
    for (const kind of ['lo', 'tr', 'sk', 'hi']) {
      const R = RAD[kind][w.q], L = CELL[kind], M = this.cells[kind], h = Math.sqrt(Math.max(0, R * R - agl * agl)); this.uR[kind].value = R;
      for (const [k, m] of M) { const d = Math.hypot(m.x - x, m.y - y); if (d > R + L * 2 || agl > R * 1.3) this.drop(kind, k, m); else for (const q of m.o) q.visible = d < h + L * .75; }
      if (!h) continue; const c = [], a = Math.floor((x - X0) / L), b = Math.floor((y - Y0) / L), n = Math.ceil(h / L); for (let j = b - n; j <= b + n; j++) for (let i = a - n; i <= a + n; i++) { if (i < 0 || j < 0) continue; const d = Math.hypot(X0 + (i + .5) * L - x, Y0 + (j + .5) * L - y); if (d < h + L * .6 && !M.has(i * 10000 + j)) c.push([d, i, j]); } c.sort((p, q) => p[0] - q[0]);
      for (const [, i, j] of c) { if (budget <= 0 || !all && performance.now() - t0 > 4) return; const o = this.make(kind, i, j); if (!o) continue; budget--; for (const q of o) this.root.add(q); M.set(i * 10000 + j, { x: X0 + (i + .5) * L, y: Y0 + (j + .5) * L, o }); }
    }
  }
  drop(kind, k, m) { for (const q of m.o) { this.root.remove(q); if (q.userData.own) q.geometry.dispose(); else q.dispose(); } this.cells[kind].delete(k); }
}
