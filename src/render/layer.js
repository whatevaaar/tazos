// A restored 2D context starts at identity even without a viewport resize.
// Use the actual backing dimensions, including the DPR cap and rounding.
export function clearLayer(ctx, width, height) {
  const sx = ctx.canvas.width / width,
    sy = ctx.canvas.height / height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.clearRect(0, 0, width, height);
}
