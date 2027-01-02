import * as T from '../lib/three.module.js';
import { canvas, tex } from './world.js?v=08d9b54b';
import { clamp, lerp, D2R, LEAN } from './geo.js?v=08d9b54b';
import { drawFuselage, drawTail, LIVERIES } from './liveries.js?v=08d9b54b';
// 기체 형상 (m). s = 기수로부터의 거리
export const SHAPE = {
  b738: { L: 38, cg: 18.65, seat: [6.2, 31.2], winY: 0.42,
    fus: [[0, .02, -.62, -.66], [.12, .3, -.36, -.92], [.45, .62, -.08, -1.18], [1, .95, .22, -1.4], [1.7, 1.24, .52, -1.6], [2.3, 1.42, .88, -1.73], [3, 1.58, 1.42, -1.84], [3.7, 1.7, 1.74, -1.92], [4.8, 1.82, 1.93, -1.98], [6.5, 1.88, 2, -2.01], [15, 1.88, 2, -2.01], [24.5, 1.88, 2, -2.01], [27, 1.8, 2, -1.72], [30, 1.52, 1.98, -.98], [33, 1.1, 1.9, -.12], [35.6, .64, 1.74, .66], [37.4, .28, 1.56, 1.08], [38, .05, 1.42, 1.3]],
    wing: [[1.5, -1.2, 13.4, 8, .14], [2.1, -1.13, 13.9, 7.5, .135], [5.9, -.74, 15.95, 4.9, .12], [11.9, -.12, 19.1, 3.1, .11], [16.4, .4, 21.5, 1.65, .1]],
    wlet: [[16.95, .52, 21.95, 1.5, .1, .35], [17.35, .85, 22.35, 1.3, .09, .9], [17.6, 1.4, 22.85, 1.08, .09, 1.25], [17.9, 2.85, 24.05, .55, .09, 1.35]], wletDown: [[16.95, .42, 22.1, 1.2, .08, -.4], [17.4, -.05, 22.6, .8, .08, -.8], [17.55, -.4, 23.1, .35, .08, -.9]],
    flap: [[2.1, 5.3], [6.3, 11.6]], ail: [12.2, 15.8], spl: [[3, 5.2], [6.4, 8], [8.1, 9.7], [9.8, 11.3]],
    fin: [[1.85, 28.6, 7.2, .1], [2.5, 30.4, 5.7, .1], [9.05, 35.7, 2.2, .09]], dorsal: [25.2, 1.92], rud: [2.5, 8.8],
    stab: [[.5, 1.1, 32.2, 4.1, .1], [7.15, 1.75, 36.2, 1.45, .09]], elv: [1.1, 6.9],
    eng: { x: 4.83, y: -1.62, s: 12.7, L: 4.1, r: 1.02, fan: .8, flat: .9 }, doors: [[4.9, .86], [17.2, .5, 1], [18.3, .5, 1], [32.3, .76]], wheel: .56, name738: 1 },
  a21n: { L: 44.5, cg: 21.02, seat: [7.2, 37], winY: 0.5,
    fus: [[0, .02, -.42, -.46], [.1, .36, -.12, -.78], [.4, .74, .16, -1.08], [.9, 1.06, .48, -1.38], [1.6, 1.38, .86, -1.64], [2.4, 1.6, 1.26, -1.83], [3.2, 1.76, 1.66, -1.95], [4.2, 1.89, 1.93, -2.04], [6, 1.975, 2.07, -2.07], [15, 1.975, 2.07, -2.07], [30, 1.975, 2.07, -2.07], [33, 1.87, 2.07, -1.76], [36.5, 1.52, 2.02, -.95], [40, 1, 1.88, .02], [42.6, .54, 1.68, .78], [44.1, .24, 1.5, 1.1], [44.5, .06, 1.4, 1.26]],
    wing: [[1.6, -1.3, 15.6, 7.9, .15], [2.2, -1.22, 16, 7.4, .14], [6.4, -.76, 18.1, 4.9, .12], [12, -.16, 20.95, 3.2, .11], [16.5, .36, 23.25, 1.75, .1]],
    wlet: [[16.95, .46, 23.6, 1.6, .1, .3], [17.4, .8, 24, 1.42, .09, .85], [17.65, 1.35, 24.5, 1.2, .09, 1.3], [17.9, 2.8, 25.75, .55, .09, 1.42]],
    flap: [[2.2, 5.9], [6.7, 12]], ail: [12.6, 16], spl: [[3.2, 5.8], [6.9, 8.4], [8.5, 10], [10.1, 11.6]],
    fin: [[1.9, 35, 6.6, .1], [2.4, 35.5, 6, .1], [8.2, 40.4, 2.4, .09]], rud: [2.4, 8],
    stab: [[.5, 1.05, 38.4, 4.1, .1], [6.2, 1.62, 41.6, 1.5, .09]], elv: [1.1, 6],
    eng: { x: 5.75, y: -1.92, s: 14.4, L: 4.6, r: 1.24, fan: 1.0, flat: 1 }, doors: [[5.2, .82], [15.2, .6, 1], [27.6, .6, 1], [38.2, .8]], wheel: .6 },
};
// ---------- 파생형과 대형기: 기본 단면을 늘이거나 줄여 만든다 ----------
function stretch(b, f, a, o) { // f: 날개 앞, a: 날개 뒤에서 뺄 길이
  const m = s => s < 14 ? s : s < 27 ? s - f : s - f - a, w = q => q.map(r => { const c = r.slice(); c[2] -= f; return c; }), t = q => q.map(r => { const c = r.slice(); c[c.length - 3] -= f + a; return c; });
  return { ...b, L: b.L - f - a, cg: b.cg - f, dorsal: b.dorsal && [b.dorsal[0] - f - a, b.dorsal[1]], seat: [b.seat[0], b.seat[1] - f - a], fus: b.fus.map(q => [q[0] === 15 ? 15 - f : m(q[0]), ...q.slice(1)]), wing: w(b.wing), wlet: w(b.wlet), fin: t(b.fin), stab: t(b.stab), n1: 24 - f, eng: { ...b.eng, s: b.eng.s - f }, ...o };
}
const FENCE = s => ({ wlet: [[16.95, .46, 23.6 - s, 1.6, .1, .3], [17.05, .72, 23.8 - s, 1.35, .07, 1.2], [17.1, 1, 24.1 - s, 1, .06, 1.4], [17.14, 1.45, 24.6 - s, .45, .06, 1.45]], wletDown: [[16.95, .4, 23.6 - s, 1.6, .08, -.4], [17.05, .05, 23.95 - s, 1.1, .06, -1.2], [17.1, -.35, 24.4 - s, .45, .06, -1.4]] });
SHAPE.a320 = stretch(SHAPE.a21n, 4.27, 2.67, { doors: [[5.2, .82], [14.6, .5, 1], [15.5, .5, 1], [31.3, .8]] }); Object.assign(SHAPE.a320.eng, { r: 1.08, fan: .87, L: 4.3, y: -1.8, s: 10.4 });
SHAPE.a321 = stretch(SHAPE.a21n, 0, 0, { doors: [[5.2, .82], [14.7, .76], [26.6, .76], [38.2, .8]], ...FENCE(0) }); Object.assign(SHAPE.a321.eng, { r: 1.08, fan: .87, L: 4.3, y: -1.8, s: 14.7 });
SHAPE.b38m = stretch(SHAPE.b738, 0, 0, { n1: 24 }); Object.assign(SHAPE.b38m.eng, { r: 1.14, fan: .88, L: 4.4, y: -1.5, s: 12.0, flat: 1 });
function wide(o) { // 대형기: R 동체 반지름, wing 제원은 [뿌리 시위, 꺾임 위치, 꺾임 시위, 끝 위치, 끝 시위, 전연 기울기]
  const { L, cg, R, top, W, st } = o, engs = [].concat(o.eng), eng = engs[0], ex = engs[engs.length - 1].x, z = o.tz || 1, k = R / 1.985, [rc, kx, kc, tx, tc, sw] = W, mac = rc * .66, le = cg - (tx * .4 - R) * sw - mac * .3, q = x => (x - R) / (tx - R), y = x => -R * .56 + (x - R) * .075 + 1.5 * Math.max(0, q(x)) ** 2, c = x => x < kx ? lerp(rc, kc, clamp((x - R) / (kx - R), 0, 1)) : lerp(kc, tc, (x - kx) / (tx - kx)), S = x => [x, y(x), le + (x - R) * sw, c(x), lerp(.14, .095, clamp(q(x), 0, 1)), .07 + .1 * Math.max(0, q(x))];
  const F = SHAPE.a21n.fus, tl = o.tl || 14.5 * k * .98, ku = o.ku || k, kd = o.kd || k, tr = f => [f[1] * k, f[2] * (f[2] > 0 ? ku : k), f[3] * (f[3] < 0 ? kd : k)], fus = [...(o.nose || F.filter(f => f[0] <= 6).map(f => [f[0] * k, ...tr(f)])), ...(o.mid || [[12 * k, ...tr(F.find(f => f[0] === 15))]]), ...F.filter(f => f[0] >= 30).map(f => [L - tl + (f[0] - 30) / 14.5 * tl, ...tr(f)])], sh = L - 9.4 * z, Rt = o.ft || R * .86, en = q => ({ x: q.x, y: q.y, s: S(q.x)[2] - q.L * .7, L: q.L, r: q.r, fan: q.r * .8, flat: 1 });
  return { L, cg, R, k, winY: o.winY ?? .78, doorY: o.doorY ?? .52, win2: o.win2, titleY: o.titleY, cargo: o.cargo, cdoor: o.cdoor, ck: o.ck, seat: [L * (o.s0 || .115), L * .84], fus, n0: o.n0 || 7 * k, n1: L * .55, wing: [S(R * .8), S(R + .2), S(kx), S((kx + tx) / 2), S(tx)], wlet: o.wlet(S(tx)), wlGrey: o.grey,
    flap: [[R + .3, eng.x - 1], [eng.x + 1.2, engs[1] ? ex - 1 : tx * .72]], ail: [Math.max(tx * .75, engs[1] ? ex + 1 : 0), tx - .8], spl: [[R + .9, eng.x - 1.2], [eng.x + 1.4, tx * .47], [tx * .48, tx * .59], [tx * .6, tx * .7]],
    fin: [[Rt, L - 12.2 * z, 9.4 * z, .1], [Rt + .8, L - 11.3 * z, 8.5 * z, .1], [top, L - 3.4 * z, 3.1 * z, .09]], rud: [Rt + .8, top - .4], stab: [[.6, 1.25 * k * .9, sh, 6.4 * z, .1], [st, 1.25 * k * .9 + st * .1, sh + st * .63, 2.1 * z, .09]], elv: [1.7, st - .6],
    eng: en(eng), engs: engs.map(en), doors: o.doors.map(d => [d * L, 1.07]), wheel: .68, mask: o.mask, bo: o.bo };
}
const rake = (dx, dy) => t => [[t[0] + dx * .25, t[1] + dy * .12, t[2] + dx * .24, t[3] * .82, .09, .15], [t[0] + dx * .55, t[1] + dy * .36, t[2] + dx * .62, t[3] * .6, .085, .2], [t[0] + dx * .82, t[1] + dy * .7, t[2] + dx * 1.02, t[3] * .38, .08, .25], [t[0] + dx, t[1] + dy, t[2] + dx * 1.35, t[3] * .14, .08, .3]];
SHAPE.a333 = wide({ L: 63.7, cg: 30.4, R: 2.82, top: 11.7, W: [10.6, 9.4, 7.3, 29, 2.6, .62], st: 9.7, eng: { x: 9.37, y: -2.75, r: 1.5, L: 6.6 }, doors: [.093, .27, .585, .835], wlet: t => [[t[0] + .15, t[1] + .1, t[2] + .15, 2.3, .09, .5], [t[0] + .5, t[1] + .5, t[2] + .75, 1.9, .08, .95], [t[0] + .8, t[1] + 1.1, t[2] + 1.45, 1.4, .08, 1.05], [t[0] + 1.1, t[1] + 1.9, t[2] + 2.3, .7, .08, 1.1]] });
SHAPE.a359 = wide({ L: 66.8, cg: 32.6, R: 3, top: 11.9, W: [11.8, 10.5, 8, 29.6, 2.7, .66], st: 9.4, eng: { x: 10.5, y: -2.75, r: 1.74, L: 7 }, doors: [.093, .29, .6, .83], mask: 1, grey: 1, wlet: t => [[t[0] + .7, t[1] + .25, t[2] + .7, 2.2, .09, .45], [t[0] + 1.6, t[1] + .95, t[2] + 1.9, 1.6, .08, .75], [t[0] + 2.2, t[1] + 1.8, t[2] + 3.1, 1.05, .08, 1.05], [t[0] + 2.6, t[1] + 2.9, t[2] + 4.4, .35, .08, 1.2]] });
SHAPE.b789 = wide({ L: 62.8, cg: 29.9, R: 2.92, top: 12, W: [11.4, 9.9, 7.2, 26.8, 2.7, .66], st: 9.9, eng: { x: 9.9, y: -2.55, r: 1.72, L: 6.6 }, doors: [.095, .29, .6, .83], bo: 1, grey: 1, wlet: rake(3.2, .9) });
SHAPE.b77w = wide({ L: 73.9, cg: 35.8, R: 3.1, top: 13, W: [13.2, 9.8, 9, 29.3, 2.9, .64], st: 10.7, eng: { x: 9.8, y: -2.95, r: 1.96, L: 7.6 }, doors: [.085, .23, .45, .64, .85], bo: 1, grey: 1, wlet: rake(3.1, .6) });
const cut3 = t => [[t[0] + .12, t[1] + .03, t[2] + .15, t[3] * .93, .08, .1], [t[0] + .24, t[1] + .05, t[2] + .35, t[3] * .82, .07, .15], [t[0] + .32, t[1] + .07, t[2] + .6, t[3] * .66, .06, .2], [t[0] + .38, t[1] + .09, t[2] + .95, t[3] * .45, .05, .2]];
const wl = t => [[t[0] + .1, t[1] + .1, t[2] + .2, t[3] * .9, .09, .6], [t[0] + .35, t[1] + .55, t[2] + .8, t[3] * .75, .08, 1.1], [t[0] + .55, t[1] + 1.1, t[2] + 1.4, t[3] * .55, .08, 1.2], [t[0] + .8, t[1] + 1.95, t[2] + 2.3, t[3] * .3, .08, 1.2]];
const A333 = SHAPE.a333, W77 = [13.2, 9.8, 9, 29.3, 2.9, .64], D77 = [.085, .23, .45, .64, .85], E77 = { x: 9.8, y: -2.95, r: 1.96, L: 7.6 }, E77S = { x: 9.8, y: -2.85, r: 1.82, L: 7.2 };
SHAPE.b739 = stretch(SHAPE.b738, -1.5, -1.1, { doors: [[4.9, .86], [18.4, .5, 1], [19.5, .5, 1], [28, .7], [34.9, .76]] });
SHAPE.a21l = stretch(SHAPE.a21n, 0, 0, { doors: [[5.2, .82], [18.6, .5, 1], [19.4, .5, 1], [28.6, .76], [38.2, .8]] });
SHAPE.b73f = stretch(SHAPE.b738, 0, 0, { n1: 24, cargo: 1, cdoor: [8.9, 3.6, 2.2], doors: [[4.9, .86]] });
SHAPE.a223 = stretch(SHAPE.a21n, 3.4, 2.4, { R: 1.76, k: .885, winY: .5, ck: [1.3, .16, .96], doors: [[4.9, .82], [16.6, .5, 1], [32.6, .8]] }); { const s = SHAPE.a223; s.fus = s.fus.map(f => [f[0], f[1] * .885, f[2] * .885, f[3] * .885]); s.fin = s.fin.map((f, i) => [f[0] - (i < 2 ? .28 : .1), ...f.slice(1)]); Object.assign(s.eng, { r: 1.12, fan: .9, L: 4.2, x: 5.1, y: -1.62, s: 10.3 }); }
SHAPE.a332 = wide({ L: 58.8, cg: 27.5, R: 2.82, top: 12.6, W: [10.6, 9.4, 7.3, 29, 2.6, .62], st: 9.7, eng: { x: 9.37, y: -2.75, r: 1.5, L: 6.6 }, doors: [.1, .28, .6, .82], wlet: t => A333.wlet.map(w => [w[0], w[1], w[2] - A333.wing[4][2] + t[2], ...w.slice(3)]) });
SHAPE.b78x = wide({ L: 68.3, cg: 32.95, R: 2.92, top: 12, W: [11.4, 9.9, 7.2, 26.8, 2.7, .66], st: 9.9, eng: { x: 9.9, y: -2.55, r: 1.72, L: 6.6 }, doors: [.088, .28, .6, .84], bo: 1, grey: 1, wlet: rake(3.2, .9) });
SHAPE.b772 = wide({ L: 63.7, cg: 30.5, R: 3.1, top: 13, W: W77, st: 10.7, eng: E77S, doors: [.1, .28, .6, .83], bo: 1, grey: 1, wlet: cut3 });
SHAPE.b773 = wide({ L: 73.9, cg: 35.8, R: 3.1, top: 13, W: W77, st: 10.7, eng: E77S, doors: D77, bo: 1, grey: 1, wlet: cut3 });
SHAPE.b77f = wide({ L: 63.7, cg: 30.5, R: 3.1, top: 13, W: W77, st: 10.7, eng: E77, doors: [.1], cargo: 1, cdoor: [48.5, 3.7, 3.05], bo: 1, grey: 1, wlet: rake(3.1, .6) });
SHAPE.b76f = wide({ L: 54.9, cg: 26.3, R: 2.55, top: 11.2, tz: .86, W: [9.8, 7.9, 6.4, 23.3, 2.3, .61], st: 9.3, eng: { x: 7.9, y: -2.45, r: 1.36, L: 6 }, doors: [.1], cargo: 1, cdoor: [11.5, 3.4, 2.6], bo: 1, grey: 1, wlet: cut3 });
// 747: 앞쪽 2층(혹)이 있는 동체. hump = 혹이 낮아지는 구간
const N74 = [[0, .02, -.75, -.8], [.15, .5, -.25, -1.35], [.6, 1.05, .45, -1.85], [1.4, 1.62, 1.25, -2.35], [2.6, 2.2, 2.2, -2.75], [4, 2.65, 3.2, -3], [5.2, 2.92, 4.05, -3.15], [6.6, 3.1, 4.5, -3.22], [8.5, 3.22, 4.68, -3.25], [11, 3.25, 4.68, -3.25]];
const b747 = (L, cg, hump, o) => wide({ L, cg, R: 3.25, kd: 1.57, top: 13.9, tz: 1.25, st: 11.1, W: [14.2, 12, 9.6, 31.4, 3.6, .84], nose: N74, mid: hump.map(([s, t]) => [s, 3.25, t, -3.25]), n0: 14, winY: .5, doorY: .12, titleY: 2, s0: .06, ck: [3.95, 2.72, 1.05], doors: [.115, .24, .43, .62, .83], bo: 1, grey: 1, wlet: rake(2.8, .7), eng: [{ x: 11.7, y: -2.75, r: 1.45, L: 6 }, { x: 20.9, y: -1.6, r: 1.45, L: 6 }], ...o });
const H8 = [[31, 4.68], [36, 4.25], [41, 3.6], [46, 3.39]], HF = d => [[15 + d, 4.68], [19 + d, 4.2], [23 + d, 3.6], [27 + d, 3.39]], E74 = [{ x: 11.7, y: -2.65, r: 1.32, L: 5.6 }, { x: 20.9, y: -1.5, r: 1.32, L: 5.6 }];
SHAPE.b748 = SHAPE.rok1 = b747(76.3, 36.8, H8, { win2: [3.3, 9.5, 31] });
SHAPE.b74g = b747(76.3, 36.8, HF(1.5), { cargo: 1, win2: [3.3, 9.5, 11.5], doors: [.115], cdoor: [57, 3.4, 3.05] });
SHAPE.b74f = b747(70.7, 34, HF(0), { cargo: 1, win2: [3.3, 9.5, 11.5], doors: [.12], cdoor: [51.5, 3.4, 3.05], W: [14.2, 12, 9.6, 30.4, 4, .84], grey: 0, wlet: wl, eng: E74 });
SHAPE.a388 = wide({ L: 72.7, cg: 34.6, R: 3.57, ku: 2.22, kd: 1.84, top: 18, tz: 1.42, st: 15, ft: 3.9, W: [17.8, 14.6, 12, 38.4, 4, .7], n0: 13, winY: -.3, doorY: -.7, win2: [2.55, 9, 59], titleY: 1.15, s0: .11, ck: [2.6, 1.05, 1.08], doors: [.1, .23, .45, .62, .8], grey: 1, wlet: cut3,
  nose: [[0, .02, -1.3, -1.36], [.15, .55, -.75, -1.95], [.6, 1.2, -.05, -2.5], [1.4, 1.85, .9, -3], [2.6, 2.5, 1.95, -3.4], [4, 3, 2.95, -3.65], [5.5, 3.3, 3.75, -3.76], [7.5, 3.5, 4.4, -3.8], [10, 3.57, 4.6, -3.81]], mid: [[22, 3.6, 4.6, -3.81]], eng: [{ x: 14.9, y: -3.1, r: 1.72, L: 7 }, { x: 25.7, y: -1.7, r: 1.72, L: 7 }] });
