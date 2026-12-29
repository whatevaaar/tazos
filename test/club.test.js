// El Club del Último Tazo sin pantalla (C1, ADR 0005): los invariantes de
// «Verificación», punto 3, el run (pool, apuesta total, cero termina,
// avance y recompensas), la marca de modo, el slot del guardado y el golden
// del Club.
//
// Golden: intentos completos en la física real (tools/club.js), con
// semilla fija. Si un cambio de reglas, de config.js o de física es
// intencional, se regenera con
//   UPDATE_GOLDEN=1 node --test test/club.test.js
// y el diff de fixtures/golden/club.json es parte de la revisión del PR.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { ready } from "../src/match/physics.js";
import { open } from "../src/match/engine.js";
import { modes, play } from "../src/modes/index.js";
import {
  fresh,
  PACKED,
  MEMBER,
  eclipses,
  names,
  families,
  family,
  members,
  twoTake,
  exclusive,
  roll,
  rollAs,
  albumSlots,
  catalog,
  shownFamilies,
  provenance,
} from "../src/collection.js";
import { migrate } from "../src/save.js";
import { slot as fmt } from "../src/match/format.js";
import { seeded } from "../src/rng.js";
import { attempt, trial } from "../tools/club.js";

await ready;

const club = modes.club,
  { run } = club,
  ORDER = club.config.ORDER,
  clone = (x) => JSON.parse(JSON.stringify(x)),
  hash = (v) =>
    createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
// Una cuenta como la del juego (v4, con bus): su álbum es el que no se toca.
const account = () => migrate(fresh(seeded(1)), seeded(1));
// Cierra la prueba en curso sin física: el aspirante voltea todo (win) o
// el examinador voltea todo.
function force(s, win) {
  const m = run.match(s);
  m.won[win ? 0 : 1].push(...m.table.splice(0));
  fmt(m).winner = win ? 0 : 1;
  return m;
}
// Recarga: el estado pasa por JSON y por la migración, como en game.js.
const reload = (s) => migrate(JSON.parse(JSON.stringify(s)), seeded(2));

test("C1 · un intento empieza con un tazo del examen, sin tocar el álbum", () => {
  const s = account(),
    bag = clone(s.bag),
    next = s.next;
  assert.equal(s.progress, undefined, "el slot nace al entrar");
  const r = run.begin(s, { seed: 5, now: 1 });
  assert.equal(r.pool.length, 1);
  const [d] = r.pool;
  assert.ok(d.play && !("uid" in d) && d.id < PACKED && d.k === 0);
  assert.equal(r.folio, "0001");
  assert.deepEqual(s.progress.club.attempts, 1);
  // Salir y volver: el mismo intento.
  assert.equal(run.begin(s, { seed: 9 }), r);
  assert.deepEqual(s.bag, bag);
  assert.equal(s.next, next);
});

test("C1 · la apuesta: todo el pool contra el doble (mínimo 2, tope rivalMax), del catálogo", () => {
  const s = account(),
    r = run.begin(s, { seed: 8 });
  assert.equal(run.rivalStake(r).length, 2, "mínimo 2");
  r.pool = Array.from({ length: 2 }, (_, i) => ({ ...r.pool[0], tid: i + 1 }));
  assert.equal(run.rivalStake(r).length, 4, "el doble");
  r.pool = Array.from({ length: 5 }, (_, i) => ({ ...r.pool[0], tid: i + 1 }));
  r.next = 6;
  const theirs = run.rivalStake(r);
  assert.equal(theirs.length, 5, "C3: a lo más rivalMax");
  assert.deepEqual(run.rivalStake(r), theirs, "misma semilla, misma apuesta");
  assert.ok(theirs.every((d) => d.id < PACKED && d.play && !("uid" in d)));
  assert.deepEqual(
    theirs.map((d) => d.tid),
    [6, 7, 8, 9, 10],
  );
  // La mesa: tus cinco y sus cinco, cada pieza con su dueño.
  const m = run.match(s);
  assert.equal(m.table.length, 10);
  assert.equal(m.table.filter((d) => d.owner === 0).length, 5);
  assert.equal(r.next, 11);
  // La rareza sube: el último examinador pone más raro que el primero.
  const rare = (at) => {
    const pieces = run.rivalStake({
      ...r,
      at,
      pool: Array(40).fill(r.pool[0]),
    });
    return pieces.filter((d) => d.holo || d.k > 0).length / pieces.length;
  };
  assert.ok(rare(3) > rare(0), rare(0) + " < " + rare(3));
});

