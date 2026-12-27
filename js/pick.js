// 공항 선택 지도: 메뉴에서는 출발지와 도착지를, 비행 중에는 착륙할 공항을 화면 전체 지도에서 눌러 고른다
import { clamp } from './geo.js?v=a42bf658';
import { drawGround } from './hud.js?v=a42bf658';
const $ = i => document.getElementById(i);
export class AirportPicker {
  constructor(world, cfg, choose, close) {
    Object.assign(this, { world, cfg, choose, done: close, x: 0, y: 0, r: 3e5, t: 'dep' }); const c = this.c = $('pk-c'), P = new Map(); let pd = 0;
    this.pins = world.data.map(p => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i></i><span>${p.city}<small>${p.iata}</small></span>`; b.setAttribute('aria-label', p.name); b.onclick = () => this.tap(p.id); $('pk-pins').append(b); return { p, b, s: b.querySelector('span') }; });
    c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); pd = 0; });
    c.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const k = 2 * this.r / this.W / P.size; this.x -= (e.clientX - o[0]) * k; this.y += (e.clientY - o[1]) * k; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(pd / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; } this.draw(); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; });
    $('pick').addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0022), e.clientX, e.clientY); }, { passive: false }); c.addEventListener('dblclick', e => this.zoom(.5, e.clientX, e.clientY));
    $('pk-in').onclick = () => this.zoom(1 / 1.6); $('pk-out').onclick = () => this.zoom(1.6); $('pk-ok').onclick = () => this.close(true); $('pk-no').onclick = () => this.close(); $('pk-off').onclick = () => { this.pick = null; this.draw(); }; $('pk-dep').onclick = () => this.set('dep'); $('pk-arr').onclick = () => this.fly || this.set('arr');
    addEventListener('resize', () => this.open_ && this.draw()); addEventListener('keydown', e => { if (e.code === 'Escape' && this.open_) this.close(); });
  }
  get free() { return this.cfg.fmode === 'free'; }
  // 비행 중 착륙 공항 고르기. f: { id 지금 목적지, none 안내 끄기 가능, x, y, hdg, done(id) }. 완료를 눌러야 적용된다
  openFly(f) {
    this.fly = f; this.pick = f.id; this.open_ = true; $('pick').hidden = false; this.size(); const a = this.world.data.find(p => p.id === f.id), B = [f, a || this.world.data.reduce((m, p) => Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(m.x - f.x, m.y - f.y) ? p : m)];
    this.x = (B[0].x + B[1].x) / 2; this.y = (B[0].y + B[1].y) / 2; const w = Math.abs(B[0].x - B[1].x) / 2, h = Math.abs(B[0].y - B[1].y) / 2; this.r = clamp(Math.max(w * 1.5, h * 1.6 * this.W / this.H, 190000 * Math.max(1, this.W / this.H)), 3000, 9e5); this.t = 'arr'; this.draw();
  }
  open(t) { // 폭은 신의주에서 독도까지. 가로 화면에서 북한 공항이 골라져 있지 않으면 남한 위주로 보이게 맞춘다
    this.fly = null; this.open_ = true; $('pick').hidden = false; const n = this.world.data.some(p => p.id[0] === 'Z' && (p.id === this.cfg.dep || !this.free && p.id === this.cfg.arr)); this.size(); const all = n || this.H / this.W * 335000 > 560000; this.x = this.W < this.H ? 75000 : 20000; this.y = all ? 200000 : 0; const h = all ? 530000 : 335000; this.r = Math.max(362000, h * this.W / (this.H - 60)); this.y += 30 * 2 * this.r / this.W; this.set(t);
  }
  close(ok) { this.open_ = false; $('pick').hidden = true; if (this.fly) this.fly.done(ok && this.pick !== this.fly.id ? this.pick : undefined); else this.done(); }
  set(t) { this.t = this.free ? 'dep' : t; this.draw(); }
  tap(id) { if (this.fly) { this.pick = id; this.draw(); return; } this.choose(this.t, id); if (this.t === 'dep' && !this.free) this.t = 'arr'; this.draw(); }
  zoom(f, cx, cy) { const o = this.r, q = this.c.getBoundingClientRect(); this.r = clamp(o * f, 3000, 1.6e6); if (cx != null) { const k = 2 / this.W * (o - this.r); this.x += (cx - q.left - this.W / 2) * k; this.y -= (cy - q.top - this.H / 2) * k; } this.draw(); }
  size() { const q = $('pick').getBoundingClientRect(); this.W = q.width; this.H = q.height; }
  draw() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.open_) this.paint(); }); }
  paint() {
    this.size(); const { c, W, H, cfg, world } = this, d = Math.min(devicePixelRatio, 2), g = c.getContext('2d'); if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    this.x = clamp(this.x, -272000, 400000); this.y = clamp(this.y, -312000, 790000); const { X, Y } = drawGround(g, W * d, H * d, world, this.x, this.y, this.r, d);
    const at = id => world.data.find(p => p.id === id), F = this.fly, A = F || at(cfg.dep), B = F ? at(F && this.pick) : !this.free && at(cfg.arr), sx = p => X(p.x) / d, sy = p => Y(p.y) / d;
    if (B && A !== B) { g.strokeStyle = '#ff5fd0'; g.lineWidth = 2.5 * d; g.setLineDash([9 * d, 6 * d]); g.beginPath(); g.moveTo(X(A.x), Y(A.y)); g.lineTo(X(B.x), Y(B.y)); g.stroke(); g.setLineDash([]); }
    if (F) { g.save(); g.translate(X(F.x), Y(F.y)); g.rotate(F.hdg); g.scale(d, d); g.fillStyle = '#fff'; g.strokeStyle = '#15191c'; g.lineWidth = 2; g.beginPath(); for (const [x, y] of [[0, -13], [2, -4], [13, 4], [13, 7], [2, 3], [1.5, 9], [5, 12], [5, 14], [0, 12.5], [-5, 14], [-5, 12], [-1.5, 9], [-2, 3], [-13, 7], [-13, 4], [-2, -4]]) g.lineTo(x, y); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    // 이름표가 겹치지 않는 쪽에 붙인다. 고른 공항, 주요 공항 순으로 자리를 먼저 잡는다
    const L = []; for (const q of this.pins) { const x = sx(q.p), y = sy(q.p); q.b.hidden = x < -20 || y < 40 || x > W + 20 || y > H + 20; q.b.style.transform = `translate(${x}px,${y}px)`; q.b.classList.toggle('dep', q.p === A); q.b.classList.toggle('arr', q.p === B); if (!q.b.hidden) L.push([q, x, y]); }
    const box = L.map(([, x, y]) => [x - 7, y - 7, x + 7, y + 7]), pr = q => q.p === A || q.p === B ? 0 : 1; L.sort((a, b) => pr(a[0]) - pr(b[0]));
    for (const [q, x, y] of L) { const w = q.w ||= q.s.offsetWidth + 2, h = 20, me = box.findIndex(b => b[0] === x - 7 && b[1] === y - 7), C = [[9, -h / 2], [-9 - w, -h / 2], [-w / 2, -h - 7], [-w / 2, 7], [6, 3], [6, -h - 3], [-6 - w, 3], [-6 - w, -h - 3]]; let k = C.find(([a, b]) => x + a >= 2 && x + a + w <= W - 2 && box.every((o, i) => i === me || x + a > o[2] || x + a + w < o[0] || y + b > o[3] || y + b + h < o[1])); q.s.classList.toggle('no', !k); k ||= C[0]; q.s.style.transform = `translate(${k[0]}px,${k[1]}px)`; if (!q.s.classList.contains('no')) box.push([x + k[0], y + k[1], x + k[0] + w, y + k[1] + h]); }
    $('pk-no').hidden = !F; $('pk-off').hidden = !F?.none || !this.pick; $('pk-dep').hidden = !!F; if (F) { $('pk-arr').hidden = false; $('pk-arr').classList.add('on'); $('pk-arr').innerHTML = B ? `착륙 <b>${B.city}</b>` : '착륙 안내 없음'; $('pk-tip').textContent = B ? `${B.name}, 직선거리 ${Math.round(Math.hypot(B.x - F.x, B.y - F.y) / 1000)} km` : '착륙할 공항을 누르세요'; return; }
    $('pk-dep').innerHTML = `${this.free ? '시작' : '출발'} <b>${A.city}</b>`; $('pk-arr').hidden = this.free; if (B) $('pk-arr').innerHTML = `도착 <b>${B.city}</b>`; $('pk-dep').classList.toggle('on', this.t === 'dep'); $('pk-arr').classList.toggle('on', this.t === 'arr'); $('pk-tip').textContent = this.t === 'dep' ? '출발할 공항을 누르세요' : '도착할 공항을 누르세요';
  }
}
