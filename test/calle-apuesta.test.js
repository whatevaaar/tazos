// Los cupos de chapas nuevas y los acabados de cada rival
// (src/modes/calle/apuesta.js) y cómo los gasta collection.finish.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  aquaCopy,
  DAY,
  finish,
  finish4,
  fresh,
  newsWon,
  owned,
  provenance,
} from "../src/collection.js";
import { round } from "../src/match/rules.js";
import {
  brings,
  deal,
  fits,
  handOver,
  left,
  offer,
  refusal,
  stock,
  taste,
} from "../src/modes/calle/apuesta.js";
import { LADDER, rivals } from "../src/modes/calle/rivals.js";
import { problems } from "../src/match/opponent.js";
import { seeded } from "../src/rng.js";
import { migrate } from "../src/save.js";

const NOW = Date.UTC(2026, 11, 30, 12);
const copia = (x) => JSON.parse(JSON.stringify(x));
let uid = 500;
const chapa = (id, o = {}) => ({ id, k: 0, uid: uid++, ...o });
// Una cuenta con tres repetidas de cada acabado, surtida con sus rivales.
function cuenta(now = NOW) {
  const s = migrate(fresh(seeded(1)), seeded(1));
  for (const o of [{}, { holo: true }, { k: 1 }, { k: 2 }])
    for (const id of [1, 2, 4]) s.bag.push(chapa(id, o));
  for (const id of [58, 58, 58]) s.bag.push({ ...aquaCopy(id), uid: uid++ });
  for (const id of [66, 66, 66]) s.bag.push(chapa(id));
  surte(s, now);
  return s;
}
const surte = (s, now = NOW, semilla = 7) => {
  for (const who of LADDER) stock(s, who, seeded(semilla), now);
};
const tres = (s, f) =>
  s.bag.filter((d) => !d.safe && d.uid >= 9 && finish4(d) === f).slice(-3);
const nuevas = (s, l) =>
  l.filter((d) => !d.play && d.from !== "you" && !owned(s.bag).has(d.id));
// Juega y liquida: `gana`, las suyas que te llevas; `pierde`, las tuyas.
function juega(s, who, mias, { gana = 3, pierde = 0, now = NOW, quit } = {}) {
  const suyas = offer(s, mias, who, { now }),
    m = (s.active = round(mias, suyas, true));
  m.rival = who;
  m.won = [suyas.slice(0, gana), mias.slice(0, pierde)];
  m.table = quit ? mias.slice(pierde) : [];
  return { suyas, r: finish(s, quit, now) };
}
const ACABADOS = [0, 1, 2, 3, 6, 7];

test("cupos: cada rival pone a lo más las nuevas de su día, del mismo acabado y sin repetir personaje", () => {
  assert.deepEqual(
    LADDER.map((who) => rivals[who].trato.nuevas),
    [1, 1, 1, 1, 2],
  );
  for (let n = 0; n < 30; n++) {
    const s = migrate(fresh(seeded(n)), seeded(n));
    s.bag.push(...cuenta().bag.slice(8));
    surte(s, NOW, n);
    for (const who of LADDER)
      for (const f of rivals[who].trato.acepta) {
        const mias = tres(s, f),
          suyas = offer(s, mias, who, { now: NOW }),
          news = nuevas(s, suyas);
        assert.equal(mias.length, 3);
        assert.ok(suyas.every((d) => finish4(d) === f && !d.play));
        assert.equal(new Set(suyas.map((d) => d.rid)).size, 3);
        assert.equal(news.length, rivals[who].trato.nuevas, `${who} ${f}`);
        assert.equal(new Set(news.map((d) => d.id)).size, news.length);
      }
  }
});

test("cupo: se gasta al ganar la nueva; perder o abandonar no lo toca", () => {
  const s = cuenta(),
    mias = tres(s, 0);
  juega(s, "lola", mias.slice(0, 3), { gana: 0, pierde: 1 });
  assert.equal(left(s, "lola", NOW), 1, "perder");
  juega(s, "lola", tres(s, 2), { gana: 0, quit: true });
  assert.equal(left(s, "lola", NOW), 1, "abandonar");
  s.bag.push(chapa(2));
  surte(s);
  const { r } = juega(s, "lola", tres(s, 0), { gana: 3 });
  assert.equal(r.gained.length, 3);
  assert.deepEqual(s.rivals.lola.nuevas, { last: NOW, n: 1 });
  assert.equal(left(s, "lola", NOW), 0);
  // Ya sin cupo sigue jugando: iguala con lo que tienes.
  surte(s);
  const luego = offer(s, tres(s, 0), "lola", { now: NOW + 1 });
  assert.equal(nuevas(s, luego).length, 0);
  assert.ok(luego.every((d) => d.rid && !d.play));
  assert.equal(brings(s, "lola", NOW + 1).text, "Hoy ya no trae nuevas");
  // Nadie más paga por ella.
  assert.equal(left(s, "tono", NOW), 1);
});

