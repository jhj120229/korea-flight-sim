// 실제 항로(국토교통부 AIP ENR 3.3 지역항법 항로)를 따라 가는 가장 짧은 길을 찾는다. 자료: data/airways.json
import { NM, R2D, norm180 } from './geo.js?v=2c6685c3';
import { json } from './get.js?v=2c6685c3';
const P = new Map(); let E = new Map();
export async function loadAirways() {
  const d = await json('data/airways.json'); for (const n in d.p) P.set(n, { n, x: d.p[n][0], y: d.p[n][1] });
  const add = (a, b, w) => { if (!E.has(a)) E.set(a, []); E.get(a).push([b, w]); };
  for (const [w, p, dir] of d.w) for (let i = 1; i < p.length; i++) { const k = +dir[i - 1]; if (k & 1) add(p[i - 1], p[i], w); if (k & 2) add(p[i], p[i - 1], w); } // 1 순방향, 2 역방향, 3 양방향
}
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), brg = (a, b) => Math.atan2(b.x - a.x, b.y - a.y) * R2D;
const turn = (a, b, c) => Math.max(0, Math.abs(norm180(brg(b, c) - brg(a, b))) - 50) * 350; // 급하게 꺾일수록 손해
const len = (f, L) => { let s = 0; for (const w of L) { s += D(f, w); f = w; } return s; };
export function findAirway(from, dest, arr) {
  const da = arr(from), direct = len(from, da); if (!P.size || D(from, dest) < 60 * NM) return []; // 가까우면 곧바로 간다
  const Q = [], best = new Map(), done = new Set(), put = (k, n, prev, w, c) => { if (c < (best.get(k)?.c ?? 1e12)) { best.set(k, { k, n, prev, w, c }); Q.push(best.get(k)); } };
  for (const p of P.values()) { const d = D(from, p); if (d < 70 * NM && E.has(p.n)) put('>' + p.n, p, null, '', d * 1.25 + turn({ x: from.x * 2 - dest.x, y: from.y * 2 - dest.y }, from, p) * .3); }
  let end = null, ec = 1e12;
  while (Q.length) {
    let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i].c < Q[m].c) m = i; const s = Q.splice(m, 1)[0]; if (done.has(s.k) || best.get(s.k) !== s) continue; done.add(s.k); if (s.c >= ec) break;
    const pr = s.prev ? s.prev.n : from;
    if (s.prev) { const A = arr(s.n), L = len(s.n, A), c = s.c + D(s.n, A[0]) * 1.25 + (L - D(s.n, A[0])) + turn(pr, s.n, A[0]); if (D(s.n, dest) < 90 * NM && c < ec) { ec = c; end = s; } }
    for (const [b, w] of E.get(s.n.n) || []) { const q = P.get(b); put(s.n.n + '>' + b, q, s, w, s.c + D(s.n, q) + turn(pr, s.n, q)); }
  }
  if (!end) return []; const R = []; for (let s = end; s; s = s.prev) R.unshift({ n: s.n.n, x: s.n.x, y: s.n.y, awy: s.w || '직행' });
  const L = len(from, R) + len(R[R.length - 1], arr(R[R.length - 1])); return L > direct * 1.45 + 40000 ? [] : R; // 항로가 너무 돌아가면 직선으로
}
export const awyText = R => { const L = R.filter(w => w.awy); if (!L.length) return ''; let s = L[0].n, k = ''; for (let i = 1; i < L.length; i++) { if (L[i].awy !== k) { k = L[i].awy; s += ' ' + k; } if (i === L.length - 1 || L[i + 1].awy !== k) s += ' ' + L[i].n; } return s; };
