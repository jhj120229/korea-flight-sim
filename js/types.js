// 기종 제원 (공개 제원을 바탕으로 한 근사값, SI 단위)
export const TYPES = {
  b738: {
    id: 'b738', name: '보잉 737-800', short: 'B737-800', engine: 'CFM56-7B',
    length: 39.5, span: 35.8, S: 124.6, AR: 9.45, oew: 41400, mtow: 79000, maxPayload: 20500, maxFuel: 20800, mlw: 66300,
    thrust: 117000, Ixx: 1.25e6, Iyy: 3.2e6, Izz: 4.2e6,
    CLa: 5.3, CL0: 0.23, CD0: 0.0205, vmo: 340, mmo: 0.82,
    flaps: [
      { n: 'UP', dCL: 0, max: 1.42, dCD: 0, deg: 0, vfe: 340 }, { n: '1', dCL: 0.15, max: 1.8, dCD: 0.006, deg: 3, vfe: 250 },
      { n: '5', dCL: 0.36, max: 2.05, dCD: 0.014, deg: 9, vfe: 250 }, { n: '15', dCL: 0.58, max: 2.3, dCD: 0.03, deg: 18, vfe: 200 },
      { n: '30', dCL: 0.86, max: 2.62, dCD: 0.06, deg: 32, vfe: 175 }, { n: '40', dCL: 1.0, max: 2.75, dCD: 0.085, deg: 40, vfe: 162 }],
    toFlap: 2, ldFlap: 4,
    gear: { main: [2.86, -3.35, 0.95], nose: [0, -3.35, -14.65] }, // CG 기준 접지점 (우, 상, 후)
    tail: [0, -0.35, 16.5], eye: [-0.5, 0.95, -15.9],
  },
  a21n: {
    id: 'a21n', name: '에어버스 A321neo', short: 'A321neo', engine: 'LEAP-1A / PW1100G',
    length: 44.5, span: 35.8, S: 128, AR: 10, oew: 50100, mtow: 97000, maxPayload: 25500, maxFuel: 23700, mlw: 79200,
    thrust: 143000, Ixx: 1.6e6, Iyy: 4.9e6, Izz: 6.1e6,
    CLa: 5.4, CL0: 0.25, CD0: 0.0205, vmo: 350, mmo: 0.82,
    flaps: [
      { n: '0', dCL: 0, max: 1.45, dCD: 0, deg: 0, vfe: 350 }, { n: '1', dCL: 0.2, max: 1.9, dCD: 0.008, deg: 8, vfe: 243 },
      { n: '2', dCL: 0.48, max: 2.25, dCD: 0.024, deg: 17, vfe: 215 }, { n: '3', dCL: 0.72, max: 2.5, dCD: 0.042, deg: 24, vfe: 195 },
      { n: 'FULL', dCL: 0.98, max: 2.8, dCD: 0.075, deg: 35, vfe: 186 }],
    toFlap: 2, ldFlap: 4,
    gear: { main: [3.8, -3.75, 0.95], nose: [0, -3.75, -15.95] },
    tail: [0, -0.6, 18.6], eye: [-0.5, 0.8, -17.6],
  },
};
// 새 기종: 기본형에서 달라지는 값만 적고, 관성은 크기와 무게에 비례해 계산
const F = (names, max, vfe, deg = [0, 5, 15, 22, 32]) => names.map((n, i) => ({ n, max: max[i], vfe: vfe[i], deg: deg[i], dCL: [0, .2, .46, .7, .95][i], dCD: [0, .008, .022, .04, .07][i] }));
function add(id, base, o) { const b = TYPES[base], t = { ...b, ...o, id }, m = t.mtow / 79000, L = t.length / 39.5, W = t.span / 35.8; t.Ixx = 1.25e6 * m * W * W; t.Iyy = 3.2e6 * m * L * L; t.Izz = 4.2e6 * m * (L * L + W * W) / 2; TYPES[id] = t; }
add('b38m', 'b738', { name: '보잉 737-8', short: 'B737-8', engine: 'LEAP-1B', length: 39.5, span: 35.9, S: 127, AR: 10.1, oew: 45070, mtow: 82190, mlw: 69300, thrust: 125000, CD0: .0198 });
add('a320', 'a21n', { name: '에어버스 A320', short: 'A320', engine: 'CFM56-5B / V2500', length: 37.6, span: 35.8, S: 122.6, oew: 42600, mtow: 77000, maxPayload: 19900, maxFuel: 18700, mlw: 66000, thrust: 118000, gear: { main: [3.8, -3.75, .95], nose: [0, -3.75, -11.7] }, tail: [0, -.6, 15.2], eye: [-.5, .8, -13.35] });
add('a321', 'a21n', { name: '에어버스 A321-200', short: 'A321-200', engine: 'CFM56-5B / V2500', S: 122.6, AR: 9.5, oew: 48500, mtow: 93500, maxPayload: 25300, maxFuel: 18600, mlw: 77800, thrust: 142000 });
add('a333', 'a21n', { name: '에어버스 A330-300', short: 'A330-300', engine: 'PW4000 / Trent 700', wide: 1, length: 63.7, span: 60.3, S: 361.6, AR: 10.06, oew: 124500, mtow: 233000, maxPayload: 45600, maxFuel: 76500, mlw: 187000, thrust: 310000, CD0: .0185, vmo: 330, mmo: .86, mcr: .81,
  flaps: F(['0', '1', '2', '3', 'FULL'], [1.45, 1.8, 2.15, 2.4, 2.65], [330, 240, 196, 186, 180]), gear: { main: [5.34, -4.9, 1.5], nose: [0, -4.9, -23.9], axles: 2 }, tail: [0, -1.5, 19.8], eye: [-.53, 1.15, -26.1], engB: [9.4, -4.3, -4] });