SHAPE.tu20 = stretch(SHAPE.a21n, 2.6, 1.7, { doors: [[5.2, .82], [14.2, .7], [25.4, .7], [33.9, .8]] }); { const s = SHAPE.tu20, q = 1.19, m = a => a.map(w => [w[0] * q, ...w.slice(1)]); s.wing = [s.wing[0], ...m(s.wing.slice(1))]; s.wlet = m(s.wlet); s.flap = [[2.3, 6], [7.4, 14]]; s.ail = [14.6, 19]; s.spl = s.spl.map(a => a.map(v => v * q)); s.fin[2] = [9.9, ...s.fin[2].slice(1)]; s.fin[2][1] += .5; s.rud = [2.4, 9.6]; Object.assign(s.eng, { r: 1.12, fan: .85, L: 5.4, x: 6.4, y: -1.85, s: 12.4 }); }
{ const k = .85, F = SHAPE.a21n.fus.map(f => [f[0] <= 6 ? f[0] * k : f[0] === 15 ? 11 : f[0] === 30 ? 17.6 : 17.6 + (f[0] - 30) / 14.5 * 11.5, f[1] * k, f[2] * k, f[3] * k]); // An-148: 날개가 위에 달린 T꼬리 제트기
  SHAPE.an14 = { L: 29.1, cg: 13.1, R: 1.68, k, winY: .35, seat: [5.6, 21.5], noslat: 1, bo: 1, n0: 5.5, n1: 17, pods: [1.45, -1.35, .7], fus: F, ck: [1.12, .12, .93],
    wing: [[0, 1.6, 10.6, 4.9, .14], [1.8, 1.62, 11.2, 4.4, .13, 0], [5, 1.5, 12.8, 3.1, .12, -.04], [14, 1.1, 17.1, 1.4, .1, -.05]], wlet: [[14.1, 1.12, 17.2, 1.3, .1, .3], [14.25, 1.4, 17.4, 1.1, .09, .9], [14.35, 1.75, 17.7, .85, .08, 1.2], [14.45, 2.3, 18.1, .45, .08, 1.3]], flap: [[2, 4.8], [5.2, 10]], ail: [10.4, 13.6], spl: [[2.4, 4.4], [5.4, 7.2], [7.3, 9.2]],
    fin: [[1.4, 19.8, 7.2, .08], [2.1, 21.4, 5.4, .1], [5.75, 25, 3.2, .1]], rud: [2.1, 5.4], stab: [[.05, 5.7, 25.3, 2.7, .11], [4.4, 5.55, 27, 1.4, .1]], elv: [.35, 4.1], eng: { x: 4.3, y: .15, s: 9.2, L: 4.1, r: .9, fan: .72, flat: 1 }, doors: [[4.3, .8], [20.4, .7]], wheel: .5 }; }
