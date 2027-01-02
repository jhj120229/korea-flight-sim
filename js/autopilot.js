import { clamp, KT, FT, NM, D2R, R2D, norm180, norm360, MAGVAR } from './geo.js?v=08d9b54b';
import { vspeeds } from './types.js?v=08d9b54b';
import { findAirway } from './airways.js?v=08d9b54b';
export class Autopilot {
  constructor(ac) {
    this.ac = ac; this.on = false; this.at = false;
    this.lat = 'HDG'; this.ver = 'ALT'; this.appr = false; this.vnav = false; this.nav = false;
    this.hdg = 0; this.alt = 5000; this.vs = 0; this.spd = 250; this.dest = null; this.route = []; this.leg = 0; this.ti = 0; this.cruise = 15000;
    this.locCap = false; this.gsCap = false; this.flare = false;
  }
  // 목적 활주로 유도값
  ils() {
    const d = this.dest; if (!d) return null; const a = this.ac;
    const dx = a.pos.x - d.x, dn = -a.pos.z - d.y, c = d.hdg * D2R, sx = Math.sin(c), cx = Math.cos(c);
    const along = -(dx * sx + dn * cx); // 시단까지 거리(+: 이전)
    const xt = dx * cx - dn * sx;        // 오른쪽 이탈 +
    const h = a.pos.y + a.t.gear.main[1] - d.elev, aim = along + 300;
    const gsAng = Math.atan2(h, Math.max(aim, 1)) * R2D;
    const locAng = Math.atan2(xt, Math.max(along + d.len, 200)) * R2D;
    return { along, xt, h, aim, gsAng, locAng, gsDev: gsAng - 3, valid: along > -d.len && along < 25 * NM && Math.abs(Math.atan2(xt, Math.max(along + d.len, 1))) < 35 * D2R };
  }
  arrival(dest, from) { // 착륙 활주로로 들어가는 마지막 구간
    const R = [], c = dest.hdg * D2R, sx = Math.sin(c), cy = Math.cos(c), at = (d, o = 0) => ({ x: dest.x - sx * d * NM + cy * o * NM, y: dest.y - cy * d * NM - sx * o * NM }), IF = at(14);
    const ang = Math.abs(norm180(Math.atan2(IF.x - from.x, IF.y - from.y) * R2D - dest.hdg));
    if (ang > 65) { const o = ((from.x - dest.x) * cy - (from.y - dest.y) * sx) > 0 ? 1 : -1; if (ang > 115) R.push({ n: 'DWND', ...at(4, 7 * o) }); R.push({ n: 'BASE', ...at(16, 6 * o) }); }
    R.push({ n: 'IF', ...IF }); R.push({ n: 'FAF', ...at(9) }); R.push({ n: 'RWY' + dest.id, x: dest.x, y: dest.y, rwy: true }); return R;
  }
  setRoute(dep, dest, cruise, keep) { // keep: 활주로만 바뀔 때 남은 항로 지점
    this.dest = dest; this.cruise = cruise; this.leg = 0; const R = [];
    if (dep) { const c = dep.hdg * D2R, L = dep.len + 3.5 * NM; R.push({ n: 'DEP', x: dep.x + Math.sin(c) * L, y: dep.y + Math.cos(c) * L }); }
    if (dest) {
      const from = R[0] || { x: this.ac.pos.x, y: -this.ac.pos.z }; R.push(...(keep || findAirway(from, dest, f => this.arrival(dest, f)))); R.push(...this.arrival(dest, R[R.length - 1] || from));
    }
    this.route = R;
  }
  reroute(dep, dest) { // 착륙 활주로 변경. 켜 둔 자동조종 모드는 그대로 둔다
    const a = this.ac, cap = this.locCap || this.gsCap, L = this.route.slice(this.leg).filter(w => w.awy), keep = !dep && this.dest?.apt === dest?.apt && L.length ? L : null; if (!dep && this.leg === 0 && this.route[0]?.n === 'DEP') { const w = this.route[0]; this.setRoute(null, dest, this.cruise, keep); this.route.unshift(w); } else this.setRoute(dep, dest, this.cruise, keep);
    this.locCap = this.gsCap = this.flare = this.flareAT = this.ga = false; this.missed = 0; if (this.vnav) this.appr = false;
    if (this.on && cap) { if (!this.nav) this.hdg = Math.round(norm360(a.hdg + MAGVAR)); if (!this.vnav) { this.alt = Math.max(1000, Math.round(a.pos.y / FT / 100) * 100); this.ver = 'ALT'; } }
  }
  distToGo() {
    const p = this.ac.pos; let x = p.x, y = -p.z, s = 0;
    for (let i = this.leg; i < this.route.length; i++) { const w = this.route[i]; s += Math.hypot(w.x - x, w.y - y); x = w.x; y = w.y; }
    return s;
  }
  engage(v) {
    const a = this.ac; this.on = v; a.apOn = v; if (!v) this.ga = false; if (!v) { a.ctl.pitch = a.ctl.roll = a.ctl.yaw = 0; this.locCap = this.gsCap = this.flare = false; if (this.flareAT) this.flareAT = false; }
  }
  flapSpeed() { // 현재 상황 권장 속도 (kt)
    const a = this.ac, v = vspeeds(a.t, a.mass); return v;
  }
  update(dt) {
    const a = this.ac, c = a.ctl, il = this.ils();
    // 항로 진행
    if (this.route.length && !a.onGround) {
      const w = this.route[this.leg], n = this.route[this.leg + 1];
      if (w && n) {
        const d = Math.hypot(w.x - a.pos.x, w.y + a.pos.z), b1 = Math.atan2(w.x - a.pos.x, w.y + a.pos.z) * R2D, b2 = Math.atan2(n.x - w.x, n.y - w.y) * R2D;
        const trn = Math.min(Math.abs(norm180(b2 - b1)), 120), lead = a.gs * a.gs / (9.8 * 0.44) * Math.tan(trn / 2 * D2R) + a.gs * 4;
        if (d < Math.max(lead, 500) || w.awy && Math.hypot(n.x - a.pos.x, n.y + a.pos.z) < Math.hypot(n.x - w.x, n.y - w.y)) this.leg++; // 옆으로 지나쳐도 다음 지점으로
      }
    }
    if (this.vnav && this.dest) this.runVnav(il);
    // 자동 추력
    if (this.at) {
      const e = this.spd - a.ias / KT;
      this.acc = (this.acc || 0) * 0.97 + ((a.ias - (this.pi || a.ias)) / dt / KT) * 0.03; this.pi = a.ias;
      if (this.flareAT) c.throttle = Math.max(0, c.throttle - (a.t.ftr ? .16 : .35) * dt);
      else if (!(a.onGround && this.toga)) { const want = clamp(e * 0.18, -1.6, 2.2) - this.acc, tw = a.t.ftr ? clamp(.3 / (a.t.thrust * (a.t.engs / 2) / a.mass / 9.8), .3, 1) : 1; c.throttle = clamp(c.throttle + clamp(want * 0.055 * tw, -0.12, 0.12) * dt * 2.2, 0, a.t.ab ? .85 : 1); }
      if (this.toga) { c.throttle = Math.min(1, c.throttle + 0.35 * dt); if (!a.onGround && a.agl > 300) this.toga = false; }
    } else this.pi = a.ias;
    if (!this.on) { if (this.appr) this.capture(il, false); return; }
    // 횡방향
    let trk = null;
    this.capture(il, true);
    if (this.locCap && il) trk = this.dest.hdg - clamp(Math.atan2(il.xt, Math.max(1100, a.gs * 14)) * R2D, -32, 32);
    else if (this.nav && this.route[this.leg]) { const w = this.route[this.leg]; trk = Math.atan2(w.x - a.pos.x, w.y + a.pos.z) * R2D;
      const p = this.route[this.leg - 1]; if (p && w.awy) { const c = Math.atan2(w.x - p.x, w.y - p.y), dx = a.pos.x - p.x, dy = -a.pos.z - p.y, xt = dx * Math.cos(c) - dy * Math.sin(c); if (Math.abs(xt) < 4000 && Math.hypot(w.x - a.pos.x, w.y + a.pos.z) > 3000) trk = c * R2D - clamp(Math.atan2(xt, Math.max(1500, a.gs * 20)) * R2D, -35, 35); } } // 두 지점을 잇는 선 위로 난다
    const err = trk !== null ? norm180(trk - a.track) : norm180(this.hdg - MAGVAR - a.hdg);
    let bank = clamp(Math.atan(a.tas * err * D2R * (this.locCap ? 0.17 : 0.13) / 9.8) * R2D * 1.3, -25, 25);
    if (a.agl < 60) bank = clamp(bank, -6, 6);
    if (a.onGround) {
      c.roll = 0; c.pitch = 0; if (this.autoConfig && a.mainGround && this.flare) { c.throttle = 0; c.reverse = a.gs > 30; }
      if (il && this.locCap) { const e2 = norm180(this.dest.hdg - clamp(il.xt * 0.35, -6, 6) - a.hdg); c.yaw = clamp(e2 * 0.12 + a.w.y * R2D * 0.1, -1, 1); }
      if (a.gs < 12 && this.locCap) { this.engage(false); this.appr = this.at = this.vnav = this.nav = this.autoConfig = false; c.throttle = 0; c.reverse = false; }
      return;
    }
    c.roll = clamp((bank - a.roll) * 0.9 / 18, -0.45, 0.45); c.yaw = a.asym || 0;
    // 종방향
    let vs; const V = Math.max(a.gs, 60);
    const h = a.agl;
    if (this.gsCap && il) {
      const path = il.aim * Math.tan(3 * D2R) - il.h;
      vs = -a.gs * Math.tan(3 * D2R) + clamp(path * 0.22, -4, 3);
      if (h < 14 || this.flare) {
        this.flare = true; if (!a.t.ftr || h < 4) this.flareAT = true; vs = -((a.t.ftr ? .8 : .55) + Math.max(0, h) * 0.19);
        const crab = norm180(this.dest.hdg - a.hdg); if (h < 8) c.yaw = clamp(crab * 0.12, -1, 1);
      }
    } else {
      const ea = this.alt * FT - a.pos.y;
      if (this.ver === 'VS') { vs = this.vs * FT / 60; if (Math.abs(ea) < Math.max(40, Math.abs(a.vel.y) * 9) && Math.sign(ea) === Math.sign(vs || 1) || Math.abs(ea) < 25) this.ver = 'ALT'; }
      if (this.ver === 'ALT') vs = clamp(ea * 0.11, this.desc && this.vnav ? -Math.max(9, Math.min(15, a.gs * 0.062)) : -9, a.t.ftr ? 28 : 13);
      if (vs > 0 && a.ias < this.spd * KT - 5 && !this.toga) vs = Math.min(vs, Math.max(0.5, (a.t.ftr ? 28 : 13) + (a.ias / KT - this.spd) * 0.9)); // 상승 중 속도 보호
      vs = clamp(vs, -a.tas * 0.14, a.tas * 0.2);
    }
    if (a.dead && !this.flare) vs = Math.min(vs, clamp(-a.tas / (a.glideR * 1.25) + (a.ias / KT - this.glide()) * .3, -22, 4)); // 엔진이 없으면 높이 대신 활공 속도를 지킨다
    const gc = Math.asin(clamp(vs / V, -0.3, 0.3)) * R2D;
    let qd = clamp((gc - a.gamma) * (this.flare ? 1.5 : 0.75), -3, 3);
    c.pitch = clamp(qd / 6, -0.6, 0.6);
  }
  capture(il, act) {
    if (!this.appr || !il || this.ga) return;
    if (!this.locCap && il.valid && Math.abs(il.locAng) < 4 && Math.abs(norm180(this.ac.track - this.dest.hdg)) < 100 &&
      Math.abs(il.xt) < Math.max(250, this.ac.gs * Math.abs(Math.sin(norm180(this.ac.track - this.dest.hdg) * D2R)) * 19)) { this.locCap = act; }
    if (this.locCap && !this.gsCap && il.gsDev > -0.12 && il.gsDev < 0.9 && il.along > 0 && Math.abs(il.locAng) < 1.5) { this.gsCap = act; if (act) this.vs = 0; }
  }
  glide() { const a = this.ac, f = a.ctl.flap; return Math.round(vspeeds(a.t, a.mass).stall(f) * (f ? 1.3 : 1.42)); } // 가장 멀리 가는 활공 속도(kt)
  decel() { const a = this.ac; return 14 * NM + Math.max(0, a.gs - a.tas) * 160 + (a.pos.y > 3400 ? 3 * NM : 0); } // 뒷바람과 10,000피트 감속분만큼 일찍 강하
  goAround() { // 활공각을 못 잡고 활주로에 다다르면 장주를 돌아 다시 접근
    const c = this.ac.ctl; this.setRoute(null, this.dest, this.cruise); this.locCap = this.gsCap = this.flare = this.flareAT = false; this.ga = this.nav = this.desc = true; c.spoiler = 0; c.gear = 0; c.flap = Math.min(c.flap, this.ac.t.toFlap); this.missed = 0; this.note = '접근이 너무 높거나 빨라 복행합니다. 한 바퀴 돌아 다시 접근합니다';
  }
  runVnav(il) {
    const a = this.ac, d = this.distToGo(), v = vspeeds(a.t, a.mass), alt = a.pos.y / FT, elev = this.dest.elev / FT;
    if (a.onGround) return;
    const ifAlt = Math.ceil((elev + 9.0 * NM * Math.tan(3 * D2R) / FT) / 100) * 100;
    const path = ifAlt + Math.max(0, d - this.decel()) * Math.tan(2.75 * D2R) / FT;
    if (!this.desc && !(path > alt + 200) && d < 300 * NM && a.airTime > 40) this.desc = true;
    if (this.desc) { this.phase = 'DES'; this.alt = Math.min(Math.max(this.alt, this.safe || 0), Math.max(ifAlt, Math.round(path / 100) * 100)); this.ver = 'ALT'; }
    else { this.phase = alt > this.cruise - 300 ? 'CRZ' : 'CLB'; this.alt = this.cruise; this.ver = 'ALT'; }
    // 지형 안전고도: 진행 방향 9해리 이내 최고 지형 + 1,000피트
    if ((this.mst = (this.mst || 0) - 1) < 0) {
      this.mst = 60; let m = 0; const W = a.world, tr = a.track * D2R, r = this.nav && this.route[this.leg], br = r ? Math.atan2(r.x - a.pos.x, r.y + a.pos.z) : tr;
      for (const q of [tr, br]) for (let k = 0; k <= 9; k += .5) for (const o of [-1, 0, 1]) { const dx = Math.sin(q) * k + Math.cos(q) * o, dy = Math.cos(q) * k - Math.sin(q) * o; m = Math.max(m, W.terrainHeight(a.pos.x + dx * NM, -a.pos.z + dy * NM)); }
      this.safe = Math.ceil((m / FT + 1000) / 100) * 100;
    }
    if (!this.locCap && d > 12 * NM && this.alt < this.safe) { this.alt = this.safe; }
    const last = this.leg >= this.route.length - 1; if (this.ga && this.leg >= this.route.length - 2) this.ga = false;
    if (this.on && this.autoConfig && this.desc && last && !this.gsCap && !this.ga && !a.dead && il && a.agl > 120 && (d < 2.2 * NM || d < 4 * NM && il.gsDev > 0.9)) { if ((this.missed = (this.missed || 0) + 1) > 180) { this.goAround(); this.alt = Math.max(ifAlt, this.safe || 0); return; } } else this.missed = 0;
    // 속도
    const f = a.ctl.flap;
    let s = a.t.ftr ? alt < 10000 ? 300 : 350 : alt < 10000 ? 250 : 290; s = Math.min(s, this.desc ? a.t.vap || 999 : a.t.vclb && alt < this.cruise - 300 ? a.t.vclb : a.t.vap || 999); s = Math.min(s, (a.t.mcr || 0.78) * a.at.a * Math.sqrt(a.at.sigma) / KT);
    if (!this.desc && alt - (this.depElev || 0) < 1500) s = v.v2 + 12; else if (!this.desc && f > 0) s = Math.min(s, a.t.flaps[f].vfe - 15);
    if (d < 22 * NM) s = Math.min(s, 210); if (d < 13 * NM) s = Math.min(s, 180, a.t.flaps[1].vfe - 15); if (d < 7 * NM) s = Math.min(s, v.vref + 5);
    if (this.desc && f > 0) s = Math.min(s, Math.max(v.vref + 5, a.t.flaps[f].vfe - 8));
    if (a.t.ftr && this.desc) s = Math.max(s, v.vref + 5); if (this.ga) s = Math.min(s, 200);
    if (this.desc && d < 22 * NM) this.appr = true;
    this.spd = Math.round(s);
    // 자동 형상 (VNAV 완전 자동)
    if (this.autoConfig) {
      const k = a.ias / KT, c = a.ctl, n = a.t.flaps.length - 1; let w = c.flap;
      if (!this.desc) { if (a.agl > 15 && a.vel.y > 1) c.gear = 0; if (alt - (this.depElev || 0) > 1200) for (let i = c.flap; i > 0; i--) if (k > v.stall(i - 1) * 1.27) { w = i - 1; break; } }
      else {
        const T = a.t, st = T.ldFlap < 4 ? [1, 1, 1, T.ldFlap] : [1, 2, 3, T.ldFlap], ok = (i, g = 0) => k < T.flaps[st[i]].vfe - g;
        if (d > 12 * NM && a.agl > 300) c.gear = 0; if (d > 21 * NM) for (let i = c.flap; i > 0; i--) if (k > v.stall(i - 1) * 1.27) { w = i - 1; break; } // 활주로가 바뀌어 다시 멀어졌을 때
        if (d < 20 * NM && ok(0)) w = Math.max(w, st[0]); if (d < 14 * NM && ok(1)) w = Math.max(w, st[1]); if (d < 9 * NM && ok(2, 5)) { w = Math.max(w, st[2]); c.gear = 1; c.armed = true; } if (d < 7.5 * NM && ok(3, 3)) w = Math.max(w, st[3]); if (d < 6 * NM) { c.gear = 1; c.armed = true; c.autobrake = Math.max(c.autobrake, a.t.ftr || this.dest.len < 2400 ? 3 : 2); }
      }
      if (w !== c.flap && Math.abs(a.flapPos - c.flap) < 0.05) c.flap = w;
      if (this.desc && d > 9 * NM && k > this.spd + 12) c.spoiler = 0.5; else if (!a.onGround) c.spoiler = 0;
    }
  }
}
