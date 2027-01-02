// 비행기끼리 충돌(공중·지상): 두 비행기가 닿았는지 살피고, 부서진 비행기에서 나는 불꽃과 연기를 그린다
import * as T from '../lib/three.module.js';
import { TYPES } from './types.js?v=08d9b54b';
import { clamp } from './geo.js?v=08d9b54b';
import { body, inBody, lost } from './solid.js?v=08d9b54b';
const v = new T.Vector3(), u = new T.Vector3(), qi = new T.Quaternion(), MAX = 3000;
// a: 내 비행기, p: { type, pos, q, vel } 지금 자리, dt: 지난 프레임 길이. 그 사이에 스쳤으면 true
export function collide(a, p, dt) {
  u.copy(p.vel).sub(a.vel); const w = u.length() * dt, L = TYPES[p.type].length, d = v.copy(p.pos).sub(a.pos).length(); if (d > (Math.max(L, TYPES[p.type].span) + Math.max(a.t.length, a.t.span)) * .55 + w) return false;
  qi.copy(a.q).invert(); const n = Math.min(80, Math.ceil(w / 2.5)) || 1, O = body(p.type).pts, B = body(a.t.id); for (let k = 0; k <= n; k++) { const s = -dt * k / n; for (const o of O) { if (lost(p.dm, body(p.type), o)) continue; v.set(o[0], o[1], o[2]).applyQuaternion(p.q).add(p.pos).sub(a.pos).addScaledVector(u, s).applyQuaternion(qi); if (inBody(B, v.x, v.y, v.z, o[3], a.dm)) return true; } } return false;
}
// 닿은 두 비행기에서 서로 어디가 닿았는지. 빠르면 지금 방향으로 스쳐 지나가는 동안 닿을 곳까지 본다
// { V 서로의 빠르기, mine, theirs: [[부위, x, y, z, 상대 부위], …] 각자의 기체 좌표, dead: 동체끼리 세게 부딪힘 }
export function meet(a, p, dt) {
  const O = body(p.type), B = body(a.t.id), P = O.pts.filter(o => !lost(p.dm, O, o)), V = u.copy(p.vel).sub(a.vel).length(), T = V > 25 ? Math.min(.6, 60 / V) : 0, n = Math.min(90, Math.ceil(V * (T + dt) / 1.2)) || 1, M = new Map(), Q = new Map(), r = { V, dead: false };
  const keep = (K, t, x, y, z, o) => { const k = t + ('wse'.includes(t) ? x > 0 ? 1 : 0 : ''), q = K.get(k); if (!q || 'ws'.includes(t) && Math.abs(x) < Math.abs(q[1]) || t === 'v' && y < q[2]) K.set(k, [t, x, y, z, o]); }; qi.copy(a.q).invert();
  for (let k = 0; k <= n; k++) { const s = -dt + (T + dt) * k / n; for (const o of P) { v.set(o[0], o[1], o[2]).applyQuaternion(p.q).add(p.pos).sub(a.pos).addScaledVector(u, s).applyQuaternion(qi); const t = inBody(B, v.x, v.y, v.z, o[3], a.dm); if (!t) continue; keep(M, t, v.x, v.y, v.z, o[4]); keep(Q, o[4], o[0], o[1], o[2], t); if (t === 'f' && o[4] === 'f' && V >= 30) r.dead = true; } }
  r.mine = [...M.values()]; r.theirs = [...Q.values()]; return r;
}
export class Smoke {
  constructor(scene) {
    const g = this.g = new T.BufferGeometry(), A = (n, k) => { const a = new T.BufferAttribute(new Float32Array(MAX * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a.array; }; this.P = A('position', 3); this.D = A('d', 4); // d: 크기 m, 진하기, 불꽃, 무늬 번호
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 }, night: { value: 0 } },
      vertexShader: 'attribute vec4 d; uniform float h; varying vec3 vD; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = d.y > 0. ? min(900., d.x * h * projectionMatrix[1][1] / max(1., -p.z)) : 0.; vD = d.yzw; }',
      fragmentShader: 'uniform float night; varying vec3 vD; float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); } void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float n = ns(q * 2.2 + vD.z * 37.) * .62 + ns(q * 5.1 - vD.z * 19.) * .38, k = clamp((1. - r) * 1.15 - (1. - n) * .55 * smoothstep(.0, .6, r + .15), 0., 1.); float s = (.13 + .07 * -q.y) * (.65 + .7 * n); vec3 c = vD.y < 0. ? vec3(.86, .9, .94) * (1. - .14 * r - .1 * (1. - n)) * mix(1., .2, night) : mix(vec3(s) * mix(1., .16, night), mix(vec3(1.1, .22, .03), vec3(2.1, 1.35 + .5 * n, .55), clamp(k * 1.25 * vD.y + (n - .5) * .9, 0., 1.)), smoothstep(0., .55, vD.y)); gl_FragColor = vec4(c, k * k * vD.x); }' }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; scene.add(this.m); this.L = Array.from({ length: MAX }, () => null); this.i = 0; this.n = 0; this.last = new Map();
  }
  puff(x, y, z, vx, vy, vz, size, life, fire) { this.L[this.i] = { x, y, z, vx, vy, vz, size, life, t: 0, fire, r: .8 + Math.random() * .5 }; this.i = (this.i + 1) % MAX; }
  burst(p, vel, k = 1) { for (let i = 0; i < 70; i++) { const s = 6 + Math.random() * 28, a = Math.random() * 6.283, b = Math.random() * 2 - 1, c = Math.sqrt(1 - b * b); this.puff(p.x, p.y, p.z, vel.x * .5 + Math.cos(a) * c * s, vel.y * .5 + b * s, vel.z * .5 + Math.sin(a) * c * s, (i < 30 ? 7 : 3) * k, i < 30 ? 5 : 1.2, 1); } }
  // 엔진 하나에서 나오는 것. 0 털털거릴 때의 불꽃과 그을음, 1 꺼진 직후 흘러나오는 하얀 연료 안개
  engine(a, i, mist, dt = 0) {
    const t = a.t, e = t.engs === 1 ? [0, .1, t.length * .5] : t.ftr ? [Math.max(.5, Math.abs((t.engB || [.6])[0])), 0, t.length * .5] : t.engB || [5.1, -2.75, -2], k = clamp(t.length / 40, .4, 1.8), n = mist ? Math.max(1, Math.round(dt * 60)) : 9, w = i ? e[0] : -e[0];
    for (let q = 0; q < n; q++) { v.set(w, e[1], e[2] + (t.ftr ? 0 : 2.6 * k)).applyQuaternion(a.q).add(a.pos).addScaledVector(a.vel, -dt * q / n); const r = z => (Math.random() - .5) * z; mist ? this.puff(v.x, v.y, v.z, a.vel.x * .55 + r(2), a.vel.y * .55 + r(2), a.vel.z * .55 + r(2), .85 * k, 1.6, -1) : this.puff(v.x, v.y, v.z, a.vel.x * .8 + r(5), a.vel.y * .8 + r(5), a.vel.z * .8 + r(5), 1.1 * k, .9, q < 5 ? .5 : .02); }
  }
  // 부서진 비행기 하나의 연기: 지난 프레임부터 지금 자리까지 고르게 뿌린다
  trail(key, id, pos, q, vel, dt, ground) {
    const t = TYPES[id], e = t.engB || [5.1, -2.75, -2], k = Math.max(.6, t.length / 40), W = [[e[0], e[1], e[2] + 2], [-e[0], e[1], e[2] + 2]]; let o = this.last.get(key); if (!o || o.p.distanceTo(pos) > 400) this.last.set(key, o = { p: pos.clone(), c: 0 });
    o.c += dt * clamp(o.p.distanceTo(pos) / Math.max(dt, .01) / .8, 24, 150); const n = Math.min(80, Math.floor(o.c)); o.c -= n; for (let i = 0; i < n; i++) { const f = (i + Math.random()) / n, w = W[(this.n++) & 1]; v.set(...w).applyQuaternion(q).add(u.copy(o.p).lerp(pos, f)); const r = () => (Math.random() - .5) * 3; this.puff(v.x, v.y, v.z, vel.x * .12 + r(), (ground ? 5 : 1.5) + vel.y * .12 + r(), vel.z * .12 + r(), (ground ? 5 : 4.6) * k, ground ? 9 : 6, .55); } o.p.copy(pos);
  }
  update(dt, wind, h, night) {
    const { L, P, D } = this; let any = false, O = this.o; for (let i = 0; i < MAX; i++) { const s = L[i]; if (!s) { D[i * 4 + 1] = 0; continue; } s.t += dt; if (s.t > s.life) { L[i] = null; D[i * 4 + 1] = 0; continue; } any = true; if (!O) O = this.o = new T.Vector3(s.x, s.y, s.z); const e = Math.exp(-1.1 * dt); s.vx = wind.x + (s.vx - wind.x) * e; s.vz = wind.z + (s.vz - wind.z) * e; s.vy = 1.5 + (s.vy - 1.5) * e; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      const a = s.t / s.life; P[i * 3] = s.x - O.x; P[i * 3 + 1] = s.y - O.y; P[i * 3 + 2] = s.z - O.z; D[i * 4 + 3] = s.r; D[i * 4] = s.size * s.r * (1 + a * 7) * (s.fire > 1 ? 1.25 : 1); D[i * 4 + 1] = Math.min(1, s.t * 12) * (1 - a) ** 1.4 * (s.fire > 1 ? .8 : .55); D[i * 4 + 2] = s.fire < 0 ? -1 : Math.max(0, 1 - s.t / (s.fire * .45)); }
    this.m.visible = any; if (!any) { this.o = null; return; } this.m.position.copy(O); this.m.material.uniforms.h.value = h / 2; this.m.material.uniforms.night.value = night; this.g.attributes.position.needsUpdate = this.g.attributes.d.needsUpdate = true;
  }
  clear() { this.L.fill(null); this.last.clear(); }
}
