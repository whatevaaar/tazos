// M10 (ADR 0005, §3.8): las pantallas de src/ui/screens.js y las vistas
// puras de cada modo, en Node. El kit falso marca qué pintó el arte.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as screens from "../src/ui/screens.js";
import { modes } from "../src/modes/index.js";
import { episode } from "../src/modes/canal99/encounters.js";
import { names } from "../src/collection.js";

const kit = {
  url: (d) => "u" + d.id,
  token: (d, note) => "[" + d.id + (note ? ":" + note : "") + "]",
  lenti: (id, cls) => "{lenti " + id + " " + cls + "}",
  icon: (i) => (i.medal ? "{medal}" : "{ad " + i.sponsor + "}"),
  art: (key) => "art:" + key,
};
const calle = modes.calle.view,
  tv = modes.canal99.view;
const d = (id, extra = {}) => ({ id, k: 0, uid: "u" + id, ...extra });

test("matchEndScreen: el orden fijo y las líneas vacías fuera", () => {
  const p = screens.matchEndScreen(
    {
      title: "T",
      star: { tazo: d(3, { holo: true }), name: "N", note: "n" },
      badges: [false, { text: "b", icon: { medal: true } }],
      score: { mine: 2, theirs: 1, label: "Pancho", mangas: false },
      tiebreak: [1, 0],
      note: { text: "nota" },
      haul: [
        {
          label: "Te llevas",
          items: [{ tazo: d(1), note: "¡Nueva!" }],
          tone: "won",
        },
        { label: "Vacío", items: [], tone: "lost" },
      ],
      lines: [null, { cls: "quote", text: "q" }],
      guide: [{ hour: "07:00", name: "A", state: "now" }],
      foot: [{ text: "pie" }],
      actions: [["Otra", "again", "gold"]],
      tone: "envivo",
      cue: "victory",
    },
    kit,
  );
  assert.equal(p.title, "T");
  assert.equal(p.tone, "envivo");
  assert.equal(p.cue, "victory");
  const order = [
    "hero-win",
    "{medal}b",
    "marcador",
    "nota",
    "haul won",
    "quote",
    "guia",
    "pie",
  ];
  const at = order.map((s) => p.body.indexOf(s));
  assert.ok(
    at.every((i) => i >= 0),
    at.join(),
  );
  assert.deepEqual(
    [...at].sort((a, b) => a - b),
    at,
  );
  assert.match(p.body, /class="front foil"/);
  assert.match(p.body, /desempate 1–0/);
  assert.match(p.body, /<em>AHORA<\/em>/);
  assert.doesNotMatch(p.body, /Vacío/);
});

test("bind: una acción sin función es una etiqueta", () => {
  const home = () => {};
  assert.deepEqual(
    screens.bind(
      [
        ["Menú", "home"],
        ["Nada", "x", "small"],
      ],
      { home },
    ),
    [
      ["Menú", home, undefined],
      ["Nada", null, "small"],
    ],
  );
});

test("calle: de a devis, el titular es la colección y lo nuevo va primero", () => {
  const gained = [d(1), d(2)];
  const v = calle.matchEnd(
    { won: [gained, []], real: true, rival: "memo", skill: {} },
    { gained, lost: [], recovered: [], safe: [d(9)] },
    new Set([1]),
    {
      who: ["Tú", "Memo"],
      foe: "Memo",
      finishName: () => "Plástico",
      rand: () => 0,
    },
  );
  assert.equal(v.title, "Ganaste");
  assert.equal(v.why, "Le ganaste 2 a Memo y te ganó 0.");
  assert.equal(v.star.tazo.id, 2);
  assert.equal(v.star.note, "¡Nueva! · Plástico · ahora es tuya");
  assert.equal(v.note.text, "+2 en tu colección");
  assert.deepEqual(
    v.haul.map((g) => [g.label, g.items.length]),
    [
      ["Te llevas", 2],
      ["Se llevó Memo", 0],
      ["Recuperaste", 0],
      ["Regresan a salvo", 1],
    ],
  );
  assert.equal(v.haul[0].items[1].note, "¡Nueva!");
  assert.match(v.lines[1].text, /^Memo: “/);
  assert.equal(v.cue, "victory");
  assert.deepEqual(v.actions[0], ["Revancha", "again", "gold"]);
});

