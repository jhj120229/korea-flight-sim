import { TYPES } from './types.js?v=a42bf658';
import { LOGOS, cleanLiv } from './livclean.js?v=a42bf658';
export { LOGOS };
// 기본 도색과 도색 그리기. 항공사 도색은 packs/maker.js(korea 묶음)에 있고 사용자가 받아야 들어온다
// real: 실제로 보유한 기종(구 항공사·구 도색은 당시 보유 기종, 2026년 12월 위키백과 기단 표 기준). 나머지는 메뉴의 "미보유 항공기 보이기"를 켜야 나온다
const ALL = Object.keys(TYPES);
export const LIVERIES = [
  { id: 'rok', name: '대한민국 공군 1호기', sub: '대통령 전용기', real: ['rok1'], only: 1, base: '#fbfbfb', belly: '#fbfbfb', title: '대한민국   KOREA', titleR: 'KOREA   대한민국', tc: '#1d2f63', font: '700', fs: .8, tAt: .2, ty: 1.2, tail: '#fbfbfb', logo: 'rok', reg: '#1d2f63', regno: { rok1: '22001' }, engine: '#fbfbfb', winglet: '#fbfbfb', chip: 'linear-gradient(105deg,#c62a35 22%,#243f8f 22% 46%,#fbfbfb 46%)', cheat: [['#243f8f', .02, -.2, .02, 1, 1], ['#c62a35', -.2, -.44, 0, .5]] },
  { id: 'rokaf', name: '대한민국 공군', real: ['kf21', 'f35a', 'f15k', 'kf16', 'fa50', 'f5e'], only: 2, base: '#6c757d', belly: '#8b949a', title: '', tail: '#6c757d', engine: '#555', winglet: '#6c757d', chip: 'linear-gradient(120deg,#59626a 45%,#cd2e3a 45% 58%,#fff 58% 64%,#0f3f8f 64% 77%,#8b949a 77%)' },
  { id: 'kpaf', name: '조선인민군 공군', real: ['mg29', 'mg23', 'mg21', 'mg19', 'mg17', 'su25'], only: 2, base: '#8d9596', belly: '#98a1a4', title: '', tail: '#8d9596', engine: '#555', winglet: '#8d9596', chip: 'linear-gradient(120deg,#6f7a55 45%,#1f4fa0 45% 52%,#c8202c 52% 74%,#94a5b0 74%)' },
  { id: 'white', name: '무도색', sub: '화이트', real: ALL, base: '#f6f7f8', belly: '#f6f7f8', title: '', tail: '#f6f7f8', engine: '#f6f7f8', winglet: '#f6f7f8' },
];
// ---- korea 묶음 ----
let PACK = null, packP = null; export const packOn = () => !!PACK;
export function loadPack() { return packP ||= import('../packs/maker.js?v=a42bf658').then(m => { PACK = m; LIVERIES.unshift(...m.LIVERIES); }).catch(e => { packP = null; throw e; }); }
export function dropPack() { if (!PACK) return; const S = new Set(PACK.LIVERIES); for (let i = LIVERIES.length; i--;) if (S.has(LIVERIES[i])) LIVERIES.splice(i, 1); PACK = packP = null; }
// ---- 사용자가 만든 도색 ----
export function customLivery(o, id = 'custom', name = '나만의 도색', sub = '') { o = cleanLiv(o); return { id, name, sub, user: 1, real: [], base: o.base, belly: o.belly, bellyY: -.45, title: o.title, tc: o.tc, font: '800', fs: Math.min(1.7, 13 / Math.max(o.title.length, 7)), tAt: .165, tail: o.tail, aft: o.aft ? o.tail : null, logo: o.logo, lc: o.lc, engine: o.engine, winglet: o.tail, art: o.art }; }
export const FONTS = [['굵게', '800'], ['기울임', 'italic 800'], ['가늘게', '400'], ['명조', '700']];
const fontOf = (i, px) => `${FONTS[i][1]} ${px}px ${i === 3 ? 'Georgia,"AppleMyungjo","Noto Serif KR",serif' : FF}`;
const DOT = new Map(); function stamp(c) { // 스프레이 한 번 뿌린 자국: 가운데가 진하고 가장자리에 잔알갱이가 흩어진다
  let d = DOT.get(c); if (d) return d; if (DOT.size > 40) DOT.clear(); d = document.createElement('canvas'); d.width = d.height = 96; const g = d.getContext('2d'), q = g.createRadialGradient(48, 48, 0, 48, 48, 48); [[0, '70'], [.45, '48'], [.75, '16'], [1, '00']].forEach(([a, v]) => q.addColorStop(a, c + v)); g.fillStyle = q; g.fillRect(0, 0, 96, 96);
  let z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647; g.fillStyle = c + '66'; for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 46; g.fillRect(48 + Math.cos(a) * r, 48 + Math.sin(a) * r, 1.4, 1.4); } DOT.set(c, d); return d;
}
// 한 획이나 글자를 그린다. map: 저장 좌표 → 그림 좌표, sx·sy: 1 m의 그림 폭·높이, flip: 좌우로 뒤집혀 붙는 면. left는 남은 그리기 양(남이 만든 무거운 도색에 멈추지 않게)
export function paintOne(g, q, map, sx, sy, right, flip, left = { n: 4e4 }) {
  g.save(); if (q[0]) { const [x, y] = map(q[7], q[8]); g.translate(x, y); g.scale(sx / sy * (flip ? -1 : 1), 1); g.rotate(q[6] / 57.3 * (right ? -1 : 1)); g.fillStyle = q[3]; g.font = fontOf(q[5], q[4] / 100 * sy); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q[9], 0, 0); g.restore(); return; }
  const P = q[6], rx = q[4] / 100 * sx, ry = q[4] / 100 * sy; if (!q[5]) { g.scale(1, sy / sx); g.lineWidth = rx * 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = q[3]; g.beginPath(); if (P.length === 2) { const [x, y] = map(P[0], P[1]); g.arc(x, y * sx / sy, rx, 0, 7); g.fill(); } else { for (let i = 0; i < P.length; i += 2) { const [x, y] = map(P[i], P[i + 1]); g.lineTo(x, y * sx / sy); } g.stroke(); } g.restore(); return; }
  const d = stamp(q[3]); let l = null, gap = 0; for (let i = 0; i < P.length && left.n > 0; i += 2) { const m = map(P[i], P[i + 1]); if (!l) { g.drawImage(d, m[0] - rx, m[1] - ry, rx * 2, ry * 2); l = m; continue; } const D = Math.hypot((m[0] - l[0]) / rx, (m[1] - l[1]) / ry); let k = gap; for (; k <= D && left.n-- > 0; k += .22) { const t = D ? k / D : 0; g.drawImage(d, l[0] + (m[0] - l[0]) * t - rx, l[1] + (m[1] - l[1]) * t - ry, rx * 2, ry * 2); } gap = k - D; l = m; }
  g.restore();
}
function drawArt(g, l, part, right, map, sx, sy, flip) { if (!l.art?.length) return; const left = { n: 4e4 }; for (const q of l.art) if (q[2] === part && (!q[1] || q[1] === (right ? 2 : 1))) paintOne(g, q, map, sx, sy, right, flip, left); }
const FF = '"Avenir Next","Helvetica Neue",Roboto,"Apple SD Gothic Neo","Noto Sans KR",Arial,sans-serif';
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
const regOf = (sh, l) => l.regno ? l.regno[sh.id] || Object.values(l.regno)[0] : l.user ? 'HL-SIM' : sh.bo || sh.L === 38 || sh.L === 40.6 ? 'HL8' + (l.id.charCodeAt(0) * 7 % 900 + 100) : 'HL8' + (l.id.charCodeAt(1) * 5 % 900 + 100);
export function drawFuselage(g, W, H, sh, l, section) {
  const L = sh.L, hH = H / 2, ppm = W / L, K = sh.k || 1, vpm = hH / (Math.PI * (sh.R || 1.98));
  for (const right of [false, true]) {
    g.save(); g.beginPath(); g.rect(0, right ? hH : 0, W, hH); g.clip(); if (right) g.translate(0, hH);
    const X = s => right ? W - s * ppm : s * ppm, Y = (s, y) => { const [, t, b] = section(sh, s); return Math.acos(Math.max(-1, Math.min(1, (y - (t + b) / 2) / ((t - b) / 2)))) / Math.PI * hH; };
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([s, y]) => g.lineTo(X(s), Y(s, y))); g.closePath(); g.fill(); };
    const under = (fn, c, a = 0, b = L) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 120; i++) { const s = a + (b - a) * i / 120; g.lineTo(X(s), Y(s, fn(s))); } g.lineTo(X(b), hH + 2); g.lineTo(X(a), hH + 2); g.closePath(); g.fill(); };
    g.fillStyle = l.base; g.fillRect(0, 0, W, hH);
    if (l.belly && l.belly !== l.base) { const by = l.bellyY ?? -.6, f = s => { const n = s < 7 * K ? Math.pow(1 - s / 7 / K, 2) * -.75 : 0, t = s > L * .68 ? Math.pow((s - L * .68) / (L * .32), 1.6) * (l.sweep ? 1.6 : 1.35) : 0; return (by + n + t) * K; }; if (l.stripe) under(s => f(s) + .2 * K, l.stripe); under(f, l.belly); }
    if (l.stripeLow) { under(s => K * (-.78 + (s > L * .7 ? (s / L - .7) * 8 : 0)), l.stripeLow, 4, L); under(s => K * (-1.02 + (s > L * .7 ? (s / L - .7) * 7.6 : 0)), l.base, 3.9, L); }
    if (l.aft) { g.fillStyle = l.aft; g.beginPath(); g.moveTo(X(L * .735), -2); g.bezierCurveTo(X(L * .8), hH * .3, X(L * .84), hH * .6, X(L * .97), hH + 2); g.lineTo(X(L), hH + 2); g.lineTo(X(L), -2); g.fill(); }
    for (const [c, P, w] of l.zones || []) { g.fillStyle = c; g.beginPath(); const e = P[0][1] === 0 ? P : [[1, 0], ...P]; g.moveTo(X(e[0][0] * L), -2); e.forEach(([a, b]) => g.lineTo(X(a * L), b * hH)); g.lineTo(X(e[e.length - 1][0] * L), hH + 2); if (w) for (const [a, b] of e.slice().reverse()) g.lineTo(X((a + w) * L), b * hH); else { g.lineTo(X(L), hH + 2); g.lineTo(X(L), e[0][1] * hH - 2); } g.fill(); }
    for (const [c, t, b, a0, a1, rise] of sh.regT && l.cheatT || l.cheat || []) { const P = [], Q = []; for (let i = 0; i <= 80; i++) { const f = a0 + (a1 - a0) * i / 80, s = L * f, up = rise && f > .72 ? Math.pow((f - .72) / .28, 1.5) * rise : 0, nz = f < .1 ? Math.pow(1 - f / .1, 2) * -.32 : 0, th = rise ? 1 : 1 - Math.pow(i / 80, 2); P.push([X(s), Y(s, K * (t + up + nz) + (sh.winY - .5 * K))]); Q.push([X(s), Y(s, K * (t + (b - t) * th + up + nz) + (sh.winY - .5 * K))]); } g.fillStyle = c; g.beginPath(); [...P, ...Q.reverse()].forEach(p => g.lineTo(p[0], p[1])); g.fill(); }
    if (l.line) { g.fillStyle = l.line; g.beginPath(); for (const o of [0, -.09]) { const q = []; for (let i = 0; i <= 60; i++) { const s = 2.5 + (L - 3) * i / 60; q.push([X(s), Y(s, K * ((l.bellyY ?? -.6) + o + .06 + (s < 7 * K ? Math.pow(1 - s / 7 / K, 2) * -.75 : 0) + (s > L * .68 ? Math.pow((s - L * .68) / (L * .32), 1.6) * 1.35 : 0)))]); } (o ? q.reverse() : q).forEach(p => g.lineTo(p[0], p[1])); } g.fill(); }
    drawArt(g, l, 0, right, (a, b) => [X(a / 1e4 * L), b / 1e3 * hH], ppm * K, vpm * K, false);
    // 패널선
    g.strokeStyle = 'rgba(30,40,50,.10)'; g.lineWidth = 1; for (let s = 4; s < L - 2; s += 2.6) { g.beginPath(); g.moveTo(X(s), 0); g.lineTo(X(s), hH); g.stroke(); } for (const f of [.2, .36, .62, .8]) { g.beginPath(); g.moveTo(X(4), hH * f); g.lineTo(X(L - 4), hH * f); g.stroke(); }
    // 객실 창문
    const wy = sh.winY, ww = .25 * ppm, wh = .36 * vpm;
    const rows = []; if (!sh.cargo) rows.push([wy, ...sh.seat]); if (sh.win2) rows.push(sh.win2); for (const [wy, w0, w1] of rows) for (let s = w0; s < w1; s += .508) { if (sh.doors.some(d => d[2] && Math.abs(d[0] - s) < .2)) continue; const x = X(s), y = Y(s, wy); g.fillStyle = 'rgba(120,128,136,.55)'; g.beginPath(); g.roundRect(x - ww / 2 - 1.2, y - wh / 2 - 1.2, ww + 2.4, wh + 2.4, ww * .5); g.fill(); g.fillStyle = '#1d262f'; g.beginPath(); g.roundRect(x - ww / 2, y - wh / 2, ww, wh, ww * .45); g.fill(); }
    if (sh.cdoor && !right) { const [s, w, h] = sh.cdoor; g.strokeStyle = 'rgba(40,50,60,.55)'; g.lineWidth = Math.max(1, ppm * .03); g.beginPath(); g.roundRect(X(s) - w * ppm / 2, Y(s, (sh.doorY ?? .12) + h * .62), w * ppm, h * vpm, ppm * .15); g.stroke(); }
    // 출입문
    for (const [s, w, over] of sh.doors) { g.strokeStyle = 'rgba(40,50,60,.6)'; g.lineWidth = Math.max(1, ppm * .025); const h = (over ? .98 : 1.85) * vpm, y = Y(s, over ? wy + .1 : sh.doorY ?? .12); g.beginPath(); g.roundRect(X(s) - w * ppm / 2, y - h / 2, w * ppm, h, ppm * .12); g.stroke(); }
    if (right) { g.strokeStyle = 'rgba(40,50,60,.4)'; for (const s of [L * .24, L * .7]) g.strokeRect(X(s) - .65 * ppm, Y(s, -.95 * K), 1.3 * ppm, .85 * vpm); }
    // 조종실 창
    const wm = sh.ck ? ([s, y]) => [sh.ck[0] + (s - 1.32) * sh.ck[2], sh.ck[1] + (y - .14) * sh.ck[2]] : K === 1 ? p => p : K > 1 ? ([s, y]) => [1.32 * K * .93 + (s - 1.32) * 1.2, .5 + (y - .14) * 1.02] : ([s, y]) => [s * .8, y * .82 + .02], a = (L === 38 || L === 40.6 || K < 1 && !sh.ck ? [[[1.72, .44], [1.72, .02 + .0], [2.42, .42 - .32], [2.52, .86]], [[2.6, .9], [2.5, .12], [3.18, .2], [3.28, 1.12]], [[3.36, 1.1], [3.26, .24], [3.78, .4], [3.72, .98]]] : [[[1.32, .62], [1.36, .14], [2.12, .26], [2.24, 1.04]], [[2.32, 1.06], [2.2, .28], [2.98, .36], [3.08, 1.2]], [[3.16, 1.18], [3.06, .4], [3.72, .62], [3.52, 1.1]]]).map(q => q.map(wm));
    if (sh.mask) { g.fillStyle = '#15181c'; g.strokeStyle = '#15181c'; g.lineWidth = ppm * .34; g.lineJoin = 'round'; g.beginPath(); [a[0][0], a[0][1], a[1][1], a[2][1], a[2][2], a[2][3], a[1][3], a[0][3]].forEach(([s, y]) => g.lineTo(X(s), Y(s, y))); g.closePath(); g.stroke(); g.fill(); }
    g.lineJoin = 'round'; for (const p of a) { g.fillStyle = '#11181f'; g.strokeStyle = '#4b545c'; g.lineWidth = ppm * .05; g.beginPath(); p.forEach(([s, y]) => g.lineTo(X(s), Y(s, y))); g.closePath(); g.stroke(); g.fill(); }
    { const s = a[0][0][0], y0 = Y(s, a[0][0][1]); g.fillStyle = '#11181f'; g.beginPath(); g.moveTo(X(s + .02), Y(s, a[0][1][1])); g.lineTo(X(a[0][3][0] - .02), Y(a[0][3][0], a[0][3][1])); g.lineTo(X(a[0][3][0] + .12), hH * .035); g.lineTo(X(s + .1), hH * .035); g.closePath(); g.fill(); }
    // 항공사명
    const title = sh.cargo && l.titleF || right && l.titleR || l.title; if (title) { const fs = l.fs * (K > 1 ? 1 + (K - 1) * .9 : K); g.save(); const s0 = L * l.tAt; g.translate(X(s0), Y(s0, sh.titleY ?? K * (l.ty ?? (l.fs > 1.5 ? .55 : 1.0)))); g.scale(ppm / vpm * 1, 1); g.fillStyle = l.tc; g.font = `${l.font} ${fs * vpm * 1.05}px ${FF}`; g.textAlign = right ? 'right' : 'left'; g.textBaseline = 'middle'; const halo = fs > 1.5; if (halo) { } const tw = g.measureText(title).width, mr = fs * vpm * .52, d = right ? -1 : 1, o = l.mark && !l.post ? mr * 2.5 : 0; g.fillText(title, right ? 0 : o, 0); if (l.mark) { g.translate(l.post ? d * (tw + mr * 1.4) : right ? -(tw + mr * 1.5) : mr, l.mark === 'trinity' ? 0 : -mr * .08); PACK?.mark(g, l, mr, star); } g.restore(); }
    // 등록부호
    if (!sh.regT) { g.fillStyle = l.reg || (l.aft ? '#ffffff' : (l.tc || '#333')); g.font = `600 ${.5 * vpm}px ${FF}`; g.textAlign = right ? 'right' : 'left'; g.fillText(regOf(sh, l), X(L * .815), hH * .38); }
    g.restore();
  }
}
export function drawTail(g, n, sh, l, right) { // x: 전연→후연, y: 위→아래
  g.fillStyle = l.tail; g.fillRect(0, 0, n, n); const c = l.lc || '#ffffff', F = sh.fin, r = F[0], t = F[F.length - 1], s0 = r[1] - 3.4, s1 = t[1] + t[2], X = s => (s - s0) / (s1 - s0) * n, Y = y => (1 - (y - r[0]) / (t[0] - r[0])) * n, my = r[0] + (t[0] - r[0]) * .52, ms = (r[1] + t[1]) / 2 + (r[2] + t[2]) / 4 + .1, asp = ((s1 - s0) / (t[0] - r[0]));
  const disc = (y, R, fn) => { const f = (y - r[0]) / (t[0] - r[0]), s = r[1] + (t[1] - r[1]) * f + (r[2] + (t[2] - r[2]) * f) / 2; g.save(); g.translate(X(s), Y(y)); g.scale(1 / asp, 1); fn(R * (t[0] - r[0] > 8 || t[0] - r[0] < 6 ? (t[0] - r[0]) / 6.5 : 1) / (t[0] - r[0]) * n); g.restore(); };
  const fin = (u, f) => { const s = r[1] + (t[1] - r[1]) * f + u * (r[2] + (t[2] - r[2]) * f); return [X(s), (1 - f) * n]; }, area = (c, P) => { g.fillStyle = c; g.beginPath(); P.forEach(p => g.lineTo(...fin(...p))); g.fill(); }, txt = (s, x, y, f) => { g.save(); if (right) g.scale(-1, 1); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, right ? -x : x, y); g.restore(); };
  if (sh.regT) disc(r[0] + (t[0] - r[0]) * .2, 1, R => { g.fillStyle = l.regno ? l.reg : ['#fff', '#ffffff', '#f3f3f1'].includes(l.tail) ? '#27304a' : c; txt(regOf(sh, l), 0, 0, `600 ${R * .62}px ${FF}`); }); // 꼬리 엔진 기종은 등록부호가 수직꼬리에
  const band = (q, i) => { g.fillStyle = q; const y = n * (.28 + i * .17); g.beginPath(); g.moveTo(0, y + n * .22); g.bezierCurveTo(n * .35, y - n * .14, n * .6, y + n * .28, n, y - n * .1); g.lineTo(n, y + n * .02 + (i === 3 ? n : n * .1)); g.bezierCurveTo(n * .6, y + n * .42, n * .35, y, 0, y + n * .34 + (i === 3 ? n : 0)); g.fill(); };
  if (PACK && PACK.tail({ g, n, l, right, c, r, t, my, asp, sh, X, Y, disc, fin, area, txt, star, band, FF })) return;
  switch (l.logo) {
    case 'rok': area('#c62a35', [[-.6, 1.02], [.1, 1.02], [.07, -.02], [-1, -.02]]); area('#243f8f', [[.1, 1.02], [.24, 1.02], [.2, -.02], [.07, -.02]]); disc(r[0] + (t[0] - r[0]) * .52, 1, R => { if (right) g.scale(-1, 1); g.translate(right ? -R * .3 : R * .3, 0); g.fillStyle = '#fff'; g.strokeStyle = '#8d949c'; g.lineWidth = R * .05; g.fillRect(-R * 1.05, -R * .7, R * 2.1, R * 1.4); g.strokeRect(-R * 1.05, -R * .7, R * 2.1, R * 1.4); const q = R * .36; g.save(); g.rotate(.59); g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(0, 0, q, Math.PI, 0); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(0, 0, q, 0, Math.PI); g.fill(); g.beginPath(); g.arc(q / 2, 0, q / 2, 0, 7); g.fill(); g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(-q / 2, 0, q / 2, 0, 7); g.fill(); g.restore();
      for (const [x, y, a, m] of [[-1, -1, -.59, '111'], [1, 1, -.59, '000'], [1, -1, .59, '010'], [-1, 1, .59, '101']]) { g.save(); g.translate(x * R * .66, y * R * .42); g.rotate(a + Math.PI / 2 * 1); g.fillStyle = '#111'; for (let i = 0; i < 3; i++) { const Y0 = (i - 1) * R * .1 - R * .03; if (m[i] === '1') g.fillRect(-R * .18, Y0, R * .36, R * .06); else { g.fillRect(-R * .18, Y0, R * .16, R * .06); g.fillRect(R * .02, Y0, R * .16, R * .06); } } g.restore(); } }); break;
    case 'star': disc(my, 1.75, R => star(g, 0, 0, R, c)); break;
    case 'stripes': g.fillStyle = c; for (let i = 0; i < 4; i++) { g.beginPath(); const a = n * (.2 + i * .2); g.moveTo(a + n * .3, 0); g.lineTo(a + n * .38, 0); g.lineTo(a - n * .1, n); g.lineTo(a - n * .18, n); g.fill(); } break;
    case 'wave': [c, l.tail, c, l.tail].forEach((q, i) => band(q, i)); break;
    case 'dot': disc(my, 1.5, R => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); }); break;
  }
  { const K = sh.k || 1; drawArt(g, l, 1, right, (a, b) => fin(a / 1e3, b / 1e3), n / (s1 - s0) * K, n / (t[0] - r[0]) * K, right); }
}
