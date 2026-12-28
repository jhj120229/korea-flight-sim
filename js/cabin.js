// 승객 좌석 창가 시점: 눈 위치를 기체 단면에서 구하고, 창틀·벽·앞좌석을 바깥 화면 위에 덧그린다
import * as T from '../lib/three.module.js';
import { clamp, D2R } from './geo.js?v=a6f270d3';
import { section } from './aircraft.js?v=a6f270d3';
const D = .44, PITCH = .54; // 눈에서 벽까지, 창 간격 (m)
const rr = (z, y, w, h, r, P) => { const a = w / 2, b = h / 2; P.moveTo(z - a + r, y - b); P.lineTo(z + a - r, y - b); P.quadraticCurveTo(z + a, y - b, z + a, y - b + r); P.lineTo(z + a, y + b - r); P.quadraticCurveTo(z + a, y + b, z + a - r, y + b); P.lineTo(z - a + r, y + b); P.quadraticCurveTo(z - a, y + b, z - a, y + b - r); P.lineTo(z - a, y - b + r); P.quadraticCurveTo(z - a, y - b, z - a + r, y - b); return P; };
export class Cabin {
  constructor() {
    this.side = -1; this.row = 'wing'; this.look = [0, 0]; const s = this.s = new T.Scene(); this.c = new T.PerspectiveCamera(60, 1, .02, 12); this.root = new T.Group(); s.add(this.root);
    this.hemi = new T.HemisphereLight(0xffffff, 0x8a857c, 2.4); this.sun = new T.DirectionalLight(0xfff6e8, 1); this.sun.position.set(1, 1.2, .3); s.add(this.hemi, this.sun);
    const L = c => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }), wall = L(0xdedbd4), trim = L(0xf0eee9), sh = L(0xd3cfc6), dark = L(0x6b6963); this.fab = L(0x46587a); this.cap = L(0xffffff);
    const add = (g, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); this.root.add(q); return q; }, W = [.28, .41, .11];
    // 벽: (z, y) 평면에 창 구멍을 뚫는다
    const S = new T.Shape(); S.moveTo(-3, -.9); S.lineTo(3, -.9); S.lineTo(3, .5); S.lineTo(-3, .5); S.closePath(); const Z = []; for (let k = -5; k <= 5; k++) Z.push(k * PITCH); for (const z of Z) S.holes.push(rr(z, 0, ...W, new T.Path()));
    const turn = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getZ(i), p.getY(i), p.getX(i)); g.computeVertexNormals(); return g; }; add(turn(new T.ShapeGeometry(S, 18)), wall, -D);
    const ring = (w, h, r) => rr(0, 0, w, h, r, new T.Path()).getPoints(18), band = (A, xa, B, xb) => { const P = [], I = []; A.forEach((a, i) => { P.push(xa, a.y, a.x, xb, B[i].y, B[i].x); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const out = ring(.35, .48, .14), lip = ring(.315, .445, .125), inn = ring(...W), far = ring(.25, .37, .1), b1 = band(out, 0, lip, .014), b2 = band(lip, .014, inn, 0), b3 = band(inn, 0, far, -.075), b4 = band(far, -.075, ring(.24, .36, .095), -.075);
    for (const [i, z] of Z.entries()) { add(b1, trim, -D, 0, z); add(b2, trim, -D, 0, z); add(b3, sh, -D, 0, z); add(b4, dark, -D, 0, z); const d = [0, .55, 0, .3, 0, 0, 0, .7, .2, 0, 0][i]; if (d) add(new T.BoxGeometry(.004, .42 * d, .275), trim, -D - .02, .205 - .21 * d, z); }
    const gl = document.createElement('canvas'); gl.width = gl.height = 64; { const g = gl.getContext('2d'), q = g.createLinearGradient(0, 0, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(.35, 'rgba(255,255,255,.02)'); q.addColorStop(.6, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
    this.glass = new T.MeshBasicMaterial({ map: new T.CanvasTexture(gl), transparent: true, side: T.DoubleSide, depthWrite: false }); for (const z of Z.slice(3, 8)) { const q = add(new T.PlaneGeometry(.27, .39), this.glass, -D - .072, 0, z); q.rotation.y = Math.PI / 2; }
    // 위쪽 선반, 아래 장식 띠
    const bend = add(new T.PlaneGeometry(6, .36), wall, -D + .1, .6, 0); bend.rotation.set(0, Math.PI / 2, 0); bend.rotateX(.62); add(new T.BoxGeometry(.75, .06, 6), trim, .16, .76, 0); add(new T.BoxGeometry(.03, .05, 6), trim, -D + .012, -.42, 0);
    // 앞좌석과 뒷좌석 등받이
    const back = new T.Shape(); rr(-.13, -.42, .47, 1.12, .09, back); const bg = new T.ExtrudeGeometry(back, { depth: .09, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 6 }), hd = new T.Shape(); rr(-.13, .02, .36, .2, .05, hd); const hg = new T.ExtrudeGeometry(hd, { depth: .012, bevelEnabled: false, curveSegments: 5 });
    for (const [z, r] of [[-.86, -.1], [.52, -.1]]) { const q = add(bg, this.fab, 0, 0, z); q.rotation.x = r; const h = add(hg, this.cap, 0, 0, z + .125); h.rotation.x = r; } 
    // 앞좌석 등받이: 접이식 테이블, 주머니, 안전 안내문, 등받이 솔기
    const seat = new T.Group(); seat.position.set(-.13, 0, -.735); seat.rotation.x = -.1; this.root.add(seat); const on = (g, m, x, y, z) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); seat.add(q); return q; }, line = L(0x18202f), grey = L(0xa9aaa8), pock = L(0x3d4a60);
    on(new T.BoxGeometry(.37, .25, .022), sh, 0, -.13, .012); on(new T.BoxGeometry(.37, .004, .026), dark, 0, -.004, .012); on(new T.BoxGeometry(.05, .03, .014), grey, 0, .012, .026); on(new T.BoxGeometry(.4, .21, .016), pock, 0, -.4, .014); on(new T.BoxGeometry(.4, .012, .024), line, 0, -.297, .014); on(new T.PlaneGeometry(.15, .1), new T.MeshLambertMaterial({ map: new T.CanvasTexture(this.card()), side: T.DoubleSide }), -.06, -.262, .02);
    for (const x of [-.215, .215]) on(new T.BoxGeometry(.006, .95, .006), line, x, .02, .0); for (const y of [.075, .33]) on(new T.BoxGeometry(.43, .006, .006), line, 0, y, .0);
    // 벽 이음매, 창 아래 난간 띠, 팔걸이, 천장 선반 문과 손잡이
    for (const z of [-1.89, -.81, .27, 1.35]) add(new T.BoxGeometry(.004, 1.36, .007), sh, -D + .002, -.2, z); add(new T.BoxGeometry(.012, .26, 6), L(0xb9b6ae), -D + .006, -.74, 0); add(new T.BoxGeometry(.05, .035, .36), dark, -D + .05, -.44, -.16); add(new T.BoxGeometry(.02, .2, .34), sh, -D + .03, -.56, -.16);
    for (let k = -2; k <= 2; k++) { add(new T.BoxGeometry(.76, .062, .006), sh, .16, .76, k * 1.08 - .27); const h = add(new T.BoxGeometry(.01, .025, .12), grey, -D + .2, .735, k * 1.08 + .27); h.rotation.z = .4; } // 선반 문
    for (const z of Z.slice(2, 9)) add(new T.BoxGeometry(.008, .012, .09), grey, -D + .004, .168, z); // 창 가리개 손잡이
  }
  card() { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f3f4f2'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#c3272b'; g.fillRect(0, 0, 192, 30); g.fillStyle = '#fff'; g.font = '700 19px sans-serif'; g.textAlign = 'center'; g.fillText('안전 안내 SAFETY', 96, 21); g.strokeStyle = '#3c5878'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.strokeRect(12 + i * 58, 42, 50, 72); g.beginPath(); g.arc(37 + i * 58, 62, 8, 0, 7); g.moveTo(37 + i * 58, 70); g.lineTo(37 + i * 58, 92); g.moveTo(24 + i * 58, 80 - i * 6); g.lineTo(50 + i * 58, 80 + i * 5); g.stroke(); } return c; }
  has(sh) { return !sh.cargo; }
  set(liv) { const c = liv.tail && liv.tail[0] === '#' ? liv.tail : '#3a5a8c'; this.cap.color.set(c).lerp(new T.Color(0xffffff), .25); }
  eye(sh, v) { // 기체 좌표의 눈 위치
    const [a, b] = sh.seat, w = sh.wing[1], s = clamp(this.row === 'front' ? a + (b - a) * .14 : this.row === 'rear' ? a + (b - a) * .86 : w[2] + w[3] * (w[1] > .5 ? .8 : .98) + 1.2, a + .8, b - .8), y = sh.winY, [hw, t, d] = section(sh, s), c = (t + d) / 2, h = (t - d) / 2;
    return v.set(this.side * (hw * Math.sqrt(Math.max(.1, 1 - ((y - c) / h) ** 2)) - D - .1), y + .02, s - sh.cg);
  }
  rot(q) { this.root.position.z = this.row === 'front' ? .06 : -.095; return q.setFromEuler(new T.Euler((this.look[1] - 7) * D2R, (-this.side * (this.row === 'front' ? 98 : 78) + this.look[0]) * D2R, 0, 'YXZ')); }
  render(R, cam, q, aspect, night, lit = 1) {
    const c = this.c; c.aspect = aspect; c.fov = cam.fov; c.quaternion.copy(q); c.updateProjectionMatrix(); this.root.scale.x = -this.side; this.sun.position.x = -this.side; const n = (1 - night * .86) * (1 - (1 - lit) * (.2 + .65 * night)); // lit: 객실 전등 this.hemi.intensity = 2.3 * n; this.sun.intensity = .9 * n; R.clearDepth(); R.render(this.s, c);
  }
}