// 꼬리 엔진 기종: Il-62(좌우 2기씩), Tu-154(좌우 1기와 수직꼬리 밑 1기)
{ const nose = [[0, .02, -.55, -.6], [.3, .3, -.28, -.88], [.8, .58, -.02, -1.1], [1.5, .9, .3, -1.34], [2.3, 1.24, .74, -1.6], [3.1, 1.5, 1.22, -1.78], [3.9, 1.68, 1.62, -1.88], [4.9, 1.82, 1.86, -1.94], [6.7, 1.88, 1.97, -1.97]], ck = [1.98, .13, .96];
  SHAPE.il62 = { L: 53.1, cg: 28.2, R: 1.9, k: .955, winY: .42, seat: [7.6, 38.6], noslat: 1, bo: 1, n0: 7.5, n1: 36, ck, wheel: .66, regT: 1, bullet: [8.3, 47.6, 6, .34],
    fus: [...nose, [18, 1.88, 2, -2.05], [35.5, 1.88, 2, -2.05], [40, 1.78, 1.99, -1.6], [44.5, 1.42, 1.9, -.85], [48.5, .92, 1.72, -.05], [51.5, .45, 1.45, .5], [53.1, .06, 1.1, .85]],
    wing: [[1.5, -1.3, 20.4, 10.2, .14], [2.2, -1.22, 20.9, 9.6, .135], [7.4, -.7, 24.7, 6.6, .12], [14, -.05, 29.4, 4.5, .11], [20.9, .65, 34.4, 2.6, .1]], wlet: [[21.15, .67, 34.65, 2.35, .09, .05], [21.35, .69, 34.95, 1.95, .08, .05], [21.5, .71, 35.3, 1.45, .06, .05], [21.6, .72, 35.8, .8, .05, .05]], wlGrey: 1,
    flap: [[2.3, 7.2], [7.7, 13]], ail: [13.6, 20], spl: [[4, 6.8], [8, 10], [10.2, 12.4]],
    fin: [[1.75, 41.6, 9.2, .09], [2.6, 42.9, 7.9, .1], [8.3, 48.7, 4, .1]], rud: [2.6, 7.7], stab: [[.05, 8.3, 48.7, 4.5, .1], [6.1, 8.2, 52.6, 1.8, .09]], elv: [.6, 5.7],
    eng: { x: 2.75, y: .55, s: 38.6, L: 5, r: .8, fan: .62, flat: 1, rear: 1 }, engs: [{ x: 2.75, y: .55, s: 38.6, L: 5, r: .8, rear: 1 }, { x: 4.42, y: .55, s: 38.6, L: 5, r: .8, rear: 1 }], doors: [[6.6, .86], [17.2, .8], [25, .5, 1], [27.6, .5, 1]] };
  SHAPE.tu15 = { L: 47.9, cg: 25.8, R: 1.9, k: .955, winY: .42, seat: [7.6, 34.2], noslat: 1, bo: 1, n0: 7.5, n1: 33, ck, wheel: .47, regT: 1, bullet: [7.75, 42.8, 4.6, .26], pods: [5.75, -1.25, 3.9, .72, .62, 4.4],
    fus: [...nose, [15, 1.88, 1.97, -1.97], [32, 1.88, 1.97, -1.97], [36, 1.8, 1.97, -1.6], [40, 1.42, 1.93, -.85], [43.5, 1.02, 1.8, -.1], [46.3, .78, 1.62, .2], [47.9, .66, 1.52, .3]],
    wing: [[1.5, -1.35, 18.7, 10.4, .13], [2.2, -1.34, 19.3, 9.7, .125], [5.6, -1.3, 21.9, 6.7, .12], [11.5, -1.34, 26.3, 4.4, .11], [18.3, -1.45, 31.3, 2.4, .1]], wlet: [[18.45, -1.45, 31.45, 2.25, .09, 0], [18.6, -1.45, 31.7, 1.95, .08, 0], [18.7, -1.45, 32, 1.5, .06, 0], [18.77, -1.45, 32.5, .8, .05, 0]], wlGrey: 1,
    flap: [[2.3, 4.9], [6.7, 13.4]], ail: [14, 17.6], spl: [[2.8, 4.8], [7, 9.4], [9.6, 12.4]],
    fin: [[1.75, 36.6, 9.8, .1], [3.4, 38.7, 7.6, .1], [7.75, 43.2, 4.1, .1]], rud: [3.4, 7.2], stab: [[.05, 7.75, 43.2, 4.2, .1], [6.7, 7.45, 47.4, 1.9, .09]], elv: [.6, 6.2],
    eng: { x: 2.85, y: .55, s: 34.4, L: 5.3, r: .92, fan: .7, flat: 1, rear: 1 }, engs: [{ x: 2.85, y: .55, s: 34.4, L: 5.3, r: .92, rear: 1 }, { x: 0, y: 2.72, s: 33.9, L: 6, r: .92, duct: 1 }], nozzle: [.72, .91], doors: [[6.6, .86], [15.2, .8], [21, .5, 1], [23, .5, 1]] }; }