add('a359', 'a333', { name: '에어버스 A350-900', short: 'A350-900', engine: 'Trent XWB', length: 66.8, span: 64.8, S: 442, AR: 9.49, oew: 142400, mtow: 280000, maxPayload: 53300, maxFuel: 110500, mlw: 207000, thrust: 374000, CD0: .0165, vmo: 340, mmo: .89, mcr: .84,
  flaps: F(['0', '1', '2', '3', 'FULL'], [1.45, 1.8, 2.1, 2.35, 2.55], [340, 255, 212, 195, 186]), gear: { main: [5.3, -5.05, 1.6], nose: [0, -5.05, -27.1], axles: 2 }, tail: [0, -1.5, 20.9], eye: [-.53, 1.2, -28.2], engB: [10.5, -4.45, -4] });
add('b789', 'a333', { name: '보잉 787-9', short: 'B787-9', engine: 'GEnx-1B / Trent 1000', length: 62.8, span: 60.1, S: 377, AR: 9.59, oew: 128850, mtow: 254000, maxPayload: 52500, maxFuel: 101400, mlw: 193000, thrust: 320000, CD0: .0165, vmo: 350, mmo: .9, mcr: .84,
  flaps: F(['UP', '1', '5', '20', '30'], [1.45, 1.75, 2.1, 2.4, 2.6], [350, 260, 235, 210, 180], [0, 3, 10, 20, 30]), gear: { main: [4.9, -4.8, 1.5], nose: [0, -4.8, -24.3], axles: 2 }, tail: [0, -1.4, 21.2], eye: [-.53, 1.25, -25.6], engB: [9.9, -4.25, -4] });
add('b77w', 'a333', { name: '보잉 777-300ER', short: 'B777-300ER', engine: 'GE90-115B', length: 73.9, span: 64.8, S: 436.8, AR: 9.61, oew: 167800, mtow: 351500, maxPayload: 69800, maxFuel: 145500, mlw: 251300, thrust: 513000, CD0: .0175, vmo: 330, mmo: .89, mcr: .84,
  flaps: F(['UP', '1', '5', '20', '30'], [1.45, 1.75, 2.1, 2.45, 2.7], [330, 265, 245, 225, 180], [0, 3, 10, 20, 30]), gear: { main: [5.49, -5.35, 1.7], nose: [0, -5.35, -29.5], axles: 3 }, tail: [0, -1.6, 25.6], eye: [-.53, 1.25, -31.4], engB: [9.8, -4.95, -5] });
