// Shrinks the 3D world's model files for the web.
//
//   node scripts/optimize-world.mjs            optimize public/world/models in place
//   node scripts/optimize-world.mjs --force    also process files that already look optimized (only on fresh exports:
//                                              running it twice on the same file decimates it twice)
//
// For every .glb under public/world/models:
//  - props (one textured mesh each, from the image-to-3D tool) are decimated to a triangle budget
//    with meshoptimizer's simplifier (open UV-seam edges stay put), reordered for the GPU's vertex cache,
//    and their 2048² texture is resized, bled past its UV islands and re-encoded;
//  - everything (world.glb too) is packed with EXT_meshopt_compression: positions, UVs, colours and
//    indices stay lossless, normals become 8-bit octahedral (KHR_mesh_quantization).
// world.glb geometry is never simplified: the page rebuilds the walkable height grid from the island
// vertices (see "height + walkability" in public/world/index.html), so they must stay exactly where they are.
//
// The page decodes this with three.js's MeshoptDecoder. Files that already use EXT_meshopt_compression
// are skipped, so the script is safe to re-run after rebuilding only part of the kit.
// After running it, bump `const V` in public/world/index.html and the `v=` values in src/lib/world.ts.

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const ROOT = path.resolve("public/world/models");
const FORCE = process.argv.includes("--force");

// [triangle ratio, max error (fraction of the model's size), texture size]
// These meshes come from an image-to-3D tool: cut into many UV islands packed tightly in one atlas, with seam
// edges that don't pair up across the cut. So the simplifier keeps every open edge where it is (LockBorder):
// letting them move opens cracks you can see through. That caps the reduction at roughly a quarter to a third.
// 1024 is the floor for the textures: at 512 the islands' padding is too thin and colours bleed when mipmapped.
const PROPS = {
  tree_green: [0.35, 0.01, 1024],
  tree_orange: [0.35, 0.01, 1024],
  tree_yellow: [0.35, 0.01, 1024],
  bush: [0.3, 0.01, 1024],
  rocks: [0.3, 0.01, 1024],
  desk_eye: [0.35, 0.006, 1024],
  lamp_post: [0.35, 0.005, 1024],
  bench: [0.35, 0.005, 1024],
  crate: [0.4, 0.005, 1024],
  signpost: [0.4, 0.004, 1024],
  notice_board: [0.4, 0.004, 1024],
  owl_scribe: [0.4, 0.004, 1024],
  vault: [0.4, 0.004, 1024],
  furnace: [0.4, 0.004, 1024],
  lecture_block: [0.4, 0.003, 1024],
};

// Bleed each UV island's colour into the empty atlas space around it, so smaller mip levels (and the
// resize itself) average in the island's own colour instead of the gutter's.
function dilate(rgb, W, H, ch, uv, idx, passes = 24) {
  const mask = new Uint8Array(W * H);
  for (let t = 0; t < idx.length; t += 3) {
    const P = [0, 1, 2].map(k => [uv[idx[t + k] * 2] * W - 0.5, uv[idx[t + k] * 2 + 1] * H - 0.5]);
    const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])) - 1), x1 = Math.min(W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])) - 1), y1 = Math.min(H - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])) + 1);
    const d = (P[1][1] - P[2][1]) * (P[0][0] - P[2][0]) + (P[2][0] - P[1][0]) * (P[0][1] - P[2][1]);
    if (Math.abs(d) < 1e-12) continue;
    const tol = 1.5 / Math.sqrt(Math.abs(d));   // about a texel of slack around the edges
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = ((P[1][1] - P[2][1]) * (x - P[2][0]) + (P[2][0] - P[1][0]) * (y - P[2][1])) / d;
      const b = ((P[2][1] - P[0][1]) * (x - P[2][0]) + (P[0][0] - P[2][0]) * (y - P[2][1])) / d;
      if (a >= -tol && b >= -tol && 1 - a - b >= -tol) mask[y * W + x] = 1;
    }
  }
  let front = [];
  for (let i = 0; i < W * H; i++) if (!mask[i]) front.push(i);
  for (let pass = 0; pass < passes && front.length; pass++) {
    const fill = [];
    for (const i of front) {
      const x = i % W, y = (i / W) | 0; let n = 0, r = 0, g = 0, b = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if ((!dx && !dy) || xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx; if (mask[j] !== 1) continue; n++; r += rgb[j * ch]; g += rgb[j * ch + 1]; b += rgb[j * ch + 2];
      }
      if (n) fill.push(i, r / n, g / n, b / n);
    }
    for (let k = 0; k < fill.length; k += 4) { const i = fill[k]; rgb[i * ch] = fill[k + 1]; rgb[i * ch + 1] = fill[k + 2]; rgb[i * ch + 2] = fill[k + 3]; mask[i] = 2; }
    for (let k = 0; k < fill.length; k += 4) mask[fill[k]] = 1;
    front = front.filter(i => !mask[i]);
  }
}

