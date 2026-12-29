// The world's natural layer, all built here (nothing to download): leaf-card trees and bushes, meadow, rocks, gulls,
// drifting leaves, and the bloom. Sky, water, ground and the colour grade live in index.html's own shaders.
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Wind: gust fronts, long across the wind and narrow along it, roll over the islands with lulls in between. Everything that sways reads the same field, so a gust passes through grass, bushes and trees in turn.
const GUST = /* glsl */`
uniform float uTime;
float wh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
const vec2 WD = vec2(0.83, 0.56);
float gust(vec2 o){ float a = dot(o, WD), c = dot(o, vec2(-WD.y, WD.x)); float w = wn(vec2(a * 0.16 - uTime * 0.5, c * 0.055 + uTime * 0.03)), m = wn(vec2(a * 0.46 - uTime * 1.2, c * 0.2 + 9.0));
  return smoothstep(0.34, 0.8, w * 0.74 + m * 0.32) * (0.68 + 0.32 * sin(uTime * 0.23 + a * 0.02)); }
`;
const WIND = GUST + /* glsl */`
attribute float aFlex;
vec3 sway(vec3 p, vec3 o){ float u = gust(o.xz), g = u * 1.55 - 0.25 + (0.12 + 0.3 * u) * sin(uTime * 1.7 + o.x * 0.5), fl = 0.007 + 0.013 * u;
  p.x += aFlex * (0.055 * g + fl * sin(uTime * 5.0 + p.y * 9.0 + p.z * 13.0 + o.x)); p.z += aFlex * (0.036 * g + fl * cos(uTime * 4.3 + p.x * 11.0 + o.z)); return p; }
`;

// Grass bends along an arc and keeps its length (sliding the tips sideways is what makes grass look like rubber). Each tuft has its own stiffness, phase and lean;
// he pushes blades away and forward, they lie down underfoot and spring back past upright (uStep: x, z, strength, reach; uGo: which way he's moving).
const BLADE = /* glsl */`
uniform vec4 uStep[5]; uniform vec2 uGo;
vec3 blade(vec3 p, vec3 o, mat4 im, float f, out float gu){
  float r = wh(o.xz), ph = r * 6.283, g = gust(o.xz + (r - 0.5) * 0.9), fl = uTime * (2.7 + 2.1 * r) + ph + p.x * 9.0 + p.z * 11.0, an = atan(WD.y, WD.x) + (r - 0.5) * 1.0 + 0.22 * sin(uTime * 0.6 + ph); gu = g;
  vec2 dn = vec2(cos(an), sin(an)), B = dn * ((0.05 + 0.92 * g) * (0.75 + 0.5 * fract(r * 7.3)) + 0.12 * (0.3 + g) * sin(fl)) + vec2(-dn.y, dn.x) * 0.09 * (0.35 + g) * sin(fl * 0.73 + 1.3);
  if (abs(o.x - uStep[0].x) + abs(o.z - uStep[0].y) < 5.0){ vec2 push = vec2(0.0); float lie = 0.0;
    for (int i = 0; i < 5; i++){ vec2 d = o.xz - uStep[i].xy; float l = length(d), k = uStep[i].z * (1.0 - smoothstep(0.1, uStep[i].w * (0.85 + 0.3 * r), l)); push += d / max(l, 0.05) * k; lie = max(lie, k); }
    B = B * (1.0 - 0.8 * lie) + push * 1.3 + uGo * lie * 0.55; }
  float th = min(length(B), 1.45) * f; if (th < 0.002) return p; vec2 dir = normalize(B); float x = p.y * length(im[1].xyz) * (1.0 - cos(th)) / th; vec3 w = vec3(dir.x * x, 0.0, dir.y * x), a = im[0].xyz, c = im[2].xyz;
  p.x += dot(a, w) / dot(a, a); p.z += dot(c, w) / dot(c, c); p.y *= sin(th) / th; return p; }
`;
export function partGrass(m, {T, STEPS, GO}, f, decl = ''){ const was = m.onBeforeCompile; m.customProgramCacheKey = () => 'grass ' + f;
  m.onBeforeCompile = (sh, r) => { was && was.call(m, sh, r); Object.assign(sh.uniforms, {uTime:T, uStep:STEPS, uGo:GO});
    sh.vertexShader = GUST + decl + BLADE + sh.vertexShader.replace('#include <begin_vertex>', `float gu = 0.0, bf = ${f}; vec3 transformed = blade(position, instanceMatrix[3].xyz, instanceMatrix, bf, gu); vColor.rgb *= mix(vec3(0.6, 0.72, 0.55), vec3(0.94, 0.96, 0.93), smoothstep(0.0, 0.75, bf)) * mix(vec3(1.0), vec3(1.26, 1.22, 1.08), bf * gu);`); }; }   // bent blades catch the light: that's the sheen that runs with a gust

