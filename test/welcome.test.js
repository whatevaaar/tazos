// Los sobres de bienvenida (src/welcome.js): quién los recibe, qué traen, la
// garantía y lo que mueven. La pantalla, en pack-screen.test.js y
// e2e/bienvenida.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, pack, sodas } from "../src/collection.js";
import { claimGift } from "../src/aqua-gift.js";
import { progress } from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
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
    assert.ok(packs.flat().every((d) => d.id < 48 || sodas.includes(d.id)));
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

test("bienvenida: los diseños nuevos cuentan para la invitación del Club", () => {
  // Nueve no alcanzan los diez; con el regalo Aqua o el diario, sí pueden.
  const s = account(),
    rand = seeded(5);
  while (welcomeLeft(s)) openWelcome(s, NOW, rand);
  assert.ok(s.stats["designs.new"] <= 9);
  assert.equal(status(s, modes.club.unlock.id), null);
  s.stats["designs.new"] = 9;
  claimGift(s, NOW, rand);
  assert.equal(status(s, modes.club.unlock.id), "pending");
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
