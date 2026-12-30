// Los sobres de bienvenida (src/welcome.js): quién los recibe, qué traen, la
// garantía y lo que mueven. La pantalla, en pack-screen.test.js y
// e2e/bienvenida.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, owned, pack, sodas, STARTER } from "../src/collection.js";
import { claimGift } from "../src/aqua-gift.js";
import { cursed } from "../src/dungeon.js";
import { progress } from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
import { grant } from "../src/progress/bus.js";
import { status } from "../src/progress/conditions.js";
import { KEY, loadSave, migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
import { novato } from "../src/ui.js";
import {
  newcomer,
  openWelcome,
  special,
  staleWelcome,
  WELCOME,
  welcomeLeft,
} from "../src/welcome.js";

const NOW = 1.8e12;
const old = () => migrate(fresh(seeded(1)), seeded(1));
const account = () => newcomer(old());
const reload = (s) => migrate(JSON.parse(JSON.stringify(s)), seeded(2));
function memory(raw) {
  const m = new Map(raw == null ? [] : [[KEY, raw]]);
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i],
    get length() {
      return m.size;
    },
  };
}
const boot = (raw) =>
  loadSave(memory(raw), { rand: seeded(7), now: NOW, log: {} });

test("bienvenida: la cuenta nueva trae tres; un guardado existente, ninguno", () => {
  assert.equal(welcomeLeft(boot(null).state), WELCOME);
  const kept = boot(JSON.stringify(old()));
  assert.equal(kept.status, "ok");
  assert.equal(kept.state.welcome, undefined);
  assert.deepEqual(openWelcome(kept.state, NOW), []);
  // Un guardado ilegible se respalda y la cuenta empieza de nuevo.
  assert.equal(welcomeLeft(boot("{roto").state), WELCOME);
  const bad = boot(JSON.stringify({ ...old(), welcome: { left: 99 } }));
  assert.equal(bad.status, "reparada");
  assert.equal(welcomeLeft(bad.state), 0);
});

test("bienvenida: nueve tazos, uno por uno, sin tocar el diario ni al recargar", () => {
  let s = account();
  const had = s.bag.length,
    rand = seeded(3);
  for (let i = 1; i <= WELCOME; i++) {
    assert.equal(openWelcome(s, NOW, rand).length, 3);
    s = reload(s);
    assert.equal(welcomeLeft(s), WELCOME - i);
    assert.equal(s.bag.length, had + 3 * i);
  }
  assert.deepEqual(openWelcome(s, NOW, rand), []);
  assert.equal(new Set(s.bag.map((d) => d.uid)).size, had + 9);
  assert.equal(s.last, undefined, "el diario sigue listo");
  assert.equal(pack(s, NOW).length, 3);
  // Con el diario en espera, su reloj no se mueve.
  const t = account();
  t.last = NOW - 5;
  openWelcome(t, NOW, rand);
  assert.equal(t.last, NOW - 5);
});

test("bienvenida: siempre sale un especial, y el tercero solo lo asegura si falta", () => {
  let forced = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    const s = account(),
      rand = seeded(seed),
      packs = [1, 2, 3].map(() => openWelcome(s, NOW, rand));
    assert.ok(packs.flat().some(special), "semilla " + seed);
    assert.ok(
      packs
        .flat()
        .every((d) => d.id < 48 || sodas.includes(d.id) || cursed(d.id)),
    );
    // El primer Refresco es Aqua, también si lo puso la garantía.
    const soda = packs.flat().find((d) => sodas.includes(d.id));
    if (soda)
      assert.ok(
        packs
          .find((p) => p.some((d) => sodas.includes(d.id)))
          .some((d) => d.aqua),
      );
    if (!packs.slice(0, 2).flat().some(special)) forced++;
  }
  assert.ok(forced > 0);
  // Ya salió uno: el tercero es un sobre cualquiera, y puede no traer.
  const s = account();
  Object.assign(s, { aquaSeen: true, welcome: { left: 1, special: true } });
  assert.ok(!openWelcome(s, NOW, () => 0.5).some(special));
});

test("bienvenida: trae Malditos como el diario, y uno basta de especial", () => {
  let cursedOnes = 0,
    pieces = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    const s = account();
    s.aquaSeen = true;
    const [d] = openWelcome(s, NOW, seeded(seed));
    pieces++;
    if (!cursed(d.id)) continue;
    cursedOnes++;
    assert.deepEqual([d.k, !!d.holo, s.welcome.special], [0, false, true]);
  }
  const share = cursedOnes / pieces;
  assert.ok(share > 0.07 && share < 0.13, "cerca de 10 %: " + share);
});

