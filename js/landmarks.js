// 따로 모형을 만든 유명 건물·탑. 위치는 OpenStreetMap, buildings.js의 SKIP과 짝을 맞춘다
import * as T from '../lib/three.module.js';
const M = (c, e = {}) => new T.MeshLambertMaterial({ color: c, ...e });
export class Landmarks {
  constructor(world) {
    this.w = world; this.g = [];
    const glass = () => { const m = M(0x9fb6c6); m.onBeforeCompile = s => { s.uniforms.uNight = world.uNight; s.vertexShader = 'varying vec3 vL,vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=position; vM=normal;'); s.fragmentShader = 'uniform float uNight; varying vec3 vL,vM; float gL;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 g=vec2((abs(vM.x)>abs(vM.z)?vL.z:vL.x)/3.2+40.,vL.y/4.2), f=fract(g), w=fwidth(g); float d=max(w.x,w.y), fr=mix(max(1.-smoothstep(0.,.1+w.x,f.x),1.-smoothstep(0.,.2+w.y,f.y)),.25,smoothstep(.4,1.,d)); diffuseColor.rgb*=.78+.5*fr; gL=mix((1.-fr)*step(.6,fract(sin(dot(floor(g),vec2(12.98,78.23)))*43758.5)),.24,smoothstep(.4,1.2,d));`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uNight*gL*vec3(1.,.8,.52)*.6;'); }; return m; }, conc = M(0xd9d6ce), white = M(0xeeeeea), steel = M(0xb8bcc0), red = M(0xc8452f), dark = M(0x4a5560), lamp = c => { const m = new T.MeshBasicMaterial({ color: c }); return m; };
    // 단면을 쌓아 올린 탑: [높이, 반지름] 목록, n각형
    const loft = (pr, n, m, tw = 0) => { const P = [], I = []; pr.forEach(([h, r, q = r], i) => { for (let k = 0; k <= n; k++) { const a = (k + .5) / n * Math.PI * 2 + tw, s = n === 4 ? Math.SQRT2 : 1; P.push(Math.cos(a) * r * s, h, Math.sin(a) * q * s); if (i && k) { const e = i * (n + 1) + k; I.push(e - n - 2, e - 1, e, e - n - 2, e, e - n - 1); } } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); let f = n < 12 ? g.toNonIndexed() : g; f.computeVertexNormals(); m.side = T.DoubleSide; return new T.Mesh(f, m); };
    const put = (x, y, rot, H, parts) => { const g = new T.Group(); parts.forEach(p => g.add(p)); g.position.set(x, Math.max(0, world.terrainHeight(x, y)) - 1, -y); g.rotation.y = rot; g.visible = false; const l = new T.Mesh(new T.SphereGeometry(1.6, 8, 6), lamp(0xff2a1a)); l.position.y = H; g.add(l); g.userData = { x, y, H, l }; world.scene.add(g); this.g.push(g); };
    const lines = (H, r, m, step) => { const o = []; for (let h = step; h < H; h += step) o.push([h, r(h)]); return o.map(([h, q]) => { const b = loft([[h, q + .25], [h + .7, q + .25]], 4, m); return b; }); };
    // 롯데월드타워 555 m: 위로 갈수록 가늘어지고 꼭대기가 둘로 갈라진다
    const lr = h => 35 - 4 * (h / 480) - 15 * Math.pow(Math.max(0, h) / 500, 2.6);
    const lw = []; for (let h = 0; h <= 500; h += 25) lw.push([h, lr(h)]); const crown = [-1, 1].map(s => { const c = loft([[498, 7.5, 15], [528, 5, 12], [555, 2, 8]], 4, glass()); c.position.x = s * 8.5; return c; }); put(-35046, 168261, .12, 556, [loft(lw, 4, glass()), ...lines(500, lr, white, 20), ...crown, loft([[0, 46], [42, 46], [42, 0]], 4, conc)]);
    // 엘시티 랜드마크타워 412 m
    const er = () => 32; put(151791, -92140, .35, 413, [loft([[0, 34], [370, 31], [412, 27], [412, 0]], 4, glass()), ...lines(405, h => 34 - h / 120, white, 26)]);
    // N서울타워 236 m, 부산타워 120 m, 대구 83타워 202 m
    put(-45117, 172615, 0, 237, [loft([[0, 13], [6, 13], [6, 7], [90, 5.2], [101, 5.2], [106, 12], [121, 14.5], [128, 14.5], [133, 9], [138, 5]], 24, white), loft([[110, 13.4], [118, 14.8]], 24, dark), loft([[138, 3.6], [175, 2.6]], 8, steel), loft([[175, 1.8], [205, 1.4]], 6, red), loft([[205, 1.2], [236, .4]], 6, white)]);
    put(139417, -98915, 0, 119, [loft([[0, 9], [5, 9], [5, 4.2], [84, 3.6], [92, 7.5], [103, 8], [106, 9.5], [109, 6], [114, 2]], 16, white), loft([[93, 7.7], [102, 8.2]], 16, dark), loft([[114, .6], [119, .2]], 6, red)]);
    put(96114, -15804, 0, 203, [loft([[0, 26], [14, 26], [14, 11], [30, 8], [110, 6.5], [122, 15], [146, 17], [153, 11], [160, 5]], 24, conc), loft([[126, 15.8], [142, 17.2]], 24, dark), loft([[160, 2.4], [185, 1.6]], 6, red), loft([[185, 1.2], [202, .4]], 6, white)]);
  }
  update(cam, night, t) { const x = cam.position.x, y = -cam.position.z; for (const g of this.g) { g.visible = Math.hypot(g.userData.x - x, g.userData.y - y) < 32000; g.userData.l.visible = night > .3 && t % 2 < 1; } }
}
