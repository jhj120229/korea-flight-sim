// 함께 비행: 같은 방 사람의 비행기를 받아서 그린다. 위치는 1초에 8번(둘레에 아무도 없으면 1번) 주고받고, 0.2~0.3초 늦춰 사이를 부드럽게 잇는다
import * as T from '../lib/three.module.js';
import { makeModel } from './fighter.js?v=08d9b54b';
import { LIVERIES, customLivery } from './liveries.js?v=08d9b54b';
import { peerLiv } from './gallery.js?v=08d9b54b';
import { TYPES } from './types.js?v=08d9b54b';
import { vacant, crosses } from './traffic.js?v=08d9b54b';
import { collide, meet } from './wreck.js?v=08d9b54b';
import { fresh } from './damage.js?v=08d9b54b';
import { NM, FT, R2D, clamp, lerp, norm360 } from './geo.js?v=08d9b54b';
const TAG = 'fewsv', WHOLE = '["d",1,1,1,1,99,0,0,0,0,0,0,0,0,0]', N = 26, HOLD = 1500, clean = (v, n) => String(v ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, n);
// 인터넷 중계 서버(relay-cloud/) 주소. 비어 있으면 '함께'가 숨는다. serve.py로 열면 이 컴퓨터 안의 중계(relay.py)를 쓴다
const CLOUD = 'wss://korea-flight-relay.jhj120229.workers.dev';
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]cloud\b/.test(location.search);
export const RELAY = window.AppIOS ? '' : LOCAL ? `ws://${location.host}/mp` : CLOUD;
export const API = window.AppIOS ? '' : LOCAL && /[?&]liv=local\b/.test(location.search) ? '/mp' : CLOUD.replace(/^ws/, 'http'); // 도색 나누기 서버. 이 컴퓨터에서 시험할 때는 주소에 ?liv=local. 아이폰 앱은 인터넷을 쓰지 않아 묶음만 받는다
export const HOME = 'https://jhj120229.github.io/korea-flight-sim/'; // 앱에서 초대할 때 보내는 웹 게임 주소
const DELAY = LOCAL ? 200 : 300, KEY = [...crypto.getRandomValues(new Uint8Array(12))].map(v => v.toString(36)).join(''); // KEY: 끊겼다 돌아온 사람을 서버가 알아보는 값. 켤 때마다 바뀐다
// 받은 내용은 믿지 않고 아는 값만 쓴다
function look(o) {
  const type = Object.hasOwn(TYPES, o?.type) ? o.type : 'b738';
  const g = /^g[0-9a-z]{10}$/.test(o?.liv) ? o.liv : '', liv = g || o?.liv === 'custom' ? customLivery({ ...o.c, art: [] }) : LIVERIES.find(l => l.id === o?.liv) || LIVERIES.find(l => l.real.includes(type)) || LIVERIES.find(l => l.id === 'white'); // 묶음이 없으면 무도색으로 보인다
  const k = { type, liv, key: type + JSON.stringify([liv.id, !!liv.user && liv]) }; if (g) peerLiv(g).then(l => { if (l) { k.liv = l; k.key = type + g; } }); return k; // 나눈 도색은 색부터 보이고, 그림은 받는 대로 입힌다
}
const dq = new T.Quaternion(), q0 = new T.Quaternion(), v0 = new T.Vector3(), v1 = new T.Vector3();
class Peer {
  constructor(id, name, info) { this.id = id; this.name = clean(name, 14) || '조종사'; this.look = look(info); this.buf = []; this.off = null; this.pos = new T.Vector3(); this.q = new T.Quaternion(); this.on = false; this.spin = 0; this.play = 1e12; this.seen = 0; this.plan = null; this.shots = []; this.claims = []; this.rec = new Map(); this.leap = 0; }
  // 지상에서 갈 길과 맡아 둔 주기장: ['r', 상태, 기다리는 상대, 주기장 x, y, '길 x,y x,y …']. 옛 버전은 길이가 달라 무시한다
  setPlan(d) { const [, kind, wait, x, y, s] = d; if (d.length !== 6 || !['', 't', 'q', 'p'].includes(kind) || !Number.isInteger(wait) || !Number.isFinite(x) || !Number.isFinite(y) || typeof s !== 'string' || s.length > 1800 || !/^(-?\d{1,7},-?\d{1,7}( |$))*$/.test(s)) return; const path = s.split(' ').filter(Boolean).slice(0, 90).map(q => q.split(',').map(Number)); this.plan = { kind, wait, claim: x || y ? [x, y] : null, path: kind && path.length > 1 ? path : null }; }
  push(d, now) {
    if (Array.isArray(d) && d[0] === 'r') return this.setPlan(d);
    if (Array.isArray(d) && d[0] === 'x') { if (d.length === 3 && Number.isInteger(d[1])) this.hit = [...d, now]; return; } // 부딪혔다는 알림: ['x', 상대, 도는 쪽]
    if (Array.isArray(d) && d[0] === 'c') { const n = (d.length - 3) / 5; if (Number.isInteger(n) && n > 0 && n < 9 && d.slice(1).every(v => Number.isFinite(v) && Math.abs(v) < 1e7) && d[2] >= 0 && d[2] < 1200) { const L = []; for (let i = 3; i < d.length; i += 5) { if (!TAG[d[i]] || !TAG[d[i + 4]] || Math.hypot(d[i + 1], d[i + 2], d[i + 3]) > 70) return; L.push([TAG[d[i]], d[i + 1], d[i + 2], d[i + 3], TAG[d[i + 4]]]); } this.clash = { to: d[1], V: d[2], L, t: now }; } return; } // 스쳐 부딪혔다: ['c', 상대, 빠르기, (부위, x, y, z, 내 부위)…]
    if (Array.isArray(d) && d[0] === 'd') { if (d.length === 15 && d.slice(1).every(Number.isFinite)) { const q = fresh(), c = v => clamp(v, .05, 1); q.w = [c(d[1]), c(d[2])]; q.s = [c(d[3]), c(d[4])]; q.fy = d[5]; q.e = [!!d[6], !!d[7]]; q.gear = !!d[8]; q.hull = !!d[9]; q.leak = d[10] ? 1 : 0; q.fire = d[11] ? 1 : 0; if (d[12] || d[13] || d[14]) q.at = d.slice(12).map(v => clamp(v, -70, 70)); this.dmg = q; this.dmgAt = now; } return; } // 부서진 곳
    if (Array.isArray(d) && d[0] === 'm') { if (d.length === 13 && d.slice(1).every(Number.isFinite) && Math.hypot(d[9], d[10], d[11]) < 1200 && this.shots.length < 8) this.shots.push(d); return; } // 미사일을 쐈다: ['m', 번호, 자리 3, 방향 4, 속도 3, 겨눈 사람]
    if (Array.isArray(d) && d[0] === 'h') { if (d.length === 6 && d.slice(1).every(Number.isFinite) && this.claims.length < 8) this.claims.push(d); return; } // 맞혔다: ['h', 번호, 맞은 사람, 자리 3]
    if (d === null) { this.leap++; this.plan = null; this.buf.length = 0; this.on = false; this.off = null; return; }
    if (!Array.isArray(d) || d.length !== N || !d.every(Number.isFinite) || Math.abs(d[1]) > 1e6 || Math.abs(d[2]) > 5e4 || Math.abs(d[3]) > 1.5e6) return;
    const o = now - d[0], L = this.buf[this.buf.length - 1]; if (this.off === null || Math.abs(o - this.off) > 4000) { this.off = o; this.buf.length = 0; } else { this.off = Math.min(o, this.off + 1); if (L && d[0] <= L[0]) return; }
    if (L && Math.hypot(d[1] - L[1], d[2] - L[2], d[3] - L[3]) > 3000) { this.buf.length = 0; this.leap++; } // 다른 곳에서 다시 시작했다
    if (L && Math.hypot(d[1] - L[1], d[2] - L[2], d[3] - L[3]) > 60 + Math.hypot(d[4], d[5], d[6]) * (d[0] - L[0]) / 500) { this.apart = false; this.leap++; } // 옮겨 앉은 직후에 겹친 것은 충돌로 치지 않는다
    this.buf.push(d); if (this.buf.length > 30) this.buf.shift(); this.at = now;
  }
  // 지금 보여 줄 순간의 상태: 받은 두 점 사이를 속도까지 맞춰 잇고, 늦으면 잠깐 앞으로 이어 간다
  sample(now) {
    const B = this.buf; if (!B.length) return false; const g = this.off - this.play; this.play = Math.abs(g) < 400 ? this.play + clamp(g, -1, 1) * Math.min(Math.abs(g), clamp(now - this.seen, 0, 100) * .02) : this.off; this.seen = now; const t = now - this.play - DELAY; // 재생 시계는 천천히만 맞춰 움직임이 튀지 않게 한다
    while (B.length > 2 && B[1][0] <= t) B.shift();
    const a = B[0], b = B[1], P = this.pos, Q = this.q; let s = a;
    if (b && t >= a[0] && t <= b[0]) { const h = (b[0] - a[0]) / 1000, k = (t - a[0]) / (b[0] - a[0]), k2 = k * k, k3 = k2 * k, A = 2 * k3 - 3 * k2 + 1, C = k3 - 2 * k2 + k, D = -2 * k3 + 3 * k2, E = k3 - k2, f = i => A * a[i] + C * h * a[i + 3] + D * b[i] + E * h * b[i + 3]; P.set(f(1), f(2), f(3)); Q.set(a[7], a[8], a[9], a[10]).normalize().slerp(q0.set(b[7], b[8], b[9], b[10]).normalize(), k); s = a.map((v, i) => i === 25 ? v : lerp(v, b[i], k)); }
    else { s = b && t > b[0] ? b : a; const h = clamp(t - s[0], 0, HOLD) / 1000; P.set(s[1] + s[4] * h, s[2] + s[5] * h, s[3] + s[6] * h); Q.set(s[7], s[8], s[9], s[10]).normalize(); }
    this.s = s; this.late = t - B[B.length - 1][0] > HOLD; return true;
  }
}
export class Net {
  constructor(h) { this.h = h; this.men = new Map(); this.room = ''; this.id = 0; this.host = 0; this.name = ''; this.st = 'off'; this.sent = 0; this.log = []; this.envT = 0; this.envK = ''; this.mute = new Set(); }
  get on() { return !!this.room; } get isHost() { return this.on && this.host === this.id; } // 다시 연결하는 동안에도 방에 있는 것으로 본다
  hostName() { return this.isHost ? this.name : this.men.get(this.host)?.name || '방장'; }
  // ---- 연결 ----
  open(kind, room, name) { if (this.ws) return; this.want = { kind, room, name }; this.tries = 0; this.dial(); }
  dial() {
    const w = this.want, code = this.room || w.room, ws = this.ws = new WebSocket(RELAY + (code ? '/r/' + code : '/make')); this.heard = this.pinged = performance.now(); this.st = this.on ? 're' : 'try'; this.h.ui();
    ws.onopen = () => ws.send(JSON.stringify({ t: this.on ? 'join' : w.kind, v: 2, k: KEY, room: code, name: this.name || w.name, info: this.h.info(), env: this.h.env() }));
    ws.onmessage = e => { if (this.ws !== ws) return; this.heard = performance.now(); let m; try { m = JSON.parse(e.data); } catch { return; } this.recv(m); };
    ws.bye = ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; this.id = 0; if (this.on && this.tries < 8) { this.st = 're'; this.timer = setTimeout(() => this.dial(), Math.min(8000, 700 * 2 ** this.tries++)); this.h.ui(); } else { const was = this.on; this.close(was ? '연결이 끊겨 방에서 나왔습니다' : LOCAL ? '중계 서버에 연결하지 못했습니다. serve.py를 다시 실행해 주세요' : '서버에 연결하지 못했습니다. 인터넷을 확인하고 잠시 뒤 다시 해 주세요. 하루 무료 사용량이 다 찼다면 오전 9시에 풀립니다'); } };
  }
  close(why = '') { clearTimeout(this.timer); const ws = this.ws, was = this.on; this.ws = null; ws?.close(); for (const p of this.men.values()) this.drop(p); this.men.clear(); this.room = this.name = ''; this.id = this.host = 0; this.st = 'off'; this.log = []; this.mute.clear(); this.why = why; if (was) this.h.left(why); this.h.ui(); }
  send(m) { if (this.ws?.readyState === 1 && this.id) this.ws.send(JSON.stringify(m)); }
  recv(m) {
    const p = this.men.get(m.i);
    if (m.t === 's') return p?.push(m.d, performance.now());
    if (m.t === 'no') { this.close({ none: '그 코드의 방이 없습니다. 코드를 확인해 주세요', full: '방이 가득 찼습니다(최대 8명)', busy: '지금은 방을 더 만들 수 없습니다', kick: '방장이 내보내 방에서 나왔습니다' }[m.why] || '들어가지 못했습니다'); return; }
    if (m.t === 'ok') { const back = this.on; this.id = m.id; this.name = m.name; this.room = m.room; this.host = m.host; this.st = 'on'; this.why = ''; this.tries = 0; for (const q of this.men.values()) this.drop(q); this.men.clear(); for (const [i, n, f] of m.men) this.men.set(i, new Peer(i, n, f)); this.log = (m.log || []).map(q => ({ n: clean(q[0], 14), s: clean(q[1], 100), t: 0 })); this.sent = 0; this.dmgK = WHOLE; this.dmgS = 0; this.planK = ''; this.envK = ''; this.h.joined(back); if (m.env && !this.isHost) this.h.setEnv(m.env); }
    if (m.t === 'in') { const q = new Peer(m.i, m.name, m.info); this.men.set(m.i, q); this.note(`${q.name}님이 들어왔습니다`); this.sent = 0; this.dmgS = 0; this.planK = ''; this.envK = ''; }
    if (m.t === 'out' && p) { this.drop(p); this.men.delete(m.i); this.host = m.host; this.note(`${p.name}님이 나갔습니다` + (m.new && this.isHost ? '. 이제 내가 방장입니다' : '')); this.envK = ''; }
    if (m.t === 'info' && p) p.look = look(m.info);
    if (m.t === 'env' && !this.isHost) return this.h.setEnv(m.env);
    if (m.t === 'chat') { const s = clean(m.s, 100), me = m.i === this.id; if (s && (me || p && !this.mute.has(p.name))) this.line({ n: me ? this.name : p.name, s, me, t: performance.now() }); }
    this.h.ui();
  }
  line(q) { this.log.push(q); if (this.log.length > 60) this.log.shift(); this.h.chat(q); }
  note(s) { this.line({ s, t: performance.now() }); }
  say(s) { s = clean(s, 100); if (!s) return true; if (!this.id) { this.note('다시 연결하는 중이라 보내지 못했습니다'); return false; } this.send({ t: 'chat', s }); return true; }
  // 차단: 그 사람의 채팅과 비행기를 나에게만 숨긴다. 내보내기: 방장만 쓸 수 있고, 그 사람은 이 방에 다시 들어오지 못한다
  block(id) { const p = this.men.get(id); if (!p) return; if (!this.mute.delete(p.name)) { this.mute.add(p.name); this.drop(p); } this.h.ui(); }
  kick(id) { if (this.isHost) this.send({ t: 'kick', i: id }); }
  drop(p) { this.h.drop(p); if (p.model) { this.h.scene.remove(p.model.group); p.model.dispose(); p.model = null; } p.on = false; }
  // ---- 매 프레임 ----
  update(a, dt, o) { // a: 내 비행기(메뉴에 있으면 null), o: 시각과 하늘
    if (!this.on) return; const now = o.now;
    const t = performance.now(); if (this.ws?.readyState === 1 && t - this.pinged > 25000) { this.pinged = t; this.ws.send('{"t":"p"}'); }
    if (this.ws && t - this.heard > 60000) { const w = this.ws; w.close(); w.bye(); } // 휴대폰이 와이파이를 옮기면 끊긴 줄 모르고 남아 있을 수 있다
    // 무료 사용량을 아끼려고 혼자면 보내지 않고, 35 km 안에 아무도 없으면 1초에 한 번만 보낸다
    if (this.fly !== !!a) { this.fly = !!a; this.sent = 0; this.planK = ''; } // 비행을 시작하거나 끝내면 바로 알린다
    let gap = 1e9; if (this.men.size) { gap = a ? 1000 : 1e9; if (a) for (const p of this.men.values()) if (p.on && p.pos.distanceTo(a.pos) < 35000) gap = 122; } if (!this.sent && this.men.size) gap = 0;
    if (this.id && now - this.sent >= gap) { this.sent = now; this.send({ t: 's', d: a && this.pack(a, now - o.acc * 1000) }); }
    if (this.id && a && this.men.size && now - (this.planT || 0) > 250) { this.planT = now; { const q = a.dm, r = v => Math.round(v * 100) / 100, b = ['d', ...q.w.map(v => r(v)), ...q.s.map(v => r(v)), r(q.fy), +q.e[0], +q.e[1], +q.gear, +q.hull, +(q.leak > 0 && a.fuel > 0), +(q.fire > 0), ...(q.at || [0, 0, 0]).map(r)], k = JSON.stringify(b); if (k !== (this.dmgK || WHOLE) || k !== WHOLE && now - this.dmgS > 10000) { this.dmgK = k; this.dmgS = now; this.send({ t: 's', d: b }); } } const d = this.h.plan(), k = JSON.stringify(d); if (k !== this.planK || k !== '["r","",0,0,0,""]' && now - this.planS > 10000) { this.planK = k; this.planS = now; this.send({ t: 's', d }); } } // 지상에서 갈 길
    if (this.isHost && now - this.envT > 500) { this.envT = now; const e = this.h.env(), k = JSON.stringify({ ...e, hr: 0 }); if (k !== this.envK || now - this.envS > 20000 || Math.abs(e.hr - this.envH) > .02) { this.envK = k; this.envS = now; this.envH = e.hr; this.send({ t: 'env', env: e }); } }
    for (const p of this.men.values()) {
      const was = p.on; p.on = !this.mute.has(p.name) && p.sample(now); if (!p.on || !a) { if (p.model) p.model.group.visible = false; if (was !== p.on) this.h.ui(); continue; } if (!was) this.h.ui();
      if (o.hidden) continue; const d = p.pos.distanceTo(o.cam); p.d = p.pos.distanceTo(a.pos);
      if (p.model && p.key !== p.look.key) this.drop(p), p.on = true;
      if (!p.model) { if (d > 30000 || this.made && now - this.made < 400) continue; this.made = now; const m = p.model = makeModel(p.look.type, p.look.liv, { t: TYPES[p.look.type] }); p.key = p.look.key; m.spot.target.removeFromParent(); m.spot.removeFromParent(); this.h.scene.add(m.group); } // 조명 수가 바뀌면 모든 셰이더를 다시 만들어야 해서 상대의 착륙등은 땅을 비추지 않는다
      const G = p.model.group, s = p.s, f = s[25]; G.visible = d < 40000 && !(f & 128); if (!G.visible) continue; G.position.copy(p.pos); G.quaternion.copy(p.q); if (!p.late) p.spin += s[24] * dt / .55;
      p.model.update({ t: TYPES[p.look.type], flapPos: clamp(s[11], 0, TYPES[p.look.type].flaps.length - 1), gearPos: clamp(s[12], 0, 1), spoilerPos: clamp(s[13], 0, 1), n1: [clamp(s[14], 0, 1.1), clamp(s[15], 0, 1.1)], surf: { ail: clamp(s[16], -1, 1), elev: clamp(s[17], -1, 1), rud: clamp(s[18], -1, 1), steer: clamp(s[19], -1.4, 1.4) }, abPos: clamp(s[20], 0, 1), chute: clamp(s[21], 0, 1), mach: clamp(s[22], 0, 3), compress: Array(3).fill(clamp(s[23], 0, .8)), onGround: !!(f & 1), mainGround: !!(f & 2), engine: [!!(f & 4), !!(f & 8)], wheelSpin: p.spin }, dt, { time: o.time + p.id * .37, night: o.night, land: !!(f & 16), strobe: !(f & 1) || s[24] > 20 });
    }
  }
  pack(a, ts) { const r = (v, k = 1e3) => Math.round(v * k) / k, s = a.surf; return [r(ts, 10), r(a.pos.x, 100), r(a.pos.y, 100), r(a.pos.z, 100), r(a.vel.x, 100), r(a.vel.y, 100), r(a.vel.z, 100), r(a.q.x, 1e5), r(a.q.y, 1e5), r(a.q.z, 1e5), r(a.q.w, 1e5), r(a.flapPos), r(a.gearPos), r(a.spoilerPos), r(a.n1[0]), r(a.n1[1]), r(s.ail), r(s.elev), r(s.rud), r(s.steer), r(a.abPos || 0), r(a.chute || 0), r(a.mach || 0), r((a.compress[1] + a.compress[2]) / 2 || 0), r(a.gs, 100), (a.onGround ? 1 : 0) | (a.mainGround ? 2 : 0) | (a.dead ? 0 : 12) | (this.h.land() ? 16 : 0) | (a.wreck ? 32 : 0) | (a.dm.n ? 256 : 0) | (this.h.blown() ? 64 : 0) | (this.h.gone() ? 128 : 0)]; }
  // 다른 사람이 가까이 있는지: 같은 자리에서 시작하지 않게 한다
  near(x, z, r) { for (const p of this.men.values()) if (p.on && Math.hypot(p.pos.x - x, p.pos.z - z) < r) return true; return false; }
  // 땅에 있는 사람들. 주기장을 고르고 줄을 설 때 쓴다 (traffic.js)
  traffic() { const L = []; for (const p of this.men.values()) if (p.on && p.s[25] & 1) { const t = TYPES[p.look.type], s = p.s; v0.set(0, 0, -1).applyQuaternion(p.q); L.push({ id: p.id, n: p.name, x: p.pos.x, y: -p.pos.z, h: Math.atan2(v0.x, -v0.z), vx: s[4], vy: -s[6], gs: Math.hypot(s[4], s[6]), sp: t.span, len: t.length, kind: '', wait: 0, claim: null, path: null, ...p.plan }); } else if (p.plan?.claim) L.push({ id: p.id, n: p.name, x: 1e9, y: 1e9, h: 0, vx: 0, vy: 0, gs: 0, sp: TYPES[p.look.type].span, len: 0, ...p.plan, path: null }); return L; }
  // 충돌(공중과 지상). 상대는 늦게 보이므로 마지막 위치를 지금까지 이어 간 자리로 따진다. 둘 중 먼저 안 사람이 상대에게 알린다
  // 동체끼리 세게 부딪히면 둘 다 추락하고({ side }), 아니면 닿은 부분만 부서진다({ L, V }). 지상에서 맞닿은 채면 { at }만 준다
  // pass: 외길에서 마주 서서 서로 지나가기로 한 상대(traffic.js)
  bump(a, dt, o, pass) {
    if (!this.id || !a || a.wreck || a.crashed) return null; const now = performance.now();
    for (const p of this.men.values()) {
      const s = p.buf[p.buf.length - 1], hit = p.hit; if (hit && now - hit[3] > 3000) p.hit = null; if (!p.on || !s || !p.s || s[25] & 128) { p.apart = false; continue; }
      const g = a.onGround && s[25] & 1, far = p.pos.distanceTo(a.pos); if (hit && hit[1] === this.id && p.apart && s[25] & 32 && !(now - p.cl < 2500) && far < (a.onGround ? 400 : 3000)) { p.hit = null; return { n: p.name, side: hit[2] }; } // 상대도 부서졌으면 믿는다. 화면이 잠깐 멈췄다 늦게 받아도 함께 터진다
      if (now - p.cl < 2500) p.clash = p.hit = null; const c = p.clash; if (c) { if (now - c.t > 3000 || c.to !== this.id) p.clash = null; else if ((p.apart || p.cl) && (c.V < 3 || s[25] & 288) && far < 400 + c.V * 2) { p.clash = null; p.cl = now; p.cv = c.V; p.apart = false; return { n: p.name, V: c.V, L: c.L, at: p.pos }; } }
      if (far > 400 && far > dt * 900) { p.apart = true; continue; } if (!o || p.late && !g) continue;
      const age = clamp(now - p.off - s[0], 0, g ? 250 : 700) / 1000; v0.set(s[4], s[5], s[6]); const o2 = { type: p.look.type, dm: p.dmg, vel: v0.clone(), pos: v0.clone().multiplyScalar(age).add(v1.set(s[1], s[2], s[3])), q: q0.set(s[7], s[8], s[9], s[10]).normalize().clone() }, dq2 = Math.min(dt, .5) + .02, t = collide(a, o2, dq2), V = Math.hypot(s[4] - a.vel.x, s[5] - a.vel.y, s[6] - a.vel.z), ago = now - p.cl;
      if (!t) { if (g && !(ago < 1000) || far > 130 || ago > 1500) p.apart = true; continue; } if (!p.apart && ago > 2500 && (!g || V > p.cv + 4)) p.apart = true; if (!p.apart && p.cl && g) return { at: p.pos }; if (!p.apart || s[25] & 32 && !g) continue; // 겹쳐 시작한 사이는 한 번 떨어진 뒤부터 따진다
      if (pass === p.id || p.plan?.wait === -this.id || V < .2) continue; const r = meet(a, o2, dq2), e = v => Math.round(v * 10) / 10; if (!r.dead && r.mine.length) { p.cl = now; p.cv = V; p.apart = false; this.send({ t: 's', d: ['c', p.id, e(V), ...r.theirs.slice(0, 8).flatMap(q => [TAG.indexOf(q[0]), e(q[1]), e(q[2]), e(q[3]), TAG.indexOf(q[4])])] }); return { n: p.name, V, L: r.mine, at: p.pos }; }
      const side = v1.set(1, 0, 0).applyQuaternion(a.q).dot(v0.copy(p.pos).sub(a.pos)) > 0 ? -1 : 1; this.send({ t: 's', d: ['x', p.id, side] }); return { n: p.name, side: -side }; // 서로 반대로 튕겨 돈다
    } return null;
  }
  marks() { return [...this.men.values()].filter(p => p.on).map(p => { v0.set(0, 0, -1).applyQuaternion(p.q); return { x: p.pos.x, y: -p.pos.z, h: Math.atan2(v0.x, -v0.z), n: p.name }; }); }
  // 주기된 모형이 다른 사람의 비행기와 겹치면 잠시 숨긴다
  clearParked(apts) { const M = this.traffic(); for (const A of apts) if (A.g?.visible) for (const g of A.parked.children) { const sp = TYPES[g.userData.k?.[1]]?.span || 36; let v = true; for (const p of this.men.values()) if (p.on && p.s[25] & 1 && Math.hypot(p.pos.x - A.p.x - g.position.x, p.pos.z + A.p.y - g.position.z) < (sp + TYPES[p.look.type].span) * .45) v = false; if (v) for (const p of M) if (!vacant([A.p.x + g.position.x, A.p.y - g.position.z], sp, [{ ...p, x: 1e9 }], 0) || p.path && crosses(p.path, A.p.x + g.position.x, A.p.y - g.position.z, (sp + p.sp) * .42)) v = false; g.visible = v; } }
  // 이름표: 카메라에 보이는 비행기 위에 이름과 거리를 적는다
  tags(g, W, H, cam) {
    const L = [...this.men.values()].filter(p => p.on && p.d < 60000).sort((a, b) => a.d - b.d), used = []; if (!L.length) return; g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (const p of L) {
      v0.copy(p.pos).applyMatrix4(cam.matrixWorldInverse); const dc = -v0.z; if (dc < 2) continue; v0.applyMatrix4(cam.projectionMatrix); const x = (v0.x + 1) * W / 2, y0 = (1 - v0.y) * H / 2; if (x < 0 || x > W || y0 < 0 || y0 > H) continue;
      const px = TYPES[p.look.type].span / dc * H / 2 / Math.tan(cam.fov / 2 / R2D); let y = y0 - clamp(px * .3, 6, H * .2) - 8; for (const u of used) if (Math.abs(u[0] - x) < 90 && Math.abs(u[1] - y) < 28) y = u[1] - 30; used.push([x, y]);
      if (px < 14) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.strokeRect(x - 5, y0 - 5, 10, 10); }
      const t = (s, yy, f, c) => { g.font = f + '"Apple SD Gothic Neo","Noto Sans KR",Roboto,sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(10,16,22,.7)'; g.strokeText(s, x, yy); g.fillStyle = c; g.fillText(s, x, yy); }; t(p.name, y - 12, '700 13px ', '#fff'); t(p.late ? '연결 기다리는 중' : p.d < 1000 ? Math.round(p.d / 10) * 10 + ' m' : (p.d / 1000).toFixed(p.d < 10000 ? 1 : 0) + ' km', y, '500 11px ', '#d5dde3');
    } g.restore();
  }
  list() { return [{ id: 0, n: this.name, me: true, host: this.isHost }, ...[...this.men.values()].map(p => ({ id: p.id, n: p.name, off: this.mute.has(p.name), host: p.id === this.host, s: this.mute.has(p.name) ? '차단함' : TYPES[p.look.type].short + (p.on && p.s ? `, ${this.h.flying() ? (p.d / 1000 || 0).toFixed(1) + ' km, ' : ''}${p.s[25] & 1 ? '지상' : Math.round(p.s[2] / FT / 100) * 100 + ' ft'}` : ', 메뉴') }))]; }
}
