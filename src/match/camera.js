// Vertical centre of the board on screen, as a share of the height.
export const CY = 0.45;
export function turn({ x, y, z }, a) {
  return {
    x: x * Math.cos(a) + z * Math.sin(a),
    y,
    z: z * Math.cos(a) - x * Math.sin(a),
  };
}
export function rotateFace({ x, y, z, w }, a) {
  const c = Math.cos(a / 2),
    s = Math.sin(a / 2);
  return {
    x: c * x + s * z,
    y: c * y + s * w,
    z: c * z - s * x,
    w: c * w - s * y,
  };
}
export function follow(delta, age) {
  return age < 0.11 ? 0 : 1 - Math.exp(-Math.min(0.05, delta) * 7);
}

// Recoil along the throw, with the same decay at every refresh rate.
export function recoilTransform(now, kickTime, kickAngle, kick) {
  const ms = Math.max(0, now - kickTime),
    recoil = kick * Math.exp(-ms / 100) * Math.cos(ms / 21);
  return kick > 0.2 && ms < 400
    ? "translate(" +
        (-Math.sin(kickAngle) * recoil).toFixed(1) +
        "px," +
        (Math.cos(kickAngle) * recoil).toFixed(1) +
        "px)"
    : "";
}
