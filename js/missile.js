// 전투기 미사일: 날개 아래에 실제로 달린 미사일을 하나씩 떼어 쏜다. 앞쪽의 세워 둔 비행기를 자동으로 겨누고, 없으면 기수가 향하는 곳으로 날아간다
import * as T from '../lib/three.module.js';
import { clamp, D2R } from './geo.js?v=08d9b54b';
const v = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), Z = new T.Vector3(0, 0, -1), RNG = 9000, CONE = Math.cos(13 * D2R);
export class Missiles {
  constructor(scene, smoke, o) { Object.assign(this, { scene, s: smoke, o, L: [], id: 0, n: 0, max: 0, wait: 0, tgt: null, scan: 0 }); const W = new T.MeshStandardMaterial({ color: '#c9cdd0', roughness: .5 }), K = new T.MeshStandardMaterial({ color: '#4a4f54', roughness: .7 }), g = this.g = new T.Group(), add = (geo, m, z) => { const q = new T.Mesh(geo, m); q.position.z = z; g.add(q); return q; }; add(new T.CylinderGeometry(.075, .075, 2.6, 14), W, 0).rotation.x = Math.PI / 2; add(new T.ConeGeometry(.075, .3, 14), K, -1.45).rotation.x = -Math.PI / 2; for (const [z, a, b] of [[-.75, .4, .22], [1.12, .58, .34]]) for (const r of [Math.PI / 4, -Math.PI / 4]) add(new T.BoxGeometry(a, .014, b), K, z).rotation.z = r; this.fl = new T.MeshBasicMaterial({ color: '#ffd9a0', fog: false }); add(new T.ConeGeometry(.07, .9, 10), this.fl, 1.75).rotation.x = Math.PI / 2; }
  // 새 비행: 모델에 달린 미사일 수만큼 싣는다. 내부 무장창 기종과 폭탄만 단 기종은 정해 둔 수
  load(model, t) { for (const m of this.L) this.scene.remove(m.g); this.L = []; this.tgt = null; this.wait = 0; this.M = t.ftr ? [...(model.msl || [])] : []; for (const g of this.M) g.visible = true; this.max = this.n = t.ftr ? Math.max(this.M.length, 2, t.id === 'f35a' ? 4 : 0) : 0; }
  fire(a) { // 쏘면 true, 못 쏘면 이유
    if (!this.max) return '이 기종은 미사일이 없습니다'; if (a.onGround || a.agl < 30) return '이륙한 뒤 30미터 위에서 쏠 수 있습니다'; if (a.wreck || a.crashed) return ''; if (!this.n) return '미사일을 모두 쐈습니다'; if (this.wait > 0) return '';
    const i = this.max - this.n--; this.wait = .5; const h = this.M[i % 2 ? this.M.length - 1 - (i >> 1) : i >> 1]; let p; if (h?.visible) { p = h.getWorldPosition(new T.Vector3()); h.visible = false; } else p = v.set(i % 2 ? .7 : -.7, -1, 0).applyQuaternion(a.q).add(a.pos).clone();
    const g = this.g.clone(); g.position.copy(p); g.quaternion.copy(a.q); this.scene.add(g); this.L.push({ g, p, q: a.q.clone(), d: Z.clone().applyQuaternion(a.q), v: a.vel.clone().add(v.set(0, -4, 0).applyQuaternion(a.q)), t: 0, sp: 0, tgt: this.tgt, c: 0, own: a, id: ++this.id }); return true;
  }
  // 함께 비행: 다른 사람이 쏜 미사일. 똑같이 날려 보여 주고, 맞았는지는 쏜 사람이 알려 준다
  ghost(d, from, tgt) { const p = new T.Vector3(d[2], d[3], d[4]), q = new T.Quaternion(d[5], d[6], d[7], d[8]).normalize(), g = this.g.clone(); g.position.copy(p); g.quaternion.copy(q); this.scene.add(g); this.L.push({ g, p, q, d: Z.clone().applyQuaternion(q), v: new T.Vector3(d[9], d[10], d[11]), t: 0, sp: 0, tgt, c: 0, id: d[1], ghost: from }); }
  verdict(from, id, p) { const m = this.L.find(m => m.ghost === from && m.id === id); if (m) { this.scene.remove(m.g); this.L.splice(this.L.indexOf(m), 1); } this.o.boom(p, m || { v: w.set(0, 0, 0), ghost: from }, { air: true }); }
  last() { return this.L[this.L.length - 1]; }
  aim(a, L) { // L: 겨눌 수 있는 것 [{ p, key }]. 기수에서 가장 가까운 각도
    this.tgt = null; if (!this.n || a.onGround || a.wreck || a.crashed) return; u.copy(Z).applyQuaternion(a.q); let b = CONE; for (const q of L) { if (this.L.some(m => !m.ghost && m.tgt?.g === q.g)) continue; v.copy(q.p).sub(a.pos); const d = v.length(); if (d > RNG || d < 250) continue; const e = v.dot(u) / d, c = e + (q.man ? .02 : 0); if (e > CONE && c > b) { b = c; this.tgt = q; } }
  }
  update(dt, a) {
    this.wait -= dt; const O = this.o; for (const m of this.L) {
      if (m.hold !== undefined) { m.g.visible = false; if ((m.hold -= dt) < 0) { m.end = 1; this.scene.remove(m.g); } continue; } // 표적에 닿은 남의 미사일은 결과를 기다린다
      const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let k = 0; k < n && !m.end; k++) {
        m.t += h; if (m.t < .35) { m.v.y -= 9.8 * h; } else { if (!m.sp) { m.sp = Math.max(m.v.length(), 90); m.d.copy(m.v).normalize().lerp(v.copy(Z).applyQuaternion(m.q), .7).normalize(); O.launch?.(m); } m.sp += (m.t < 4.5 ? 210 : -m.sp * .045) * h; m.sp = Math.min(m.sp, 950); if (m.tgt && !m.tgt.gone?.()) { v.copy(m.tgt.p).sub(m.p).normalize(); const an = Math.acos(clamp(v.dot(m.d), -1, 1)), tr = 42 * D2R * h; if (an > 1.75) m.tgt = null; else if (an > 1e-4) m.d.lerp(v, Math.min(1, tr / an)).normalize(); } else if (m.t > 9) m.d.y -= .02 * h, m.d.normalize(); m.v.copy(m.d).multiplyScalar(m.sp); }
        u.copy(m.p); m.p.addScaledVector(m.v, h); if (m.ghost && m.tgt && m.p.distanceTo(m.tgt.p) < 14 + m.sp * h) { m.hold = 1.5; break; } const e = O.hit(u, m.p, m); if (e) { m.end = 1; O.boom(e.p || m.p, m, e); } else if (m.t > 32) { m.end = 1; O.boom(m.p, m, { air: true }); }
      }
      if (m.end) { this.scene.remove(m.g); continue; } m.g.position.copy(m.p); if (m.sp) { m.g.quaternion.setFromUnitVectors(Z, m.d); m.g.children[m.g.children.length - 1].visible = m.t < 4.5; const L = m.sp * dt; m.c += Math.min(40, L / 5); if (m.t < 6) while (m.c > 1) { m.c--; const f = Math.random() * L; this.s.puff(m.p.x - m.d.x * f, m.p.y - m.d.y * f, m.p.z - m.d.z * f, m.d.x * 8 + Math.random() * 2 - 1, Math.random() * 2 - 1, m.d.z * 8 + Math.random() * 2 - 1, .62, 3.4, -.8); } } else m.g.children[m.g.children.length - 1].visible = false;
    } this.L = this.L.filter(m => !m.end);
  }
  draw(g, W, H, cam, px) { // 조준 표시
    if (!this.max) return; const T0 = this.tgt; if (!T0) return; v.copy(T0.p).project(cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, r = 15; g.save(); g.lineWidth = 2; g.strokeStyle = '#ff5b4d'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 3; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke(); g.font = '600 12px system-ui, sans-serif'; g.fillStyle = '#ff8b80'; g.textAlign = 'center'; g.fillText((w.copy(T0.p).distanceTo(px) / 1000).toFixed(1) + ' km', x, y + r + 15); g.restore();
  }
}
