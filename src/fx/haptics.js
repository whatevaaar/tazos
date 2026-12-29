import { sonda } from "../medidor.js";
import { patterns, preferences, webPattern } from "./haptic-patterns.js";

// A synchronous presentation service. No dependency on game state, timers,
// physics time or DOM; the driver and wall clock are replaceable in tests.
export function createHaptics(driver, now = () => performance.now()) {
  let prefs = preferences(),
    until = -Infinity,
    priority = 0,
    active = false;
  function stop() {
    if (active) {
      try {
        driver.stop();
      } catch {
        // A device/driver failure cannot interrupt gameplay.
      }
    }
    active = false;
    until = -Infinity;
    priority = 0;
  }
  return {
    get available() {
      return driver.available;
    },
    configure(value) {
      stop();
      prefs = preferences(value);
    },
    stop,
    play(event, { strength = 1, ui = false } = {}) {
      const spec = Object.hasOwn(patterns, event) ? patterns[event] : null;
      if (
        !spec ||
        !driver.available ||
        prefs.level === "off" ||
        (ui && !prefs.ui) ||
        !Number.isFinite(strength)
      )
        return false;
      const pulses = webPattern(spec.pulses, prefs.level, strength);
      if (!pulses.some((ms, i) => i % 2 === 0 && ms > 0)) return false;
      const t = now();
      if (t < until && spec.priority <= priority) return false;
      const antes = sonda?.("vibra");
      try {
        if (!driver.play(pulses, event)) return false;
      } catch {
        return false;
      } finally {
        sonda?.(antes);
      }
      active = true;
      priority = spec.priority;
      until =
        t +
        Math.max(
          80,
          pulses.reduce((a, b) => a + b, 0),
        );
      return true;
    },
  };
}
