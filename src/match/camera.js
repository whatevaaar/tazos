// Vertical centre of the board on screen, as a share of the height.
export const CY = 0.45;
/**
 * Gira un punto de la mesa; `y`, si viene, pasa igual.
 * @param {{ x: number, y?: number, z: number }} q
 * @param {number} a
 */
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

// A miss can start outside the viewport too. Only skip dead time after
// clearing every piece and travelling away. Walls can send it back.
export function departed(eng, project, w, h, scale, radius) {
  const b = eng.shot;
  if (!b || eng.world.sides.length || !b.isEnabled()) return false;
  const p = b.translation(),
    [x, y] = project(p),
    margin = radius * scale;
  if (x >= -margin && x <= w + margin && y >= -margin && y <= h + margin)
    return false;
  const v = b.linvel();
  return eng.world.pieces.every((d) => {
    const q = d.translation(),
      dx = p.x - q.x,
      dz = p.z - q.z;
    return dx * v.x + dz * v.z >= 0 && Math.hypot(dx, dz) > radius + 1.35;
  });
}

// Keep the exact same Rapier steps as a saved replay, with a bounded
// frame budget. Stop if an unexpected contact occurs.
export function finishMiss(eng, hit) {
  const end = performance.now() + 6;
  for (let i = 0; i < 120 && performance.now() < end; i++) {
    if (eng.step()) return true;
    if (hit()) break;
  }
  return false;
}