test("C1 · marca de modo: solo el Club reconoce su partida", () => {
  const s = account();
  run.begin(s, { seed: 3 });
  const m = run.match(s);
  assert.equal(m.mode, "club");
  assert.equal(m.enc, "coleccionista");
  assert.equal(m.turn, 0, "abre el aspirante");
  assert.equal(modes.calle.of(m), null);
  assert.equal(modes.canal99.of(m), null);
  assert.equal(club.of(m), club.encounters.coleccionista);
  const p = play(m);
  assert.equal(p.encounter, club.encounters.coleccionista);
  assert.deepEqual(
    p.mods.map((x) => x.id),
    ["club", "fundas"],
  );
  // Las partidas de siempre no cambian de dueño ni de forma.
  const street = { table: [], won: [[], []], turn: 0, rival: "chuy" };
  assert.equal(modes.calle.of(street), modes.calle.encounters.chuy);
  assert.equal(club.of(street), null);
  assert.equal(club.of(null), null);
  // El lanzador: el de la casa para el aspirante, el suyo para el
  // examinador.
  assert.equal(club.rules.launcher(m, 0), club.config.HOUSE.k);
  assert.equal(
    club.rules.launcher(m, 1),
    club.encounters.coleccionista.opponent.launcher.k,
  );
});

test("C1 · REPROBADO: cero termina, el álbum igual", () => {
  const s = account(),
    before = clone({ bag: s.bag, next: s.next, granted: s.granted });
  run.begin(s, { seed: 4, now: 10 });
  force(s, true);
  assert.equal(run.commit(s), "next");
  assert.equal(run.commit(s), null, "dos veces no hace nada");
  const start = s.progress.club.run.pool.length;
  assert.equal(start, 3, "tu tazo y sus dos");
  force(s, false);
  assert.equal(run.commit(s, { now: 20 }), "fail");
  const p = s.progress.club;
  assert.equal(p.run, null);
  assert.deepEqual(p.last, {
    folio: "0001",
    outcome: "fail",
    enc: "fortuna",
    start,
    end: 0,
    quit: false,
    at: 20,
  });
  assert.equal(p.member, null);
  assert.deepEqual(
    { bag: s.bag, next: s.next, granted: s.granted },
    before,
    "el álbum no se toca",
  );
  // Reintentar: inmediato, folio nuevo, un tazo otra vez.
  const again = run.begin(s, { seed: 99 });
  assert.equal(again.folio, "0002");
  assert.equal(again.pool.length, 1);
});

test("C1 · rendirse cuenta como reprobar", () => {
  const s = account(),
    bag = clone(s.bag);
  run.begin(s, { seed: 6 });
  run.match(s);
  assert.equal(run.quit(s, { now: 3 }), "fail");
  assert.deepEqual(s.progress.club.last, {
    folio: "0001",
    outcome: "fail",
    enc: "coleccionista",
    start: 1,
    end: 0,
    quit: true,
    at: 3,
  });
  assert.equal(run.quit(s), null);
  assert.deepEqual(s.bag, bag);
});

