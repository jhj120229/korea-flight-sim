// 폭발과 화재: 섬광, 불덩이, 충격파, 불붙은 파편, 부딪힌 자리에서 한동안 타오르는 불과 연기 기둥, 그을린 기체
import * as T from '../lib/three.module.js';
import { clamp } from './geo.js?v=a6f270d3';
const R = (a = 1) => (Math.random() - .5) * 2 * a, ND = 72, NS = 5, M4 = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler();
function glow() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,250,232,1)'); q.addColorStop(.25, 'rgba(255,214,140,.75)'); q.addColorStop(.6, 'rgba(255,130,40,.2)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
const CH = new T.MeshStandardMaterial({ color: '#191715', roughness: .95, metalness: .1, side: T.DoubleSide });
export class Blast {
  constructor(scene, smoke, height) {
    this.s = smoke; this.h = height; this.F = []; this.D = []; this.fires = []; this.shake = 0; const tex = glow(); // F: 섬광과 불빛, D: 파편
    for (let i = 0; i < NS * 2; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); q.visible = false; q.renderOrder = 6; scene.add(q); this.F.push({ q, t: 9, life: 1, k: 1, a: 1 }); }
    const g = new T.RingGeometry(.72, 1, 64); g.rotateX(-Math.PI / 2); this.W = Array.from({ length: 3 }, () => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#d8cfc0', transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -20, polygonOffsetUnits: -20 })); m.visible = false; m.renderOrder = 4; scene.add(m); return { m, t: 9, k: 1 }; });
    const d = new T.BoxGeometry(1, .16, .7), P = d.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (P.getZ(i) > 0 ? .55 : 1), P.getY(i), P.getZ(i) + P.getX(i) * .3); d.computeVertexNormals(); this.I = new T.InstancedMesh(d, CH, ND); this.I.count = 0; this.I.frustumCulled = false; this.I.castShadow = true; scene.add(this.I); this.i = this.w = this.n = 0; this.burnt = [];
  }
  flash(p, size, life, a = 1, top = 0) { const f = this.F[this.i++ % this.F.length]; f.q.position.copy(p); f.t = 0; f.life = life; f.k = size; f.a = a; f.q.material.depthTest = !top; f.q.visible = true; }
  // p: 자리, vel: 부딪히기 직전 속도, k: 크기(1 = 여객기 한 대), o: { dry 연료 없음, air 공중, fire 불이 남는 시간, n 파편 수 }
  boom(p, vel, k = 1, o = {}) {
    const s = this.s, d = o.dry ? .45 : 1, g = o.air ? -1e9 : this.h(p.x, p.z), y = Math.max(p.y, g + 1.5 * k), sp = Math.hypot(vel.x, vel.y, vel.z), c = Math.min(.45, 22 / Math.max(sp, 1)); V.set(p.x, y, p.z); this.flash(V, 95 * k * d, .5, 1, 1); this.flash(V, 48 * k * d, 1.5, .8, 1);
    const puff = (n, v0, v1, size, life, fire, up = 0) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random() * 2 - (o.air ? 1 : .35), h = Math.sqrt(Math.max(0, 1 - b * b)), v = (v0 + Math.random() * (v1 - v0)) * Math.sqrt(k); s.puff(p.x + R(2 * k), y + R(1.2 * k), p.z + R(2 * k), vel.x * c + Math.cos(a) * h * v, (o.air ? vel.y * c : 0) + Math.abs(b) * v * (o.air ? Math.sign(b) : 1) + up, vel.z * c + Math.sin(a) * h * v, size * k, life * (.7 + Math.random() * .6), fire); } };
    puff(Math.round(60 * d), 5, 26, 3.2, 1.5, 1.9, 5); puff(Math.round(46 * d), 3, 15, 4.2, 3.2, 1.5, 9); puff(34, 2, 12, 4.4, 9, .35, 7); puff(40, 24, 62, .7, .9, 2); // 앞쪽 불길, 굴러 오르는 불덩이, 검은 연기, 불티
    if (!o.air) { for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, v = 26 * Math.sqrt(k) * (.7 + Math.random() * .5); s.puff(p.x, g + 1, p.z, Math.cos(a) * v, 1.5, Math.sin(a) * v, 2 * k, 2.6, -.5); } const w = this.W[this.w++ % 3]; w.t = 0; w.k = k * d; w.m.position.set(p.x, g + .4, p.z); w.m.visible = true; }
    const n = o.n ?? 26; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (9 + Math.random() * 34) * Math.sqrt(k); this.D[this.n++ % ND] = { p: new T.Vector3(p.x + R(k), y + Math.random() * k, p.z + R(k)), v: new T.Vector3(vel.x * c * 1.5 + Math.cos(a) * v, 6 + Math.random() * 26 * Math.sqrt(k), vel.z * c * 1.5 + Math.sin(a) * v), r: new T.Vector3(R(3), R(3), R(3)), w: new T.Vector3(R(9), R(9), R(9)), s: (.35 + Math.random() ** 2 * 2.4) * Math.max(.5, k), t: 0, hot: i < n * .45, still: 0 }; }
    if (o.fire !== 0) this.burn({ x: p.x, y: o.air ? p.y : Math.min(y, p.y), z: p.z }, k * d, o.fire || 70);
  }
  burn(p, k, life = 70, w = 4) { this.fires.push({ x: p.x, y: p.y, z: p.z, k, life, w: w * k, t: 0, c: 0, g: 0 }); if (this.fires.length > 9) this.fires.shift(); } // 그 자리에서 계속 탄다
  char(group, frac = 1) { // 기체를 그을린 색으로 바꾼다. 다음 비행에 되돌린다
    const L = []; group.traverse(q => { if (q.isMesh && q.visible) L.push([q, q.material]); }); for (const [q] of L) if (Math.random() < frac) q.material = CH; this.burnt.push(L); }
  water(p, k) { for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, v = Math.random() * 13; this.s.puff(p.x + R(4 * k), p.y, p.z + R(4 * k), Math.cos(a) * v, 8 + Math.random() * 24, Math.sin(a) * v, 2.6 * k, 2.8, -1); } }
  update(dt, cam) {
    for (const f of this.F) if (f.q.visible) { f.t += dt; const u = f.t / f.life; if (u >= 1) { f.q.visible = false; continue; } f.q.scale.setScalar(f.k * (.45 + .8 * Math.sqrt(u))); f.q.material.opacity = (1 - u) ** 2 * f.a; }
    for (const w of this.W) if (w.m.visible) { w.t += dt; const u = w.t / .75; if (u >= 1) { w.m.visible = false; continue; } const r = 6 + 95 * w.k * Math.sqrt(u); w.m.scale.set(r, 1, r); w.m.material.opacity = (1 - u) ** 2 * .45; }
    const s = this.s; let n = 0; this.D.forEach((d, i) => { if (!d) return; d.t += dt; if (d.t > 75) { this.D[i] = null; return; } if (!d.still) { const e = Math.exp(-.35 * dt); d.v.multiplyScalar(e); d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); d.r.addScaledVector(d.w, dt); const g = this.h(d.p.x, d.p.z) + .08 * d.s; if (d.p.y < g) { d.p.y = g; if (Math.abs(d.v.y) < 3) { d.still = 1; d.r.x = R(.15); d.r.z = R(.15); } d.v.y = Math.abs(d.v.y) * .3; d.v.x *= .55; d.v.z *= .55; d.w.multiplyScalar(.4); } if (d.hot && d.t < 4 && Math.random() < dt * 34) s.puff(d.p.x, d.p.y, d.p.z, d.v.x * .3, d.v.y * .3 + 1, d.v.z * .3, .55 * Math.sqrt(d.s), 1.5, .8); }
      this.I.setMatrixAt(n++, M4.compose(d.p, Q.setFromEuler(E.set(d.r.x, d.r.y, d.r.z)), S.setScalar(d.s))); }); this.I.count = n; this.I.visible = n > 0; if (n) this.I.instanceMatrix.needsUpdate = true;
    this.near = 0; for (const f of this.fires) { f.t += dt; if (f.t > f.life) continue; const e = clamp(f.t / 1.5, .3, 1) * clamp((f.life - f.t) / 25, 0, 1) ** .6; f.c = Math.min(6, f.c + dt * 20 * (.6 + .4 * e)); while (f.c > 1) { f.c--; const x = f.x + R(f.w), z = f.z + R(f.w), y = f.y + Math.random() * .6 * f.k; Math.random() < .72 ? s.puff(x, y, z, R(1), (2.5 + Math.random() * 4.5) * Math.sqrt(f.k), R(1), 1.9 * f.k * (.35 + .65 * e), 1.15, 1.9) : s.puff(x, y + 2.5 * f.k, z, R(1.2), (6 + Math.random() * 3) * Math.sqrt(f.k), R(1.2), 3.6 * f.k * (.4 + .6 * e), 9, .14); }
      if ((f.g -= dt) < 0) { f.g = .16; V.set(f.x, f.y + 9 * f.k, f.z); this.flash(V, 24 * f.k * e * (.8 + Math.random() * .4), .3, .32); } if (cam) this.near = Math.max(this.near, e * f.k * clamp(1 - Math.hypot(cam.position.x - f.x, cam.position.y - f.y, cam.position.z - f.z) / 420, 0, 1)); } this.fires = this.fires.filter(f => f.t <= f.life);
    this.shake = Math.max(0, this.shake - dt * .9);
  }
  // 화면 흔들림: 가까울수록 크다
  jolt(p, cam, k = 1) { this.shake = Math.min(1.2, this.shake + k * clamp(1.25 - cam.position.distanceTo(p) / 700, 0, 1)); }
  look(cam, t) { const a = this.shake ** 2 * .02; if (a < 1e-5) return; cam.rotateX(a * Math.sin(t * 61) + a * .6 * Math.sin(t * 97)); cam.rotateY(a * Math.sin(t * 53 + 1)); cam.rotateZ(a * .8 * Math.sin(t * 71 + 2)); }
  clear() { for (const f of this.F) f.q.visible = false; for (const w of this.W) w.m.visible = false; this.D = []; this.n = 0; this.I.count = 0; this.fires = []; this.shake = this.near = 0; for (const L of this.burnt) for (const [q, m] of L) q.material = m; this.burnt = []; }
}