add('at76', 'b738', { name: 'ATR 72-600', short: 'ATR 72-600', engine: 'PW127M', prop: 1, power: 1.95e6, length: 27.2, span: 27.05, S: 61, AR: 12, oew: 13500, mtow: 23000, maxPayload: 7500, maxFuel: 5000, mlw: 22350, thrust: 36000, CD0: .027, vmo: 250, mmo: .55, mcr: .5, vclb: 185, vap: 225, ceil: 20000,
  flaps: [{ n: '0', dCL: 0, max: 1.6, dCD: 0, deg: 0, vfe: 250 }, { n: '15', dCL: .45, max: 2.35, dCD: .02, deg: 15, vfe: 185 }, { n: '30', dCL: .9, max: 2.85, dCD: .06, deg: 30, vfe: 150 }], toFlap: 1, ldFlap: 2,
  gear: { main: [2.05, -2.15, .6], nose: [0, -2.15, -10.17] }, tail: [0, -.35, 10.6], eye: [-.42, .55, -9.7], engB: [4.05, -.9, -3.4] });
const G = (x, y, z, wb, axles, body) => ({ main: [x, y, z], nose: [0, y, z - wb], axles, body }); // 주륜 좌우, 높이, 앞뒤, 축간거리, 차축 수, 동체 바퀴 [좌우, 뒤로, 차축]
add('b739', 'b738', { name: '보잉 737-900', short: 'B737-900', length: 42.1, oew: 42900, mtow: 79000, maxPayload: 20900, gear: { main: [2.86, -3.35, .95], nose: [0, -3.35, -16.2] }, tail: [0, -.35, 17.6], eye: [-.5, .95, -17.4] });
add('b78x', 'b789', { name: '보잉 787-10', short: 'B787-10', length: 68.3, oew: 135500, mtow: 254000, maxPayload: 57300, mlw: 201800, thrust: 340000, gear: G(4.9, -4.8, 1.5, 28.9, 2), tail: [0, -1.4, 22.6], eye: [-.53, 1.25, -28.6] });
add('b772', 'b77w', { name: '보잉 777-200ER', short: 'B777-200ER', engine: 'PW4090', length: 63.7, span: 60.9, S: 427.8, AR: 8.7, oew: 138100, mtow: 297500, maxPayload: 58900, maxFuel: 137500, mlw: 213200, thrust: 400000, gear: G(5.49, -5.3, 1.6, 25.9, 3), tail: [0, -1.5, 21.6], eye: [-.53, 1.25, -26.1], engB: [9.8, -4.85, -5] });
add('b773', 'b77w', { name: '보잉 777-300', short: 'B777-300', engine: 'PW4098', span: 60.9, S: 427.8, AR: 8.7, oew: 160500, mtow: 299400, maxPayload: 64000, maxFuel: 137500, mlw: 237700, thrust: 436000, gear: G(5.49, -5.35, 1.7, 31.2, 3) });
add('b748', 'b77w', { name: '보잉 747-8', short: 'B747-8', engine: 'GEnx-2B', engs: 4, length: 76.3, span: 68.4, S: 554, AR: 8.45, oew: 220100, mtow: 447700, maxPayload: 76000, maxFuel: 191000, mlw: 312000, thrust: 296000, CD0: .0185, vmo: 350, mmo: .9, mcr: .85,
  flaps: F(['UP', '1', '10', '20', '30'], [1.45, 1.75, 2.1, 2.35, 2.55], [350, 285, 243, 233, 205], [0, 3, 12, 20, 30]), gear: G(5.5, -5.35, 1.5, 29.7, 2, [1.95, 3.1, 2]), tail: [0, -1.6, 25], eye: [-.53, 3.45, -31.5], engB: [11.7, -4.4, -6] });