test("C1 · APROBADO: membresía, rango, récord y un tazo del saldo, una vez", () => {
  const s = account(),
    bag = clone(s.bag);
  run.begin(s, { seed: 12, now: 5 });
  for (const [i] of ORDER.entries()) {
    force(s, true);
    assert.equal(run.commit(s, { now: 6 }), i < 3 ? "next" : "complete");
  }
  const p = s.progress.club,
    final = p.run.pool.length;
  assert.equal(
    final,
    18,
    "1 → 3 → 8 → 13 → 18 (el examinador pone a lo más 5)",
  );
  assert.equal(p.passed, 1);
  assert.equal(p.best, final);
  assert.deepEqual(p.member, {
    number: "0001",
    since: 6,
    rank: run.rankOf(final),
    eclipse: { from: "cero", finish: "eclipse", paid: true },
  });
  assert.equal(s.stats["runs.club"], 1);
  assert.deepEqual(run.rewards(s).pick, club.config.REWARD.pick);
  // C5: al aprobar entra el tazo Eclipse (y nada más hasta elegir).
  const eclipse = s.bag.at(-1);
  assert.deepEqual(s.bag.slice(0, -1), bag, "hasta elegir, solo el Eclipse");
  assert.deepEqual(
    [eclipse.id, eclipse.k, eclipse.safe, eclipse.got],
    [MEMBER, 0, true, { how: "socio", number: "0001", at: 6 }],
  );
  assert.ok(s.granted.includes("club:eclipse"));
  // Rendirse con el premio por elegir no reprueba.
  assert.equal(run.quit(s), null);
  // Recarga antes de elegir: el saldo sigue ahí.
  const t = reload(s);
  assert.equal(t.progress.club.run.done, true);
  const pick = t.progress.club.run.pool[4],
    got = run.choose(t, 4, { now: 7 });
  assert.equal(got.length, 1);
  assert.deepEqual(
    [got[0].id, got[0].k, got[0].got],
    [pick.id, pick.k, { how: "club", folio: "0001", at: 7 }],
  );
  assert.deepEqual(t.bag, [...bag, eclipse, got[0]], "solo los grant");
  assert.ok(t.granted.includes("club:pick:0001"));
  assert.equal(t.progress.club.run, null);
  assert.equal(t.progress.club.last.outcome, "complete");
  assert.equal(t.progress.club.last.end, final);
  // Otra vez, y otra vez después de recargar: nada.
  assert.deepEqual(run.choose(t, 0), []);
  assert.equal(run.commit(t), null);
  const u = reload(t);
  assert.deepEqual(run.choose(u, 0), []);
  assert.deepEqual(u.bag, t.bag);
  // Un intento viejo que se recargó antes de guardar la elección y vuelve
  // a pedirla: la llave de su folio ya está.
  const stale = reload(s);
  stale.granted = [...t.granted];
  assert.deepEqual(run.choose(stale, 4), []);
  // Segunda aprobación: número y fecha se conservan, se entrega otra Eclipse,
  // el récord es el mejor y entra otro tazo (otro folio).
  run.begin(u, { seed: 13, now: 50 });
  for (let i = 0; i < 4; i++) {
    const m = force(u, true);
    // Esta vez gana con poco: se queda solo con lo suyo.
    if (i === 3) m.won[0].splice(0, m.won[0].length, m.won[0][0]);
    run.commit(u, { now: 60 });
  }
  const q = u.progress.club;
  assert.equal(q.passed, 2);
  assert.equal(q.best, final);
  assert.equal(q.member.number, "0001");
  assert.equal(q.member.since, 6);
  assert.equal(q.member.rank, run.rankOf(final));
  assert.deepEqual(q.member.eclipse.paid, true);
  assert.equal(u.bag.filter((d) => d.id === MEMBER).length, 1);
  assert.equal(run.choose(u, 0).length, 1);
  assert.equal(u.bag.length, bag.length + 4);
  assert.equal(u.bag.at(-2).id, eclipses[1]);
});

test("Club · recupera victorias y solo repite tras completar la familia", () => {
  const s = debtor();
  const p = s.progress.club;
  p.attempts = p.passed = eclipses.length;
  const cards = run.pay(s, p);
  assert.deepEqual(
    cards.map((d) => d.id),
    eclipses,
  );
  assert.ok(cards.every((d) => d.safe && twoTake(d.id) === "eclipse"));
  const t = reload(s);
  const q = run.slot(t);
  assert.equal(t.bag.length, s.bag.length);
  q.attempts++;
  q.passed++;
  const [copy] = run.pay(t, q);
  assert.ok(eclipses.includes(copy.id) && !copy.safe);
  assert.deepEqual(run.pay(t, q), []);
});

