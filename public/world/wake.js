// The water round him is a small simulation instead of drawn rings: a 9 m square that travels with him, where every texel holds the height of the surface.
// He pushes water aside as he moves, his hands and feet hit it, and the waves spread, cross and fade by themselves, so the V behind him comes out of the physics.
// A second channel holds foam: laid down where the water is beaten up, then thinned and broken up by the water shader.
import * as THREE from 'three';
const W = 9, STEP = 1 / 60;
export function makeWake(r, small = false){
  const N = small ? 144 : 208, dx = W / N, C = (0.62 * STEP / dx) ** 2, ND = 6;   // waves run at 0.62 m/s: he swims faster than that, so they pile up into a wake
  const rt = () => new THREE.WebGLRenderTarget(N, N, {type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false, generateMipmaps:false});
  let A = rt(), B = rt(); const vec = n => Array.from({length:n}, () => new THREE.Vector4());
  const U = {tA:{value:null}, uShift:{value:new THREE.Vector2()}, uC:{value:new THREE.Vector2()}, uB0:{value:new THREE.Vector4(0, 0, 0.2, 0)}, uB1:{value:new THREE.Vector4(0, 0, 0.2, 0)}, uD:{value:vec(ND)}, uF:{value:vec(ND)}};
  const mat = new THREE.ShaderMaterial({uniforms:U, depthTest:false, depthWrite:false, toneMapped:false,
    vertexShader:'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader:`precision highp float; varying vec2 vU; uniform sampler2D tA; uniform vec2 uShift, uC; uniform vec4 uB0, uB1, uD[${ND}], uF[${ND}];
      float bump(vec2 w, vec4 b){ vec2 d = w - b.xy; return exp(-dot(d, d) / max(b.z * b.z, 1e-5)); }
      void main(){ const float P = 1.0 / ${N}.0; vec2 u = vU + uShift, w = uC + (vU - 0.5) * ${W}.0;
        vec4 s = texture2D(tA, u), a = texture2D(tA, u + vec2(P, 0.0)), b = texture2D(tA, u - vec2(P, 0.0)), c = texture2D(tA, u + vec2(0.0, P)), d = texture2D(tA, u - vec2(0.0, P));
        if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) s = a = b = c = d = vec4(0.0);
        vec4 n4 = a + b + c + d; float h = s.r + (s.r - s.g) * 0.991 + ${C.toFixed(6)} * (n4.r - 4.0 * s.r); h = mix(h, n4.r * 0.25, 0.05) * 0.9985;
        h += uB0.w * bump(w, uB0) - uB1.w * bump(w, uB1);
        float f = s.b + (n4.b * 0.25 - s.b) * 0.05; f = f * 0.9915 - 0.0008;
        for (int i = 0; i < ${ND}; i++){ vec2 e = w - uD[i].xy; float q = dot(e, e) / max(uD[i].z * uD[i].z, 1e-5); h += uD[i].w * (1.0 - q) * exp(-q); f += uF[i].w * bump(w, uF[i]); }
        vec2 m = min(vU, 1.0 - vU); h *= mix(0.86, 1.0, smoothstep(0.0, 0.09, min(m.x, m.y)));
        gl_FragColor = vec4(clamp(h, -0.4, 0.4), s.r, clamp(f, 0.0, 1.25), 1.0); }`});
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
  const out = {tWake:{value:A.texture}, uWin:{value:new THREE.Vector4(0, 0, 1 / W, 0)}}, drops = [], foams = [];
  let acc = 0, idle = 99, cx = 0, cz = 0, px = 0, pz = 0, amt = 0;
  const clear = () => { const was = r.getRenderTarget(), col = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(col); r.setClearColor(0, 0); for (const t of [A, B]){ r.setRenderTarget(t); r.clear(true, false, false); } r.setRenderTarget(was); r.setClearColor(col, al); };
  return {uniforms:out, N, W,
    hit(x, z, rad, h, foam = 0, frad = rad * 1.2){ if (drops.length < 24) drops.push([x, z, rad, h]); if (foam && foams.length < 24) foams.push([x, z, frad, foam]); idle = 0; },
    froth(x, z, rad, f){ if (foams.length < 24) foams.push([x, z, rad, f]); },
    // body: where he displaces water, how wide and how much (0 when he's ashore)
    update(dt, x, z, rad, push){
      if (push > 0) idle = 0; else idle += dt;
      if (idle > 6){ out.uWin.value.w = 0; amt = 0; drops.length = foams.length = 0; return; }
      if (!out.uWin.value.w || Math.hypot(x - cx, z - cz) > W * 0.45){ clear(); cx = Math.round(x / dx) * dx; cz = Math.round(z / dx) * dx; px = x; pz = z; out.uWin.value.w = 1; amt = 0; }
      acc = Math.min(acc + dt, STEP * 3); const n = Math.floor(acc / STEP + 1e-6); if (!n) return; acc -= n * STEP; const was = r.getRenderTarget(), x0 = px, z0 = pz;
      for (let i = 1; i <= n; i++){
        const kx = i > 1 ? 0 : Math.round((x - cx) / dx), kz = i > 1 ? 0 : Math.round((z - cz) / dx); cx += kx * dx; cz += kz * dx; U.uShift.value.set(kx / N, kz / N); U.uC.value.set(cx, cz);
        U.uB0.value.set(px, pz, rad, amt); px = x0 + (x - x0) * i / n; pz = z0 + (z - z0) * i / n; amt += (push - amt) * 0.12; U.uB1.value.set(px, pz, rad, amt);
        for (let j = 0; j < ND; j++){ const d = drops.shift(), f = foams.shift(); d ? U.uD.value[j].set(...d) : U.uD.value[j].w = 0; f ? U.uF.value[j].set(...f) : U.uF.value[j].w = 0; }
        U.tA.value = A.texture; r.setRenderTarget(B); r.render(scene, cam); [A, B] = [B, A];
      }
      r.setRenderTarget(was); out.tWake.value = A.texture; out.uWin.value.set(cx, cz, 1 / W, 1);
    }};
}
