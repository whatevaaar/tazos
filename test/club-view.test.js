// C3 (ADR 0005): las pantallas del Club en Node. Las vistas puras
// (src/modes/club/view.js), la hoja de cada prueba (introScreen) y el shell
// (src/modes/club/hub.js) con una mesa de mentira: qué pinta, en qué orden
// guarda y qué deja en el slot.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as screens from "../src/ui/screens.js";
import { modes } from "../src/modes/index.js";
import { fresh } from "../src/collection.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
import { slot as fmt } from "../src/match/format.js";
import { problems } from "../src/present/stage.js";
import { element, stage } from "./dom.js";
import { cerradura, marcas } from "../src/modes/club/arte.js";

const club = modes.club,
  { run, view } = club,
  ORDER = club.config.ORDER;
const kit = {
  url: (d) => "u" + d.id,
  token: (d, note) => "[" + d.id + (note ? ":" + note : "") + "]",
  lenti: () => "",
  icon: () => "",
  art: (key) => "art:" + key,
  face: (d) => `<i class="face k${d.k}"></i>`,
  backs: [{ src: "reverso" }],
};
const account = () => migrate(fresh(seeded(1)), seeded(1));
// Cierra la prueba en curso sin física (como test/club.test.js).
function force(s, win) {
  const m = run.match(s);
  m.won[win ? 0 : 1].push(...m.table.splice(0));
  fmt(m).winner = win ? 0 : 1;
  return m;
}

test("C3 · el arte vectorial es el de assets/club/", () => {
  const read = (f) => fs.readFileSync("assets/club/" + f, "utf8").trim();
  assert.equal(cerradura, read("identidad/cerradura.svg"));
  for (const id of ORDER) assert.equal(marcas[id], read(`marcas/${id}.svg`));
});

test("C3 · el tema base: la sala de admisión, con su piso en disco", () => {
  for (const [id, t] of Object.entries(club.themes)) {
    assert.deepEqual(problems(t), [], id);
    assert.ok(fs.existsSync(t.floor), t.floor);
    assert.match(t.floor, club.assets.llaves);
  }
  for (const e of Object.values(club.encounters))
    assert.ok(club.themes[e.theme], e.id);
});

test("C3 · el expediente: portada, pestañas cubiertas, ficha y credencial", () => {
  const s = account(),
    p = run.slot(s);
  let v = view.hub(p, kit);
  assert.equal(v.tone, view.TONE);
  assert.match(v.body, /Folio 0001/);
  // Sin intento: la primera prueba se ve, las otras tres están cubiertas.
  assert.equal((v.body.match(/Cubierto/g) ?? []).length, 3);
  assert.equal((v.body.match(/ disabled>/g) ?? []).length, 3);
  assert.match(v.body, /art:assets\/club\/fichas\/coleccionista\.webp/);
  assert.match(v.body, /credencial vacia/);
  assert.deepEqual(
    v.actions.map((a) => a[1]),
    ["begin", "back"],
  );
  // Con intento en la prueba 2: dos a la vista, el saldo como tazos.
  run.begin(s, { seed: 3, now: 1 });
  force(s, true);
  run.commit(s);
  v = view.hub(p, kit);
  assert.equal((v.body.match(/Cubierto/g) ?? []).length, 2);
  assert.match(v.body, /Prueba 2 de 4 · Ahora/);
  assert.match(v.body, /Chapas disponibles · \d+ chapas/);
  assert.equal(v.actions[0][1], "sheet");
  // Otra pestaña abierta (la pasada).
  assert.match(view.hub(p, kit, 0).body, /Prueba 1 de 4 · Aprobada/);
});