test("Club · una cuenta de victorias dañada no regala ni bloquea Eclipse", () => {
  const limite = club.config.REWARD.atrasadas,
    socio = (passed, attempts, eclipse) => {
      const s = debtor(),
        p = s.progress.club;
      Object.assign(p, { passed, attempts });
      run.pay(s, p);
      Object.assign(p.member.eclipse, eclipse);
      return s;
    };
  // No se puede aprobar más de lo que se intentó.
  const s = debtor();
  s.progress.club.passed = 100000;
  const lost = [],
    t = migrate(clone(s), seeded(1), lost);
  assert.deepEqual(lost, ["club passed"]);
  assert.equal(t.progress.club.passed, 1);
  assert.deepEqual(run.pay(t, t.progress.club).length, 1);
  // Con las dos cuentas dañadas, unas cuantas por entrada.
  const u = debtor();
  Object.assign(u.progress.club, { passed: 100000, attempts: 100000 });
  assert.equal(run.pay(u, u.progress.club).length, 1 + limite);
  // Un socio con muchas victorias las cobra todas, en varias entradas.
  const v = debtor(),
    p = v.progress.club;
  p.passed = p.attempts = 2 * limite + 5;
  const cobra = [1, 2, 3, 4].map(() => run.pay(v, p).length);
  assert.deepEqual(cobra, [1 + limite, limite, 4, 0]);
  assert.equal(p.member.eclipse.through, p.passed);
  // `through` o `latest` dañados: ni repite ni deja de pagar la siguiente.
  for (const mal of [
    ...[{ through: 999 }, { through: "x" }, { through: 2.5 }, { through: 0 }],
    ...[{ through: null }, { latest: 7 }, { latest: "x" }],
  ]) {
    const w = migrate(clone(socio(3, 3, mal)), seeded(1)),
      q = w.progress.club;
    assert.ok(eclipses.includes(q.member.eclipse.latest ?? MEMBER));
    assert.deepEqual(run.pay(w, q), [], JSON.stringify(mal));
    (q.attempts++, q.passed++);
    assert.equal(run.pay(w, q).length, 1, JSON.stringify(mal));
  }
  // La cuenta perdida vuelve de las llaves entregadas.
  const x = socio(3, 3, {});
  x.progress.club.passed = "x";
  assert.equal(migrate(clone(x), seeded(1)).progress.club.passed, 3);
});

// C5: un socio de antes (C1 dejó el Eclipse como deuda, `paid: false`).
function debtor() {
  const s = account();
  run.begin(s, { seed: 12, now: 5 });
  for (let i = 0; i < 4; i++) (force(s, true), run.commit(s, { now: 6 }));
  run.choose(s, 0, { now: 7 });
  // Como quedaba un aprobado antes de C5: sin el tazo, sin la llave.
  s.bag = s.bag.filter((d) => d.id !== MEMBER);
  s.granted = s.granted.filter((k) => k !== run.ECLIPSE);
  s.progress.club.member.eclipse.paid = false;
  return JSON.parse(JSON.stringify(s));
}

test("C5 · la deuda del Eclipse se paga al entrar al Club, una vez", () => {
  const old = debtor(),
    bag = clone(old.bag),
    s = reload(old);
  // La carga no la paga ni toca el slot: el álbum queda igual.
  assert.deepEqual(s.bag, bag);
  assert.equal(s.progress.club.member.eclipse.paid, false);
  // Entrar al Club (slot) la paga: el tazo del socio, protegido.
  const p = run.slot(s);
  assert.equal(p.member.eclipse.paid, true);
  const added = s.bag.slice(bag.length);
  assert.deepEqual(
    added.map(({ id, k, safe, got }) => [id, k, safe, got.how, got.number]),
    [[MEMBER, 0, true, "socio", "0001"]],
  );
  assert.equal(added[0].got.at, p.member.since, "con la fecha de su aprobado");
  assert.ok(s.granted.includes("club:eclipse"));
  // Otra vez, recargando, y aprobando de nuevo: nunca otro.
  run.slot(s);
  const t = reload(s);
  run.slot(t);
  run.begin(t, { seed: 40, now: 70 });
  for (let i = 0; i < 4; i++) (force(t, true), run.commit(t, { now: 71 }));
  assert.equal(t.bag.filter((d) => d.id === MEMBER).length, 1);
  assert.equal(t.progress.club.passed, 2);
  // La llave ya estaba pero `paid` no (otra pestaña guardó a medias):
  // se marca sin entregar otro.
  const u = reload(t);
  u.progress.club.member.eclipse.paid = false;
  assert.deepEqual(run.pay(u, u.progress.club), []);
  assert.equal(u.progress.club.member.eclipse.paid, true);
  assert.equal(u.bag.filter((d) => d.id === MEMBER).length, 1);
  // Sin membresía no hay nada que pagar.
  const none = account();
  run.slot(none);
  assert.ok(!none.bag.some((d) => d.id === MEMBER));
});