// a spray of leaves on a card, drawn once: white-ish leaves (tinted per tree), dark gaps between them
function sprayTexture(narrow){
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  for (let i = 0; i < 46; i++){
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * S * 0.36, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
    const L = S * (0.10 + rnd() * 0.06), W = L * (narrow ? 0.26 : 0.46), v = Math.round(120 + 135 * (i / 46) * (0.75 + rnd() * 0.25));
    g.save(); g.translate(x, y); g.rotate(a + (rnd() - 0.5) * 1.6);
    g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -W * 1.5, L, 0); g.quadraticCurveTo(0, W * 1.5, -L, 0);
    g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`; g.fill();
    g.strokeStyle = `rgba(60,60,40,.35)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-L * 0.9, 0); g.lineTo(L * 0.8, 0); g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// canopy: overlapping puffs, each covered in leaf cards; normals point out of the puff so the whole reads as one soft mass
function canopy(puffs, perPuff, size, y0, y1){
  const pos = [], nor = [], uv = [], col = [], flex = [], idx = [];
  const n = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), roll = new THREE.Quaternion(), cN = new THREE.Vector3(), mid = (y0 + y1) / 2;
  for (const [px, py, pz, r, sq = 1] of puffs) for (let i = 0; i < perPuff; i++){
    const t = (i + 0.5) / perPuff, ph = Math.acos(1 - 2 * t), th = i * 2.39996 + rnd() * 0.5; n.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    const rr = r * (0.78 + rnd() * 0.3), cx = px + n.x * rr, cy = py + n.y * rr * sq, cz = pz + n.z * rr, s = size * (0.75 + rnd() * 0.5);
    q.setFromUnitVectors(up, a.copy(n).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).multiplyScalar(0.9)).normalize()); roll.setFromAxisAngle(up, rnd() * 6.283); q.multiply(roll);
    cN.set(cx * 0.8, (cy - mid) * 1.1, cz * 0.8).normalize().lerp(n, 0.55).normalize();
    const lo = Math.min(1, Math.max(0, (cy - y0) / (y1 - y0))), inner = Math.min(1, Math.hypot(cx, cz) / 0.24), ao = (0.42 + 0.58 * lo) * (0.72 + 0.28 * inner) * (0.88 + rnd() * 0.24);
    const b = pos.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){ a.set(u * s, v * s, 0).applyQuaternion(q); pos.push(cx + a.x, cy + a.y, cz + a.z); nor.push(cN.x, cN.y, cN.z); uv.push((u + 1) / 2, (v + 1) / 2); col.push(ao, ao, ao); flex.push(0.35 + lo * 0.65); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFlex', new THREE.Float32BufferAttribute(flex, 1)); g.setIndex(idx); return g;
}
// trunk: a leaning, flaring tube plus a few limbs reaching into the canopy
function trunk(limbs){
  const pos = [], nor = [], uv = [], idx = [];
  const tube = (pts, r0, r1, seg) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), N = 7, fr = cv.computeFrenetFrames(N), b = pos.length / 3;
    for (let i = 0; i <= N; i++){ const t = i / N, p = cv.getPointAt(t), flare = i === 0 ? 1.55 : i === 1 ? 1.15 : 1, r = (r0 + (r1 - r0) * t) * (r0 > 0.03 ? flare : 1);
      for (let k = 0; k <= seg; k++){ const a = k / seg * 6.283, nn = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); pos.push(p.x + nn.x * r, p.y + nn.y * r, p.z + nn.z * r); nor.push(nn.x, nn.y, nn.z); uv.push(k / seg, t * 2); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < seg; k++){ const u = b + i * (seg + 1) + k; idx.push(u, u + 1, u + seg + 1, u + 1, u + seg + 2, u + seg + 1); } };
  limbs.forEach(l => tube(l.p, l.r[0], l.r[1], l.s || 7));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