test("bienvenida: si el azar no da un especial, el tercero trae un metálico", () => {
  const s = account();
  s.aquaSeen = true;
  const plain = () => 0.5,
    rolls = [1, 2, 3].map(() => openWelcome(s, NOW, plain));
  assert.ok(!rolls.slice(0, 2).flat().some(special));
  assert.deepEqual(
    rolls[2].map((d) => d.k),
    [0, 0, 2],
  );
});

test("bienvenida: abrirlos no dispara logros ni quita la guía de Calentar", () => {
  const s = account();
  for (let i = 0; i < WELCOME; i++) openWelcome(s, NOW, seeded(i + 1));
  const p = progress(s);
  assert.deepEqual([p.earned, p.news, p.packs], [{}, [], []]);
  assert.equal(novato(s), true);
  assert.equal(novato(reload(s)), true);
});

// Una cuenta que ya abrió los tres, y los diseños que vio ahí.
function welcomedAccount(seed = 5) {
  const s = account(),
    rand = seeded(seed);
  while (welcomeLeft(s)) openWelcome(s, NOW, rand);
  return { s, seen: s.welcome.designs };
}
const count = (s) => s.stats["designs.new"];
const sobre = (id) => ({ id, k: 0, got: { how: "sobre", at: NOW } });

test("bienvenida: sus diseños son tuyos, pero no cuentan para la invitación", () => {
  const { s, seen } = welcomedAccount();
  assert.ok(seen.length > 5);
  assert.equal(count(s), 0);
  for (const id of seen)
    assert.ok(s.designs.includes(id) && owned(s.bag).has(id));
  // Uno de los iniciales que se repite no es de la bienvenida.
  assert.ok(!seen.some((id) => STARTER.includes(id)));
  // Lo demás cuenta como siempre: hacen falta diez diseños de otro lado.
  const other = [...Array(48).keys()].filter((id) => !s.designs.includes(id));
  grant(s, other.slice(0, 9).map(sobre));
  assert.equal(count(s), 9);
  assert.equal(status(s, modes.club.unlock.id), null);
  grant(s, [sobre(other[9])]);
  assert.equal(status(s, modes.club.unlock.id), "pending");
});

test("bienvenida: un diseño suyo no cuenta al repetirse ni al perderlo y recuperarlo", () => {
  let { s, seen } = welcomedAccount();
  grant(s, seen.map(sobre));
  assert.equal(count(s), 0, "repetido en otro sobre");
  // Se pierde de a devis (todas sus copias) y, tras recargar, se recupera.
  s.bag = s.bag.filter((d) => d.id !== seen[0]);
  s = reload(s);
  assert.equal(count(s), 0);
  const back = { how: "reta", who: "lola", at: NOW, back: true };
  grant(s, [{ id: seen[0], k: 0, got: back }]);
  assert.equal(count(s), 0);
});

test("bienvenida: rehacer un contador dañado tampoco los suma", () => {
  const { s } = welcomedAccount(),
    id = [...Array(48).keys()].find((x) => !s.designs.includes(x));
  grant(s, [sobre(id)]);
  s.stats["designs.new"] = "x";
  assert.equal(count(reload(s)), 1, "solo el del otro sobre");
  delete s.stats;
  assert.equal(count(reload(s)), 1);
  // Lo que ya habías visto por otro lado antes de abrirlos sí cuenta.
  const t = account();
  grant(t, [...Array(48).keys()].map(sobre));
  const before = count(t);
  openWelcome(t, NOW, seeded(2));
  assert.ok(t.welcome.designs.every((x) => x >= 48));
  assert.equal(count(t), before);
});

test("bienvenida: el primer día, sobre diario y regalo no traen la carta", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const { s } = welcomedAccount(seed);
    claimGift(s, NOW, seeded(seed));
    pack(s, NOW);
    assert.ok(count(s) <= 6);
    assert.equal(status(s, modes.club.unlock.id), null);
  }
});

test("bienvenida: otra pestaña que ya abrió uno se nota", () => {
  const s = account(),
    ahead = reload(s);
  assert.equal(staleWelcome(s, null), false);
  assert.equal(staleWelcome(s, { read: () => ahead }), false);
  openWelcome(ahead, NOW);
  assert.equal(staleWelcome(s, { read: () => ahead }), true);
  const empty = { read: () => migrate(null) };
  assert.equal(staleWelcome(s, empty), false, "nada guardado todavía");
});