SHAPE.at76 = { L: 27.17, cg: 12.3, R: 1.43, k: .72, winY: .3, seat: [5.6, 21], prop: 1, noslat: 1, bo: 1, n0: 5, n1: 17,
  fus: [[0, .02, -.42, -.46], [.1, .28, -.15, -.72], [.4, .55, .08, -.95], [.9, .82, .32, -1.13], [1.5, 1.03, .66, -1.25], [2.1, 1.19, 1.1, -1.34], [2.8, 1.32, 1.33, -1.4], [3.8, 1.41, 1.42, -1.43], [5, 1.43, 1.43, -1.43], [12, 1.43, 1.43, -1.43], [17.5, 1.43, 1.43, -1.43], [20, 1.32, 1.43, -1.12], [23, .9, 1.38, -.25], [25.5, .45, 1.2, .38], [26.9, .12, .95, .66], [27.17, .03, .85, .75]],
  wing: [[0, 1.5, 11.45, 2.65, .17], [4.9, 1.5, 11.45, 2.65, .17, .03], [9, 1.64, 11.68, 2.15, .15, .04], [13.2, 1.8, 11.95, 1.6, .13, .05]], wlet: [[13.3, 1.81, 12, 1.5, .12, .1], [13.4, 1.82, 12.1, 1.3, .1, .2], [13.48, 1.83, 12.25, 1, .08, .3], [13.52, 1.84, 12.45, .6, .06, .3]], wlGrey: 1,
  flap: [[1.5, 3.4], [4.75, 9.3]], ail: [9.5, 12.8], spl: [[8, 9.2]], fin: [[1.05, 18.7, 7.2, .07], [1.95, 21, 5, .1], [5.45, 23.35, 3.1, .1]], rud: [1.95, 5.1], stab: [[.05, 5.4, 23.9, 2.4, .11], [3.65, 5.45, 24.5, 1.4, .1]], elv: [.35, 3.4],
  eng: { x: 4.05, y: 1.08, s: 8.5, L: 5.2, r: .55, fan: 1.965, flat: 1 }, doors: [[4.1, .8], [22, .75]], wheel: .42 };