test("C5 · el tazo del socio está en el catálogo y la carga lo respeta", () => {
  const s = account();
  run.begin(s, { seed: 12, now: 5 });
  for (let i = 0; i < 4; i++) (force(s, true), run.commit(s, { now: 6 }));
  const t = reload(s),
    lost = [];
  migrate(JSON.parse(JSON.stringify(t)), seeded(3), lost);
  assert.deepEqual(lost, [], "no es un tazo ilegible");
  assert.equal(t.bag.filter((d) => d.id === MEMBER).length, 1);
  assert.equal(names[MEMBER], "El Número Cero");
  assert.equal(families[family(MEMBER)], "El Club");
  assert.deepEqual(members(family(MEMBER)), eclipses);
  assert.equal(twoTake(MEMBER), "eclipse");
  assert.equal(twoTake(PACKED), "lenticular");
  assert.equal(twoTake(0), null);
  assert.ok(exclusive(MEMBER), "nunca en sobres");
  // Ninguna otra fuente lo da: sobres, rivales, la apuesta del examinador.
  const r = seeded(9);
  for (let i = 0; i < 2000; i++) {
    assert.notEqual(roll(r).id, MEMBER);
    assert.notEqual(rollAs(i % 3, false, r).id, MEMBER);
  }
  for (const who of Object.keys(fresh().rivals))
    assert.ok(!fresh().rivals[who].bag.some((d) => d.id === MEMBER));
  // Secreto hasta tenerlo: fuera del álbum, del total y del filtro.
  const before = account();
  assert.ok(!albumSlots(before.bag).some((x) => x.id === MEMBER));
  assert.equal(catalog(before.bag), names.length - eclipses.length);
  assert.ok(!shownFamilies(before.bag).includes("El Club"));
  assert.ok(albumSlots(t.bag).some((x) => x.id === MEMBER));
  assert.equal(catalog(t.bag), names.length);
  assert.ok(shownFamilies(t.bag).includes("El Club"));
  assert.match(provenance(t.bag.at(-1), {}), /^Credencial del Club/);
});

test("C1 · la hoja entre pruebas: saldo, próximo examinador y reglas una vez", () => {
  const s = account();
  assert.equal(run.between(s), null);
  const r = run.begin(s, { seed: 2 });
  const sheet = run.between(s);
  assert.equal(sheet.next, "coleccionista");
  assert.equal(sheet.saldo, 1);
  assert.equal(sheet.rules, "rules");
  assert.equal(typeof sheet.rule, "string");
  assert.deepEqual(
    run.nodes(r).map((n) => n.state),
    ["now", "hidden", "hidden", "hidden"],
  );
  run.seen(s, "rules");
  run.seen(s, "rules");
  assert.deepEqual(s.progress.club.once, ["rules"]);
  assert.equal(run.between(s).rules, null);
  run.match(s);
  assert.equal(run.between(s), null, "con la prueba en la mesa, no hay hoja");
  force(s, true);
  run.commit(s);
  assert.equal(run.between(s).next, "fortuna");
  assert.deepEqual(
    run.nodes(r).map((n) => n.state),
    ["done", "now", "hidden", "hidden"],
  );
});

