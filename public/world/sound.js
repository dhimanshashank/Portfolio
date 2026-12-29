// Every sound in the world, made here in code (nothing to download): the sea, wind, gulls by day and crickets at dusk,
// his steps on whatever he walks on, splashes, a few soft notes, and the music for the ending.
// build() works on any audio context, so the levels can be measured offline too.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a);
const PENTA = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99];   // D major, five notes: any two sound right together

export function build(ctx, out){
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(out); const bus = G(1, comp);
  const len = ctx.sampleRate * 4, white = ctx.createBuffer(1, len, ctx.sampleRate), brown = ctx.createBuffer(1, len, ctx.sampleRate);
  { const w = white.getChannelData(0), b = brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++){ w[i] = Math.random() * 2 - 1; l = (l + 0.02 * w[i]) / 1.02; b[i] = l * 3.2; } const n = 4000; for (const d of [w, b]) for (let i = 0; i < n; i++){ const k = i / n; d[len - n + i] = d[len - n + i] * (1 - k) + d[i] * k; } }
  const loop = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 3); return s; };
  const filt = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const lfo = (f, depth, param) => { const o = ctx.createOscillator(), g = G(depth); o.frequency.value = f; o.connect(g); g.connect(param); o.start(); };
  // the echo that gives the notes some air
  const wet = G(0.3, bus), dl = ctx.createDelay(1), fb = G(0.36); dl.delayTime.value = 0.38; dl.connect(fb); fb.connect(dl); dl.connect(wet);
  // sea: a low body that swells and a thin hiss of foam on top of each swell
  const sea = G(0, bus), body = G(0.55, sea), foam = G(0.05, sea); loop(brown, 0.8).connect(filt('lowpass', 480, 0.4, body)); loop(white).connect(filt('bandpass', 2300, 0.5, foam)); lfo(0.11, 0.2, body.gain); lfo(0.067, 0.12, body.gain); lfo(0.11, 0.032, foam.gain);
  const wind = G(0, bus), wf = filt('bandpass', 420, 0.8, wind); loop(brown, 1.3).connect(wf); lfo(0.05, 150, wf.frequency);
  // crickets: a high tone chopped into chirps
  const cr = G(0, bus); for (const [f, r, p] of [[4300, 17, 0.7], [3850, 14, 0.9]]){ const o = ctx.createOscillator(), a = G(0), t = G(0, cr); o.frequency.value = f; o.connect(a); a.connect(t); o.start(); lfo(r, 0.5, a.gain); lfo(p, 0.016, t.gain); }

  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const burst = (t, {buf = white, type = 'bandpass', f = 800, f2 = f, q = 0.8, v = 0.1, a = 0.004, d = 0.08, rate = 1}) => { const s = ctx.createBufferSource(), g = G(0, bus), n = filt(type, f, q, g); s.buffer = buf; s.playbackRate.value = rate * rnd(0.92, 1.08); n.frequency.setValueAtTime(f, t); n.frequency.exponentialRampToValueAtTime(f2, t + a + d); s.connect(n); env(g, t, a, v, d); s.start(t, rnd(0, 3), a + d + 0.05); };
  const tone = (t, f, v, d, {type = 'sine', a = 0.006, f2 = f, air = 0.5, to = bus} = {}) => { const o = ctx.createOscillator(), g = G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); o.connect(g); env(g, t, a, v, d); if (air){ const s = G(air, dl); g.connect(s); } o.start(t); o.stop(t + a + d + 0.05); };
  const pluck = (t, f, v) => { tone(t, f, v, 1.1); tone(t, f * 2.01, v * 0.28, 0.45); tone(t, f * 3.98, v * 0.1, 0.12, {air:0}); };

  const STEP = {
    grass:(t, k) => { burst(t, {f:1500, f2:700, q:0.6, v:0.05 * k, a:0.012, d:0.1}); burst(t, {buf:brown, type:'lowpass', f:170, v:0.2 * k, d:0.06}); },
    dirt:(t, k) => { burst(t, {f:900, f2:380, q:0.7, v:0.07 * k, d:0.07}); burst(t, {buf:brown, type:'lowpass', f:210, v:0.26 * k, d:0.06}); },
    sand:(t, k) => burst(t, {f:2300, f2:900, q:0.5, v:0.05 * k, a:0.018, d:0.12}),
    stone:(t, k) => { burst(t, {f:1900, f2:1200, q:1.3, v:0.07 * k, a:0.002, d:0.03}); burst(t, {buf:brown, type:'lowpass', f:260, v:0.22 * k, d:0.05}); },
    wood:(t, k) => { tone(t, rnd(150, 175), 0.13 * k, 0.09, {type:'triangle', f2:105, a:0.002, air:0.12}); burst(t, {f:1100, q:1.4, v:0.05 * k, a:0.002, d:0.03}); },
    water:(t, k) => { burst(t, {f:700, f2:1700, q:0.8, v:0.1 * k, a:0.02, d:0.2}); tone(t + 0.05, rnd(420, 620), 0.02 * k, 0.07, {f2:900, air:0}); },
    splash:(t, k) => { burst(t, {type:'lowpass', f:3200, f2:500, q:0.3, v:0.2 * k, a:0.008, d:0.5}); burst(t, {buf:brown, type:'lowpass', f:300, v:0.35 * k, d:0.18}); for (let i = 0; i < 4; i++) tone(t + 0.12 + i * rnd(0.05, 0.1), rnd(500, 1000), 0.016 * k, 0.06, {f2:rnd(900, 1500), air:0}); },
    stroke:(t, k) => burst(t, {f:520, f2:1250, q:0.6, v:0.12 * k, a:0.07, d:0.34}),
  };
  const say = {
    found:t => { pluck(t, PENTA[3], 0.085); pluck(t + 0.13, PENTA[5], 0.085); },
    done:t => [1, 3, 5, 7].forEach((n, i) => pluck(t + i * 0.12, PENTA[n], 0.085)),
    tap:t => tone(t, 520, 0.035, 0.06, {type:'triangle', air:0.1}),
    gull:t => { const n = 2 + Math.floor(Math.random() * 3), v = rnd(0.012, 0.024); for (let i = 0; i < n; i++){ const s = t + i * 0.34; tone(s, 1250, v, 0.24, {type:'sawtooth', f2:820, a:0.05, air:0.9, to:gullF}); } },
    note:t => pluck(t, PENTA[Math.floor(Math.random() * 6)] / (Math.random() < 0.4 ? 2 : 1), 0.03),
  };
  const gullF = filt('bandpass', 1500, 1.6, bus);
  // the ending: four slow chords with a melody over them, about nineteen seconds
  const finale = t => { const CH = [[146.83, 220, 369.99], [123.47, 185, 293.66], [98, 196, 293.66], [110, 220, 329.63], [146.83, 220, 369.99]];
    CH.forEach((c, i) => c.forEach(f => { for (const x of [0.997, 1.003]) tone(t + i * 3.7, f * x, 0.026, i === 4 ? 6 : 3.6, {type:'triangle', a:1.1, air:0.25}); }));
    [5, 3, 6, 5, 4, 3, 1, 3, 2, 3, 5, 7, 6, 5].forEach((n, i) => pluck(t + 0.9 + i * 1.18, PENTA[n], 0.055)); };
  const set = (g, v, s = 0.8) => g.gain.setTargetAtTime(v, ctx.currentTime, s);
  return {STEP, say, finale, mix:({shore = 0, lamp = 0, high = 0}) => { set(sea, 0.1 + 0.34 * shore); set(wind, 0.1 + 0.22 * high); set(cr, lamp * (1 - 0.6 * high)); }};
}

