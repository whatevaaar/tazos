// Web vibration encodes duration, not amplitude. Keep the patterns short;
// native drivers can later translate the same semantic events independently.
export const patterns = {
  impact: { pulses: [18], priority: 3 },
  "impact-plastic": { pulses: [22], priority: 3 },
  "impact-jumbo": { pulses: [33], priority: 3 },
  "impact-metal": { pulses: [29, 23, 10], priority: 3 },
  floor: { pulses: [17], priority: 2 },
  landing: { pulses: [10], priority: 1 },
  grip: { pulses: [9], priority: 1 },
  release: { pulses: [14], priority: 2 },
  capture: { pulses: [19], priority: 4 },
  "capture-two": { pulses: [18, 90, 23], priority: 4 },
  "capture-many": { pulses: [18, 90, 23, 90, 28], priority: 4 },
  reveal: { pulses: [20, 40, 30], priority: 4 },
  tear: { pulses: [15], priority: 2 },
  wager: { pulses: [30, 40, 60], priority: 4 },
  select: { pulses: [9], priority: 1 },
  lens: { pulses: [8, 32, 8], priority: 1 },
  flip: { pulses: [12], priority: 1 },
  reward: { pulses: [12, 40, 20, 45, 32], priority: 5 },
  victory: { pulses: [17, 55, 25, 55, 40], priority: 5 },
  defeat: { pulses: [40, 45, 15], priority: 5 },
  draw: { pulses: [18, 50, 18], priority: 5 },
  "charge-one": { pulses: [16, 30, 24], priority: 4 },
  "charge-two": { pulses: [16, 28, 24, 28, 36], priority: 4 },
  blast: { pulses: [43, 35, 17], priority: 5 },
  shield: { pulses: [25, 19, 12], priority: 5 },
  bank: { pulses: [16], priority: 2 },
  duplicate: { pulses: [18, 48, 18], priority: 5 },
  rewind: { pulses: [32, 35, 19, 35, 10], priority: 5 },
  gravity: { pulses: [18, 32, 9], priority: 2 },
  magnet: { pulses: [9, 32, 18], priority: 2 },
  "rewind-ready": { pulses: [10, 35, 10], priority: 2 },
  "ad-ready": { pulses: [12, 28, 12], priority: 2 },
  dynamite: { pulses: [42, 22, 14], priority: 5 },
  glue: { pulses: [29, 12, 9], priority: 5 },
  lightning: { pulses: [12, 30, 23], priority: 5 },
  xray: { pulses: [15, 18, 9], priority: 3 },
};
export const levels = ["off", "soft", "normal", "strong"];
export function preferences(value) {
  return {
    level: levels.includes(value?.level) ? value.level : "normal",
    ui: typeof value?.ui === "boolean" ? value.ui : true,
  };
}
export function webPattern(pulses, level, strength = 1) {
  const scale = { off: 0, soft: 0.65, normal: 1, strong: 1.35 }[level];
  return pulses.map((ms, i) =>
    i % 2 ? ms : Math.round(ms * scale * Math.max(0, Math.min(1, strength))),
  );
}

// The impulse already comes from Rapier. Visual finishes don't alter it.
// Square-root compression keeps small meaningful contacts perceptible.
export function contactCue(event, impulse, kind, hit = false) {
  if (!Number.isFinite(impulse) || impulse <= 0) return null;
  const strength = Math.sqrt(Math.min(1, impulse / 65));
  if (event === "hit")
    return {
      event:
        ["impact-plastic", "impact-jumbo", "impact-metal"][kind] ??
        "impact-plastic",
      strength: Math.max(0.35, strength),
    };
  if (event === "floor" && !hit)
    return { event: "floor", strength: Math.max(0.4, strength) };
  if (event === "fall" && hit && impulse >= 7)
    return { event: "landing", strength: Math.max(0.55, strength) };
  return null;
}
export function captureCue(count) {
  return count <= 0
    ? null
    : count === 1
      ? "capture"
      : count === 2
        ? "capture-two"
        : "capture-many";
}

// Hysteresis for a user-driven lenticular reveal, not an animation loop.
export function lensState(previous, angle, blend) {
  const front = Math.cos((angle * Math.PI) / 180) > 0;
  return front && blend >= (previous ? 0.25 : 0.8);
}
export function resultCue(lead, duo = false) {
  return !lead ? "draw" : lead > 0 && !duo ? "defeat" : "victory";
}
export function girlCue(before, after) {
  return before === after
    ? null
    : (["gravity", "rewind-ready", "magnet"][after] ?? null);
}