const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error("not a GLB");
  let o = 12, json = null, bin = null;
  while (o < buf.length) {
    const len = buf.readUInt32LE(o), type = buf.readUInt32LE(o + 4), data = buf.subarray(o + 8, o + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    else if (type === 0x004e4942) bin = data;
    o += 8 + len;
  }
  return { json, bin };
}

// an accessor as a tightly packed typed array (copied)
function readAccessor(json, bin, i) {
  const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = COMP[a.componentType], n = NCOMP[a.type];
  const el = T.BYTES_PER_ELEMENT * n, stride = bv.byteStride || el, base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = new T(a.count * n), bytes = new Uint8Array(out.buffer);
  for (let k = 0; k < a.count; k++) bytes.set(bin.subarray(base + k * stride, base + k * stride + el), k * el);
  return out;
}

const pad4 = n => (n + 3) & ~3;

function writeGlb(json, binParts) {
  let len = 0;
  for (const p of binParts) len = pad4(len) + p.length;
  const bin = Buffer.alloc(pad4(len));
  let o = 0;
  const offsets = binParts.map(p => { o = pad4(o); bin.set(p, o); const at = o; o += p.length; return at; });
  return { bin, offsets };
}

async function processFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const src = fs.readFileSync(file);
  const { json, bin } = readGlb(src);
  if ((json.extensionsUsed || []).includes("EXT_meshopt_compression") && !FORCE) { console.log(`skip  ${rel} (already optimized)`); return; }
  const name = path.basename(file, ".glb"), plan = PROPS[name];

  // ---- gather everything as packed arrays, keyed by accessor
  const data = json.accessors.map((_, i) => readAccessor(json, bin, i));
  const role = new Map();   // accessor -> 'index' | attribute name
  for (const m of json.meshes || []) for (const p of m.primitives) {
    if (p.indices != null) role.set(p.indices, "index");
    for (const [k, v] of Object.entries(p.attributes)) role.set(v, k);
  }
  let trisBefore = 0, trisAfter = 0;
  const uvSets = [];   // original UVs + triangles, for dilate()

  // ---- props: decimate + reorder each primitive (each prop's accessors belong to one primitive)
  if (plan) {
    const [ratio, err] = plan;
    for (const m of json.meshes) for (const p of m.primitives) {
      if (p.attributes.TEXCOORD_0 != null) uvSets.push([data[p.attributes.TEXCOORD_0].slice(), Uint32Array.from(data[p.indices])]);
      const pos = data[p.attributes.POSITION], idx = new Uint32Array(data[p.indices]);
      trisBefore += idx.length / 3;
      const target = Math.floor((idx.length / 3) * ratio) * 3;
      let [simp] = MeshoptSimplifier.simplify(idx, pos, 3, target, err, ["LockBorder"]);
      simp = new Uint32Array(simp);
      const vcount = pos.length / 3;
      const [remap, unique] = MeshoptEncoder.reorderMesh(simp, true, false);   // rewrites simp in place
      for (const [attr, ai] of Object.entries(p.attributes)) {
        const old = data[ai], n = NCOMP[json.accessors[ai].type], out = new old.constructor(unique * n);
        for (let v = 0; v < vcount; v++) { const r = remap[v]; if (r !== 0xffffffff) for (let c = 0; c < n; c++) out[r * n + c] = old[v * n + c]; }
        data[ai] = out; json.accessors[ai].count = unique;
        if (attr === "POSITION") {
          const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
          for (let k = 0; k < out.length; k++) { const c = k % 3; mn[c] = Math.min(mn[c], out[k]); mx[c] = Math.max(mx[c], out[k]); }
          json.accessors[ai].min = mn; json.accessors[ai].max = mx;
        }
      }
      data[p.indices] = simp; json.accessors[p.indices].count = simp.length;
      json.accessors[p.indices].componentType = 5125;
      trisAfter += simp.length / 3;
    }
  }

  // ---- indices: 16-bit when they fit
  for (const [ai, r] of role) if (r === "index") {
    const a = json.accessors[ai], arr = data[ai];
    let max = 0; for (let k = 0; k < arr.length; k++) if (arr[k] > max) max = arr[k];
    if (max < 65535) { data[ai] = Uint16Array.from(arr); a.componentType = 5123; }
    else if (!(arr instanceof Uint32Array)) { data[ai] = Uint32Array.from(arr); a.componentType = 5125; }
    delete a.min; delete a.max;
  }

  // ---- images: resize + re-encode (props only)
  const images = (json.images || []).map(im => {
    const bv = json.bufferViews[im.bufferView];
    return bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  });
  if (plan) for (let i = 0; i < images.length; i++) {
    const size = plan[2];
    const { data: px, info } = await sharp(images[i]).resize(size, size, { fit: "inside", withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [uv, ix] of uvSets) dilate(px, info.width, info.height, info.channels, uv, ix);
    images[i] = await sharp(px, { raw: info }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    json.images[i].mimeType = "image/jpeg";
  }

  // ---- lay out: one bufferView per accessor / image; geometry meshopt-compressed into buffer 0,
  //      with buffer 1 as the (data-less) fallback the decoder expands into
  const views = [], parts = [];
  let fallback = 0, usesQuant = false;
  const addCompressed = (raw, count, stride, mode, filter, isAttr) => {
    fallback = pad4(fallback);
    const enc = MeshoptEncoder.encodeGltfBuffer(raw, count, stride, mode);
    const view = { buffer: 1, byteOffset: fallback, byteLength: raw.length,
      extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: 0, byteLength: enc.length, byteStride: stride, mode, count } } };
    if (filter) view.extensions.EXT_meshopt_compression.filter = filter;
    if (isAttr) view.byteStride = stride;
    fallback += raw.length;
    parts.push(enc); views.push(view);
    return views.length - 1;
  };
  const addRaw = raw => { parts.push(raw); views.push({ buffer: 0, byteOffset: 0, byteLength: raw.length }); return views.length - 1; };

  json.accessors.forEach((a, ai) => {
    const r = role.get(ai), arr = data[ai], n = NCOMP[a.type];
    a.byteOffset = 0;
    if (r === "index") {
      a.bufferView = addCompressed(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), arr.length, arr.BYTES_PER_ELEMENT, a.count % 3 === 0 ? "TRIANGLES" : "INDICES", null, false);
      // TRIANGLES only for triangle lists
      const prim = (json.meshes || []).flatMap(m => m.primitives).find(p => p.indices === ai);
      if (prim && prim.mode != null && prim.mode !== 4) views[a.bufferView].extensions.EXT_meshopt_compression.mode = "INDICES";
      return;
    }
    if (r === "NORMAL" && a.componentType === 5126 && a.type === "VEC3") {
      const src4 = new Float32Array(a.count * 4);
      for (let k = 0; k < a.count; k++) { src4[k * 4] = arr[k * 3]; src4[k * 4 + 1] = arr[k * 3 + 1]; src4[k * 4 + 2] = arr[k * 3 + 2]; }
      const oct = MeshoptEncoder.encodeFilterOct(src4, a.count, 4, 8);
      a.componentType = 5120; a.normalized = true; delete a.min; delete a.max; usesQuant = true;
      a.bufferView = addCompressed(oct, a.count, 4, "ATTRIBUTES", "OCTAHEDRAL", true);
      return;
    }
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), el = arr.BYTES_PER_ELEMENT * n;
    if (r && el % 4 === 0 && el <= 256) a.bufferView = addCompressed(bytes, a.count, el, "ATTRIBUTES", null, true);
    else a.bufferView = addRaw(bytes);
  });
  (json.images || []).forEach((im, i) => { im.bufferView = addRaw(images[i]); });

  const { bin: newBin, offsets } = writeGlb(json, parts);
  views.forEach((v, i) => {
    if (v.buffer === 0) v.byteOffset = offsets[i];
    else v.extensions.EXT_meshopt_compression.byteOffset = offsets[i];
  });
  json.bufferViews = views;
  json.buffers = [{ byteLength: newBin.length }, { byteLength: pad4(fallback), extensions: { EXT_meshopt_compression: { fallback: true } } }];
  const ext = new Set(json.extensionsUsed || []), req = new Set(json.extensionsRequired || []);
  ext.add("EXT_meshopt_compression"); req.add("EXT_meshopt_compression");
  if (usesQuant) { ext.add("KHR_mesh_quantization"); req.add("KHR_mesh_quantization"); }
  json.extensionsUsed = [...ext]; json.extensionsRequired = [...req];

  // ---- GLB container
  let js = Buffer.from(JSON.stringify(json), "utf8");
  js = Buffer.concat([js, Buffer.alloc(pad4(js.length) - js.length, 0x20)]);
  const total = 12 + 8 + js.length + 8 + newBin.length, out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(total, 8);
  out.writeUInt32LE(js.length, 12); out.writeUInt32LE(0x4e4f534a, 16); js.copy(out, 20);
  out.writeUInt32LE(newBin.length, 20 + js.length); out.writeUInt32LE(0x004e4942, 24 + js.length); newBin.copy(out, 28 + js.length);
  fs.writeFileSync(file, out);
  const mb = b => (b / 1048576).toFixed(2) + " MB";
  console.log(`done  ${rel}: ${mb(src.length)} -> ${mb(out.length)}` + (plan ? `, ${trisBefore} -> ${trisAfter} tris, texture ${plan[2]}px` : ""));
}

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith(".glb")) files.push(p); } })(ROOT);
for (const f of files) await processFile(f);
