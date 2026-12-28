import test from "node:test";
import assert from "node:assert/strict";
import { contorno, fondo, marcasMesa } from "../src/modes/club/mesa.js";
import { shell } from "../src/modes/club/hub.js";
import { pause, hud } from "../src/modes/club/view.js";
import * as run from "../src/modes/club/run.js";
import { ORDER } from "../src/modes/club/config.js";
import { sealed } from "../src/modes/club/ritual.js";

function lienzo() {
  const aros = [],
    trazos = [],
    colores = [],
    letras = [];
  let nivel = 0;
  const ctx = {
    canvas: { width: 390, height: 844 },
    save() {
      nivel++;
    },
    restore() {
      nivel--;
    },
    beginPath() {},
    setLineDash() {},
    moveTo() {},
    stroke() {},
    fill() {},
    fillRect() {},
    createRadialGradient() {
      return { addColorStop: (_, v) => colores.push(v) };
    },
    ellipse(x, y, rx, ry) {
      aros.push({ x, y, rx, ry });
    },
    lineTo(x, y) {
      trazos.push([x, y]);
    },
    fillText(t) {
      letras.push(t);
    },
  };
  return { ctx, aros, trazos, colores, letras, nivel: () => nivel };
}
const project = ({ x, z }) => [195 + 50 * x, 380 + 40 * z];
const named = (i) => (i ? "El Número Cero" : "Tú");
function papel(at, revision = 2) {
  const s = { bag: [], next: 1 };
  const r = run.begin(s, { seed: 23, revision });
  r.at = at;
  r.log = ORDER.slice(0, at).map((enc) => ({
    enc,
    start: 1,
    end: 1,
    winner: 0,
  }));
  return s;
}
function pintar(m) {
  const l = lienzo();
  fondo(l.ctx, m, project, 50);
  const piezas = m.positions?.map(({ p }) => ({ translation: () => p })) ?? [];
  marcasMesa(l.ctx, m, piezas, project, 50);
  assert.equal(l.nivel(), 0);
  return l;
}
test("La proyección de Cero conserva centro y radio; el duelo apaga la luz", () => {
  const m = run.match(papel(3));
  const l = pintar(m);
  assert.deepEqual(l.aros[0], {
    x: 195,
    y: 380,
    rx: m.examen.vacio.radio * 50,
    ry: m.examen.vacio.radio * 50 * 0.8,
  });
  assert.equal(l.aros.length, 3);
  assert.deepEqual(
    hud(m, named).sides.map((d) => d.value),
    [1, 2],
  );
  assert.match(pause(m).how, /vacío/);
  m.table.pop();
  m.positions.pop();
  m.examen.vacio.radio = 1.6;
  const fin = pintar(m);
  assert.equal(fin.aros[0].rx, 80);
  assert.notEqual(fin.colores[1], l.colores[1]);
  assert.equal(hud(m, named).chip, "");
  assert.equal(hud(m, named).count, "");
});
test("El hueco sustituye a la grieta en la tercera marca", () => {
  const m = run.match(papel(2));
  m.examen.golpes = [{ x: 1, z: -1, n: 1 }];
  const a = pintar(m);
  assert.ok(a.trazos.length > 0);
  m.examen.golpes[0].n = 2;
  assert.equal(pintar(m).trazos.length, a.trazos.length * 2);
  m.examen.golpes[0].n = 3;
  const b = pintar(m);
  assert.ok(b.trazos.length > a.trazos.length);
  assert.match(hud(m, named).chip, /3\/3/);
});
test("Cada funda tiene sello y la moneda viaja con su pieza", () => {
  const c = run.match(papel(0));
  assert.equal(pintar(c).aros.length, 4);
  const m = run.match(papel(1));
  assert.equal(pintar(m).letras.length, 1);
  assert.match(hud(m, named).chip, /SEGURO/);
  const i = m.table.findIndex((d) => d.tid === m.examen.moneda);
  m.table.splice(i, 1);
  m.positions.splice(i, 1);
  assert.equal(pintar(m).letras.length, 0);
  assert.equal(hud(m, named).chip, "SIN MONEDA");
});
function anfitrion(s) {
  const host = {
    state: () => s,
    saves: [],
    save() {
      this.saves.push(structuredClone(s));
    },
    panel: {
      ownerDocument: {
        documentElement: { style: { setProperty() {} } },
        getElementById: () => null,
      },
      querySelectorAll: () => [],
    },
    kit: { art: (k) => k, token: () => "<i></i>" },
    paint(page, on) {
      this.page = page;
      this.on = on;
    },
    notice(t) {
      this.line = t;
    },
    table(m) {
      this.m = m;
    },
  };
  return host;
}
test("El trato se guarda antes de la hoja y no admite una segunda decisión", () => {
  for (const at of [1, 2, 3]) {
    const s = papel(at),
      host = anfitrion(s),
      club = shell(host);
    club.open();
    host.on.sheet();
    assert.equal(host.page.title, "Trato privado");
    const anterior = host.on;
    if (at === 2) {
      assert.equal(host.page.actions.length, 1);
      anterior.pasar();
    } else anterior.aceptar();
    assert.ok(host.saves.at(-1).progress.club.run.acuerdos[at]);
    assert.equal(host.page.title, "Siguiente prueba");
    const n = host.saves.length;
    anterior.pasar();
    assert.equal(host.saves.length, n);
    if (at === 3) assert.match(host.page.body, /Negativo 00/);
    host.on.enter();
    assert.equal(host.m.enc, ORDER[at]);
  }
});
test("Doble solo se puede activar en un turno disponible del aspirante", () => {
  const s = papel(1),
    host = anfitrion(s),
    club = shell(host),
    m = run.match(s);
  const b = { hidden: true };
  assert.ok(club.apuesta(m, b));
  assert.equal(b.hidden, false);
  assert.equal(b.textContent, "Doble");
  assert.ok(club.apuesta(m, b, true));
  assert.match(host.line, /pierdes/);
  assert.equal(host.saves.at(-1).progress.club.run.match.examen.apuesta, true);
  m.pending = {};
  assert.equal(club.apuesta(m, b, true), false);
  m.pending = null;
  m.turn = 1;
  assert.equal(club.apuesta(m, b, true), false);
  m.turn = 0;
  assert.ok(club.apuesta(m, b, true));
  assert.equal(m.examen.apuesta, false);
  assert.match(club.pause().rule, /Doble/);
});
test("La quinta huella requiere tres victorias, no solo tres pases", () => {
  const log = papel(3).progress.club.run.log;
  const hoja = () => sealed({ body: "" }, log, false, "0001").body;
  assert.match(hoja(), /quinta/);
  log[1].winner = 1;
  assert.doesNotMatch(hoja(), /quinta/);
});

