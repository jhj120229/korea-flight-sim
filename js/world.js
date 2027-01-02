import { loadAirways } from './airways.js?v=08d9b54b';
import * as T from '../lib/three.module.js';
import { Roads } from './roads.js?v=08d9b54b';
import { Scenery } from './scenery.js?v=08d9b54b';
import { Landmarks } from './landmarks.js?v=08d9b54b';
import { Islands } from './islands.js?v=08d9b54b';
import { project, clamp, lerp, smooth, inPoly, rng, LEAN } from './geo.js?v=08d9b54b';
import { ground } from './gi.js?v=08d9b54b';
import { json, gz } from './get.js?v=08d9b54b';
// 안개를 톤매핑 이전에 적용해 하늘 지평선 색과 정확히 일치시킨다
T.ShaderChunk.tonemapping_fragment = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
` + T.ShaderChunk.tonemapping_fragment;
T.ShaderChunk.fog_fragment = '';
const NX = 2240, NY = 4448, C = 250, X0 = -272000, Y0 = -312000, CS = 96; // 청크 24km
const CX0 = -186000, CW = 3072, CH = 4864, CC = 125; // 토지피복 격자 (도시·물)
const DX0 = -272000, DY0 = 296000, DW = 4480, DH = 4032; // 북쪽(y 296km부터) 토지피복 격자
export const GRID = { NX, NY, C, X0, Y0 }, COVER = { CX0, CW, CH, DW, DH };
// 지도에 표시할 도시 [이름, 위도, 경도, 등급]
export const CITY = [['서울', 37.55, 126.99, 1], ['인천', 37.45, 126.68, 1], ['수원', 37.27, 127.01, 2], ['부산', 35.16, 129.06, 1], ['대구', 35.87, 128.6, 1], ['대전', 36.35, 127.39, 1], ['광주', 35.16, 126.86, 1], ['울산', 35.54, 129.32, 1], ['창원', 35.23, 128.65, 2], ['청주', 36.64, 127.47, 2], ['포항', 36.02, 129.36, 2], ['전주', 35.82, 127.13, 1], ['천안', 36.81, 127.13, 2], ['강릉', 37.76, 128.89, 1], ['춘천', 37.88, 127.73, 1], ['원주', 37.35, 127.94, 2], ['충주', 36.98, 127.93, 2], ['안동', 36.57, 128.72, 1], ['구미', 36.12, 128.35, 2], ['김천', 36.13, 128.11, 3], ['경주', 35.85, 129.21, 2], ['진주', 35.18, 128.1, 2], ['통영', 34.85, 128.43, 3], ['여수', 34.75, 127.67, 2], ['순천', 34.95, 127.49, 2], ['목포', 34.8, 126.4, 1], ['군산', 35.97, 126.72, 2], ['익산', 35.95, 126.96, 3], ['서산', 36.78, 126.45, 3], ['세종', 36.49, 127.27, 2], ['평택', 37.0, 127.09, 3], ['속초', 38.2, 128.58, 2], ['삼척', 37.44, 129.17, 3], ['울진', 36.99, 129.4, 3], ['남원', 35.41, 127.39, 3], ['정읍', 35.57, 126.86, 3], ['해남', 34.57, 126.6, 3], ['서귀포', 33.25, 126.56, 2], ['거제', 34.88, 128.62, 3], ['제천', 37.13, 128.19, 3], ['태백', 37.16, 128.99, 3],
  ['평양', 39.02, 125.75, 1], ['남포', 38.74, 125.41, 2], ['개성', 37.97, 126.55, 2], ['해주', 38.04, 125.71, 2], ['사리원', 38.51, 125.76, 2], ['원산', 39.15, 127.44, 1], ['함흥', 39.92, 127.54, 1], ['청진', 41.79, 129.78, 1], ['신의주', 40.1, 124.4, 1], ['강계', 40.97, 126.59, 2], ['혜산', 41.4, 128.18, 1], ['김책', 40.67, 129.2, 2], ['단천', 40.46, 128.91, 3], ['라선', 42.25, 130.3, 2], ['희천', 40.17, 126.28, 3], ['구성', 39.98, 125.24, 3], ['안주', 39.62, 125.66, 3], ['평성', 39.25, 125.87, 3], ['회령', 42.44, 129.75, 3], ['삼지연', 41.81, 128.32, 3], ['평강', 38.41, 127.29, 3], ['장전', 38.74, 128.18, 3]];
// 해 높이(도)별 하늘: [높이, 천정색, 지평선색(아침), 지평선색(저녁), 햇빛색, 햇빛 세기, 하늘빛 세기, 밤 정도]
const SKY = [
  [-16, '#040a1c', '#16233e', '#16233e', '#a9c2ff', 0, .32, 1], [-10, '#0a1734', '#2a3556', '#33304f', '#c98a78', 0, .38, .95], [-5, '#1f3766', '#7f7f9a', '#96707a', '#ff9a6a', 0, .56, .78],
  [-1, '#33558f', '#e0a58c', '#ec9268', '#ff9050', .5, .78, .62], [4, '#4a78b0', '#f3c9a4', '#f0a878', '#ffb878', 1.8, .95, .42], [11, '#3f77b6', '#dfd3c4', '#e2ccb4', '#ffdcb0', 2.5, 1.18, .1], [22, '#2f6eb8', '#bdd3e4', '#bfd2e2', '#fff0d8', 2.95, 1.36, 0], [45, '#2467b8', '#b4d2ea', '#b4d2ea', '#fff4e2', 3.1, 1.45, 0]];
export const kst = (d = new Date()) => { const t = new Date(d.getTime() + 9 * 36e5); return [t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600, Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5)]; }; // 한국 시각, 1월 1일부터의 날수
export function sunAt(hr, doy) { // 북위 36.5도 동경 127.5도에서 본 해의 높이와 방위
  const B = (doy - 81) / 365 * 6.28319, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), H = (hr - 12 + (127.5 - 135) / 15 + eq / 60) * .261799, d = 23.44 * Math.sin(B) * .0174533, L = 36.5 * .0174533, s = Math.sin(L) * Math.sin(d) + Math.cos(L) * Math.cos(d) * Math.cos(H);
  return { el: Math.asin(s) * 57.2958, az: (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(L) - Math.tan(d) * Math.cos(L)) * 57.2958 + 180 + 360) % 360 };
}
function skyAt(hr, doy) {
  const { el, az } = sunAt(hr, doy), e = clamp(el, -16, 45); let i = 0; while (i < SKY.length - 2 && e > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], f = (e - a[0]) / (b[0] - a[0]), mix = k => new T.Color(a[k]).lerp(new T.Color(b[k]), f), n = k => lerp(a[k], b[k], f), moon = el < -9, k = moon ? smooth(-9, -14, el) : 1;
  return { el: moon ? 38 : el, az: moon ? 200 : az, zen: mix(1), hor: mix(az < 180 ? 2 : 3), sun: moon ? new T.Color('#a9c2ff') : mix(4), si: moon ? .28 * k : n(5), hemi: n(6), exp: 1, night: n(7), glow: moon ? k : 1, moon };
}
// 바다와 강이 같은 물로 보이도록 함께 쓰는 물 셰이더: 잔물결, 하늘 반사, 햇빛 반짝임
const WATER = `uniform sampler2D tWv; uniform vec3 uHor,uZen,uSunC,uSunD; uniform float uTm; vec3 waterE(vec3 w,vec3 vd){ float d=distance(w,cameraPosition); vec2 p=w.xz; float t=uTm;
  vec2 n=(texture2D(tWv,p/61.+vec2(t*.021,t*.013)).xy+texture2D(tWv,p.yx/23.-vec2(t*.031,-t*.024)).xy-1.)*.16*exp(-d/1500.)+(texture2D(tWv,p.yx/467.+vec2(t*.004,-t*.003)).xy+texture2D(tWv,(p+p.yx*.6)/1733.).xy-1.)*.035*exp(-d/14000.);
  vec3 N=normalize(vec3(n.x,1.,n.y)); float f=.02+.98*pow(1.-max(dot(vd,N),0.),5.); vec3 R=reflect(-vd,N); R.y=abs(R.y); vec3 sk=mix(uHor,uZen,1.-exp(-R.y*4.2)); return sk*min(f,.8)+uSunC*(pow(max(dot(R,uSunD),0.),240.)*2.2+pow(max(dot(R,uSunD),0.),30.)*.12)*(f*.75+.12); }\n`;
function canvas(n, m = n) { const c = document.createElement('canvas'); c.width = n; c.height = m; return [c, c.getContext('2d')]; }
function tex(c, rep = true, srgb = true) { const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
function fieldTex() {
  const [c, g] = canvas(1024), r = rng(7), P = ['#8a9b58', '#7d9450', '#96a262', '#a09c62', '#6f8a4a', '#8c9a5e', '#7f9a58', '#a8a06c'];
  g.fillStyle = '#80935a'; g.fillRect(0, 0, 1024, 1024);
  for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
    const w = 256, hor = r() > .5, n = 6 + (r() * 5 | 0);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      g.fillStyle = P[r() * P.length | 0]; const a = i * w / n, b = k * w / 3;
      hor ? g.fillRect(bx * w + b, by * w + a, w / 3 - 1.5, w / n - 1.5) : g.fillRect(bx * w + a, by * w + b, w / n - 1.5, w / 3 - 1.5);
    }
    if (r() > .45) { const x = bx * w + r() * 180, y = by * w + r() * 180; for (let i = 0; i < 26; i++) { g.fillStyle = ['#b9b4aa', '#8fa3b5', '#a8705c', '#d2cec4', '#7c8794'][r() * 5 | 0]; g.fillRect(x + r() * 60, y + r() * 60, 3 + r() * 6, 3 + r() * 6); } }
  }
  return tex(c);
}
function forestTex() {
  const [c, g] = canvas(512), r = rng(3); g.fillStyle = '#4b6a3a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = `rgba(${50 + v * 50},${80 + v * 55},${40 + v * 30},.55)`; const x = r() * 512, y = r() * 512, s = 2 + r() * 5; for (const a of [0, 512]) for (const b of [0, 512]) if (x - a > -8 && y - b > -8) { g.beginPath(); g.arc(x - a, y - b, s, 0, 7); g.fill(); } }
  const t = tex(c); t.px = g.getImageData(0, 0, 512, 512).data; return t;
}
function urbanTex(dense) { // dense: 아파트·업무지구, 아니면 저층 주거지
  const [c, g] = canvas(1024), r = rng(dense ? 11 : 23), B = 64, L = [], lin = s => new T.Color(s).toArray(), roof = (x, y, w, h, t, s) => { g.fillStyle = s; g.fillRect(x, y, w, h); L.push([x, y, w, h, t, lin(s)]); }; g.fillStyle = dense ? '#8d9088' : '#918f80'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const k = r(), X = x * B, Y = y * B;
    if (k < (dense ? .08 : .2)) { g.fillStyle = ['#667d4a', '#728850', '#5d7446'][r() * 3 | 0]; g.fillRect(X, Y, 64, 64); if (r() > .6) { g.fillStyle = '#b79a6e'; g.fillRect(X + 14, Y + 14, 34, 28); } continue; }
    if (dense && k < .55) { const v = r() > .5; for (let i = 0; i < 4; i++) { const a = v ? [5 + i * 16, 5, 9, 57] : [5, 5 + i * 16, 57, 9], b = v ? [3 + i * 16, 3, 6, 55] : [3, 3 + i * 16, 55, 6]; g.fillStyle = 'rgba(35,40,52,.55)'; g.fillRect(X + a[0], Y + a[1], a[2], a[3]); roof(X + b[0], Y + b[1], b[2], b[3], 0, ['#e6e4de', '#d8dada', '#d2cabd'][r() * 3 | 0]); } }
    else if (dense && k < .7) { for (let i = 0; i < 4; i++) { const a = X + 2 + (i % 2) * 32 + r() * 4, b = Y + 2 + (i >> 1) * 32 + r() * 4, w = 18 + r() * 8; g.fillStyle = 'rgba(35,40,52,.6)'; g.fillRect(a + 3, b + 3, w, w); roof(a, b, w, w, 1, ['#aeb8c0', '#8b9aa6', '#cfd3d5', '#9d978c'][r() * 4 | 0]); } }
    else for (let i = 0; i < 16; i++) { if (!dense && r() < .22) { g.fillStyle = '#75894f'; g.fillRect(X + (i % 4) * 16, Y + (i >> 2) * 16, 16, 16); continue; } const a = X + 1 + (i % 4) * 16 + r() * 3, b = Y + 1 + (i >> 2) * 16 + r() * 3, w = 7 + r() * 5, h = 7 + r() * 5; g.fillStyle = 'rgba(40,40,45,.4)'; g.fillRect(a + 1.5, b + 1.5, w, h); roof(a, b, w, h, 2, ['#b9b2a6', '#cbc8c1', '#7d9a8c', '#a87e6c', '#93a2b0', '#dad7cf', '#8a6f63'][r() * 7 | 0]); }
  }
  const t = tex(c); t.L = L; return t;
}
const PADS = { RKTU: [[374, 227, 14]], RKJJ: [[-630, -1220, 16], [-636, -1209, 13]], RKJK: [[58, 703, 18], [66, 676, 27], [44, 690, 22]], RKPU: [[56, -922, 17], [51, -936, 15], [49, -903, 14]] }; // 자료에는 없지만 돌아 나가려면 넓어야 하는 모퉁이 [x, y, 반지름]
export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.chunks = new Map(); this.queue = []; this.airports = []; this.uT = { value: 0 }; this.vis = 60000;
  }
  async load() {
    this.roads = new Roads(this.scene, this.q); const mix = n => c => { const o = new Uint8Array(n * 2); for (let k = 0; k < n; k++) { o[k * 2] = c[k]; o[k * 2 + 1] = c[n + k]; } return o; }; // 큰 자료는 하나씩 풀어 쓸 모양으로 바꾸고 원본은 바로 버린다
    this.H = await gz('data/terrain.bin.gz').then(a => { const d = new Int16Array(a.buffer), H = new Float32Array(NX * NY); for (let j = 0; j < NY; j++) { let v = 0; for (let i = 0, k = j * NX; i < NX; i++, k++) { v += d[k]; H[k] = v; } } return H; });
    this.cover = await gz('data/cover.bin.gz').then(mix(CW * CH)); this.cover2 = await gz('data/cover2.bin.gz').then(mix(DW * DH));
    const [b, fo, , ko, il] = await Promise.all([json('data/airports.json'), gz('data/forest.bin.gz'), this.roads.load().then(() => loadAirways()), json('data/korea.json'), gz('data/islands.gz')]); this.korea = ko; this.isles = new Islands(il.buffer);
    {
      // 강 안쪽에 떨어져 있는 '바다' 조각은 바다로 뚫지 않고 강물로 칠한다
      const H = this.H, seen = new Uint8Array(NX * NY), st = new Int32Array(NX * NY); this.tmp = st.buffer; for (let q = 0; q < NX * NY; q++) { if (seen[q] || H[q] > 0) continue; let n = 0, i = 0; st[n++] = q; seen[q] = 1; while (i < n) { const c = st[i++], x = c % NX; for (const d of [x && c - 1, x < NX - 1 && c + 1, c - NX, c + NX]) if (d > 0 && d < NX * NY && !seen[d] && H[d] <= 0) { seen[d] = 1; st[n++] = d; } } if (n < 400) for (i = 0; i < n; i++) H[st[i]] = 1; } }
    // 토지피복 격자 밖(서북쪽·먼 동쪽)은 경사로 숲을 추정
    { const H = this.H, a = Math.ceil((CX0 - X0) / C), e = Math.floor((CX0 + CW * CC - X0) / C) - 1; for (let j = 1; j < (DY0 - Y0) / C; j++) for (let i = 1; i < NX - 1; i++) { if (i > a && i < e) { i = e - 1; continue; } const k = j * NX + i; fo[k] = clamp((Math.abs(H[k + 1] - H[k - 1]) + Math.abs(H[k + NX] - H[k - NX]) - 22) * 5, 0, 235); } }
    this.forest = fo; this.data = Object.values(b);
    for (const [id, k, i, dx, dy] of [['RKNW', 'terminals', 0, -31, 16], ['ZKSD', 'hangars', 2, -15, -19]]) { const t = b[id]?.[k]?.[i]; if (t) t.p = t.p.map(q => [q[0] + dx, q[1] + dy]); } // 유도선에 바짝 붙게 그려진 건물은 날개가 지나갈 만큼 물린다
    this.data.forEach(p => { p.world = p.boundary.map(q => [q[0] + p.x, q[1] + p.y]); let r = 0; p.boundary.forEach(q => r = Math.max(r, Math.hypot(q[0], q[1]))); p.rad = r; this.flatten(p); this.pave(p); this.fillet(p); });
    this.city = CITY.map(c => ({ n: c[0], ...project(c[1], c[2]), k: c[3] }));
    this.build();
  }
  fillet(p) { // 활주로와 비스듬히 만나는 유도로의 안쪽 모서리를 실제 공항처럼 넓힌다
    for (const R of p.runways) { const L = Math.hypot(R.q[0] - R.p[0], R.q[1] - R.p[1]), ux = (R.q[0] - R.p[0]) / L, uy = (R.q[1] - R.p[1]) / L, W = R.w / 2, pr = q => [(q[0] - R.p[0]) * ux + (q[1] - R.p[1]) * uy, (q[1] - R.p[1]) * ux - (q[0] - R.p[0]) * uy], at = (u, v) => [R.p[0] + ux * u - uy * v, R.p[1] + uy * u + ux * v];
      for (const t of p.taxi) if (t.w) for (let i = 1; i < t.p.length; i++) { const a = pr(t.p[i - 1]), b = pr(t.p[i]); for (const s of [-1, 1]) { const A = a[1] * s - W, B = b[1] * s - W; if (A * B >= 0) continue; const f = A / (A - B), u = a[0] + (b[0] - a[0]) * f, k = B > A ? 1 : -1, l = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / l * k, dv = (b[1] - a[1]) / l * k; if (Math.abs(du) < .3 || Math.abs(du) > .97 || u < 0 || u > L) continue; const g = Math.sign(du), h = t.w / 2 / Math.max(.25, Math.abs(dv)), v0 = s * (W - 4); p.aprons.push({ p: [at(u - g * h, v0), at(u + g * (h + 52), v0), at(u + g * (h + 52), s * (W + 5)), at(u + du * 62 + g * h, s * W + dv * 62), at(u + du * 62, s * W + dv * 62)], h: [], f: 1 }); } } }
  }
  pave(p) { // 포장면 자료가 빠진 주기장: 주기 위치·이동선·터미널 둘레를 이어 포장한다
    const inA = (x, y) => p.aprons.some(a => inPoly(x, y, a.p)), S = p.stands.filter(s => !inA(s[0], s[1])), R = p.ribs = (PADS[p.id] || []).map(([x, y, r]) => [[x, y], [x, y], r * 2]);
    for (const s of p.stands) if (inA(s[0], s[1])) { const h = s[2] * Math.PI / 180, B = d => [s[0] - Math.sin(h) * d, s[1] - Math.cos(h) * d]; if ([24, 40, 56].some(d => !this.isPaved(p.x + B(d)[0], -(p.y + B(d)[1])))) R.push([B(4), B(62), 40]); } // 뒤로 밀 자리가 모자란 주기장
    for (const t of p.terminals) for (let i = 0; i < t.p.length; i++) { const a = t.p[i], b = t.p[(i + 1) % t.p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) continue; const nx = (b[1] - a[1]) / l * 28, ny = -(b[0] - a[0]) / l * 28, n = Math.ceil(l / 30); for (let k = 0; k < n; k++) { const P = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], m = P((k + .5) / n); if ([1, -1].some(q => inA(m[0] + nx * q, m[1] + ny * q))) R.push([P(k / n), P((k + 1) / n), 56]); } } // 주기장과 터미널 벽 사이의 틈
    if (!R.length && !S.length) return;
    const W0 = p.taxi.filter(t => t.w), nearT = (X, Y, m) => W0.some(t => { for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], dx = b[0] - a[0], dy = b[1] - a[1], f = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); if (Math.hypot(a[0] + dx * f - X, a[1] + dy * f - Y) < m) return true; } return false; }); // 유도로 건너편 잔디까지 넘치지 않게 유도로 앞에서 멈춘다
    for (const s of S) { const h = s[2] * Math.PI / 180, x = Math.sin(h), y = Math.cos(h); let d = 0; while (d < 70 && !nearT(s[0] - x * d, s[1] - y * d, 26)) d += 4; R.push([[s[0] + x * 24, s[1] + y * 24], [s[0] - x * d, s[1] - y * d], 64]); }
    for (const t of p.taxi) if (!t.w) for (let i = 1; i < t.p.length; i++) if (!inA(...t.p[i - 1]) || !inA(...t.p[i])) R.push([t.p[i - 1], t.p[i], nearT(...t.p[i - 1], 24) || nearT(...t.p[i], 24) ? 36 : 58]);
    for (const t of p.terminals) for (let i = 0; i < t.p.length; i++) { const a = t.p[i], b = t.p[(i + 1) % t.p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40)); for (let k = 0; k < n; k++) { const P = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], u = P(k / n), v = P((k + 1) / n), m = P((k + .5) / n); if (S.some(s => Math.hypot(s[0] - m[0], s[1] - m[1]) < 72)) R.push([u, v, 76]); } }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b, w] of R) { x0 = Math.min(x0, a[0] - w, b[0] - w); y0 = Math.min(y0, a[1] - w, b[1] - w); x1 = Math.max(x1, a[0] + w, b[0] + w); y1 = Math.max(y1, a[1] + w, b[1] + w); }
    const Q = 6, W = Math.ceil((x1 - x0) / Q), H = Math.ceil((y1 - y0) / Q), [c, g] = canvas(W, H); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const [a, b, w] of R) { g.lineWidth = w / Q; g.beginPath(); g.moveTo((a[0] - x0) / Q, (a[1] - y0) / Q); g.lineTo((b[0] - x0) / Q + .01, (b[1] - y0) / Q); g.stroke(); }
    const D = g.getImageData(0, 0, W, H).data, B = new Uint8Array(W * H); for (let i = 0; i < B.length; i++) B[i] = D[i * 4 + 3] > 127 ? 1 : 0; p.extra = (x, y) => { const i = Math.floor((x - x0) / Q), j = Math.floor((y - y0) / Q); return i >= 0 && j >= 0 && i < W && j < H && B[j * W + i] === 1; };
  }
  flatten(p) {
    const seg = (x, y) => { let m = 1e9; const P = p.world; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } return m; };
    const R = p.rad + 3500, i0 = Math.floor((p.x - R - X0) / C), i1 = Math.ceil((p.x + R - X0) / C), j0 = Math.floor((p.y - R - Y0) / C), j1 = Math.ceil((p.y + R - Y0) / C);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + i * C, y = Y0 + j * C, k = j * NX + i, h = this.H[k], ins = inPoly(x, y, p.world), d = ins ? 0 : seg(x, y);
      if (h <= 0 && d > 0) continue;
      this.H[k] = lerp(p.elev - 1.2, Math.max(h, 1), smooth(750, 3000, d));
      if (d > 0 && d < 1100) this.H[k] = Math.min(this.H[k], p.elev - 1.2);
    }
  }
  get grid() { return GRID; }
  coverLerp(x, y) { // 셰이더와 같은 보간으로 [도시, 물] 0~1
    const n = y >= DY0, A = n ? this.cover2 : this.cover, W = n ? DW : CW, H = n ? DH : CH, a = (x - (n ? DX0 : CX0)) / CC, b = (y - (n ? DY0 : Y0)) / CC, o = this._cl ||= [0, 0]; if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) { o[0] = o[1] = 0; return o; }
    const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = (j * W + i) * 2, f = q => ((A[k + q] * (1 - u) + A[k + 2 + q] * u) * (1 - v) + (A[k + W * 2 + q] * (1 - u) + A[k + W * 2 + 2 + q] * u) * v) / 255; o[0] = f(0); o[1] = f(1); return o;
  }
  h(i, j) { return this.H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)]; }
  terrainHeight(x, y) {
    if (x > 288000) return this.isles.height(x, y) ?? -8; // 전국 격자의 동쪽 밖: 울릉도·독도 말고는 바다
    const a = (x - X0) / C, b = (y - Y0) / C, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, f = h => h <= 0 ? -8 : h;
    const h00 = f(this.h(i, j)), h10 = f(this.h(i + 1, j)), h01 = f(this.h(i, j + 1)), h11 = f(this.h(i + 1, j + 1));
    return u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }
  airportAt(x, z) { // 캐시된 공항 판정
    const k = this._k; if (k && Math.abs(k.x - x) + Math.abs(k.z - z) < 2) return k.a;
    let r = null; for (const p of this.data) if (Math.abs(x - p.x) < p.rad && Math.abs(-z - p.y) < p.rad && inPoly(x, -z, p.world)) { r = p; break; }
    this._k = { x, z, a: r }; return r;
  }
  groundHeight(x, z) { const p = this.airportAt(x, z); return p ? p.elev : Math.max(0, this.terrainHeight(x, -z)); }
  coverAt(x, y, c) { if (y >= DY0) { const i = Math.round((x - DX0) / CC), j = Math.round((y - DY0) / CC); return i < 0 || i >= DW || j >= DH ? 0 : this.cover2[(j * DW + i) * 2 + c]; } const i = Math.round((x - CX0) / CC), j = Math.round((y - Y0) / CC); return i < 0 || j < 0 || i >= CW || j >= CH ? 0 : this.cover[(j * CW + i) * 2 + c]; }
  isWater(x, z) { return !this.airportAt(x, z) && (this.terrainHeight(x, -z) <= 0 || this.coverAt(x, -z, 1) > 128); }
  woodAt(x, y) { const i = Math.round((x - X0) / C), j = Math.round((y - Y0) / C); return i < 0 || j < 0 || i >= NX || j >= NY || !this.forest ? 0 : this.forest[j * NX + i] / 255; }
  isPaved(x, z) {
    const k = this._p; if (k && Math.abs(k.x - x) + Math.abs(k.z - z) < 2.5) return k.v;
    const p = this.airportAt(x, z); let v = false;
    if (p) {
      const X = x - p.x, Y = -z - p.y;
      const near = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); return Math.hypot(a[0] + dx * t - X, a[1] + dy * t - Y) < w; };
      v = p.runways.some(r => near(r.p, r.q, r.w / 2 + 4)) || p.aprons.some(a => inPoly(X, Y, a.p)) || p.extra?.(X, Y) || p.taxi.some(t => { for (let i = 1; i < t.p.length; i++) if (near(t.p[i - 1], t.p[i], Math.max(t.w / 2 + 5, 20))) return true; return false; });
    }
    this._p = { x, z, v }; return v;
  }
  build() {
    const s = this.scene;
    // 하늘
    this.sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { zen: { value: new T.Color() }, hor: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3() }, night: { value: 0 }, alt: { value: 0 }, moon: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*1000.,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sunC,sunD; uniform float night,alt,moon;
      float hash(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      void main(){ vec3 n=normalize(d); float h=max(n.y+alt*.04,0.); vec3 c=mix(hor,zen,1.-exp(-h*(4.2+alt*3.)));
      float s=max(dot(n,sunD),0.); c+=sunC*(pow(s,6.)*.10*(1.-h)+pow(s,60.)*.16)*(1.-night*mix(.55,.85,moon)); c+=sunC*smoothstep(.99955,.9998,s)*(moon>.5?2.5:9.)*step(-.01,n.y);
      if(night>.4){ vec3 g=floor(n*230.); float r=hash(g); c+=vec3(step(.9988,r)*(r-.9988)*700.*(night-.4)*smoothstep(.02,.25,n.y)); }
      gl_FragColor=vec4(c,1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
    this.sky.renderOrder = -100; this.sky.frustumCulled = false; s.add(this.sky);
    this.sun = new T.DirectionalLight(0xffffff, 3); s.add(this.sun, this.sun.target);
    this.sun.castShadow = this.q > 0; this.sun.shadow.mapSize.set(2048, 2048); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -34; sc.right = sc.top = 34; sc.near = 10; sc.far = 400; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    this.hemi = new T.HemisphereLight(0xcfe3ff, 0x6b6a55, 1.2); s.add(this.hemi);
    s.fog = new T.FogExp2(0xb4d2ea, 1 / 40000);
    // 지형 재질: 법선·숲·고도는 250m 텍스처, 도시·물은 125m 텍스처에서 픽셀 단위로 읽는다
    const f = fieldTex(), fo = forestTex(), u = urbanTex(true), u2 = urbanTex(false), N = new Uint8Array(this.tmp), H = this.H; this.tmp = null; // 위에서 쓴 자리를 다시 쓴다
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, l = H[i ? k - 1 : k], r = H[i < NX - 1 ? k + 1 : k], b = H[j ? k - NX : k], t = H[j < NY - 1 ? k + NX : k], dx = (Math.max(l, 0) - Math.max(r, 0)) / 500 * 2.3, dz = (Math.max(t, 0) - Math.max(b, 0)) / 500 * 2.3, m = 1 / Math.sqrt(dx * dx + dz * dz + 1); N[k * 4] = 127.5 + dx * m * 127; N[k * 4 + 1] = 127.5 + dz * m * 127; N[k * 4 + 2] = this.forest[k]; N[k * 4 + 3] = Math.min(255, Math.max(0, H[k]) / 8); }
    const dt = (d, w, h, fm) => { const t = new T.DataTexture(d, w, h, fm); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const tN = dt(N, NX, NY, T.RGBAFormat), tC = dt(this.cover, CW, CH, T.RGFormat); if (LEAN) tN.onUpdate = () => { tN.image.data = null; tN.onUpdate = null; }; this.uD = { value: this.noD = dt(new Uint8Array(4), 1, 1, T.RGFormat) }; this.mkD = () => dt(this.cover2, DW, DH, T.RGFormat);
    this.uW = { tWv: { value: null }, uHor: { value: this.scene.fog.color }, uZen: { value: new T.Color() }, uSunC: { value: new T.Color() }, uSunD: { value: new T.Vector3(0, 1, 0) }, uTm: this.uT }; this.tmat = new T.MeshLambertMaterial(); this.uNight = { value: 0 }; this.scenery = new Scenery(this, { dense: u.L, low: u2.L, forest: fo.px }); fo.px = null; this.roads.bld = this.scenery.B; this.scenery.B.load(); this.isles.material({ f, w: fo, v: u2, night: this.uNight, road: this.roads.uniforms });
    this.tmat.customProgramCacheKey = () => 'land' + (this.lite ? 1 : 0);
    this.tmat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tF: { value: f }, tW: { value: fo }, tU: { value: u }, tV: { value: u2 }, tN: { value: tN }, tC: { value: tC }, tD: this.uD, ...this.roads.uniforms, uNight: this.uNight, ...this.uW });
      sh.vertexShader = 'varying vec2 vP; varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position.xz; vW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = '#undef USE_SHADOWMAP\n' + WATER + 'uniform sampler2D tF,tW,tU,tV,tN,tC,tD; uniform float uNight; varying vec2 vP; varying vec3 vW; float gU,gQ; vec3 gN; vec4 gR; uniform sampler2D r0,r1,r2' + (this.lite ? '' : ',rf') + '; uniform vec3 c0,c1,c2; float ed(vec2 d){ d=abs(d); return 1.-smoothstep(.4,.48,max(d.x,d.y)); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `
        vec2 q=vec2(vW.x,-vW.z); vec2 cuv=((q-vec2(${CX0}.,${Y0}.))/${CC}.+.5)/vec2(${CW}.,${CH}.), huv=((q-vec2(${X0}.,${Y0}.))/${C}.+.5)/vec2(${NX}.,${NY}.);
        vec4 nt=texture2D(tN,huv); vec2 cv=texture2D(tC,cuv).rg*step(0.,cuv.x)*step(cuv.x,1.); if(q.y>${DY0}.) cv=texture2D(tD,((q-vec2(${DX0}.,${DY0}.))/${CC}.+.5)/vec2(${DW}.,${DH}.)).rg;
        float n1=texture2D(tW,vP/6000.).g, n2=texture2D(tW,vP/1200.).g, nz=(n1+n2-.62);
        vec2 d0=(q-c0.xy)*c0.z, d1=(q-c1.xy)*c1.z, d2=(q-c2.xy)*c2.z; gR=mix(mix(texture2D(r2,d2+.5)*ed(d2),texture2D(r1,d1+.5),ed(d1)),texture2D(r0,d0+.5),ed(d0)); float rm=clamp(gR.g*1.35,0.,1.), rr=max(max(gR.r,rm),gR.a);
        gQ=max(smoothstep(.44,.56,cv.g+nz*.12),smoothstep(.3,.7,gR.b)); if(gQ>.5&&vW.y<2.6&&rr<.3&&gR.b<.4) discard;
        gN=vec3(nt.r*2.-1.,0.,nt.g*2.-1.); gN.y=sqrt(max(1.-dot(gN.xz,gN.xz),.02)); float sl=1.-gN.y, ht=nt.a*2040.; 
        vec3 cf=texture2D(tF,vP/3000.).rgb, cw=mix(texture2D(tW,vP/600.).rgb,texture2D(tW,vP/4000.).rgb,.45);
        float wf=smoothstep(.34,.6,nt.b+nz*.5+smoothstep(.12,.3,sl)*.5);
        cw*=mix(vec3(1.02,1.04,.95),vec3(.86,.92,.86),smoothstep(100.,900.,ht)); cw=mix(cw,cw*vec3(1.28,1.12,.92)+vec3(.03,.02,.01),smoothstep(1150.,1750.,ht)); cw=mix(cw,vec3(.27,.26,.23),smoothstep(.34,.52,sl+nz*.12)*.75);
        float alp=smoothstep(1500.,1720.,ht+nz*120.); cf=mix(cf,mix(vec3(.115,.125,.05),vec3(.185,.175,.15),smoothstep(.2,.8,smoothstep(1800.,2040.,ht)*.6+nz*.9+sl*1.5))*(.8+.5*n2),alp); // 수목한계선 위는 밭 대신 고산 초지와 바위
        vec3 cc=mix(cf,cw,wf); wf=max(wf,alp); float ue=cv.r+nz*.55; gU=smoothstep(.36,.5,ue)*(1.-smoothstep(.1,.2,sl)); float dn=smoothstep(.72,.98,cv.r+(n1-.33)*.5);
        cc=mix(cc,mix(texture2D(tV,vP/1500.).rgb,texture2D(${this.lite ? 'tV' : 'tU'},vP/2000.).rgb,dn),gU);
        float hb=${this.lite ? '0.' : 'ed(d1)*step(q.y,792000.)*step(q.x,280000.)'}; vec4 gB=${this.lite ? 'vec4(0.)' : 'mix(texture2D(rf,clamp(d1+.5,.002,.998)*vec2(.5,1.)+vec2(.5,0.)),texture2D(rf,clamp(d0+.5,.002,.998)*vec2(.5,1.)),ed(d0))*hb'}; vec3 ug=mix(vec3(.215,.21,.19),vec3(.25,.25,.245),dn)*(.82+.4*n2); ug=mix(ug,vec3(.115,.15,.06)*(.7+.6*n2),smoothstep(.42,.62,n1+n2*.35-dn*.18)); cc=mix(cc,ug,gU*hb); cc=mix(cc,gB.rgb*gB.rgb/max(gB.a*gB.a,.01),clamp(gB.a*1.15,0.,1.)*.92);
        float cv2=(nt.a-textureLod(tN,huv,3.).a)*2040.+(nt.a-textureLod(tN,huv,5.).a)*900.; cc*=1.+clamp(cv2/260.,-.42,.4)*(1.-gU*.7); vec3 vd=normalize(cameraPosition-vW); cc=mix(cc,vec3(.028,.075,.115),gQ); gU*=1.-gQ;
        cc=mix(cc,vec3(.17,.155,.14),gR.a*.8); cc=mix(cc,mix(vec3(.36,.35,.32),vec3(.15,.153,.16),gU),gR.r*.85); cc=mix(cc,mix(vec3(.33,.33,.325),vec3(.2,.203,.21),gU)*(1.+.7*smoothstep(.12,.0,abs(gR.g-.72))),rm*.95); diffuseColor.rgb=cc; gQ*=1.-rr;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize((viewMatrix*vec4(mix(gN,vec3(0.,1.,0.),gQ),0.)).xyz);')
        .replace('#include <emissivemap_fragment>', `float ub=gU; vec2 gp=vP/38.; vec2 gi=floor(gp); float hr=fract(sin(dot(gi,vec2(12.98,78.23)))*43758.5); float dd=length(fract(gp)-.5);
        totalEmissiveRadiance+=uNight*(ub*.95+.035*(1.-wf)*(1.-gQ))*step(.6,hr)*smoothstep(clamp(vFogDepth/22000.,.035,.34),.0,dd)*mix(vec3(1.,.62,.28),vec3(.9,.95,1.),step(.86,hr))*1.3 + uNight*ub*vec3(.06,.042,.022)*(.5+dn);
        totalEmissiveRadiance+=uNight*(clamp(gR.g,0.,1.)*vec3(1.,.56,.22)*.15+gR.r*gU*vec3(1.,.62,.3)*.045);
        totalEmissiveRadiance+=gQ*waterE(vW,vd);`);
    };
    // 바다
    const [wc, wg] = canvas(256), id = wg.createImageData(256, 256), hh = (x, y) => { let v = 0; for (const [a, b, p, w] of [[1, 2, 0, 1], [3, -1, 1, .8], [-2, 4, 2, .6], [5, 3, 4, .45], [7, -6, 1, .35], [-9, 8, 3, .28], [13, 5, 2, .2], [-11, 15, 5, .16]]) v += Math.sin((x * a + y * b) / 256 * 6.2832 + p) * w; return v; };
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const k = (y * 256 + x) * 4; id.data[k] = 128 + (hh(x - 1, y) - hh(x + 1, y)) * 130; id.data[k + 1] = 128 + (hh(x, y - 1) - hh(x, y + 1)) * 130; id.data[k + 2] = 255; id.data[k + 3] = 255; }
    wg.putImageData(id, 0, 0); this.wn = tex(wc, true, false); this.uW.tWv.value = this.wn;
    const sm = new T.MeshLambertMaterial({ color: new T.Color(.028, .075, .115) }); sm.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.uW); sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = WATER + 'varying vec3 vW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=waterE(vW,normalize(cameraPosition-vW));'); };
    this.sea = new T.Mesh(new T.PlaneGeometry(500000, 500000), sm);
    this.sea.rotation.x = -Math.PI / 2; this.sea.renderOrder = -30; s.add(this.sea);
    this.clouds();
  }
  clouds() {
    const [c, g] = canvas(256), r = rng(5);
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 72, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8, s = 22 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    const N = this.q > 1 ? 1500 : 850, geo = new T.InstancedBufferGeometry(); geo.index = new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    const o = new Float32Array(N * 4), p = new Float32Array(N * 2); let k = 0;
    while (k < N) { const cx = r() * 70000, cz = r() * 70000, n = 8 + r() * 26 | 0, R = 500 + r() * 1500, b = r() * 500, ord = r(); for (let i = 0; i < n && k < N; i++, k++) { const a = r() * 6.28, d = Math.sqrt(r()), y = (1 - d) * R * .5 * r(); o.set([cx + Math.cos(a) * d * R, b + y, cz + Math.sin(a) * d * R, 260 + r() * 420 * (1.25 - d)], k * 4); p.set([ord, y / 700], k * 2); } }
    geo.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); geo.setAttribute('p', new T.InstancedBufferAttribute(p, 2)); geo.instanceCount = N;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tex(c, false) }, cam: { value: new T.Vector3() }, base: { value: 1500 }, amt: { value: .4 }, lit: { value: new T.Color() }, dark: { value: new T.Color() }, fogC: { value: new T.Color() }, fogD: { value: 0 } },
      vertexShader: `attribute vec4 o; attribute vec2 p; uniform vec3 cam; uniform float base,amt,fogD; varying vec2 vu; varying float va,vs,vf;
      void main(){ vu=position.xy*.5+.5; vec3 w=vec3(mod(o.x-cam.x,70000.)-35000., base+o.y-cam.y, mod(o.z-cam.z,70000.)-35000.); float d=length(w);
      vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), cu=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      w+=(cr*position.x+cu*position.y*.62)*o.w; va=step(p.x,amt)*smoothstep(35000.,26000.,length(w.xz))*smoothstep(60.,700.,d); vs=clamp(position.y*.35+.55+p.y*.4,0.,1.); vf=1.-exp(-d*fogD);
      vec4 q=vec4(mat3(viewMatrix)*w,1.); gl_Position=va<.01?vec4(2.,2.,2.,1.):projectionMatrix*q; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 lit,dark,fogC; varying vec2 vu; varying float va,vs,vf; void main(){ float a=texture2D(map,vu).a; if(a*va<.01) discard; vec3 c=mix(dark,lit,smoothstep(.1,.95,vs)); gl_FragColor=vec4(mix(c,fogC,vf),a*va*.85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.cloud = new T.Mesh(geo, m); this.cloud.frustumCulled = false; this.cloud.renderOrder = 50; this.scene.add(this.cloud);
  }
  setEnv(o, renderer) { // {hr(시), doy(날수), vis(km), cloud 0-1, base(m)}
    const t = this.tod = skyAt(o.hr, o.doy); this.vis = o.vis * 1000; const grey = clamp((12 - o.vis) / 10, 0, 1), g = new T.Color('#b9c2ca').lerp(new T.Color('#141b28'), smooth(.45, 1, t.night));
    const zen = new T.Color(t.zen).lerp(g, grey * .85), hor = new T.Color(t.hor).lerp(g, grey * .8);
    const a = t.az * Math.PI / 180, e = t.el * Math.PI / 180, le = Math.max(e, .05); this.lightD = new T.Vector3(Math.sin(a) * Math.cos(le), Math.sin(le), -Math.cos(a) * Math.cos(le)); this.sunD = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const u = this.sky.material.uniforms; u.zen.value.copy(zen); u.hor.value.copy(hor); u.sunC.value.set(t.sun).multiplyScalar((1 - grey * .8) * t.glow); u.moon.value = t.moon ? 1 : 0; u.sunD.value.copy(this.sunD); u.night.value = t.night;
    this.scene.fog.color.copy(hor); this.sun.color.set(t.sun); this.sun.intensity = t.si * (1 - grey * .65) * (1 - o.cloud * .15);
    this.hemi.intensity = t.hemi * (1 + grey * .25); this.hemi.color.copy(zen).lerp(new T.Color('#ffffff'), .72);
    this.uW.uZen.value.copy(zen); this.uW.uSunC.value.copy(u.sunC.value).multiplyScalar(t.moon ? .35 : 1); this.uW.uSunD.value.copy(this.sunD); this.uNight.value = smooth(.3, 1, t.night); this.night = t.night;
    const c = this.cloud.material.uniforms; c.amt.value = o.cloud; c.base.value = o.base || 1500; c.lit.value.set(t.sun).multiplyScalar(lerp(lerp(1.25, .8, Math.min(1, t.night / .6)), .06, smooth(.6, .95, t.night))); c.dark.value.copy(hor).multiplyScalar(lerp(.62, .5, t.night)); c.fogC.value.copy(hor);
    renderer.toneMappingExposure = t.exp;
    this.bounce(renderer);
  }
  // 땅 둘레 색이 달라지면 튕긴 빛을 다시 계산한다
  lightAt(p, dt, renderer) {
    if ((this.bT = (this.bT ?? 0) - dt) > 0 || !this.tod) return; this.bT = .7; const g = ground(this, p, this.gT ||= {}), o = this.gA; if (!o) { this.gA = { a: [...g.a], lit: g.lit }; return this.bounce(renderer); }
    let d = Math.abs(g.lit - o.lit); for (let i = 0; i < 3; i++) d = Math.max(d, Math.abs(g.a[i] - o.a[i]) / (o.a[i] + .03)); if (d < .08) return; const jump = this.gP && this.gP.distanceTo(p) > 3000 ? 1 : .6; (this.gP ||= p.clone()).copy(p); for (let i = 0; i < 3; i++) o.a[i] = lerp(o.a[i], g.a[i], jump); o.lit = lerp(o.lit, g.lit, jump); this.bounce(renderer);
  }
  bounce(renderer) {
    const t = this.tod, old = this.env, pm = this.pm ||= new T.PMREMGenerator(renderer), sc = this.eS ||= new T.Scene(); if (!this.eG) { const sk = this.sky.clone(); sc.add(sk); const gr = this.eG = new T.Mesh(new T.CircleGeometry(400, 24), new T.MeshBasicMaterial({ fog: false })); gr.rotation.x = -Math.PI / 2; gr.position.y = -14; sc.add(gr); }
    const A = this.gA || { a: [.13, .15, .08], lit: 0 }, q = this.sun.color, h = this.hemi.color, up = Math.max(0, this.lightD.y), k = i => { const c = 'rgb'[i]; return A.a[i] / Math.PI * (q[c] * this.sun.intensity * up + h[c] * this.hemi.intensity) + smooth(.5, 1, t.night) * [.05, .033, .017][i] * A.lit; }, L = [k(0), k(1), k(2)];
    this.eG.material.color.setRGB(...L); const z = Math.PI / Math.max(.05, this.hemi.intensity) * .8; this.hemi.groundColor.setRGB(L[0] * z, L[1] * z, L[2] * z);
    const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; this.env = pm.fromScene(sc, 0, .1, 2000); renderer.toneMapping = tm; this.scene.environment = this.env.texture; this.scene.environmentIntensity = lerp(.75, .8, t.night); old?.dispose();
  }
  makeChunk(cx, cy, st) {
    const n = CS / st, w = n + 1, P = new Float32Array((w * w + 4 * w) * 3), f = h => h <= 0 ? -8 : h, IX = this.ix ||= {};
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 3; P[k] = i * st * C; P[k + 1] = f(this.h(cx * CS + i * st, cy * CS + j * st)); P[k + 2] = -j * st * C; }
    let q = w * w; const I = IX[st] ? null : []; if (I) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    for (const g of [i => i, i => n * w + i, j => j * w, j => j * w + n]) { const s = q; for (let i = 0; i < w; i++, q++) { const k = g(i) * 3; P[q * 3] = P[k]; P[q * 3 + 1] = P[k + 1] - 40 * st - 20; P[q * 3 + 2] = P[k + 2]; if (I && i < n) { const a = g(i), b = g(i + 1); I.push(a, s + i, b, b, s + i, s + i + 1, a, b, s + i, b, s + i + 1, s + i); } } }
    if (I) IX[st] = new T.BufferAttribute(new Uint16Array(I), 1);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setIndex(IX[st]); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, this.tmat); m.position.set(X0 + cx * CS * C, 0, -(Y0 + cy * CS * C)); m.renderOrder = -20; m.matrixAutoUpdate = false; m.updateMatrix(); return m;
  }
  update(cam, dt, all, budget = 1) {
    this.uT.value += dt; const p = cam.position, S = CS * C; this.isles.update(this.scene, p); this.scenery.update(cam); (this.lm ||= new Landmarks(this)).update(cam, this.uNight.value, this.uT.value);
    if (-p.z > 190000 && this.uD.value === this.noD) this.uD.value = this.mkD(); else if (-p.z < 180000 && this.uD.value !== this.noD) { this.uD.value.dispose(); this.uD.value = this.noD; } // 북쪽 도시·물 텍스처는 가까이 갈 때만 올린다
    this.sea.position.set(Math.round(p.x / 500) * 500, 0, Math.round(p.z / 500) * 500);
    this.sky.position.copy(p); this.sky.material.uniforms.alt.value = clamp(p.y / 11000, 0, 1.2);
    const dens = 1.9 / this.vis * lerp(1, .42, smooth(500, 9000, p.y)) * (this.vis < 12000 ? lerp(1, .25, smooth(600, 2500, p.y)) : 1); this.scene.fog.density = dens;
    const cu = this.cloud.material.uniforms; cu.cam.value.set(((p.x % 70000) + 70000) % 70000, p.y, ((p.z % 70000) + 70000) % 70000); cu.fogD.value = dens;
    const far = Math.min(this.q > 1 ? 130000 : 100000, 3.4 / dens + 15000), px = (p.x - X0) / S, py = (-p.z - Y0) / S, r = Math.ceil(far / S), want = new Map();
    for (let j = Math.floor(py) - r; j <= py + r; j++) for (let i = Math.floor(px) - r; i <= px + r; i++) {
      if (i < 0 || j < 0 || i >= Math.floor((NX - 1) / CS) || j >= Math.floor((NY - 1) / CS)) continue;
      const d = Math.hypot(Math.max(Math.abs(i + .5 - px) - .5, 0), Math.max(Math.abs(j + .5 - py) - .5, 0)) * S; if (d > far) continue;
      want.set(i * 100 + j, [i, j, d < [6000, 11000, 17000][this.q] ? 1 : d < [16000, 28000, 40000][this.q] ? 2 : d < 62000 ? 4 : 8, d]);
    }
    for (const [k, c] of this.chunks) if (!want.has(k)) { this.scene.remove(c.m); c.m.geometry.setIndex(null); c.m.geometry.dispose(); this.chunks.delete(k); }
    let todo = []; for (const [k, w] of want) { const c = this.chunks.get(k); if (!c || c.st !== w[2]) todo.push([k, w, c]); }
    todo.sort((a, b) => (a[2] ? 1e6 : 0) + a[1][3] - (b[2] ? 1e6 : 0) - b[1][3]);
    for (const [k, w, c] of all ? todo : todo.slice(0, budget)) { const m = this.makeChunk(w[0], w[1], w[2]); if (c) { this.scene.remove(c.m); c.m.geometry.setIndex(null); c.m.geometry.dispose(); } this.scene.add(m); this.chunks.set(k, { m, st: w[2] }); }
  }
  updateSun(target) { const s = this.sun; s.target.position.copy(target); s.position.copy(target).addScaledVector(this.lightD, 200); }
}
export { canvas, tex };
