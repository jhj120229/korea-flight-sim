// 전역 조명: 화면에 보이는 면끼리 빛을 주고받게 한다. 구석은 어두워지고(차폐) 밝은 면의 색은 옆 면으로 번진다(한 번 튕긴 빛)
import * as T from '../lib/three.module.js';
import { clamp, lerp, smooth } from './geo.js?v=08d9b54b';
const VS = 'varying vec2 vu; void main() { vu = uv; gl_Position = vec4(position.xy, 0., 1.); }', HEAD = 'precision highp float; precision highp sampler2D; varying vec2 vu;\n';
export class GI {
  constructor(R) {
    this.R = R; this.on = false; this.w = 0; this.k = 1; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.s = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s.add(this.q); this.float = R.extensions.has('EXT_color_buffer_float'); this.ok = this.float || R.extensions.has('EXT_color_buffer_half_float');
    const M = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: HEAD + f, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending }), V = x => ({ value: x });
    // 깊이에서 면의 방향을 되살린다
    this.mN = M({ tD: V(null), iP: V(new T.Matrix4()), px: V(new T.Vector2()) }, `uniform sampler2D tD; uniform mat4 iP; uniform vec2 px;
      ivec2 Z; vec3 P(ivec2 i) { i = clamp(i, ivec2(0), Z); float d = texelFetch(tD, i, 0).x; vec4 p = iP * vec4(vec3((vec2(i) + .5) * px, d) * 2. - 1., 1.); return p.xyz / p.w; }
      void main() { Z = textureSize(tD, 0) - 1; ivec2 i = ivec2(gl_FragCoord.xy) * 2; if (texelFetch(tD, min(i, Z), 0).x > .9999999) { gl_FragColor = vec4(0., 0., 1., -1e5); return; } vec3 c = P(i), l = P(i - ivec2(1, 0)), r = P(i + ivec2(1, 0)), b = P(i - ivec2(0, 1)), t = P(i + ivec2(0, 1));
        vec3 dx = i.x > 0 && (i.x >= Z.x || abs(l.z - c.z) < abs(r.z - c.z)) ? c - l : r - c, dy = i.y > 0 && (i.y >= Z.y || abs(b.z - c.z) < abs(t.z - c.z)) ? c - b : t - c; gl_FragColor = vec4(normalize(cross(dx, dy)), c.z); }`);
    this.mG = M({ tC: V(null), tN: V(null), iP: V(new T.Matrix4()), pr: V(new T.Vector4()), far: V(6000), hp: V(new T.Vector2()) }, `uniform sampler2D tC, tN; uniform mat4 iP; uniform vec4 pr; uniform float far; uniform vec2 hp;
      vec3 P(vec2 u, float z) { vec4 p = iP * vec4((u - hp * .25) * 2. - 1., 0., 1.); p.xyz /= p.w; return p.xyz * (z / p.z); }
      void main() { vec4 n = texture2D(tN, vu); float D = -n.w; if (D > far) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
        vec3 p = P(vu, n.w), L = vec3(0.); float r = min(D * pr.z, 45.), R = r / D * pr.y, a = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), o = 0., bias = .07 + .05 * smoothstep(200., 3000., D);
        for (int i = 0; i < NS; i++) { float f = (float(i) + .5) / float(NS), t = a + float(i) * 2.39996; vec2 u = vu + vec2(cos(t) * pr.x, sin(t)) * R * f; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) continue; u = (floor(u / hp) + .5) * hp;
          vec4 m = texture2D(tN, u); vec3 v = P(u, m.w) - p; float d = length(v), c = dot(v, n.xyz) / max(d, 1e-4), w = max(0., 1. - d * d / (r * r * 1.6)); o += max(0., c - bias) * w;
          vec3 k = texture2D(tC, u).rgb; L += k * k * max(0., c) * max(0., dot(m.xyz, -v) / max(d, 1e-4) + .1) * w; }
        float e = 1. - smoothstep(far * .4, far, D); gl_FragColor = vec4(L * 5. / float(NS) * e, 1. - clamp(o * 2.8 / float(NS), 0., .88) * e); }`); this.mG.defines = { NS: 12 };
    this.mB = M({ tG: V(null), tN: V(null), d: V(new T.Vector2()) }, `uniform sampler2D tG, tN; uniform vec2 d; void main() { vec4 n = texture2D(tN, vu), s = texture2D(tG, vu); float W = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 u = vu + d * float(i); vec4 m = texture2D(tN, u); float w = exp(-abs(m.w - n.w) / (.012 * -n.w + .02) * 1.2) * pow(max(0., dot(m.xyz, n.xyz)), 6.); s += texture2D(tG, u) * w; W += w; } gl_FragColor = s / W; }`);
    this.mC = M({ tC: V(null), tG: V(null), tN: V(null), tD: V(null), nf: V(new T.Vector2()), hp: V(new T.Vector2()), k: V(1), dbg: V(0) }, `uniform sampler2D tC, tG, tN, tD; uniform vec2 nf, hp; uniform float k, dbg; void main() { vec3 c = texture2D(tC, vu).rgb; float d = texture2D(tD, vu).x; if (d > .9999999 || k <= 0.) { gl_FragColor = vec4(c, 1.); return; }
        float z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); vec2 q = vu / hp - .5, f = fract(q), b = (floor(q) + .5) * hp; vec4 s = vec4(0.); float W = 0.;
        for (int j = 0; j < 4; j++) { vec2 o = vec2(float(j & 1), float(j >> 1)), u = b + o * hp; float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .002; w *= 1. / (.01 + abs(-texture2D(tN, u).w - z) / z); s += texture2D(tG, u) * w; W += w; } s /= W;
        if (dbg > .5) { gl_FragColor = vec4(dbg > 1.5 ? sqrt(s.rgb) : vec3(s.a), 1.); return; }
        vec3 l = c * c; float m = max(l.r, max(l.g, l.b)); vec3 al = mix(vec3(.5), l / max(m, .004), .6) * mix(.16, 1., smoothstep(0., .22, m)); float ao = mix(s.a, 1., smoothstep(.55, 1., m) * .6); l = l * mix(1., ao, k) + s.rgb * al * (1. - .7 * m) * k; gl_FragColor = vec4(sqrt(l), 1.); }`);
  }
  size(w, h, lo) {
    const H = [Math.max(2, Math.ceil(w / 2)), Math.max(2, Math.ceil(h / 2))], key = w + 'x' + h + lo; if (this.key === key) return; this.free(); this.key = key;
    const c = this.c = new T.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType), colorSpace: T.SRGBColorSpace, generateMipmaps: false, minFilter: T.LinearFilter }); c.texture.internalFormat = 'RGBA8'; c.isXRRenderTarget = true; // 화면에 바로 그릴 때와 똑같은 색으로 담기게 한다
    const f = (type, flt) => new T.WebGLRenderTarget(...H, { type, depthBuffer: false, minFilter: flt, magFilter: flt, generateMipmaps: false }); this.n = f(this.float ? T.FloatType : T.HalfFloatType, T.NearestFilter); this.a = f(T.HalfFloatType, T.NearestFilter); this.b = f(T.HalfFloatType, T.NearestFilter); this.H = H; this.mG.defines.NS = lo ? 9 : 14; this.mG.needsUpdate = true;
  }
  free() { for (const k of ['c', 'n', 'a', 'b']) if (this[k]) { this[k].depthTexture?.dispose(); this[k].dispose(); this[k] = null; } this.key = ''; }
  pass(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.R.render(this.s, this.cam); }
  render(scene, cam, far, lo) {
    const R = this.R, z = R.getDrawingBufferSize(this.z ||= new T.Vector2()); this.size(z.x, z.y, lo); const [hw, hh] = this.H; R.setRenderTarget(this.c); R.clear(); R.render(scene, cam);
    const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; let u = this.mN.uniforms; u.tD.value = this.c.depthTexture; u.iP.value.copy(cam.projectionMatrixInverse); u.px.value.set(1 / z.x, 1 / z.y); this.pass(this.mN, this.n);
    u = this.mG.uniforms; u.tC.value = this.c.texture; u.tN.value = this.n.texture; u.iP.value.copy(cam.projectionMatrixInverse); const f = cam.projectionMatrix.elements; u.pr.value.set(f[0] / f[5], f[5] / 2, .17 / f[5], 0); u.far.value = far; u.hp.value.set(1 / hw, 1 / hh); this.pass(this.mG, this.a);
    u = this.mB.uniforms; u.tN.value = this.n.texture; u.tG.value = this.a.texture; u.d.value.set(1 / hw, 0); this.pass(this.mB, this.b); u.tG.value = this.b.texture; u.d.value.set(0, 1 / hh); this.pass(this.mB, this.a);
    u = this.mC.uniforms; u.tC.value = this.c.texture; u.tG.value = this.a.texture; u.tN.value = this.n.texture; u.tD.value = this.c.depthTexture; u.nf.value.set(cam.near, cam.far); u.hp.value.set(1 / hw, 1 / hh); u.k.value = this.k; this.pass(this.mC, null); R.shadowMap.autoUpdate = sh;
  }
}
// 땅에서 튕겨 올라오는 빛: 카메라 둘레 땅의 평균 색(풀, 숲, 도시, 포장, 물). 비행기 배와 건물 벽이 아래 땅 색으로 물든다
const G = { grass: [.115, .15, .055], wood: [.035, .06, .025], city: [.2, .19, .175], pave: [.19, .19, .185], sea: [.018, .035, .05] };
export function ground(world, p, out) {
  const g = world.groundHeight(p.x, p.z), r = clamp((p.y - g) * 1.6, 60, 6000), c = [0, 0, 0]; let W = 0, lit = 0;
  for (let i = 0; i < 19; i++) { const f = Math.sqrt(i / 19), a = i * 2.39996, x = p.x + Math.cos(a) * r * f, z = p.z + Math.sin(a) * r * f, w = 1 - f * .6; let k = 'grass'; if (world.isWater(x, z)) k = 'sea'; else if (world.isPaved(x, z)) k = 'pave'; else { const u = world.coverAt(x, -z, 0) / 255; if (u > .4 && !world.airportAt(x, z)) { k = 'city'; lit += w * u; } else if (world.woodAt(x, -z) > .5) k = 'wood'; } for (let j = 0; j < 3; j++) c[j] += G[k][j] * w; W += w; }
  out.a = [c[0] / W, c[1] / W, c[2] / W]; out.lit = lit / W; return out;
}
