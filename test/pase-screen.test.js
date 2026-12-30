// «Pasar mi partida» en pantalla (src/ui/pase.js), sobre el DOM mínimo de
// dom.js: de Ajustes a reemplazar, con cada tropiezo dicho.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import { createPase } from "../src/ui/pase.js";
import { codigo, reemplaza } from "../src/pase.js";
import { backups, KEY, migrate } from "../src/save.js";
import { fresh } from "../src/collection.js";
import { seeded } from "../src/rng.js";

const partida = (last) => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  last,
});
function memoria() {
  const m = new Map();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i],
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}
const pone = (k, value) =>
  Object.defineProperty(globalThis, k, {
    ...{ value, configurable: true, writable: true },
  });
function rig({ guarda = true, copia = async () => {} } = {}) {
  const s = stage(),
    storage = memoria(),
    state = partida(1),
    log = [];
  let alSalir;
  pone("localStorage", storage);
  pone("navigator", { clipboard: { writeText: copia } });
  pone("location", { reload: () => log.push("recarga") });
  pone("addEventListener", (_, f) => (alSalir = f));
  const pase = createPase({
    ...{ state, panel: s.panel, screen: s.screen },
    save: () => guarda && storage.setItem(KEY, JSON.stringify(state)),
    back: () => log.push("ajustes"),
  });
  pase.open();
  return {
    ...{ ...s, storage, state, log },
    aviso: () => s.panel.querySelector("[role=status]").textContent,
    pega(texto) {
      s.press("Traer una partida");
      s.panel.querySelector("textarea").value = texto;
      s.press("Revisar");
    },
    sale: () => alSalir(),
  };
}
const luego = () => new Promise((ok) => setTimeout(ok, 0));
afterEach(() => delete globalThis.__nativo);

test("copiar: guarda si hacía falta, copia el código y dice qué sigue", async () => {
  let copiado;
  const t = rig({ copia: async (x) => (copiado = x) });
  t.press("Copiar mi código");
  await luego();
  assert.equal(copiado, codigo(JSON.stringify(t.state)));
  assert.match(t.aviso(), /^Copiado\./);
  t.press("Volver");
  assert.deepEqual(t.log, ["ajustes"]);
});

test("sin dónde guardar no hay nada que copiar, y lo dice", () => {
  const t = rig({ guarda: false });
  t.press("Copiar mi código");
  assert.match(t.aviso(), /no hay una partida/);
});

test("la app no ofrece archivo para guardar: ahí se copia", () => {
  assert.ok(rig().button("Guardar en un archivo"));
  globalThis.__nativo = { storage: memoria() };
  assert.equal(rig().button("Guardar en un archivo"), undefined);
});

test("un código malo regresa con lo escrito y su motivo; no toca nada", () => {
  const t = rig();
  t.pega("hola");
  assert.match(t.aviso(), /no es un código/);
  assert.equal(t.panel.querySelector("textarea").value, "hola");
  assert.equal(t.storage.length, 0);
});

test("enseña las dos y solo reemplaza al confirmar, con respaldo", () => {
  const t = rig(),
    raw = JSON.stringify(partida(2)),
    mia = JSON.stringify(t.state);
  t.storage.setItem(KEY, mia);
  t.pega(codigo(raw));
  assert.equal(t.title(), "¿Cambiar?");
  assert.equal(t.panel.querySelectorAll(".partidas b").length, 2);
  t.press("Dejar la mía");
  assert.equal(t.storage.getItem(KEY), mia);
  t.pega(codigo(raw));
  t.press("Reemplazar mi partida");
  assert.equal(t.storage.getItem(KEY), raw);
  assert.deepEqual(
    backups(t.storage).map((k) => t.storage.getItem(k)),
    [mia],
  );
  assert.deepEqual(t.log, ["recarga"]);
  // Un guardado tardío de la partida vieja no gana al recargar.
  t.storage.setItem(KEY, mia);
  t.sale();
  assert.equal(t.storage.getItem(KEY), raw);
});

test("en la app espera a que baje al teléfono, sin nada que tocar, y recarga", async () => {
  const storage = memoria();
  let listo;
  globalThis.__nativo = {
    storage,
    baja: () => new Promise((ok) => (listo = ok)),
  };
  const t = rig(),
    raw = JSON.stringify(partida(2));
  storage.setItem(KEY, JSON.stringify(t.state));
  t.pega(codigo(raw));
  t.press("Reemplazar mi partida");
  assert.equal(storage.getItem(KEY), raw);
  await luego();
  assert.equal(t.title(), "Cambiando…");
  assert.equal(t.panel.querySelectorAll("button").length, 0);
  assert.deepEqual(t.log, []);
  // Aunque no haya bajado todo, sigue.
  listo(false);
  await luego();
  assert.deepEqual(t.log, ["recarga"]);
});

test("de un archivo es igual", async () => {
  const t = rig();
  t.press("Traer una partida");
  const texto = codigo(JSON.stringify(partida(3)));
  await t.panel.querySelector("input").onchange({
    target: { files: [{ text: async () => texto }] },
  });
  assert.equal(t.title(), "¿Cambiar?");
});

test("recuperar la anterior: solo si existe, con la misma comparación", () => {
  const t = rig(),
    otra = JSON.stringify(partida(2)),
    mia = JSON.stringify(t.state);
  assert.equal(t.button("Recuperar la anterior"), undefined);
  t.storage.setItem(KEY, otra);
  reemplaza(t.storage, mia, 0);
  t.press("Traer una partida");
  t.press("Volver");
  t.press("Recuperar la anterior");
  assert.equal(t.title(), "¿Cambiar?");
  assert.match(t.panel.querySelector(".partidas b").textContent, /vuelve/);
  t.press("Dejar la mía");
  assert.equal(t.storage.getItem(KEY), mia);
  t.press("Recuperar la anterior");
  t.press("Recuperar esta partida");
  assert.equal(t.storage.getItem(KEY), otra);
  assert.deepEqual(t.log, ["recarga"]);
});

test("si recuperar falla, lo dice y todo sigue igual", () => {
  const t = rig(),
    otra = JSON.stringify(partida(2)),
    mia = JSON.stringify(t.state);
  t.storage.setItem(KEY, otra);
  reemplaza(t.storage, mia, 0);
  t.press("Traer una partida");
  t.press("Volver");
  t.press("Recuperar la anterior");
  const pone = t.storage.setItem;
  t.storage.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  t.press("Recuperar esta partida");
  assert.match(t.aviso(), /No se pudo guardar aquí/);
  assert.equal(t.storage.getItem(KEY), mia);
  assert.deepEqual(t.log, []);
  t.storage.setItem = pone;
  assert.ok(t.button("Recuperar la anterior"));
  // Se podó mientras se veía la pantalla.
  for (const k of backups(t.storage)) t.storage.removeItem(k);
  t.press("Recuperar la anterior");
  assert.match(t.aviso(), /ya no está/);
});