test("C3 · todo texto de datos va escapado", () => {
  const s = account(),
    p = run.slot(s);
  p.last = {
    folio: '<img src=x onerror="alert(1)">',
    outcome: "fail",
    enc: ORDER[0],
    start: 1,
    end: 0,
  };
  p.member = { number: "<b>9</b>", rank: "<i>", since: 0 };
  const all =
    view.hub(p, kit).body +
    JSON.stringify(view.failed(p.last)) +
    view.esc(`<&>"'`);
  assert.doesNotMatch(all, /<img|<b>9|<i>/);
  assert.match(all, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(all, /&lt;&amp;&gt;&quot;&#39;/);
});

test("C3 · la hoja entre pruebas: reglas una vez, saldo y próximo", () => {
  const s = account();
  run.begin(s, { seed: 3, now: 1 });
  let v = view.between(run.between(s), run.slot(s));
  assert.equal(v.once, "rules");
  assert.equal(v.rules.items.length, 3);
  assert.equal(v.pool.label, "Saldo 1 chapa");
  assert.deepEqual(v.rows[0], ["Prueba 1 de 4", "Rival · 2 chapas"]);
  assert.match(v.next.name, /El Coleccionista/);
  assert.equal(v.next.portrait, "assets/club/fichas/coleccionista.webp");
  const page = screens.runSheet(v, kit);
  assert.match(page.body, /class="reglas"/);
  assert.equal(page.tone, view.TONE);
  run.seen(s, "rules");
  force(s, true);
  run.commit(s);
  v = view.between(run.between(s), run.slot(s));
  assert.equal(v.rules, null);
  assert.equal(v.title, "Siguiente prueba");
  assert.deepEqual(v.rows[0], ["El Coleccionista", "Superada"]);
  assert.match(v.next.name, /Madame Fortuna/);
});

test("C3 · la hoja de cada prueba: diálogo y las dos apuestas", () => {
  const s = account(),
    r = run.begin(s, { seed: 3, now: 1 });
  const v = view.intro(r, seeded(1)),
    page = screens.introScreen(v, kit);
  assert.equal(v.kicker, "Folio 0001 · Prueba 1 de 4");
  assert.deepEqual(page.actions[0], ["Entrar a la prueba", "enter", "gold"]);
  assert.match(page.body, /^<small class="kicker">/);
  assert.match(page.body, /class="retrato"/);
  assert.doesNotMatch(page.body, /La regla|Cómo se gana/);
  assert.match(page.body, /Puedes mirar/);
  assert.match(page.body, /Tú apuestas · 1 chapa/);
  assert.match(page.body, /El Coleccionista pone · 2 chapas/);
  // La misma apuesta que pone la prueba al entrar.
  const theirs = run.rivalStake(r).map((d) => d.id),
    m = run.match(s);
  assert.deepEqual(
    m.table.filter((d) => d.owner === 1).map((d) => d.id),
    theirs,
  );
});

test("C3 · REPROBADO y APROBADO: folio, última prueba, saldos y credencial", () => {
  const s = account();
  run.begin(s, { seed: 3, now: 1 });
  run.quit(s, { now: 2 });
  const fail = view.failed(run.slot(s).last);
  assert.equal(fail.stamp, "REPROBADO");
  assert.deepEqual(fail.rows, [
    ["Motivo", "Te rendiste"],
    ["Última prueba", "1 de 4 · El Coleccionista"],
    ["Al empezar esa prueba", "1 chapa"],
    ["Saldo final", "0 chapas"],
  ]);
  assert.deepEqual(
    fail.actions.map((a) => a[1]),
    ["retry", "home"],
  );
  run.begin(s, { seed: 4, now: Date.UTC(2026, 11, 27, 12) });
  for (let i = 0; i < ORDER.length; i++) {
    force(s, true);
    run.commit(s, { now: Date.UTC(2026, 11, 27, 12) });
  }
  const p = run.slot(s),
    ok = view.approved(p);
  assert.equal(ok.stamp, "APROBADO");
  assert.equal(ok.credential.number, "0002");
  assert.equal(ok.credential.since, "27-12-2026");
  assert.equal(ok.credential.rank, p.member.rank);
  assert.deepEqual(ok.rows.at(-1), ["Rango", p.member.rank]);
  const pick = screens.rewardReveal(view.pick(p), kit);
  assert.equal(pick.pick, "keep");
  assert.equal(
    (pick.body.match(/data-pick=/g) ?? []).length,
    p.run.pool.length,
  );
});

test("C3 · el HUD: la cuenta del formato y el saldo a la vista", () => {
  const s = account();
  run.begin(s, { seed: 3, now: 1 });
  const m = run.match(s),
    named = (i) => (i ? "El Coleccionista" : "Tú"),
    v = view.hud(m, named);
  assert.deepEqual(v.turn, { text: "Tu turno", mine: true });
  assert.deepEqual(
    v.sides.map((x) => x.name),
    ["TÚ", "COLECCIONISTA"],
  );
  assert.equal(v.count, "TIRO 1/6");
  assert.equal(v.chip, "Fundas · Saldo 1");
  for (const id of ORDER)
    assert.ok(club.view.corto(club.encounters[id].opponent.name).length <= 13);
});

// Una mesa de mentira para el shell: registra lo que pinta y lo que guarda.
function host(s) {
  const log = [],
    doc = { documentElement: { style: { setProperty() {} } } },
    panel = Object.assign(element(), { ownerDocument: doc });
  stage();
  let pages = [];
  const h = {
    state: () => s,
    save: () => log.push(["save", JSON.parse(JSON.stringify(s))]),
    paint: (page, on) => {
      log.push(["paint", page.title]);
      // Solo la ficha de una prueba busca en su HTML.
      panel.innerHTML = page.body.includes('class="duelo"')
        ? page.body + '<button class="gold"></button>'
        : "";
      pages.push({ page, on });
    },
    panel,
    kit,
    table: (m) => log.push(["table", !!m]),
    turnReady: () => log.push(["turnReady"]),
    notice: (t) => log.push(["notice", t]),
    say: () => {},
    feel: () => {},
    home: () => log.push(["home"]),
    back: () => log.push(["back"]),
  };
  return { h, log, last: () => pages.at(-1) };
}

test("C3 · el shell: la llave de las reglas se guarda antes de pintar la hoja", () => {
  const s = account(),
    { h, log, last } = host(s),
    shell = club.shell(h);
  assert.equal(shell.visible(), false, "sin ?club no se ve");
  shell.open();
  assert.equal(last().page.title, "Expediente");
  last().on.begin();
  const at = log.findIndex(
    ([k, v]) => k === "save" && v.progress.club.once.includes("rules"),
  );
  const painted = log.findIndex(
    ([k, v], i) => i > at && k === "paint" && v === "El Coleccionista",
  );
  assert.ok(at >= 0 && painted > at, "once guardado antes de pintar");
  assert.match(last().page.body, /class="meta">Vacía su pila/);
  // Volver a ella: lo de la primera vez ya no sale.
  last().on.hub();
  last().on.sheet();
  assert.doesNotMatch(last().page.body, /class="meta"/);
  last().on.enter();
  const p = s.progress.club;
  assert.ok(p.run.match && p.run.live);
  assert.equal(shell.live(), true);
  assert.ok(shell.owns(p.run.match));
  assert.deepEqual(shell.launcher(p.run.match), club.config.HOUSE);
  assert.equal(shell.foe(p.run.match).name, "El Coleccionista");
  // Salir y seguir después: la prueba queda, fuera de la mesa.
  shell.pause().exits[0][1]();
  assert.ok(p.run.match);
  assert.equal(shell.live(), false);
  assert.deepEqual(log.at(-1), ["home"]);
});

test("C3 · el shell: al terminar, liquida y guarda antes de la hoja; rendirse reprueba", () => {
  const s = account(),
    { h, log, last } = host(s),
    shell = club.shell(h);
  run.begin(s, { seed: 3, now: 1 });
  run.seen(s, "rules");
  const m = force(s, true);
  s.progress.club.run.live = true;
  // "go": el turno siguiente y nada guardado antes de turnReady.
  log.length = 0;
  shell.settled({ who: 0, n: 0, ids: [], next: "go" });
  assert.equal(log[0][0], "turnReady");
  assert.ok(!log.some(([k]) => k === "save"));
  // "end": commit y guardado de una vez; la hoja sale sin espera (replay).
  log.length = 0;
  shell.settled({ who: 0, n: 1, ids: [0], next: "end" }, true);
  assert.equal(log[0][0], "save");
  assert.equal(log[0][1].progress.club.run.at, 1);
  assert.equal(log[0][1].progress.club.run.match, null);
  assert.ok(m.mode);
  return new Promise((ok) =>
    setTimeout(() => {
      assert.equal(last().page.title, "Siguiente prueba");
      // A la mesa de la prueba 2 y rendirse: REPROBADO.
      last().on.intro();
      last().on.enter();
      const out = shell.pause();
      out.exits[1][1]();
      assert.equal(s.progress.club.run, null);
      assert.equal(s.progress.club.last.outcome, "fail");
      assert.equal(s.progress.club.last.quit, true);
      assert.equal(last().page.title, "Resultado");
      assert.match(last().page.body, /aria-label="REPROBADO"/);
      // Reintentar: otro folio, de inmediato.
      last().on.retry();
      assert.equal(s.progress.club.run.folio, "0002");
      assert.equal(last().page.title, "El Coleccionista");
      assert.doesNotMatch(last().page.body, /class="meta"/);
      ok();
    }, 5),
  );
});

test("C5 · la iniciación: APROBADO, el tazo del Club y luego el saldo", () => {
  const s = account(),
    { h, log, last } = host(s),
    shell = club.shell(h);
  run.begin(s, { seed: 4, now: Date.UTC(2026, 11, 27, 12) });
  for (let i = 0; i < ORDER.length; i++) {
    force(s, true);
    run.commit(s, { now: Date.UTC(2026, 11, 27, 12) });
  }
  const bag = s.bag.length;
  // Al entrar con el premio por elegir: la hoja de APROBADO.
  shell.open();
  assert.match(last().page.body, /aria-label="APROBADO"/);
  assert.match(last().page.body, /credencial-socio/);
  assert.deepEqual(
    last().page.actions.map((a) => a[0]),
    ["Recibir la chapa del Club"],
  );
  last().on.tazo();
  assert.equal(last().page.title, "La chapa del Club");
  assert.match(last().page.body, /Eclipse/);
  assert.equal(s.bag.length, bag, "revelar no entrega nada: ya entró");
  last().on.pick();
  assert.equal(last().page.pick, "keep");
  last().on.keep(0);
  assert.equal(last().page.title, "Para tu álbum");
  assert.equal(s.bag.length, bag + 1);
  // El expediente: la credencial se abre.
  last().on.hub();
  assert.match(last().page.body, /data-credencial/);
  assert.match(last().page.body, /membresía permanente/);
  assert.ok(log.some(([k]) => k === "save"));
});

test("C5 · la credencial: número, rango, fecha, permanente y nadie la firma", () => {
  const s = account();
  run.begin(s, { seed: 4, now: Date.UTC(2026, 11, 27, 12) });
  assert.equal(club.socio.credencial(run.slot(s), kit), null, "sin socio");
  for (let i = 0; i < ORDER.length; i++) {
    force(s, true);
    run.commit(s, { now: Date.UTC(2026, 11, 27, 12) });
  }
  const p = run.slot(s),
    seen = [],
    page = club.socio.credencial(p, {
      ...kit,
      lenti: (id, cls) => (seen.push([id, cls]), "<lenti>"),
    });
  assert.equal(page.title, "Credencial");
  assert.match(page.body, /Socio Nº<\/dt><dd>0001/);
  assert.match(page.body, new RegExp(p.member.rank));
  assert.match(page.body, /27-12-2026/);
  assert.match(page.body, /Permanente/);
  assert.match(page.body, /aria-label="ilegible"/);
  assert.deepEqual(seen, [[57, "eclipse"]]);
  assert.deepEqual(
    page.actions.map((a) => a[1]),
    ["hub"],
  );
  // El tazo del Club, como lo revela la iniciación.
  const t = club.socio.tazo();
  assert.equal(t.items[0].lenti, 57);
  assert.match(t.items[0].cls, /\beclipse\b/);
  assert.match(t.items[0].note, /Eclipse/);
  assert.deepEqual(
    t.actions.map((a) => a[1]),
    ["pick"],
  );
});

test("la iniciación se sella una sola vez y cada victoria revela su Eclipse", () => {
  const s = account(),
    { h, last } = host(s),
    shell = club.shell(h);
  for (const seed of [1, 2]) {
    run.begin(s, { seed });
    for (const id of ORDER) {
      assert.equal(force(s, true).enc, id);
      run.commit(s, { now: seed });
    }
    shell.open();
    assert.equal((last().page.body.match(/class="rubrica"/g) ?? []).length, 4);
    if (seed === 1) {
      assert.match(last().page.body, /visados iniciacion/);
      shell.open();
      assert.doesNotMatch(last().page.body, /visados iniciacion/);
      last().on.tazo();
    } else {
      assert.equal(last().page.actions[0][1], "tazo");
      last().on.tazo();
      assert.match(last().page.body, /El Coleccionista/);
    }
    last().on.pick();
    last().on.keep(0);
  }
});
