// El medidor (src/medidor.js): reparte el tiempo entre etapas sin contarlo dos
// veces y distingue un tope del sistema de un juego lento.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import * as medidor from "../src/medidor.js";
import { copia } from "../src/ui/copia.js";
import { alterna, escucha } from "../src/ui/medidor.js";

let t = 0,
  m;
const abre = () => ((t = 0), (m = medidor.enciende(() => t)));
afterEach(() => m?.apaga());

// n cuadros de `ms` en un momento, con `juego` ms de trabajo en la mesa.
let ahora = 0;
function cuadros(n, ms, momento, juego = 0) {
  for (let i = 0; i < n; i++) {
    m.cuadro(ahora, momento);
    medidor.sonda("mesa");
    t += juego;
    medidor.sonda(null);
    ahora += ms;
  }
  m.cuadro(ahora, momento);
}

// Con la sonda apagada, una marca no dice nada ni le pregunta la hora a nadie.
const apagada = () =>
  medidor.sonda("mesa") === null && medidor.sonda() === null;
test("apagado, las marcas del juego no hacen nada", () => {
  let horas = 0;
  assert.ok(apagada());
  m = medidor.enciende(() => ++horas);
  medidor.sonda("mesa");
  assert.equal(medidor.sonda(), "mesa");
  assert.equal(horas, 2);
  m.apaga();
  assert.ok(apagada());
  assert.equal(horas, 2, "ni mira el reloj");
});
test("recién abierto, sin un solo cuadro, el informe sale igual", () => {
  abre();
  const r = m.resumen();
  assert.equal(r.tope, null);
  assert.match(medidor.veredicto(r), /quieta/);
  assert.match(medidor.informe(r, []), /sin dato/);
});
test("el tope es el más cercano a lo que da el teléfono", () => {
  for (const [ms, tope] of [
    [8.3, 120],
    [16.7, 60],
    [20, 60],
    [33.3, 30],
    [100, 30],
  ]) {
    abre();
    cuadros(60, ms, "reposo");
    assert.equal(m.resumen().tope, tope, ms + " ms");
    m.apaga();
  }
});

test("una etapa dentro de otra no se cuenta dos veces", () => {
  abre();
  m.cuadro(0, "golpe");
  const fuera = medidor.sonda("fisica");
  t += 3;
  const dentro = medidor.sonda("sonido");
  t += 2;
  medidor.sonda(dentro);
  t += 1;
  medidor.sonda(fuera);
  t += 50; // ya no es de nadie
  m.cuadro(16, "golpe");
  const [f] = m.resumen().filas;
  assert.deepEqual(f.etapas, { fisica: 4, sonido: 2 });
  assert.equal(f.juego, 6);
});

test("tope del sistema: 30 en reposo y el juego los alcanza", () => {
  abre();
  cuadros(60, 33.3, "reposo");
  cuadros(60, 33.3, "apuntando", 9);
  const r = m.resumen();
  assert.equal(r.tope, 30);
  assert.equal(r.filas[1].perdidos, 0);
  assert.match(medidor.veredicto(r), /limita a 30.*va al tope/);
});

test("juego lento: el teléfono da 60 y el trabajo no cabe", () => {
  abre();
  cuadros(60, 16.7, "reposo");
  cuadros(60, 50, "vuelo", 45);
  const r = m.resumen();
  assert.equal(r.tope, 60);
  assert.match(medidor.veredicto(r), /100 %.*el juego tarda/);
});

test("un vuelo malo no se esconde detrás de mucho apuntar", () => {
  abre();
  cuadros(60, 33.3, "reposo");
  cuadros(900, 33.3, "apuntando", 9);
  cuadros(20, 66.6, "vuelo", 50);
  assert.match(medidor.veredicto(m.resumen()), /100 %.*vuelo.*tarda/);
});

test("ni tope ni juego: lo que se pierde es de la GPU o del sistema", () => {
  abre();
  cuadros(60, 16.7, "reposo");
  cuadros(60, 50, "vuelo", 3);
  assert.match(medidor.veredicto(m.resumen()), /no es el código del juego/);
});

test("sin reposo suficiente no se inventa un tope, y una pausa no es un cuadro", () => {
  abre();
  cuadros(5, 16.7, "vuelo");
  ahora += 60000;
  cuadros(5, 16.7, "vuelo");
  const r = m.resumen();
  assert.equal(r.tope, null);
  assert.ok(r.filas[0].peor < 17);
  assert.match(medidor.veredicto(r), /quieta/);
});

