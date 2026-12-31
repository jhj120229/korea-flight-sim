import * as T from '../lib/three.module.js';
import { canvas, tex } from './world.js?v=43e0c3a1';
import { dress, nightDress } from './dressing.js?v=43e0c3a1';
import { Solids } from './solid.js?v=43e0c3a1';
import { rng, clamp, D2R, R2D, norm360, inPoly } from './geo.js?v=43e0c3a1';
class Geo { // 정점 누적기
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; this.c = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); if (c) this.c.push(...c); return this.p.length / 3 - 1; }
  quad(a, b, c, d, n, uv, col) { const k = [a, b, c, d].map((q, i) => this.v(q[0], q[1], q[2], n[0], n[1], n[2], uv[i][0], uv[i][1], col)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  flat(P, s, u, v, w, h) { } // reserved
  ribbon(a, b, w, s = 20, e = 0) { // 지면 띠 (x,y=북)
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2, A = [a[0] - ux * e, a[1] - uy * e], B = [b[0] + ux * e, b[1] + uy * e];
    const Q = [[A[0] - nx, A[1] - ny], [B[0] - nx, B[1] - ny], [B[0] + nx, B[1] + ny], [A[0] + nx, A[1] + ny]], k = Q.map(q => this.v(q[0], 0, -q[1], 0, 1, 0, q[0] / s, q[1] / s)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  disc(c, r, s = 20, n = 12) { const k = this.v(c[0], 0, -c[1], 0, 1, 0, c[0] / s, c[1] / s), o = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r; o.push(this.v(x, 0, -y, 0, 1, 0, x / s, y / s)); } for (let i = 0; i < n; i++) this.i.push(k, o[i], o[(i + 1) % n]); }
  poly(P, H = [], s = 20, y = 0) {
    const a = P.map(q => new T.Vector2(q[0], q[1])), h = H.map(r => r.map(q => new T.Vector2(q[0], q[1]))); if (T.ShapeUtils.isClockWise(a)) a.reverse(); h.forEach(r => { if (!T.ShapeUtils.isClockWise(r)) r.reverse(); });
    const f = T.ShapeUtils.triangulateShape(a, h), all = a.concat(...h), b = this.p.length / 3; all.forEach(q => this.v(q.x, y, -q.y, 0, 1, 0, q.x / s, q.y / s)); f.forEach(t => this.i.push(b + t[0], b + t[1], b + t[2])); return [a, h];
  }
  walls(P, y0, y1, us, vs) { let d = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < .01) continue; const n = [(b.y - a.y) / L, 0, (b.x - a.x) / L]; this.quad([a.x, y0, -a.y], [b.x, y0, -b.y], [b.x, y1, -b.y], [a.x, y1, -a.y], n, [[d / us, 0], [(d + L) / us, 0], [(d + L) / us, (y1 - y0) / vs], [d / us, (y1 - y0) / vs]]); d += L; } }
  box(cx, cy, cz, sx, sy, sz, rot = 0, col) { const c = Math.cos(rot), s = Math.sin(rot), f = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c], N = (x, y, z) => [x * c + z * s, y, -x * s + z * c]; const X = sx / 2, Y = sy / 2, Z = sz / 2, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.quad(f(-X, -Y, Z), f(X, -Y, Z), f(X, Y, Z), f(-X, Y, Z), N(0, 0, 1), uv, col); this.quad(f(X, -Y, -Z), f(-X, -Y, -Z), f(-X, Y, -Z), f(X, Y, -Z), N(0, 0, -1), uv, col); this.quad(f(X, -Y, Z), f(X, -Y, -Z), f(X, Y, -Z), f(X, Y, Z), N(1, 0, 0), uv, col); this.quad(f(-X, -Y, -Z), f(-X, -Y, Z), f(-X, Y, Z), f(-X, Y, -Z), N(-1, 0, 0), uv, col); this.quad(f(-X, Y, Z), f(X, Y, Z), f(X, Y, -Z), f(-X, Y, -Z), N(0, 1, 0), uv, col); this.quad(f(-X, -Y, -Z), f(X, -Y, -Z), f(X, -Y, Z), f(-X, -Y, Z), N(0, -1, 0), uv, col); }
  mesh(mat, ro = 0) { if (!this.i.length) return new T.Group(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); const m = new T.Mesh(g, mat); m.renderOrder = ro; return m; }
}
export { Geo };
function noiseTex(base, amp, n, joints, seed) {
  const [c, g] = canvas(512), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { const v = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * amp})`; const s = .6 + Math.pow(r(), 3) * 3.2; g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * (.4 + r() * .6), r() * 3, 0, 7); g.fill(); }
  if (joints) { g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } }
  return tex(c);
}
function grassMat() { // 가까이서는 풀결, 멀리서는 얼룩이 보이게 두 크기를 겹친다
  const [c, g] = canvas(512), r = rng(1); g.fillStyle = '#74884e'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const v = r(), x = r() * 512, y = r() * 512, a = -1.57 + (r() - .5) * 1.6, l = 3 + r() * 7; g.strokeStyle = `rgba(${70 + v * 105 | 0},${92 + v * 88 | 0},${44 + v * 48 | 0},.5)`; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const [d, h] = canvas(256), q = rng(8); h.fillStyle = '#808080'; h.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const x = q() * 256, y = q() * 256, s = 10 + q() * 34, v = q() > .5 ? 255 : 0; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const G = h.createRadialGradient(x + a, y + b, 0, x + a, y + b, s); G.addColorStop(0, `rgba(${v},${v},${v},.17)`); G.addColorStop(1, `rgba(${v},${v},${v},0)`); h.fillStyle = G; h.fillRect(x + a - s, y + b - s, 2 * s, 2 * s); } }
  const m = new T.MeshLambertMaterial({ map: tex(c) }), t = tex(d, true, false); m.onBeforeCompile = s => { s.uniforms.tG = { value: t }; s.fragmentShader = 'uniform sampler2D tG;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 gu=vMapUv*7.5; vec3 g0=texture2D(map,gu).rgb; float k1=texture2D(tG,vMapUv*.31).g, k2=texture2D(tG,vMapUv*.047+.3).g, st=smoothstep(-.25,.25,sin(vMapUv.x*7.4)); diffuseColor.rgb*=g0*(.62+.46*k1+.34*k2)*mix(vec3(1.),vec3(1.12,1.02,.82),smoothstep(.45,.75,k1*.5+k2*.5))*(.97+.06*st);`); }; return m;
}
let M;
export function materials() {
  if (M) return M;
  const dec = (o, k) => new T.MeshLambertMaterial({ ...o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 4 });
  const [fc, fg] = canvas(256, 256), [ec, eg] = canvas(256, 256), r = rng(9);
  fg.fillStyle = '#c9ced2'; fg.fillRect(0, 0, 256, 256); eg.fillStyle = '#000'; eg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) { const gr = fg.createLinearGradient(0, 14, 0, 236); gr.addColorStop(0, '#7fa3ba'); gr.addColorStop(.5, '#4d6f87'); gr.addColorStop(1, '#35505f'); fg.fillStyle = gr; fg.fillRect(i * 64 + 3, 14, 58, 104); fg.fillRect(i * 64 + 3, 126, 58, 112); const v = r(); eg.fillStyle = v > .25 ? '#ffdfae' : '#6a7f90'; eg.globalAlpha = .55 + v * .45; eg.fillRect(i * 64 + 3, 14, 58, 104); eg.fillRect(i * 64 + 3, 126, 58, 112); }
  const [hc, hg] = canvas(128); hg.fillStyle = '#d4d8da'; hg.fillRect(0, 0, 128, 128); hg.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 16; i++) hg.fillRect(i * 8, 0, 2, 128);
  M = {
    grass: grassMat(),
    skirt: new T.MeshLambertMaterial({ color: 0x8a8578, side: T.DoubleSide }),
    apron: dec({ map: noiseTex('#aba8a0', .06, 3000, true, 2) }, 1), shoulder: dec({ map: noiseTex('#7b7a77', .07, 3500, false, 3) }, 1.5), taxi: dec({ map: noiseTex('#918f8a', .07, 3000, true, 4) }, 2),
    rwy: dec({ map: noiseTex('#5b5a58', .09, 5200, false, 5) }, 3), rubber: dec({ color: 0x1c1c1e, transparent: true, opacity: .32 }, 4), white: dec({ color: 0xf2f2ee }, 5), yellow: dec({ color: 0xe8b21a }, 4), black: dec({ color: 0x2c2d2e }, 3.5), red: dec({ color: 0xc02a22 }, 5),
    glass: new T.MeshStandardMaterial({ map: tex(fc), emissiveMap: tex(ec), emissive: 0xffffff, emissiveIntensity: 0, roughness: .28, metalness: .25 }),
    roof: new T.MeshStandardMaterial({ color: 0xdfe3e6, roughness: .55, metalness: .15 }), hang: new T.MeshStandardMaterial({ map: tex(hc), roughness: .7 }), grey: new T.MeshStandardMaterial({ color: 0xb8bec3, roughness: .6 }), dark: new T.MeshStandardMaterial({ color: 0x22303a, roughness: .15, metalness: .4 }), vc: new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }),
  };
  return M;
}
const lightMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { px: { value: 1 }, fogD: { value: 0 }, night: { value: 0 }, t: { value: 0 } },
  vertexShader: `attribute vec3 color; attribute vec2 k; uniform float px,fogD,night,t; varying vec3 c; varying float a;
  void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=-p.z; float s=k.x*mix(.55,1.,night);
  gl_PointSize=clamp(s*420./max(d,1.),1.3,11.*s)*px; a=exp(-d*fogD*.8)*mix(k.x<.75?.0:.4,1.,night)*clamp(s*2600./max(d,1.),.12,1.); if(k.y>0.){ float f=fract(t*2.-k.y); a*=f<.12?1.:0.; gl_PointSize*=1.8; } c=color; }`,
  fragmentShader: `varying vec3 c; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; float i=smoothstep(1.,.0,r); gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.45,.0,r)*.7),i*a);
  #include <colorspace_fragment>
  }` });
