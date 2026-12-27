// Logros por modo y aviso de desbloqueo (el PR #102 sobre el bus de
// progreso, ADR 0005): la vista de src/mastery.js, la página y el aviso de
// src/ui/logros.js, y lo que anotan los suscriptores del bus en cada evento.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../src/collection.js";
import {
  quests,
  questsOf,
  logrosView,
  progress,
  recordShot,
  settleProgress,
} from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
import { logrosPage, unlockNotice } from "../src/ui/logros.js";
import * as screens from "../src/ui/screens.js";

const kit = { face: (d) => "{face " + d.edition + "}" };
function street() {
  const m = { won: [Array(6).fill({ uid: 6 }), []], real: false };
  for (const n of [3, 2, 1]) recordShot(m, n);
  return m;
}

test("las secciones salen de questsOf de cada modo y de las maestrías", () => {
  const v = logrosView(fresh());
  assert.deepEqual(
    v.sections.map((x) => [x.label, x.total]),
    [
      ["Calle", 6],
      ["Canal 99", 3],
      ["Maestrías", 12],
    ],
  );
  assert.deepEqual(
    v.sections[0].rows.map((r) => r.title),
    questsOf("calle").map((q) => q[1]),
  );
  // Ningún logro se queda fuera ni sale dos veces.
  const all = v.sections.flatMap((x) =>
    x.routes ? x.routes.flatMap((r) => r.rows) : x.rows,
  );
  assert.equal(all.length, quests.length);
  // Un modo sin logros (el Club) no tiene pestaña.
  assert.equal(modes.club.progress?.logros, undefined);
  assert.deepEqual(v.next, { remaining: 3, finish: "holográfico" });
  assert.equal(v.open, 0);
});

test("lo nuevo va primero, abre su pestaña y el sobre se alterna", () => {
  const s = fresh();
  Object.assign(progress(s), {
    stats: { wins: 1, best: 3, shows: 1, wins0: 1 },
    earned: { first: true, triple: true, show: true, win0: true },
    packs: [1],
  });
  const v = logrosView(s, ["En el aire", "Plástico · Debut"]);
  assert.equal(v.open, 1);
  assert.equal(v.sections[1].rows[0].title, "En el aire");
  assert.equal(v.sections[1].rows[0].fresh, true);
  // Lo que falta antes que lo cumplido.
  assert.deepEqual(
    v.sections[0].rows.map((r) => r.earned),
    [false, false, false, false, true, true],
  );
  const plastic = v.sections[2].routes[0];
  assert.equal(plastic.fresh, true);
  assert.equal(plastic.done, 1);
  assert.equal(plastic.rows[0].title, "Debut");
  assert.deepEqual(v.next, { remaining: 2, finish: "metálico" });
  const p = logrosPage(v, kit);
  assert.match(p.body, /Faltan 2 logros para un sobre con metálico/);
  assert.match(p.body, /data-goal="1">Canal 99 •<span>1\/3/);
  assert.match(p.body, /\{face 0\}/);
  // Sin la edición en el álbum no hay botón para abrirla.
  assert.doesNotMatch(p.body, /data-ed=/);
  assert.deepEqual(p.actions, [
    ["Abrir sobre · Holográfico", "pack", "gold"],
    ["Menú principal", "home"],
  ]);
  progress(s).packs = [1, 3];
  assert.equal(
    logrosPage(logrosView(s), kit).actions[0][0],
    "Abrir sobre · Holográfico (1/2)",
  );
});

test("el bus anota lo desbloqueado en el evento y llega a la partida", () => {
  const s = fresh();
  const m = street();
  settleProgress(s, m, modes.calle);
  // Buen comienzo y Triplete; la meta de la maestría del lanzador también.
  assert.ok(m.unlocks.length >= 2);
  assert.ok(m.unlocks.every((u) => u.edition === false));
  assert.deepEqual(
    m.unlocks.map((u) => u.text),
    progress(s).news,
  );
  const again = street();
  settleProgress(s, again, modes.calle);
  assert.deepEqual(again.unlocks, []);
  // Canal 99: el premio cierra la programación (dos eventos, un aviso).
  const tv = {};
  settleProgress(s, tv, modes.canal99, "prize");
  assert.deepEqual(
    tv.unlocks.map((u) => u.text),
    ["En el aire", "Hasta el cierre"],
  );
});

test("una maestría completa avisa la edición", () => {
  const s = fresh();
  for (let i = 0; i < 5; i++) {
    const m = street();
    settleProgress(s, m, modes.calle);
    const ed = m.unlocks.find((u) => u.edition);
    if (ed) return assert.equal(ed.text, "Yeti Primordial");
  }
  assert.fail("no llegó la edición");
});

test("el aviso agrupa lo simultáneo y va antes que todo en los resultados", () => {
  assert.equal(unlockNotice([]), "");
  assert.equal(unlockNotice(undefined), "");
  const one = unlockNotice([{ text: "Triplete", edition: false }]);
  assert.match(one, /role="status"/);
  assert.match(one, /Logro desbloqueado<\/small><strong>Triplete<\/strong>/);
  const many = unlockNotice([
    { text: "Buen comienzo", edition: false },
    { text: "Plástico · Pulso firme", edition: false },
    { text: "Yeti Primordial", edition: true },
  ]);
  assert.match(many, /2 logros desbloqueados/);
  assert.match(many, /Buen comienzo · \+1/);
  assert.match(many, /Edición · Yeti Primordial/);
  const p = screens.matchEndScreen(
    { title: "T", unlocks: [{ text: "Triplete", edition: false }] },
    {},
  );
  assert.match(p.body, /^<div class="unlock-notice"/);
  // Sin desbloqueos, la pantalla es la de siempre.
  assert.equal(screens.matchEndScreen({ title: "T" }, {}).body, "");
});
