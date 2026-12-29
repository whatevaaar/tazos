// El botón de atrás de Android (src/nativo/atras.js, ADR 0015) contra una
// página de mentira: qué toca en cada pantalla y cuándo no hace nada. El
// recorrido con el juego de verdad está en test/e2e/android.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { atras, salida } from "../src/nativo/atras.js";

const boton = (textContent, extra = {}) => ({
  ...{ textContent, disabled: false, visto: true, ...extra },
  getClientRects() {
    return this.visto ? [{}] : [];
  },
  click() {
    this.tocado = true;
  },
});
const panel = (botones = [], { clases = [], dock = false } = {}) => ({
  hidden: false,
  classList: { contains: (c) => clases.includes(c) },
  querySelectorAll: () => botones,
  querySelector: (s) => (s === ".dock" && dock ? {} : null),
});
const menu = (pedida) => ({ ...boton("Menú"), getAttribute: () => pedida });
function pagina(nodos = {}) {
  const base = {
    section: { hidden: true },
    "#ask": { hidden: true },
    "#corte": { hidden: true },
    "#home": menu(null),
    ...nodos,
  };
  let fondo = 0;
  const que = atras(() => fondo++, { querySelector: (s) => base[s] ?? null });
  return { que, fondo, menu: !!base["#home"].tocado };
}

test("en el inicio y en el loader, la app se va al fondo", () => {
  const p = panel([boton("Jugar")], { dock: true });
  assert.deepEqual(pagina({ section: p }), {
    ...{ que: "fondo", fondo: 1, menu: false },
  });
  const cargando = { classList: { contains: () => false } },
    yaCargo = { classList: { contains: (c) => c === "out" } };
  assert.equal(pagina({ "#boot": cargando }).que, "fondo");
  assert.equal(pagina({ "#boot": yaCargo }).que, "menú");
});

test("en la mesa toca el menú; con la pausa ya pedida o en un corte, nada", () => {
  assert.deepEqual(pagina(), { que: "menú", fondo: 0, menu: true });
  assert.equal(pagina({ "#home": menu("true") }).menu, false);
  assert.equal(pagina({ "#corte": { hidden: false } }).menu, false);
});

test("una pregunta no se contesta ni se salta", () => {
  for (const id of ["#ask", "#sintoniza"])
    assert.deepEqual(pagina({ [id]: { hidden: false } }), {
      ...{ que: "espera", fondo: 0, menu: false },
    });
});

test("en la pausa sigue la partida: nunca sale ni se rinde", () => {
  const b = ["Continuar", "Salir y seguir después", "Rendirse"].map((t) =>
    boton(t),
  );
  assert.equal(
    pagina({ section: panel(b, { clases: ["pausa"] }) }).que,
    "salida",
  );
  assert.deepEqual(
    b.map((x) => !!x.tocado),
    [true, false, false],
  );
});

test("cada pantalla, por su salida", () => {
  const casos = [
    [["Sonido: sí", "Pasar mi partida", "Volver"], "Volver"],
    [["Volver a la mesa", "Volver"], "Volver"],
    [["Reemplazar mi partida", "Dejar la mía"], "Dejar la mía"],
    [["Mantén para jugar", "Cambiar"], "Cambiar"],
    [["Presentarse al examen", "Guardar y volver"], "Guardar y volver"],
    [["Abrir la carta", "Más tarde"], "Más tarde"],
    [["Seguir contra Rocco", "Ahora no", "Salir"], "Salir"],
    [["Revancha", "Salir · tu programación se guarda"], /^Salir/],
    [["Lanzar con esta", "Volver al álbum"], "Volver al álbum"],
    [["Listo"], "Listo"],
  ];
  for (const [textos, va] of casos)
    assert.match(
      salida(panel(textos.map((t) => boton(t)))).textContent,
      new RegExp(va),
    );
});

test("sin salida a la vista no toca nada", () => {
  const sobre = boton("Menú principal", { visto: false });
  for (const b of [
    [sobre],
    [boton("Saltar"), boton("Abrir tu premio")],
    [boton("Volver", { disabled: true })],
    [],
  ])
    assert.equal(pagina({ section: panel(b) }).que, "espera");
  assert.ok(!sobre.tocado);
});
