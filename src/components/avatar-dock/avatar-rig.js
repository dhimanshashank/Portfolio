/* eslint-disable */
// Ported verbatim from prototypes/avatar/avatar.js (the rig used in the 3D world), with one change:
// asset URLs are passed in instead of resolved relative to the module, so they can come from
// public/ or the asset CDN. Keep the two in sync if the rig changes.
// Reusable avatar: loads the compressed rig, applies the face/eye/hair/look shaders, runs face, gaze, props and speech.
// Same systems as rig.html (rig.html itself is left untouched). Usage:
//   const av = await loadAvatar(); scene.add(av.root); av.play('idle'); ... av.update(dt, camera) every frame
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const LABELS = {idle:'Idle', walk:'Walk', wave:'Wave', cheer:'Cheer', 'stand-to-sit':'Sit down', 'sit-idle':'Sitting idle', 'sit-to-type':'Open laptop', type:'Typing', sip:'Sip coffee', 'sit-to-stand':'Stand up'};
const ONCE = new Set(['stand-to-sit', 'sit-to-type', 'sit-to-stand']);
const GROUP = {idle:'stand', walk:'stand', wave:'stand', cheer:'stand', 'stand-to-sit':'sit', 'sit-idle':'sit', 'sit-to-type':'sit', type:'sit', sip:'sit', 'sit-to-stand':'sit'};
const PROPS_FOR = {
  idle:[], walk:[], wave:[], cheer:[],
  'stand-to-sit':['Crate'], 'sit-to-stand':['Crate'],
  'sit-idle':['Crate','Laptop'], 'sit-to-type':['Crate','Laptop'], type:['Crate','Laptop'],
  sip:['Crate','Mug']};
const EXPR_FOR = {idle:'neutral', walk:'neutral', wave:'happy', cheer:'laugh', 'stand-to-sit':'neutral', 'sit-idle':'neutral', 'sit-to-type':'focused', type:'focused', sip:'content', 'sit-to-stand':'neutral'};
const PROP_LABELS = {Crate:'Crate', Laptop:'Laptop', Mug:'Mug'};

// ---------------------------------------------------------------- face state
const MORPHS = ['browUp_L','browUp_R','browDown_L','browDown_R','browInnerUp','cheekSquint_L','cheekSquint_R','mouthSmile_L','mouthSmile_R','mouthFrown_L','mouthFrown_R','mouthPucker','jawOpen'];
const LIDS = ['openU_L','openU_R','openL_L','openL_R','pupil'];
const ALL = [...MORPHS, ...LIDS];
const BASE = Object.fromEntries(ALL.map(k => [k, 0])); Object.assign(BASE, {openU_L:1, openU_R:1, openL_L:1, openL_R:1, pupil:1});
const P = o => Object.assign({}, BASE, o);
const both = (k, v) => ({[k + '_L']: v, [k + '_R']: v});
const EXPR = {
  neutral:  {v:P({...both('mouthSmile', 0.15)}), gaze:[0, 0]},
  happy:    {v:P({...both('mouthSmile', 0.85), ...both('cheekSquint', 0.55), ...both('browUp', 0.25), jawOpen:0.12, openU_L:1.0, openU_R:1.0, openL_L:0.75, openL_R:0.75}), gaze:[0, 0]},
  laugh:    {v:P({...both('mouthSmile', 1), ...both('cheekSquint', 1), ...both('browUp', 0.35), jawOpen:0.5, openU_L:0.6, openU_R:0.6, openL_L:0.38, openL_R:0.38}), gaze:[0, 0.1], osc:'laugh'},
  surprised:{v:P({...both('browUp', 1), browInnerUp:0.6, jawOpen:0.62, mouthPucker:0.3, openU_L:1.62, openU_R:1.62, openL_L:1.2, openL_R:1.2, pupil:0.8}), gaze:[0, 0]},
  focused:  {v:P({...both('browDown', 0.35), browInnerUp:0.1, mouthPucker:0.15, openU_L:0.88, openU_R:0.88, openL_L:0.9, openL_R:0.9}), gaze:[0, -0.75], lockGaze:true},
  thinking: {v:P({browUp_L:0.65, browDown_R:0.3, mouthSmile_L:0.25, mouthFrown_R:0.2, mouthPucker:0.25, openU_L:0.95, openU_R:0.9}), gaze:[0.6, 0.75], lockGaze:true},
  wink:     {v:P({mouthSmile_L:0.55, mouthSmile_R:0.85, cheekSquint_R:0.8, browDown_R:0.3, browUp_L:0.3, openU_R:0, openL_R:0, jawOpen:0.08}), gaze:[0, 0]},
  sad:      {v:P({browInnerUp:0.95, ...both('mouthFrown', 0.9), openU_L:0.86, openU_R:0.86}), gaze:[0, -0.5]},
  talk:     {v:P({...both('mouthSmile', 0.2), ...both('browUp', 0.1)}), gaze:[0, 0], osc:'talk'},
  content:  {v:P({...both('mouthSmile', 0.35), openU_L:0.8, openU_R:0.8, openL_L:0.92, openL_R:0.92}), gaze:[0, -0.2]},
  sleepy:   {v:P({openU_L:0.55, openU_R:0.6, openL_L:0.9, openL_R:0.9, browInnerUp:0.2, jawOpen:0.05}), gaze:[0, -0.3]},
};
const EXPR_LABELS = {neutral:'Neutral', happy:'Happy', laugh:'Laugh', surprised:'Surprised', focused:'Focused', thinking:'Thinking', wink:'Wink', sad:'Sad', talk:'Talk', content:'Content', sleepy:'Sleepy'};
const cur = {...BASE}, tgt = {...BASE};
let exprName = 'neutral', manual = null;   // manual slider overrides
let gazeNow = new THREE.Vector2(), gazeTgt = new THREE.Vector2();

