// 실제 도로·철도·강: OpenStreetMap에서 만든 24km 타일을 카메라 둘레 3단계 텍스처에 그려 지형에 입힌다
import * as T from '../lib/three.module.js';
import { clamp, LEAN } from './geo.js?v=3ce1f876';
import { json, gz as gz8 } from './get.js?v=3ce1f876';
const gz = u => gz8(u).then(b => b.buffer);
const X0 = -272000, Y0 = -312000, S = 24000;
// 파일 → {c 종류, w 폭/4m, o 시작, n 점수, x, y}
export function parse(buf) {
  const h = new Uint32Array(buf, 0, 2), L = h[0], N = h[1], b = new Uint8Array(buf, 8), c = b.subarray(0, L), w = b.subarray(L, 2 * L), n = new Uint16Array(L), o = new Uint32Array(L + 1), x = new Uint16Array(N), y = new Uint16Array(N), p = 4 * L; let X = 0, Y = 0;
  for (let i = 0; i < L; i++) { n[i] = b[2 * L + i] | b[3 * L + i] << 8; o[i + 1] = o[i] + n[i]; }
  for (let i = 0; i < N; i++) { x[i] = X = (X + (b[p + i] | b[p + N + i] << 8)) & 65535; y[i] = Y = (Y + (b[p + 2 * N + i] | b[p + 3 * N + i] << 8)) & 65535; }
  return { L, c, w, n, o, x, y };
}
// 그리기용 셰이더. 채널: R 일반도로, G 간선도로(가운데 .72 = 중앙선), B 물, A 철도. 모두 최댓값으로 겹친다
const VS = `precision highp float; attribute vec2 position; attribute vec4 s; attribute vec2 k; uniform vec2 o; uniform float inv,px,top; varying vec2 q; varying float L,hw,kc,fa;
void main(){ float c=k.x*255.; vec2 a=s.xy*32767.5+o, b=s.zw*32767.5+o, d=b-a; L=length(d); d=L>.01?d/L:vec2(1.,0.); float w=k.y*255./8.; hw=max(w,(c<4.5?.85:.6)*px); fa=mix(clamp(w/hw*1.6,0.,1.),1.,c<2.5?.6:.15); float e=hw+px; q=vec2(position.x<0.?-e:L+e,position.y*e); kc=c; vec2 p=a+d*q.x+vec2(-d.y,d.x)*q.y; gl_Position=c>top?vec4(2.,2.,0.,1.):vec4(p*inv,0.,1.); }`;
const FS = `precision highp float; uniform float px; varying vec2 q; varying float L,hw,kc,fa; void main(){ float d=length(vec2(q.x-clamp(q.x,0.,L),q.y)), a=clamp((hw-d)/px+.5,0.,1.); if(a<=0.) discard; a*=fa;
  if(kc>7.5) gl_FragColor=vec4(0.,0.,0.,a); else if(kc>4.5) gl_FragColor=vec4(a,0.,0.,0.); else { if(hw>px*2.2&&kc<2.5&&d<max(.35,px*.5)) a*=.72; gl_FragColor=vec4(0.,a,0.,0.); } }`;