// Juega `shots` tiros de la prueba en curso (null: hasta el final), con un
// azar por tiro que sale del estado de la mesa, no de cuándo se recargó.
function shots(s, seed, n = null) {
  const m = run.match(s),
    e = open(m, play(m));
  let res = null;
  for (let k = 0; n == null || k < n; k++) {
    // Al reabrir, la mesa guardada tal cual (game.js turnReady): Rapier
    // renormaliza los giros y copiarlos de nuevo los mueve una cifra.
    e.ready(!k);
    const c = fmt(m),
      r = seeded(
        seed * 1000 +
          m.table.length * 31 +
          m.won[0].length * 7 +
          m.won[1].length * 13 +
          (c.shots[0] + c.shots[1]) * 3 +
          m.turn,
      ),
      t = e.pieces().reduce((a, b) => (b.y > a.y ? b : a)),
      intent =
        m.turn === 1
          ? e.cpu({ rand: r })
          : { x: t.x, z: t.z + 0.86 * t.r, p: 0.65, tilt: 0.75 };
    res = e.run(e.throw(intent, m.turn === 0 ? r : null));
    if (res.next === "end") break;
  }
  // Se guarda con la mesa lista para el turno, como game.js (turnReady).
  if (res.next !== "end") e.ready();
  e.close();
  return res;
}

test("C1 · la recarga retoma el intento y la prueba a medias", () => {
  const a = account(),
    b = account();
  run.begin(a, { seed: 21 });
  run.begin(b, { seed: 21 });
  // a juega de corrido; b recarga después de cada tiro.
  shots(a, 4);
  let c = b;
  for (let k = 0; k < 400; k++) {
    const res = shots(c, 4, 1);
    c = reload(c);
    if (res.next === "end") break;
  }
  // Lo mismo, número por número (las posiciones de Rapier, como JSON).
  assert.deepEqual(c.progress.club.run.match, clone(a.progress.club.run.match));
  assert.equal(run.commit(a), run.commit(c));
  assert.deepEqual(c.progress.club, clone(a.progress.club));
});

test("C1 · el slot del guardado: init, fill, migración y del futuro", () => {
  const { save } = club;
  const p = save.init();
  assert.deepEqual(save.fill(clone(p)), p, "fill sobre init no cambia nada");
  assert.deepEqual(clone(p), p, "ida y vuelta por JSON");
  assert.deepEqual(save.fill(save.fill({ v: 1 })), p, "idempotente");
  // Un guardado sin slot no cambia de forma.
  const s = account();
  assert.equal(reload(s).progress, undefined);
  // Con slot, se conserva; uno dañado se quita y se avisa; uno del futuro
  // no se toca.
  run.begin(s, { seed: 1 });
  assert.deepEqual(reload(s).progress, s.progress);
  const lost = [];
  const bad = migrate(
    { ...clone(s), progress: { club: "x" } },
    seeded(1),
    lost,
  );
  assert.deepEqual(bad.progress, {});
  assert.deepEqual(lost, ["progreso club"]);
  const future = { v: 9, algo: [1] },
    other = { v: 1, x: 2 },
    kept = migrate(
      { ...clone(s), progress: { club: future, otro: other } },
      seeded(1),
    );
  assert.deepEqual(kept.progress, { club: future, otro: other });
});

// El golden del Club: intentos completos con la mano de cada perfil.
const file = new URL("./fixtures/golden/club.json", import.meta.url);
const CASES = [
  ["novato", 1],
  ["novato", 3],
  ["aprendiz", 5],
  ["experto", 2],
];
test("C1 · golden: intentos del Club con semilla fija", () => {
  const now = CASES.map(([who, seed]) => {
    const s = account(),
      bag = clone(s.bag),
      a = attempt(who, seed, s),
      p = s.progress.club;
    // El invariante del álbum, también en la física: solo el premio entra.
    const added = s.bag.slice(bag.length);
    assert.deepEqual(s.bag.slice(0, bag.length), bag, who + " " + seed);
    assert.equal(added.length, a.passed ? 2 : 0, "el Eclipse y el elegido");
    return {
      who,
      seed,
      passed: a.passed,
      saldo: a.saldo,
      rows: a.rows.map((r) => ({
        enc: r.enc,
        start: r.start,
        end: r.end,
        table: r.table,
        winner: r.winner,
        shots: r.shots,
        flips: r.flips,
      })),
      last: p.last,
      member: p.member,
      added: added.map((d) => d.id + ":" + d.k),
      state: hash(p),
    };
  });
  if (process.env.UPDATE_GOLDEN)
    fs.writeFileSync(file, JSON.stringify(now, null, 2) + "\n");
  assert.deepEqual(now, JSON.parse(fs.readFileSync(file, "utf8")));
});

