// Pasar una partida (src/pase.js, ADR 0010): el código va y vuelve idéntico,
// aguanta lo que le hace un mensaje, y nada se reemplaza sin respaldo.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anterior,
  ANTERIOR,
  codigo,
  descifra,
  reemplaza,
  resumen,
} from "../src/pase.js";
import { backup, backups, KEEP, KEY, migrate } from "../src/save.js";
import { fresh } from "../src/collection.js";
import { seeded } from "../src/rng.js";
import { suma } from "../src/suma.js";

const partida = (last) =>
  JSON.stringify({ ...migrate(fresh(seeded(1)), seeded(1)), last });
const RAW = partida(1),
  CODIGO = codigo(RAW);
const motivo = (m) => (e) => e.motivo === m && !!e.message;
function storage(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  return {
    m,
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i],
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

test("suma: el CRC-32 de siempre", () => {
  assert.equal(suma("123456789"), "cbf43926");
  assert.equal(suma(""), "00000000");
});

test("va y vuelve byte por byte, con acentos y partidas grandes", () => {
  assert.match(CODIGO, /^VOLTEAZO1\.[0-9a-f]{8}\.[\w-]+$/);
  assert.equal(descifra(CODIGO).raw, RAW);
  const d = JSON.parse(RAW);
  d.names = ["Ñoño", "¡Cuñado! 🙂"];
  while (d.bag.length < 900) d.bag.push({ id: 30, k: 0, uid: d.next++ });
  const grande = JSON.stringify(d);
  assert.equal(descifra(codigo(grande)).raw, grande);
});

test("aguanta renglones, espacios y texto alrededor", () => {
  const roto = CODIGO.match(/.{1,60}/g).join("\r\n");
  for (const t of [
    ` ${CODIGO}\n`,
    roto,
    "Mi código:\n" + roto,
    roto + "\nEnviado desde mi iPhone",
    `"${CODIGO}"`,
    "\ufeff" + CODIGO,
  ])
    assert.equal(descifra(t).raw, RAW);
});

test("lo que no sirve se dice, y con qué", () => {
  assert.throws(() => descifra(" "), motivo("vacio"));
  assert.throws(() => descifra(null), motivo("vacio"));
  assert.throws(() => descifra("hola"), motivo("forma"));
  assert.throws(() => descifra(CODIGO.slice(0, -9)), motivo("incompleto"));
  assert.throws(
    () => descifra(CODIGO.replace("VOLTEAZO1", "VOLTEAZO2")),
    motivo("nuevo"),
  );
  for (const [raw, m] of [
    ["{}", "danado"],
    ["no es json", "danado"],
    [JSON.stringify({ version: 99, bag: [] }), "nuevo"],
    [JSON.stringify({ ...JSON.parse(RAW), bag: "x" }), "danado"],
  ])
    assert.throws(() => descifra(codigo(raw)), motivo(m));
});

test("un guardado viejo también pasa: lo migra save.js", () => {
  const d = JSON.parse(RAW);
  d.version = 3;
  assert.equal(descifra(codigo(JSON.stringify(d))).data.version, 6);
});

test("el resumen dice qué trae cada partida", () => {
  const d = JSON.parse(RAW);
  assert.equal(resumen(d), "5/97 personajes · 8 chapas");
  d.progress = {
    canal99: { wins: 1 },
    club: { member: { number: "0001" } },
  };
  d.active = { table: [], won: [[], []] };
  d.bag = d.bag.slice(0, 1);
  assert.match(
    resumen(d),
    /1 chapa · Canal 99 ganado · Socio del Club · una partida a medias$/,
  );
});

test("reemplazar respalda la de aquí; repetir la misma no hace nada", () => {
  const aqui = partida(2),
    s = storage({ [KEY]: aqui });
  reemplaza(s, RAW, 0);
  assert.equal(s.getItem(KEY), RAW);
  assert.deepEqual(
    backups(s).map((k) => s.getItem(k)),
    [aqui],
  );
  reemplaza(s, RAW, 1);
  assert.equal(backups(s).length, 1);
  const vacio = storage();
  reemplaza(vacio, RAW, 0);
  assert.deepEqual([...vacio.m], [[KEY, RAW]]);
});

test("si no se puede respaldar o escribir, la de aquí se queda", () => {
  const aqui = partida(2);
  const lleno = storage({ [KEY]: aqui });
  lleno.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  assert.throws(() => reemplaza(lleno, RAW, 0), motivo("escribir"));
  assert.equal(anterior(lleno), null);
  assert.equal(lleno.getItem(KEY), aqui);
  // Respalda, pero al escribir la nueva queda cortada: vuelve la de aquí.
  const corta = storage({ [KEY]: aqui });
  corta.setItem = (k, v) => corta.m.set(k, v === RAW ? v.slice(9) : v);
  assert.throws(() => reemplaza(corta, RAW, 0), motivo("escribir"));
  assert.equal(corta.getItem(KEY), aqui);
});

test("la anterior vuelve, y recuperarla deja la otra en su lugar", () => {
  const aqui = partida(2),
    s = storage({ [KEY]: aqui });
  assert.equal(anterior(s), null, "sin reemplazar nada no hay anterior");
  reemplaza(s, RAW, 0);
  assert.equal(anterior(s).raw, aqui);
  const jugada = partida(3);
  s.setItem(KEY, jugada);
  reemplaza(s, anterior(s).raw, 1);
  assert.equal(s.getItem(KEY), aqui);
  assert.equal(anterior(s).raw, jugada, "con lo que se jugó mientras");
});

test("solo cuenta la que se quitó: ni migraciones, ni podada, ni dañada", () => {
  const aqui = partida(2),
    s = storage({ [KEY]: RAW });
  backup(s, aqui, 0);
  assert.equal(anterior(s), null, "un respaldo de migrar no es otra partida");
  s.setItem(KEY, aqui);
  reemplaza(s, RAW, 1);
  const llave = s.getItem(ANTERIOR);
  s.setItem(llave, aqui.slice(5));
  assert.equal(anterior(s), null, "dañada");
  s.setItem(llave, aqui);
  assert.equal(anterior(s).raw, aqui);
  for (let i = 0; i < KEEP; i++) backup(s, "otro " + i, 10 + i);
  assert.equal(anterior(s), null, "podada");
});

test("si recuperar falla a la mitad, la de aquí y la nota vuelven a su sitio", () => {
  const vieja = partida(2),
    s = storage({ [KEY]: vieja });
  reemplaza(s, RAW, 0);
  const nota = s.getItem(ANTERIOR);
  for (const falla of [KEY, ANTERIOR]) {
    let una = true;
    s.setItem = (k, v) => {
      if (k === falla && una) {
        una = false;
        s.m.set(k, v.slice(3));
        throw new Error("a la mitad");
      }
      s.m.set(k, v);
    };
    assert.throws(() => reemplaza(s, vieja, 1), motivo("escribir"));
    assert.equal(s.getItem(KEY), RAW);
    assert.equal(s.getItem(ANTERIOR), nota);
    assert.equal(anterior(s).raw, vieja, "y se puede volver a intentar");
  }
});
