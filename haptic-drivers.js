// No browser globals at import time: unit tests and unsupported hosts are safe.
export function webDriver(navigator) {
  if (typeof navigator?.vibrate !== "function")
    return { available: false, play: () => false, stop: () => {} };
  return {
    available: true,
    play: (pulses) => navigator.vibrate(pulses),
    stop: () => navigator.vibrate(0),
  };
}