test("cupo de cero: iguala siempre con repetidas y lo dice", (t) => {
  const { trato } = rivals.memo,
    { nuevas: cupo } = trato;
  t.after(() => (trato.nuevas = cupo));
  trato.nuevas = 0;
  const s = cuenta(),
    suyas = offer(s, tres(s, 0), "memo", { now: NOW });
  assert.equal(nuevas(s, suyas).length, 0);
  assert.ok(suyas.every((d) => d.rid && !d.play));
  assert.equal(left(s, "memo", NOW), 0);
  assert.equal(brings(s, "memo", NOW).text, "Pone repetidas");
  assert.match(deal("memo"), /Nunca trae nuevas/);
  juega(s, "memo", tres(s, 0));
  assert.equal(s.rivals.memo.nuevas, undefined, "no abre la ventana");
});

test("cupo: liquidar es una sola vez y lo ofrecido no cambia al reabrir ni recargar", () => {
  let s = cuenta();
  const mias = tres(s, 0),
    antes = offer(s, mias, "chuy", { now: NOW });
  assert.equal(nuevas(s, antes).length, 2);
  for (let i = 0; i < 3; i++) {
    surte(s, NOW + i, 90 + i);
    s = migrate(copia(s), seeded(i));
    assert.deepEqual(offer(s, mias, "chuy", { now: NOW + i }), copia(antes));
  }
  juega(s, "chuy", mias, { gana: 0, quit: true });
  surte(s, NOW, 3);
  s.bag.push(chapa(1), chapa(2), chapa(4));
  const [una, dos] = nuevas(s, antes);
  const otra = offer(s, tres(s, 0), "chuy", { now: NOW });
  assert.ok([una.id, dos.id].every((id) => otra.some((d) => d.id === id)));
  juega(s, "chuy", tres(s, 0));
  const final = copia(s);
  assert.deepEqual(finish(s, false, NOW).gained, []);
  assert.deepEqual(copia(s), final);
});

test("cupo de dos: la ventana empieza con la primera y vuelven las dos a las 24 h", () => {
  const s = cuenta();
  juega(s, "chuy", tres(s, 0), { gana: 1 });
  assert.equal(left(s, "chuy", NOW), 1);
  surte(s);
  const luego = NOW + DAY / 2;
  juega(s, "chuy", tres(s, 0), { gana: 1, now: luego });
  assert.deepEqual(s.rivals.chuy.nuevas, { last: NOW, n: 2 });
  assert.equal(left(s, "chuy", NOW + DAY - 1), 0);
  assert.equal(left(s, "chuy", NOW + DAY), 2);
  // La primera del día siguiente abre otra ventana.
  surte(s, NOW + DAY);
  juega(s, "chuy", tres(s, 0), { gana: 1, now: NOW + DAY });
  assert.deepEqual(s.rivals.chuy.nuevas, { last: NOW + DAY, n: 1 });
});

test("cupo: un reloj que retrocede espera a lo más 24 h, como el sobre", () => {
  const s = cuenta();
  juega(s, "lola", tres(s, 0), { gana: 1 });
  const atras = NOW - 40 * DAY;
  assert.equal(left(s, "lola", atras), 0, "retroceder no lo devuelve");
  surte(s, atras);
  assert.equal(s.rivals.lola.nuevas.last, atras);
  assert.equal(left(s, "lola", atras + DAY - 1), 0);
  assert.equal(left(s, "lola", atras + DAY), 1);
  // También al ganar otra con el reloj ya atrás.
  juega(s, "chuy", tres(s, 0), { gana: 1 });
  surte(s, NOW);
  juega(s, "chuy", tres(s, 0), { gana: 1, now: atras });
  assert.deepEqual(s.rivals.chuy.nuevas, { last: atras, n: 2 });
});

