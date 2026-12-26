// 구면 횡메르카토르 투영 (중앙 경선 127.5E, 원점 위도 36N). x=동, y=북 (m)
export const R = 6371000, D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const KT = 0.514444, FT = 0.3048, NM = 1852;
const la0 = 36 * D2R, lo0 = 127.5 * D2R;
export function project(lat, lon) {
  const p = lat * D2R, l = lon * D2R - lo0;
  return { x: R * Math.atanh(Math.cos(p) * Math.sin(l)), y: R * (Math.atan2(Math.tan(p), Math.cos(l)) - la0) };
}
export function unproject(x, y) {
  const D = y / R + la0, u = x / R;
  return { lat: Math.asin(Math.sin(D) / Math.cosh(u)) * R2D, lon: (lo0 + Math.atan2(Math.sinh(u), Math.cos(D))) * R2D };
}
export const MAGVAR = 8.7; // 서편차: 자방위 = 진방위 + 8.7
export const norm360 = a => ((a % 360) + 360) % 360;
export const norm180 = a => { a = norm360(a); return a > 180 ? a - 360 : a; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function atmosphere(h) { // ISA
  h = clamp(h, -100, 20000);
  let T, p;
  if (h < 11000) { T = 288.15 - 0.0065 * h; p = 101325 * Math.pow(T / 288.15, 5.2561); }
  else { T = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); }
  const rho = p / (287.05 * T);
  return { rho, sigma: rho / 1.225, a: Math.sqrt(1.4 * 287.05 * T) };
}
export function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 아이폰·아이패드: 메모리를 많이 쓰면 앱이 닫혀, 화면에 올린 그림의 원본을 바로 버리는 식으로 아낀다
export const LEAN = !!globalThis.AppIOS || /iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent || '') || /Mac/.test(globalThis.navigator?.platform || '') && navigator.maxTouchPoints > 1;