// a stone: a ball cut by a handful of planes whose edges are rounded off, then roughened; paler and mossier on top, dark underneath
function rockGeo(k, detail){
  const planes = [...Array(10)].map((_, i) => { const y = 1 - 2 * (i + 0.5) / 10, a = i * 2.39996 + k * 1.7, s = Math.sqrt(1 - y * y); return [new THREE.Vector3(Math.cos(a) * s + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.4, Math.sin(a) * s + (rnd() - 0.5) * 0.5).normalize(), 0.52 + rnd() * 0.42]; });
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const P = g.attributes.position, d = new THREE.Vector3(), ph = k * 5.1, wob = (x, y, z, f) => Math.sin(x * f + ph) * Math.sin(y * f * 1.13 + ph * 2) * Math.sin(z * f * 0.93 + ph * 3);
  for (let i = 0; i < P.count; i++){ d.fromBufferAttribute(P, i).normalize(); let sum = 0;
    for (const [n, h] of planes){ const c = d.dot(n); if (c > 0.05) sum += Math.exp(-26 * h / c); }   // soft minimum over the cuts
    const R = Math.min(1.25, -Math.log(Math.max(sum, 1e-9)) / 26) * (1 + 0.06 * wob(d.x, d.y, d.z, 3.1) + 0.035 * wob(d.y, d.z, d.x, 8.3)); P.setXYZ(i, d.x * R, d.y * R, d.z * R); }
  g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2; g.translate(-cx, -cy, -cz); g.scale(2 / (b.max.x - b.min.x), 2 / (b.max.y - b.min.y), 2 / (b.max.z - b.min.z));   // fills -1..1
  g.computeVertexNormals(); const N3 = g.attributes.normal, col = [];
  for (let i = 0; i < P.count; i++){ const y = P.getY(i), up = Math.max(0, N3.getY(i)), ao = 0.5 + 0.5 * Math.min(1, Math.max(0, (y + 0.95) / 0.9)), t = ao * (0.86 + 0.2 * up), mo = Math.min(1, Math.max(0, (up - 0.72) * 3 + wob(P.getX(i), y, P.getZ(i), 4.7) * 1.4)) * 0.5;
    col.push(t * (1 - 0.3 * mo), t * (1 - 0.1 * mo), t * (1 - 0.52 * mo)); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// split a merged mesh into its separate lumps: [centre x, y, z, half width, half height, half depth]
export function pieces(mesh){
  mesh.updateWorldMatrix(true, false); const src = mesh.geometry, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({length:src.attributes.position.count}, (_, i) => new THREE.Vector3().fromBufferAttribute(src.attributes.position, i).applyMatrix4(mesh.matrixWorld).toArray()).flat(), 3)); if (src.index) g.setIndex(src.index.clone());
  const w = mergeVertices(g, 2e-3), P = w.attributes.position, I = w.index.array, up = [...Array(P.count).keys()], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < I.length; i += 3){ const a = find(I[i]); up[find(I[i + 1])] = a; up[find(I[i + 2])] = a; }
  const box = new Map(), p = new THREE.Vector3(); for (let i = 0; i < P.count; i++){ const k = find(i); if (!box.has(k)) box.set(k, new THREE.Box3()); box.get(k).expandByPoint(p.fromBufferAttribute(P, i)); }
  return [...box.values()].map(b => { const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return [c.x, c.y, c.z, s.x / 2, s.y / 2, s.z / 2]; });
}

