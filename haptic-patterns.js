// Web vibration encodes duration, not amplitude. Keep the patterns short;
// native drivers can later translate the same semantic events independently.
export const patterns = {
  impact: { pulses: [18], priority: 3 },
  capture: { pulses: [12], priority: 2 },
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
