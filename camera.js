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
