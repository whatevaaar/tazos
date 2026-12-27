import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DAY,
  fresh,
  pack,
  packClock,
  packWait,
  waitLabel,
} from "../src/collection.js";
import { loadSave, migrate } from "../src/save.js";
import { bonusPack, progress } from "../src/mastery.js";

const T = Date.UTC(2026, 11, 26, 12);
const H = 3600000;

test("sobre gratis: una partida nueva tiene uno esperando", () => {
  const s = fresh(() => 0.4);
  assert.equal(packWait(s, T), 0);
  assert.equal(pack(s, T).length, 3);
  assert.equal(s.last, T);
});

test("sobre gratis: en espera, no sale otro antes de 24 h", () => {
  const s = fresh(() => 0.4);
  pack(s, T);
  const bag = s.bag.length;
  assert.equal(packWait(s, T + 1), DAY - 1);
  assert.equal(pack(s, T + DAY - 1).length, 0);
  // A refused pack moves nothing: reloading and retrying gains no time.
  assert.equal(s.last, T);
  assert.equal(s.bag.length, bag);
  assert.equal(packWait(s, T + 18 * H + 48 * 60000), 5 * H + 12 * 60000);
});

test("sobre gratis: cumplido el día sale y la espera vuelve a empezar", () => {
  const s = fresh(() => 0.4);
  pack(s, T);
  assert.equal(packWait(s, T + DAY), 0);
  assert.equal(pack(s, T + DAY + 5).length, 3);
  assert.equal(s.last, T + DAY + 5);
  assert.equal(packWait(s, T + DAY + 5), DAY);
  // Days missed do not pile up: one pack waits, not three.
  assert.equal(pack(s, T + 4 * DAY).length, 3);
  assert.equal(pack(s, T + 4 * DAY + 1).length, 0);
});

test("sobre gratis: si el reloj retrocede, la espera nunca pasa de 24 h", () => {
  const s = fresh(() => 0.4);
  pack(s, T);
  // The clock goes back a year: without the guard it would lock for a year.
  const back = T - 365 * DAY;
  assert.equal(packWait(s, back), DAY);
  assert.equal(packClock(s, back), true);
  assert.equal(s.last, back);
  assert.equal(packClock(s, back), false);
  assert.equal(pack(s, back + DAY - 1).length, 0);
  assert.equal(pack(s, back + DAY).length, 3);
  // pack() applies the guard itself.
  const t = fresh(() => 0.4);
  pack(t, T);
  assert.equal(pack(t, T - H).length, 0);
  assert.equal(t.last, T - H);
  assert.equal(pack(t, T - H + DAY).length, 3);
});

test("sobre gratis: un guardado dañado no bloquea ni muestra NaN", () => {
  for (const last of [undefined, null, "ayer", NaN, Infinity]) {
    const s = { ...fresh(() => 0.4), last };
    assert.equal(packWait(s, T), 0, String(last));
    assert.equal(packClock(s, T), false);
    assert.equal(pack(s, T).length, 3);
  }
});

test("sobre gratis: ?prueba se salta la espera", () => {
  const s = fresh(() => 0.4);
  pack(s, T);
  assert.equal(pack(s, T + 1, true).length, 3);
  assert.equal(pack(s, T + 2, true).length, 3);
  // Without ?prueba the wait counts from the latest one.
  assert.equal(pack(s, T + 3).length, 0);
  assert.equal(packWait(s, T + 2), DAY);
});

// Decisión F4 (conservadora, la revisa el PO): antes, un guardado sin
// `timer` llegaba con el sobre listo aunque hubiera abierto uno hacía una
// hora. Ahora se respeta `last`: solo quien nunca abrió un sobre lo tiene.
test("sobre gratis: al actualizar, un guardado sin timer respeta su último sobre", () => {
  // A v2 save from the playtest (no timer): a pack opened an hour ago.
  const old = { ...fresh(() => 0.4), version: 2 };
  delete old.timer;
  old.last = T - H;
  const s = migrate(JSON.parse(JSON.stringify(old)), () => 0.4);
  assert.equal(s.timer, 1);
  assert.equal(s.last, T - H);
  assert.equal(packWait(s, T), DAY - H);
  assert.equal(pack(s, T).length, 0);
  // Never opened one: it is waiting.
  const never = { ...fresh(() => 0.4), version: 2 };
  delete never.timer;
  const n = migrate(never, () => 0.4);
  assert.equal(n.last, undefined);
  assert.equal(packWait(n, T), 0);
  assert.equal(pack(n, T).length, 3);
  // Migrated once: the next load keeps the wait.
  const again = migrate(JSON.parse(JSON.stringify(n)), () => 0.4);
  assert.equal(again.last, T);
  assert.equal(packWait(again, T + H), DAY - H);
});

test("sobre gratis: la espera sobrevive a recargar", () => {
  const data = new Map(),
    storage = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
    },
    { store, state: s } = loadSave(storage);
  pack(s, T);
  store.write(s);
  const loaded = loadSave(storage).state;
  assert.equal(pack(loaded, T + H).length, 0);
  assert.equal(packWait(loaded, T + H), DAY - H);
});

test("sobre gratis: los sobres de logros no gastan el del día", () => {
  const s = fresh(() => 0.4);
  pack(s, T);
  progress(s).packs.push(1, 3);
  assert.equal(bonusPack(s, T + 1).length, 3);
  assert.equal(bonusPack(s, T + 2).length, 3);
  assert.equal(s.last, T);
  assert.equal(packWait(s, T + DAY), 0);
});

test("sobre gratis: cuánto falta, breve y sin «0 min»", () => {
  assert.equal(waitLabel(0), "");
  assert.equal(waitLabel(-5), "");
  assert.equal(waitLabel(1), "1 min");
  assert.equal(waitLabel(59 * 60000), "59 min");
  assert.equal(waitLabel(5 * H + 12 * 60000), "5 h 12 min");
  assert.equal(waitLabel(5 * H + 11 * 60000 + 1), "5 h 12 min");
  assert.equal(waitLabel(DAY), "24 h");
  assert.equal(waitLabel(DAY - 1), "24 h");
  assert.equal(waitLabel(DAY - 60000), "23 h 59 min");
});
