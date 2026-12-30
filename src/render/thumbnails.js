// The WebGL print includes its rim. The Canvas 2D fallback needs CSS.
// Store that fact with the winning URL, even if a synchronous read overtakes
// the idle WebP encoder or the printer loses its context.
export function thumbnailCache(keyOf, render) {
  const entries = new Map();
  const making = new Set();
  function get(d) {
    const key = keyOf(d);
    if (!entries.has(key)) {
      const { canvas, rim } = render(d);
      entries.set(key, { url: canvas.toDataURL("image/webp", 0.95), rim });
    }
    return entries.get(key);
  }

  function printAhead(d) {
    const key = keyOf(d);
    if (entries.has(key) || making.has(key)) return;
    making.add(key);
    const { canvas, rim } = render(d);
    canvas.toBlob(
      (blob) => {
        making.delete(key);
        if (blob && !entries.has(key))
          entries.set(key, { url: URL.createObjectURL(blob), rim });
      },
      "image/webp",
      0.95,
    );
  }
  return { get, printAhead };
}
