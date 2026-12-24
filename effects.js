import clips from "./clips.json";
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
export function toggle() {
  enabled = !enabled;
  if (enabled) unlock();
  return enabled;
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
