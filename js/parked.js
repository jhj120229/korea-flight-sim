// 공항별 주기 항공기: 실제 취항 항공사와 주간 출발 횟수 비율
// 인천 외 공항: 한국공항공사 운항스케줄 2026-12-25 기준 (국내선 + 국제선, 국적 항공사만)
// 인천: 항공사별 통계가 없어 취항 여부·터미널 배치는 실제, 비율은 근사. t1에는 탑승동 포함
export const SERVICE = {
  RKSI: { t2: { KE: 60, LJ: 14, BX: 5, RS: 5 }, t1: { '7C': 14, TW: 12, ZE: 7, YP: 6, WE: 3 } },
  RKSS: { KE: 416, '7C': 177, ZE: 155, TW: 118, BX: 99, LJ: 86, RS: 28, XU: 28, WE: 7 },
  RKPC: { KE: 444, TW: 254, '7C': 249, LJ: 227, ZE: 180, BX: 121, RS: 28, WE: 18, RF: 14 },
  RKPK: { BX: 311, KE: 185, LJ: 163, '7C': 158, ZE: 93, TW: 76 },
  RKTN: { TW: 112, KE: 35, LJ: 28, '7C': 14 },
  RKTU: { RF: 157, TW: 71, KE: 56, ZE: 41, LJ: 36, '7C': 14 },
  RKJJ: { KE: 64, TW: 28, '7C': 14, LJ: 14 },
  RKJY: { KE: 35, LJ: 14 },
  RKPU: { KE: 21, BX: 14, LJ: 7 },
  RKPS: { XU: 28, LJ: 14, KE: 5 },
  RKTH: { LJ: 14 }, RKJK: { LJ: 14 }, RKNW: { LJ: 14 },
  RKNY: { WE: 16 },
  RKJB: {}, // 무안: 운항 중단 중 (2026년 동계 정기편 없음)
  ZKPY: { JS: 1 }, ZKWS: { JS: 1 }, // 고려항공 본거지는 평양. 원산은 부정기
};
// 운항이 적은 공항은 한꺼번에 서 있는 대수도 제한한다
export const LIMIT = { RKJJ: 4, RKJY: 2, RKPU: 2, RKPS: 2, RKTH: 1, RKJK: 1, RKNW: 1, RKNY: 2, RKJB: 0, ZKPY: 9, ZKWS: 1 };
// 항공사별 [기종, 도색, 비중]. s: 어디서나, m: 대형기도 다니는 주요 국내 공항, l: 인천
const FLEET = {
  JS: { s: [['tu20', 'kor', 3], ['an14', 'kor', 2], ['il62', 'kor', 2], ['tu15', 'kor', 1]] },
  KE: { s: [['a223', 'kalc', 3], ['b739', 'kalc', 2], ['b38m', 'kalc', 2], ['a21n', 'kal', 2], ['a321', 'aar', 3], ['a320', 'aar', 1]], m: [['a333', 'kalc', 2], ['a333', 'aar', 1]],
    l: [['b77w', 'kalc', 4], ['b789', 'kal', 2], ['b78x', 'kal', 2], ['a333', 'kalc', 3], ['a359', 'aar', 3], ['a388', 'kalc', 1], ['b748', 'kalc', 1], ['a21n', 'kal', 2], ['a321', 'aar', 2], ['b38m', 'kalc', 1]] },
  LJ: { s: [['b738', 'jna', 4], ['b38m', 'jna', 1], ['b739', 'jna', 1]], l: [['b738', 'jna', 4], ['b38m', 'jna', 1], ['b772', 'jna', 1]] },
  '7C': { s: [['b738', 'jja', 4], ['b38m', 'jja', 1]] },
  TW: { s: [['b738', 'twb', 3], ['b738', 'tri', 2], ['b38m', 'tri', 1]], m: [['a333', 'tri', 1]], l: [['b738', 'twb', 2], ['b38m', 'tri', 1], ['a333', 'tri', 2], ['a332', 'twb', 1], ['b77w', 'twb', 1]] },
  ZE: { s: [['b738', 'esr', 2], ['b38m', 'esrn', 2]] },
  BX: { s: [['a321', 'abl', 3], ['a21n', 'abl', 2], ['a320', 'abl', 1]] },
  RS: { s: [['a321', 'asv', 1]] }, RF: { s: [['a320', 'eok', 1]] }, XU: { s: [['at76', 'xum', 1]] }, YP: { s: [['b789', 'apz', 1]] },
  WE: { s: [['a320', 'pta', 1]], l: [['a332', 'pta', 2], ['a320', 'pta', 1]] },
};
const WIDE_OK = ['RKSS', 'RKPC']; // 국내선에 대형기가 다니는 공항
function draw(L, r) { let n = r() * L.reduce((a, q) => a + q[2], 0); return L.find(q => (n -= q[2]) < 0) || L[0]; }
// 공항 p에 세울 [기종, 도색]을 고르는 함수. 이미 세운 수에 따라 비율에 맞춰 항공사를 돌아가며 뽑는다
export function parkingPlan(p, r) {
  const S = SERVICE[p.id] || {}, cnt = {}, T = S.t2 && [['t2', '제2여객터미널'], ['t1', '제1여객터미널'], ['t1', '탑승동']].map(([k, n]) => [k, p.terminals.find(t => t.n?.includes(n))]).filter(q => q[1]);
  return s => {
    let W = S; if (T) { let m = 1e9, g; for (const [k, t] of T) for (const v of t.p) { const d = Math.hypot(v[0] - s[0], v[1] - s[1]); if (d < m) { m = d; g = k; } } W = S[g]; }
    let al, b = 0; for (const k in W) { const v = W[k] / (2 * (cnt[k] || 0) + 1); if (v > b) { b = v; al = k; } } if (!al) return null;
    const F = FLEET[al], L = p.id === 'RKSI' ? F.l || F.s : WIDE_OK.includes(p.id) && F.m ? F.s.concat(F.m) : F.s;
    return { al, opts: [draw(L, r), draw(F.s, r)], ok: () => { cnt[al] = (cnt[al] || 0) + 1; } }; // 큰 기종이 안 들어가면 두 번째 후보
  };
}
