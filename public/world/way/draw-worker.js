// Draws the way in: a sheet of paper, the pencil, the gate line by line, then colour spreading from his foot.
// Runs on its own thread, so it keeps moving while the page is busy building the 3D world.
// Its two pictures: gate.webp is the drawing, gate-order.webp says when each line is drawn (dark = early, him last).
const V = '?v=1';
const ART = {"paper":[240,236,225],"paperGray":235,"path":[[11,510,724],[17,521,716],[22,537,708],[28,571,740],[33,618,807],[39,627,858],[44,647,871],[50,646,849],[55,662,742],[61,705,595],[66,732,442],[72,744,322],[77,807,303],[83,935,345],[88,1012,418],[94,1055,472],[99,1101,482],[105,1158,438],[110,1169,338],[116,1143,255],[121,1153,230],[127,1227,252],[132,1256,222],[138,1298,217],[143,1371,240],[149,1438,263],[154,1525,293],[160,1640,332],[165,1696,324],[171,1727,300],[176,1761,286],[182,1791,284],[187,1824,264],[193,1849,249]]};   // paper colour, and the pencil's way across the drawing: [when, x, y]
const IW = 1920, IH = 1080, FOOT = [890, 905];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const now = () => performance.now() / 1000;
let cv, ctx, W, H, q, img, px, gray, order, art, pencil, from, est;
let S, ox, oy;                                   // drawing -> canvas: x * S + ox
let art0 = false, bucket, starts, floodAt, floodIdx, floodStart;
let phase = 'paper', t0 = 0, tp = 0, lv = 0, shown = -8, last = 0, got = 0, fetched = false, ready = false, skip = false, pocket = false, waveShown = 0;
const pen = {x: 0, y: 0, a: 0.66, k: 1, lift: 0, on: 1};
const line = [];

onmessage = async e => {
  const m = e.data;
  if (m.type === 'start') await start(m);
  else if (m.type === 'fetched') fetched = true;
  else if (m.type === 'progress') got = Math.max(got, m.p);
  else if (m.type === 'ready') ready = true;
  else if (m.type === 'skip') skip = true;
  else if (m.type === 'flood') { phase = 'flood'; tp = now(); }
  else if (m.type === 'cover') { solid(); phase = 'cover'; tp = now(); loop(); }
  else if (m.type === 'uncover') { phase = 'uncover'; tp = now(); }
};

async function start(m){
  cv = m.canvas; W = cv.width; H = cv.height; q = m.q; from = m.from.map(v => v * q); pocket = m.pocket; est = clamp(m.est, 3.2, 14);
  ctx = cv.getContext('2d'); S = Math.max(W / IW, H / IH); ox = (W - IW * S) / 2; oy = (H - IH * S) / 2;
  t0 = tp = last = now(); pen.x = from[0]; pen.y = from[1];
  art = ART; img = new ImageData(W, H); px = new Uint32Array(img.data.buffer); solid(); postMessage({type: 'up'}); loop();   // the paper opens at once; the drawing arrives while it does
  const get = async u => createImageBitmap(await (await fetch(u + V)).blob());
  const [g, o] = await Promise.all([get('gate.webp'), get('gate-order.webp'), get('pencil.png').then(p => { pencil = p; })]);
  const read = b => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(b, ox, oy, IW * S, IH * S); const d = x.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return a; };
  gray = read(g); order = read(o);
  [bucket, starts] = sortBy(order, 256);
  art0 = true;
}
const rgba = (r, g, b, a) => (a << 24 | b << 16 | g << 8 | r) >>> 0;
function solid(){ const [r, g, b] = art.paper; px.fill(rgba(r, g, b, 255)); }
function sortBy(keys, n){ const c = new Uint32Array(n + 1); for (let i = 0; i < keys.length; i++) c[keys[i] + 1]++; for (let i = 0; i < n; i++) c[i + 1] += c[i];
  const at = c.slice(), idx = new Uint32Array(keys.length); for (let i = 0; i < keys.length; i++) idx[at[keys[i]]++] = i; return [idx, c]; }

