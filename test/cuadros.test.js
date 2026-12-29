// tools/cuadros.mjs, el que mide los cuadros de una partida: con una página de
// mentira cuyo trabajo se conoce, las cuentas tienen que dar ese trabajo.
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { corre, partida, tabla } from "../tools/cuadros.mjs";

test("la partida es normal: chapas de plástico, contra Lola y te toca", () => {
  const { active, launcher, bag } = partida();
  assert.equal(active.rival, "lola");
  assert.equal(active.turn, 0);
  assert.deepEqual([...new Set(active.table.map((d) => d.k))], [0]);
  assert.ok(bag.some((d) => d.uid === launcher));
});

test("la tabla da la mediana de las rondas, y deja vacío lo que no se midió", () => {
  const ronda = (v) => ({
      apunta: { "js ms": v },
      total: { "hilo ms": Number.NaN },
    }),
    t = tabla(["a/antes.html"], [[ronda(9), ronda(2), ronda(4)]]);
  assert.equal(t["apunta · antes"]["js ms"], 4);
  assert.equal(t["total · antes"]["hilo ms"], "");
  assert.equal(t["vuelo · antes"].cuadros, "");
});

// Un juego de mentira: apuntar cuesta 3 ms por movimiento y soltar, 40. La
// mesa retrocede (pegó) a los 200 ms de soltar. El reloj avanza a mano, así
// que da igual qué tan rápida sea la máquina.
const MUEVE = 3,
  SUELTA = 40,
  PEGA = 200;
function pagina(log) {
  let t = 0,
    cola = [],
    turnos = [],
    soltado = Infinity;
  const encima = { canvas: { className: "over" } };
  class Contexto {
    clearRect() {}
  }
  const canvas = {
      style: {
        get transform() {
          return t - soltado > PEGA ? "translate(1px,1px)" : "";
        },
      },
      onpointerdown: () => log.push("toca"),
      onpointermove() {
        t += MUEVE;
        requestAnimationFrame(() =>
          Contexto.prototype.clearRect.call(encima, 0, 0, 1, 1),
        );
      },
      onpointerup() {
        t += SUELTA;
        soltado = t;
      },
    },
    globales = {
      localStorage: { setItem: (k) => log.push(k) },
      CanvasRenderingContext2D: Contexto,
      performance: { now: () => t },
      document: {
        querySelector: (q) =>
          q === "#boot"
            ? null
            : q === "#turno"
              ? { textContent: "¡Tu turno!" }
              : canvas,
      },
      requestAnimationFrame: (fn) => cola.push(fn),
      setTimeout: (fn, ms) => turnos.push({ fn, at: t + ms }),
      setInterval(fn) {
        const r = { fn, at: t, cada: 1 };
        turnos.push(r);
        return r;
      },
      clearInterval: (r) => (turnos = turnos.filter((x) => x !== r)),
    };
  const viejos = {},
    azar = Math.random;
  globales.window = globalThis;
  for (const [k, value] of Object.entries(globales)) {
    viejos[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, {
      ...{ value, configurable: true, writable: true },
    });
  }
  // Un milisegundo por vuelta, y un cuadro cada 16.
  let cuadro = 0;
  const avanza = () => {
    t++;
    for (const r of [...turnos])
      if (r.at <= t) {
        if (!r.cada) turnos = turnos.filter((x) => x !== r);
        r.fn();
      }
    if (t >= cuadro + 16) {
      cuadro = t;
      const ahora = cola;
      cola = [];
      for (const fn of ahora) fn(t);
    }
  };
  return {
    on: (_, fn) => fn(new Error("de prueba")),
    addInitScript: async (fn, a) => fn(a),
    goto: async (url) => log.push(url),
    waitForFunction: async (fn) => assert.ok(fn()),
    waitForTimeout: async () => {},
    async evaluate(fn, a) {
      let r;
      fn(a).then((v) => (r = v));
      while (!r) {
        avanza();
        await null;
      }
      return r;
    },
    cierra() {
      Math.random = azar;
      for (const [k, d] of Object.entries(viejos))
        if (d) Object.defineProperty(globalThis, k, d);
        else delete globalThis[k];
      delete globalThis.sortea;
      delete globalThis.medida;
      delete globalThis.cancelAnimationFrame;
    },
  };
}
function navegador(log) {
  let segundos = 0;
  return {
    async launch(opciones) {
      log.push(opciones);
      return {
        close: async () => log.push("cierra"),
        async newContext() {
          const page = pagina(log);
          return {
            newPage: async () => page,
            newCDPSession: async () => ({
              async send(que, { rate } = {}) {
                if (rate) log.push("cpu " + rate);
                return {
                  metrics: [{ name: "TaskDuration", value: segundos++ }],
                };
              },
            }),
            close: async () => page.cierra(),
          };
        },
      };
    },
  };
}
test("mide lo que la página hace en cada momento, y a 30 junta el doble", async () => {
  mock.method(console, "log", () => {});
  try {
    const log = [],
      args = ["x/uno.html", "--rondas", "1", "--rate", "6"],
      { que, filas } = await corre(args, { chromium: navegador(log) });
    assert.match(que, /chromium · 393x852 a 3x · CPU 6x · tope 60/);
    assert.ok(log.includes("cpu 6") && log.includes("cierra"));
    assert.ok(log.some((l) => /uno\.html\?prueba$/.test(l)));
    assert.equal(filas["soltar · uno"]["js máx"], SUELTA);
    assert.equal(filas["reposo · uno"]["js máx"], 0);
    assert.equal(filas["total · uno"]["hilo ms"], 1000);
    const apunta = filas["apunta · uno"];
    assert.ok(apunta["js ms"] >= MUEVE && apunta["js ms"] < 2 * MUEVE);
    for (const fase of ["vuelo", "impacto", "asienta"])
      assert.ok(filas[fase + " · uno"].cuadros > 0, fase);
    // El tope de 30 entrega uno de cada dos cuadros.
    const lento = [];
    const r = await corre(
      ["--rondas", "1", "--tope", "30", "--motor", "webkit", "--sin-gpu"],
      { webkit: navegador(lento) },
    );
    assert.match(r.que, /webkit.*CPU 1x.*tope 30.*sin GPU/);
    assert.equal(r.filas["total · Tazos"]["hilo ms"], "");
    const dos = r.filas["apunta · Tazos"];
    assert.ok(dos["cuadro ms"] > 1.8 * apunta["cuadro ms"]);
    assert.ok(dos["dibujos/cuadro"] > 1.5 * apunta["dibujos/cuadro"]);
  } finally {
    mock.restoreAll();
  }
});
