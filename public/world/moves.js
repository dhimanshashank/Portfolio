// How his body carries itself between the recorded clips: feet that stay where they stand and step round when he turns,
// knees that bend for a jump and a landing, arms that swing with it, and a lean into corners.
// pre() runs before av.update (lean), post() after it (bones). Everything is laid on top of the clip and lifted off again next frame.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI, UP = new THREE.Vector3(0, 1, 0);

export function addMoves({av, P, scene, groundY, surface = () => 'grass', onStep = () => {}, onWave = () => {}}){   // onStep(kind, strength): a footfall, splash or swimming stroke, for the sound
  av.root.rotation.order = 'YXZ';   // turn first, then tip: a lean is always about his own axes
  const bone = n => av.model.getObjectByName('mixamorig' + n), hips = bone('Hips'), spine = bone('Spine'), chest = bone('Spine1'), neck = bone('Neck');
  const legs = ['Left', 'Right'].map(s => ({up:bone(s + 'UpLeg'), low:bone(s + 'Leg'), foot:bone(s + 'Foot'), at:V(), q:Q(), pos:V(), yaw:0, from:V(), fromYaw:0, t:-1}));
  const arms = ['Left', 'Right'].map((s, i) => ({s:i ? -1 : 1, up:bone(s + 'Arm'), low:bone(s + 'ForeArm')}));
  const saved = new Map(), keep = b => { if (!saved.has(b)) saved.set(b, [b.quaternion.clone(), b.position.clone()]); };
  const a = V(), b = V(), c = V(), d = V(), k = V(), pole = V(), fwd = V(), side = V(), want = V(), q1 = Q(), q2 = Q(), q3 = Q();
  let yaw = P.yaw, by = P.yaw, sy = P.yaw, steerRate = 0, rate = 0, speed = 0, lean = 0, tip = 0, dip = 0, dipV = 0, hold = 0, turning = false, duty = 0, wasAir = false, wasLand = null;
  const arm = {raise:0, out:0, bend:0};
  let twist = 0, twistT = 0, side_ = 1, tipV = 0, swayT = 0, still_ = 0, clock = 0, drop = 0;
  for (const L of legs){ L.off = 0; L.high = false; }
  const last = P.pos.clone();
  let sw = 0, swGo = 0, swT = 0, swBeat = 0, wetT = 0;   // swimming: how far in, how fast, the stroke clock; and how long his shoes stay wet

  const spin = (bn, q) => { keep(bn); bn.getWorldQuaternion(q1).premultiply(q); bn.parent.getWorldQuaternion(q2).invert(); bn.quaternion.copy(q2.multiply(q1)); bn.updateMatrixWorld(true); };   // turn a bone by a world-space rotation
  const about = (bn, axis, angle) => { if (Math.abs(angle) > 1e-4) spin(bn, q3.setFromAxisAngle(axis, angle)); };
  const aim = (bn, from, to) => spin(bn, q3.setFromUnitVectors(from.normalize(), to.normalize()));

  function reach(L, target, faceYaw, toe){   // bend hip and knee so the ankle lands on target; the sole keeps its own heading
    L.up.getWorldPosition(a); L.low.getWorldPosition(b); L.foot.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), dist = clamp(a.distanceTo(target), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998);
    d.copy(target).sub(a).normalize(); pole.set(Math.sin(faceYaw), 0, Math.cos(faceYaw)); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const cos = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1); k.copy(a).addScaledVector(d, l1 * cos).addScaledVector(pole, l1 * Math.sqrt(1 - cos * cos));
    aim(L.up, b.sub(a), k.sub(a)); L.low.getWorldPosition(b); L.foot.getWorldPosition(c); want.copy(a).addScaledVector(d, dist); aim(L.low, c.sub(b), want.sub(b));
    keep(L.foot); q1.copy(L.q).premultiply(q3.setFromAxisAngle(UP, wrap(faceYaw - by))); if (toe) q1.premultiply(q3.setFromAxisAngle(side, toe));
    L.foot.parent.getWorldQuaternion(q2).invert(); L.foot.quaternion.copy(q2.multiply(q1)); L.foot.updateMatrixWorld(true);
  }

  function pre(dt){
    for (const [bn, [q, p]] of saved){ bn.quaternion.copy(q); bn.position.copy(p); } saved.clear();
    if (dt <= 0) return;
    const go = P.speed > 0.05 || P.jump || P.locked || P.faceYaw !== null; if (go) twistT = 0;
    const st = twistT - twist, mx = (go ? 10 : 2.3) * dt; twist += Math.max(-mx, Math.min(mx, st * (1 - Math.exp(-dt * (go ? 14 : 5))))); if (Math.abs(twist) < 1e-3 && !twistT) twist = 0;
    by = P.yaw + twist; av.root.rotation.y = by;
    const steer = wrap(P.yaw - sy) / dt; sy = P.yaw; let w = wrap(by - yaw) / dt; yaw = by;
    if (Math.abs(w) > 14 || last.distanceTo(P.pos) > 1){ w = rate = 0; turning = false; hold = 0; legs.forEach(L => { L.t = -1; }); } last.copy(P.pos);   // moved by the game, not by his feet
    rate += (w - rate) * (1 - Math.exp(-dt * 14)); steerRate += ((Math.abs(steer) > 14 ? 0 : steer) - steerRate) * (1 - Math.exp(-dt * 14));
    const acc = (P.speed - speed) / dt; speed = P.speed; const ground = !P.jump || P.jump.phase !== 'air', back = P.back ? -1 : 1;
    const L = ground ? -clamp(P.speed * steerRate * back * 0.045, -0.17, 0.17) : 0, T = ground ? clamp(acc * 0.017, -0.11, 0.09) * back : (P.jump.running ? 0.1 : 0.03) * clamp(P.vy / 4, -1, 1);
    lean += (L - lean) * (1 - Math.exp(-dt * 7)); for (let i = 0; i < 2; i++){ const h = dt / 2; tipV += (95 * (T - tip) - 10.5 * tipV) * h; tip += tipV * h; }   // his weight carries on a moment after his feet stop
    av.root.rotation.z = lean; av.root.rotation.x = tip;
    // in deep water he tips forward and floats: upright when he treads water, flat out when he swims
    sw += ((P.swim ? 1 : 0) - sw) * (1 - Math.exp(-dt * 5)); if (sw < 0.01 && !P.swim) sw = 0; swGo += (clamp(P.speed / 0.9) - swGo) * (1 - Math.exp(-dt * 2.6));
    if (sw){ const ph = 0.1 + 1.12 * swGo, y = 0.075 - 1.02 * Math.cos(ph) + 0.02 * Math.sin(clock * 1.9) * (1 - swGo) + 0.014 * Math.sin(swT * 2) * swGo, bk = 0.62 * Math.sin(ph) * sw; av.root.rotation.x = tip + ph * sw; av.root.rotation.z = lean;
      av.root.position.y += (y - av.root.position.y) * sw; av.root.position.x -= Math.sin(by) * bk; av.root.position.z -= Math.cos(by) * bk; }
  }

  function post(dt){
    const J = P.jump, air = !!J && J.phase === 'air', hop = air && !J.leap;
    // knees as a spring: they load before a jump and take the landing
    wasLand = wasAir && !air ? {done:false} : null; if (wasAir && !air) dipV += clamp(Math.abs(P.fell ?? 4), 0, 6) * (J && J.leap ? 0.42 : 0.62); wasAir = air;
    const load = J && J.phase === 'crouch' ? (J.leap ? 0.07 : 0.17) : 0; for (let i = 0; i < 2; i++){ const h = dt / 2; dipV += (-230 * (dip - load) - 21 * dipV) * h; dip += dipV * h; } dip = clamp(dip, -0.012, 0.2); if (air) dip *= Math.exp(-dt * 20);
    const still = P.speed < 0.12 && !J && av.clipName === 'idle';
    fwd.set(Math.sin(by), 0, Math.cos(by)); side.set(Math.cos(by), 0, -Math.sin(by));
    for (const L of legs){ L.foot.getWorldPosition(L.at); L.foot.getWorldQuaternion(L.q); }

    if (sw > 0.02){ clock += dt; turning = false; hold = 0; dip = dipV = 0; swimPose(dt); return; }
    // standing turns: each foot stays put until he has turned too far over it, then steps round
    if (still && !turning && Math.abs(rate) > 0.35){ turning = true; for (const L of legs){ L.pos.copy(L.at); L.yaw = by; L.t = -1; } }
    if (!still) turning = false;
    if (turning){
      const busy = legs.some(L => L.t >= 0), off = legs.map(L => Math.abs(wrap(by - L.yaw))), moving = Math.abs(rate) > 0.3;
      if (!busy){ const i = Math.abs(off[0] - off[1]) < 0.05 ? (rate > 0 ? 0 : 1) : off[0] > off[1] ? 0 : 1;
        if (off[i] > (moving ? 0.38 : 0.07)){ const L = legs[i]; L.t = 0; L.from.copy(L.pos); L.fromYaw = L.yaw; L.dur = clamp(0.3 - 0.04 * Math.abs(rate), 0.17, 0.28); }
        else if (!moving && Math.max(...off) <= 0.07) turning = false; }
      for (const L of legs) if (L.t >= 0){ L.t = Math.min(1, L.t + dt / L.dur); const ahead = clamp(rate * L.dur, -0.55, 0.55) * (moving ? 1 : 0), e = ease(L.t);
        c.copy(L.at).sub(P.pos).applyAxisAngle(UP, ahead).add(P.pos); L.pos.lerpVectors(L.from, c, e); L.yaw = L.fromYaw + wrap(by + ahead - L.fromYaw) * e; L.up_ = Math.sin(Math.PI * L.t); if (L.t >= 1) L.t = -1; } else L.up_ = 0;
    }
    hold += ((turning ? 1 : 0) - hold) * (1 - Math.exp(-dt * (turning ? 30 : 12))); if (hold < 0.01) hold = 0;
    duty += ((still || P.speed > 0.12 ? rate : 0) - duty) * (1 - Math.exp(-dt * 9));

    // footfalls: every step presses his weight down, and running or landing kicks up a little dust
    clock += dt; const onFeet = !air && !P.locked && (still || P.speed > 0.12) && !J; let low = 0;
    for (const L of legs){ const h = L.at.y - P.pos.y - 0.088 * 1; if (h > 0.055) L.high = true;
      if (L.high && h < 0.045){ L.high = false; if (onFeet && P.speed > 0.4){ dipV += 0.1 + 0.13 * clamp(P.speed - 1, 0, 1.6); footfall(L, legs.indexOf(L)); } }
      const g = onFeet ? clamp(groundY(L.at.x, L.at.z) - P.pos.y, -0.14, 0.14) * (1 - clamp(h / 0.1)) : 0; L.off += (g - L.off) * (1 - Math.exp(-dt * 20)); if (Math.abs(L.off) < 0.002) L.off = 0; low = Math.min(low, L.off); }
    drop += (-low - drop) * (1 - Math.exp(-dt * 14)); if (drop < 0.002) drop = 0;
    if (wasLand && !wasLand.done){ wasLand.done = true; if (P.depth > 0.06){ splash(P.pos.x, P.pos.z, 1); onStep('splash', 1); } else onStep(surface(P.pos.x, P.pos.z), 1.5); if (!(P.depth > 0.06)) for (let i = 0; i < 4; i++) puff(P.pos.x + Math.sin(i * 1.7 + by) * 0.2, P.pos.z + Math.cos(i * 1.7 + by) * 0.2, 0.9); }
    // standing: he shifts from one leg to the other instead of balancing dead centre
    still_ += ((still && !turning ? 1 : 0) - still_) * (1 - Math.exp(-dt * 2.5)); swayT += dt; const sy0 = Math.sin(swayT * 0.55) * 1.6, sway = clamp(sy0, -1, 1) * 0.034 * still_;

    // the body: chest and head look into the turn, the back rounds a little over bent knees
    const u = air ? clamp(0.5 - P.vy / (2 * J.vy0)) : 0, tuck = hop ? Math.sin(Math.PI * clamp(u * 1.08)) : 0;
    about(chest, UP, clamp(duty * 0.05, -0.16, 0.16)); about(neck, UP, clamp(duty * 0.07, -0.22, 0.22));
    if (dip > 0.002 || tuck > 0 || Math.abs(body.back) > 0.002) about(spine, side, dip * 1.9 + tuck * 0.12 + body.back); if (Math.abs(body.roll) > 0.002) about(spine, fwd, body.roll);
    const sink = dip + drop, moved = Math.abs(sink) > 0.001 || Math.abs(sway) > 0.001;
    if (Math.abs(sway) > 0.001) about(hips, fwd, sway * 1.5);
    if (moved){ keep(hips); hips.getWorldPosition(a); a.y -= sink + Math.abs(sway) * 0.12; a.addScaledVector(fwd, -dip * 0.3).addScaledVector(side, sway); hips.position.copy(hips.parent.worldToLocal(a)); hips.updateMatrixWorld(true); }
    const tap = act && act.tap ? act.w * Math.max(0, Math.sin(clock * 9.5)) : 0;
    if (Math.abs(sway) > 0.001){ about(chest, fwd, -sway * 1.9); }
    if (moved || hold || hop || tap || legs[0].off || legs[1].off) legs.forEach((L, i) => {
      c.copy(L.at); c.y += L.off; let y = by, toe = 0; if (tap && i) toe = -0.42 * tap;
      if (hold){ c.x += (L.pos.x - c.x) * hold; c.z += (L.pos.z - c.z) * hold; c.y += 0.075 * (L.up_ || 0) * hold; y += wrap(L.yaw - by) * hold; toe = 0.25 * (L.up_ || 0) * hold; }
      if (hop){ c.y += tuck * (i ? 0.2 : 0.13); c.addScaledVector(fwd, tuck * (i ? 0.09 : -0.05)); toe = 0.65 * (1 - ease(clamp(u / 0.75))); }
      reach(L, want.copy(c).clone(), y, toe); });

    acts(dt);
    // arms: back while he loads, up as he leaves the ground, out for balance on the way down
    const A = J && !J.leap ? (J.phase === 'crouch' ? [-0.8, 0.15, 0.3] : air ? (u < 0.45 ? [0.55, 0.95, 0.5] : [0.1, 0.8, 0.35]) : [-0.1, 0.35, 0.2]) : air ? [0, 0.22, 0] : [0, 0, 0];
    const ka = 1 - Math.exp(-dt * (J ? 17 : 9)); arm.raise += (A[0] - arm.raise) * ka; arm.out += (A[1] - arm.out) * ka; arm.bend += (A[2] - arm.bend) * ka;
    if (Math.abs(arm.raise) + arm.out + arm.bend > 0.01) for (const R of arms){ about(R.up, fwd, R.s * arm.out); about(R.up, side, -arm.raise); about(R.low, side, -arm.bend); }
  }
  // ---------------------------------------------------------------- gestures: arms and head only, so he can do them while walking
  const hands = ['Left', 'Right'].map((s, i) => { const h = bone(s + 'Hand'), f = bone(s + 'HandMiddle1').position.clone().normalize(), across = bone(s + 'HandIndex1').position.clone().sub(bone(s + 'HandPinky1').position), n = new THREE.Vector3().crossVectors(f, across).normalize().multiplyScalar(i ? -1 : 1);
    return {s:i ? -1 : 1, up:bone(s + 'Arm'), low:bone(s + 'ForeArm'), h, basis:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, n, new THREE.Vector3().crossVectors(f, n))).invert(),
      fingers:['Index', 'Middle', 'Ring', 'Pinky'].map(k => [1, 2, 3].map(j => bone(s + 'Hand' + k + j)))}; });
  const world = (o, x) => o.set(side.x * x[0] + fwd.x * x[2], x[1], side.z * x[0] + fwd.z * x[2]);   // [his left, up, ahead] -> world
  const m4 = new THREE.Matrix4(), F = V(), N = V(), E = V(), T = V(), pl = V(), q4 = Q(), q5 = Q();
  function place(H, g, w){   // hand to a spot given from the shoulder, elbow towards pole, fingers along F, palm towards N
    H.up.getWorldPosition(a); H.low.getWorldPosition(b); H.h.getWorldPosition(c); const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    world(T, g.at).add(a); T.lerpVectors(c, T, w); d.copy(T).sub(a); const dist = clamp(d.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.985); d.normalize();
    E.copy(b).sub(a); world(pl, g.pole).normalize().multiplyScalar(0.2); pl.lerpVectors(E, pl, w); pl.addScaledVector(d, -pl.dot(d)).normalize();
    const cos = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1); k.copy(a).addScaledVector(d, l1 * cos).addScaledVector(pl, l1 * Math.sqrt(1 - cos * cos)); want.copy(a).addScaledVector(d, dist);
    aim(H.up, b.sub(a), k.sub(a)); H.low.getWorldPosition(b); H.h.getWorldPosition(c); aim(H.low, c.sub(b), want.sub(b));
    world(F, g.F).normalize(); world(N, g.N); N.addScaledVector(F, -N.dot(F)).normalize(); E.crossVectors(F, N); m4.makeBasis(F, N, E); q4.setFromRotationMatrix(m4).multiply(H.basis);
    keep(H.h); H.h.getWorldQuaternion(q5).slerp(q4, w); H.h.parent.getWorldQuaternion(q2).invert(); H.h.quaternion.copy(q2.multiply(q5)); H.h.updateMatrixWorld(true);
    if (g.curl) H.fingers.forEach((js, i) => { const amt = (i === 0 && g.index !== undefined ? g.index : g.curl) * w; if (amt) for (const j of js) about(j, E, amt); });
  }
  const mir = g => ({...g, at:[-g.at[0], g.at[1], g.at[2]], pole:[-g.pole[0], g.pole[1], g.pole[2]], F:[-g.F[0], g.F[1], g.F[2]], N:[-g.N[0], g.N[1], g.N[2]]});
  const ACTS = {   // t: seconds in -> what each arm and the head do; r is his right arm, written for the left and mirrored
    wave:{dur:2.3, pose:t => { const s = Math.sin(t * 11) * Math.min(1, t * 2); return {r:mir({at:[0.27 + 0.05 * s, 0.3, 0.12], pole:[0.7, -0.75, -0.1], F:[0.12 + 0.42 * s, 1, 0.05], N:[0, 0, 1], curl:0.06}), head:[0.05, 0.03, 0.07], roll:0.035}; }},
    think:{dur:3.6, pose:t => ({r:mir({at:[-0.12, 0.05, 0.27], pole:[0.35, -1, 0.1], F:[-0.3, 0.85, 0.15], N:[-0.1, 0, -1], curl:0.75, index:0.2}), l:{at:[-0.2, -0.24, 0.2], pole:[0.7, -0.6, -0.4], F:[-1, 0.05, 0.12], N:[0, 1, 0], curl:0.25}, head:[0.16 + 0.05 * Math.sin(t * 1.1), 0.1, -0.08]})},
    look:{dur:3.4, pose:t => ({head:[0.62 * Math.sin(Math.min(t, 3.4) / 3.4 * Math.PI * 2), 0.05, 0]})},
    hips:{dur:4.2, tap:true, pose:t => { const g = {at:[-0.03, -0.32, 0.08], pole:[1, 0.05, -0.35], F:[-0.55, -0.35, 0.75], N:[-0.7, 0, -0.5], curl:0.35}; return {l:g, r:mir(g), head:[0.12 * Math.sin(t * 1.3), -0.02, 0.05]}; }},
    stretch:{dur:2.9, pose:t => { const g = {at:[0.13, 0.4, 0.02 - 0.03 * Math.sin(t * 2)], pole:[1, 0.1, -0.3], F:[-0.25, 1, 0], N:[0, 0.1, 1], curl:0.3}; return {l:g, r:mir(g), head:[0, 0.22, 0.03 * Math.sin(t * 2.2)], back:-0.13}; }},
    point:{dur:2.6, pose:(t, o) => { const y = o.yaw ?? 0, u = [Math.sin(y), 0.1, Math.cos(y)], g = {at:u.map(x => x * 0.43), pole:[0, -1, -0.1], F:u, N:[0, -1, 0], curl:1.2, index:-0.22}; return {[y > 0 ? 'l' : 'r']:g, head:[clamp(y, -0.7, 0.7) * (t < 1.5 ? 0.8 : 0.1), 0, 0]}; }},
    startle:{dur:1.0, pose:t => { const g = {at:[0.2, 0.02, 0.22], pole:[0.8, -0.7, -0.2], F:[0.25, 1, 0.1], N:[0, 0, 1], curl:0.1}; return {l:g, r:mir(g), head:[0, 0.12, 0], back:-0.08}; }},
  };
  let act = null; const headNow = [0, 0, 0], body = {back:0, roll:0};
  // front crawl with his head up, posed from the stroke swimmers are taught: enter, glide, catch with a high elbow, pull, push past the hip, lift out elbow first, swing over.
  // The arm is under water for about two thirds of the cycle, and the body rolls towards the arm that's reaching. When he stops he treads water, hands sculling in and out.
  const CRAWL = [   // when, then for his left arm, from the shoulder [out, up, ahead]: the hand, the elbow's side, where the fingers point, where the palm faces
    [0.00, [0.15, 0.02, 0.385], [0.9, 0.6, 0.1], [-0.1, -0.4, 1], [0, -1, -0.35]], [0.14, [0.14, -0.06, 0.395], [0.9, 0.4, 0], [0, -0.12, 1], [0, -1, -0.1]], [0.30, [0.2, -0.24, 0.26], [1, 0.6, 0.15], [0, -0.85, 0.5], [0, -0.4, -0.9]],
    [0.44, [0.12, -0.36, 0.03], [1, 0.15, -0.2], [-0.15, -1, 0], [0, 0.05, -1]], [0.55, [0.11, -0.28, -0.25], [0.9, 0.3, -0.5], [0, -0.75, -0.65], [0, 0.5, -0.85]], [0.64, [0.17, -0.06, -0.33], [0.7, 0.9, 0], [0.05, -0.35, -0.95], [-0.35, 0.8, -0.35]],
    [0.75, [0.27, 0.06, -0.12], [0.6, 1, -0.2], [0.2, -0.85, 0.05], [-0.45, 0.05, -0.9]], [0.87, [0.27, 0.09, 0.19], [0.8, 0.9, 0], [0, -0.45, 0.9], [0, -0.85, -0.5]]];
  const stroke = p => { const n = CRAWL.length; let i = n - 1; while (CRAWL[i][0] > p) i--; const K = j => CRAWL[((j % n) + n) % n], tm = j => K(j)[0] + Math.floor(j / n), t0 = tm(i), t1 = tm(i + 1), h = t1 - t0, u = (p - t0) / h, u2 = u * u, u3 = u2 * u;
    return [1, 2, 3, 4].map(c => K(i)[c].map((v, a) => { const q = K(i + 1)[c][a], m0 = (q - K(i - 1)[c][a]) / (t1 - tm(i - 1)) * h, m1 = (K(i + 2)[c][a] - v) / (tm(i + 2) - t0) * h; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * m1; })); };
  const axis = V(), hp = V(); let swOut = 0;
  function swimPose(dt){
    swT += dt * (2.2 + 2.7 * swGo); const g = swGo, w = sw, TAU = Math.PI * 2, ph = 0.1 + 1.12 * g, mix = (p, q) => p.map((x, i) => x + (q[i] - x) * g), ck = clock * 3.7;
    axis.copy(fwd).multiplyScalar(Math.sin(ph)).addScaledVector(UP, Math.cos(ph)); const roll = 0.44 * Math.cos(swT - TAU * 0.79) * g * w; about(hips, axis, roll * 0.5); about(chest, axis, roll * 0.5);
    legs.forEach((L, i) => { const k = swT * 3 + i * Math.PI, s = Math.sin(k), l = Math.sin(k - 1.15), t = Math.sin(ck * 0.62 + i * Math.PI), t2 = Math.cos(ck * 0.62 + i * Math.PI);   // six small kicks a cycle from the hip, the knee and ankle trailing
      about(L.up, side, w * ((-0.5 - 0.2 * t) * (1 - g) + (-0.13 + 0.15 * s) * g)); about(L.up, fwd, w * (1 - g) * (i ? -1 : 1) * (0.2 + 0.14 * t2)); about(L.low, side, w * ((0.85 + 0.35 * t2) * (1 - g) + (0.13 + 0.14 * l) * g)); about(L.foot, side, w * (0.35 + 0.4 * g)); });
    hands.forEach((H, i) => { const [at, pole, F, N] = stroke((swT / TAU + i * 0.5) % 1), c = Math.cos(ck + i * 0.35), s = Math.sin(ck + i * 0.35);
      const G = {at:mix([0.25 + 0.1 * c, -0.17 + 0.025 * Math.sin(2 * ck), 0.23 - 0.06 * c], at), pole:mix([0.9, -0.7, -0.25], pole), F:mix([0.2 + 0.4 * c, -0.2, 0.9], F), N:mix([-0.5 * s, -1, 0.1], N), curl:0.13};
      place(H, i ? mir(G) : G, w); });
    about(neck, axis, -roll * 0.9); about(neck, side, -ph * 0.58 * w); about(neck, UP, 0.07 * Math.sin(swT + 0.6) * g * w);
    const b = Math.floor(swT / Math.PI), o = Math.floor(swT / Math.PI - 0.34); wetT = 11; if (g < 0.35){ swBeat = b; swOut = o; const q = Math.floor(ck / Math.PI); if (q !== sculled){ sculled = q; hands.forEach(H => { H.h.getWorldPosition(hp); onWave(hp.x, hp.z, 0.07, true); }); } return; }
    if (b !== swBeat){ swBeat = b; hands[((b % 2) + 2) % 2].h.getWorldPosition(hp); onStep('stroke', g); splash(hp.x, hp.z, 0.3); }   // a hand goes in
    if (o !== swOut){ swOut = o; hands[((o + 1) % 2 + 2) % 2].h.getWorldPosition(hp); for (let i = 0; i < 4; i++) fling(hp.x, 0.05, hp.z, -fwd.x * 0.3 + (Math.random() - 0.5) * 0.5, 0.7 + Math.random() * 0.7, -fwd.z * 0.3 + (Math.random() - 0.5) * 0.5, 0.025 + Math.random() * 0.02, '#f2fbfa', 0.45, 0.8); }   // the other comes out dripping
  }
  let sculled = 0;
  function acts(dt){
    let H = null, B = 0, W = 0;
    if (act){ act.t += dt; const A = ACTS[act.name]; if (act.t > act.dur || P.locked || (J_() && act.name !== 'startle')) act.end = true;
      act.w += ((act.end ? 0 : 1) - act.w) * (1 - Math.exp(-dt * (act.end ? 8 : 11))); const w = ease(clamp(act.w * 1.03)), p = A.pose(act.t, act.opt);
      if (p.l) place(hands[0], p.l, w); if (p.r) place(hands[1], p.r, w); if (!act.end){ H = p.head; B = p.back || 0; W = p.roll || 0; }
      if (act.end && act.w < 0.02) act = null; }
    const kh = 1 - Math.exp(-dt * 6); for (let i = 0; i < 3; i++) headNow[i] += ((H ? H[i] : 0) - headNow[i]) * kh; body.back += (B - body.back) * kh; body.roll += (W - body.roll) * kh;
    if (Math.abs(headNow[0]) > 1e-3) about(neck, UP, headNow[0]); if (Math.abs(headNow[1]) > 1e-3) about(neck, side, -headNow[1]); if (Math.abs(headNow[2]) > 1e-3) about(neck, fwd, headNow[2]);
  }
  const J_ = () => P.jump && P.jump.phase === 'air';
  const start = (name, opt = {}) => { const A = ACTS[name]; if (!A) return false; act = {name, t:0, w:act ? act.w * 0.4 : 0, dur:opt.dur || A.dur, opt, tap:A.tap, end:false}; return true; };

  // ---------------------------------------------------------------- what he stands on: a soft shadow under him and under each shoe, and dust
  const soft = (r0, col) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), rg = g.createRadialGradient(32, 32, r0, 32, 32, 32); rg.addColorStop(0, `rgba(${col},1)`); rg.addColorStop(0.45, `rgba(${col},.45)`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const shTex = soft(2, '34,26,30'), pl1 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fx = [];
  const mkSh = o => { const m = new THREE.Mesh(pl1, new THREE.MeshBasicMaterial({map:shTex, transparent:true, opacity:o, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2})); m.renderOrder = 2; m.userData.o = o; scene.add(m); fx.push(m); return m; };
  const under = mkSh(0.42), shoe = [mkSh(0.5), mkSh(0.5)], dTex = soft(3, '250,240,222');
  const dust = Array.from({length:14}, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map:dTex, transparent:true, opacity:0, depthWrite:false})); m.visible = false; m.userData = {t:1, d:0.6}; scene.add(m); fx.push(m); return m; }); let di = 0;
  // what each step leaves behind: earth lifts dust, meadow throws a few blades, the sea splashes, wet shoes print
  const spr = (map, n, o = {}) => Array.from({length:n}, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent:true, opacity:0, depthWrite:false, ...o})); s.visible = false; s.userData = {t:1, d:0.6}; scene.add(s); fx.push(s); return s; });
  const bits = spr(soft(14, '255,255,255'), 26); let bi = 0, wasDeep = false; const GREEN = ['#8d9f47', '#a5ad52', '#6f8a3c'], prints = Array.from({length:14}, () => { const s = mkSh(0); s.visible = false; s.userData.t = 9; return s; }); let pi = 0;
  const fling = (x, y, z, vx, vy, vz, size, col, d, o) => { const s = bits[bi++ % bits.length], u = s.userData; Object.assign(u, {t:0, d, vx, vy, vz, o, size}); s.position.set(x, y, z); s.material.color.set(col); s.visible = true; };
  function splash(x, z, k){ onWave(x, z, k); const n = Math.round(3 + 7 * k); for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, v = (0.35 + Math.random() * 0.8) * (0.5 + 0.6 * k); fling(x + Math.sin(a) * 0.12, 0.04, z + Math.cos(a) * 0.12, Math.sin(a) * v, (0.9 + Math.random() * 1.5) * (0.45 + 0.65 * k), Math.cos(a) * v, 0.035 + Math.random() * 0.05 * (0.6 + k), '#f2fbfa', 0.55 + 0.25 * k, 0.85); } }
  function footfall(L, i){ const x = L.at.x, z = L.at.z, run = clamp((P.speed - 1) / 1.4);
    if (P.depth > 0.05){ splash(x, z, 0.12 + 0.35 * run); onStep('water', 0.45 + 0.55 * run); wetT = 11; return; }
    const kind = surface(x, z); onStep(kind, 0.55 + 0.45 * run);
    if (wetT > 0){ const s = prints[pi++ % prints.length]; s.visible = true; s.userData.t = 0; s.position.set(x + fwd.x * 0.05, groundY(x, z) + 0.024, z + fwd.z * 0.05); s.rotation.y = by; s.scale.set(0.2, 1, 0.36); s.userData.k = clamp(wetT / 8); return; }
    if (kind === 'dirt' || kind === 'sand') { puff(x, z, 0.5 + 0.55 * run); if (run > 0.4) puff(x - fwd.x * 0.14, z - fwd.z * 0.14, 0.75); } else if (run > 0.3 && kind !== 'wood') puff(x, z, kind === 'grass' ? 0.4 : 0.5);
    if (kind === 'grass' && run > 0.2) for (let j = 0; j < 3; j++) fling(x, groundY(x, z) + 0.05, z, (Math.random() - 0.5) * 0.7 - fwd.x * 0.3, 0.7 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7 - fwd.z * 0.3, 0.02 + Math.random() * 0.015, GREEN[j], 0.6, 0.95); }
  function litter(dt){
    wetT = Math.max(0, wetT - dt); const deep = P.depth > 0.12; if (deep !== wasDeep){ wasDeep = deep; if (deep && P.speed > 1.2){ splash(P.pos.x, P.pos.z, 0.7); onStep('splash', 0.7); } }
    for (const s of bits){ const u = s.userData; if (!s.visible) continue; u.t += dt / u.d; if (u.t >= 1){ s.visible = false; continue; } u.vy -= 6.5 * dt; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; s.scale.setScalar(u.size); s.material.opacity = u.o * (1 - u.t * u.t); }
    for (const s of prints){ const u = s.userData; if (!s.visible) continue; u.t += dt / 7; if (u.t >= 1){ s.visible = false; continue; } s.material.opacity = 0.5 * u.k * (1 - u.t); }
  }
  function puff(x, z, k){ const m = dust[di++ % dust.length], u = m.userData; u.t = 0; u.k = k; u.vx = (Math.random() - 0.5) * 0.5 - fwd.x * 0.25; u.vz = (Math.random() - 0.5) * 0.5 - fwd.z * 0.25; m.position.set(x, groundY(x, z) + 0.05, z); m.visible = true; }
  function ground(dt){
    litter(dt); const dry = !(P.depth > 0.08), up = Math.max(0, av.root.position.y - groundY(P.pos.x, P.pos.z)), vis = av.root.visible && dry, f = 1 / (1 + up * 2.2);
    under.visible = vis; under.position.set(P.pos.x, groundY(P.pos.x, P.pos.z) + 0.022, P.pos.z); under.scale.set(1.0 + up * 0.5, 1, 0.85 + up * 0.5); under.rotation.y = by; under.material.opacity = under.userData.o * f;
    legs.forEach((L, i) => { const s = shoe[i]; L.foot.getWorldPosition(a); const gy = groundY(a.x, a.z), h = Math.max(0, a.y - gy - 0.09); s.visible = vis; s.position.set(a.x + fwd.x * 0.05, gy + 0.026, a.z + fwd.z * 0.05); s.scale.set(0.24 + h * 0.4, 1, 0.4 + h * 0.4); s.rotation.y = by; s.material.opacity = s.userData.o / (1 + h * 14); });
    for (const m of dust){ const u = m.userData; if (!m.visible) continue; u.t += dt / u.d; if (u.t >= 1){ m.visible = false; continue; } m.position.x += u.vx * dt; m.position.z += u.vz * dt; m.position.y += dt * 0.22 * (1 - u.t); m.scale.setScalar((0.14 + 0.5 * Math.sqrt(u.t)) * (0.6 + 0.5 * u.k)); m.material.opacity = 0.62 * u.k * (1 - u.t) ** 1.4; }
  }

  // ---------------------------------------------------------------- left alone: he turns to you, looks about, points the way, gets restless, stretches
  let alone = 0, step = 0; const HABITS = [[5.5, 'look'], [10.5, 'point'], [16.5, 'hips'], [22.5, 'stretch']];
  function live(dt, {free, cam, next, near, expr}){
    if (!free || P.speed > 0.1 || P.jump || P.locked){ alone = 0; step = 0; if (!free) twistT = 0; if (act && act.habit && P.speed > 0.1) act.end = true; return; }
    alone += dt;
    if (alone > 2.6 && !near){ if (!twistT){ const c0 = wrap(Math.atan2(cam.position.x - P.pos.x, cam.position.z - P.pos.z) - P.yaw); if (Math.abs(c0) > 0.6) twistT = c0 * 0.84; } } else if (near) twistT = 0;
    if (step < HABITS.length && alone > HABITS[step][0] && !act && !turning){ const name = HABITS[step++][1]; let opt = {};
      if (name === 'point'){ if (!next) return; const y = wrap(Math.atan2(next[0] - P.pos.x, next[1] - P.pos.z) - by); if (Math.abs(y) > 1.75) twistT += (Math.abs(y) - 1.2) * Math.sign(y); opt.yaw = clamp(y, -1.75, 1.75); }
      start(name, opt); act.habit = true; if (expr) expr({look:'neutral', point:'happy', hips:'content', stretch:'content'}[name]); }
  }
  return {pre, post:dt => { post(dt); ground(dt); }, live, start, stop:() => { if (act) act.end = true; }, fx, ACTS, get act(){ return act && act.name; }, get twist(){ return twist; }, get state(){ return {dip, lean, tip, turning, hold, rate, twist, act:act && act.name, sway:still_, drop, sw, swGo, swT, wetT}; }};
}
