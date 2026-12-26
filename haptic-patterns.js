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
