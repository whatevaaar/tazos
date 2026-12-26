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