const WV = `precision highp float; attribute vec2 position; uniform vec2 o; uniform float inv; void main(){ gl_Position=vec4((position*32767.5+o)*inv,0.,1.); }`, WF = `precision highp float; void main(){ gl_FragColor=vec4(0.,0.,1.,0.); }`;
const LV = [[5000, 6], [20000, 6], [90000, 3]]; // [한 변 m, 이 종류까지]
export class Roads {
  constructor(scene, q) {
    this.scene = scene; this.a = new Map(); this.b = new Map(); this.busy = 0; this.V = []; this.br = new Map(); this.cam = new T.Camera(); this.s = new T.Scene(); this.s.matrixAutoUpdate = false;
    this.quad = new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2); this.idx = new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
    const N = q ? 2048 : 1024; this.lv = LV.map(([size, top]) => { const t = new T.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); t.texture.anisotropy = 8; return { size, top, N, t, x: 1e9, y: 1e9, u: new T.Vector3(1e9, 1e9, 1 / size), key: '' }; });
    this.roof = new T.WebGLRenderTarget(N * 2, N, { depthBuffer: false, samples: q > 1 && !LEAN ? 4 : 0, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); this.roof.texture.anisotropy = 8; this.roof.scissorTest = true; // 땅 셰이더가 쓰는 그림 수를 줄이려고 두 단계를 한 장에 담는다
    this.uniforms = { r0: { value: this.lv[0].t.texture }, r1: { value: this.lv[1].t.texture }, r2: { value: this.lv[2].t.texture }, c0: { value: this.lv[0].u }, c1: { value: this.lv[1].u }, c2: { value: this.lv[2].u }, rf: { value: this.roof.texture } };
    this.deck = new T.MeshLambertMaterial({ color: 0x8b8d8f, side: T.DoubleSide }); this.deck.polygonOffset = false; this.pier = new T.MeshLambertMaterial({ color: 0xa9a9a5 });
  }
  async load() {
    const [ix, nat, br, nat2, br2] = await Promise.all([json('data/roads/index.json'), gz('data/roads/nat.gz'), gz('data/roads/bridge.gz'), gz('data/roads/nat2.gz'), gz('data/roads/bridge2.gz')]);
    this.ia = new Set(ix.a); this.ib = new Set(ix.b); this.nat = [[parse(nat), Y0], [parse(nat2), 150000]]; this.addBridges(br); this.addBridges(br2);
  }
  addBridges(br) {
    const n = new Uint32Array(br, 0, 1)[0], h = new Float32Array(br, 4, n * 4), P = new Float32Array(br, 4 + n * 16); let o = 0; // 다리를 타일별로 나눈다
    for (let i = 0; i < n; i++) { const m = h[i * 4 + 2], v = P.subarray(o, o + m * 3); o += m * 3; const k = v.length / 6 * 3 | 0, c = k - k % 3, key = Math.floor((v[c + 1] - Y0) / S) * 100 + Math.floor((v[c] - X0) / S); if (!this.br.has(key)) this.br.set(key, { L: [], m: null }); this.br.get(key).L.push([h[i * 4], h[i * 4 + 1], v]); }
  }
  fetchTile(M, pre, key) {
    M.set(key, null); this.busy++;
    gz(`data/roads/${pre}${key}.gz`).then(b => { const d = parse(b); d.m = this.build(d, key); M.set(key, d); this.dirty = true; }).catch(e => { console.warn(e); setTimeout(() => { if (M.get(key) === null) M.delete(key); }, 5000); }).finally(() => this.busy--);
  }
  build(d, key) { // 선분 인스턴스와 물 다각형
    let n = 0; for (let i = 0; i < d.L; i++) if (d.c[i] < 20) n += d.n[i] - 1; const s = new Uint16Array(n * 4), k = new Uint8Array(n * 2); let q = 0; const P = [], I = [];
    for (let i = 0; i < d.L; i++) {
      const c = d.c[i], a = d.o[i], e = d.o[i + 1];
      if (c < 20 || c > 21) { if (c & 32) continue; for (let j = a; j < e - 1; j++, q++) { s[q * 4] = d.x[j]; s[q * 4 + 1] = d.y[j]; s[q * 4 + 2] = d.x[j + 1]; s[q * 4 + 3] = d.y[j + 1]; k[q * 2] = c & 15; k[q * 2 + 1] = d.w[i]; } } // 터널(32)은 지상에 그리지 않는다
      else if (c === 20) { const R = [[]], G = j => { const r = []; for (let z = d.o[j]; z < d.o[j + 1]; z++) r.push(new T.Vector2(d.x[z], d.y[z])); return r; }; const out = G(i), H = []; while (i + 1 < d.L && d.c[i + 1] === 21) H.push(G(++i)); if (T.ShapeUtils.isClockWise(out)) out.reverse(); H.forEach(r => { if (!T.ShapeUtils.isClockWise(r)) r.reverse(); }); const b = P.length / 2; for (const v of out.concat(...H)) P.push(v.x, v.y); for (const t of T.ShapeUtils.triangulateShape(out, H)) I.push(b + t[0], b + t[1], b + t[2]); }
    }
    const u = { o: { value: new T.Vector2() }, inv: { value: 1 }, px: { value: 1 }, top: { value: 9 } }, blend = { blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: true, uniforms: u }, out = [], add = (g, m) => { g.boundingSphere = new T.Sphere(new T.Vector3(), 1); const h = new T.Mesh(g, m); h.frustumCulled = false; h.matrixAutoUpdate = false; h.visible = false; this.s.add(h); out.push(h); };
    if (q) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', this.quad); g.setIndex(this.idx); g.setAttribute('s', new T.InstancedBufferAttribute(s.subarray(0, q * 4), 4, true)); g.setAttribute('k', new T.InstancedBufferAttribute(k.subarray(0, q * 2), 2, true)); g.instanceCount = q; add(g, new T.RawShaderMaterial({ ...blend, vertexShader: VS, fragmentShader: FS })); }
    if (I.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Uint16Array(P), 2, true)); g.setIndex(I); add(g, new T.RawShaderMaterial({ ...blend, vertexShader: WV, fragmentShader: WF })); }
    return { u, out, x: X0 + key % 100 * S, y: Y0 + Math.floor(key / 100) * S };
  }
  drop(M, key) { const d = M.get(key); if (d) for (const h of d.m.out) { this.s.remove(h); for (const a of Object.keys(h.geometry.attributes)) if (a !== 'position' || !h.geometry.isInstancedBufferGeometry) continue; if (h.geometry.isInstancedBufferGeometry) { h.geometry.deleteAttribute('position'); h.geometry.setIndex(null); } h.geometry.dispose(); h.material.dispose(); } M.delete(key); }
  keys(x, y, r, set) { const o = []; for (let j = Math.floor((y - r - Y0) / S); j <= Math.floor((y + r - Y0) / S); j++) for (let i = Math.floor((x - r - X0) / S); i <= Math.floor((x + r - X0) / S); i++) { const k = j * 100 + i; if (i >= 0 && j >= 0 && set.has(k)) o.push([k, Math.hypot(X0 + (i + .5) * S - x, Y0 + (j + .5) * S - y)]); } return o.sort((a, b) => a[1] - b[1]).map(q => q[0]); }
  update(R, cam, night = 0) {
    if (!this.ia) return; this.deck.emissive.setRGB(.13 * night, .072 * night, .03 * night); const x = cam.position.x, y = -cam.position.z, alt = cam.position.y;
    const wa = this.keys(x, y, 52000, this.ia), wb = this.keys(x, y, 14000, this.ib);
    for (const [M, W, r, pre, st] of [[this.a, wa, 66000, 'a', this.ia], [this.b, wb, 26000, 'b', this.ib]]) { for (const k of W) if (!M.has(k) && this.busy < 4) this.fetchTile(M, pre, k); if (M.size > W.length) { const keep = new Set(this.keys(x, y, r, st)); for (const k of [...M.keys()]) if (!keep.has(k) && M.get(k)) this.drop(M, k); } }
    if (this.dirty) { this.dirty = false; this.lv.forEach(l => l.stale = true); }
    // 한 프레임에 한 단계만 다시 그린다. 높이 날면 가장 세밀한 단계는 넓혀서 쓴다
    let best = null, bs = 0; this.lv.forEach((l, i) => { const size = LV[i][0] * (i === 0 ? (alt > 5000 ? 2.4 : alt > 2200 ? 1.6 : 1) : 1), d = Math.max(Math.abs(x - l.x), Math.abs(y - l.y)) / l.size, s = l.x > 1e8 ? 9 - i : Math.max(d > .09 ? d * 10 : 0, l.stale ? .7 : 0, size !== l.size ? .6 : 0); if (s > bs) { bs = s; best = [l, size]; } });
    if (best) this.draw(R, ...best, x, y);
    this.bridges(x, y);
  }
  draw(R, l, size, x, y) {
    const px = size / l.N, sn = px * 8; l.size = size; l.x = Math.round(x / sn) * sn; l.y = Math.round(y / sn) * sn; l.stale = false; l.u.set(l.x, l.y, 1 / size);
    for (const M of [this.a, this.b]) for (const d of M.values()) if (d) { const m = d.m, v = m.x < l.x + size / 2 && m.x + S > l.x - size / 2 && m.y < l.y + size / 2 && m.y + S > l.y - size / 2 && (M === this.a || l.top > 4); for (const h of m.out) h.visible = v; m.u.o.value.set(m.x - l.x, m.y - l.y); m.u.inv.value = 2 / size; m.u.px.value = px; m.u.top.value = l.top > 4 ? 9 : 8.5; }
    const o = R.getRenderTarget(), a = R.autoClear, c = R.getClearColor(this.cc ||= new T.Color()).clone(), ca = R.getClearAlpha(), sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); R.autoClear = true; R.setRenderTarget(l.t); R.render(this.s, this.cam); this.bld?.draw(R, l, size, this.lv.indexOf(l), this.roof); R.setRenderTarget(o); R.autoClear = a; R.setClearColor(c, ca); R.shadowMap.autoUpdate = sh;
  }
  bridges(x, y) { // 물 위 다리는 입체로 세운다
    for (const [k, b] of this.br) {
      const d = Math.hypot(X0 + (k % 100 + .5) * S - x, Y0 + (Math.floor(k / 100) + .5) * S - y); if (b.m) { b.m.visible = d < 48000; continue; } if (d > 42000) continue;
      const P = [], Q = [], I = [], J = [], cx = X0 + k % 100 * S, cy = Y0 + Math.floor(k / 100) * S;
      for (const [c, w, v] of b.L) { const n = v.length / 3, W = Math.max(w, 5) / 2 + .6; let t = 0; for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1) * 3, e = Math.min(n - 1, i + 1) * 3, dx = v[e] - v[a], dy = v[e + 1] - v[a + 1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * W, ny = dx / l * W, X = v[i * 3] - cx, Y = v[i * 3 + 1] - cy, z = v[i * 3 + 2], q = P.length / 3;
        P.push(X + nx, z, -(Y + ny), X - nx, z, -(Y - ny), X + nx, z - 1.8, -(Y + ny), X - nx, z - 1.8, -(Y - ny)); if (i) for (const [r, s] of [[0, 1], [2, 3], [0, 2], [1, 3]]) I.push(q + r - 4, q + s - 4, q + s, q + r - 4, q + s, q + r);
        if (i && i < n - 1 && z > 4 && i % 2) { const j = Q.length / 3, h = 1.1, g = Math.min(W * .7, 6), ax = nx / W * g, ay = ny / W * g, bx = dx / l * h, by = dy / l * h; for (const [s, m] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) for (const zz of [z - 1.7, -6]) Q.push(X + ax * s + bx * m, zz, -(Y + ay * s + by * m)); for (let f = 0; f < 4; f++) { const u = j + f * 2, o = j + (f + 1) % 4 * 2; J.push(u, u + 1, o + 1, u, o + 1, o); } }
      } }
      const g = new T.Group(); for (const [p, i, m] of [[P, I, this.deck], [Q, J, this.pier]]) { if (!i.length) continue; const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(p, 3)); e.setIndex(i); e.computeVertexNormals(); g.add(new T.Mesh(e, m)); } g.position.set(cx, 0, -cy); b.m = g; this.scene.add(g); break;
    }
  }
  // 지도 화면: 보이는 범위의 도로를 선으로 그린다
  mapLines(g, x, y, r, ry, X, Y, dp, range) {
    const st = [['#f0b84a', 2.4], ['#e8d28a', 1.9], ['#d9d6c4', 1.5], ['#c4c4b8', 1.1], ['#d8c998', .9], ['#a9aca6', .8], ['#979b96', .6], 0, ['#6d6a80', 1]], top = range > 22000 ? 2 : range > 9000 ? 4 : range > 4500 ? 5 : 6;
    const go = (d, ox, oy, k, lim) => { for (const c of [8, 6, 5, 4, 3, 2, 1, 0]) { if (c < 8 && c > lim || c === 8 && range > 60000) continue; g.strokeStyle = st[c][0]; g.lineWidth = st[c][1] * dp * (range < 3000 ? 1.8 : range > 90000 ? .6 : 1); g.beginPath(); let any = 0; for (let i = 0; i < d.L; i++) { if ((d.c[i] & 15) !== c || d.c[i] >= 20 && d.c[i] < 22) continue; const a = d.o[i], e = d.o[i + 1]; if (Math.abs(ox + d.x[a] * k - x) > r + 6000 || Math.abs(oy + d.y[a] * k - y) > ry + 6000) continue; g.moveTo(X(ox + d.x[a] * k), Y(oy + d.y[a] * k)); for (let j = a + 1; j < e; j++) g.lineTo(X(ox + d.x[j] * k), Y(oy + d.y[j] * k)); any = 1; } if (any) g.stroke(); } };
    g.lineCap = g.lineJoin = 'round'; if (!this.nat) return; if (range > 30000) return this.nat.forEach(([d, oy]) => go(d, X0, oy, 10, range > 110000 ? 0 : 1));
    if (this.keys(x, y, r, this.ia).some(k => !this.a.get(k))) this.nat.forEach(([d, oy]) => go(d, X0, oy, 10, 2)); // 아직 안 받은 곳은 전국 지도로 대신한다
    for (const M of [this.b, this.a]) for (const k of this.keys(x, y, r, M === this.a ? this.ia : this.ib)) { const d = M.get(k); if (d && (M === this.a || top > 4)) go(d, X0 + k % 100 * S, Y0 + Math.floor(k / 100) * S, .5, top); }
  }
}