for (const k in SHAPE) SHAPE[k].id = k;
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function section(sh, s) { // [반폭, 위, 아래]
  const F = sh.fus; s = clamp(s, 0, sh.L); let i = 0; while (i < F.length - 2 && s > F[i + 1][0]) i++;
  const t = (s - F[i][0]) / (F[i + 1][0] - F[i][0]), g = k => { const a = F[Math.max(i - 1, 0)][k], b = F[i][k], c = F[i + 1][k], d = F[Math.min(i + 2, F.length - 1)][k]; const v = i < 1 ? lerp(b, c, Math.pow(t, .6)) : cat(a, b, c, d, t); return clamp(v, Math.min(b, c) - .02, Math.max(b, c) + .02); };
  return [Math.max(g(1), .01), g(2), g(3)];
}
export class B { constructor() { this.p = []; this.u = []; this.i = []; }
  v(x, y, z, u = 0, v = 0) { this.p.push(x, y, z); this.u.push(u, v); return this.p.length / 3 - 1; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals(); return g; } }
function fuselage(sh, low) {
  const b = new B(), S = []; const n = low ? 26 : 74, m = low ? 9 : 22;
  for (let i = 0; i <= n; i++) { const t = i / n, a = sh.n0 || 7, e = sh.n1 || 24; S.push(t < .35 ? a * Math.pow(t / .35, 1.7) : t < .5 ? lerp(a, e, (t - .35) / .15) : lerp(e, sh.L, (t - .5) / .5)); }
  for (const side of [-1, 1]) { const o = b.p.length / 3;
    S.forEach(s => { const [w, t, d] = section(sh, s), c = (t + d) / 2, h = (t - d) / 2; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI, u = s / sh.L; b.v(side * w * Math.sin(a), c + h * Math.cos(a), s - sh.cg, side < 0 ? u : 1 - u, side < 0 ? 1 - j / m * .5 : .5 - j / m * .5); } });
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, c = a + m + 1; side < 0 ? b.i.push(a, a + 1, c, a + 1, c + 1, c) : b.i.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = b.geo(), N = g.attributes.normal, P = g.attributes.position; // 상하 이음매 법선 정리
  for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 1e-4) { const y = N.getY(i), z = N.getZ(i), l = Math.hypot(y, z) || 1; N.setXYZ(i, 0, y / l, z / l); }
  return g;
}
const yt = (x, t) => 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x * x * x - .1036 * x * x * x * x);
// 단면 [x,y,sLE,c,t,경사] 로프트. c0~c1 구간만 생성
export function loft(sec, c0, c1, side, cg, low, o = [0, 0, 0], fat = 1) {
  const b = new B(), k = low ? 4 : 10, X = []; for (let i = 0; i <= k; i++) { const q = i / k; X.push(c0 + (c1 - c0) * (c0 < .05 ? q * q : q)); }
  const ring = [...X.slice().reverse().map(x => [x, 1]), ...X.slice(c0 < .001 ? 1 : 0).map(x => [x, -1])];
  sec.forEach((s, si) => { const [x, y, le, c, t, a = 0] = s, nx = -Math.sin(a), ny = Math.cos(a); ring.forEach(([q, sg]) => { const h = (yt(q, t) * sg * (sg < 0 ? .75 : 1.1) + .012 * Math.sin(Math.PI * q)) * c * fat; b.v(side * (x + nx * h) - o[0], y + ny * h - o[1], le + q * c - cg - o[2], q, si / (sec.length - 1)); }); });
  const w = ring.length; for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < w; j++) { const j2 = (j + 1) % w, a = i * w + j, c = a + w, a2 = i * w + j2, c2 = a2 + w; side > 0 ? b.i.push(a, c, a2, a2, c, c2) : b.i.push(a, a2, c, a2, c2, c); }
  for (const e of [0, sec.length - 1]) { const f = b.p.length / 3; for (let j = 0; j < w; j++) { const q = (e * w + j) * 3; b.v(b.p[q], b.p[q + 1], b.p[q + 2]); } for (let j = 1; j < w - 1; j++) (e === 0) === (side > 0) ? b.i.push(f, f + j, f + j + 1) : b.i.push(f, f + j + 1, f + j); }
  return b.geo();
}
const at = (sec, x, ix = 0) => { let i = 0; while (i < sec.length - 2 && x > sec[i + 1][ix]) i++; const t = (x - sec[i][ix]) / (sec[i + 1][ix] - sec[i][ix]); return sec[i].map((v, k) => lerp(v, sec[i + 1][k], t)); };
export const cut = (sec, a, b, ix = 0) => [at(sec, a, ix), ...sec.filter(s => s[ix] > a + .01 && s[ix] < b - .01), at(sec, b, ix)];
let FAN; function fanTex() { if (FAN) return FAN; const [c, g] = canvas(256); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); const q = g.createLinearGradient(0, -8, 0, 12); q.addColorStop(0, '#81868c'); q.addColorStop(1, '#202327'); g.fillStyle = q; g.beginPath(); g.moveTo(24, -3); g.quadraticCurveTo(80, -20, 124, -8); g.lineTo(124, 6); g.quadraticCurveTo(80, -2, 24, 6); g.fill(); } g.fillStyle = '#3b3e43'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.strokeStyle = '#eee'; g.lineWidth = 4; g.beginPath(); for (let a = 0; a < 5; a += .2) g.lineTo(Math.cos(a) * a * 5, Math.sin(a) * a * 5); g.stroke(); return FAN = tex(c, false); }
export function liveryTextures(type, liv, size) {
  const W = size, H = size / 4, [c, g] = canvas(W, H), sh = SHAPE[type]; drawFuselage(g, W, H, sh, liv, section);
  const [d, k] = canvas(1024, 512); for (const r of [0, 1]) { k.save(); k.beginPath(); k.rect(r * 512, 0, 512, 512); k.clip(); k.translate(r * 512, 0); drawTail(k, 512, sh, liv, !!r); k.restore(); } const f = tex(c, false), t = tex(d, false); t.wrapS = T.ClampToEdgeWrapping; f.anisotropy = 16; if (LEAN) for (const q of [f, t]) q.onUpdate = () => { q.image.width = q.image.height = 1; q.onUpdate = null; }; return { f, t };
}
export class AircraftModel {
  constructor(type, liv, o = {}) {
    if (o.skip) return; this.type = type; const sh = this.sh = SHAPE[type], low = this.low = !!o.low, cg = sh.cg, g = this.group = new T.Group(); this.parts = {};
    const tx = this.tx = liveryTextures(type, liv, low ? 1024 : 4096), S = p => new T.MeshStandardMaterial(p), eng = liv.engine || '#e8eaec', wl = sh.wlGrey ? '#b4babf' : liv.winglet || liv.tail || '#e8eaec', K = sh.k || 1;
    const m = this.mat = { fus: S({ map: tx.f, roughness: .3, metalness: liv.metal ? .35 : .08 }), tail: S({ map: tx.t, roughness: .3, metalness: .08 }), wing: S({ color: 0xb4babf, roughness: .42, metalness: .3 }), dev: S({ color: 0xa3aab0, roughness: .45, metalness: .3 }), lip: S({ color: 0xe6e9ec, roughness: .18, metalness: .95 }), eng: S({ color: eng, roughness: .3, metalness: .1 }), wl: S({ color: wl, roughness: .35, metalness: .1 }), hot: S({ color: 0x55504a, roughness: .5, metalness: .8 }), dark: S({ color: 0x17181a, roughness: .9 }), strut: S({ color: 0xc9cdd0, roughness: .4, metalness: .5 }), fan: S({ map: fanTex(), roughness: .5, metalness: .5, side: T.DoubleSide }) };
    const add = (geo, mt, p = g) => { const q = new T.Mesh(geo, mt); q.castShadow = q.receiveShadow = !low; p.add(q); return q; };
    this.fus = add(fuselage(sh, low), m.fus);
    // 날개
    const wing = sh.wing, tipX = wing[wing.length - 1][0], mv = (sec, side, c0, c1, mt, axisUp = false) => { // 힌지 회전 그룹
      const a = sec[0], b = sec[sec.length - 1], f = (s, q) => new T.Vector3(side * s[0], s[1], s[2] + s[3] * q - cg), A = f(a, c0), E = f(b, c0), G = new T.Group(); G.position.copy(A); const ax = E.clone().sub(A).normalize(); if (!axisUp && ax.x < 0) ax.negate(); G.userData = { ax, home: A.clone(), side }; add(loft(sec, c0, c1, side, cg, low, [A.x, A.y, A.z]), mt, G); g.add(G); return G; };
    const P = this.parts; P.flap = []; P.ail = []; P.spl = []; P.slat = []; P.elv = [];
    for (const side of [-1, 1]) {
      add(loft(wing, 0, .74, side, cg, low), m.wing);
      if (!low) { add(loft([wing[wing.length - 1], ...sh.wlet], 0, 1, side, cg, low), m.wl); if (sh.wletDown) add(loft([sh.wlet[0], ...sh.wletDown.slice(1)], 0, 1, side, cg, low), m.wl); } else add(loft([wing[wing.length - 1], sh.wlet[1], sh.wlet[3]], 0, 1, side, cg, low), m.wl);
      const segs = [...sh.flap, sh.ail], gaps = []; let x0 = wing[0][0]; for (const [a, b] of segs) { if (a > x0 + .05) gaps.push([x0, a]); x0 = b; } gaps.push([x0, tipX]); gaps.forEach(([a, b]) => add(loft(cut(wing, a, b), .7, 1, side, cg, low), m.wing));
      sh.flap.forEach(([a, b]) => P.flap.push(mv(cut(wing, a, b), side, .7, 1, m.dev))); P.ail.push(mv(cut(wing, ...sh.ail), side, .74, 1, m.dev));
      if (!low) {
        sh.spl.forEach(([a, b]) => { const s = cut(wing, a, b).map(q => { const r = q.slice(); r[1] += .035; return r; }); const G = mv(s, side, .56, .73, m.dev); G.children[0].geometry.dispose(); const f = (q, c, h) => [side * q[0] - G.position.x, q[1] + (yt(c, q[4]) * 1.1 + .012 * Math.sin(Math.PI * c)) * q[3] + h - G.position.y, q[2] + c * q[3] - cg - G.position.z], bb = new B(), A = s[0], E = s[s.length - 1], v = [f(A, .56, 0), f(E, .56, 0), f(E, .735, 0), f(A, .735, 0)]; v.forEach(q => bb.v(...q)); bb.i.push(...(side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])); const mm = m.dev.clone(); mm.side = T.DoubleSide; G.children[0].geometry = bb.geo(); G.children[0].material = mm; P.spl.push(G); });
        if (!sh.noslat) for (const [a, b] of [[wing[1][0] + .4, sh.eng.x - sh.eng.r * .9], [sh.eng.x + sh.eng.r * .9, tipX - .5]]) { const G = mv(cut(wing, a, b), side, 0, .1, m.lip); G.children[0].geometry.dispose(); G.children[0].geometry = loft(cut(wing, a, b), 0, .11, side, cg, false, G.position.toArray(), 1.05); P.slat.push(G); }
        for (const x of [sh.flap[0][1] - 1.2, sh.flap[1][0] + 1.6, sh.flap[1][1] - 1.2]) { const s = at(wing, x), q = add(new T.SphereGeometry(1, 10, 8), m.wing); q.scale.set(.17 * K, .2 * K, s[3] * .28 + .5); q.position.set(side * x, s[1] - s[3] * .045 - .08, s[2] + s[3] * .82 - cg); }
      }
      const st = sh.stab; add(loft(st, 0, .7, side, cg, low), m.wing); add(loft(cut(st, st[0][0], sh.elv[0]), .69, 1, side, cg, low), m.wing); add(loft(cut(st, sh.elv[1], st[1][0]), .69, 1, side, cg, low), m.wing); P.elv.push(mv(cut(st, ...sh.elv), side, .7, 1, m.dev));
      // 엔진
      if (sh.pods) { const pod = add(new T.SphereGeometry(1, 20, 12), m.eng); pod.scale.set(sh.pods[3] || .62, sh.pods[4] || .6, sh.pods[5] || 2.9); pod.position.set(side * sh.pods[0], sh.pods[1], sh.pods[2]); }
      for (const e of sh.engs || [sh.eng]) { if (e.duct && side < 0) continue; const E = new T.Group(); E.position.set(side * e.x, e.y, e.s - cg); g.add(E); const seg = low ? 14 : 36, lathe = (pts, mt) => { const q = add(new T.LatheGeometry(pts.map(v => new T.Vector2(v[0], v[1])), seg), mt, E); q.rotation.x = Math.PI / 2; q.scale.set(1, 1, 1); return q; }, r = e.r, L = e.L;
      if (sh.prop) { // 터보프롭: 나셀, 스피너, 6엽 프로펠러, 바퀴 덮개
        lathe([[.36, 0], [r * .82, .25], [r, .9], [r * 1.12, 2.2], [r * 1.05, 3.6], [r * .7, 4.7], [.05, L]], m.eng); lathe([[.01, -.75], [.17, -.6], [.29, -.3], [.36, .02]], m.dark); const ch = add(new T.SphereGeometry(1, 12, 8), m.dark, E); ch.scale.set(.26, .14, .3); ch.position.set(0, -r * .82, .42);
        const pr = new T.Group(); pr.position.z = -.25; E.add(pr); for (let i = 0; i < 6; i++) { const b = add(new T.BoxGeometry(.24, e.fan - .3, .05), m.dark, pr), a = i * Math.PI / 3; b.position.set(Math.sin(a) * (e.fan + .3) / 2, Math.cos(a) * (e.fan + .3) / 2, 0); b.rotation.set(0, .5, -a, 'ZYX'); } (P.fan ||= []).push(pr);
        if (!low) { const d = new T.Mesh(new T.CircleGeometry(e.fan, 40), new T.MeshBasicMaterial({ color: 0x30343a, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); d.position.z = -.25; E.add(d); (P.disc ||= []).push([d, pr]); }
        const pod = add(new T.SphereGeometry(1, 20, 12), m.eng); pod.scale.set(.62, .52, 2.5); pod.position.set(side * 1.35, -1.12, .7); continue;
      }
      const z = L > 5 ? L / 4.3 : 1;
      const nac = e.duct ? lathe([[r * .9, .28 * z], [r * .98, .6 * z], [r * 1.02, 1.3 * z], [r * 1.0, 3], [r * .8, 5], [r * .45, 7], [.02, 8.6]], m.fus0 ||= S({ color: liv.tail || liv.base, roughness: .3, metalness: .08 })) : lathe([[r * .9, .28 * z], [r * .97, .5 * z], [r * 1.02, .9 * z], [r * 1.04, 1.6 * z], [r * 1.0, 2.5 * z], [r * .88, 3.4 * z], [r * .78, L * .86]], m.eng); 
      lathe([[r * .97, .5 * z], [r * .92, .28 * z], [r * .88, .1 * z], [r * .83, .02], [r * .78, .08 * z], [r * .77, .4 * z]].reverse(), m.lip); lathe([[r * .77, .4 * z], [r * .78, 1.2 * z]].reverse().reverse(), S({ color: 0x3a3d40, roughness: .7, side: T.DoubleSide }));
      if (!e.duct) { lathe([[r * .78, L * .86], [r * .74, L * .8]], m.dark); lathe([[r * .6, L * .8], [r * .56, L * .95], [r * .42, L * 1.14]], m.hot); lathe([[r * .3, L * 1.05], [r * .2, L * 1.22], [.01, L * 1.36]], m.hot); }
      const bk = add(new T.CircleGeometry(r * .77, seg), m.dark, E); bk.position.z = e.duct ? 1.6 : L * .84; bk.material.side = T.DoubleSide;
      const fan = add(new T.CircleGeometry(r * .78, seg), m.fan, E); fan.position.z = z; fan.rotation.y = Math.PI; (P.fan ||= []).push(fan);
      if (!low) { const sp = add(new T.ConeGeometry(r * .25, .5, 20), m.dark, E); sp.rotation.x = -Math.PI / 2; sp.position.z = .78 * z; }
      if (e.duct) continue; if (e.rear) { const n = e.x - .9, q = add(new T.SphereGeometry(1, 16, 10), m.eng, E); q.scale.set(n / 2 + .25, .2, L * .36); q.position.set(-side * n / 2, 0, L * .5); continue; } // 동체 옆 받침대
      const w = at(wing, e.x), py = new B(), yb = r * .8, ww = .2, z0 = .9 * z, z1 = w[2] - e.s + w[3] * .75, yw = w[1] - e.y; const pts = [[z0 + .3, yb + .1], [z0 + 1.2 * z, yb + .42], [w[2] - e.s + .15, yw + .1], [z1, yw - .05], [L * .95, r * .45], [L * .7, r * .6]]; for (const k of [-1, 1]) pts.forEach(q => py.v(k * ww * (q === pts[0] || q === pts[3] ? .2 : 1), q[1], q[0])); const np = pts.length; for (let i = 1; i < np - 1; i++) { py.i.push(0, i, i + 1); py.i.push(np, np + i + 1, np + i); } for (let i = 0; i < np; i++) { const j = (i + 1) % np; py.i.push(i, np + i, j, j, np + i, np + j); } const pg = py.geo().toNonIndexed(); pg.computeVertexNormals(); const pm = m.wing.clone(); pm.side = T.DoubleSide; add(pg, pm, E);
      }
    }
    if (sh.bullet) { const [y, s, len, r] = sh.bullet, q = add(new T.SphereGeometry(1, 16, 12), m.wing); q.scale.set(r, r, len / 2); q.position.set(0, y, s + len / 2 - cg); }
    if (sh.nozzle) { const [r, y] = sh.nozzle, q = add(new T.CylinderGeometry(r * .82, r, .7, 24, 1, true), m.hot); q.material = m.hot; q.rotation.x = Math.PI / 2; q.position.set(0, y, sh.L - cg + .25); const b = add(new T.CircleGeometry(r * .95, 24), m.dark); b.position.set(0, y, sh.L - cg + .1); }
    // 수직꼬리 (세로 로프트)
    const vf = (sec, c0, c1, o = [0, 0, 0], ylim) => { const b = new B(), k = low ? 4 : 9, X = []; for (let i = 0; i <= k; i++) { const q = i / k; X.push(c0 + (c1 - c0) * (c0 < .05 ? q * q : q)); } const y0 = sh.fin[0][0], y1 = sh.fin[sh.fin.length - 1][0], s0 = sh.fin[0][1] - 3.4, s1 = sh.fin[sh.fin.length - 1][1] + sh.fin[sh.fin.length - 1][2]; for (const sd of [-1, 1]) { const f = b.p.length / 3; sec.forEach(s => X.forEach(q => b.v(sd * yt(q, s[3]) * s[2] - o[0], s[0] - o[1], s[1] + q * s[2] - cg - o[2], clamp((s[1] + q * s[2] - s0) / (s1 - s0), .004, .996) / 2 + (sd > 0 ? .5 : 0), (s[0] - y0) / (y1 - y0)))); const w = X.length; for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = f + i * w + j, c = a + w; sd > 0 ? b.i.push(a, c, a + 1, a + 1, c, c + 1) : b.i.push(a, a + 1, c, a + 1, c + 1, c); } } return b.geo(); };
    const mt2 = m.tail.clone(); mt2.side = T.DoubleSide; add(vf(sh.fin, 0, .7), mt2); add(vf(cut(sh.fin, sh.fin[0][0], sh.rud[0] + .01), .69, 1), mt2); add(vf(cut(sh.fin, sh.rud[1], sh.fin[sh.fin.length - 1][0]), .69, 1), mt2);
    if (sh.dorsal) { const d = sh.dorsal[0]; add(vf([[1.8, d, 6.5, .035], [2.02, d + 2.4, 5, .04], [3.6, d + 6.15, 2, .06]], 0, 1), mt2); }
    { const s = cut(sh.fin, ...sh.rud), a = s[0], e = s[s.length - 1], A = new T.Vector3(0, a[0], a[1] + a[2] * .7 - cg), E = new T.Vector3(0, e[0], e[1] + e[2] * .7 - cg), G = new T.Group(); G.position.copy(A); G.userData = { ax: E.sub(A).normalize(), home: A.clone() }; add(vf(s, .7, 1, A.toArray()), mt2, G); g.add(G); P.rud = G; }
    this.gear(o.t); if (!low) this.lights();
  }
  gear(t) {
    const m = this.mat, g = this.group, wr = this.sh.wheel, K = this.sh.k || 1, ax = t.gear.axles || 1, low = this.low, cyl = (r, h, mt, p, x, y, z, rz = 0, rx = 0) => { const q = new T.Mesh(new T.CylinderGeometry(r, r, h, low ? 10 : 20), mt); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); q.castShadow = !low; p.add(q); return q; };
    this.wheels = []; const mk = (x, y, z, top, w, r, gap, n = 1) => { const G = new T.Group(); G.position.set(x, top, z); g.add(G); const len = top - y - r; const S = new T.Group(); G.add(S); cyl(.13 * K, len, m.strut, S, 0, -len / 2, 0); cyl(.08, gap * 2, m.strut, S, 0, -len, 0, Math.PI / 2); if (!low) { const b = cyl(.06, len * .85, m.strut, S, x === 0 ? 0 : -Math.sign(x) * .45, -len * .42, x === 0 ? -.45 : 0, x === 0 ? 0 : -Math.sign(x) * .75, x === 0 ? .7 : 0); } if (n > 1) cyl(.11, (n - 1) * r * 2.15, m.strut, S, 0, -len, 0, 0, Math.PI / 2); for (let j = 0; j < n; j++) for (const k of [-1, 1]) { const W = new T.Group(); W.position.set(k * gap, -len, (j - (n - 1) / 2) * r * 2.15); if (j) cyl(.08, gap * 2, m.strut, S, 0, -len, W.position.z, 0, Math.PI / 2); S.add(W); S.add(W); cyl(r, w, m.dark, W, 0, 0, 0, Math.PI / 2); cyl(r * .52, w + .02, m.strut, W, 0, 0, 0, Math.PI / 2); this.wheels.push([W, r]); } G.userData = { S, x, len }; return G; };
    const G = t.gear; this.parts.gear = [mk(G.nose[0], G.nose[1], G.nose[2], -1.5 * K, .22 * K, wr * (K > 1 ? .75 : .62), .22 * K), mk(-G.main[0], G.main[1], G.main[2], -1.05 * K, .4 * Math.min(K, 1.2), wr, .42 * Math.max(K * .95, .6), ax), mk(G.main[0], G.main[1], G.main[2], -1.05 * K, .4 * Math.min(K, 1.2), wr, .42 * Math.max(K * .95, .6), ax)];
    if (G.fold) for (const k of [1, 2]) this.parts.gear[k].userData.fold = 1; // 날개 뒤 덮개 속으로 접힘
    if (G.body) for (const k of [-1, 1]) { const b = mk(k * G.body[0], G.main[1], G.main[2] + G.body[1], -1.5 * K, .4, wr, .5, G.body[2]); b.userData.ci = k < 0 ? 1 : 2; b.userData.fold = 1; this.parts.gear.push(b); }
  }
  lights() {
    const g = this.group, sh = this.sh, K = sh.k || 1, w = sh.wing[sh.wing.length - 1], [c, x] = canvas(64), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.75)'); q.addColorStop(.45, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); const mp = tex(c, false);
    const mk = (col, p, s) => { const k = new T.Sprite(new T.SpriteMaterial({ map: mp, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); k.position.set(...p); k.scale.setScalar(s); k.renderOrder = 60; g.add(k); return k; };
    const z = w[2] - sh.cg + .3, tail = sh.L - sh.cg + .2; this.li = { nav: [mk(0xff2010, [-w[0] - .7, w[1] + .15, z], 1.3), mk(0x20ff50, [w[0] + .7, w[1] + .15, z], 1.3), mk(0xffffff, [0, 1.35 * K, tail], 1)], strobe: [mk(0xffffff, [-w[0] - .7, w[1] + .2, z + .6], 5), mk(0xffffff, [w[0] + .7, w[1] + .2, z + .6], 5), mk(0xffffff, [0, 1.4 * K, tail + .1], 4)], bcn: [mk(0xff2a18, [0, 2.2 * K, -1], 2.8), mk(0xff2a18, [0, -2.25 * K, 0], 2.8)], land: [mk(0xfff4dd, [-2 * K, -1.05 * K, sh.wing[1][2] - sh.cg - .3], 3.4), mk(0xfff4dd, [2 * K, -1.05 * K, sh.wing[1][2] - sh.cg - .3], 3.4)] };
    this.spot = new T.SpotLight(0xfff2d8, 0, 420, .3, .7, 1.1); this.spot.position.set(0, -1, -8); this.spot.target.position.set(0, -9, -90); g.add(this.spot, this.spot.target);
  }
  ram(a, dt) { // 엔진이 모두 꺼지면 동체 밑에서 나와 바람으로 도는 발전기
    if (!this.rat) { const G = this.rat = new T.Group(), y = -(a.t.belly ? -a.t.belly : a.t.wide ? 2.95 : 2.05), k = a.t.wide ? 1.35 : 1, m = this.mat.dark || new T.MeshStandardMaterial({ color: 0x2a2d30, roughness: .6 }), w = new T.MeshStandardMaterial({ color: 0xb9bec1, roughness: .4, metalness: .5 }), add = (g, m, p) => { const q = new T.Mesh(g, m); q.castShadow = true; p.add(q); return q; };
      G.position.set((a.t.wide ? 1.5 : .95), y * .86, a.t.length * .1); const arm = add(new T.CylinderGeometry(.06 * k, .09 * k, 1.15 * k, 12), w, G); arm.position.y = -.5 * k; const hub = add(new T.CapsuleGeometry(.13 * k, .34 * k, 6, 14), w, G); hub.rotation.x = Math.PI / 2; hub.position.y = -1.08 * k; const b = this.ratB = new T.Group(); b.position.set(0, -1.08 * k, -.3 * k); G.add(b); add(new T.SphereGeometry(.12 * k, 14, 10), m, b); for (const s of [-1, 1]) { const q = add(new T.BoxGeometry(.13 * k, .5 * k, .025), m, b); q.position.y = s * .3 * k; q.rotation.y = s * .45; } this.group.add(G); }
    this.rat.visible = a.rat > .02; this.rat.rotation.x = (1 - a.rat) * 1.5; this.ratB.rotation.z += dt * Math.min(60, (a.tas || 0) * .5) * a.rat;
  }
  update(a, dt, o) { // a: Aircraft
    const P = this.parts, f = a.flapPos, F = a.t.flaps, i = Math.min(Math.floor(f), F.length - 2), deg = lerp(F[i].deg, F[i + 1].deg, f - i), Q = (G, an) => G.quaternion.setFromAxisAngle(G.userData.ax, an * D2R);
    P.flap.forEach(G => { Q(G, deg); const e = clamp(deg / 15, 0, 1); G.position.copy(G.userData.home); G.position.z += e * .55; G.position.y -= e * .12; });
    P.slat.forEach(G => { const e = clamp(f / 1.5, 0, 1); G.position.copy(G.userData.home); G.position.z -= e * .3; G.position.y -= e * .16; Q(G, -e * 14); });
    P.ail.forEach(G => Q(G, G.userData.side * -a.surf.ail * 20 * -1 * -1)); P.elv.forEach(G => Q(G, -a.surf.elev * 22)); Q(P.rud, a.surf.rud * 24);
    P.spl.forEach(G => { const rl = a.surf.ail * G.userData.side; Q(G, -Math.max(a.spoilerPos * (a.mainGround ? 55 : 32), !a.onGround && rl > .25 ? rl * 18 : 0)); });
    P.fan.forEach((q, i) => { const L = P.fan.length, v = a.en?.length === L ? a.en[L === 4 ? [1, 0, 2, 3][i] : L === 3 ? [0, 2, 1][i] : i] : a.n1[i < L / 2 ? 0 : 1]; q.rotation.z += dt * (v > .1 ? 6 + v * 26 : v * 20); });
    P.disc?.forEach(([d, p], k) => { d.material.opacity = clamp((a.n1[k] - .1) * .5, 0, .16); });
    const gp = a.gearPos; P.gear.forEach((G, k) => { G.visible = gp > .03; const u = G.userData; if (k === 0) { G.rotation.x = (1 - gp) * 1.55; u.S.rotation.y = -a.surf.steer; } else if (u.fold) G.rotation.x = (1 - gp) * 1.5; else G.rotation.z = Math.sign(u.x) * -(1 - gp) * 1.5; u.S.position.y = a.compress[u.ci || k]; });
    this.wheels.forEach(([W, r]) => W.rotation.x = -a.wheelSpin * .55 / r);
    if (a.rat > 0 || this.rat) this.ram(a, dt);
    const t = o.time, L = this.li, day = 1 - o.night, S = (l, s, v) => l.forEach(q => { q.visible = v; q.material.opacity = s; }); S(L.nav, lerp(.95, .5, day), true); const sf = t % 1.2; S(L.strobe, 1, o.strobe && (sf < .05 || (sf > .16 && sf < .21))); S(L.bcn, .9, (a.en ? !a.dead : a.engine[0] || a.engine[1]) && (t + .5) % 1.1 < .1); S(L.land, lerp(1, .75, day), o.land && gp > .5); this.spot.intensity = o.land && gp > .5 ? 900 * o.night : 0;
  }
  setLivery(l) { const n = liveryTextures(this.type, l, 4096); this.mat.fus.map.dispose(); this.mat.fus.map = n.f; this.mat.fus.metalness = l.metal ? .35 : .08; this.group.traverse(q => { if (q.material && q.material.map === this.tx.t) q.material.map = n.t; }); this.tx.t.dispose(); this.tx = n; this.mat.eng.color.set(l.engine || '#e8eaec'); this.mat.fus0?.color.set(l.tail || l.base); this.mat.wl.color.set(this.sh.wlGrey ? '#b4babf' : l.winglet || l.tail); }
  dispose() { this.group.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); this.tx.f.dispose(); this.tx.t.dispose(); }
}
// 주기 중인 항공기: 재질별로 병합해 드로우콜 최소화
const cache = new Map();
export function parkedAircraft(type, t, livId) {
  if (!LIVERIES.some(l => l.id === livId)) livId = 'white'; // korea 묶음을 받기 전
  const k = type + livId; if (!cache.has(k)) {
    const M = new AircraftModel(type, LIVERIES.find(l => l.id === livId), { low: true, t }), by = new Map(); M.group.updateMatrixWorld(true);
    M.group.traverse(q => { if (!q.isMesh) return; const tm = q.material.map && q.material.map !== M.mat.fan.map ? q.material : null, key = tm ? tm.map.uuid : 'c'; if (!by.has(key)) by.set(key, { mat: tm, g: [], N: 0 }); const o = by.get(key), g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); g.applyMatrix4(q.matrixWorld); o.g.push([g.attributes, q.material === M.mat.fan ? new T.Color('#3a3d41') : q.material.color]); o.N += g.attributes.position.count; });
    cache.set(k, [...by.values()].map(o => { const g = new T.BufferGeometry(), A = { position: 3, normal: 3, uv: 2, ...(o.mat ? {} : { color: 3 }) }; for (const k in A) { const a = new Float32Array(o.N * A[k]); let i = 0; for (const [s, c] of o.g) if (k === 'color') for (let e = 0; e < s.position.count; e++) { a[i++] = c.r; a[i++] = c.g; a[i++] = c.b; } else { a.set(s[k].array, i); i += s[k].array.length; } const b = new T.BufferAttribute(a, A[k]); if (LEAN) b.onUpload(function () { this.array = null; }); g.setAttribute(k, b); } g.computeBoundingSphere(); return [g, o.mat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .2, side: T.DoubleSide })]; }));
  }
  const G = new T.Group(); cache.get(k).forEach(([g, m]) => G.add(new T.Mesh(g, m))); return G;
}
