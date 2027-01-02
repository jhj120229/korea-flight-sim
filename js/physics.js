import { Quaternion, Vector3 } from '../lib/three.module.js';
import { atmosphere, clamp, KT, FT, D2R, R2D, norm360, NM } from './geo.js?v=08d9b54b';
const G = 9.80665;
const v1 = new Vector3(), v2 = new Vector3(), F = new Vector3(), M = new Vector3(), qi = new Quaternion(), dq = new Quaternion();
// 순항할 때 연료가 줄어드는 빠르기(kg/s)와 활공비 근사
export const fuelRate = (t, m) => m * G / (t.prop ? 15 : t.ftr ? 9 : 17) * (t.prop ? 0.9e-5 : t.ftr ? 2.2e-5 : 1.55e-5) + (t.engs || 2) * .08 * t.thrust / 117000;
// 엔진 이름: 왼쪽부터 센다
export const engName = (t, j) => (t.engs === 1 ? [''] : t.engs === 3 ? ['왼쪽 ', '가운데 ', '오른쪽 '] : t.engs === 4 ? ['1번 ', '2번 ', '3번 ', '4번 '] : ['왼쪽 ', '오른쪽 '])[j] + '엔진';
const RAT = /^(a(?!t76)|b7[678]|b748|b74g|rok1|tu20)/; // 엔진이 모두 꺼지면 바람개비 발전기(RAT)가 나오는 기종
// 기체 좌표계: +X 오른쪽, +Y 위, -Z 기수. 월드: +X 동, +Y 위, -Z 북
export class Aircraft {
  constructor(type, world) {
    this.t = type; this.world = world;
    this.pos = new Vector3(); this.vel = new Vector3(); this.q = new Quaternion(); this.w = new Vector3();
    this.payload = type.maxPayload * 0.7; this.fuel = 8000;
    this.ctl = { pitch: 0, roll: 0, yaw: 0, throttle: 0, flap: 0, gear: 1, spoiler: 0, armed: false, brake: 0, parking: false, reverse: false, autobrake: 0, push: 0 };
    this.E = type.engs || 2; this.sw = Array(this.E).fill(true); this.ign = Array(this.E).fill(false); this.ht = Array(this.E).fill(1); this.spool(.21); this.flapPos = 0; this.gearPos = 1; this.spoilerPos = 0; this.revPos = 0; this.abPos = 0; this.chute = 0;
    this.engine = [true, true]; this.out = [false, false]; this.flow = 0; this.rat = 0; this.hasRat = RAT.test(type.id); this.asym = 0; this.first = Math.random() < .5 ? 0 : 1; // out: 연료가 끊겨 꺼진 엔진
    this.surf = { ail: 0, elev: 0, rud: 0, steer: 0 };
    this.onGround = true; this.mainGround = true; this.compress = [0, 0, 0]; this.wheelSpin = 0;
    this.at = atmosphere(0); this.alpha = 0; this.stallAlpha = 15; this.mach = 0; this.tas = 0; this.wind = new Vector3(); this.windT = new Vector3(); this.turb = 0; this.gust = new Vector3(); this.time = 0;
    this.sep = [0, 0]; this.spin = 0; this.buffet = 0; this.prot = false; this.bias = Math.random() < .5 ? -1 : 1; this.spun = false; // sep: 왼쪽·오른쪽 날개의 실속 정도, spin: 스핀(+ 오른쪽)
    this.crashed = null; this.events = []; this.stall = false; this.gload = 1; this.airTime = 0; this.nz = 1;
    const g = type.gear, gk = this.gk = type.mtow / 79000 * (type.ftr ? 1.5 : 1), eb = type.engB || [5.1, -2.75, -2];
    this.gears = [
      { p: new Vector3(g.nose[0], g.nose[1], g.nose[2]), k: 4.2e5 * gk * (type.ftr ? 2.6 : 1), c: 7e4 * gk * (type.ftr ? 1.7 : 1), nose: true },
      { p: new Vector3(-g.main[0], g.main[1], g.main[2]), k: 1.35e6 * gk, c: 1.9e5 * gk },
      { p: new Vector3(g.main[0], g.main[1], g.main[2]), k: 1.35e6 * gk, c: 1.9e5 * gk }];
    const hs = type.span / 2;
    this.body = [
      { p: new Vector3(...type.tail), n: 'tail' },
      { p: new Vector3(-eb[0], eb[1], eb[2]), n: 'eng' }, { p: new Vector3(...eb), n: 'eng' },
      { p: new Vector3(-hs, type.tipY ?? 0.7, type.ftr ? 1.5 : 4), n: 'wing' }, { p: new Vector3(hs, type.tipY ?? 0.7, type.ftr ? 1.5 : 4), n: 'wing' },
      { p: new Vector3(0, type.belly ? type.belly : type.wide ? -2.95 : type.prop ? -1.45 : -2.05, -type.length * 0.38), n: 'nose' }];
    this.tailLim = Math.atan2(type.tail[1] - g.main[1], type.tail[2] - g.main[2]) * R2D - 1.8; // 바퀴가 닿은 채 꼬리가 끌리지 않는 최대 기수각
    this.dm = { w: [1, 1], s: [1, 1], fy: 99, fin: 1, e: [false, false], gear: false, hull: false, leak: 0, left: 0, fire: 0, at: null, n: 0 }; // 부서진 곳. w, s: 날개와 수평꼬리가 남은 비율, fy: 수직꼬리가 잘린 높이
    this.flood = 0; this.dip = 0; this.ditched = false; this.soft = 0; this.block = null; this.derive();
  }
  // 부분 파손. k: w 날개, s 수평꼬리, v 수직꼬리, e 엔진, g 착륙장치, h 동체. 나머지는 계속 난다
  lose(k, side = 0, f = 1, o = {}) {
    const d = this.dm, i = side > 0 ? 1 : 0; if (this.safe && !o.force) return false;
    if (k === 'w') { if (f > d.w[i] - .015) return false; d.w[i] = f; const b = this.body[3 + i]; b.p.x = (i ? 1 : -1) * this.t.span / 2 * f; if (f < .9) { d.leak = Math.max(d.leak, (1 - f) * 14 * Math.min(1, this.fuel / 4000)); d.left = this.fuel * .45; } }
    else if (k === 's') { if (f > d.s[i] - .03) return false; d.s[i] = f; } else if (k === 'v') { if (o.y > d.fy - .2) return false; d.fy = o.y; d.fin = f; if (o.tt) d.s = [.05, .05]; }
    else if (k === 'e') { if (d.e[i]) return false; d.e[i] = true; this.engine[i] = false; if (this.t.engs === 1) this.engine = [false, false]; }
    else if (k === 'g') { if (d.gear) return false; d.gear = true; this.ctl.gear = this.gearPos = 0; this.soft = this.time + 3; }
    else if (k === 'h') { if (d.hull) return false; d.hull = true; }
    if (o.at) d.at = o.at.slice(0, 3); d.n++; if (o.fire) d.fire = Math.max(d.fire, o.fire); if (o.leak) { d.leak = Math.max(d.leak, o.leak); d.left = this.fuel * .45; } this.events.push({ k: 'lose', p: k, side, f, ...o }); return true;
  }
  get broken() { // 화면에 띄울 말
    const d = this.dm, S = ['왼쪽 ', '오른쪽 '], L = []; for (const i of [0, 1]) if (d.w[i] < 1) L.push(S[i] + (d.w[i] > .8 ? '날개 끝' : '날개')); for (const i of [0, 1]) if (d.e[i]) L.push(S[i] + '엔진'); if (d.fin < 1) L.push('수직꼬리'); if (d.s[0] < 1 || d.s[1] < 1) L.push('수평꼬리'); if (d.gear) L.push('착륙장치'); if (d.hull) L.push('동체'); return L;
  }
  // 물: 동체가 밀어낸 물만큼 뜨고, 빠를수록 세게 끌린다. 부드럽게 내리면 뜬 채로 멈춘다
  swim(dt, gy, m) {
    const t = this.t, H = t.length, by = this.body[5].p.y, dr = (t.ftr ? .7 : t.wide ? 1.25 : t.prop ? .7 : .95) / Math.max(.05, 1 - this.flood), P = this.pts ||= [[0, -.32], [0, -.12], [0, .12], [0, .32], [-.3, .02], [.3, .02]], sp = this.gs || 0, wv = sp < 12 ? Math.sin(this.time * 1.15) * .09 + Math.sin(this.time * .7 + this.pos.x * .05) * .07 : 0; let D = 0, N = 0;
    for (let i = 0; i < 6; i++) { const w = i > 3; v1.set(P[i][0] * t.span * .5 * this.dm.w[i === 5 ? 1 : 0], by + (w ? .75 : 0), P[i][1] * H).applyQuaternion(this.q); const d = gy + wv - this.pos.y - v1.y; if (d <= 0) continue; v2.copy(this.w).applyQuaternion(this.q).cross(v1).add(this.vel); const e = Math.min(d / dr, 3), n = clamp(m * G * (w ? .22 : .25) * e - v2.y * m * (w ? .1 : .25) * (2.6 + sp * .07) * Math.min(1, e * 1.5), 0, m * G * .9); N += n; if (!w) D += Math.min(e, 1.6) / 4; v2.set(0, n, 0); F.add(v2); M.add(v1.cross(v2)); }
    this.dip = D; if (D <= 0) return false;
    if (!this.ditched) { const e = this.euler(), sink = -this.vel.y, r = Math.abs(e.roll); if (sink > 7.5 || e.pitch < -6 || r > 22 && sp > 30 || sp > 125 || sp > 100 && sink > 3.5) { this.crash('수면에 너무 세게 부딪쳤습니다'); return true; }
      const rough = sink > 3.6 || r > 10 && sp > 30 || e.pitch < -1.5 && sp > 35, gd = this.gearPos > .5 && sp > 30; this.ditched = true; this.events.push({ k: 'ditch', vs: sink * 196.85, ias: this.ias / KT, pitch: e.pitch, roll: e.roll, rough, sp }); if (sp > 30) { if (gd) this.lose('g', 0, 1); if (rough) { this.lose('e', e.roll < 0 ? -1 : 1, 1); this.lose('h', 0, 1); } } }
    this.engine[0] = this.engine[1] = false; this.apOn = false; const k = Math.min(1.5, D * 1.25) * (1 + .5 * this.gearPos), a = (.5 * Math.min(1, sp) + .035 * sp + .003 * sp * sp) * k;
    const hx = Math.sin(this.hdg * D2R), hz = -Math.cos(this.hdg * D2R), lat = this.vel.x * -hz + this.vel.z * hx; if (sp > .01) { F.x -= this.vel.x / sp * a * m; F.z -= this.vel.z / sp * a * m; } F.x -= -hz * lat * m * 1.2 * k; F.z -= hx * lat * m * 1.2 * k; F.x += this.wind.x * m * .004; F.z += this.wind.z * m * .004;
    const q = 1 - Math.min(.5, 1.5 * dt); this.w.x *= q; this.w.z *= q; this.w.y *= 1 - .8 * dt;
    this.flood = Math.min(1, this.flood + dt * (this.dm.hull || this.dm.w[0] < .6 || this.dm.w[1] < .6 ? 1 / 150 : this.flood < .3 ? 1 / 1500 : 0)); if (this.pos.y < gy - (t.ftr ? 2.5 : 4)) this.crash('물에 가라앉았습니다'); return true;
  }
  get stalled() { return Math.max(this.sep[0], this.sep[1]) > .45; } // 한쪽이라도 실속
  get spinning() { return Math.abs(this.spin) > .35; }
  // 엔진 j(왼쪽부터)가 어느 쪽인가: 0 왼쪽, 1 오른쪽, 2 가운데
  eside(j) { const E = this.E; return E === 1 || E === 3 && j === 1 ? 2 : E === 4 ? +(j > 1) : +(j > 0); }
  both(a, j) { const s = this.eside(j); return s < 2 ? a[s] : this.E === 1 ? a[0] : a[0] && a[1]; }
  hurt(j) { const e = this.engine, s = this.eside(j); return s < 2 ? !e[s] : !e[0] && !e[1]; } // 부서진 엔진
  starved(j) { return this.both(this.out, j); } // 연료가 끊긴 엔진
  live(j) { return this.sw[j] && !this.hurt(j) && !this.starved(j); }
  get dead() { for (let j = 0; j < this.E; j++) if (this.live(j)) return false; return true; } // 도는 엔진이 없다
  get dark() { return this.dead && (this.dry || !this.onGround); } // 지상에서 일부러 끄면 바깥 전원을 쓴다
  spool(v) { this.en = Array(this.E).fill(v); this.n1 = [v, v]; }
  // 엔진 스위치. 켤 수 없으면 까닭을 돌려준다
  toggle(j, v = !this.sw[j]) {
    if (this.wreck || this.crashed || this.hurt(j)) return 'hurt'; if (v === this.sw[j]) return ''; if (v && this.starved(j)) return 'fuel';
    this.sw[j] = v; this.ign[j] = v; this.events.push({ k: v ? 'start' : 'cut', j }); return '';
  }
  get dry() { return this.out[0] && this.out[1]; }
  get endur() { return this.fuel / fuelRate(this.t, this.mass); } // 남은 비행시간(초)
  get low() { return !this.dry && this.endur < 900; }
  get glideR() { const t = this.t, f = Math.min(Math.round(this.flapPos), t.flaps.length - 1); return (t.ftr ? .36 : .42) * Math.sqrt(Math.PI * t.AR * .8 / (t.CD0 + .003 + t.flaps[f].dCD + .017 * this.gearPos)); } // 바람 없이 1m 내려가며 나아가는 거리
  // 연료가 바닥나면 한쪽 엔진부터 털털거리다 꺼지고, 다시 채우면 살아난다
  feed(dt) {
    if (this.wreck) return; const one = this.t.engs === 1, f = Math.max(this.flow, .02), A = this.first, set = (i, v) => { if (this.out[i] === v) return; this.out[i] = v; this.events.push({ k: v ? 'flame' : 'relight', i }); };
    if (one) { if (this.fuel <= 0) { set(0, true); set(1, true); } } else { if (this.fuel < fuelRate(this.t, this.mass) * 25) set(A, true); if (this.fuel <= 0) { set(A, true); set(1 - A, true); } }
    if (this.fuel > fuelRate(this.t, this.mass) * 40) { set(0, false); set(1, false); }
    const left = one || this.out[A] ? this.fuel : this.fuel - fuelRate(this.t, this.mass) * 25; this.cough = left > 0 && left < f * 6 && !this.dry; this.coughI = one ? 0 : this.out[A] ? 1 - A : A;
    if (this.cough && (this.cq = (this.cq || 0) - dt) < 0) { this.cq = .35 + Math.random() * .6; this.cv = .45 + Math.random() * .4; this.events.push({ k: 'cough', i: this.coughI }); }
    { const d = this.dark; if (d && !this.wasDark) this.darkT = this.time; this.wasDark = d; }
    this.rat += clamp((this.dark && this.hasRat && (this.rat > 0 || this.tas > 50) ? 1 : 0) - this.rat, -dt, dt / 1.5);
  }
  get mass() { return this.t.oew + this.payload + this.fuel; }
  place(x, z, y, hdgTrue, speed = 0, pitch = 0, gamma = 0) {
    this.pos.set(x, y, z);
    this.q.setFromAxisAngle(v1.set(0, 1, 0), -hdgTrue * D2R);
    this.q.multiply(dq.setFromAxisAngle(v1.set(1, 0, 0), pitch * D2R));
    const h = hdgTrue * D2R, cg = Math.cos(gamma * D2R);
    this.at = atmosphere(y); this.ias = speed * Math.sqrt(this.at.sigma); this.tas = speed; this.vel.set(Math.sin(h) * cg * speed, Math.sin(gamma * D2R) * speed, -Math.cos(h) * cg * speed).add(this.wind.clone().multiplyScalar(speed > 0 ? 1 : 0));
    this.w.set(0, 0, 0); this.derive();
  }
  step(dt) {
    if (this.crashed) return;
    const t = this.t, c = this.ctl, m = this.mass;
    this.time += dt;
    if (this.wreck) { c.throttle = 0; c.reverse = false; c.roll = this.wreck * .3; c.pitch = -.12; c.yaw = this.wreck * .5; if (this.onGround) { c.roll = c.pitch = 0; c.yaw = this.wreck * .1; c.brake = 1; if ((this.gs < 1 || this.wreckG && this.time - this.wreckT > 5) && this.crash('멈춰 섰습니다')) return; } this.apOn = false; } // 충돌 뒤에는 조종이 듣지 않는다
    this.feed(dt); const dry = this.dry, dm = this.dm; if (dm.leak > 0) { const l = Math.min(dm.leak * dt, dm.left, this.fuel); dm.left -= l; this.fuel -= l; if (l <= 0) dm.leak = 0; } if (dm.fire > 0) dm.fire -= dt; if (dm.gear) c.gear = 0;
    // 작동기 (엔진이 모두 꺼지면 유압이 약해져 느리게 움직이고, 기어는 무게로만 내려간다)
    const mv = (a, b, r) => a + clamp(b - a, -r * dt, r * dt);
    this.flapPos = mv(this.flapPos, c.flap, (t.ftr ? .35 : 0.22) * (dry ? .4 : 1));
    this.gearPos = mv(this.gearPos, dry ? Math.max(c.gear, this.gearPos) : c.gear, dry ? .07 : t.ftr ? .19 : 0.11);
    this.spoilerPos = mv(this.spoilerPos, c.spoiler, dry ? .6 : 1.4);
    this.revPos = mv(this.revPos, c.reverse && this.mainGround && !t.ftr && !dry ? 1 : 0, 0.8);
    if (t.chute) { if (c.reverse && this.mainGround && this.gs > 25) this.chuteOut = true; else if (this.gs < 7 || c.throttle > .3 || !c.reverse && this.gs < 20) this.chuteOut = false; this.chute = this.chuteOut ? mv(this.chute, 1, 1.1) : 0; } // 감속 낙하산
    const s = this.surf, r6 = (dry ? 3.8 : 6) * dt;
    s.ail += (c.roll - s.ail) * r6; s.elev += (c.pitch - s.elev) * r6; s.rud += (c.yaw - s.rud) * r6;
    const at = atmosphere(this.pos.y); this.at = at;
    // 바람: 비행 중에 바꾸면 초당 약 2.5노트씩 옮겨 간다
    v1.copy(this.windT).sub(this.wind); { const l = v1.length(); if (l > 1e-4) this.wind.addScaledVector(v1, Math.min(1, 1.3 * dt / l)); }
    // 돌풍
    if (this.turb > 0) {
      const T = this.time, a = this.turb * (this.onGround ? 0.4 : 1);
      this.gust.set(Math.sin(T * 0.9) + Math.sin(T * 2.3 + 1), (Math.sin(T * 1.7 + 2) + Math.sin(T * 3.1)) * 0.6, Math.sin(T * 1.1 + 4) + Math.sin(T * 2.7 + 3)).multiplyScalar(a);
    } else this.gust.set(0, 0, 0);
    const agl = this.agl, ws = this.onGround ? 0.75 : clamp(0.75 + agl / 1200, 0.75, 1.25);
    qi.copy(this.q).invert();
    v1.copy(this.vel).addScaledVector(this.wind, -ws).sub(this.gust).applyQuaternion(qi);
    const u = -v1.z, V = v1.length(), al = V > 3 ? Math.atan2(-v1.y, Math.max(u, 0.1)) : 0, be = V > 3 ? Math.asin(clamp(v1.x / V, -1, 1)) : 0;
    const qd = 0.5 * at.rho * V * V, mach = V / at.a;
    this.alpha = al * R2D; this.beta = be * R2D; this.tas = V; this.mach = mach; this.ias = Math.sqrt(2 * qd / 1.225);
    // 플랩 보간
    const i0 = Math.min(Math.floor(this.flapPos), t.flaps.length - 1), i1 = Math.min(i0 + 1, t.flaps.length - 1), ff = this.flapPos - i0;
    const L = k => t.flaps[i0][k] * (1 - ff) + t.flaps[i1][k] * ff;
    const clmax = L('max');
    let CL = t.CL0 + L('dCL') + t.CLa * al;
    const aStall = (clmax - t.CL0 - L('dCL')) / t.CLa;
    this.stallAlpha = aStall * R2D;
    // 좌우 날개를 따로 계산한다. 내려가는 날개, 바람 반대쪽 날개, 보조날개를 내린 쪽이 먼저 실속하고 그쪽으로 기운다
    const prR = -this.w.z, yrR = -this.w.y, arm = t.span * .3 / Math.max(V, 25), S2 = this.sep, wing = [0, 0], fly = !this.onGround && V > 12;
    if (S2[0] + S2[1] < .02 && Math.abs(this.spin) < .05 && Math.random() < dt) this.bias = Math.random() < .5 ? -1 : 1;
    for (let i = 0; i < 2; i++) {
      const g = i ? 1 : -1, blow = t.prop ? .07 : .02, da = clamp(g * (prR + yrR * .5) * arm, -.3, .3) - g * be * .35 - g * s.ail * .035 + g * this.bias * .02 + (this.n1[1 - i] - this.n1[i]) * blow * .5, x = al + da - aStall + (S2[i] > .5 ? .05 : 0), k = fly ? clamp(x / .075, 0, 1) : 0;
      S2[i] += (k * k * (3 - 2 * k) - S2[i]) * Math.min(1, dt / (k > S2[i] ? S2[1 - i] > S2[i] + .1 ? 1.1 : .2 : .45));
      const att = clamp(CL + t.CLa * da, -1, clmax), plate = 1.05 * Math.sin(2 * clamp(al + da, -1.5, 1.5)); wing[i] = att + (plate - att) * S2[i];
    }
    const sepA = (S2[0] + S2[1]) / 2, sepD = S2[1] - S2[0], grip = 1 - .75 * sepA; // grip: 보조날개와 승강타가 듣는 정도
    const A0 = 1 - (1 - dm.w[0]) * .8, A1 = 1 - (1 - dm.w[1]) * .8; CL = sepA > .001 ? (wing[0] + wing[1]) / 2 : clamp(CL, -1, clmax); CL *= (A0 + A1) / 2; // 날개가 잘린 만큼 양력이 준다
    this.stall = !this.onGround && (al > aStall - .035 || sepA > .3); this.buffet = fly ? clamp((al - aStall + .05) / .06, 0, 1) * .35 + sepA * .65 : 0;
    const lift0 = t.ftr ? this.mainGround ? .35 : .06 : this.mainGround ? 0.65 : 0.38;
    CL *= 1 - lift0 * this.spoilerPos; if (this.wreck) CL *= .3;
    const ge = clamp((agl + 2) / t.span, 0.08, 1), kge = 33 * ge * ge * ge / (1 + 33 * ge * ge * ge);
    let CD = t.CD0 + L('dCD') + 0.017 * this.gearPos + 0.045 * this.spoilerPos * (this.mainGround ? 1.8 : 1) + CL * CL / (Math.PI * t.AR * 0.8) * Math.max(kge, 0.35) + 0.6 * be * be;
    { const sn = Math.sin(clamp(al, 0, 1.57)); CD += sepA * 1.6 * sn * sn; } if (this.wreck) CD += .1; { let k = 0; for (let j = 0; j < this.E; j++) k += !this.live(j); CD += .0024 * k / this.E; } CD += .02 * (2 - A0 - A1) + .006 * (dm.e[0] + dm.e[1]) + (dm.hull ? .008 : 0);
    if (t.ftr) { // 음속 근처에서 솟았다가 초음속에서 조금 줄어드는 조파 저항. 한계 속도를 넘으면 급히 커진다
      const r = clamp((mach - t.mcr - .02) / (1.08 - t.mcr), 0, 1); CD += t.wave * r * r * (3 - 2 * r) * (1 - .3 * clamp((mach - 1.15) / .8, 0, 1)) + Math.max(0, mach - t.mmo) ** 2 * 6 + t.chute * this.chute / t.S;
    } else { const mdd = (t.mcr || .78) + .01; if (mach > mdd) CD += Math.pow(mach - mdd, 2) * 14; }
    // 추력
    const idle = 0.21 + clamp(this.pos.y / 40000, 0, 0.12);
    let T = 0, TL = 0, fl = 0; const fj = t.ftr, thr = fj ? Math.min(1, c.throttle / .85) : c.throttle, lapse = Math.pow(at.sigma, 0.75) * (fj ? clamp(1 - .32 * mach + .1 * mach * mach, .7, 1) : Math.max(0.35, 1 - 0.68 * mach + 0.05 * mach * mach));
    this.abPos = mv(this.abPos, t.ab && this.fuel > 0 && !this.cough && Math.max(...this.en) > .88 ? clamp((c.throttle - .85) / .15, 0, 1) : 0, 1.6); const abk = 1 + this.abPos * (t.ab - 1) * (1 + (.08 + .62 * (1 - at.sigma)) * Math.min(mach, 2.1)), sfc = t.prop ? 0.9e-5 : fj ? 2.2e-5 + 2.8e-5 * this.abPos : 1.55e-5;
    let off = false; const E = this.E, N = this.en, armE = Math.abs((t.engB || [5.1])[0]), far = t.id === 'il62' ? [1.05, .65] : [1.75, 1]; // far: 4발기 바깥·안쪽 엔진까지의 거리 비율
    for (let j = 0; j < E; j++) {
      const sd = this.eside(j), lit = this.live(j), sick = lit && this.cough && (sd === this.coughI || sd === 2), cmd = !lit ? !this.hurt(j) && !t.prop ? Math.min(.085, V / 1500) : 0 : sick ? idle * this.cv * 1.6 : idle + (1 - idle) * (c.reverse && this.revPos > 0.5 ? 0.75 : c.reverse ? 0 : thr);
      const rate = (lit && this.ign[j] ? .024 : 0.07 + 0.28 * N[j]) * (fj ? 1.9 : 1); if (!lit || this.ign[j]) off = true; // 시동은 천천히 걸린다
      N[j] += clamp(cmd - N[j], -rate * 1.0 * dt, rate * dt); if (lit && this.ign[j] && N[j] > idle * .92) { this.ign[j] = false; this.events.push({ k: 'lit', j }); }
      const n = Math.max(0, (N[j] - 0.1) / 0.9), th = (t.prop ? Math.min(t.thrust, t.power * .82 / Math.max(V, 1)) * Math.sqrt(at.sigma) : t.thrust * lapse * (t.ab ? abk : 1)) * Math.pow(n, fj ? 2.2 : 1.75);
      const Ti = th * (this.revPos > 0.5 ? -0.42 : 1), ff = lit ? (th * sfc + 0.08 * t.thrust / 117000) : 0; T += Ti; TL += (sd === 2 ? 0 : sd ? -Ti : Ti) * (E === 4 ? far[j === 1 || j === 2 ? 1 : 0] : 1); fl += ff; this.fuel = Math.max(0, this.fuel - ff * dt); this.ht[j] += ((lit ? 1 : 0) - this.ht[j]) * dt / 14;
    }
    if (E === 4) { this.n1[0] = (N[0] + N[1]) / 2; this.n1[1] = (N[2] + N[3]) / 2; } else { this.n1[0] = N[0]; this.n1[1] = N[E - 1]; }
    this.thrustNow = T; this.flow = fl;
    // 기체 좌표 힘
    const ca = Math.cos(al), sa = Math.sin(al), Lf = qd * t.S * CL, Df = qd * t.S * CD;
    F.set(-qd * t.S * 0.75 * be, Lf * ca + Df * sa, -(T + Lf * sa - Df * ca));
    this.nz = F.y / (m * G);
    // 회전: 각속도 명령 + 풍향계 안정성
    const eff = clamp(qd / 3200, 0, 1.6), p = -this.w.z, q = this.w.x, r = -this.w.y;
    const eu = this.euler();
    const air = !this.onGround;
    const man = t.ftr && !this.apOn, gq = Math.max(V, 60); // 전투기를 직접 조종할 때는 하중 한계까지 빠르게 돈다
    let pc = s.ail * (man ? clamp(t.rr * (V - 30) / 130, 25, t.rr) : 18) * D2R, qc = man ? s.elev * Math.min((s.elev > 0 ? clamp(V * .13, 8, 24) : clamp(V * .08, 5, 14)) * D2R, (s.elev > 0 ? t.nz - 1 : 3) * G / gq) : s.elev * (s.elev > 0 ? 6.5 : 4.8) * D2R;
    let rc = 0;
    if (air) {
      const phi = eu.roll * D2R;
      if (Math.abs(phi) < 1.0 && V > 40) { const lt = G / V * Math.sin(phi); rc = lt * Math.cos(eu.pitch * D2R); qc += Math.min(0.12, G / V * Math.sin(phi) * Math.tan(phi)); }
      if (Math.abs(s.ail) < 0.03 && Math.abs(eu.roll) < 2.5 && !this.apOn) pc = -eu.roll * D2R * 0.5;
      if (!t.ftr && Math.abs(eu.roll) > 67 && sepA < .3 && Math.abs(this.spin) < .1) pc -= Math.sign(eu.roll) * 0.25;
      if (agl < 2.5 && this.vel.y > -1) qc = Math.min(qc, (this.tailLim + agl * 2 - eu.pitch) * D2R * 1.4);
      // 손을 떼면 실속 전에 기수가 스스로 내려간다. 끝까지 당기면 실속으로 들어간다(실속 보호를 켜거나 자동조종이면 막는다)
      const pull = this.prot || this.apOn ? 0 : s.elev > 0 ? Math.max(0, s.elev - .3) ** 2 * .56 : s.elev * .3, sp = this.spin, as = Math.abs(sp), lim = aStall - .035 + pull * (t.ftr ? 1 : .8) + clamp((as - .3) / .7, 0, 1) * (t.ftr ? .22 : .17), W = clamp(as * 1.6, 0, 1);
      if (al > lim) qc = Math.min(qc, (lim - al) * 1.6); if (as > .02) qc += (clamp((lim - al) * 1.6, -.45, .45) - qc) * W;
      if (sepA > .01 || as > .02) { pc *= grip * (1 - W); rc *= 1 - W; const O = sp * (t.ftr ? 1.9 : clamp(.85 * Math.sqrt(36 / t.span), .45, 1.1)); pc += O * Math.cos(al); rc += O * Math.sin(al); }
      // 실속한 채 계속 당기면 스핀이 자란다. 초기에 놓으면 풀리고, 자란 뒤에는 반대 러더와 기수 내림이 필요하다
      const seed = clamp(prR * .5, -.35, .35) + clamp(sepD, -1, 1) * .3, on = sepA > .5 && (s.elev > .25 || as > .5) && !this.prot && !this.apOn && !this.wreck; this.spin += ((on ? clamp(sp * 1.25 + s.rud * .95 + seed, -1, 1) : 0) - sp) * dt / (on ? 1.8 : 1.1); if (Math.abs(this.spin) < .001) this.spin = 0;
      if (!this.spun && this.spinning) { this.spun = true; this.events.push({ k: 'spin', side: Math.sign(this.spin) }); } else if (this.spun && as < .12 && sepA < .3) { this.spun = false; this.events.push({ k: 'spinout' }); }
      if (this.wreck) { pc = this.wreck * .55; qc = clamp((-28 - eu.pitch) * .02, -.12, .12); } // 천천히 돌며 떨어진다
    } else if (this.spin = 0, this.spun = false, this.mainGround && s.elev >= 0.05) qc = Math.min(qc, (this.tailLim - eu.pitch) * D2R * 1.1);
    else if (this.mainGround) qc = Math.min(qc, -2.6 * D2R);
    const drop = qd * t.S * t.span * .11, damp = 1 - .55 * sepA;
    const aP = clamp(drop * (wing[0] - wing[1]) * Math.max(S2[0], S2[1]) / t.Ixx, -1.6, 1.6) + (fly ? clamp(drop * 1.15 * (Math.max(wing[0], 0) * A0 - Math.max(wing[1], 0) * A1 - Math.max(wing[0], 0) + Math.max(wing[1], 0)) / t.Ixx, -1.8, 1.8) : 0) + clamp((pc - p) * damp * 3.2 * Math.min(1, eff * 1.6), -0.9 * eff * (man ? 7 : 1), 0.9 * eff * (man ? 7 : 1));
    const tl = (dm.s[0] + dm.s[1]) / 2; if (tl < 1) qc = qc * tl - (1 - tl) * .05;
    const aQ = clamp((qc - q) * 3.0 * Math.min(1, eff * 1.5), -0.36 * eff * (man ? 5 : 1), 0.36 * eff * (man ? 5 : 1));
    const bc = s.rud * 9 * D2R, yw = E === 1 || !off ? 0 : clamp(TL * armE / t.Izz, -.24 * eff, .24 * eff), aR = (rc - r) * 1.2 * Math.min(1, eff) + (be * (.25 + .75 * dm.fin) + bc * dm.fin * (1 - .8 * Math.abs(this.spin)) + .03 * (A0 - A1)) * 1.5 * eff * (1 - .5 * sepA) + yw + clamp(drop * sepD * .3 / t.Izz, -.5, .5); this.asym = eff > .05 ? clamp(-yw / (13.5 * D2R * eff), -1, 1) : 0; // 한쪽 엔진만 돌면 꺼진 쪽으로 기수가 돌아간다
    this.w.x += aQ * dt; this.w.z += -aP * dt; this.w.y += -aR * dt;
    // 지면
    M.set(0, 0, 0);
    const gy = this.world.groundHeight(this.pos.x, this.pos.z);
    let any = false, main = false, sinkMax = 0;
    F.applyQuaternion(this.q); F.y -= m * G;
    if (c.push && this.onGround) { // 견인차
      v2.set(0, 0, 1).applyQuaternion(this.q); const cur = this.vel.dot(v2); F.addScaledVector(v2, clamp((c.push * 1.9 - cur) * m * 0.8, -m * 0.6, m * 0.6));
    }
    if (this.safe) { // 계속 진행 모드: 땅속으로 들어가지 않게 받쳐 준다. 기어를 내리면 동체가 천천히 들린다
      const H = -t.gear.main[1], up = -(H + this.body[5].p.y) - .3, lim = up + (-.5 - up) * this.gearPos;
      if (agl < .3 && this.airTime > 1 && this.vel.y < -6.5) this.crash('지면에 충돌했습니다');
      if (agl < lim) {
        if (agl < lim - 3 || this.vel.y < -5.5) this.crash('지면에 충돌했습니다'); this.pos.y += lim - agl; if (this.vel.y < 0) this.vel.y = 0; any = true;
        if (this.gearPos < .85) { const k = 1 - Math.min(1, 2.2 * dt / Math.max(this.gs || 0, .01)); this.vel.x *= k; this.vel.z *= k; } // 동체가 끌리는 마찰
      }
    }
    const hd = eu.heading * D2R, fx = Math.sin(hd), fz = -Math.cos(hd), rx = Math.cos(hd), rz = Math.sin(hd);
    const contact = (P, k, cc, kind) => {
      v1.copy(P).applyQuaternion(this.q); const y = this.pos.y + v1.y - gy;
      if (y >= 0) return 0;
      v2.copy(this.w).applyQuaternion(this.q).cross(v1).add(this.vel);
      let N = Math.max(0, -y * k - v2.y * cc); if (kind === 'main' && (this.airTime > 1 || this.mAir > 1)) sinkMax = Math.max(sinkMax, -v2.y);
      const vf = v2.x * fx + v2.z * fz, vl = v2.x * rx + v2.z * rz;
      let Fl, Fr;
      if (kind === 'body') { const sp = Math.hypot(vf, vl) + 0.3; Fl = -0.45 * N * vf / sp; Fr = -0.45 * N * vr0(vl, sp); }
      else {
        const st = kind === 'nose' ? this.surf.steer : 0, cs = Math.cos(st), ss = Math.sin(st);
        const lv = vf * cs + vl * ss, sv = -vf * ss + vl * cs;
        const soft = this.world.isPaved(this.pos.x, this.pos.z) ? 0 : 0.07;
        const bk = kind === 'main' ? Math.max(c.parking ? 1 : 0, c.brake, this.abk || 0) : 0;
        const mu = clamp(lv / 0.25, -1, 1) * (0.011 + soft + bk * (c.parking && Math.abs(lv) < 1 ? 0.75 : 0.36));
        const lon = -mu * N;
        const lat = -clamp(sv / Math.max(Math.abs(lv) * 0.16, 0.25), -1, 1) * 0.7 * N;
        Fl = lon * cs - lat * ss; Fr = lon * ss + lat * cs;
      }
      v2.set(fx * Fl + rx * Fr, N, fz * Fl + rz * Fr); F.add(v2); M.add(v1.cross(v2));
      return -y;
    };
    const spd = Math.abs(this.gs || 0), maxSt = (spd < 8 ? 62 : clamp(62 * Math.pow(8 / spd, 1.55), 1.6, 62)) * D2R;
    s.steer += (s.rud * maxSt * (c.push ? 1 : 1) - s.steer) * Math.min(1, 4 * dt);
    const wet = !this.safe && !this.wreck && agl < 14 && this.world.isWater(this.pos.x, this.pos.z);
    if (wet) { this.compress.fill(0); any = this.swim(dt, gy, m); if (this.crashed) return; } else if (this.dip = 0, this.gearPos > 0.85) this.gears.forEach((g, i) => {
      const d = contact(g.p, g.k, g.c, g.nose ? 'nose' : 'main'); this.compress[i] = d; if (d > 0) { any = true; if (!g.nose) main = true; }
    }); else this.compress.fill(0);
    if (agl < 25 && !wet) for (const b of this.body) {
      if (this.gearPos > 0.85 && b.n === 'eng' && Math.abs(eu.roll) < 5) continue;
      if (this.safe && (b.n === 'wing' || b.n === 'eng')) continue;
      const vy = this.vel.y, d = contact(b.p, 1.2e6 * this.gk, 1.5e5 * this.gk, 'body');
      if (d > 0) {
        any = true;
        if (this.world.isWater(this.pos.x, this.pos.z) && this.crash('해상에 추락했습니다')) return;
        const sf = this.time < this.soft; if ((vy < (sf ? -11 : -8.5) || d > (sf ? 2.6 : 1.5) && spd > 8 || Math.abs(eu.roll) > 75 && spd > 20) && this.crash('지면에 충돌했습니다')) return;
        const i = this.body.indexOf(b), sd = b.p.x < 0 ? -1 : 1; if (vy < -5.5 && !sf) { if (b.n === 'eng') this.lose('e', sd, 1, { fire: 12 }); else if (b.n !== 'wing') this.lose('h', 0, 1); }
        if (b.n === 'wing' && spd > 25 && this.time - (this.scr || -9) > .5) { this.scr = this.time; const r = dm.w[i - 3]; if (r < .45) return this.crash('날개가 땅에 걸려 기체가 굴렀습니다'); this.lose('w', sd, r - (spd > 60 ? .12 : .07), { why: 1 }); }
        if (!this['hit_' + b.n]) { this['hit_' + b.n] = true; this.events.push({ k: 'hit', n: b.n }); }
      }
    }
    if (!this.safe && !wet && agl < -4) return this.crash('지형에 충돌했습니다');
    if (any && !wet && this.world.isWater(this.pos.x, this.pos.z) && this.crash(this.safe ? '물 위에 내렸습니다' : '해상에 추락했습니다')) return;
    if (main && !this.mainGround) {
      if (sinkMax > 6.5 && sinkMax < 10.5 && !this.safe) { this.lose('g', 0, 1, { vs: sinkMax * 196.85 }); this.vel.y *= .5; if (sinkMax > 8.5) this.lose('h', 0, 1); }
      else if (sinkMax > 6.5 && this.crash('착륙 충격이 너무 컸습니다 (' + Math.round(sinkMax * 196.85) + ' fpm)')) return;
      if (this.mAir > 2) this.events.push({ k: 'touch', vs: sinkMax * 196.85, ias: this.ias / KT, pitch: eu.pitch, roll: eu.roll, x: this.pos.x, z: this.pos.z });
      if (c.armed) c.spoiler = 1;
    }
    if (!main && this.mainGround && this.vel.y > 0.1) this.events.push({ k: 'liftoff' });
    this.mAir = main ? 0 : (this.mAir || 0) + dt; this.mainGround = main; this.onGround = any; this.airTime = any ? 0 : this.airTime + dt;
    // 자동 제동
    this.abk = 0;
    if (c.autobrake && main && this.compress[0] > 0 && c.throttle < 0.1 && this.landedOnce && spd > 1) {
      const tgt = [0, 1.4, 2.2, 3.2][c.autobrake]; this.abkI = clamp((this.abkI || 0) + (tgt - (this.decel || 0)) * dt * 0.35, 0, 1); this.abk = this.abkI;
    } else this.abkI = 0;
    if (main && this.airTime === 0 && spd > 20 && c.throttle < 0.1) this.landedOnce = this.landedOnce || this.events.some(e => e.k === 'touch') || this.touched;
    if (this.safe && any && this.vel.y < -3) this.vel.y = -3;
    // 적분
    const v0 = this.gs || 0;
    this.vel.addScaledVector(F, dt / m);
    M.applyQuaternion(qi); this.w.x += M.x / t.Iyy * dt; this.w.y += M.y / t.Izz * dt; this.w.z += M.z / t.Ixx * dt;
    if (any) { this.w.y *= 1 - 0.6 * dt; this.w.z *= 1 - 0.8 * dt; }
    if (this.block && (this.block.t -= dt) > 0) { const q = this.vel.x * this.block.x + this.vel.z * this.block.z; if (q > 0) { this.vel.x -= q * this.block.x; this.vel.z -= q * this.block.z; } } // 단단한 것에 막혀 더 나아가지 못한다
    this.pos.addScaledVector(this.vel, dt);
    const wl = this.w.length();
    if (wl > 1e-7) { dq.setFromAxisAngle(v1.copy(this.w).divideScalar(wl), wl * dt); this.q.multiply(dq).normalize(); }
    if (this.safe && any) { const r = clamp(eu.roll, -6, 6), p = clamp(eu.pitch, -3, this.tailLim + 2); if (r !== eu.roll || p !== eu.pitch) { // 뒤집히거나 기울면 바로 세운다
      qi.setFromAxisAngle(v1.set(0, 1, 0), -eu.heading * D2R).multiply(dq.setFromAxisAngle(v1.set(1, 0, 0), p * D2R)).multiply(dq.setFromAxisAngle(v1.set(0, 0, 1), -r * D2R)); this.q.slerp(qi, Math.min(1, 3 * dt)); this.w.multiplyScalar(1 - 2 * dt); } }
    this.gs = Math.hypot(this.vel.x, this.vel.z);
    this.decel = (this.decel || 0) * 0.95 + (v0 - this.gs) / dt * 0.05;
    if (any) this.wheelSpin += this.gs * dt / 0.55;
    this.derive();
  }
  // 다른 비행기와 충돌: 엔진이 모두 꺼지고, 공중이면 힘없이 떨어지고 지상이면 미끄러지다 선다. 계속 진행 모드여도 되돌리지 않는다
  smash(side, by, g, m) { if (this.wreck || this.crashed) return false; this.wreck = side < 0 ? -1 : 1; this.safe = false; this.engine = [false, false]; this.wreckG = this.onGround; this.wreckT = this.time; this.vel.multiplyScalar(this.onGround ? .5 : .8); if (!this.onGround) { this.w.z -= this.wreck * .5; this.w.y += this.wreck * .15; } this.events.push({ k: 'smash', by, g, m }); return true; }
  crash(why) { // 파손되면 true. 계속 진행 모드에서는 알림만 남긴다
    if (this.safe) { if (this.time - (this.bumpT ?? -9) > 4) this.events.push({ k: 'bump', why }); this.bumpT = this.time; return false; }
    this.crashed = why; this.events.push({ k: 'crash', why }); return true; }
  euler() {
    v1.set(0, 0, -1).applyQuaternion(this.q); const heading = norm360(Math.atan2(v1.x, -v1.z) * R2D), pitch = Math.asin(clamp(v1.y, -1, 1)) * R2D;
    v1.set(1, 0, 0).applyQuaternion(this.q); v2.set(0, 1, 0).applyQuaternion(this.q);
    return { heading, pitch, roll: Math.atan2(-v1.y, v2.y) * R2D };
  }
  derive() {
    const e = this.euler(); this.hdg = e.heading; this.pitch = e.pitch; this.roll = e.roll;
    this.agl = this.pos.y + this.t.gear.main[1] - this.world.groundHeight(this.pos.x, this.pos.z);
    this.gs = Math.hypot(this.vel.x, this.vel.z);
    this.track = this.gs > 1 ? norm360(Math.atan2(this.vel.x, -this.vel.z) * R2D) : this.hdg;
    this.gamma = Math.atan2(this.vel.y, Math.max(this.gs, 1)) * R2D;
    this.ias = this.ias || 0;
  }
}
const vr0 = (vl, sp) => vl / sp;