// Cada regla hace lo que dice su frase.
test("C1 · las reglas de los examinadores", () => {
  const e = club.encounters;
  for (const id of ORDER) assert.equal(typeof e[id].opponent.tag, "string", id);
  // Cero: si gana él, te vas en cero; si ganas tú, lo de siempre.
  const s = account();
  run.begin(s, { seed: 30 });
  const r = s.progress.club.run;
  r.at = 3;
  const m = run.match(s);
  m.won[0].push(m.table.shift());
  m.won[1].push(...m.table.splice(0, 2));
  fmt(m).winner = 1;
  const vacio = club.modifiers.vacio();
  assert.deepEqual(vacio.result(m).hands.kept, []);
  fmt(m).winner = 0;
  assert.equal(vacio.result(m), null);
  // Fortuna: un volado por turno gastado, del azar de la partida.
  const v = club.modifiers.volado({ p: 1 }),
    n = { mods: {} },
    heard = [];
  v.init(n, { seed: 1 });
  assert.equal(v.house(n, { who: 0, free: true, emit: () => {} }), false);
  assert.equal(
    v.house(n, { who: 1, free: false, emit: (t, d) => heard.push([t, d]) }),
    true,
  );
  assert.deepEqual(heard, [["volado", { who: 1, ala: true }]]);
  // Quebranto, en la física: un tiro en blanco tuyo le da uno de los tuyos.
  const q = account();
  run.begin(q, { seed: 31 });
  q.progress.club.run.at = 2;
  q.progress.club.run.pool = Array.from({ length: 3 }, (_, i) => ({
    ...q.progress.club.run.pool[0],
    tid: 50 + i,
  }));
  const qm = run.match(q),
    eng = open(qm, play(qm));
  eng.ready();
  const res = eng.run(eng.throw({ x: 3, z: 3, p: 0.3, tilt: 0.5 }));
  assert.equal(res.n, 0, "un tiro afuera");
  assert.equal(qm.won[1].length, 1);
  assert.equal(qm.won[1][0].owner, 0);
  assert.equal(qm.table.length, 7);
  assert.equal(eng.world.pieces.length, 7, "la mesa se armó sin él");
  eng.close();
  // Quebranto en el último tiro de la prueba (bug de C4: el tazo salía de
  // m.table sin que la mesa se armara de nuevo, y el render leía m.table[i]
  // de una pieza que ya no estaba).
  for (const [lead, end] of [
    [2, true],
    [1, false],
  ]) {
    const z = account();
    run.begin(z, { seed: 31 });
    z.progress.club.run.at = 2;
    z.progress.club.run.pool = Array.from({ length: 3 }, (_, i) => ({
      ...z.progress.club.run.pool[0],
      tid: 50 + i,
    }));
    const zm = run.match(z),
      theirs = zm.table.filter((d) => d.owner === 1).slice(0, lead);
    zm.won[0].push(...theirs);
    zm.table = zm.table.filter((d) => !theirs.includes(d));
    fmt(zm).shots = [5, 6];
    zm.turn = 0;
    const heard = [],
      ze = open(zm, { ...play(zm), on: (t) => heard.push(t) });
    ze.ready();
    const r = ze.run(ze.throw({ x: 3, z: 3, p: 0.3, tilt: 0.5 }));
    assert.equal(r.n, 0, "el último tiro, en blanco");
    assert.ok(heard.includes("quiebre"), "Quebranto se queda uno");
    assert.equal(zm.won[1].length, 1);
    assert.equal(
      ze.world.pieces.length,
      zm.table.length,
      "cada pieza del mundo tiene su tazo",
    );
    assert.ok(zm.table.every(Boolean));
    // El quiebre cuenta antes de que el formato decida: 1–1 no es victoria
    // (muerte súbita sobre la mesa), 2–1 sí.
    assert.equal(r.next, end ? "end" : "go", "lead " + lead);
    const R = ze.result();
    if (end) {
      assert.deepEqual(R.score, [2, 1]);
      assert.equal(R.winner, 0);
    } else assert.ok(fmt(zm).duel, "1–1: desempate");
    ze.close();
  }
  // El Coleccionista: lo raro suyo va en funda, lo tuyo nunca.
  const c = account();
  run.begin(c, { seed: 32 });
  c.progress.club.run.pool = Array(20).fill(c.progress.club.run.pool[0]);
  const cm = run.match(c);
  assert.ok(cm.table.some((d) => d.funda));
  for (const d of cm.table)
    assert.equal(!!d.funda, d.owner === 1 && (d.holo || d.k > 0));
  // trial() de tools/club.js juega las cuatro hasta el final.
  assert.equal(typeof trial, "function");
});