export function makeSound(){
  const KEY = 'world:sound', Ctx = window.AudioContext || window.webkitAudioContext; let ctx = null, S = null, vol = null, t0 = 0, gullIn = 9, noteIn = 6, last = {}; let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
  const listeners = [], tell = () => listeners.forEach(f => f(on)), VOL = 0.8;
  const wake = () => { if (!on || !Ctx || document.hidden) return; if (!ctx){ ctx = new Ctx(); vol = ctx.createGain(); vol.gain.value = 0; vol.connect(ctx.destination); S = build(ctx, vol); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); vol.gain.cancelScheduledValues(ctx.currentTime); vol.gain.setTargetAtTime(VOL, ctx.currentTime, 0.9); };
  // browsers only allow sound after a click, tap or key press, so it starts with the first one
  const first = () => { wake(); }; for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, () => { if (!ctx || ctx.state !== 'running') first(); }, {passive:true});
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) wake(); });
  const live = () => on && ctx && ctx.state === 'running';
  const play = (f, gap = 0, id = '') => { if (!live()) return; const n = ctx.currentTime; if (gap && n - (last[id] || -9) < gap) return; last[id] = n; f(n + 0.01); };
  return {
    get on(){ return on; }, get ctx(){ return ctx; }, watch:f => { listeners.push(f); f(on); },
    toggle(){ on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (on) wake(); else if (ctx){ vol.gain.cancelScheduledValues(ctx.currentTime); vol.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { if (!on) ctx.suspend(); }, 500); } tell(); },
    step:(kind, k = 1) => play(t => (S.STEP[kind] || S.STEP.grass)(t, clamp(k, 0, 1.6)), 0.07, 'step'),
    say:name => play(t => S.say[name](t), 0.15, name), finale:() => play(t => S.finale(t), 4, 'finale'),
    update(dt, m){ if (!live()) return; t0 -= dt; if (t0 <= 0){ t0 = 0.35; S.mix(m); }
      if (m.quiet) return; gullIn -= dt; if (gullIn <= 0){ gullIn = rnd(13, 30); if (m.lamp < 0.4) play(t => S.say.gull(t)); } noteIn -= dt; if (noteIn <= 0){ noteIn = rnd(3.2, 8); play(t => S.say.note(t)); } },
  };
}
