// 울릉도(40 m 격자)와 독도(6 m 격자): 전국 지형 격자 밖이라 따로 읽어 그린다. 가까이 갈 때만 모형을 만든다
import * as T from '../lib/three.module.js';
import { project, clamp, smooth } from './geo.js?v=3ce1f876';
// 울릉도 마을 [위도, 경도, 반지름 m]
const TOWN = [[37.4845, 130.9035, 420], [37.4975, 130.9095, 420], [37.4665, 130.879, 520], [37.4665, 130.836, 330], [37.4775, 130.8155, 220], [37.5125, 130.8025, 300], [37.5275, 130.828, 300], [37.541, 130.8705, 330], [37.5375, 130.9, 200], [37.519, 130.8685, 300]].map(([a, b, r]) => ({ ...project(a, b), r }));
export class Islands {
  constructor(buf) {
    const I = new Int32Array(buf, 0, 1 + 10); let o = 44; this.list = [];
    for (let k = 0; k < I[0]; k++) { const [x0, y0, cm, w, h] = I.subarray(1 + k * 5, 6 + k * 5), d = new Int16Array(buf, o, w * h), H = new Float32Array(w * h); o += w * h * 2; for (let i = 0; i < w * h; i++) H[i] = d[i] / 10; const c = cm / 100; this.list.push({ n: ['울릉도', '독도'][k], rock: k === 1, x0, y0, c, w, h, H, x1: x0 + (w - 1) * c, y1: y0 + (h - 1) * c }); }
    for (const s of this.list) this.draw(s);
  }
  height(x, y) { // 섬 범위 밖이면 null
    for (const s of this.list) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) {
      const a = (x - s.x0) / s.c, b = (y - s.y0) / s.c, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, f = k => s.H[k] > 0 ? s.H[k] : -8, k = j * s.w + i, h10 = f(k + 1), h01 = f(k + s.w);
      if (u + v < 1) { const h = f(k); return h + (h10 - h) * u + (h01 - h) * v; } const h = f(k + s.w + 1); return h + (h01 - h) * (1 - u) + (h10 - h) * (1 - v);
    }
    return null;
  }
  town(s, x, y, k) { if (s.rock || s.H[k] > 480) return 0; let t = 0; for (const q of TOWN) t = Math.max(t, 1 - smooth(q.r * .55, q.r, Math.hypot(x - q.x, y - q.y))); if (!t) return 0; const g = Math.hypot(s.H[k + 1] - s.H[k - 1], s.H[k + s.w] - s.H[k - s.w]) / (2 * s.c); return t * (1 - smooth(.22, .45, g)); }
  draw(s) { // 지도에 쓸 그림
    const c = s.img = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d'), I = g.createImageData(s.w, s.h), D = I.data;
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const k = j * s.w + i, h = s.H[k]; if (h <= 0) continue; const q = ((s.h - 1 - j) * s.w + i) * 4, e = clamp((h - (i ? s.H[k - 1] : h)) / s.c * 90, -34, 34), t = i && j && i < s.w - 1 && j < s.h - 1 && this.town(s, s.x0 + i * s.c, s.y0 + j * s.c, k) > .4; D[q] = (t ? 178 : s.rock ? 128 : 84) + e; D[q + 1] = (t ? 164 : s.rock ? 122 : 110) + e; D[q + 2] = (t ? 146 : s.rock ? 106 : 68) + e; D[q + 3] = 255; }
    g.putImageData(I, 0, 0);
  }
  material(tex) {
    const mk = rock => { const m = new T.MeshLambertMaterial(); m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tF: { value: tex.f }, tW: { value: tex.w }, tV: { value: tex.v }, uNight: tex.night, ...(rock ? {} : tex.road) });
      sh.vertexShader = 'attribute float twn; varying vec3 vL; varying vec3 vG; varying float vT; varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=position; vG=normal; vT=twn; vQ=vec2(modelMatrix[3].x+position.x,-modelMatrix[3].z-position.z);');
      sh.fragmentShader = 'uniform sampler2D tF,tW,tV; uniform float uNight; varying vec3 vL; varying vec3 vG; varying float vT; varying vec2 vQ; vec4 gR; uniform sampler2D r0,r1,r2; uniform vec3 c0,c1,c2; float ed(vec2 d){ d=abs(d); return 1.-smoothstep(.4,.48,max(d.x,d.y)); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `
        float sl=1.-normalize(vG).y, n1=texture2D(tW,vL.xz/900.).g, n2=texture2D(tW,vL.xz/${rock ? '70' : '260'}.).g, nz=n1+n2-.3; float bed=texture2D(tW,vec2(vL.x+vL.z,vL.y*4.)/${rock ? '160' : '700'}.).g;
        vec3 rk=mix(vec3(.10,.085,.07),vec3(.27,.24,.20),clamp(bed*3.2+n2-.15,0.,1.));
        ${rock ? `vec3 cc=mix(rk,vec3(.12,.15,.06),(1.-smoothstep(.16,.34,sl+nz*.15))*smoothstep(25.,60.,vL.y)*.85);`
          : `vec3 cw=mix(texture2D(tW,vL.xz/600.).rgb,texture2D(tW,vL.xz/3100.).rgb,.45)*mix(vec3(1.),vec3(.84,.9,.82),smoothstep(100.,800.,vL.y)); float fl=(1.-smoothstep(.012,.05,sl+nz*.03))*(1.-smoothstep(420.,520.,vL.y)); vec3 cc=mix(cw,texture2D(tF,vL.xz/1800.).rgb,fl*.9); cc=mix(cc,texture2D(tV,vL.xz/900.).rgb,smoothstep(.35,.6,vT+nz*.2)); cc=mix(cc,rk,smoothstep(.27,.42,sl+nz*.08)); cc=mix(cc,rk,(1.-smoothstep(5.,26.,vL.y+nz*8.))*smoothstep(.05,.2,sl));`}
        cc=mix(vec3(.05,.05,.045),cc,smoothstep(.5,4.,vL.y)); gR=vec4(0.); ${rock ? '' : `vec2 d0=(vQ-c0.xy)*c0.z,d1=(vQ-c1.xy)*c1.z,d2=(vQ-c2.xy)*c2.z; gR=mix(mix(texture2D(r2,d2+.5)*ed(d2),texture2D(r1,d1+.5),ed(d1)),texture2D(r0,d0+.5),ed(d0)); cc=mix(cc,vec3(.33,.325,.31),gR.r*.85); cc=mix(cc,vec3(.3,.3,.295)*(1.+.7*smoothstep(.12,.0,abs(gR.g-.72))),clamp(gR.g*1.35,0.,1.)*.95);`} diffuseColor.rgb=cc;`)
        .replace('#include <emissivemap_fragment>', `vec2 gp=vL.xz/38.,gi=floor(gp); float hr=fract(sin(dot(gi,vec2(12.98,78.23)))*43758.5); totalEmissiveRadiance+=uNight*smoothstep(.4,.7,vT)*step(.55,hr)*smoothstep(clamp(vFogDepth/22000.,.035,.34),.0,length(fract(gp)-.5))*vec3(1.,.66,.34)*1.3 + uNight*(clamp(gR.g,0.,1.)*.12+gR.r*smoothstep(.4,.7,vT)*.05)*vec3(1.,.56,.22);`);
    }; m.customProgramCacheKey = () => 'isle' + rock; return m; };
    this.mat = [mk(false), mk(true)];
  }
  build(s) {
    const { w, h, c, H } = s, P = [], N = [], K = [], I = [], id = new Int32Array(w * h).fill(-1), f = k => H[k] > 0 ? H[k] : -8;
    const v = k => { if (id[k] >= 0) return id[k]; const i = k % w, j = k / w | 0, a = f(k - (i > 0)), b = f(k + (i < w - 1)), d = f(j ? k - w : k), e = f(j < h - 1 ? k + w : k), nx = (a - b) / (2 * c), nz = (e - d) / (2 * c), m = 1 / Math.hypot(nx, 1, nz); P.push(i * c, f(k), -j * c); N.push(nx * m, m, nz * m); K.push(i && j && i < w - 1 && j < h - 1 ? this.town(s, s.x0 + i * c, s.y0 + j * c, k) : 0); return id[k] = P.length / 3 - 1; };
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; if (H[k] <= 0 && H[k + 1] <= 0 && H[k + w] <= 0 && H[k + w + 1] <= 0) continue; const a = v(k), b = v(k + 1), d = v(k + w), e = v(k + w + 1); I.push(a, b, d, b, e, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('twn', new T.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeBoundingSphere();
    const G = new T.Group(), m = new T.Mesh(g, this.mat[+s.rock]); m.renderOrder = -20; G.add(m); G.position.set(s.x0, 0, -s.y0);
    if (s.rock) { // 동도 등대 (모양과 자리는 근사)
      let b = 0; for (let k = 0; k < H.length; k++) if (k % w > w * .58 && H[k] > (b ? H[b] : 0)) b = k; const L = new T.Group(), wm = new T.MeshLambertMaterial({ color: 0xf2f2ee }), add = (geo, y, mt = wm, x = 0) => { const q = new T.Mesh(geo, mt); q.position.set(x, y, 0); L.add(q); };
      add(new T.CylinderGeometry(1.7, 2.3, 13, 14), 6); add(new T.BoxGeometry(13, 5, 8), 1.5, wm, 8); add(new T.CylinderGeometry(1.5, 1.5, 2.4, 12), 13.6, new T.MeshBasicMaterial({ color: 0xfff0c0 })); add(new T.ConeGeometry(2, 1.6, 14), 15.6, new T.MeshLambertMaterial({ color: 0xb23a2e })); L.position.set(b % w * c, H[b] - 1, -(b / w | 0) * c); G.add(L);
    }
    return G;
  }
  update(scene, p) { for (const s of this.list) { const d = Math.hypot(p.x - (s.x0 + s.x1) / 2, -p.z - (s.y0 + s.y1) / 2), far = s.rock ? 60000 : 130000; if (!s.m && d < far) scene.add(s.m = this.build(s)); else if (s.m && d > far * 1.15) { scene.remove(s.m); s.m.traverse(q => { q.geometry?.dispose(); if (q.material && !this.mat.includes(q.material)) q.material.dispose(); }); s.m = null; } } }
}