add('a223', 'a21n', { name: '에어버스 A220-300', short: 'A220-300', engine: 'PW1500G', length: 38.7, span: 35.1, S: 112.3, AR: 10.97, oew: 37100, mtow: 70900, maxPayload: 18700, maxFuel: 17000, mlw: 58700, thrust: 104000, gear: { main: [3.37, -3.35, .95], nose: [0, -3.35, -14.4] }, tail: [0, -.5, 15.4], eye: [-.48, .72, -14.05], engB: [5.1, -2.75, -2] });
add('a21l', 'a21n', { name: '에어버스 A321LR', short: 'A321LR', oew: 51500, maxFuel: 26500 });
add('a332', 'a333', { name: '에어버스 A330-200', short: 'A330-200', length: 58.8, oew: 120600, mtow: 242000, maxPayload: 49400, maxFuel: 109000, mlw: 182000, gear: G(5.34, -4.9, 1.5, 22.2, 2), tail: [0, -1.5, 18.2], eye: [-.53, 1.15, -23.3] });
add('a388', 'b748', { name: '에어버스 A380-800', short: 'A380-800', engine: 'GP7200 / Trent 900', length: 72.7, span: 79.8, S: 845, AR: 7.53, oew: 277000, mtow: 560000, maxPayload: 84000, maxFuel: 254000, mlw: 391000, thrust: 332000, CD0: .0165, vmo: 340, mmo: .89, mcr: .85,
  flaps: F(['0', '1', '2', '3', 'FULL'], [1.4, 1.7, 2, 2.2, 2.4], [340, 263, 220, 196, 182]), gear: G(6.2, -5.9, 1.4, 30.4, 2, [2.65, 2.9, 3]), tail: [0, -1.8, 24], eye: [-.53, 1.6, -30.6], engB: [14.9, -4.9, -6] });