test("sin volteos no avanzas aunque vuelva tu apuesta", () => {
  for (const seed of [4, 5]) {
    const a = attempt("sinAciertos", seed);
    assert.equal(a.rows.length, 1);
    assert.equal(a.rows[0].flips[0], 0);
    assert.equal(a.passed, false);
  }
  const s = account();
  run.begin(s, { seed: 3 });
  const m = run.match(s);
  fmt(m).winner = 1;
  assert.equal(run.commit(s), "fail");
  assert.equal(run.slot(s).last.end, 1);
});

test("cuenta el desempate, se puede perder con saldo y Cero exige victoria", () => {
  const s = account();
  run.begin(s, { seed: 3 });
  for (const id of ORDER) {
    const m = run.match(s);
    assert.equal(m.enc, id);
    m.won[0].push(m.table.pop());
    const f = fmt(m);
    if (id === "cero") f.draw = true;
    else {
      f.winner = 1;
      f.tied = [0, 0];
      f.tb = [1, 2];
    }
    assert.equal(run.commit(s), id === "cero" ? "fail" : "next");
  }
  assert.equal(run.slot(s).member, null);
  assert.equal(s.stats["matches.won"], 0, "avanzar perdiendo no es ganar");
});

test("rondas ganadas: cada prueba ganada suma una, también al recargar", () => {
  let s = account();
  const rounds = () => s.stats["matches.won"],
    mastery = clone(s.mastery ?? null);
  run.begin(s, { seed: 12, revision: 3 });
  for (const i of ORDER.keys()) {
    run.match(s);
    // Retomar la prueba a medias no cuenta.
    s = reload(s);
    assert.equal(rounds(), i);
    if (ORDER[i] === "cero") {
      // Ante Cero ganas con lo tuyo que sobrevive en la mesa.
      const m = run.match(s);
      m.table = m.table.filter((d) => d.owner === 0);
      fmt(m).winner = m.examen.vacio.winner = 0;
    } else force(s, true);
    assert.equal(run.commit(s, { now: 6 }), i < 3 ? "next" : "complete");
    // Liquidada: ni pedirla otra vez ni recargar la vuelve a contar.
    assert.equal(run.commit(s, { now: 7 }), null);
    s = reload(s);
    assert.equal(rounds(), i + 1);
  }
  run.choose(s, 0);
  assert.equal(rounds(), 4, "elegir el tazo no suma");
  // Reprobar y rendirse, tampoco.
  run.begin(s, { seed: 3, revision: 3 });
  force(s, false);
  assert.equal(run.commit(s), "fail");
  run.begin(s, { seed: 4, revision: 3 });
  run.quit(s);
  assert.equal(rounds(), 4);
  assert.deepEqual(s.mastery ?? null, mastery, "ni logros ni sobres");
  assert.deepEqual(s.inbox, [], "un socio no recibe otra invitación");
});

test("rondas ganadas: lo aprobado antes no suma al cargar", () => {
  const s = account();
  Object.assign(run.slot(s), { attempts: 3, passed: 2, best: 6 });
  assert.equal(reload(s).stats["matches.won"], 0);
});

test("Cero fija la puntería al abrir una mesa de siete o más", () => {
  const s = account();
  run.begin(s, { seed: 11 });
  for (let i = 0; i < 3; i++) {
    force(s, true);
    run.commit(s);
  }
  const m = run.match(s);
  assert.equal(play(m).encounter.opponent.style.aim, 0.12);
  m.won[0].push(...m.table.splice(0));
  assert.equal(play(clone(m)).encounter.opponent.style.aim, 0.12);
  assert.equal(club.of({ ...m, fullStake: false }).opponent.style.aim, 0.84);
});
