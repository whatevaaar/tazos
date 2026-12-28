// Las campañas comparten stage(). Observar el repintado real evita que
// un atajo por modo vuelva a estirar la ilustración al tamaño del teléfono.
export function restaurarMesa() {
  const base = document.querySelector("main > canvas"),
    over = document.querySelector("canvas.over"),
    ctx = base.getContext("2d"),
    top = over.getContext("2d");
  for (const g of [ctx, top]) {
    g.resetTransform();
    g.clearRect(0, 0, base.width, base.height);
  }
  top.fillRect(base.width - 1, base.height - 1, 1, 1);
  const proto = globalThis.CanvasPattern.prototype,
    original = proto.setTransform,
    fill = ctx.fillRect;
  const matrices = new WeakMap();
  let piso;
  try {
    proto.setTransform = function (m) {
      matrices.set(this, m);
      return original.call(this, m);
    };
    ctx.fillRect = function (...args) {
      piso ??= matrices.get(this.fillStyle);
      return fill.apply(this, args);
    };
    base.dispatchEvent(new Event("contextrestored"));
  } finally {
    proto.setTransform = original;
    ctx.fillRect = fill;
  }
  if (!piso)
    throw Error("El piso debe usar el patrón de mundo compartido con Canal 99");
  // Las dos filas de la matriz tienen la misma escala salvo la perspectiva
  // vertical de la cámara, incluso al rotar o cambiar el ancho del dispositivo.
  const horizontal = Math.hypot(piso.a, piso.c),
    vertical = Math.hypot(piso.b, piso.d);
  if (!(horizontal > 0 && Math.abs(vertical / horizontal - 0.8) < 1e-6))
    throw Error("La proporción del viewport deformó el piso");
  const alpha = (g) =>
    g.getImageData(base.width - 1, base.height - 1, 1, 1).data[3];
  return [alpha(ctx), alpha(top), ctx.getTransform().a, top.getTransform().a];
}