const EYE_GLSL = /* glsl */`
vec2 e = vec2((vMapUv.x - 0.5) * 0.12, (0.5 - vMapUv.y) * 0.12);
const float HW = 0.051;
float s = clamp(e.x / HW, -1.0, 1.0); float q = max(1.0 - s * s, 0.0); float tlt = 0.0015 * s;
float top0 = 0.0172 * sqrt(q) + tlt; float bot0 = -0.0232 * pow(q, 0.62) + tlt; float cl = -0.006 * q + tlt;
float U = mix(cl, top0, uOpenU); float L = mix(cl, bot0, uOpenL);
float aa = fwidth(e.y) * 1.25 + 1e-5; float ax = fwidth(e.x) * 1.25 + 1e-5;
float inX = 1.0 - smoothstep(HW - ax, HW, abs(e.x));
float opening = inX * smoothstep(L - aa, L + aa, e.y) * (1.0 - smoothstep(U - aa, U + aa, e.y));
vec3 col = vec3(0.96, 0.94, 0.91);
float shade = (1.0 - 0.32 * smoothstep(0.008, 0.0, U - e.y)) * (1.0 - 0.12 * smoothstep(0.6, 1.0, abs(s)));
vec2 ic = vec2(-0.005 + uGaze.x * 0.017, -0.001 + uGaze.y * 0.009);
vec2 d = e - ic; float rr = length(d); float an = atan(d.y, d.x);
const float RI = 0.0275; float RP = 0.0145 * uPupil; float t = rr / RI;
float stri = 0.5 + 0.5 * sin(an * 37.0 + sin(an * 11.0) * 2.0) * sin(an * 23.0 + 1.3);
vec3 iris = vec3(0.052, 0.036, 0.030) * (0.8 + 0.4 * stri);
iris = mix(iris, vec3(0.13, 0.085, 0.06), 0.45 * smoothstep(0.85, 0.42, t));
iris = mix(iris, vec3(0.012, 0.009, 0.008), smoothstep(0.76, 1.0, t));
float ar = fwidth(rr) * 1.25 + 1e-5;
col = mix(col, iris, 1.0 - smoothstep(RI - ar, RI + ar, rr));
col = mix(col, vec3(0.004, 0.003, 0.003), 1.0 - smoothstep(RP - ar, RP + ar, rr));
col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0031, 0.0045, length(d - vec2(0.009, 0.010))));
col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0013, 0.002, length(d - vec2(-0.006, -0.007))));
col *= shade;
float th = 0.0026 + 0.0022 * smoothstep(-0.3, 1.0, s);
float lx = (1.0 - smoothstep(HW * 0.97 - ax, HW * 0.97, -e.x)) * (1.0 - smoothstep(HW - ax, HW, e.x));
float lash = lx * smoothstep(U - aa, U + aa, e.y) * (1.0 - smoothstep(U + th - aa, U + th + aa, e.y));
float sx = e.x / HW;
float qc = 1.0 - 0.95 * 0.95; float dU = (mix(-0.006 * qc, 0.0172 * sqrt(qc), uOpenU) - 0.0285 * sqrt(qc));
float zc = 0.0125 + (sx - 0.92) * 0.03 + dU; float ht = 0.0026 * clamp((1.16 - sx) / 0.24, 0.0, 1.0);
float flick = step(0.90, sx) * (1.0 - smoothstep(ht - aa, ht + aa, abs(e.y - zc)));
float lowl = inX * (1.0 - smoothstep(0.88, 0.95, abs(s))) * (1.0 - smoothstep(L - aa, L + aa, e.y)) * smoothstep(L - 0.0009 - aa, L - 0.0009 + aa, e.y) * step(0.02, uOpenL);
float lk = max(lash, flick);
col = mix(col, vec3(0.08, 0.05, 0.04), lk);
col = mix(col, vec3(0.25, 0.14, 0.10), lowl * (1.0 - opening));
float alpha = max(max(opening, lk), 0.45 * lowl);
diffuseColor = vec4(col, alpha * opacity);
`;
function eyeMaterial(src){
  const m = new THREE.MeshStandardMaterial({map:src.map, transparent:true, depthWrite:false, roughness:0.32, metalness:0});
  m.userData.u = {uOpenU:{value:1}, uOpenL:{value:1}, uGaze:{value:new THREE.Vector2()}, uPupil:{value:1}};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = 'uniform float uOpenU; uniform float uOpenL; uniform vec2 uGaze; uniform float uPupil;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', EYE_GLSL);
  };
  return m;
}