export function runwayEnds(p) { // 양방향 활주로 끝단 목록 (월드 좌표)
  const o = []; for (const r of p.runways) for (const [id, a, b] of [[r.a, r.p, r.q], [r.b, r.q, r.p]]) o.push({ id, apt: p, x: p.x + a[0], y: p.y + a[1], hdg: norm360(Math.atan2(b[0] - a[0], b[1] - a[1]) * R2D), len: r.len, w: r.w, elev: p.elev, r });
  return o;
}
export class Airport {
  constructor(p, scene, q) { this.p = p; this.scene = scene; this.q = q; this.g = null; }
  build() {
    const p = this.p, m = materials(), g = this.g = new T.Group(); g.position.set(p.x, p.elev, -p.y); const r = rng(p.x | 0);
    const gr = new Geo(); const [B] = gr.poly(p.boundary, [], 60); const gm = gr.mesh(m.grass, -19); g.add(gm); const sk = new Geo(); sk.walls(B, -Math.min(p.elev + 25, 45), 0, 10, 10); const sm = sk.mesh(m.skirt, -19); g.add(sm);
    const ap = new Geo(), tx = new Geo(), sh = new Geo(), yl = new Geo(), bk = new Geo(), rw = new Geo(), wh = new Geo(), rb = new Geo(), rd = new Geo();
    p.aprons.forEach(a => (a.f ? sh : ap).poly(a.p, a.h, 30)); p.ribs.forEach(([a, b, w]) => { ap.ribbon(a, b, w, 30); ap.disc(a, w / 2, 30, 20); ap.disc(b, w / 2, 30, 20); });
    p.taxi.forEach(t => { for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i]; if (t.w) { sh.ribbon(a, b, t.w + 14, 30); tx.ribbon(a, b, t.w, 30); } bk.ribbon(a, b, .75); yl.ribbon(a, b, .32, 20, .1); } if (t.w) t.p.forEach(c => { sh.disc(c, t.w / 2 + 7, 30, 14); tx.disc(c, t.w / 2, 30, 14); }); });
    const L = [], add = (x, y, h, c, s = 1, ph = 0) => L.push([x, h, -y, c, s, ph]); const W = [1, .93, .8], Y = [1, .72, .2], RD = [1, .12, .08], GN = [.1, 1, .45], BL = [.2, .4, 1];
    this.papi = [];
    p.runways.forEach(R => {
      const a = R.p, b = R.q, len = Math.hypot(b[0] - a[0], b[1] - a[1]); sh.ribbon(a, b, R.w + 15, 30, 60); rw.ribbon(a, b, R.w, 24, 0);
      for (const [id, s, e] of [[R.a, a, b], [R.b, b, a]]) {
        const ux = (e[0] - s[0]) / len, uy = (e[1] - s[1]) / len, P = (d, o) => [s[0] + ux * d + uy * o, s[1] + uy * d - ux * o], bar = (G, d, o, l, w) => G.ribbon(P(d, o), P(d + l, o), w);
        const n = R.w >= 60 ? 8 : 6; for (let i = 0; i < n; i++) for (const k of [-1, 1]) bar(wh, 6, k * (2.7 + i * 3.4), 30, 1.8);
        bar(wh, 0, 0, .1, .1); wh.ribbon(P(1.2, -R.w / 2 + 1), P(1.2, R.w / 2 - 1), 1.8);
        for (const k of [-1, 1]) { bar(wh, 400, k * (R.w >= 60 ? 12.5 : 10), 50, 8); for (const [d, c] of [[150, 3], [300, 2], [600, 2], [750, 1], [900, 1]]) for (let i = 0; i < c; i++) bar(wh, d, k * (10 + i * 3.3), 22.5, 2.2); bar(rb, 260, k * 4.6, 620, 3.2); bar(rb, 330, k * 5, 420, 5); bar(rb, 240, k * 2.6, 900, 6); }
        // 활주로 번호
        const [c, x] = canvas(256, 384); x.fillStyle = '#f4f4f0'; x.textAlign = 'center'; x.font = '900 190px Arial Narrow, Arial, sans-serif'; const num = id.replace(/\D/g, ''), let_ = id.replace(/\d/g, ''); x.save(); x.translate(128, let_ ? 160 : 270); x.scale(1, 1.05); x.fillText(num, 0, 0); if (let_) x.fillText(let_, 0, 185); x.restore();
        const G = new Geo(), q0 = P(44, -11), q1 = P(44, 11), q2 = P(77, 11), q3 = P(77, -11), ks = [q0, q1, q2, q3].map((q, i) => G.v(q[0], 0, -q[1], 0, 1, 0, [0, 1, 1, 0][i], [0, 0, 1, 1][i])); G.i.push(ks[0], ks[1], ks[2], ks[0], ks[2], ks[3]);
        const nm = m.white.clone(); nm.map = tex(c, false); nm.transparent = true; g.add(G.mesh(nm, -9));
        // 등화
        for (let o = -R.w / 2; o <= R.w / 2 + .1; o += 3) { add(...P(-2, o), .3, GN, 1.1); add(...P(len + 2.5, o), .3, RD, .9); }
        for (let i = 1; i <= 30; i++) { const d = -i * 30; if (i % 1 === 0) for (const o of [-1.5, 0, 1.5]) add(...P(d, o), .5, W, 1.15); add(...P(d, 0), .6, [1, 1, 1], 2.0, (30 - i) / 30 + .001); if (i === 10) for (let o = 4; o <= 15; o += 2.5) { add(...P(d, o), .5, W, 1.1); add(...P(d, -o), .5, W, 1.1); } if (i < 10) for (const o of [9, 10.5, 12]) { add(...P(d, o), .5, RD, .9); add(...P(d, -o), .5, RD, .9); } }
        for (let d = 30; d <= 900; d += 30) for (const k of [-1, 1]) for (const o of [9, 10.5, 12]) add(...P(d, k * o), .15, W, .7);
        const pp = []; for (let i = 0; i < 4; i++) { const q = P(310, -(R.w / 2 + 15 + i * 9)); pp.push([q[0], -q[1]]); } this.papi.push({ s, ux, uy, pp });
      }
      const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, P = (d, o) => [a[0] + ux * d + uy * o, a[1] + uy * d - ux * o];
      for (let d = 95; d < len - 125; d += 50) wh.ribbon(P(d, 0), P(d + 30, 0), .9);
      for (const k of [-1, 1]) { wh.ribbon(P(0, k * (R.w / 2 - .8)), P(len, k * (R.w / 2 - .8)), .9); for (let d = 30; d < len; d += 60) add(...P(d, k * (R.w / 2 + 2)), .4, d < 600 || d > len - 600 ? Y : W, 1); }
      for (let d = 15; d < len; d += 30) add(...P(d, .6), .1, W, .6);
    });
    p.taxi.forEach(t => { if (!t.w) return; for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += 30) add(a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, .1, GN, .42); } });
    [[ap, m.apron, -18], [sh, m.shoulder, -17], [tx, m.taxi, -16], [bk, m.black, -15], [yl, m.yellow, -14], [rw, m.rwy, -13], [rb, m.rubber, -12], [wh, m.white, -11]].forEach(([G, mt, o]) => g.add(G.mesh(mt, o)));
    g.children.forEach(c => c.receiveShadow = true);
    // 건물
    const gl = new Geo(), rf = new Geo(), hg = new Geo(), gy = new Geo(), dk = new Geo();
    const off = (P, d) => P.map((c, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], e1 = c.clone().sub(a).normalize(), e2 = b.clone().sub(c).normalize(), n = new T.Vector2(e1.y + e2.y, -e1.x - e2.x), k = Math.max(n.lengthSq() / 2, .5); return c.clone().addScaledVector(n, d / k); });
    p.terminals.forEach(t => { const A = Math.abs(T.ShapeUtils.area(t.p.map(q => new T.Vector2(...q)))), H = t.l ? Math.max(t.l * 6.5, 11) : A > 15000 ? 22 : 9, tmp = new Geo(), [o, h] = tmp.poly(t.p, t.h); gl.walls(o, 0, H, 24, 11); h.forEach(q => gl.walls(q, 0, H, 24, 11));
      const o2 = off(o, 1.8), h2 = h.map(q => off(q, 1)); rf.poly(o2.map(v => [v.x, v.y]), h2.map(q => q.map(v => [v.x, v.y])), 20, H + 1.4); rf.walls(o2, H, H + 1.4, 10, 10); h2.forEach(q => rf.walls(q, H, H + 1.4, 10, 10)); 
      // 지붕 설비
      let bx = o.reduce((a, v) => [Math.min(a[0], v.x), Math.min(a[1], v.y), Math.max(a[2], v.x), Math.max(a[3], v.y)], [1e9, 1e9, -1e9, -1e9]); const P2 = o.map(v => [v.x, v.y]); for (let i = 0; i < A / 700; i++) { const x = bx[0] + r() * (bx[2] - bx[0]), y = bx[1] + r() * (bx[3] - bx[1]); if (inPoly(x, y, P2) && !h.some(q => inPoly(x, y, q.map(v => [v.x, v.y]))) && [[9, 0], [-9, 0], [0, 9], [0, -9]].every(d => inPoly(x + d[0], y + d[1], P2))) gy.box(x, H + 2.6, -y, 4 + r() * 7, 2.4, 4 + r() * 5, r() * 3); }
      t.H = H; });
    p.hangars.forEach(t => { const A = Math.abs(T.ShapeUtils.area(t.p.map(q => new T.Vector2(...q)))), H = clamp(Math.sqrt(A) * .22, 7, 32), tmp = new Geo(), [o] = tmp.poly(t.p, t.h); hg.walls(o, 0, H, 12, 12); rf.poly(o.map(v => [v.x, v.y]), [], 20, H); t.H = H; });
    const tw = p.towers.slice(); if (p.id === 'RKSI') tw.unshift([p.twr0[0], p.twr0[1], 100]); if (!tw.length && p.terminals.length) { const t = p.terminals.reduce((a, b) => a.p.length > b.p.length ? a : b), rr = p.runways[0], mid = [(rr.p[0] + rr.q[0]) / 2, (rr.p[1] + rr.q[1]) / 2], q = t.p.reduce((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) > Math.hypot(b[0] - mid[0], b[1] - mid[1]) ? a : b), l = Math.hypot(q[0] - mid[0], q[1] - mid[1]); const a0 = Math.atan2(q[1] - mid[1], q[0] - mid[0]), clear = (x, y) => Math.min(...p.stands.map(s => { const h = s[2] * Math.PI / 180, f = clamp((s[0] - x) * Math.sin(h) + (s[1] - y) * Math.cos(h), 0, 90); return Math.hypot(s[0] - Math.sin(h) * f - x, s[1] - Math.cos(h) * f - y); }), ...p.taxi.flatMap(w => w.p.slice(1).map((c, i) => { const a = w.p[i], X = c[0] - a[0], Y = c[1] - a[1], f = clamp(((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1), 0, 1); return Math.hypot(a[0] + X * f - x, a[1] + Y * f - y); }))); let o = null; for (const v of [q, ...t.p]) for (const d of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.2, -2.2]) { const x = v[0] + Math.cos(a0 + d) * 45, y = v[1] + Math.sin(a0 + d) * 45, c = Math.min(clear(x, y), 52); if (p.terminals.some(k => inPoly(x, y, k.p))) continue; if (!o || c > o[3] + 1) o = [x, y, 48, c]; } tw.push(o.slice(0, 3)); }
    tw.forEach(t => { const H = t[2] || 55, c = (r1, r2, h, y, mt) => { const q = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 20), mt); q.position.set(t[0], y, -t[1]); g.add(q); q.castShadow = false; }; c(3.6, 4.6, H - 9, (H - 9) / 2, m.grey); c(8, 4.2, 4, H - 7.5, m.roof); c(8.6, 7.4, 4.2, H - 3.4, m.dark); c(9.2, 9.2, .8, H - .9, m.roof); c(.25, .4, 9, H + 4, m.grey); add(t[0], t[1], H + 9, RD, 1.4); });
    const sol = this.sol = new Solids(); for (const [L, n] of [[p.terminals, '터미널'], [p.hangars, '격납고']]) for (const t of L) sol.add({ k: 'b', n, P: t.p, h: t.h, y0: 0, y1: t.H + 1.4 }); for (const t of tw) { const H = t[2] || 55; for (const [r, y0, y1] of [[4.7, 0, H - 9], [9, H - 9, H], [.5, H, H + 9]]) sol.add({ k: 'b', n: '관제탑', x: t[0], y: t[1], r, y0, y1 }); }
    [[gl, m.glass], [rf, m.roof], [hg, m.hang], [gy, m.grey], [dk, m.dark]].forEach(([G, mt]) => { const q = G.mesh(mt); q.receiveShadow = true; g.add(q); });
    this.socks = dress(p, g, Geo, add, sol);
    // 등화 포인트
    const geo = new T.BufferGeometry(), N = L.length, pp = new Float32Array(N * 3), cc = new Float32Array(N * 3), kk = new Float32Array(N * 2); L.forEach((l, i) => { pp.set([l[0], l[1], l[2]], i * 3); cc.set(l[3], i * 3); kk.set([l[4], l[5]], i * 2); });
    geo.setAttribute('position', new T.BufferAttribute(pp, 3)); geo.setAttribute('color', new T.BufferAttribute(cc, 3)); geo.setAttribute('k', new T.BufferAttribute(kk, 2)); sol.lt = geo.attributes.k; this.lm = lightMat(); const pts = new T.Points(geo, this.lm); pts.renderOrder = 20; g.add(pts);
    const n = this.papi.length * 4, pg = new T.BufferGeometry(), a1 = new Float32Array(n * 3), a2 = new Float32Array(n * 3), a3 = new Float32Array(n * 2); let i = 0; this.papi.forEach(e => e.pp.forEach(q => { a1.set([q[0], .8, q[1]], i * 3); a2.set([1, 1, 1], i * 3); a3.set([2.4, 0], i * 2); i++; }));
    pg.setAttribute('position', new T.BufferAttribute(a1, 3)); pg.setAttribute('color', new T.BufferAttribute(a2, 3)); pg.setAttribute('k', new T.BufferAttribute(a3, 2)); this.pg = new T.Points(pg, this.lm); this.pg.renderOrder = 21; g.add(this.pg);
    this.parked = new T.Group(); g.add(this.parked); this.scene.add(g);
  }
  update(cam, world, px) {
    const p = this.p, d = Math.hypot(cam.position.x - p.x, -cam.position.z - p.y);
    if (d < 45000 && !this.g) { this.build(); if (this.onBuild) this.onBuild(this); }
    if (!this.g) return; this.g.visible = d < 60000; if (!this.g.visible) return; this.parked.visible = d < 9000;
    const u = this.lm.uniforms; u.px.value = px; u.fogD.value = world.scene.fog.density; u.night.value = Math.max(world.night, world.vis < 6000 ? .7 : 0); u.t.value = world.uT.value; M.glass.emissiveIntensity = world.night * .42; nightDress(world.night); const wn = world.wind || [0, 0]; for (const s of this.socks) { s.rotation.y = (90 - wn[0] - 180 + Math.sin(world.uT.value * 1.3 + s.position.x) * 4) * D2R; s.userData.e.rotation.z = -(1 - clamp(wn[1] / 15, 0, 1)) * 1.35; }
    const X = cam.position.x - p.x, Y = -cam.position.z - p.y, H = cam.position.y - p.elev, C = this.pg.geometry.attributes.color; let i = 0;
    for (const e of this.papi) { const dist = -((X - e.s[0]) * e.ux + (Y - e.s[1]) * e.uy) + 310, a = Math.atan2(H, dist) * R2D; for (const lim of [2.5, 2.83, 3.17, 3.5].reverse()) { const w = dist > 0 && a > lim; C.setXYZ(i, 1, w ? .97 : .06, w ? .9 : .04); i++; } }
    C.needsUpdate = true;
  }
}