function ink(level){                              // everything the pencil has reached; the newest lines are still faint
  const [R, G, B] = art.paper, P = art.paperGray, hi = Math.min(255, Math.floor(level));
  for (let b = Math.max(0, Math.floor(shown) - 7); b <= hi; b++){
    const a = clamp((level - b + 1) / 6);
    for (let k = starts[b]; k < starts[b + 1]; k++){ const i = bucket[k], f = 1 - (1 - Math.min(1.03, gray[i] / P)) * a; px[i] = rgba(Math.min(255, R * f), Math.min(255, G * f), Math.min(255, B * f), 255); } }
  shown = level;
}
function prepareFlood(){                          // how far each pixel is from his foot, with a ragged watercolour edge
  const fx = FOOT[0] * S + ox, fy = FOOT[1] * S + oy, far = Math.hypot(Math.max(fx, W - fx), Math.max(fy, H - fy)) * 1.08, L = 512;
  const N = 64, noise = new Float32Array((N + 1) * (N + 1)).map(() => Math.random() * 2 - 1);
  const n2 = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = (i & 63) + (j & 63) * 65; return lerp(lerp(noise[a], noise[a + 1], s), lerp(noise[a + 65], noise[a + 66], s), t); };
  const keys = new Uint16Array(W * H), u = 1 / q;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++){
    const d = Math.hypot((x - fx) * 0.94, y - fy) / far, r = (n2(x * u / 95, y * u / 95) * 0.6 + n2(x * u / 30, y * u / 30) * 0.28 + n2(x * u / 9, y * u / 9) * 0.12) * 0.055 * Math.min(1, d * 5);
    keys[i] = clamp(d + r) * (L - 1); }
  [floodIdx, floodStart] = sortBy(keys, L); waveShown = 0;
}
function flood(k){                                // k 0..1: colour front; band = the soft edge
  const L = 512, band = 46, front = k * (L + band), a0 = Math.max(0, Math.floor(waveShown - band)), a1 = Math.min(L - 1, Math.floor(front));
  const [R, G, B] = art.paper, P = art.paperGray;
  for (let b = a0; b <= a1; b++){
    const m = ease(0, 1, (front - b) / band), a = Math.round(255 * (1 - m)), w = 4 * m * (1 - m) * 0.55;
    for (let n = floodStart[b]; n < floodStart[b + 1]; n++){ const i = floodIdx[n]; if (a === 0){ px[i] = 0; continue; }
      const f = Math.min(1.03, gray[i] / P); px[i] = rgba(Math.min(255, lerp(R * f, 226, w)), Math.min(255, lerp(G * f, 176, w)), Math.min(255, lerp(B * f, 122, w)), a); } }
  waveShown = front;
}
function pathAt(level){ const p = art.path; if (level <= p[0][0]) return [p[0][1], p[0][2]]; for (let i = 1; i < p.length; i++) if (level <= p[i][0]){ const t = (level - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return [lerp(p[i - 1][1], p[i][1], t), lerp(p[i - 1][2], p[i][2], t)]; } const e = p[p.length - 1]; return [e[1], e[2]]; }
const onScreen = ([x, y]) => [clamp(x * S + ox, 0.05 * W, 0.93 * W), clamp(y * S + oy, 0.05 * H, 0.95 * H)];
function drawPencil(){
  if (pen.on <= 0.01 || !pencil) return;
  const s = pen.k * clamp(S * 0.88, 0.5 * q, 1.0 * q); ctx.save(); ctx.globalAlpha = pen.on; ctx.translate(pen.x, pen.y); ctx.rotate(pen.a);
  ctx.shadowColor = 'rgba(60,45,30,.28)'; ctx.shadowBlur = (4 + pen.lift * 16) * q; ctx.shadowOffsetX = (3 + pen.lift * 14) * q; ctx.shadowOffsetY = (4 + pen.lift * 18) * q;
  ctx.drawImage(pencil, -18 * s, -48 * s, 360 * s, 96 * s); ctx.restore();
}
function drawLine(alpha){
  if (line.length < 2 || alpha <= 0) return; ctx.save(); ctx.globalAlpha = 0.85 * alpha; ctx.strokeStyle = '#d0661f'; ctx.lineWidth = Math.max(2, 3.4 * S); ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); line.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
}
function sheet(k){                                // the paper opens from (or closes to) the place that was clicked
  const far = Math.hypot(Math.max(from[0], W - from[0]), Math.max(from[1], H - from[1])), r = Math.max(1, k * far * 1.15), g = ctx.createRadialGradient(...from, r * 0.86, ...from, r);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
}
let lineFrom, said = 0, himAt = 0, doneAt = 0, builtFrom = 0, lvFrom = 0;
function loop(){
  const t = now(), dt = Math.min(0.05, t - last), s = t - tp; last = t;
  if (phase === 'gone') return;
  if (phase === 'paper'){
    const k = ease(0, 0.5, s); ctx.putImageData(img, 0, 0); if (k < 1) sheet(k);
    if (pocket){ pen.a = lerp(-1.85, 0.66, ease(0.25, 0.75, s)); pen.on = ease(0, 0.12, s); pen.k = lerp(0.36, 1, ease(0.15, 0.75, s)); pen.y = from[1] - 70 * q * ease(0, 0.4, s) * (1 - ease(0.45, 0.8, s)); pen.lift = ease(0, 0.4, s) * (1 - ease(0.5, 0.8, s)); }
    else { pen.k = lerp(0.4, 1, ease(0, 0.35, s)); pen.lift = 1 - ease(0.1, 0.45, s); }
    drawPencil(); if (s > (pocket ? 0.85 : 0.55)){ phase = 'line'; tp = t; lineFrom = [pen.x, pen.y]; postMessage({type: 'covered'}); }
  } else if (phase === 'line'){
    const to = onScreen(pathAt(0)), d = clamp(Math.hypot(to[0] - lineFrom[0], to[1] - lineFrom[1]) / (1700 * q), 0.35, 0.8), k = ease(0, d, s), mx = lerp(lineFrom[0], to[0], 0.55), my = lerp(lineFrom[1], to[1], 0.35) - 24 * q;
    pen.x = (1 - k) ** 2 * lineFrom[0] + 2 * k * (1 - k) * mx + k * k * to[0]; pen.y = (1 - k) ** 2 * lineFrom[1] + 2 * k * (1 - k) * my + k * k * to[1] + Math.sin(k * 21) * 1.2 * q; pen.lift = 0; line.push([pen.x, pen.y]);
    ctx.putImageData(img, 0, 0); drawLine(1); drawPencil(); if (k >= 1 && art0){ phase = 'draw'; tp = t; }
  } else if (phase === 'draw'){
    // The drawing is the loading bar: it follows the real download, then the building of the world. When neither has news
    // (a slow start, a long build) the limit still creeps on, slower and slower, so there is always a line being drawn.
    // It never quite finishes before the world is ready, and hurries home once it is.
    if (fetched && !builtFrom){ builtFrom = t; lvFrom = lv; }
    const total = Math.max(1.9, est - (tp - t0) - 0.6), cap = ready ? 200 : fetched ? 195 - (195 - lvFrom) * Math.exp(-(t - builtFrom) / 6) : Math.max(16 + 134 * clamp(got / 0.95), 130 - 114 * Math.exp(-s / 11));
    const want = Math.min(cap, 196 * (1 - Math.exp(-1.8 * s / total)));   // slows down as it nears the end, so it never just stops and waits
    const was = lv, speed = ready || skip ? (skip ? 420 : 210) : 90; lv = ready ? Math.min(200, lv + speed * dt) : Math.max(lv, Math.min(want, lv + speed * dt));
    ink(lv); const [x1, y1] = onScreen(pathAt(lv)), busy = ready || (lv - was) / Math.max(dt, 1e-3) > 1.2, w = busy ? 1 : 0.35, kk = 1 - Math.exp(-dt * 14);
    pen.lift += ((busy ? 0 : 0.45) - pen.lift) * kk; pen.x += (x1 - pen.x) * kk + Math.sin(t * 41) * 5 * S * w; pen.y += (y1 - pen.y) * kk + Math.cos(t * 36) * 4 * S * w; pen.a = 0.66 + Math.sin(t * 7) * 0.1;
    ctx.putImageData(img, 0, 0); drawLine(1 - ease(20, 90, lv)); drawPencil();
    if (t - said > 0.2){ said = t; postMessage({type: 'level', p: lv / 200}); }
    if (ready && lv >= 200){ phase = 'him'; tp = t; }
  } else if (phase === 'him'){
    const d = skip ? 0.25 : 0.95, k = clamp((s - 0.1) / d); ink(200 + 55 * k); const [x1, y1] = onScreen([885 + Math.sin(k * 30) * 34, lerp(560, 905, k)]), kk = 1 - Math.exp(-dt * 16);
    pen.lift *= 0.9; pen.x += (x1 - pen.x) * kk; pen.y += (y1 - pen.y) * kk; ctx.putImageData(img, 0, 0); drawPencil();
    if (k >= 1 && !himAt){ himAt = t; prepareFlood(); last = now(); postMessage({type: 'drawn'}); }
    if (himAt){ pen.lift = 1; }
  } else if (phase === 'flood'){
    const d = skip ? 0.7 : 1.7, u = clamp(s / d); flood(Math.pow(u, 1.25)); pen.on = 1 - ease(0, 0.35, s); pen.x += 900 * q * dt; pen.y -= 420 * q * dt; pen.lift = 1;
    ctx.putImageData(img, 0, 0); drawPencil(); if (u >= 1){ phase = 'gone'; ctx.clearRect(0, 0, W, H); postMessage({type: 'open'}); return; }
  } else if (phase === 'cover'){
    ctx.putImageData(img, 0, 0); sheet(ease(0, 0.4, s)); if (s > 0.42 && !doneAt){ doneAt = 1; postMessage({type: 'closed'}); }
    if (doneAt) ctx.putImageData(img, 0, 0);
  } else if (phase === 'uncover'){
    ctx.putImageData(img, 0, 0); sheet(1 - ease(0, 0.5, s)); if (s > 0.52){ phase = 'gone'; ctx.clearRect(0, 0, W, H); postMessage({type: 'away'}); return; }
  }
  requestAnimationFrame(loop);
}