// ---------------------------------------------------------------- look: clothing tints through a mask + a global grade
const PALETTES = {
  hood:  {label:'Hoodie', items:{Cream:'#ece5d6', Teal:'#2a6f6c', Terracotta:'#c0613f', Navy:'#2d4466', Mustard:'#d4a23c', Sage:'#8da487'}},
  jeans: {label:'Jeans',  items:{Charcoal:'#34363b', Indigo:'#1e283d', Khaki:'#a08d6a', Black:'#1f1f23'}},
  shoes: {label:'Shoes',  items:{White:'#f3efe7', Clay:'#c9714b', Black:'#2a2a2e', Sage:'#9db39a'}},
  hair:  {label:'Hair',   items:{Black:'#1b1a1c', Espresso:'#30231c', Chestnut:'#5c3a26'}}};
const hex3 = h => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const look = {uMask:{value:null}, uSat:{value:1.18}, uCon:{value:1.06}, uSkinSat:{value:0.72}, uSkinLift:{value:0.8},
  uHood:{value:hex3(PALETTES.hood.items.Cream)}, uJeans:{value:hex3(PALETTES.jeans.items.Charcoal)},
  uShoes:{value:hex3(PALETTES.shoes.items.White)}, uScalp:{value:new THREE.Vector3(0.64, 0.44, 0.34)}, uHair:{value:hex3(PALETTES.hair.items.Black)}};