test("calle: de a mentís y la reta cuentan; abandonar es derrota", () => {
  const ctx = { who: ["Tú", "Lola"], foe: "Lola", finishName: String };
  const r = { gained: [], lost: [], recovered: [], safe: [] };
  const tie = calle.matchEnd(
    { won: [[d(1)], [d(2)]], skill: {} },
    r,
    new Set(),
    ctx,
  );
  assert.equal(tie.title, "Empate");
  assert.equal(tie.star, null);
  assert.equal(tie.why, "Cada quien volteó 1.");
  assert.equal(tie.note.text, "De a mentís · no cambian de dueño");
  assert.equal(tie.lines.filter(Boolean).length, 0, "sin ventaja no habla");
  assert.equal(tie.cue, "draw");
  const duo = calle.matchEnd(
    { won: [[], [d(4)]], duo: ["Ana", "Beto"], skill: {} },
    r,
    new Set(),
    { ...ctx, who: ["Ana", "Beto"] },
  );
  assert.equal(duo.title, "Ganó Beto");
  assert.equal(duo.why, "Ana volteó 0 y Beto, 1.");
  assert.equal(duo.star.note, "Reta · nadie se lleva nada");
  assert.equal(duo.haul[1].tone, "won");
  const quit = calle.matchEnd(
    { won: [[], []], real: true, quit: true, skill: {} },
    { ...r, lost: [d(5)] },
    new Set(),
    ctx,
  );
  assert.equal(quit.title, "Abandonaste");
  assert.match(quit.why, /Lola se queda con lo que apostaste/);
  assert.equal(quit.cue, "defeat");
  assert.equal(quit.actions[0][0], "Revancha");
});

// Pancho, 4–0 antes de su último tiro: el programa se cerró temprano.
const early = () => {
  const m = episode({ id: 97, seed: 5, eps: ["pancho", "tito"], at: 0 });
  m.won = [m.table.slice(3, 7), []];
  m.table = m.table.slice(0, 3);
  m.fmt.early = 0;
  m.fmt.winner = 0;
  return m;
};

test("Canal 99: ganar un programa dice cómo se cerró y la guía", () => {
  const m = early();
  const slot = { tour: { eps: ["pancho", "tito"], at: 1 } };
  const v = tv.matchEnd(m, "next", { slot, rand: () => 0 });
  assert.equal(v.title, "¡Ganaste!");
  assert.deepEqual(v.score, {
    mine: 4,
    theirs: 0,
    label: "Pancho",
    mangas: false,
  });
  assert.equal(
    v.why,
    "Iban 4 a 0 y en la mesa quedaban 3 chapas: ya no le alcanzaba a Pancho.",
  );
  assert.deepEqual(
    v.guide.map((n) => n.state),
    ["done", "now"],
  );
  assert.deepEqual(
    v.actions.map((a) => a[1]),
    ["next", "home"],
  );
  const p = screens.matchEndScreen(v, kit);
  assert.match(p.body, /aria-label="Tú 4 · Pancho 0"/);
});

test("Canal 99: rendirse, la señal cortada y el sábado", () => {
  const m = early();
  m.back = "rayos";
  m.lost = "dinamita";
  const quit = tv.matchEnd(m, "rematch", { slot: { tour: {} }, quit: true });
  assert.equal(quit.title, "Te rendiste");
  assert.equal(quit.why, "Dejaste el programa y se lo quedó Pancho.");
  assert.deepEqual(
    quit.lines.filter(Boolean).map((l) => l.icon?.sponsor),
    [undefined, "rayos", "dinamita"],
  );
  const off = tv.matchEnd(m, "end", { slot: { tour: null } });
  assert.equal(off.title, "Se cortó la señal");
  assert.deepEqual(off.star, { lenti: null, cls: "off" });
  assert.equal(
    off.lines.filter(Boolean).length,
    2,
    "sin programación no se conserva",
  );
  assert.match(
    screens.matchEndScreen(off, kit).body,
    /^<small class="porque">[^<]+<\/small>\{lenti null off\}/,
    "la causa va primero",
  );
  const prize = tv.matchEnd(m, "prize", {
    slot: { prize: { eps: ["pancho", "tito"] } },
  });
  assert.equal(prize.tone, "envivo");
  assert.ok(prize.cheer);
  assert.deepEqual(
    prize.guide.map((n) => n.state),
    ["done", "done"],
  );
});