test("el informe dice todo lo que hace falta y nada de quién juega", () => {
  abre();
  cuadros(60, 33.3, "reposo");
  m.toque();
  cuadros(3, 66.6, "golpe", 30);
  const texto = medidor.informe(m.resumen(), [["Lienzo", "786x1704"]]);
  for (const parte of [
    ...["Tope en reposo: 30", "Lienzo: 786x1704", "[golpe] 15.0 fps"],
    ...["Mesa (2D) 30.0", "perdidos 3 de 3", "Los peores cuadros:"],
  ])
    assert.ok(texto.includes(parte), parte + "\n" + texto);
});

// ── En pantalla ───────────────────────────────────────────────────────────
function pantalla(t, { gl = true, copiar = async () => {} } = {}) {
  stage();
  const oyentes = new Set();
  let cola = [];
  const globales = {
    innerWidth: 393,
    innerHeight: 852,
    devicePixelRatio: 3,
    navigator: { userAgent: "iPhone", clipboard: { writeText: copiar } },
    requestAnimationFrame: (fn) => cola.push(fn),
    cancelAnimationFrame: () => (cola = []),
    addEventListener: (_, fn) => oyentes.add(fn),
    removeEventListener: (_, fn) => oyentes.delete(fn),
  };
  for (const [k, value] of Object.entries(globales)) {
    const antes = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, {
      ...{ value, configurable: true, writable: true },
    });
    t.after(() =>
      antes
        ? Object.defineProperty(globalThis, k, antes)
        : delete globalThis[k],
    );
  }
  const contexto = {
      getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }),
      getParameter: () => "Apple GPU",
      isContextLost: () => false,
    },
    host = {
      que: "reposo",
      momento: () => host.que,
      lienzos: () => ({
        mesa: { width: 786, height: 1704 },
        chapas: gl ? { getContext: () => contexto } : null,
      }),
    };
  let ahora = 0;
  return {
    ...{ host, oyentes },
    corre(n, ms) {
      for (let i = 0; i < n; i++) {
        const fns = cola;
        cola = [];
        ahora += ms;
        for (const fn of fns) fn(ahora);
      }
    },
    caja: () => document.body.querySelector("aside"),
    boton: (i) => document.body.querySelectorAll("aside button")[i],
  };
}
test("cinco toques seguidos lo abren; sueltos, no", () => {
  const titulo = {};
  let abre = 0;
  escucha(titulo, () => abre++);
  for (let i = 0; i < 9; i++) titulo.onclick({ timeStamp: i * 1000 });
  assert.equal(abre, 0);
  for (let i = 0; i < 5; i++) titulo.onclick({ timeStamp: 60000 + i * 200 });
  assert.equal(abre, 1);
  escucha(null, () => abre++);
});
test("en pantalla: escribe una vez por segundo, copia y se cierra sin dejar nada", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let copiado;
  const p = pantalla(t, { copiar: async (x) => (copiado = x) });
  alterna(p.host);
  assert.ok(!apagada());
  p.corre(70, 33.3);
  p.host.que = "vuelo";
  for (let i = 0; i < 40; i++) {
    for (const fn of p.oyentes) fn();
    const antes = medidor.sonda("fisica");
    medidor.sonda(antes);
    p.corre(1, 33.3);
  }
  const texto = p.caja().querySelector("span").textContent;
  assert.match(texto, /^30 fps · tope 30\n/);
  assert.match(texto, /vuelo: juego[^]*Física[^]*va al tope/);
  await p.boton(0).onclick();
  assert.equal(p.boton(0).textContent, "Copiado");
  t.mock.timers.tick(2000);
  assert.equal(p.boton(0).textContent, "Copiar informe");
  assert.ok(copiado.includes("WebGL: sí · Apple GPU"));
  assert.ok(copiado.includes("Pantalla: 393x852 a 3x"));
  p.boton(1).onclick();
  assert.equal(p.caja(), null);
  assert.equal(p.oyentes.size, 0);
  assert.ok(apagada());
});
test("el mismo gesto lo cierra, y sin WebGL lo dice", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let copiado;
  const p = pantalla(t, { gl: false, copiar: async (x) => (copiado = x) });
  alterna(p.host);
  p.corre(3, 16.7);
  await p.boton(0).onclick();
  assert.ok(copiado.includes("WebGL: no (respaldo 2D)"));
  alterna(p.host);
  assert.equal(p.caja(), null);
});
test("copiar: sin portapapeles moderno, por un cuadro de texto que no se queda", async (t) => {
  pantalla(t, { copiar: () => Promise.reject(new Error("no")) });
  let elegido;
  const crea = document.createElement;
  document.createElement = (tag) =>
    Object.assign(crea(tag), {
      select() {},
      setSelectionRange: (a, b) => (elegido = [a, b]),
    });
  document.execCommand = () => true;
  assert.equal(await copia("hola"), true);
  assert.deepEqual(elegido, [0, 4]);
  assert.equal(document.body.querySelector("textarea"), null);
});