const HAIR_FNS = /* glsl */`
varying vec3 vBind;
float hh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hh(vec3(i, 0.0)), b = hh(vec3(i + vec2(1.0, 0.0), 0.0)), c = hh(vec3(i + vec2(0.0, 1.0), 0.0)), d = hh(vec3(i + vec2(1.0, 1.0), 0.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float strands(vec3 p){   // short hair growing downward: streaks around the head's vertical axis, stretched along height
  float az = atan(p.x, -(p.z + 0.01)) * 0.16;
  return 0.55 * vn(vec2(az * 260.0, p.y * 38.0)) + 0.3 * vn(vec2(az * 640.0, p.y * 90.0)) + 0.15 * vn(vec2(az * 1500.0, p.y * 160.0));
}
float hairStr = 0.0; float hairCap = 0.0;
`;
const LOOK_GLSL = /* glsl */`
#include <map_fragment>
vec4 mk = texture2D(uMask, vMapUv);
vec3 sr = pow(max(diffuseColor.rgb, 0.0), vec3(1.0 / 2.2));
float Ls = dot(sr, vec3(0.3, 0.59, 0.11));
vec3 g = sr;
g = mix(g, uHood  * pow(Ls / 0.674, 0.9),  mk.r);   // keep the painted folds, change the dye
g = mix(g, uJeans * pow(Ls / 0.120, 0.35) * 0.85, mk.g);
g = mix(g, uShoes * pow(Ls / 0.758, 0.9),  mk.b);
g = mix(g, uHair  * pow(Ls / 0.226, 0.62), mk.a);
float L2 = dot(g, vec3(0.3, 0.59, 0.11));
float cloth = clamp(mk.r + mk.g + mk.b + mk.a, 0.0, 1.0);
g = mix(vec3(L2), g, mix(1.0 + (uSat - 1.0) * 0.45, uSat, cloth));   // skin gets a gentler boost
g = (g - 0.5) * uCon + 0.5;
// fade haircut: behind the cheeks the hair thins to stubble, then skin, toward the nape and jaw line
float rearW = smoothstep(0.07, -0.01, vBind.z);
float dens = smoothstep(1.255, 1.335, vBind.y);   // short fade at the nape, below the locks
float fadeAmt = mk.a * rearW * (1.0 - dens);
float stub = hh(floor(vBind * 1300.0));
float cov = 1.0 - fadeAmt * (1.0 - 0.55 * step(0.6 + 0.35 * fadeAmt, stub));
g = mix(uScalp, g, clamp(cov, 0.0, 1.0));
// strand texture on the short back and sides (below the sculpted curls)
hairCap = mk.a * rearW * smoothstep(1.67, 1.58, vBind.y) * (1.0 - fadeAmt);
hairStr = strands(vBind);
g *= mix(1.0, 0.7 + 0.7 * hairStr, hairCap);
// skin (wherever no clothing or hair is painted): a little fairer and calmer than the painted texture —
// less saturated, mid-tones lifted while the beard and brows stay dark
float skin = 1.0 - cloth;
g = mix(g, mix(vec3(dot(g, vec3(0.3, 0.59, 0.11))), g, uSkinSat), skin);
g = mix(g, pow(max(g, 0.0), vec3(uSkinLift)), skin);
diffuseColor.rgb = pow(max(g, 0.0), vec3(2.2));
`;
const HAIR_BUMP = /* glsl */`
#include <normal_fragment_maps>
if (hairCap > 0.001){   // bump the strands so the rim lights pick them out
  float hb = hairStr * 0.0011 * hairCap;
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
  vec2 dh = vec2(dFdx(hb), dFdy(hb));
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
  float det = dot(dpx, r1) * faceDirection;
  vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
  normal = normalize(abs(det) * normal - grad);
}
`;
// thin hair locks over the back/sides: uv.x = lock index + position around the strand, uv.y = root -> tip
function lockMaterial(m){
  m.roughness = 0.5; m.metalness = 0; m.map = null; m.color.set(0xffffff);
  m.defines = {...(m.defines || {}), USE_UV: ''};
  m.onBeforeCompile = sh => {
    sh.uniforms.uHair = look.uHair; sh.uniforms.uCon = look.uCon;
    sh.fragmentShader = 'uniform vec3 uHair; uniform float uCon;\n' + HAIR_FNS.replace('varying vec3 vBind;', '') +
      sh.fragmentShader.replace('#include <map_fragment>', `
float lid = floor(vUv.x), ar = fract(vUv.x), lv = vUv.y;
float lr = hh(vec3(lid, 3.1, 7.7));
float across = cos(6.2832 * ar);                                 // -1..1 across the strand (top and underside)
float str = 0.6 * vn(vec2(across * 7.0 + lr * 40.0, lv * 2.5)) + 0.4 * vn(vec2(across * 19.0 + lr * 17.0, lv * 6.0));
vec3 hc = uHair * (0.62 + 0.62 * str) * (0.88 + 0.24 * lr);
hc *= mix(0.55, 1.0, smoothstep(0.0, 0.25, lv));                // darker where it tucks under the curls
hc *= 1.0 - 0.35 * smoothstep(0.55, 1.0, abs(across));          // soft edges so neighbours separate
hc = (hc - 0.5) * uCon + 0.5;
diffuseColor.rgb = pow(max(hc, 0.0), vec3(2.2));
float lockStr = str;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = 0.62 - 0.24 * lockStr;');
  };
  m.needsUpdate = true;
}
function lookMaterial(m){
  m.roughness = 0.55; m.metalness = 0;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, look);
    sh.vertexShader = 'varying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    sh.fragmentShader = 'uniform sampler2D uMask; uniform float uSat; uniform float uCon; uniform float uSkinSat; uniform float uSkinLift; uniform vec3 uHood; uniform vec3 uJeans; uniform vec3 uShoes; uniform vec3 uHair; uniform vec3 uScalp;\n' + HAIR_FNS +
      sh.fragmentShader.replace('#include <map_fragment>', LOOK_GLSL)
        .replace('#include <normal_fragment_maps>', HAIR_BUMP)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, mk.r); roughnessFactor = mix(roughnessFactor, 0.78, mk.g); roughnessFactor = mix(roughnessFactor, 0.62, mk.b); roughnessFactor = mix(roughnessFactor, 0.5, mk.a); roughnessFactor = mix(roughnessFactor, 0.66 - 0.26 * hairStr, hairCap);');
  };
  m.needsUpdate = true;
}
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const VIS = {a:{j:.55, s:.1}, e:{j:.3, s:.45}, i:{j:.22, s:.55}, y:{j:.22, s:.5}, o:{j:.42, p:.55}, u:{j:.15, p:.85}, w:{j:.12, p:.8},
  m:{j:0, c:1}, b:{j:0, c:1}, p:{j:0, c:1}, f:{j:.08, s:.15}, v:{j:.08, s:.15}, ' ':{j:.03}, def:{j:.18}};
function buildVisemes(text){
  const seq = [], words = []; let t = 0; const s = text.toLowerCase();
  for (let i = 0; i < s.length; i++){
    const ch = s[i]; let v, d;
    if (i > 0 && ch === s[i - 1] && /[a-z]/.test(ch)) continue;
    if (/[.!?]/.test(ch)){ v = {j:.02}; d = .32; }
    else if (/[,;:]/.test(ch)){ v = {j:.03}; d = .18; }
    else if (ch === ' '){ v = VIS[' ']; d = .05; }
    else if (/[aeiouy]/.test(ch)){ v = VIS[ch]; d = .12; }
    else if (/[a-z0-9]/.test(ch)){ v = VIS[ch] || VIS.def; d = .07; }
    else continue;
    if (ch !== ' ' && (i === 0 || s[i - 1] === ' ')) words.push({ci:i, t});
    seq.push({t, d, v}); t += d;
  }
  return {seq, words, dur:t};
}

export async function loadAvatar({url, maskUrl, onProgress}){
  const mask = await new THREE.TextureLoader().loadAsync(maskUrl);
  mask.flipY = false; mask.colorSpace = THREE.NoColorSpace; look.uMask.value = mask;
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress);
  const root = new THREE.Group(), model = g.scene, morphMeshes = [], eyes = {}, props = {};
  model.traverse(o => {
    if (o.isMesh){ o.castShadow = !/^Eye|Mouth|Teeth|Tongue/.test(o.name); o.receiveShadow = o.name === 'Crate'; o.frustumCulled = false; }
    if (o.isMesh && o.morphTargetDictionary) morphMeshes.push(o);
  });
  for (const n of ['EyeL', 'EyeR']){ const o = model.getObjectByName(n); o.material = eyeMaterial(o.material); o.renderOrder = 2; eyes[n] = o; }
  for (const n of Object.keys(PROP_LABELS)) props[n] = {obj:model.getObjectByName(n), on:false, k:0};
  const lid = model.getObjectByName('LaptopLid'), head = model.getObjectByName('mixamorigHead');
  root.add(model); model.updateMatrixWorld(true);
  const body = model.getObjectByName('AvatarBody');
  lookMaterial(body.material);
  const locks = model.getObjectByName('HairLocks');
  if (locks) locks.traverse(o => { if (o.isMesh){ o.material = o.material.clone(); lockMaterial(o.material); } });
  const box = new THREE.Box3().setFromObject(body, true), size = box.getSize(new THREE.Vector3());
  const fitScale = 1.75 / size.y; model.scale.multiplyScalar(fitScale);
  model.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(body, true);
  model.position.y -= b2.min.y; model.position.x -= (b2.min.x + b2.max.x) / 2; model.position.z -= (b2.min.z + b2.max.z) / 2;
  model.updateMatrixWorld(true);
  const eyeLocal = new THREE.Vector3(0, 1.3725, 0.20).applyMatrix4(model.matrixWorld).applyMatrix4(head.matrixWorld.clone().invert());
  const hq = head.getWorldQuaternion(new THREE.Quaternion()).invert();
  const headAxes = {f:new THREE.Vector3(0,0,1).applyQuaternion(hq), u:new THREE.Vector3(0,1,0).applyQuaternion(hq), l:new THREE.Vector3(1,0,0).applyQuaternion(hq)};

  // ── procedural head accessories (measured from the live rig bounds, zero extra GLB bytes)
  const eyeBoxL = new THREE.Box3().setFromObject(eyes.EyeL, true);
  const eyeBoxR = new THREE.Box3().setFromObject(eyes.EyeR, true);
  const hairBox = locks ? new THREE.Box3().setFromObject(locks, true) : b2;
  const eyeCL = eyeBoxL.getCenter(new THREE.Vector3());
  const eyeCR = eyeBoxR.getCenter(new THREE.Vector3());
  const eyeMid = eyeCL.clone().add(eyeCR).multiplyScalar(0.5);
  const eyeSpan = Math.max(0.08, Math.abs(eyeCL.x - eyeCR.x));
  const headWorldScale = new THREE.Vector3();
  head.getWorldScale(headWorldScale);
  const invHS = headWorldScale.y > 1e-4 ? 1 / headWorldScale.y : 1;

  // Upright world-meter coordinate frame attached directly to the head bone, origin at eye-bridge centre.
  const headAnchor = new THREE.Group();
  headAnchor.name = 'HeadAccessories';
  headAnchor.position.copy(eyeMid).applyMatrix4(head.matrixWorld.clone().invert());
  headAnchor.quaternion.copy(hq);
  headAnchor.scale.setScalar(invHS);
  head.add(headAnchor);

  const headHalfW = Math.max(0.18, Math.max(Math.abs(hairBox.min.x - eyeMid.x), Math.abs(hairBox.max.x - eyeMid.x)));
  const crownTopY = Math.max(0.24, Math.max(hairBox.max.y, b2.max.y) - eyeMid.y) + 0.022;
  const faceFrontZ = Math.max(eyeBoxL.max.z, eyeBoxR.max.z) - eyeMid.z + 0.022;
  const earZ = -0.14;
  const earY = -0.02;

  // 1) Minimalist architectural glasses (graphite wire + subtle warm-tinted glass)
  const glasses = new THREE.Group();
  glasses.name = 'Glasses';
  const frameMat = new THREE.MeshStandardMaterial({color: 0x262320, roughness: 0.34, metalness: 0.65});
  const accentMat = new THREE.MeshStandardMaterial({color: 0xce4a0d, roughness: 0.42, metalness: 0.18});
  const lensMat = new THREE.MeshStandardMaterial({color: 0xf6f2e8, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.18, depthWrite: false});
  const rimR = eyeSpan * 0.34;
  const rimT = 0.0065;
  const rimGeo = new THREE.TorusGeometry(rimR, rimT, 12, 32);
  const lensGeo = new THREE.CircleGeometry(rimR - rimT * 0.5, 28);
  for (const sgn of [-1, 1]){
    const x = sgn * (eyeSpan * 0.5);
    const rim = new THREE.Mesh(rimGeo, frameMat);
    rim.position.set(x, 0, faceFrontZ);
    glasses.add(rim);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(x, 0, faceFrontZ - 0.001);
    glasses.add(lens);
    // Temple arm reaching cleanly back over the ear
    const armLen = Math.max(0.16, faceFrontZ - earZ + 0.02);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, armLen, 8), frameMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(sgn * (eyeSpan * 0.5 + rimR), 0.006, faceFrontZ - armLen * 0.5);
    glasses.add(arm);
    // Tiny vermilion hinge accent dot
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.014), accentMat);
    hinge.position.set(sgn * (eyeSpan * 0.5 + rimR), 0.006, faceFrontZ);
    glasses.add(hinge);
  }
  const bridgeW = Math.max(0.014, eyeSpan - rimR * 2 + 0.008);
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, bridgeW, 8), frameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.012, faceFrontZ + 0.004);
  glasses.add(bridge);
  glasses.visible = false;
  headAnchor.add(glasses);
  props.Glasses = {obj: glasses, on: false, k: 0};

  // 2) Studio over-ear headphones (matte charcoal band + soft ear cushions + vermilion trim rings)
  const headphones = new THREE.Group();
  headphones.name = 'Headphones';
  const bandMat = new THREE.MeshStandardMaterial({color: 0x22201e, roughness: 0.45, metalness: 0.25});
  const padMat = new THREE.MeshStandardMaterial({color: 0x161413, roughness: 0.82, metalness: 0.04});
  const cupX = headHalfW + 0.018;
  const bandPts = [];
  for (let i = 0; i <= 20; i++){
    const a = Math.PI * (i / 20); // 0 -> PI across top of head
    bandPts.push(new THREE.Vector3(
      Math.cos(a) * (cupX + 0.006),
      earY + Math.sin(a) * (crownTopY - earY),
      earZ + Math.sin(a) * 0.03
    ));
  }
  const bandCurve = new THREE.CatmullRomCurve3(bandPts);
  const bandMesh = new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 28, 0.017, 10, false), bandMat);
  headphones.add(bandMesh);
  const cupGeo = new THREE.CylinderGeometry(0.068, 0.064, 0.042, 24);
  const padGeo = new THREE.TorusGeometry(0.064, 0.017, 12, 24);
  const ringGeo = new THREE.TorusGeometry(0.056, 0.0055, 10, 24);
  for (const sgn of [-1, 1]){
    const cup = new THREE.Mesh(cupGeo, bandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sgn * (cupX + 0.016), earY, earZ);
    headphones.add(cup);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.y = Math.PI / 2;
    pad.position.set(sgn * (cupX - 0.003), earY, earZ);
    headphones.add(pad);
    const ring = new THREE.Mesh(ringGeo, accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(sgn * (cupX + 0.038), earY, earZ);
    headphones.add(ring);
  }
  headphones.visible = false;
  headAnchor.add(headphones);
  props.Headphones = {obj: headphones, on: false, k: 0};

  // Smooth outfit dye targets (lerped every frame so route transitions feel organic)
  const lookTarget = {
    hood: look.uHood.value.clone(),
    jeans: look.uJeans.value.clone(),
    shoes: look.uShoes.value.clone(),
  };
  const mixer = new THREE.AnimationMixer(model), actions = {};
  for (const clip of g.animations){
    const a = mixer.clipAction(clip);
    if (ONCE.has(clip.name)){ a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    actions[clip.name] = a;
  }

  const cur = {...BASE}, tgt = {...BASE};
  let current = null, exprName = 'neutral', oscT = 0, blinkT = 2, blinkK = 0, blinkPhase = -1, wanderT = 0, speech = null, speakW = 0;
  const wanderTgt = new THREE.Vector2(), gazeNow = new THREE.Vector2(), gazeTgt = new THREE.Vector2(), headYP = new THREE.Vector2();
  const vis = {j:0, p:0, s:0, c:0};
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion();

  const av = {root, model, mixer, actions, props, fitScale, look, walkSpeed:0.977 * fitScale,
    gazeMode:'camera', gazeTarget:new THREE.Vector3(), headFollow:true, autoProps:true, matchExpr:true, blink:true,
    get current(){ return current; }, get clipName(){ return current ? current.getClip().name : null; }};

  av.setLook = ({hood, jeans, shoes} = {}) => {
    const resolve = (group, val) => {
      if (!val) return null;
      const hex = PALETTES[group]?.items?.[val] || (val.startsWith('#') ? val : null);
      return hex ? hex3(hex) : null;
    };
    const h = resolve('hood', hood), j = resolve('jeans', jeans), s = resolve('shoes', shoes);
    if (h) lookTarget.hood.copy(h);
    if (j) lookTarget.jeans.copy(j);
    if (s) lookTarget.shoes.copy(s);
  };
  av.setExpr = n => { exprName = n; Object.assign(tgt, EXPR[n].v); };
  av.play = (n, fade = 0.35, timeScale = 1) => {
    const next = actions[n]; if (!next) return null;
    next.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(1).play();
    if (current && current !== next) current.crossFadeTo(next, fade, false);
    current = next;
    if (av.autoProps){ const want = PROPS_FOR[n] || []; for (const k in props) props[k].on = want.includes(k); }
    if (av.matchExpr) av.setExpr(EXPR_FOR[n] || 'neutral');
    return next;
  };
  av.say = (text, voice = false) => {
    if (!text.trim()) return;
    speech = {...buildVisemes(text), t:0, active:true, voice:false, ended:false};
    const synth = window.speechSynthesis;
    if (voice && synth && window.SpeechSynthesisUtterance){
      synth.cancel(); const sp = speech; sp.active = false; sp.voice = true;
      const u = new SpeechSynthesisUtterance(text);
      u.onstart = () => { sp.active = true; sp.t = 0; };
      u.onboundary = e => { if (e.name === 'word'){ const w = sp.words.find(w => w.ci >= e.charIndex); if (w) sp.t = w.t; } };
      u.onend = u.onerror = () => { sp.ended = true; sp.active = true; sp.t = Math.max(sp.t, sp.dur); };
      synth.speak(u);
      setTimeout(() => { if (!sp.active){ sp.active = true; sp.voice = false; } }, 700);
    }
  };

  function updateSpeech(dt, out){
    let v = null;
    if (speech && speech.active){
      speech.t += dt;
      if (speech.voice && !speech.ended && speech.t >= speech.dur) speech.t = speech.dur - 0.13;
      if (speech.t < speech.dur) v = speech.seq.find(q => speech.t < q.t + q.d) || null; else speech = null;
    }
    const k = 1 - Math.exp(-dt * 26), w = v ? v.v : {};
    vis.j += ((w.j || 0) - vis.j) * k; vis.p += ((w.p || 0) - vis.p) * k; vis.s += ((w.s || 0) - vis.s) * k; vis.c += ((w.c || 0) - vis.c) * k;
    speakW += ((speech ? 1 : 0) - speakW) * (1 - Math.exp(-dt * 10));
    if (speakW < 0.002) return;
    out.jawOpen = out.jawOpen * (1 - speakW) + vis.j * (1 - vis.c * 0.9) * speakW;
    out.mouthPucker = Math.max(out.mouthPucker * (1 - speakW), vis.p * speakW);
    out.mouthSmile_L += vis.s * 0.55 * speakW; out.mouthSmile_R += vis.s * 0.55 * speakW;
    out.browUp_L += vis.j * 0.22 * speakW; out.browUp_R += vis.j * 0.2 * speakW;
  }
  function updateGaze(dt, cam){
    const ex = EXPR[exprName];
    const eyeW = tmpV.copy(eyeLocal).applyMatrix4(head.matrixWorld);
    let target = null;
    if (av.gazeMode === 'camera') target = tmpV2.copy(cam.position);
    else if (av.gazeMode === 'target') target = tmpV2.copy(av.gazeTarget);
    let gx = 0, gy = 0;
    if (target){
      const d = target.sub(eyeW).applyQuaternion(head.getWorldQuaternion(tmpQ).invert());
      const f = d.dot(headAxes.f), l = d.dot(headAxes.l), u = d.dot(headAxes.u);
      gx = Math.atan2(l, Math.max(0.05, f)); gy = Math.atan2(u, Math.max(0.05, f));
    } else {
      wanderT -= dt; if (wanderT <= 0){ wanderT = 0.7 + Math.random() * 1.8; wanderTgt.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.45); }
      gx = wanderTgt.x; gy = wanderTgt.y;
    }
    const lock = ex.lockGaze;
    let ex_ = lock ? ex.gaze[0] * 0.45 : gx, ey_ = lock ? ex.gaze[1] * 0.45 : gy;
    if (!lock){ ex_ += ex.gaze[0] * 0.1; ey_ += ex.gaze[1] * 0.12; }
    const hf = av.headFollow && !lock && av.gazeMode !== 'wander';
    const hy = hf ? THREE.MathUtils.clamp(ex_ * 0.45, -0.32, 0.32) : 0, hp = hf ? THREE.MathUtils.clamp(ey_ * 0.35, -0.2, 0.2) : 0;
    headYP.x += (hy - headYP.x) * (1 - Math.exp(-dt * 5)); headYP.y += (hp - headYP.y) * (1 - Math.exp(-dt * 5));
    gazeTgt.set(THREE.MathUtils.clamp((ex_ - headYP.x) / 0.42, -1, 1), THREE.MathUtils.clamp((ey_ - headYP.y) / 0.35, -1, 1));
    const jump = gazeTgt.distanceTo(gazeNow);
    gazeNow.lerp(gazeTgt, 1 - Math.exp(-dt * 22));
    if (jump > 0.9 && blinkPhase < 0 && Math.random() < 0.5) blinkPhase = 0;
    if (Math.abs(headYP.x) + Math.abs(headYP.y) > 1e-4){
      const pq = head.parent.getWorldQuaternion(tmpQ), hw = head.getWorldQuaternion(tmpQ2);
      const lat = headAxes.l.clone().applyQuaternion(hw);
      const qw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), headYP.x).multiply(new THREE.Quaternion().setFromAxisAngle(lat, -headYP.y));
      head.quaternion.copy(pq.clone().invert().multiply(qw).multiply(hw));
    }
  }
  function updateFace(dt){
    oscT += dt;
    const k = 1 - Math.exp(-dt * 11);
    for (const n of ALL) cur[n] += (tgt[n] - cur[n]) * k;
    const ex = EXPR[exprName], out = {...cur};
    if (ex.osc === 'talk'){
      const s1 = Math.sin(oscT * 11.0) * 0.5 + 0.5, s2 = Math.sin(oscT * 4.3 + 1) * 0.5 + 0.5, s3 = Math.sin(oscT * 17.0) * 0.5 + 0.5;
      out.jawOpen += 0.08 + 0.35 * s1 * s2; out.mouthPucker += 0.25 * (1 - s2) * s3;
    }
    if (ex.osc === 'laugh'){ const s1 = Math.abs(Math.sin(oscT * 8.5)); out.jawOpen += 0.25 * s1 - 0.1; out.cheekSquint_L += 0.1 * s1; out.cheekSquint_R += 0.1 * s1; }
    updateSpeech(dt, out);
    if (av.blink){
      blinkT -= dt;
      if (blinkT <= 0 && blinkPhase < 0){ blinkPhase = 0; blinkT = 2.2 + Math.random() * 3.5; if (Math.random() < 0.18) blinkT = 0.28; }
    }
    if (blinkPhase >= 0){
      blinkPhase += dt; const c = 0.07, o = 0.11;
      blinkK = blinkPhase < c ? blinkPhase / c : 1 - (blinkPhase - c) / o;
      if (blinkPhase > c + o){ blinkPhase = -1; blinkK = 0; }
    }
    const bk = ease(blinkK);
    for (const m of morphMeshes){
      const d = m.morphTargetDictionary, inf = m.morphTargetInfluences;
      for (const n of MORPHS) if (d[n] !== undefined) inf[d[n]] = Math.max(0, Math.min(1, out[n]));
    }
    for (const [n, side] of [['EyeL', 'L'], ['EyeR', 'R']]){
      const u = eyes[n].material.userData.u;
      u.uOpenU.value = out['openU_' + side] * (1 - bk); u.uOpenL.value = out['openL_' + side] * (1 - bk);
      u.uPupil.value = out.pupil; u.uGaze.value.set((side === 'L' ? 1 : -1) * gazeNow.x, gazeNow.y);
    }
  }
  function updateProps(dt){
    for (const n in props){
      const p = props[n]; if (!p.obj) continue;
      p.k += ((p.on ? 1 : 0) - p.k) * (1 - Math.exp(-dt * 10));
      if (Math.abs(p.k - (p.on ? 1 : 0)) < 0.002) p.k = p.on ? 1 : 0;
      p.obj.visible = p.k > 0.01;
      const s = Math.max(0.001, p.on ? 0.85 + 0.15 * p.k : p.k);
      if (n === 'Crate') p.obj.scale.set(1, s, 1); else p.obj.scale.setScalar(s);
    }
    if (lid && current){
      const c = current.getClip().name; let deg = 0;
      if (c === 'type') deg = 108;
      else if (c === 'sit-to-type') deg = 108 * ease((current.time / current.getClip().duration - 0.15) / 0.6);
      lid.rotation.x += (THREE.MathUtils.degToRad(deg) - lid.rotation.x) * (1 - Math.exp(-dt * 12));
    }
  }
  function updateLook(dt){
    const k = 1 - Math.exp(-dt * 4.2);
    look.uHood.value.lerp(lookTarget.hood, k);
    look.uJeans.value.lerp(lookTarget.jeans, k);
    look.uShoes.value.lerp(lookTarget.shoes, k);
  }
  // advance animation, then face/eyes/props. Move av.root yourself before calling.
  av.update = (dt, cam) => { mixer.update(dt); root.updateMatrixWorld(true); updateGaze(dt, cam); updateFace(dt); updateProps(dt); updateLook(dt); };
  return av;
}
