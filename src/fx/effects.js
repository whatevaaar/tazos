import clips from "./clips.json" with { type: "json" };
let ctx,
  bank = [],
  enabled = true;
export function unlock() {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    clips.forEach(async (s, i) => {
      bank[i] = await ctx.decodeAudioData(
        Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer,
      );
    });
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function setSound(on) {
  enabled = on;
  if (enabled) unlock();
}
export function sound(i, volume, rate = 1) {
  if (!enabled || !bank[i]) return;
  const s = ctx.createBufferSource(),
    gain = ctx.createGain();
  s.buffer = bank[i];
  s.playbackRate.value = rate;
  gain.gain.value = volume;
  s.connect(gain).connect(ctx.destination);
  s.start();
}
export function cue(event, k) {
  if (event === "floor") return k === 2 ? 1 : 3;
  if (event === "hit") return k === 2 ? 4 : 0;
  return event === "roll" ? 5 : event === "slide" ? 6 : 2;
}

// A short resonant layer over the recorded contact. No music or voices.
export function impact(kind, foil, strength) {
  if (!enabled || !ctx) return;
  const pitch = foil ? 2100 : ([650, 135, 1280][kind] ?? 650);
  const duration = foil ? 0.09 : ([0.032, 0.105, 0.14][kind] ?? 0.04);
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  osc.type = kind === 1 ? "triangle" : "sine";
  osc.frequency.value = pitch * (0.95 + Math.random() * 0.1);
  osc.frequency.exponentialRampToValueAtTime(
    pitch * (kind === 1 ? 0.48 : 0.9),
    t + duration,
  );
  gain.gain.setValueAtTime((0.35 + strength) * (kind === 1 ? 0.24 : 0.065), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
  if (strength < 0.55) return;
  const low = ctx.createOscillator(),
    body = ctx.createGain();
  low.frequency.setValueAtTime([145, 105, 175][kind] ?? 145, t);
  low.frequency.exponentialRampToValueAtTime(65, t + 0.07);
  body.gain.setValueAtTime(0.12 * strength, t);
  body.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
  low.connect(body).connect(ctx.destination);
  low.start(t);
  low.stop(t + 0.085);
}
// Fase 69: El Show de Tito has a live audience. Applause is synthesized
// (no new clips): short bursts of band-passed noise, each a hand clap, at
// random moments; more claps, closer together and louder for a bigger
// reaction. level 0..1; ms how long the audience keeps clapping.
let noise;
function grain() {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}
// Fase 72: each clap was three audio nodes made on the spot, up to ~175 claps
// (525 nodes) at once after a shot on Tito's show. The audience is recorded
// once per reaction with an OfflineAudioContext and replayed from a single
// buffer; until that take is ready, it claps live as before.
const takes = new Map();
function claps(audio, out, t0, level, ms) {
  const n = Math.round(18 + 90 * level * (ms / 1000));
  for (let i = 0; i < n; i++) {
    // Denser at the start, thinning out as the audience settles.
    const at = t0 + (ms / 1000) * Math.pow(Math.random(), 1.6),
      s = audio.createBufferSource(),
      band = audio.createBiquadFilter(),
      env = audio.createGain();
    s.buffer = grain();
    band.type = "bandpass";
    band.frequency.value = 900 + Math.random() * 1600;
    band.Q.value = 1.2;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.5, at + 0.002);
    env.gain.exponentialRampToValueAtTime(
      0.001,
      at + 0.03 + Math.random() * 0.03,
    );
    s.connect(band).connect(env).connect(out);
    s.start(at, Math.random() * 0.4, 0.08);
  }
}
function record(level, ms) {
  const key = level + ":" + ms;
  if (takes.has(key) || !window.OfflineAudioContext) return;
  const rate = ctx.sampleRate,
    studio = new OfflineAudioContext(
      1,
      Math.ceil(rate * (ms / 1000 + 0.15)),
      rate,
    );
  takes.set(key, null);
  claps(studio, studio.destination, 0, level, ms);
  studio
    .startRendering()
    .then((buffer) => takes.set(key, buffer))
    .catch(() => takes.delete(key));
}
// The reactions a show will need, recorded before its first shot.
export function rehearse(list) {
  if (!enabled || !ctx) return;
  for (const [level, ms] of list) record(level, ms);
}
export function applause(level = 0.6, ms = 1400) {
  if (!enabled || !ctx) return;
  const out = ctx.createGain();
  out.gain.value = 0.12 + 0.22 * level;
  out.connect(ctx.destination);
  const take = takes.get(level + ":" + ms);
  if (take) {
    const s = ctx.createBufferSource();
    s.buffer = take;
    s.connect(out);
    s.start();
    return;
  }
  record(level, ms);
  claps(ctx, out, ctx.currentTime, level, ms);
}
// The tube losing the signal between shots: a soft hiss of static.
export function hiss(volume = 0.15, ms = 450) {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime,
    s = ctx.createBufferSource(),
    band = ctx.createBiquadFilter(),
    env = ctx.createGain();
  s.buffer = grain();
  s.loop = true;
  band.type = "highpass";
  band.frequency.value = 2500;
  env.gain.setValueAtTime(volume, t0);
  env.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000);
  s.connect(band).connect(env).connect(ctx.destination);
  s.start(t0);
  s.stop(t0 + ms / 1000 + 0.05);
}

// A theme's sting (src/modes/<id>/themes.js): synth notes, filtered noise and
// recorded clips at another pitch, all scheduled at once. Once per show.
export function sting(notes) {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + 0.01;
  for (const n of notes) {
    const at = t0 + (n.at ?? 0),
      d = n.d ?? 0.1;
    let src;
    if (n.clip != null) {
      if (!bank[n.clip]) continue;
      src = ctx.createBufferSource();
      src.buffer = bank[n.clip];
      src.playbackRate.value = n.rate ?? 1;
    } else if (n.noise) {
      src = ctx.createBufferSource();
      src.buffer = grain();
    } else {
      src = ctx.createOscillator();
      src.type = n.wave ?? "sine";
      src.frequency.setValueAtTime(n.f, at);
      if (n.to) src.frequency.exponentialRampToValueAtTime(n.to, at + d);
    }
    let node = src;
    if (n.noise) {
      const filter = ctx.createBiquadFilter();
      filter.type = n.band ?? "bandpass";
      filter.frequency.value = n.f ?? 1000;
      node = node.connect(filter);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(n.v ?? 0.2, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + d);
    node = node.connect(gain);
    if (n.pan && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = n.pan;
      node = node.connect(pan);
    }
    node.connect(ctx.destination);
    src.start(at);
    src.stop(at + d + 0.02);
  }
}
