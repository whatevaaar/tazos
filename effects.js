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
}

// A cortinilla's sting (cortinillas.js): synth notes, filtered noise and
// recorded clips at another pitch, all scheduled at once. Once per show.
let noise;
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
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate >> 1, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      src = ctx.createBufferSource();
      src.buffer = noise;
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
