import { KT, FT, NM, clamp, norm360, norm180, MAGVAR, R2D, D2R } from './geo.js?v=2c6685c3';
import { vspeeds } from './types.js?v=2c6685c3';
import { GRID, COVER } from './world.js?v=2c6685c3';
const F = (s, w = 700) => `${w} ${s}px "Helvetica Neue",Roboto,Arial,sans-serif`;
const GOLD = '#ffc527', GRN = '#6dff9a', WH = '#fff';
// 간결한 가이드: 기체를 가리지 않게 위쪽에 좌우, 오른쪽에 위아래 눈금을 가늘게 그린다
function guide(g, W, H, il, ap) {
  const cx = W / 2, hw = Math.min(110, W * .2), hh = Math.min(84, H * .17), y = H * .3, cy = y + hh, x = cx + hw + 40, m = '#ff8df3'; g.shadowBlur = 4;
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - hw, y); g.lineTo(cx + hw, y); g.moveTo(x, cy - hh); g.lineTo(x, cy + hh); for (const k of [-1, 1]) { g.moveTo(cx + k * hw, y - 4); g.lineTo(cx + k * hw, y + 4); g.moveTo(x - 4, cy + k * hh); g.lineTo(x + 4, cy + k * hh); } g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, y - 8); g.lineTo(cx, y + 8); g.moveTo(x - 8, cy); g.lineTo(x + 8, cy); g.stroke();
  const dm = (x, y) => { g.fillStyle = m; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.fill(); }; dm(cx + clamp(-il.locAng / 2, -1, 1) * hw, y); dm(x, cy + clamp(il.gsDev / .7, -1, 1) * hh);
  const L = Math.abs(il.locAng) < .25 ? '' : il.locAng > 0 ? '왼쪽으로' : '오른쪽으로', V = il.gsDev > .22 ? '높음' : il.gsDev < -.22 && il.along < 9 * NM ? '낮음' : '', st = [L, V].filter(Boolean).join(', ') || '정렬됨';
  g.font = F(13, 600); const a = `${ap.dest.id} 활주로 ${(il.along / NM).toFixed(1)}nm`, w1 = g.measureText(a).width, w2 = g.measureText(st).width, x0 = cx - (w1 + 12 + w2) / 2; g.textAlign = 'left'; g.fillStyle = WH; g.fillText(a, x0, y + 23); g.fillStyle = st === '정렬됨' ? GRN : GOLD; g.fillText(st, x0 + w1 + 12, y + 23);
}
export function drawHUD(g, W, H, a, ap, cam, o) {
  g.clearRect(0, 0, W, H); if (!o.show) return; g.save(); const cx = W / 2, cy = H * (W > H ? (H <= 480 ? .4 : .45) : .42), th = Math.min(210, H * (W > H && H <= 480 ? .42 : .46)), port = W < H, gap = port ? W * .27 : clamp(W * .178, 120, 250);
  g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 3; const hdg = norm360(a.hdg + MAGVAR), kt = a.ias / KT, alt = a.pos.y / FT, il = ap.ils(), v = o.v;
  if (!o.full) { if (o.guide && il && il.valid && !a.onGround && il.along < 22 * NM) guide(g, W, H, il, ap); g.restore(); return; }
  // 자세
  const pp = th / 34; g.save(); g.beginPath(); g.rect(cx - gap + 34, cy - th / 2, gap * 2 - 68, th); g.clip(); g.translate(cx, cy); g.rotate(-a.roll * D2R); g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 1.6; g.font = F(11); 
  const b0 = Math.round(a.pitch / 5) * 5; for (let p = b0 - 20; p <= b0 + 20; p += 5) { const y = (a.pitch - p) * pp; if (Math.abs(y) > th * .42) continue; const w = p === 0 ? gap * .55 : p % 10 ? 18 : 34; g.beginPath(); if (p < 0) g.setLineDash([6, 4]); g.moveTo(-w - 12, y); g.lineTo(-12, y); g.moveTo(12, y); g.lineTo(w + 12, y); g.stroke(); g.setLineDash([]); if (p && p % 10 === 0) { g.textAlign = 'left'; g.fillText(Math.abs(p), w + 17, y); } }
  g.restore();
  // 경사 눈금
  g.save(); g.translate(cx, cy); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; const R = th * .4; for (const t of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { const q = (t - 90) * D2R, l = t % 30 ? 5 : 9; g.beginPath(); g.moveTo(Math.cos(q) * R, Math.sin(q) * R); g.lineTo(Math.cos(q) * (R + l), Math.sin(q) * (R + l)); g.stroke(); } const q = (-clamp(a.roll, -60, 60) - 90) * D2R; g.fillStyle = GOLD; g.translate(Math.cos(q) * (R - 1), Math.sin(q) * (R - 1)); g.rotate(q + Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(-5, 9); g.lineTo(5, 9); g.fill(); g.restore();
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 40, cy); g.lineTo(cx - 17, cy); g.lineTo(cx - 11, cy + 7); g.moveTo(cx + 40, cy); g.lineTo(cx + 17, cy); g.lineTo(cx + 11, cy + 7); g.stroke(); g.fillStyle = GOLD; g.fillRect(cx - 2, cy - 2, 4, 4);
  if (a.gs > 15) { const dx = clamp(norm180(a.track - a.hdg), -9, 9) * pp, dy = clamp(a.pitch - a.gamma, -15, 15) * pp, r = a.roll * D2R, x = cx + dx * Math.cos(-r) - dy * Math.sin(-r), y = cy + dx * Math.sin(-r) + dy * Math.cos(-r); g.strokeStyle = GRN; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, 7); g.moveTo(x - 15, y); g.lineTo(x - 6, y); g.moveTo(x + 6, y); g.lineTo(x + 15, y); g.moveTo(x, y - 6); g.lineTo(x, y - 12); g.stroke(); }
  // 테이프
  const tape = (x, val, step, lab, per, side, bug, marks) => { const w = 54, X = side < 0 ? x - w : x; g.shadowBlur = 0; g.fillStyle = 'rgba(13,19,27,.34)'; g.fillRect(X, cy - th / 2, w, th); g.save(); g.beginPath(); g.rect(X - 30, cy - th / 2, w + 60, th); g.clip(); g.strokeStyle = g.fillStyle = WH; g.lineWidth = 1.2; g.font = F(12, 600); const e = side < 0 ? x : x, d = side; const k = Math.floor((val - th / 2 / per) / step); for (let i = k; i * step < val + th / 2 / per + step; i++) { const t = i * step, y = cy + (val - t) * per; if (t < 0 && side < 0) continue; g.beginPath(); g.moveTo(e, y); g.lineTo(e + d * (t % lab ? 5 : 9), y); g.stroke(); if (t % lab === 0) { g.textAlign = side < 0 ? 'right' : 'left'; g.fillText(t, e + d * 13, y); } }
    for (const [t, c, n] of marks || []) { const y = cy + (val - t) * per; g.fillStyle = c; g.fillRect(e - (side < 0 ? 0 : 5), y - 1.5, 5, 3); g.font = F(11); g.textAlign = side < 0 ? 'left' : 'right'; g.fillText(n, e - d * 7, y); }
    if (bug != null) { const y = clamp(cy + (val - bug) * per, cy - th / 2 + 4, cy + th / 2 - 4); g.fillStyle = GOLD; g.beginPath(); g.moveTo(e, y); g.lineTo(e - d * 8, y - 6); g.lineTo(e - d * 8, y + 6); g.fill(); } g.restore();
    g.fillStyle = '#0d1013'; g.strokeStyle = WH; g.lineWidth = 1.3; g.beginPath(); g.moveTo(e, cy); g.lineTo(e + d * 7, cy - 6); g.lineTo(e + d * 7, cy - 13); g.lineTo(e + d * (w + 5), cy - 13); g.lineTo(e + d * (w + 5), cy + 13); g.lineTo(e + d * 7, cy + 13); g.lineTo(e + d * 7, cy + 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = WH; g.font = F(17); g.textAlign = 'right'; g.fillText(Math.round(val), side < 0 ? e - 11 : e + w + 1, cy + 1); };
  const f = a.t.flaps, fi = a.ctl.flap, mk = []; if (a.onGround && a.ctl.throttle > .4 || a.onGround && a.gs < 5) mk.push([v.v1, '#7fd8ff', 'V1'], [v.vr, '#7fd8ff', 'VR']); else if (!a.onGround) { if (fi >= a.t.ldFlap - 1) mk.push([v.vref, GRN, 'REF']); mk.push([v.stall(fi) * 1.06, '#ff5a45', '▲'], [f[fi].vfe, '#ff5a45', '▼']); }
  tape(cx - gap, kt, 10, 20, th / 90, -1, ap.at ? ap.spd : null, mk); tape(cx + gap, alt, 100, 200, th / 900, 1, ap.on ? ap.alt : null);
  g.shadowBlur = 3; g.fillStyle = WH; g.font = F(11); g.textAlign = 'center'; g.fillText('KT', cx - gap - 27, cy - th / 2 - 9); g.fillText('FT', cx + gap + 27, cy - th / 2 - 9); g.fillText('M ' + a.mach.toFixed(2).replace(/^0/, '') + (a.t.ftr ? '  G ' + a.nz.toFixed(1) : ''), cx - gap - 27, cy + th / 2 + 10);
  g.fillText('GS ' + Math.round(a.gs / KT), cx - gap - 27, cy + th / 2 + 24); const vs = a.vel.y / FT * 60; g.font = F(12); g.fillText((vs > 0 ? '+' : '') + Math.round(vs / 50) * 50 + ' fpm', cx + gap + 27, cy + th / 2 + 10); if (a.agl < 760) { g.fillStyle = GOLD; g.font = F(16); g.fillText(Math.max(0, Math.round(a.agl / FT)), cx, cy + th * .36); }
  // 방위
  const hw = port ? W * .22 : H <= 480 ? Math.min(150, W * .11) : Math.min(150, W * .15), hy = cy - th / 2 - (port ? 34 : 24); g.save(); g.beginPath(); const cw = H <= 480 && !port ? clamp(cx - (o.left || 0) - 6, 48, hw) : hw; /* 휴대폰에서는 왼쪽 위 메뉴에 가리지 않는 만큼만 */ g.rect(cx - cw, hy - 16, cw * 2, 34); g.clip(); g.strokeStyle = g.fillStyle = WH; g.lineWidth = 1.2; g.font = F(12, 600); const pd = hw / 30; for (let t = Math.floor(hdg / 5) * 5 - 35; t < hdg + 35; t += 5) { const x = cx + (t - hdg) * pd; g.beginPath(); g.moveTo(x, hy + 12); g.lineTo(x, hy + (t % 10 ? 8 : 5)); g.stroke(); if (norm360(t) % 10 === 0) { const n = norm360(t) / 10; g.fillText({ 0: 'N', 9: 'E', 18: 'S', 27: 'W' }[n] || n, x, hy - 3); } } if (ap.on && !ap.nav) { const x = cx + clamp(norm180(ap.hdg - hdg), -30, 30) * pd; g.fillStyle = GOLD; g.fillRect(x - 5, hy + 12, 10, 4); } g.restore(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(cx, hy + 13); g.lineTo(cx - 5, hy + 20); g.lineTo(cx + 5, hy + 20); g.fill();
  // ILS
  if (o.guide && il && il.valid && !a.onGround && il.along < 22 * NM) {
    const m = '#ff7af0', half = Math.min(gap - 34, 118), gh = th * .42, lx = clamp(-il.locAng / 2, -1, 1) * half, gy = clamp(il.gsDev / .7, -1, 1) * gh, y = cy + th / 2 - 2, x = cx + gap - 19; g.shadowBlur = 0;
    g.fillStyle = 'rgba(12,16,20,.5)'; g.beginPath(); g.roundRect(cx - half - 14, y - 12, half * 2 + 28, 46, 8); g.roundRect(x - 13, cy - gh - 12, 26, gh * 2 + 10, 8); g.fill();
    g.strokeStyle = WH; g.lineWidth = 2; for (const k of [-1, -.5, .5, 1]) { g.beginPath(); g.arc(cx + k * half, y, 4.2, 0, 7); g.stroke(); if (k < 1) { g.beginPath(); g.arc(x, cy + k * gh, 4.2, 0, 7); g.stroke(); } } g.beginPath(); g.moveTo(cx, y - 10); g.lineTo(cx, y + 10); g.moveTo(x - 10, cy); g.lineTo(x + 10, cy); g.stroke();
    g.fillStyle = m; const dm = (x, y) => { g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x, y - 11); g.lineTo(x + 11, y); g.lineTo(x, y + 11); g.fill(); }; dm(cx + lx, y); dm(x, cy + Math.min(gy, gh - 14));
    const L = Math.abs(il.locAng) < .25 ? '' : il.locAng > 0 ? '왼쪽으로' : '오른쪽으로', V = il.gsDev > .22 ? '높음' : il.gsDev < -.22 && il.along < 9 * NM ? '낮음' : '', st = [L, V].filter(Boolean).join(', ') || '정렬됨'; g.font = F(14); g.textAlign = 'center'; g.fillText(`${ap.dest.id}  ${(il.along / NM).toFixed(1)}nm  `, cx - 42, y + 23); g.fillStyle = st === '정렬됨' ? GRN : GOLD; g.fillText(st, cx + 52, y + 23);
  }
  // 모드 표시
  const md = []; if (ap.at) md.push('SPD ' + ap.spd); if (ap.on) { md.push(ap.locCap ? 'LOC' : ap.nav ? 'NAV' : 'HDG ' + Math.round(norm360(ap.hdg))); md.push(ap.flare ? 'FLARE' : ap.gsCap ? 'G/S' : ap.ver === 'ALT' ? 'ALT ' + ap.alt : 'V/S ' + ap.vs); if (ap.appr && !ap.gsCap) md.push('APPR 대기'); if (ap.vnav) md.push('VNAV ' + (ap.phase || '')); } if (md.length) { g.font = F(12); g.textAlign = 'center'; const tx = md.join('   '), tw = g.measureText(tx).width; g.shadowBlur = 0; g.fillStyle = 'rgba(12,16,20,.5)'; g.fillRect(cx - tw / 2 - 8, hy + 21, tw + 16, 18); g.fillStyle = GRN; g.fillText(tx, cx, hy + 31); }
  g.restore();
}
let base;
function baseMap(world) { // 고도·숲·도시·물을 합친 전국 지도
  const { NX, NY } = GRID, { CX0, CW, CH } = COVER, c = document.createElement('canvas'); c.width = NX; c.height = NY; const g = c.getContext('2d'), d = g.createImageData(NX, NY), D = d.data, H = world.H, o = (CX0 - GRID.X0) / 250;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const y = NY - 1 - j, s = y * NX + i, h = H[s], k = (j * NX + i) * 4, no = y * 2 >= CH, a = no ? i * 2 : (i - o) * 2, b = no ? y * 2 - CH : y * 2, cw = no ? COVER.DW : CW, cv = no ? world.cover2 : world.cover, inn = a >= 0 && a < cw - 1, q = inn ? (b * cw + a) * 2 : 0, u = inn ? Math.max(cv[q], cv[q + 2]) : 0, w = inn ? cv[q + 1] : 0; let R, G, B;
    if (h <= 0 || w > 128) { R = 38; G = 66; B = 86; } else { const sh = Math.max(-34, Math.min(34, (h - H[i ? s - 1 : s]) * .75)), f = world.forest[s] / 255; R = 128 - 50 * f + sh; G = 134 - 26 * f + sh; B = 92 - 26 * f + sh; if (u > 110) { R = 178; G = 164; B = 146; } }
    D[k] = R; D[k + 1] = G; D[k + 2] = B; D[k + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
// 가까운 축척용 세부 지도: 125m 토지피복을 보간해 경계를 또렷하게 그린다
const det = { c: null, x: 0, y: 0, r: 0 };
function detail(world, mx, my, range, asp) {
  const ry = range * asp, need = Math.max(range, ry); if (det.c && det.r > need * 1.05 && det.r < need * 3.2 && Math.abs(mx - det.x) + range < det.r && Math.abs(my - det.y) + ry < det.r) return det;
  const N = 512, R = need * 1.7, { NX, NY, X0, Y0 } = GRID, { CX0, CW, CH, DW, DH } = COVER; if (!det.c) { det.c = document.createElement('canvas'); det.c.width = det.c.height = N; }
  const g = det.c.getContext('2d'), I = g.createImageData(N, N), D = I.data, H = world.H, fo = world.forest; let k = 0;
  for (let j = 0; j < N; j++) { const y = my + R - (j + .5) * 2 * R / N, hy = (y - Y0) / 250, no = hy * 2 >= CH, ay = no ? hy * 2 - CH : hy * 2, cv = no ? world.cover2 : world.cover, cw = no ? DW : CW, ch = no ? DH : CH, cx = no ? X0 : CX0; for (let i = 0; i < N; i++, k += 4) {
    const x = mx - R + (i + .5) * 2 * R / N, ax = (x - cx) / 125, hx = (x - X0) / 250; let u = 0, w = 0, h = 0, f = 0, sl = 0;
    if (ax >= 0 && ay >= 0 && ax < cw - 1 && ay < ch - 1) { const a = ax | 0, b = ay | 0, p = ax - a, q = ay - b, m = (b * cw + a) * 2, n = m + cw * 2, s = (1 - p) * (1 - q), t = p * (1 - q), v = (1 - p) * q, z = p * q; u = cv[m] * s + cv[m + 2] * t + cv[n] * v + cv[n + 2] * z; w = cv[m + 1] * s + cv[m + 3] * t + cv[n + 1] * v + cv[n + 3] * z; }
    if (hx >= 1 && hy >= 0 && hx < NX - 1 && hy < NY - 1) { const a = hx | 0, b = hy | 0, p = hx - a, q = hy - b, m = b * NX + a, n = m + NX, L = (A, m, n) => (A[m] * (1 - p) + A[m + 1] * p) * (1 - q) + (A[n] * (1 - p) + A[n + 1] * p) * q; h = L(H, m, n); f = L(fo, m, n) / 255; sl = h - L(H, m - 1, n - 1); }
    if (h <= .6 || w > 128) { D[k] = 38; D[k + 1] = 66; D[k + 2] = 86; } else if (u > 105) { D[k] = 178; D[k + 1] = 164; D[k + 2] = 146; } else { const e = Math.max(-34, Math.min(34, sl * .75)), c = f > .5 ? .92 : .1; D[k] = 128 - 50 * c + e; D[k + 1] = 134 - 26 * c + e; D[k + 2] = 92 - 26 * c + e; } D[k + 3] = 255;
  } }
  g.putImageData(I, 0, 0); det.x = mx; det.y = my; det.r = R; return det;
}
// 지도에는 한반도와 부속 도서만 남긴다. 경계(data/korea.json) 바깥은 바다색으로 덮고, 울릉도·독도는 따로 그린다
let cut;
const isle = (q, s, X, Y) => { const x = X(q.x0), y = Y(q.y1), w = q.w * q.c * s, h = q.h * q.c * s; return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 }; };
function drawIsles(g, world, s, X, Y, dp) { for (const q of world.isles.list) { const e = isle(q, s, X, Y); if (e.w > 7 * dp) g.drawImage(q.img, e.x - q.c * s / 2, e.y - q.c * s / 2, e.w, e.h); else { g.fillStyle = '#66804a'; g.beginPath(); g.arc(e.cx, e.cy, 2 * dp, 0, 7); g.fill(); } } }
function cutKorea(g, W, H, world, s, X, Y, dp) {
  if (!cut) { cut = new Path2D(); cut.rect(-5e6, -5e6, 1e7, 1e7); world.korea.forEach((q, i) => i ? cut.lineTo(q[0], q[1]) : cut.moveTo(q[0], q[1])); cut.closePath(); }
  g.save(); g.transform(s, 0, 0, -s, X(0), Y(0)); g.fillStyle = '#264256'; g.fill(cut, 'evenodd'); g.restore();
  for (const q of world.isles.list) { const { w, h, cx, cy } = isle(q, s, X, Y); if (cx < -200 || cy < -200 || cx > W + 200 || cy > H + 200) continue; const b = (w > 7 * dp ? cy + h * .45 : cy + 2 * dp) + 12 * dp; g.font = F(10.5 * dp, 600); g.textAlign = 'center'; g.lineWidth = 3 * dp; g.strokeStyle = 'rgba(20,28,32,.75)'; g.strokeText(q.n, cx, b); g.fillStyle = '#fff'; g.fillText(q.n, cx, b); }
}
// 땅 그림과 도로까지 그리고 좌표 변환을 돌려준다 (비행 지도와 공항 선택 지도가 함께 쓴다)
export function drawGround(g, W, H, world, mx, my, range, dp) {
  base ||= baseMap(world); const s = W / 2 / range, X = x => W / 2 + (x - mx) * s, Y = y => H / 2 - (y - my) * s, { NX, NY, C, X0, Y0 } = GRID; g.fillStyle = '#264256'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
  if (range < 24000 && W > 340) { const d = detail(world, mx, my, range, H / W); g.drawImage(d.c, X(d.x - d.r), Y(d.y + d.r), 2 * d.r * s, 2 * d.r * s); } else g.drawImage(base, X(X0), Y(Y0 + (NY - 1) * C), NX * C * s, NY * C * s);
  drawIsles(g, world, s, X, Y, dp); world.roads.mapLines(g, mx, my, range, range * H / W, X, Y, dp, range); cutKorea(g, W, H, world, s, X, Y, dp); return { s, X, Y };
}
export function drawMap(g, W, H, a, ap, world, range, ctr, dp = W / 230) {
  const mx = ctr ? ctr.x : a.pos.x, my = ctr ? ctr.y : -a.pos.z, { s, X, Y } = drawGround(g, W, H, world, mx, my, range, dp);
  if (range > 9000) { g.textAlign = 'center'; for (const c of world.city) { if (c.k > (range > 170000 ? 1 : range > 70000 ? 2 : 3)) continue; const x = X(c.x), y = Y(c.y); if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue; g.font = F((c.k === 1 ? 12 : 10.5) * dp, 600); g.lineWidth = 3 * dp; g.strokeStyle = 'rgba(20,28,32,.75)'; g.strokeText(c.n, x, y); g.fillStyle = '#fff'; g.fillText(c.n, x, y); } }
  for (const p of world.data) { if (Math.abs(X(p.x) - W / 2) > W + p.rad * s || Math.abs(Y(p.y) - H / 2) > H + p.rad * s) continue; if (range < 16000) { g.strokeStyle = '#a7adb0'; g.lineCap = 'round'; if (range < 7000) { g.fillStyle = '#71827a'; g.beginPath(); p.boundary.forEach(q => g.lineTo(X(p.x + q[0]), Y(p.y + q[1]))); g.fill(); g.fillStyle = '#8f9799'; p.aprons.forEach(q => { g.beginPath(); q.p.forEach(v => g.lineTo(X(p.x + v[0]), Y(p.y + v[1]))); g.fill(); }); p.taxi.forEach(t => { if (!t.w) return; g.lineWidth = Math.max(1, t.w * s); g.beginPath(); t.p.forEach(v => g.lineTo(X(p.x + v[0]), Y(p.y + v[1]))); g.stroke(); }); g.fillStyle = '#d9c9a0'; p.terminals.forEach(q => { g.beginPath(); q.p.forEach(v => g.lineTo(X(p.x + v[0]), Y(p.y + v[1]))); g.fill(); }); } g.lineCap = 'butt'; g.strokeStyle = '#2b2e31'; p.runways.forEach(r => { g.lineWidth = Math.max(3 * dp, r.w * s); g.beginPath(); g.moveTo(X(p.x + r.p[0]), Y(p.y + r.p[1])); g.lineTo(X(p.x + r.q[0]), Y(p.y + r.q[1])); g.stroke(); });
      g.font = F(10 * dp); g.fillStyle = GOLD; g.textAlign = 'center'; p.runways.forEach(r => { g.fillText(r.a, X(p.x + r.p[0]), Y(p.y + r.p[1])); g.fillText(r.b, X(p.x + r.q[0]), Y(p.y + r.q[1])); }); if (range < 1600) { const seen = new Set(); g.fillStyle = '#fff'; g.font = F(9 * dp); p.taxi.forEach(t => { if (!t.r || !t.w) return; const m = t.p[t.p.length >> 1], x = X(p.x + m[0]), y = Y(p.y + m[1]), k = t.r + (x / 60 | 0) + '.' + (y / 60 | 0); if (seen.has(k)) return; seen.add(k); g.fillText(t.r, x, y); }); }
    } else { g.fillStyle = GOLD; g.beginPath(); g.arc(X(p.x), Y(p.y), 3 * dp, 0, 7); g.fill(); g.font = F(11 * dp); g.textAlign = 'left'; g.lineWidth = 3 * dp; g.strokeStyle = 'rgba(20,28,32,.75)'; const n = p.iata, yy = Y(p.y) + (range > 70000 ? 13 * dp : 0); g.strokeText(n, X(p.x) + 5 * dp, yy); g.fillText(n, X(p.x) + 5 * dp, yy); } }
  if (ap.taxi && range < 16000) { g.strokeStyle = '#53e07a'; g.lineWidth = 2.4 * dp; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(a.pos.x), Y(-a.pos.z)); ap.taxi.forEach(q => g.lineTo(X(q[0]), Y(q[1]))); g.stroke(); }
  if (ap.route.length) { g.strokeStyle = '#ff7af0'; g.lineWidth = 1.8 * dp; g.beginPath(); g.moveTo(X(a.pos.x), Y(-a.pos.z)); ap.route.slice(ap.leg).forEach(w => g.lineTo(X(w.x), Y(w.y))); g.stroke();
    g.font = F(9.5 * dp, 600); g.textAlign = 'left'; let lx = -999, ly = -999; ap.route.forEach((w, i) => { if (!w.awy || i < ap.leg) return; const x = X(w.x), y = Y(w.y); if (x < 0 || y < 0 || x > W || y > H) return; g.fillStyle = '#ff7af0'; g.beginPath(); g.moveTo(x, y - 3.4 * dp); g.lineTo(x + 3 * dp, y + 2.2 * dp); g.lineTo(x - 3 * dp, y + 2.2 * dp); g.fill(); if (range > 160000 || Math.hypot(x - lx, y - ly) < 24 * dp) return; lx = x; ly = y; g.lineWidth = 3 * dp; g.strokeStyle = 'rgba(20,28,32,.8)'; g.strokeText(w.n, x + 5 * dp, y + 3 * dp); g.fillStyle = '#ffc9f9'; g.fillText(w.n, x + 5 * dp, y + 3 * dp); }); }
  for (const q of world.peers || []) { // 함께 비행하는 사람
    const x = X(q.x), y = Y(q.y); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; g.save(); g.translate(x, y); g.rotate(q.h); g.scale(dp, dp); g.fillStyle = '#6fd3ff'; g.strokeStyle = '#0c2430'; g.lineWidth = 1; g.beginPath(); for (const [i, j] of [[0, -8], [6, 7], [0, 4], [-6, 7]]) g.lineTo(i, j); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.font = F(10 * dp); g.textAlign = 'center'; g.lineWidth = 3 * dp; g.strokeStyle = 'rgba(20,28,32,.8)'; g.strokeText(q.n, x, y + 18 * dp); g.fillStyle = '#c4ecff'; g.fillText(q.n, x, y + 18 * dp);
  }
  g.save(); g.translate(X(a.pos.x), Y(-a.pos.z)); g.rotate(a.hdg * D2R); g.scale(dp, dp); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); for (const [x, y] of [[0, -9], [1.8, -3], [9, 2], [9, 4], [1.8, 2], [1.4, 6], [4, 8.5], [0, 8], [-4, 8.5], [-1.4, 6], [-1.8, 2], [-9, 4], [-9, 2], [-1.8, -3]]) g.lineTo(x, y); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#fff'; g.font = F(11 * dp); g.textAlign = 'left'; g.fillText(range >= 1000 ? (range < 10000 ? (range / 1000).toFixed(1) : Math.round(range / 1000)) + ' km' : Math.round(range) + ' m', 7 * dp, H - 9 * dp);
}