import { examen } from "../src/modes/club/examen.js";
import { intro, between } from "../src/modes/club/view.js";
test("Las cuatro mesas nuevas proyectan sus vidas y describen su apuesta real", () => {
  for (const at of [0, 1, 2, 3]) {
    const s = papel(at, 3),
      r = s.progress.club.run;
    assert.ok(intro(r).rule);
    assert.ok(between(run.between(s), s.progress.club).next.note);
    const m = run.match(s);
    const l = pintar(m);
    // Sólo quedan los tres trazos del vacío y su próximo límite.
    assert.equal(l.aros.length, at === 3 ? 4 : 0);
    for (const d of m.table) assert.ok(contorno(m, d));
    const ficha = hud(m, named);
    assert.equal(ficha.sides[0].value, at === 3 ? 3 : 4);
    assert.ok(pause(m).rule);
    const puntos = m.positions.map(({ p }) => ({ ...p, r: 1 }));
    const tiro = examen.cpu(m, puntos);
    assert.ok(Number.isFinite(tiro.x) && Number.isFinite(tiro.z));
    if (at !== 3) {
      m.dry = 4;
      assert.match(hud(m, named).chip, /DIRECTO/);
      m.dry = 0;
      m.table = m.table.slice(0, 2);
      assert.match(hud(m, named).chip, /SÚBITA/);
    }
  }
});
test("La moneda se ofrece sólo con bote y cobrar entrega el turno una vez", () => {
  const m = run.match(papel(1, 3));
  let turnos = 0;
  const ctrl = shell({ turnReady: () => turnos++ });
  const boton = { classList: { add() {}, remove() {} }, hidden: true };
  assert.equal(ctrl.apuesta(m, boton), false);
  m.examen.bote = 2;
  assert.ok(ctrl.apuesta(m, boton));
  assert.equal(boton.textContent, "Cobrar 2");
  assert.ok(ctrl.apuesta(m, boton, true));
  assert.equal(ctrl.apuesta(m, boton, true), false);
  assert.equal(turnos, 1);
  assert.equal(m.turn, 1);
  assert.equal(m.examen.bote, 0);
});
test("Cero permite reincorporar exactamente una reserva en un lugar libre", () => {
  const m = run.match(papel(3, 3));
  const reserva = m.examen.reserva[0].tid;
  const snap = m.positions.map(({ p, q }, i) => ({
    p: i ? { ...p, z: -2 } : { x: 0, y: 0, z: 0 },
    q,
  }));
  assert.equal(examen.onResolve(m, { snap: () => snap }), "rebuild");
  assert.equal(m.examen.reserva.length, 0);
  assert.equal(m.table.at(-1).tid, reserva);
  assert.equal(m.positions.length, m.table.length);
  assert.equal(m.examen.vacio.done, false);
});

test("El contorno pertenece a la pieza incluso tras girar, robar y reordenar", () => {
  const m = run.match(papel(0, 3));
  const marca = m.table.find((d) => d.tid === m.examen.marca);
  const propia = m.table[0],
    rival = m.table[1];
  assert.equal(contorno(m, propia), "#ffb322");
  assert.equal(contorno(m, rival), "#ff4028");
  marca.owner = 1;
  m.table.reverse();
  m.positions.forEach(({ p, q }, i) => {
    p.x = i;
    q.x = q.w = Math.SQRT1_2;
  });
  assert.equal(pintar(m).aros.length, 0);
  assert.equal(contorno(m, marca), "#fff490");
  assert.equal(contorno(m, null), null);
  assert.equal(contorno(null, propia), null);
  assert.equal(contorno(run.match(papel(0)), propia), null);
});
