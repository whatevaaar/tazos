// El medidor (src/medidor.js): reparte el tiempo entre etapas sin contarlo dos
// veces y distingue un tope del sistema de un juego lento.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import * as medidor from "../src/medidor.js";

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

test("apagado no hay sonda: las marcas del juego no hacen nada", () => {
  assert.equal(medidor.sonda, null);
  abre();
  assert.equal(typeof medidor.sonda, "function");
  m.apaga();
  assert.equal(medidor.sonda, null);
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
