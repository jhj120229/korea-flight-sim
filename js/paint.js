// 도색 꾸미기: 옆에서 본 기체에 스프레이·붓·글자를 올린다. 저장은 기체 길이에 대한 비율이라 다른 기종에도 맞춰진다
import { SHAPE, section } from './aircraft.js?v=49f840ee';
import { drawFuselage, drawTail, paintOne, customLivery, FONTS } from './liveries.js?v=49f840ee';
import { MAX_ART, MAX_PTS, MAX_LIV, text } from './livclean.js?v=49f840ee';
import { clamp } from './geo.js?v=49f840ee';
const $ = i => document.getElementById(i), COL = ['#ffffff', '#15181c', '#d8262f', '#f28c1e', '#f7cf2e', '#2f9e5b', '#1e7fd0', '#1f2f7a', '#8a4fc0', '#ef8fb4'];
const TIP = { spray: '기체 위를 문지르면 뿌려집니다', brush: '기체 위에 또렷한 선을 긋습니다', text: '글자를 적고 기체를 누르면 놓입니다. 놓은 글자는 끌어서 옮깁니다', del: '지울 획이나 글자를 누르세요', move: '끌어서 옮기고, 두 손가락으로 확대합니다' };
export class Paint {
  constructor(done) {
    this.done = done; this.c = $('pt-c'); this.g = this.c.getContext('2d'); this.tool = 'spray'; this.col = '#d8262f'; this.size = 60; this.tsize = 200; this.rot = 0; this.font = 0; this.both = true; this.right = false; this.P = new Map();
    document.querySelectorAll('#pt-tools button').forEach(b => b.onclick = () => { this.tool = b.dataset.k; this.sel = -1; this.ui(); this.show(); });
    for (const c of COL) { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', '색 ' + c); b.onclick = () => this.setCol(c); $('pt-cols').append(b); } $('pt-col').oninput = e => this.setCol(e.target.value);
    $('pt-size').oninput = e => { if (this.tool === 'text') { this.tsize = +e.target.value; this.edit(q => q[4] = this.tsize); } else this.size = +e.target.value; this.ui(); }; $('pt-rot').oninput = e => { this.rot = +e.target.value; this.edit(q => q[6] = this.rot); this.ui(); };
    FONTS.forEach(([n], i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; $('pt-font').append(o); }); $('pt-font').onchange = e => { this.font = +e.target.value; this.edit(q => q[5] = this.font); }; $('pt-txt').oninput = e => { const s = text(e.target.value, 24); if (s) this.edit(q => q[9] = s); };
    $('pt-side').onclick = () => { this.right = !this.right; this.sel = -1; this.fit(); this.build(); this.ui(); }; $('pt-both').onclick = () => { this.both = !this.both; this.ui(); };
    $('pt-undo').onclick = () => { if (this.hist.length) { this.art = this.hist.pop(); this.sel = -1; this.build(); this.ui(); } }; $('pt-clr').onclick = () => { if (this.art.length) { this.snap(); this.art = []; this.sel = -1; this.build(); this.ui(); } };
    $('pt-ok').onclick = () => this.close(true); $('pt-no').onclick = () => this.close(false); $('pt-in').onclick = () => this.zoom(1.5); $('pt-out').onclick = () => this.zoom(1 / 1.5);
    const c = this.c, at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { e.preventDefault(); document.activeElement?.blur?.(); try { c.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } this.P.set(e.pointerId, at(e)); if (this.P.size === 2) { this.cancel(); this.pinch = null; } else if (this.P.size === 1) this.down(...at(e)); };
    c.onpointermove = e => { if (!this.P.has(e.pointerId)) return; const o = this.P.get(e.pointerId), p = at(e); this.P.set(e.pointerId, p); if (this.P.size > 1) return this.pinchTo(); if (this.tool === 'move' || this.two) { this.pan(p[0] - o[0], p[1] - o[1]); return; } for (const q of e.getCoalescedEvents?.() || [e]) this.drag(...at(q)); };
    c.onpointerup = c.onpointercancel = e => { if (!this.P.delete(e.pointerId)) return; if (this.P.size) this.two = true; else { if (!this.two) this.up(); this.two = false; this.pinch = null; } };
    c.onwheel = e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0016), ...at(e)); }; new ResizeObserver(() => { if (this.open_ && this.O) this.resized(); }).observe(c); // 도구에 따라 아래 칸 높이가 바뀌면 그림도 따라 맞춘다
    addEventListener('keydown', e => { if (!this.open_) return; e.stopImmediatePropagation(); if ((e.metaKey || e.ctrlKey) && e.key === 'z' && e.target.id !== 'pt-txt') { e.preventDefault(); $('pt-undo').click(); } else if (e.key === 'Escape') this.close(true); }, true);
  }
  get open_() { return !$('paint').hidden; }
  open(type, c) {
    this.sh = SHAPE[type]; this.cfg = c; this.art = c.art || []; this.old = this.art; this.hist = []; this.sel = -1; const sh = this.sh, F = sh.fin; this.lo = 1e9; this.hi = -1e9; for (let i = 0; i <= 100; i++) { const q = section(sh, sh.L * i / 100); this.lo = Math.min(this.lo, q[2]); this.hi = Math.max(this.hi, q[1]); } this.r = F[0]; this.t = F[F.length - 1]; this.top = Math.max(this.hi, this.t[0]); this.end = Math.max(sh.L, this.t[1] + this.t[2]);
    $('paint').hidden = false; this.fit(); this.build(); this.ui();
  }
  close(ok) { $('paint').hidden = true; this.P.clear(); this.done(ok ? this.art : this.old); }
  // ---- 좌표: 화면 ↔ 기체(앞에서부터 m, 높이 m) ----
  fit() { const c = this.c, w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio, 2); c.width = w * d; c.height = h * d; this.W = w; this.H = h; this.d = d; this.zm = Math.min((w - 24) / this.end, (h - 24) / (this.top - this.lo)); this.z = this.zm; this.x0 = (w - this.end * this.z) / 2; this.y0 = (h + (this.top - this.lo) * this.z) / 2 + this.lo * this.z; }
  resized() { const { W, H, z, zm, x0, y0 } = this; if (this.c.clientWidth === W && this.c.clientHeight === H) return; this.fit(); if (Math.abs(z / zm - 1) > .01) { this.z = z; this.x0 = x0 + (this.W - W) / 2; this.y0 = y0 + (this.H - H) / 2; } this.show(); }
  sx(s) { return this.x0 + (this.right ? this.end - s : s) * this.z; } sy(y) { return this.y0 - y * this.z; }
  un(x, y) { const s = (x - this.x0) / this.z; return [this.right ? this.end - s : s, (this.y0 - y) / this.z]; }
  zoom(k, x = this.W / 2, y = this.H / 2) { const z = clamp(this.z * k, this.zm * .8, this.zm * 14); k = z / this.z; this.x0 = x - (x - this.x0) * k; this.y0 = y - (y - this.y0) * k; this.z = z; this.show(); }
  pan(x, y) { this.x0 = clamp(this.x0 + x, 60 - this.end * this.z, this.W - 60); this.y0 = clamp(this.y0 + y, 40 + this.lo * this.z, this.H - 40 + this.top * this.z); this.show(); }
  pinchTo() { const [a, b] = [...this.P.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1], o = this.pinch; this.pinch = m; if (!o) return; this.x0 += m[0] - o[0]; this.y0 += m[1] - o[1]; this.zoom(m[2] / o[2], m[0], m[1]); }
  finAt(f) { const { r, t } = this; return [r[1] + (t[1] - r[1]) * f, r[2] + (t[2] - r[2]) * f]; }
  toFus(s, y, m) { const { sh } = this; if (s < -m || s > sh.L + m) return null; const q = section(sh, clamp(s, .02, sh.L - .02)), h = (q[1] - q[2]) / 2, c = (q[1] + q[2]) / 2; if (Math.abs(y - c) > h + m) return null; return [Math.round(s / sh.L * 1e4), Math.round(Math.acos(clamp((y - c) / h, -1, 1)) / Math.PI * 1e3)]; }
  toFin(s, y, m) { const { r, t } = this, f = (y - r[0]) / (t[0] - r[0]); if (y < r[0] - m || y > t[0] + m) return null; const [a, c] = this.finAt(clamp(f, 0, 1)); if (s < a - 3.4 - m || s > a + c + m) return null; const [a1, c1] = this.finAt(f); return [Math.round((s - a1) / Math.max(c1, .3) * 1e3), Math.round(f * 1e3)]; }
  map(part) { return (a, b) => { let s, y; if (part) { const [p, c] = this.finAt(b / 1e3); s = p + a / 1e3 * c; y = this.r[0] + b / 1e3 * (this.t[0] - this.r[0]); } else { s = a / 1e4 * this.sh.L; const q = section(this.sh, clamp(s, .02, this.sh.L - .02)); y = (q[1] + q[2]) / 2 + Math.cos(b / 1e3 * Math.PI) * (q[1] - q[2]) / 2; } return [this.sx(s), this.sy(y)]; }; }
  // ---- 그리기 ----
  build() { // 실제 기체에 붙는 그림을 만들고 옆모습으로 편다
    const { sh, right } = this, l = customLivery({ ...this.cfg, art: this.art }), W = 2048, H = 512, F = this.F ||= document.createElement('canvas'), T = this.T ||= document.createElement('canvas'), O = this.O ||= document.createElement('canvas'); F.width = W; F.height = H; T.width = T.height = 512;
    const fg = F.getContext('2d', { willReadFrequently: true }); drawFuselage(fg, W, H, sh, l, section); drawTail(T.getContext('2d'), 512, sh, l, right);
    const src = new Uint32Array(fg.getImageData(0, right ? H / 2 : 0, W, H / 2).data.buffer), k = 1500 / sh.L, w = 1500, h = Math.ceil((this.hi - this.lo) * k); O.width = w; O.height = h; const og = O.getContext('2d'), im = og.createImageData(w, h), dst = new Uint32Array(im.data.buffer);
    for (let x = 0; x < w; x++) { const s = (x + .5) / k, q = section(sh, s), c = (q[1] + q[2]) / 2, R = (q[1] - q[2]) / 2, X = Math.min(W - 1, (right ? 1 - s / sh.L : s / sh.L) * W | 0), ox = right ? w - 1 - x : x; for (let y = 0; y < h; y++) { const n = (this.hi - (y + .5) / k - c) / R; if (n < -1 || n > 1) continue; dst[y * w + ox] = src[Math.min(H / 2 - 1, Math.acos(n) / Math.PI * H / 2 | 0) * W + X]; } }
    og.putImageData(im, 0, 0); this.show();
  }
  show() {
    const { g, r, t, sh, z } = this; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.W, this.H); g.imageSmoothingQuality = 'high';
    const s0 = r[1] - 3.4, s1 = t[1] + t[2]; g.save(); this.finPath(); g.clip(); const a = this.sx(s0), b = this.sx(s1); g.translate(a, this.sy(t[0])); g.scale(b > a ? 1 : -1, 1); g.drawImage(this.T, 0, 0, Math.abs(b - a), (t[0] - r[0]) * z); g.restore();
    const x = Math.min(this.sx(0), this.sx(sh.L)); g.drawImage(this.O, x, this.sy(this.hi), sh.L * z, (this.hi - this.lo) * z);
    const S = g.createLinearGradient(0, this.sy(this.hi), 0, this.sy(this.lo)); g.save(); this.fusPath(); S.addColorStop(0, 'rgba(255,255,255,.12)'); S.addColorStop(.5, 'rgba(0,0,0,0)'); S.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = S; g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke(); this.finPath(); g.stroke(); g.restore();
    const q = this.art[this.sel]; if (q) { const [cx, cy] = this.map(q[2])(q[7], q[8]), [w, h] = this.box(q); g.save(); g.translate(cx, cy); g.rotate(q[6] / 57.3 * (this.right ? -1 : 1)); g.setLineDash([5, 4]); g.strokeStyle = '#ffc527'; g.lineWidth = 1.5; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); }
  }
  finPath() { const { g, sh } = this; g.beginPath(); for (const q of sh.fin) g.lineTo(this.sx(q[1]), this.sy(q[0])); for (const q of sh.fin.slice().reverse()) g.lineTo(this.sx(q[1] + q[2]), this.sy(q[0])); g.closePath(); }
  fusPath() { const { g, sh } = this; g.beginPath(); for (const k of [1, 2]) for (let i = 0; i <= 90; i++) { const s = sh.L * (k === 1 ? i : 90 - i) / 90; g.lineTo(this.sx(s), this.sy(section(sh, s)[k])); } g.closePath(); }
  box(q) { const h = q[4] / 100 * (this.sh.k || 1) * this.z; this.g.save(); this.g.font = `800 ${h}px sans-serif`; const w = this.g.measureText(q[9]).width; this.g.restore(); return [Math.max(w, 24) + 10, Math.max(h * 1.15, 24)]; }
  live(q) { const { g } = this, k = this.z * (this.sh.k || 1); g.save(); q[2] ? this.finPath() : this.fusPath(); g.clip(); paintOne(g, q, this.map(q[2]), k, k, this.right, false); g.restore(); }
  // ---- 손짓 ----
  snap() { this.hist.push(this.art); if (this.hist.length > 80) this.hist.shift(); this.art = this.art.slice(); }
  get mask() { return this.both ? 0 : this.right ? 2 : 1; }
  down(x, y) {
    this.cur = null; this.grab = false; const [s, v] = this.un(x, y); if (this.tool === 'spray' || this.tool === 'brush') { if (this.full()) return; this.cur = [null, null]; this.add = []; this.lp = null; this.snap(); this.drag(x, y); return; }
    if (this.tool === 'del') { const i = this.hit(x, y); if (i >= 0) { this.snap(); this.art.splice(i, 1); this.build(); this.ui(); } return; }
    if (this.tool === 'text') {
      const i = this.hit(x, y, true); if (i >= 0) { this.sel = i; const q = this.art[i]; this.tsize = q[4]; this.font = q[5]; this.rot = q[6]; this.col = q[3]; $('pt-txt').value = q[9]; this.snap(); this.grab = true; this.ui(); this.show(); return; }
      const t = text($('pt-txt').value, 24); if (!t) { $('pt-tip').textContent = '먼저 아래 칸에 글자를 적으세요'; $('pt-txt').focus(); return; } const p = this.spot(s, v); if (!p || this.full()) return; this.snap(); this.art.push([1, this.mask, p[0], this.col, this.tsize, this.font, this.rot, p[1], p[2], t]); this.sel = this.art.length - 1; this.grab = true; this.build(); this.ui();
    }
  }
  spot(s, y) { let p = this.toFus(s, y, 0); if (p) return [0, ...p]; p = this.toFin(s, y, .4); return p ? [1, ...p] : (p = this.toFus(s, y, .6)) && [0, ...p]; }
  drag(x, y) {
    const [s, v] = this.un(x, y); if (this.grab) { const p = this.spot(s, v), q = this.art[this.sel]; if (p && q) { const n = q.slice(); [n[2], n[7], n[8]] = p; this.art[this.sel] = n; this.later(); } return; } if (!this.cur) return;
    if (this.lp && Math.hypot(x - this.lp[0], y - this.lp[1]) < 3) return; this.lp = [x, y]; const m = this.size / 100 * (this.sh.k || 1);
    [this.toFus(s, v, m), this.toFin(s, v, m)].forEach((p, part) => { let q = this.cur[part]; if (!p || this.pts() > MAX_PTS) { this.cur[part] = null; return; } if (!q) { if (this.art.length >= MAX_ART) return; q = this.cur[part] = [0, this.mask, part, this.col, this.size, this.tool === 'spray' ? 1 : 0, []]; this.art.push(q); } q[6].push(...p); this.live([...q.slice(0, 6), q[6].slice(-4)]); });
  }
  up() { if (this.cur) { this.cur = null; this.build(); this.ui(); } else if (this.grab) { this.grab = false; this.build(); } }
  cancel() { if (this.cur || this.grab) { this.art = this.hist.pop() || this.art; this.cur = null; this.grab = false; this.sel = -1; this.build(); } }
  pts() { return this.art.reduce((n, q) => n + (q[0] ? 0 : q[6].length / 2), 0); }
  full() { const f = this.art.length >= MAX_ART - 1 || this.pts() > MAX_PTS || JSON.stringify(this.art).length > MAX_LIV - 2500; if (f) $('pt-tip').textContent = '더 그릴 수 없습니다. 되돌리거나 지운 뒤 그려 주세요'; return f; }
  later() { if (!this.tm) this.tm = setTimeout(() => { this.tm = 0; if (this.open_) this.build(); }, 60); }
  edit(f) { const q = this.tool === 'text' && this.art[this.sel]; if (!q) return; this.art = this.art.slice(); const n = this.art[this.sel] = q.slice(); f(n); this.later(); }
  hit(x, y, only) {
    const k = this.z * (this.sh.k || 1), me = this.right ? 2 : 1; for (let i = this.art.length; i--;) { const q = this.art[i], M = this.map(q[2]); if (q[1] && q[1] !== me) continue; if (q[0]) { const [a, b] = M(q[7], q[8]), [w, h] = this.box(q), r = -q[6] / 57.3 * (this.right ? -1 : 1), X = (x - a) * Math.cos(r) - (y - b) * Math.sin(r), Y = (x - a) * Math.sin(r) + (y - b) * Math.cos(r); if (Math.abs(X) < w / 2 && Math.abs(Y) < h / 2) return i; continue; } if (only) continue;
      const R = Math.max(q[4] / 100 * k * (q[5] ? .75 : 1), 8), P = q[6]; let l = null; for (let j = 0; j < P.length; j += 2) { const m = M(P[j], P[j + 1]), a = l || m, dx = m[0] - a[0], dy = m[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < R) return i; l = m; } }
    return -1;
  }
  setCol(c) { this.col = c; this.edit(q => q[3] = c); this.ui(); }
  ui() {
    const t = this.tool === 'text', draw = t || this.tool === 'spray' || this.tool === 'brush'; document.querySelectorAll('#pt-tools button').forEach(b => { b.classList.toggle('on', b.dataset.k === this.tool); b.setAttribute('aria-pressed', b.dataset.k === this.tool); }); $('pt-opt').hidden = !draw; $('pt-text').hidden = $('pt-rotl').hidden = !t; $('pt-tip').textContent = TIP[this.tool];
    const z = $('pt-size'); z.min = t ? 30 : 4; z.max = t ? 700 : 250; z.step = t ? 10 : 2; z.value = t ? this.tsize : this.size; $('pt-sizev').textContent = ((t ? this.tsize : this.size * 2) / 100).toFixed(1) + ' m'; $('pt-rot').value = this.rot; $('pt-rotv').textContent = this.rot + '°'; $('pt-font').value = this.font; $('pt-col').value = this.col; [...$('pt-cols').children].forEach((b, i) => b.classList.toggle('on', COL[i] === this.col));
    $('pt-side').textContent = this.right ? '오른쪽 보는 중' : '왼쪽 보는 중'; $('pt-both').textContent = this.both ? '양쪽에 그리기' : '이쪽에만 그리기'; $('pt-both').classList.toggle('on', this.both); $('pt-undo').disabled = !this.hist.length; $('pt-clr').disabled = !this.art.length;
  }
}
