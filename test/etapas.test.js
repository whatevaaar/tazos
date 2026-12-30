// Qué toca en el inicio (src/cuenta/etapas.js): la acción dorada, lo que se
// muestra en cada etapa y las chapas que acompañan al lanzador.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh } from "../src/collection.js";
import { acompanan, inicio, jugo, novato } from "../src/cuenta/etapas.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
import { newcomer, openWelcome } from "../src/welcome.js";

const cuenta = () => newcomer(migrate(fresh(seeded(1)), seeded(1)));
const carta = { card: { title: "carta", priority: 1 } },
  canal = { espera: true, card: { title: "canal" } },
  club = { card: { title: "club" } },
  calle = { rows: [] };
const media = (e) => ({ ...e, ongoing: true });
// Lo que se ve, en palabras.
const ve = (s, entradas = [canal, null, calle]) => {
  const v = inicio(s, entradas);
  return {
    ...v,
    avisos: v.avisos.map((e) => e.card.title),
    sigue: v.sigue?.card.title ?? null,
    resto: v.resto.map((e) => e.card.title),
  };
};

test("nunca ha tirado: aprender, y nada que todavía no le toque", () => {
  const nada = { avisos: [], sigue: null, resto: [] };
  assert.deepEqual(ve(cuenta()), {
    ...{ lead: "aprende", ...nada, logros: false, regalo: false },
  });
  // Un aviso y una campaña ya abierta sí se ven; el oro no cambia.
  const v = ve(cuenta(), [canal, club, carta]);
  assert.deepEqual(
    [v.lead, v.avisos, v.resto],
    ["aprende", ["carta"], ["club"]],
  );
});

test("el primer sobre trae el regalo, sin dejar de ser nuevo", () => {
  const s = cuenta();
  openWelcome(s, 1, seeded(2));
  assert.equal(ve(s).lead, "aprende");
  assert.deepEqual([ve(s).regalo, ve(s).logros], [true, false]);
  assert.equal(ve({ ...cuenta(), last: 5 }).regalo, true, "el diario");
  // Abrir el regalo tampoco es jugar.
  s.bag.push({ id: 60, k: 0, uid: 90, got: { how: "regalo-aqua", at: 1 } });
  assert.equal(novato(s), true);
});

test("tras Calentar: Jugar en dorado y aparece la campaña", () => {
  for (const s of [
    { ...cuenta(), warmed: true },
    { ...cuenta(), coach: 1 },
  ]) {
    const v = ve(s);
    assert.deepEqual([v.lead, v.resto], ["jugar", ["canal"]]);
    assert.deepEqual([v.logros, v.regalo], [false, false]);
  }
});

test("la primera partida, aunque se pierda, abre Logros y el regalo", () => {
  const s = { ...cuenta(), warmed: true };
  s.mastery = { stats: { row: 0 }, earned: {}, packs: [], news: [] };
  assert.deepEqual([ve(s).logros, ve(s).regalo], [true, true]);
  const logro = { ...cuenta(), warmed: true };
  logro.mastery = { stats: {}, earned: { first: true }, packs: [], news: [] };
  assert.equal(ve(logro).logros, true);
});

test("solo perdió, antes de los logros: también ya jugó", () => {
  const s = { ...cuenta(), warmed: true };
  assert.equal(jugo(s), false);
  s.rivals.memo.bag.push({ id: 40, k: 0, rid: 90, from: "you" });
  assert.deepEqual([ve(s).logros, ve(s).regalo], [true, true]);
});

test("a medias: esa va en dorado, y una sola", () => {
  const s = { ...cuenta(), warmed: true },
    una = ve(s, [canal, media(club), carta]);
  assert.deepEqual(
    [una.lead, una.sigue, una.resto, una.avisos],
    ["sigue", "club", ["canal"], ["carta"]],
  );
  const dos = ve(s, [media(canal), media(club)]);
  assert.deepEqual([dos.sigue, dos.resto], ["canal", ["club"]]);
});

test("ningún guardado viejo con juego pierde un acceso", () => {
  const dir = new URL("./fixtures/saves/", import.meta.url);
  let vistos = 0;
  for (const f of fs.readdirSync(dir)) {
    // Sin rastro de juego, dañado o del futuro: para el juego son nuevas.
    if (/corrupto|menos|sin-bag|futura/.test(f)) continue;
    const s = migrate(
        JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")),
        seeded(1),
      ),
      v = ve({ ...s, active: null });
    assert.ok(jugo(s), f);
    assert.notEqual(v.lead, "aprende", f);
    assert.deepEqual([v.logros, v.regalo, v.resto], [true, true, ["canal"]], f);
    vistos++;
  }
  assert.ok(vistos > 10);
});

// ── Las que acompañan ───────────────────────────────────────────────────
const pieza = (uid, id, mas = {}) => ({
  ...{ id, k: 0, uid, got: { how: "reta", at: uid } },
  ...mas,
});
const con = (...mias) => {
  const s = cuenta();
  s.bag.push(...mias);
  return s;
};
const uids = (s) => acompanan(s).map((d) => d.uid);

test("sin otras, las iniciales, y nunca la del lanzador", () => {
  const ids = (s) => acompanan(s).map((d) => d.id);
  assert.deepEqual(ids(cuenta()), [9, 1]);
  for (const { uid, id } of cuenta().bag) {
    const [a, b] = ids({ ...cuenta(), launcher: uid });
    assert.ok(a !== b && a !== id && b !== id, "lanzador " + id);
    // Lo del primer cuadro: solo lo que ya bajó (ADR 0006).
    assert.ok(a < 12 && b < 12);
  }
  assert.equal(acompanan({ bag: [], launcher: 1 }).length, 2);
});

test("la más especial a la izquierda y la última a la derecha", () => {
  const s = con(
    pieza(20, 30, { k: 2 }),
    pieza(21, 31, { holo: true }),
    pieza(22, 32),
  );
  assert.deepEqual(uids(s), [20, 22]);
  assert.deepEqual(uids(s), [20, 22], "siempre igual");
  // Una más especial la releva; entre iguales, la más nueva.
  s.bag.push(pieza(23, 60, { aqua: true }), pieza(24, 61, { aqua: true }));
  assert.deepEqual(uids(s), [24, 23], "la última ya está a la izquierda");
  s.bag.push(pieza(25, 33));
  assert.deepEqual(uids(s), [24, 25]);
});

test("maestría, Canal 99, Maldito, Aqua, metálica, holográfica y jumbo", () => {
  const orden = [
    pieza(20, 0, { edition: 0 }),
    pieza(21, 48),
    pieza(22, 66),
    pieza(23, 60, { aqua: true }),
    pieza(24, 30, { k: 2 }),
    pieza(25, 31, { holo: true }),
    pieza(26, 32, { k: 1 }),
    pieza(27, 33),
  ];
  for (let i = 0; i < orden.length; i++) {
    const s = { bag: orden.slice(i).reverse(), launcher: 99 };
    // Sin lanzador el inicio pinta al Yeti: su edición no se repite.
    assert.equal(uids(s)[0], i ? 20 + i : 21);
  }
});

test("tres diseños distintos aunque haya copias, y la única con inicial", () => {
  const s = con(pieza(20, 30), pieza(21, 30, { holo: true }));
  s.launcher = 20;
  assert.deepEqual(
    acompanan(s).map((d) => d.id),
    [9, 1],
    "el mismo diseño que el lanzador no acompaña",
  );
  s.launcher = 1;
  assert.deepEqual(
    acompanan(s).map((d) => [d.id, !!d.holo]),
    [
      [30, true],
      [9, false],
    ],
  );
});
