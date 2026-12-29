// El botón o gesto de atrás de Android (ADR 0015). Hace lo que haría tu dedo:
// toca la salida de la pantalla abierta o el menú de la mesa, y así pasa por
// los mismos caminos que ya guardan. Solo lo lleva la app: src/nativo/arranque.js.
//
// Cierra la pantalla, o abre la pausa a media partida; en el inicio, la app se
// va al fondo. Donde hay que decidir (una pregunta, un premio por abrir) no hace
// nada: nunca contesta por ti.

// Cómo se llaman las salidas. En la pausa, la salida es seguir jugando.
const SALIDAS =
  /^(Volver|Menú principal|Guardar y volver|Más tarde|Listo$|Salir|Al expediente|Dejar la mía|Cambiar$)/;

const visible = (el) => !!el && !el.hidden;

// La salida de una pantalla: la última, que es la de menos compromiso.
export function salida(panel) {
  const botones = [...panel.querySelectorAll("button")].filter(
    (b) => !b.disabled && b.getClientRects().length > 0,
  );
  if (panel.classList.contains("pausa"))
    return botones.find((b) => b.textContent.trim() === "Continuar");
  return botones.findLast((b) => SALIDAS.test(b.textContent.trim()));
}

// alFondo(): manda la app al fondo, sin cerrarla. Lo que hizo, por su nombre.
export function atras(alFondo, doc = document) {
  const $ = (s) => doc.querySelector(s),
    panel = $("section");
  // El loader mientras carga o si falló. Al terminar se desvanece (.out).
  const carga = $("#boot");
  if (carga && !carga.classList.contains("out")) return (alFondo(), "fondo");
  // Una pregunta en la mesa, o el arte de un modo que está por abrir.
  if (visible($("#ask")) || visible($("#sintoniza"))) return "espera";
  if (visible(panel)) {
    if (panel.querySelector(".dock")) return (alFondo(), "fondo");
    const b = salida(panel);
    b?.click();
    return b ? "salida" : "espera";
  }
  // El corte dura medio segundo. Con la pausa ya pedida, otro toque la quitaría.
  const menu = $("#home");
  if (visible($("#corte")) || menu.getAttribute("aria-pressed") === "true")
    return "espera";
  menu.click();
  return "menú";
}