test("lo que te ganó un rival se pelea siempre, sin gastar cupo", () => {
  const s = cuenta(),
    una = chapa(40);
  s.bag.push(una);
  juega(s, "lola", [una, ...tres(s, 0).slice(0, 2)], { gana: 0, pierde: 1 });
  s.rivals.lola.nuevas = { last: NOW, n: 1 };
  surte(s);
  assert.ok(!owned(s.bag).has(40));
  assert.deepEqual(brings(s, "lola", NOW), {
    text: "Tiene 1 que te ganó",
    fresh: true,
  });
  const { suyas, r } = juega(s, "lola", tres(s, 0), { gana: 1 });
  assert.equal(suyas[0].id, 40);
  assert.equal(r.gained[0].got.back, true);
  assert.equal(newsWon(s.rivals.lola, NOW), 1, "no gastó");
  // Con cupo, lo tuyo va aparte de la nueva.
  const t = cuenta();
  t.rivals.lola.bag.push({ id: 40, k: 0, rid: 900, from: "you" });
  t.rivals.lola.bag.push({ id: 40, k: 0, rid: 901, from: "you" });
  const pone = offer(t, tres(t, 0), "lola", { now: NOW });
  assert.equal(pone.filter((d) => d.id === 40).length, 1, "no repite");
  assert.equal(nuevas(t, pone).length, 1);
});

test("acabados: lo que no acepta, las especiales y las protegidas", () => {
  const dice = (who, o) => fits(who, { id: 3, k: 0, uid: 1, ...o });
  const tabla = [{}, { holo: true }, { k: 1 }, { k: 2 }].concat(
    { id: 58, aqua: true },
    { id: 70 },
  );
  assert.deepEqual(
    LADDER.map((who) => tabla.map((o) => Number(dice(who, o))).join("")),
    ["100000", "101000", "001100", "110000", "111111"],
  );
  // Lenticular y Eclipse son de plástico.
  for (const id of [50, 98])
    assert.deepEqual(
      LADDER.map((who) => dice(who, { id })),
      [true, true, false, true, true],
    );
  assert.ok(LADDER.every((who) => dice(who, { k: 2, safe: true })));
  assert.equal(refusal({ id: 3, k: 2 }), "No acepta metálico");
  assert.equal(refusal({ id: 70, k: 0 }), "No acepta Malditos");
  assert.equal(taste("lola"), "plástico y jumbo");
  assert.equal(taste("chuy"), "de todo");
  assert.match(deal("memo"), /una nueva/);
  assert.match(deal("rebe"), /una nueva/);
  assert.match(deal("chuy"), /2 nuevas/);
});

test("especiales: una lenticular se apuesta, se pierde y se recupera", () => {
  const s = cuenta(),
    lente = chapa(50);
  s.bag.push(lente);
  juega(s, "memo", [lente, ...tres(s, 0).slice(0, 2)], { gana: 0, pierde: 1 });
  surte(s);
  const { r } = juega(s, "memo", tres(s, 0), { gana: 1 });
  assert.equal(r.gained[0].id, 50);
});

test("de a mentís no hay cupo ni acabados; contra una protegida, una sin valor", () => {
  const s = cuenta();
  for (const who of LADDER)
    for (const f of ACABADOS) {
      const suyas = offer(s, tres(s, f), who, { real: false, now: NOW });
      assert.ok(suyas.every((d) => finish4(d) === f));
    }
  const [seg] = s.bag.filter((d) => d.safe);
  const [pone] = offer(s, [seg], "chuy", { now: NOW });
  assert.deepEqual([pone.play, pone.k], [true, 0]);
  // Una bolsa vacía tampoco rompe nada: presta una igual.
  s.rivals.lola.bag = [];
  assert.deepEqual(
    offer(s, [seg, chapa(3, { k: 1 })], "lola", { now: NOW }).map((d) => [
      d.id,
      d.k,
      d.play,
    ]),
    [
      [seg.id, 0, true],
      [3, 1, true],
    ],
  );
});

