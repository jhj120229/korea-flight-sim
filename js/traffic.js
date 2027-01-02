// 함께 비행할 때 지상에서 서로 겹치지 않게 하는 규칙: 빈 주기장 고르기, 앞 비행기 뒤에 줄 서기, 교차로 양보
// 좌표는 모두 월드 m (x 동, y 북). 상대는 net.traffic()이 돌려주는 { id, n, x, y, h, vx, vy, gs, sp, len, kind, wait, claim, path }
// kind: 't' 자동 택싱 중, 'q' 견인 대기, 'p' 견인 중, '' 그 밖. wait: 기다리고 있는 상대의 번호. claim: 맡아 둔 주기장에 섰을 때의 기체 중심
import { clamp, D2R } from './geo.js?v=08d9b54b';
const H = Math.hypot;
const near = (a, b, x, y) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [H(a[0] + dx * t - x, a[1] + dy * t - y), t]; };
const toLine = (L, x, y) => { let m = 1e9; for (let i = 1; i < L.length; i++) m = Math.min(m, near(L[i - 1], L[i], x, y)[0]); return m; };
// ---------- 주기장 ----------
// 주기장 s(공항 좌표)에 기종 t를 세웠을 때의 기체 중심
export const center = (p, s, t) => [p.x + s[0] + Math.sin(s[2] * D2R) * t.gear.nose[2], p.y + s[1] + Math.cos(s[2] * D2R) * t.gear.nose[2]];
// 다른 사람이 서 있거나 맡아 둔 자리와 날개가 닿지 않는지
export const vacant = (c, sp, men, m = 6) => !men.some(q => { const d = (sp + q.sp) / 2 + m; return H(q.x - c[0], q.y - c[1]) < d || q.claim && H(q.claim[0] - c[0], q.claim[1] - c[1]) < d; });
// ---------- 길 ----------
function rest(P, x, y, lim) { let m = 1e9, k = 1, t = 0; for (let i = 1; i < P.length; i++) { const q = near(P[i - 1], P[i], x, y); if (q[0] < m - .01) { m = q[0]; k = i; t = q[1]; } } const a = P[k - 1], b = P[k], o = [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]]; let L = 0; for (let i = k; i < P.length && L < lim; i++) { const l = o[o.length - 1]; L += H(P[i][0] - l[0], P[i][1] - l[1]); o.push(P[i]); } return o; } // 지나온 부분을 뺀 남은 길
export function dense(P, lim, st = 5) { const o = [[P[0][0], P[0][1], 0]]; let L = 0; for (let i = 1; i < P.length && L < lim; i++) { const a = P[i - 1], b = P[i], d = H(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / st)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, L + d * k / n]); L += d; } return o; }
export const crosses = (P, x, y, r) => toLine(P, x, y) < r;
const entry = (D, L, c) => { for (const q of D) if (toLine(L, q[0], q[1]) < c) return q[2]; return 1e9; }; // 길 D를 따라가다 길 L과 c보다 가까워지는 곳까지의 거리
export function thin(P, e = 1.5) { // 보내기 좋게 점을 줄인다
  if (P.length < 3) return P.map(q => [q[0], q[1]]); const a = P[0], b = P[P.length - 1]; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const d = near(a, b, P[i][0], P[i][1])[0]; if (d > m) { m = d; k = i; } } return m < e ? [[a[0], a[1]], [b[0], b[1]]] : [...thin(P.slice(0, k + 1), e).slice(0, -1), ...thin(P.slice(k), e)];
}
function body(p) { const s = Math.sin(p.h), c = Math.cos(p.h), o = []; for (let f = -.53; f <= .48; f += .125) o.push([p.x + s * p.len * f, p.y + c * p.len * f]); for (const w of [-.48, -.25, .25, .48]) o.push([p.x + c * p.sp * w - s * p.len * .08, p.y - s * p.sp * w - c * p.len * .08]); return o; }
// 앞이 막힌 곳까지 gap m 남았고 앞 비행기가 v로 멀어질 때 내도 되는 속도
export const pace = (gap, v) => gap > 0 ? Math.sqrt(v * v + .7 * gap) : Math.max(0, v * (1 + gap / 6));
// ---------- 양보 ----------
// me: { id, kind, P: 앞으로 갈 길(지금 자리부터), hs: 날개폭의 절반, gs, skip: Map(견인 계획이 이미 피한 상대 → 자리) }, M: 이어지는 기억
// 돌려주는 값: { gap, v, car: 유도차가 갈 수 있는 거리, id, n } 또는 null
export function yieldTo(me, men, M, dt) {
  if (me.P.length < 2) { M.id = M.wait = M.t = 0; return null; } // 길 끝에 다 왔다
  const D = dense(me.P, 260), C = me.hs * .95 + 4, G = Math.max(8, 30 - C); let best = null, seen = false;
  const dir = i => { const a = D[Math.max(0, Math.min(D.length - 2, i))], b = D[Math.max(1, Math.min(D.length - 1, i + 1))], l = H(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const put = (p, s, v, car, on) => { const gap = s - G, u = pace(gap, v); if (M.pass === p.id) { seen = true; return; } if (!best || u < best.u) best = { u, gap, v, id: p.id, n: p.n, p, on, car: Math.min(car, best?.car ?? 1e9) }; else best.car = Math.min(best.car, car); };
  if (D.length > 1) for (const p of men) {
    if (H(p.x - D[0][0], p.y - D[0][1]) > 700) continue; const still = me.skip?.get(p.id), old = still && p.kind !== 't' && H(p.x - still[0], p.y - still[1]) < 3;
    if (!old) { // 앞에 있는 기체
      const B = body(p); if (!p.path && p.gs > 1) for (const t of [2, 4]) B.push([p.x + p.vx * t, p.y + p.vy * t]); // 직접 모는 비행기는 가던 쪽으로 조금 앞을 내다본다
      out: for (let i = 0; i < D.length; i++) { const u = dir(i); for (const q of B) { const x = q[0] - D[i][0], y = q[1] - D[i][1]; if (x * x + y * y < C * C && x * u[0] + y * u[1] > 0) { put(p, D[i][2], Math.max(0, p.vx * u[0] + p.vy * u[1]), D[i][2] + C - 9, Math.sin(p.h) * u[0] + Math.cos(p.h) * u[1]); break out; } } }
    }
    if (!p.path || p.kind === 'q' && me.kind !== 'q') continue; const L = rest(p.path, p.x, p.y, 350), c = (me.hs + p.sp / 2) * .9 + 3, ea = entry(D, L, c); if (ea > 1e8) continue; // 앞으로 갈 길이 만난다
    let go; if (me.kind === 'q') go = p.kind === 'q' ? me.id < p.id : p.wait === me.id; // 견인은 지나가는 비행기를 먼저 보낸다
    else if (p.wait === me.id) go = true; else { const eb = entry(dense(L, 350), me.P, c); go = eb > 1e8 || (M.id === p.id && M.go === false ? ea < eb - 30 : Math.abs(ea - eb) < 15 ? me.id < p.id : ea < eb); }
    if (!go) { const i = D.findIndex(q => q[2] >= ea), u = dir(i); put(p, me.kind === 'q' ? 0 : ea, me.kind === 'q' ? 0 : Math.max(0, p.vx * u[0] + p.vy * u[1]), ea + 14, 0); if (best?.id === p.id) best.yield = true; }
  }
  M.go = best?.yield ? false : undefined; M.t = best && best.id === M.id && me.gs < .4 && best.u < 1 ? (M.t || 0) + dt : 0; M.id = best?.id || 0; M.wait = best && best.u < 1 && me.gs < 1 ? best.id : 0;
  if (M.pass) { M.free = seen ? 0 : (M.free || 0) + dt; if (M.free > 2) M.pass = 0; }
  // 서로 기다리는 고리가 생기면 번호가 가장 앞선 사람부터 간다. 외길에서 마주 섰는데 상대가 움직이지 않으면 지나간다
  if (M.wait && M.t > 1.5) { const by = new Map(men.map(p => [p.id, p])); let k = M.wait, low = me.id, n = 0; while (k && k !== me.id && n++ < 9) { low = Math.min(low, k); k = by.get(k)?.wait || 0; } if (k === me.id && low === me.id || best.on < -.5 && M.t > 20 && best.p.gs < .3 && !best.p.wait) { M.pass = M.wait; M.free = 0; M.wait = 0; M.t = 0; } }
  return best;
}