test("rewardReveal: la bolsa cerrada y el premio abierto", () => {
  const bag = screens.rewardReveal(tv.prizeBag(), kit);
  assert.match(bag.body, /<div class="bolsa"><div class="strip">/);
  assert.match(bag.body, /CANAL 99/);
  const open = tv.prizeOpen(d(48), { first: true, fresh: true });
  assert.equal(open.title, names[48]);
  assert.equal(open.cue, "reward");
  assert.equal(
    screens.rewardReveal(open, kit).body,
    "{lenti 48 spin big}<small>¡Nueva en tu álbum! · Lenticular · solo sale en Canal 99</small>",
  );
  assert.deepEqual(tv.prizeOpen(d(48), { farewell: true }).actions, [
    ["Seguir", "farewell", "gold"],
  ]);
  assert.equal(tv.keepsake(d(56), { fresh: false }).cue, null);
});

// El contrato que usará el Club (C3): datos de ejemplo, no su pantalla.
test("rewardReveal: elegir un tazo del saldo (el Club al aprobar)", () => {
  const p = screens.rewardReveal(
    {
      title: "Elige tu chapa",
      container: null,
      items: [0, 1, 2].map((i) => ({ tazo: d(i), name: "N" + i, note: "" })),
      pick: "keep",
      actions: [],
    },
    kit,
  );
  assert.equal(p.pick, "keep");
  assert.equal((p.body.match(/data-pick="/g) ?? []).length, 3);
  const cred = screens.rewardReveal(
    { title: "", container: { kind: "credencial", brand: "B", label: "L" } },
    kit,
  );
  assert.match(cred.body, /^<div class="credencial">/);
  assert.doesNotMatch(cred.body, /hint/);
});

test("runSheet: la primera hoja explica las reglas y avisa su llave", () => {
  const first = screens.runSheet(
    {
      theme: { css: "club" },
      folio: "EXP-0007",
      title: "Expediente",
      stamp: null,
      rules: {
        title: "Las reglas",
        items: ["Apuestas todo.", "Cero termina."],
      },
      rows: [["Saldo", "1 chapa"]],
      next: { name: "Examinador", portrait: "club/fichas/x", note: "regla" },
      once: "club:rules",
      actions: [["Entrar", "go", "gold"]],
    },
    kit,
  );
  assert.equal(first.once, "club:rules");
  assert.equal(first.tone, "club");
  assert.match(first.body, /<ol><li>Apuestas todo\.<\/li>/);
  assert.match(first.body, /art:club\/fichas\/x/);
  assert.doesNotMatch(first.body, /sello/);
  const again = screens.runSheet({ title: "Expediente", rows: [] }, kit);
  assert.doesNotMatch(again.body, /reglas|filas/);
  assert.equal(again.once, null);
});

test("runSheet: REPROBADO y APROBADO con saldo y rango", () => {
  const fail = screens.runSheet(
    {
      title: "Resultado",
      folio: "EXP-0007",
      stamp: "REPROBADO",
      rows: [
        ["Última prueba", "2 de 4"],
        ["Al empezar", "3 chapas"],
        ["Saldo final", "0"],
      ],
      actions: [
        ["Reintentar", "retry", "gold"],
        ["Salir", "home"],
      ],
    },
    kit,
  );
  assert.match(fail.body, /class="hoja sellada"/);
  assert.match(fail.body, /aria-label="REPROBADO"/);
  assert.equal((fail.body.match(/<dt>/g) ?? []).length, 3);
  const pass = screens.runSheet(
    {
      title: "Resultado",
      stamp: "APROBADO",
      rows: [["Saldo final", "7"]],
      pool: { label: "Tu saldo", items: [{ tazo: d(4) }] },
      credential: {
        number: "0042",
        rank: "Socio de número",
        since: "27-12-2026",
      },
    },
    kit,
  );
  assert.match(pass.body, /haul saldo/);
  assert.match(pass.body, /Socio Nº 0042/);
  assert.match(pass.body, /Socio de número · desde 27-12-2026/);
});