export function applyLook(ctx){
  const {scene, r, info, placements, groundY, groundBase, maskAt, blocked, T, SUN_DIR, composer, grade, seeThrough, detailMat, TX, N, COARSE, STATIONS, STEPS, GO, SHORE} = ctx;
  const NEW = new THREE.Group(); NEW.name = 'Nature'; scene.add(NEW); const soft = [];   // leaves and grass: the ambient-occlusion pass skips them (it would redraw them all, as solid cards)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  // ---------------------------------------------------------- trees + bushes
  const leafMat = (map, glow) => { const m = new THREE.MeshStandardMaterial({map, vertexColors:true, alphaTest:0.42, side:THREE.DoubleSide, roughness:0.82, envMapIntensity:0.7});
    m.onBeforeCompile = sh => { sh.uniforms.uTime = T; sh.uniforms.uSunW = {value:SUN_DIR};
      sh.vertexShader = WIND + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = sway(position, instanceMatrix[3].xyz);');
      sh.fragmentShader = 'uniform vec3 uSunW;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')   // cards have no back: both faces take the puff's light
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 sv = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz); float back = pow(clamp(dot(normalize(vViewPosition), -sv) * 0.5 + 0.5, 0.0, 1.0), 3.0);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.45) * back * ${glow.toFixed(2)}; }`); };
    seeThrough(m); return m; };
  const depthMat = map => { const m = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map, alphaTest:0.42, side:THREE.DoubleSide});
    m.onBeforeCompile = sh => { sh.uniforms.uTime = T; sh.vertexShader = WIND + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = sway(position, instanceMatrix[3].xyz);'); }; return m; };
  const sprayA = sprayTexture(false), sprayB = sprayTexture(true), leafA = leafMat(sprayA, 0.55), leafB = leafMat(sprayB, 0.4), depA = depthMat(sprayA), depB = depthMat(sprayB);
  const bark = new THREE.MeshStandardMaterial({color:'#8a7768', map:TX.wood, roughness:0.95}); seeThrough(bark);
  const per = COARSE ? 26 : 46;
  const KIND = {   // unit height
    round: {leaf:canopy([[0, 0.66, 0, 0.21], [0.17, 0.57, 0.05, 0.15], [-0.16, 0.6, 0.07, 0.155], [0.03, 0.55, -0.18, 0.15], [-0.04, 0.82, 0.02, 0.14], [0.06, 0.6, 0.18, 0.13]], per, 0.085, 0.4, 0.98),
      wood:trunk([{p:[[0, -0.03, 0], [0.015, 0.18, 0.01], [-0.01, 0.4, 0], [0, 0.62, 0]], r:[0.038, 0.014], s:9}, {p:[[0, 0.3, 0], [0.08, 0.42, 0.02], [0.16, 0.55, 0.05]], r:[0.016, 0.006]}, {p:[[0, 0.34, 0], [-0.08, 0.46, 0.03], [-0.15, 0.58, 0.06]], r:[0.015, 0.006]}]), map:leafA, dep:depA},
    broad: {leaf:canopy([[0.02, 0.72, 0, 0.18, 0.8], [0.22, 0.64, 0.06, 0.15, 0.8], [-0.21, 0.66, -0.03, 0.16, 0.8], [0.02, 0.62, 0.21, 0.15, 0.8], [-0.03, 0.64, -0.2, 0.15, 0.8], [0.1, 0.86, -0.04, 0.11, 0.8]], per, 0.082, 0.48, 0.97),
      wood:trunk([{p:[[0, -0.03, 0], [-0.03, 0.2, 0.01], [0.02, 0.42, 0], [0.03, 0.66, 0]], r:[0.042, 0.014], s:9}, {p:[[0, 0.32, 0], [0.11, 0.47, 0.03], [0.21, 0.62, 0.06]], r:[0.018, 0.006]}, {p:[[0, 0.36, 0], [-0.1, 0.49, 0], [-0.2, 0.64, -0.03]], r:[0.018, 0.006]}, {p:[[0, 0.4, 0], [0, 0.5, 0.1], [0.02, 0.6, 0.2]], r:[0.014, 0.005]}]), map:leafA, dep:depA},
    tall: {leaf:canopy([[0, 0.26, 0, 0.1, 1.3], [0.01, 0.43, 0, 0.125, 1.3], [0, 0.61, 0.01, 0.11, 1.4], [0, 0.78, 0, 0.082, 1.5], [0, 0.93, 0, 0.045, 1.6]], per, 0.06, 0.1, 1.05),
      wood:trunk([{p:[[0, -0.03, 0], [0, 0.1, 0], [0, 0.3, 0], [0, 0.6, 0]], r:[0.026, 0.008], s:8}]), map:leafB, dep:depB}};
  const HUE = {tree_green:['#8fa84a', '#7f9c46', '#a2b356'], tree_orange:['#d9713a', '#c95a30', '#e08a45'], tree_yellow:['#e3ab3f', '#d99a35', '#e8bd58'], tall:['#5f7f46', '#557a48', '#6a8649'], bush:['#7f9646', '#93a552', '#6f8a45']};
  const isleOf = p => { let best = 0, bd = Infinity; info.islands.forEach((I, k) => { const d = Math.hypot((p.x - I.cen[0]) / I.a, (p.z - I.cen[1]) / I.b); if (d < bd){ bd = d; best = k; } }); return best; };
  const jobs = new Map(); let ti = 0;
  for (const name of ['tree_green', 'tree_orange', 'tree_yellow']) for (const p of placements[name] || []){
    const kind = name === 'tree_green' ? ['round', 'tall', 'broad', 'tall'][ti++ % 4] : name === 'tree_orange' ? 'broad' : ['round', 'broad'][ti++ % 2];
    const key = kind + isleOf(p); if (!jobs.has(key)) jobs.set(key, {kind, list:[]}); jobs.get(key).list.push({...p, hue:HUE[kind === 'tall' ? 'tall' : name]}); }
  for (const {kind, list} of jobs.values()){ const K = KIND[kind], im = new THREE.InstancedMesh(K.leaf, K.map, list.length), tr = new THREE.InstancedMesh(K.wood, bark, list.length);
    list.forEach((p, i) => { const s = p.h * (kind === 'tall' ? 1.25 : 1.12) * (0.92 + rnd() * 0.18); m4.compose(v.set(p.x, groundY(p.x, p.z) - 0.03, p.z), q.setFromEuler(e.set((rnd() - 0.5) * 0.07, rnd() * 6.283, (rnd() - 0.5) * 0.07)), sc.set(s, s * (0.95 + rnd() * 0.1), s));
      im.setMatrixAt(i, m4); tr.setMatrixAt(i, m4); im.setColorAt(i, c.set(p.hue[Math.floor(rnd() * p.hue.length)]).multiplyScalar(1.12)); });
    im.customDepthMaterial = K.dep; soft.push(im); for (const o of [im, tr]){ o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); NEW.add(o); } }
  const bushGeo = canopy([[0, 0.42, 0, 0.42, 0.95], [0.42, 0.32, 0.1, 0.32, 0.9], [-0.38, 0.34, -0.08, 0.33, 0.9], [0.05, 0.3, 0.38, 0.3, 0.9]], COARSE ? 16 : 30, 0.2, -0.05, 0.95);
  { const by = new Map(); for (const p of placements.bush || []){ const k = isleOf(p); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    for (const list of by.values()){ const im = new THREE.InstancedMesh(bushGeo, leafA, list.length); list.forEach((p, i) => { const s = p.h * (0.95 + rnd() * 0.3); m4.compose(v.set(p.x, groundY(p.x, p.z) - 0.05, p.z), q.setFromEuler(e.set(0, rnd() * 6.283, 0)), sc.setScalar(s)); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(HUE.bush[i % 3])); });
      im.customDepthMaterial = depA; soft.push(im); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); NEW.add(im); } }
  // ---------------------------------------------------------- meadow: taller blades in drifts, coloured like the ground they stand on
  { const B = 11, pos = [], col = [], flex = [], nor = [];
    for (let b = 0; b < B; b++){ const a = b / B * 6.283 + rnd() * 0.7, rr = rnd() * 0.09, h = 0.11 + rnd() * 0.13, lean = 0.25 + rnd() * 0.5, w = 0.011, bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, mx = bx + Math.cos(a) * h * lean * 0.35, mz = bz + Math.sin(a) * h * lean * 0.35, tx = bx + Math.cos(a) * h * lean, tz = bz + Math.sin(a) * h * lean;
      const P = [[bx - sx, 0, bz - sz, 0], [bx + sx, 0, bz + sz, 0], [mx + sx * 0.8, h * 0.58, mz + sz * 0.8, 0.5], [bx - sx, 0, bz - sz, 0], [mx + sx * 0.8, h * 0.58, mz + sz * 0.8, 0.5], [mx - sx * 0.8, h * 0.58, mz - sz * 0.8, 0.5], [mx - sx * 0.8, h * 0.58, mz - sz * 0.8, 0.5], [mx + sx * 0.8, h * 0.58, mz + sz * 0.8, 0.5], [tx, h, tz, 1]];
      for (const [x, y, z, f] of P){ pos.push(x, y, z); nor.push(0, 1, 0); flex.push(f * f * 0.75); const k = 0.5 + 0.62 * f; col.push(k * (1 + 0.12 * f), k, k * (1 - 0.25 * f)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFlex', new THREE.Float32BufferAttribute(flex, 1));
    const m = new THREE.MeshStandardMaterial({vertexColors:true, side:THREE.DoubleSide, roughness:0.85, envMapIntensity:0.6});
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    partGrass(m, {T, STEPS, GO}, 'min(1.0, sqrt(aFlex * 1.3334))', 'attribute float aFlex;\n');
    const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz), a = hash(ix, iz), b = hash(ix + 1, iz), cc = hash(ix, iz + 1), d = hash(ix + 1, iz + 1); return a + (b - a) * sx + (cc - a) * sz + (a - b - cc + d) * sx * sz; };
    const per2 = COARSE ? 9 : 26;
    for (const I of info.islands){ const want = Math.round(I.a * I.b * Math.PI * per2), im = new THREE.InstancedMesh(g, m, want); let n = 0;
      for (let t = 0; t < want * 1.6 && n < want; t++){ const x = I.cen[0] + (rnd() * 2 - 1) * I.a, z = I.cen[1] + (rnd() * 2 - 1) * I.b, h = groundBase(x, z); if (h < 0.46) continue; const mk = maskAt(x, z); if (mk[0] > 0.1 || mk[1] > 0.1) continue;
        const d = vn(x * 0.35 + 4, z * 0.35 + 9) * 0.6 + vn(x * 1.4, z * 1.4) * 0.4; if (rnd() > (d - 0.22) * 2.6 || STATIONS.some(S => Math.hypot(S.x - x, S.z - z) < 1.25) || blocked(x, z, 0.04)) continue; if (info.platforms.some(P => Math.abs(x - P.x) < P.hw + 0.15 && Math.abs(z - P.z) < P.hd + 0.15)) continue;
        const s = 0.65 + d * 0.75 + rnd() * 0.3; m4.compose(v.set(x, h - 0.01, z), q.setFromEuler(e.set(0, rnd() * 6.283, 0)), sc.set(s, s * (0.8 + rnd() * 0.5), s)); im.setMatrixAt(n, m4);
        im.setColorAt(n, c.setHSL(0.165 + rnd() * 0.05 + (d - 0.5) * 0.06, 0.55 + rnd() * 0.14, 0.27 + rnd() * 0.09)); n++; }
      im.count = n; im.receiveShadow = true; im.computeBoundingSphere(); NEW.add(im); soft.push(im); } }
  // ---------------------------------------------------------- rocks: the inland clusters, and the shore boulders re-cut in place of the model's faceted ones
  { const mat = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.93, envMapIntensity:0.7}); detailMat(mat, TX.plaster, 0.9, 0.9, 3.6);
    const kinds = [0, 1, 2, 3].map(k => rockGeo(k, COARSE ? 5 : 8)), put = kinds.map(() => new Map()), tint = ['#b9ad9b', '#a99f92', '#c4b69f', '#b0a493'];
    const add = (x, y, z, sx, sy, sz, yaw) => { const k = Math.floor(rnd() * kinds.length), I = isleOf({x, z}); if (!put[k].has(I)) put[k].set(I, []); put[k].get(I).push([x, y, z, sx, sy, sz, yaw]); };
    for (const p of placements.rocks || []){ const s = p.h * 0.62, y = (x, z) => groundY(x, z);   // one lead stone, two leaning in, inside the same collision circle
      add(p.x, y(p.x, p.z) + s * 0.42, p.z, s * 0.86, s * 0.95, s * 0.78, p.yaw);
      for (const [a, d, k] of [[p.yaw + 1.1, 0.78, 0.5], [p.yaw + 3.4, 0.74, 0.38]]){ const x = p.x + Math.sin(a) * s * d, z = p.z + Math.cos(a) * s * d; add(x, y(x, z) + s * k * 0.4, z, s * k * 1.1, s * k, s * k, a * 2.3); } }
    const shore = N('ShoreRocks'); if (shore){ for (const [x, y, z, sx, sy, sz] of SHORE) add(x, y, z, sx * 1.08, sy * 1.05, sz * 1.08, rnd() < 0.5 ? 0 : Math.PI); shore.visible = false; }
    put.forEach((by, k) => { for (const list of by.values()){ const im = new THREE.InstancedMesh(kinds[k], mat, list.length);
      list.forEach(([x, y, z, sx, sy, sz, yaw], i) => { m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), sc.set(sx, sy, sz)); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(tint[Math.floor(rnd() * tint.length)])); });
      im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); NEW.add(im); } }); }
  // ---------------------------------------------------------- life: gulls circling, leaves drifting past
  const gulls = []; { const wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.13, 0, 0, 0.15, s * 0.5, 0.05, 0.02, s * 0.5, 0.05, 0.02, 0, 0, 0.15, s * 0.52, 0.05, 0.1, s * 0.5, 0.05, 0.02, s * 0.52, 0.05, 0.1, s * 1.05, 0, 0.18], 3)); g.computeVertexNormals(); return g; };
    const mat = new THREE.MeshStandardMaterial({color:'#f6f3ea', side:THREE.DoubleSide, roughness:0.8}), body = new THREE.SphereGeometry(0.09, 8, 6).scale(1, 0.8, 3);
    for (let i = 0; i < 9; i++){ const g = new THREE.Group(), L = new THREE.Mesh(wing(-1), mat), R = new THREE.Mesh(wing(1), mat); g.add(new THREE.Mesh(body, mat), L, R); g.scale.setScalar(0.8 + rnd() * 0.4); NEW.add(g); gulls.push({g, L, R, cx:i < 4 ? 8 : 56, cz:i < 4 ? 4 : 2, rad:13 + rnd() * 14, y:9 + rnd() * 7, sp:0.16 + rnd() * 0.08, ph:rnd() * 6.283}); } }
  const NL = COARSE ? 60 : 160, drift = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.034), new THREE.MeshStandardMaterial({side:THREE.DoubleSide, roughness:0.8}), NL), DL = [...Array(NL)].map(() => [rnd() * 30, rnd() * 6, rnd() * 30, rnd() * 6.283]);
  DL.forEach((_, i) => drift.setColorAt(i, c.set(['#d9713a', '#e3ab3f', '#c95a30', '#b9a24a'][i % 4]))); drift.frustumCulled = false; NEW.add(drift); soft.push(drift);
  // ---------------------------------------------------------- picture: bloom on real highlights only, then the grade (in index.html)
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.22, 0.7, 1.0); { const size = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => size(Math.round(w / 2), Math.round(h / 2)); }   // a blur: half size is plenty
  composer.insertPass(bloom, composer.passes.indexOf(grade)); bloom.enabled = !COARSE;   // phones skip it
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.42;
  const update = (dt, time, cam) => {
    for (const b of gulls){ const a = time * b.sp + b.ph; b.g.position.set(b.cx + Math.cos(a) * b.rad, b.y + Math.sin(a * 2.3) * 0.8, b.cz + Math.sin(a) * b.rad * 0.8); b.g.rotation.set(0, -a + Math.PI, 0.28, 'YXZ'); const glide = Math.sin(time * 0.5 + b.ph) > 0.1 ? 0.1 : 0.55, f = Math.sin(time * 7 + b.ph) * glide; b.L.rotation.z = -f; b.R.rotation.z = f; }
    for (let i = 0; i < NL; i++){ const d = DL[i]; const wrap = (a, o) => o + ((a - o) % 30 + 45) % 30 - 15; const x = wrap(d[0] + time * 0.55 + Math.sin(time * 0.8 + d[3]) * 0.4, cam.position.x), z = wrap(d[2] + time * 0.22, cam.position.z), y = 0.6 + ((d[1] - time * 0.28 + Math.sin(time * 1.3 + d[3]) * 0.12) % 6 + 6) % 6; m4.compose(v.set(x, y, z), q.setFromEuler(e.set(time * 1.4 + d[3], time * 0.9 + d[3] * 2, time)), sc.setScalar(1)); drift.setMatrixAt(i, m4); }
    drift.instanceMatrix.needsUpdate = true; };
  return {update, NEW, bloom, soft, gulls, drift};
}
