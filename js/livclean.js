// 사용자가 만든 도색의 형식 검사. 게임과 도색 서버(relay-cloud/src)가 같은 파일을 쓴다
// 꾸미기 art의 한 획: [0, 면, 부분, 색, 반지름cm, 부드러움, [a,b,a,b…]]  글자: [1, 면, 부분, 색, 크기cm, 글꼴, 기울기, a, b, 글자]
// 면 0 양쪽, 1 왼쪽, 2 오른쪽. 부분 0 동체(a 앞뒤 0~10000, b 위아래 0~1000), 1 수직꼬리(a 앞뒤, b 아래위 0~1000)
export const LOGOS = { none: '없음', star: '별', wave: '물결', stripes: '사선 줄무늬', dot: '원형' };
export const MAX_ART = 300, MAX_PTS = 6000, MAX_LIV = 48000;
export const text = (v, n) => String(v ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, n);
const hex = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d, int = (v, a, b) => Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v))) : a;
export function cleanArt(A) {
  const o = []; let n = 0; if (!Array.isArray(A)) return o;
  for (const q of A) {
    if (o.length >= MAX_ART) break; if (!Array.isArray(q)) continue; const h = [q[0] === 1 ? 1 : 0, int(q[1], 0, 2), int(q[2], 0, 1), hex(q[3], '#000000')], A1 = h[2] ? [-1500, 2500] : [-300, 10300], B1 = h[2] ? [-500, 1500] : [0, 1000];
    if (h[0]) { const s = text(q[9], 24); if (s) o.push([...h, int(q[4], 10, 900), int(q[5], 0, 3), int(q[6], -180, 180), int(q[7], ...A1), int(q[8], ...B1), s]); continue; }
    if (!Array.isArray(q[6])) continue; const P = []; for (let i = 0; i + 1 < q[6].length && n < MAX_PTS; i += 2, n++) P.push(int(q[6][i], ...A1), int(q[6][i + 1], ...B1)); if (P.length) o.push([...h, int(q[4], 2, 400), int(q[5], 0, 1), P]);
  }
  return o;
}
// 믿을 수 없는 값을 받아 아는 항목만 남긴다
export function cleanLiv(c) {
  c = c && typeof c === 'object' ? c : {}; const base = hex(c.base, '#ffffff'), tail = hex(c.tail, '#0f6b5c');
  return { base, belly: hex(c.belly, '#e7ebee'), tail, tc: hex(c.tc, '#0f6b5c'), engine: hex(c.engine, tail), lc: hex(c.lc, '#ffffff'), logo: Object.hasOwn(LOGOS, c.logo) ? c.logo : 'none', title: text(c.title, 14), aft: !!c.aft, art: cleanArt(c.art) };
}