add('b73f', 'b738', { name: '보잉 737-800 화물기', short: 'B737-800SF', oew: 40500, maxPayload: 23900, cargo: 1 });
add('b76f', 'a333', { name: '보잉 767-300F', short: 'B767-300F', engine: 'CF6-80C2', length: 54.9, span: 47.6, S: 283.3, AR: 8, oew: 86200, mtow: 185000, maxPayload: 54000, maxFuel: 73000, mlw: 148000, thrust: 268000, vmo: 350, mmo: .86, mcr: .8, cargo: 1, gear: G(4.65, -4.45, 1.3, 22.8, 2), tail: [0, -1.2, 19], eye: [-.53, 1.05, -23.1], engB: [7.9, -3.9, -4] });
add('b77f', 'b77w', { name: '보잉 777F', short: 'B777F', length: 63.7, oew: 144400, mtow: 347800, maxPayload: 103700, mlw: 260800, cargo: 1, gear: G(5.49, -5.3, 1.6, 25.9, 3), tail: [0, -1.5, 21.6], eye: [-.53, 1.25, -26.1] });
add('b74f', 'b748', { name: '보잉 747-400F', short: 'B747-400F', engine: 'PW4000 / CF6-80C2', length: 70.7, span: 64.4, S: 541, AR: 7.7, oew: 165000, mtow: 396900, maxPayload: 113000, mlw: 302000, thrust: 276000, CD0: .0195, cargo: 1, gear: G(5.5, -5.35, 1.4, 25.6, 2, [1.95, 3.1, 2]), tail: [0, -1.6, 23.2], eye: [-.53, 3.45, -28.7] });
add('b74g', 'b748', { name: '보잉 747-8F', short: 'B747-8F', oew: 197100, maxPayload: 133000, mlw: 346000, cargo: 1 });
add('rok1', 'b748', { name: '대한민국 공군 1호기', short: '공군 1호기', maxPayload: 40000 });
add('tu20', 'a21n', { name: '투폴레프 Tu-204-300', short: 'Tu-204-300', engine: 'PS-90A', length: 40.2, span: 41.8, S: 184, AR: 9.5, oew: 59000, mtow: 107500, maxPayload: 18000, maxFuel: 29000, mlw: 88000, thrust: 157000, vmo: 330, mmo: .83, gear: { main: [3.9, -3.75, .95], nose: [0, -3.75, -14.1], axles: 2 }, tail: [0, -.6, 16.3], eye: [-.5, .8, -15], engB: [6.4, -3.1, -2] });
add('an14', 'b738', { name: '안토노프 An-148-100', short: 'An-148', engine: 'D-436-148', length: 29.1, span: 28.9, S: 87.3, AR: 9.6, oew: 23500, mtow: 41950, maxPayload: 9000, maxFuel: 12000, mlw: 36800, thrust: 67000, CD0: .024, vmo: 280, mmo: .8, gear: { main: [2.1, -2.5, .7], nose: [0, -2.5, -10.6] }, tail: [0, -.4, 11.5], eye: [-.45, .62, -10.6], engB: [4.3, -.9, -3] });
add('il62', 'b748', { name: '일류신 Il-62M', short: 'Il-62M', engine: 'D-30KU', engs: 4, length: 53.1, span: 43.2, S: 279.5, AR: 6.68, oew: 71600, mtow: 165000, maxPayload: 23000, maxFuel: 83300, mlw: 105000, thrust: 107900, CD0: .0195, vmo: 330, mmo: .85, mcr: .8, gear: { ...G(3.4, -3.95, 1.2, 24.5, 2), fold: 0 }, tail: [0, -.75, 17], eye: [-.5, .85, -24.1], engB: [4.2, -.4, 13] });
add('tu15', 'a21n', { name: '투폴레프 Tu-154B', short: 'Tu-154B', engine: 'NK-8-2U', engs: 3, length: 47.9, span: 37.55, S: 201.5, AR: 7, oew: 50700, mtow: 98000, maxPayload: 18000, maxFuel: 39750, mlw: 78000, thrust: 103000, CD0: .021, vmo: 325, mmo: .86, mcr: .8, gear: { ...G(5.75, -3.65, 1.1, 18.9, 3), fold: 1 }, tail: [0, -.75, 14.4], eye: [-.5, .8, -21.7], engB: [2.9, -.4, 11] });
// 전투기 (공개 제원을 바탕으로 한 근사값). T: 전체 추력 N [일반, 후기연소], stall: 양력 한계 [접음, 이륙, 착륙], rr: 회전 속도 °/s, nz: 최대 하중 g
// chute: 감속 낙하산 (항력 면적 m²). 추력 레버 85%까지가 일반 추력이고 그 위가 후기연소다
function ftr(id, name, short, engine, L, span, H, S, AR, oew, mtow, fuel, T, engs, stall, o) {
  const f = 2 / engs, [lm, zm, zn, xm] = o.g, y = -H; add(id, 'b738', { name, short, engine, ftr: 1, engs, length: L, span, S, AR, oew, mtow, maxPayload: o.load || 900, maxFuel: fuel, mlw: mtow * .8, thrust: T[0] * f, ab: T[1] ? T[1] / T[0] : 0, CLa: o.CLa || 3.5, CL0: .04, CD0: o.CD0 || .019, wave: o.wave || .024,
    vmo: o.vmo, mmo: o.mmo, mcr: o.mcr || .86, vclb: o.vclb || 320, vap: o.vap || 340, ceil: 45000, rr: o.rr || 120, nz: o.nz || 7.5, chute: o.chute || 0,
    flaps: [{ n: '올림', dCL: 0, max: stall[0], dCD: 0, deg: 0, vfe: o.vmo }, { n: '이륙', dCL: .24, max: stall[1], dCD: .018, deg: 18, vfe: 320 }, { n: '착륙', dCL: .52, max: stall[2], dCD: .05, deg: 36, vfe: 270 }], toFlap: 1, ldFlap: 2,
    gear: { main: [xm, y, zm], nose: [0, y, zn] }, tail: o.tail, eye: o.eye, engB: [.5, y + lm, 1.5], belly: y + lm, tipY: o.tipY ?? 0 });
}
ftr('f35a', '록히드마틴 F-35A', 'F-35A', 'F135-PW-100', 15.7, 10.7, 1.78, 42.7, 2.68, 13300, 29500, 8280, [125000, 191000], 1, [1.45, 1.62, 1.75], { g: [.85, 1.0, -4.9, 1.95], vmo: 700, mmo: 1.6, mcr: .88, nz: 9, rr: 130, wave: .041, tail: [0, -.45, 6.4], eye: [0, .98, -5.05], load: 2400 });
ftr('f15k', '보잉 F-15K', 'F-15K', 'F110-GE-129 / F100-PW-229', 19.4, 13.05, 2.05, 56.5, 3.01, 17000, 36700, 10200, [151000, 258000], 2, [1.4, 1.58, 1.72], { g: [1.1, 1.05, -4.35, 1.4], vmo: 800, mmo: 2.3, mcr: .88, nz: 9, rr: 115, wave: .038, tail: [0, -.6, 6.9], eye: [0, 1.12, -6.35], load: 4500 });
ftr('kf16', '록히드마틴 KF-16C', 'KF-16', 'F100-PW-229', 15.0, 10.0, 1.76, 27.9, 3.2, 8900, 19200, 3200, [79000, 129000], 1, [1.45, 1.62, 1.75], { g: [.65, .75, -3.25, 1.18], vmo: 780, mmo: 2, mcr: .88, nz: 9, rr: 150, wave: .041, tail: [0, -.52, 5.3], eye: [0, 1, -4.75], load: 1600 });
ftr('kf21', 'KAI KF-21 보라매', 'KF-21', 'F414-GE-400K', 16.9, 11.2, 1.8, 46.5, 2.7, 11800, 25600, 5900, [116000, 196000], 2, [1.42, 1.6, 1.72], { g: [.85, 1.0, -4.8, 1.6], vmo: 750, mmo: 1.81, mcr: .88, nz: 9, rr: 130, wave: .044, tail: [0, -.42, 6.3], eye: [0, 1.0, -5.5], load: 2000 });
ftr('fa50', 'KAI FA-50 파이팅 이글', 'FA-50', 'F404-GE-102', 13.1, 9.45, 1.68, 23.7, 3.77, 6470, 13500, 2250, [53000, 79000], 1, [1.42, 1.62, 1.8], { g: [.65, .7, -4.0, 1.3], vmo: 650, mmo: 1.5, mcr: .86, nz: 8, rr: 130, wave: .044, tail: [0, -.42, 4.6], eye: [0, .92, -4.5], load: 900 });
ftr('f5e', '노스롭 F-5E 제공호', 'F-5E', 'J85-GE-21', 14.45, 8.13, 1.5, 17.3, 3.82, 4350, 11200, 2000, [31100, 44500], 2, [1.2, 1.45, 1.65], { g: [.7, .65, -4.5, 1.9], vmo: 640, mmo: 1.6, mcr: .86, nz: 7.3, rr: 130, wave: .04, tail: [0, -.3, 5.2], eye: [0, .72, -4.0], load: 400 });
ftr('mg29', '미코얀 MiG-29', 'MiG-29', 'RD-33', 16.6, 11.36, 1.9, 38, 3.4, 11000, 19700, 3500, [98800, 162800], 2, [1.42, 1.6, 1.75], { g: [.7, .75, -2.95, 1.55], vmo: 810, mmo: 2.25, mcr: .86, nz: 9, rr: 120, wave: .041, chute: 8.5, tail: [0, -.7, 6.4], eye: [0, 1.05, -5.35], load: 900 });
ftr('mg23', '미코얀 MiG-23ML', 'MiG-23ML', 'R-35-300', 15.9, 13.97, 1.72, 37.3, 4.4, 10200, 17800, 4260, [83800, 127500], 1, [1.25, 1.5, 1.75], { g: [.7, .85, -4.9, 1.35], vmo: 730, mmo: 2.2, mcr: .82, nz: 7.5, rr: 90, wave: .034, chute: 9.5, tail: [0, -.45, 6.0], eye: [0, .92, -5.55], load: 700, tipY: .3 });
ftr('mg21', '미코얀 MiG-21', 'MiG-21', 'R-13-300', 13.9, 7.15, 1.55, 23, 2.22, 5700, 9400, 2200, [40000, 63700], 1, [.95, 1.05, 1.2], { g: [.7, .75, -4.0, 1.39], vmo: 620, mmo: 2.0, mcr: .86, nz: 7, rr: 120, CLa: 2.7, wave: .032, chute: 7.5, tail: [0, -.5, 5.0], eye: [0, .76, -3.85], load: 400 });
ftr('mg19', 'J-6 (MiG-19)', 'J-6 (MiG-19)', 'WP-6 / RD-9B', 12.6, 9, 1.4, 25, 3.24, 5450, 8900, 1800, [51000, 63700], 2, [1.1, 1.22, 1.35], { g: [.65, .8, -3.7, 2.07], vmo: 600, mmo: 1.3, mcr: .84, nz: 7, rr: 110, CLa: 3, wave: .05, chute: 6.5, tail: [0, -.42, 5.1], eye: [0, .74, -3.35], load: 300 });
ftr('mg17', 'J-5 (MiG-17)', 'J-5 (MiG-17)', 'WP-5 / VK-1F', 11.3, 9.63, 1.38, 22.6, 4.1, 3920, 6070, 1160, [26500, 33800], 1, [1.15, 1.3, 1.5], { g: [.62, .75, -2.62, 1.92], vmo: 560, mmo: 1.0, mcr: .8, vclb: 290, vap: 300, nz: 7, rr: 90, CLa: 3.6, wave: .09, CD0: .017, tail: [0, -.18, 4.7], eye: [0, .78, -2.55], load: 200 });
ftr('su25', '수호이 Su-25', 'Su-25', 'R-95Sh', 15.4, 14.36, 1.85, 33.7, 6.1, 9500, 17600, 3000, [80400, 0], 2, [1.35, 1.65, 1.95], { g: [.95, .7, -2.9, 1.25], vmo: 510, mmo: .82, mcr: .68, vclb: 270, vap: 280, nz: 6.5, rr: 80, CLa: 4.4, CD0: .026, wave: .13, chute: 12, tail: [0, -.55, 6.3], eye: [0, .98, -4.2], load: 1800, tipY: .35 });
// 메뉴 분류
export const GROUPS = { b: ['보잉', [['', ['b738', 'b739', 'b38m', 'b748', 'b772', 'b773', 'b77w', 'b789', 'b78x']]]], a: ['에어버스', [['', ['a223', 'a320', 'a321', 'a21n', 'a21l', 'a332', 'a333', 'a359', 'a388']]]],
  f: ['전투기', [['대한민국 공군', ['kf21', 'f35a', 'f15k', 'kf16', 'fa50', 'f5e']], ['북한 공군', ['mg29', 'mg23', 'mg21', 'mg19', 'mg17', 'su25']]]],
  e: ['기타', [['프로펠러 여객기', ['at76']], ['화물기', ['b73f', 'b76f', 'b77f', 'b74f', 'b74g']], ['대한민국 전용기', ['rok1']], ['고려항공', ['tu20', 'an14', 'il62', 'tu15']]]] };
export function vspeeds(t, mass) {
  const vs = f => Math.sqrt(2 * mass * 9.81 / (1.225 * t.S * t.flaps[f].max)) / 0.514444;
  const vr = Math.round(vs(t.toFlap) * 1.1);
  return { v1: vr - 4, vr, v2: Math.round(vs(t.toFlap) * 1.2) , vref: Math.round(vs(t.ldFlap) * 1.27), clean: Math.round(vs(0) * 1.3), stall: f => vs(f) };
}