test("la ficha: cuántas trae, o por qué no", () => {
  const s = cuenta(),
    textos = () => LADDER.map((who) => brings(s, who, NOW).text);
  assert.deepEqual(textos(), [
    "Trae 1 que te falta",
    "Trae 1 que te falta",
    "Trae 1 que te falta",
    "Trae 1 que te falta",
    "Trae 2 que te faltan",
  ]);
  juega(s, "chuy", tres(s, 0), { gana: 1 });
  surte(s);
  assert.equal(brings(s, "chuy", NOW).text, "Trae 1 que te falta");
  s.bag = s.bag.filter((d) => d.safe || finish4(d) === 0);
  assert.equal(brings(s, "tono", NOW).text, "Nada tuyo le sirve");
  // Con el álbum lleno no le queda nada nuevo que traer.
  for (let id = 0; id < 101; id++) s.bag.push(chapa(id));
  surte(s);
  assert.equal(brings(s, "lola", NOW).text, "Pone repetidas");
});

test("ningún rival pone de más un Yeti holográfico ni una de campaña", () => {
  const s = migrate(fresh(seeded(2)), seeded(2));
  for (const who of LADDER) s.rivals[who].bag = [];
  for (let n = 0; n < 40; n++) {
    surte(s, NOW, n);
    for (const who of LADDER) {
      for (const d of s.rivals[who].bag) {
        assert.ok(!(d.id === 0 && d.holo));
        assert.ok(d.id < 48 || (d.id >= 58 && d.id < 98));
      }
      s.rivals[who].bag.splice(0, 4);
    }
  }
});

test("un guardado de antes: se liquida, llega Rebe y lo tuyo que ya no aceptan cambia de manos", () => {
  const s = migrate(
      JSON.parse(
        fs.readFileSync(
          new URL("fixtures/saves/v6-antes-de-los-cupos.json", import.meta.url),
          "utf8",
        ),
      ),
      seeded(3),
    ),
    mesa = copia(s.active);
  assert.ok(s.rivals.rebe.bag.length);
  handOver(s);
  assert.deepEqual(copia(s.active), mesa);
  assert.ok(
    s.rivals.memo.bag.some((d) => d.id === 58 && d.from),
    "con la partida a medias no se mueve nada",
  );
  // Termina: te llevas todo lo suyo, aunque pase del cupo de Memo.
  s.active.won[0].push(...s.active.table.filter((d) => d.rid));
  s.active.table = [];
  const r = finish(s, false, NOW);
  assert.deepEqual(
    r.gained.map((d) => d.id),
    [40, 43, 45],
  );
  assert.equal(left(s, "memo", NOW), 0);
  const deTi = () =>
    LADDER.flatMap((who) =>
      s.rivals[who].bag.filter((d) => d.from).map((d) => [who, d.id]),
    );
  handOver(s);
  assert.deepEqual(deTi(), [
    ["chuy", 58],
    ["chuy", 70],
  ]);
  const ya = copia(s.rivals);
  handOver(s);
  assert.deepEqual(copia(s.rivals), ya, "una sola vez");
});

test("guardado dañado: un cupo ilegible empieza lleno y lo demás sigue", () => {
  for (const nuevas of [null, 3, [], {}, { last: "x", n: 1 }, { last: 1 }]) {
    const s = cuenta(),
      bolsa = copia(s.rivals.lola.bag),
      lost = [];
    s.rivals.lola.nuevas = nuevas;
    migrate(s, seeded(1), lost);
    assert.deepEqual(lost, ["cupo de lola"]);
    assert.equal(left(s, "lola", NOW), 1);
    assert.deepEqual(copia(s.rivals.lola.bag), bolsa);
  }
  const s = cuenta();
  s.rivals.lola.nuevas = { last: NOW, n: 1 };
  const lost = [];
  assert.equal(left(migrate(copia(s), seeded(1), lost), "lola", NOW), 0);
  assert.deepEqual(lost, []);
});

test("Rebe: entre Toño y Chuy, completa y con procedencia", () => {
  assert.deepEqual(problems(rivals.rebe), []);
  assert.equal(LADDER.indexOf("rebe"), LADDER.indexOf("tono") + 1);
  assert.deepEqual([...LADDER].sort(), Object.keys(rivals).sort());
  assert.equal(
    provenance({ id: 1, got: { how: "reta", who: "rebe" } }, rivals),
    "Se la ganaste a Rebe",
  );
  const caras = Object.values(rivals).map((r) => r.launcher.id);
  assert.equal(new Set(caras).size, caras.length);
});
