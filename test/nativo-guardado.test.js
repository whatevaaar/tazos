// El guardado en la app de iOS (src/nativo/guardado.js, ADR 0010) contra un
// almacén nativo de mentira al que se le inyectan fallas: qué gana al abrir,
// qué pasa si se corta a media escritura y que una partida buena nunca se
// pierde.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  abrirGuardado,
  ANTERIOR,
  AVISO,
  BACKUP,
  KEY,
  legible,
  SELLO,
  SLOTS,
} from "../src/nativo/guardado.js";
import * as pase from "../src/pase.js";
import * as save from "../src/save.js";
import { fresh } from "../src/collection.js";
import { seeded } from "../src/rng.js";
import { suma } from "../src/suma.js";

const partida = (last) =>
  JSON.stringify({ ...save.migrate(fresh(seeded(1)), seeded(1)), last });
const A = partida(1),
  B = partida(2),
  C = partida(3);

// localStorage: un Map con su interfaz; `lleno` hace que escribir lance.
function disco(entradas = {}) {
  const m = new Map(Object.entries(entradas));
  return {
    ...{ m, lleno: false },
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem(k, v) {
      if (this.lleno) throw new Error("QuotaExceededError");
      m.set(k, String(v));
    },
    removeItem: (k) => void m.delete(k),
  };
}
// El almacén nativo. `falla[metodo]`: "rechaza", "nunca" (no contesta) o
// "corta" (escribe la mitad y truena, como si la app muriera ahí).
function telefono(entradas = {}) {
  const m = new Map(Object.entries(entradas)),
    falla = {},
    escritas = [];
  const hace = (metodo, f) =>
    async function (...args) {
      await null;
      if (falla[metodo] === "rechaza") throw new Error("falla");
      if (falla[metodo] === "nunca") return new Promise(() => {});
      return f(...args);
    };
  return {
    ...{ m, falla, escritas },
    get: hace("get", (k) => m.get(k) ?? null),
    keys: hace("keys", () => [...m.keys()]),
    remove: hace("remove", (k) => void m.delete(k)),
    set: hace("set", (k, v) => {
      escritas.push(k);
      if (falla.set === "corta") {
        m.set(k, v.slice(0, v.length / 2));
        throw new Error("murió a la mitad");
      }
      m.set(k, v);
    }),
  };
}
const ranura = (n, raw) => JSON.stringify({ n, suma: suma(raw), raw });
const sello = (n, raw) => JSON.stringify({ n, suma: suma(raw) });
const mudo = { warn() {} };
const abre = (l, n) =>
  abrirGuardado(l, n, { espera: 15, reintento: 5, ahora: () => 0, log: mudo });
const respaldos = (g) =>
  save.backups(g.storage).map((k) => g.storage.getItem(k));
const enNativo = (t) =>
  SLOTS.map((k) => {
    try {
      const s = JSON.parse(t.m.get(k));
      return s.suma === suma(s.raw) ? s : null;
    } catch {
      return null;
    }
  });
const ultima = (t) =>
  enNativo(t)
    .filter(Boolean)
    .sort((a, b) => b.n - a.n)[0]?.raw;

test("las llaves son las de save.js", () => {
  assert.equal(KEY, save.KEY);
  assert.equal(BACKUP, save.BACKUP);
  assert.equal(ANTERIOR, pase.ANTERIOR);
});

test("sin nada en ningún lado, empieza vacío y la primera partida se copia", async () => {
  const l = disco(),
    t = telefono(),
    g = await abre(l, t);
  assert.equal(g.gano, "ninguno");
  assert.equal(g.aviso, "");
  assert.equal(g.storage.getItem(KEY), null);
  g.storage.setItem(KEY, A);
  await g.vacia();
  assert.equal(l.getItem(KEY), A, "el mismo texto, en la misma llave");
  assert.equal(ultima(t), A);
});

test("save.js corre igual sobre él que sobre localStorage", async () => {
  const g = await abre(disco({ [KEY]: A }), telefono()),
    carga = save.loadSave(() => g.storage);
  assert.equal(carga.status, "ok");
  carga.state.last = 9;
  carga.store.write(carga.state);
  assert.equal(carga.store.read().last, 9);
});

test("iOS borró localStorage: vuelve la del teléfono, con sus respaldos", async () => {
  const l = disco(),
    t = telefono({
      [SLOTS[0]]: ranura(7, B),
      [SLOTS[1]]: ranura(6, A),
      [BACKUP + "2026"]: C,
    }),
    g = await abre(l, t);
  assert.equal(g.gano, "nativo");
  assert.equal(g.storage.getItem(KEY), B);
  assert.equal(l.getItem(KEY), B);
  assert.deepEqual(respaldos(g), [C]);
});

test("localStorage viejo (la app murió antes de bajarlo): gana el nativo y el otro se respalda", async () => {
  const g = await abre(
    disco({ [KEY]: A, [SELLO]: sello(4, A) }),
    telefono({ [SLOTS[0]]: ranura(5, B) }),
  );
  assert.equal(g.storage.getItem(KEY), B);
  assert.deepEqual(respaldos(g), [A]);
});

test("el nativo quedó atrás: gana localStorage y lo alcanza", async () => {
  const t = telefono({ [SLOTS[0]]: ranura(5, A) }),
    g = await abre(disco({ [KEY]: B, [SELLO]: sello(6, B) }), t);
  assert.equal(g.gano, "local");
  assert.equal(g.storage.getItem(KEY), B);
  await g.vacia();
  assert.equal(ultima(t), B);
  assert.equal(enNativo(t)[0].raw, A, "la anterior sigue en su ranura");
});

test("sin sello que lo respalde, el local no le gana a uno nativo", async () => {
  for (const s of [{}, { [SELLO]: sello(5, C) }, { [SELLO]: "{roto" }]) {
    const g = await abre(
      disco({ [KEY]: A, ...s }),
      telefono({ [SLOTS[1]]: ranura(5, B) }),
    );
    assert.equal(g.storage.getItem(KEY), B);
    assert.deepEqual(respaldos(g), [A], "pero no se tira");
  }
  // El sello dice que el local iba más adelante que el nativo.
  const g = await abre(
    disco({ [KEY]: A, [SELLO]: sello(9, C) }),
    telefono({ [SLOTS[1]]: ranura(5, B) }),
  );
  assert.equal(g.storage.getItem(KEY), A);
});

test("iguales: no se escribe nada ni se respalda", async () => {
  const t = telefono({ [SLOTS[0]]: ranura(5, A) }),
    g = await abre(disco({ [KEY]: A, [SELLO]: sello(5, A) }), t);
  await g.vacia();
  assert.deepEqual(t.escritas, []);
  assert.deepEqual(respaldos(g), []);
});

test("se corta a media escritura: la ranura buena queda entera", async () => {
  const t = telefono({ [SLOTS[0]]: ranura(5, A) }),
    g = await abre(disco({ [KEY]: A, [SELLO]: sello(5, A) }), t);
  t.falla.set = "corta";
  g.storage.setItem(KEY, B);
  await g.vacia();
  assert.deepEqual(new Set(t.escritas), new Set([SLOTS[1]]));
  // El teléfono muere y además iOS borra localStorage.
  const otra = await abre(disco(), telefono(Object.fromEntries(t.m)));
  assert.equal(otra.storage.getItem(KEY), A);
  // Si localStorage sobrevivió, no se pierde ni ese último guardado.
  t.falla.set = null;
  await g.vacia();
  assert.equal(ultima(t), B, "y al reintentar, alcanza");
});

test("alterna de ranura y nunca toca la última buena", async () => {
  const t = telefono(),
    g = await abre(disco(), t);
  for (const raw of [A, B, C, A]) {
    const antes = ultima(t);
    g.storage.setItem(KEY, raw);
    await g.vacia();
    assert.equal(ultima(t), raw);
    if (antes) assert.ok(enNativo(t).some((s) => s.raw === antes));
  }
  assert.deepEqual(t.escritas, [SLOTS[0], SLOTS[1], SLOTS[0], SLOTS[1]]);
});

test("una ráfaga de guardados termina con el último", async () => {
  const t = telefono(),
    g = await abre(disco(), t);
  for (const raw of [A, B, C]) g.storage.setItem(KEY, raw);
  await g.vacia();
  assert.equal(ultima(t), C);
  assert.ok(t.escritas.length <= 3);
});

test("si escribir falla, reintenta solo", async () => {
  const t = telefono(),
    g = await abre(disco(), t);
  t.falla.set = "rechaza";
  g.storage.setItem(KEY, A);
  assert.equal(await g.vacia(), false);
  t.falla.set = null;
  await new Promise((ok) => setTimeout(ok, 40));
  await g.vacia();
  assert.equal(ultima(t), A);
});

test("no se pudo leer el nativo y no hay local: avisa y no lo pisa, por más que se juegue", async () => {
  for (const modo of ["rechaza", "nunca"]) {
    const l = disco(),
      t = telefono({ [SLOTS[0]]: ranura(3, B) });
    t.falla.get = modo;
    const g = await abre(l, t);
    assert.equal(g.aviso, AVISO);
    for (let i = 0; i < 20; i++) g.storage.setItem(KEY, i % 2 ? A : C);
    await g.vacia();
    assert.deepEqual(t.escritas, []);
    // Sigue sin contestar: la duda no se olvida.
    const dos = await abre(l, t);
    assert.equal(dos.aviso, AVISO);
    dos.storage.setItem(KEY, A);
    // Ya contesta: vuelve la buena, y lo jugado aparte queda respaldado.
    t.falla.get = null;
    const tres = await abre(l, t);
    assert.equal(tres.storage.getItem(KEY), B);
    assert.deepEqual(respaldos(tres), [A]);
    assert.equal(tres.aviso, "");
  }
});

test("no se pudo leer, pero hay local: se juega sin aviso y después alcanza", async () => {
  const l = disco({ [KEY]: A, [SELLO]: sello(5, A) }),
    t = telefono({ [SLOTS[0]]: ranura(5, A) });
  t.falla.keys = "rechaza";
  const g = await abre(l, t);
  assert.equal(g.aviso, "");
  g.storage.setItem(KEY, B);
  t.falla.keys = null;
  const dos = await abre(l, t);
  assert.equal(dos.storage.getItem(KEY), B);
  await dos.vacia();
  assert.equal(ultima(t), B);
});

test("duda sin partida nativa: era una cuenta nueva de verdad", async () => {
  const l = disco(),
    t = telefono();
  t.falla.get = "rechaza";
  (await abre(l, t)).storage.setItem(KEY, A);
  t.falla.get = null;
  const g = await abre(l, t);
  assert.equal(g.storage.getItem(KEY), A);
  await g.vacia();
  assert.equal(ultima(t), A);
});

test("ranuras dañadas no ganan; un guardado de versión futura sí cuenta", async () => {
  const roto = JSON.stringify({ n: 99, suma: "00000000", raw: B });
  const malas = telefono({ [SLOTS[0]]: roto, [SLOTS[1]]: "{" }),
    g = await abre(disco({ [KEY]: A, [SELLO]: sello(1, A) }), malas);
  assert.equal(g.storage.getItem(KEY), A);
  const futura = JSON.stringify({ version: 99, bag: [] });
  assert.ok(legible(futura));
  const h = await abre(disco(), telefono({ [SLOTS[0]]: ranura(2, futura) }));
  assert.equal(h.storage.getItem(KEY), futura);
});

test("local ilegible: gana el nativo, o lo atiende save.js si no hay otro", async () => {
  const g = await abre(
    disco({ [KEY]: "{a medias", [SELLO]: sello(50, A) }),
    telefono({ [SLOTS[0]]: ranura(5, B) }),
  );
  assert.equal(g.storage.getItem(KEY), B);
  assert.deepEqual(respaldos(g), ["{a medias"]);
  const solo = await abre(disco({ [KEY]: "{a medias" }), telefono());
  assert.equal(
    save.loadSave(solo.storage, { log: { ...mudo, error() {} } }).status,
    "corrupto",
  );
});

test("localStorage lleno o prohibido: se guarda en el teléfono; sin ninguno, lo dice", async () => {
  const l = disco(),
    t = telefono(),
    g = await abre(l, t);
  l.lleno = true;
  g.storage.setItem(KEY, A);
  await g.vacia();
  assert.equal(g.storage.getItem(KEY), A);
  assert.equal(ultima(t), A);
  const sinLocal = () => {
    throw new Error("SecurityError");
  };
  assert.equal((await abre(sinLocal, t)).storage.getItem(KEY), A);
  t.falla.get = "rechaza";
  const nada = await abre(sinLocal, t);
  assert.throws(() => nada.storage.setItem(KEY, B), /No hay dónde guardar/);
});

test("los respaldos van también al teléfono, y se podan en los dos", async () => {
  const t = telefono(),
    g = await abre(disco(), t);
  for (let i = 0; i < 7; i++) save.backup(g.storage, "texto " + i, i);
  await new Promise((ok) => setTimeout(ok, 5));
  const llaves = [...t.m.keys()].filter((k) => k.startsWith(BACKUP));
  assert.equal(llaves.length, save.KEEP);
  assert.deepEqual(llaves.sort(), save.backups(g.storage));
});

test("la partida anterior se puede recuperar aunque iOS borre localStorage", async () => {
  const t = telefono(),
    g = await abre(disco(), t);
  g.storage.setItem(KEY, A);
  pase.reemplaza(g.storage, B, 0);
  await g.vacia();
  await new Promise((ok) => setTimeout(ok, 5));
  const otra = await abre(disco(), t);
  assert.equal(otra.storage.getItem(KEY), B);
  assert.equal(pase.anterior(otra.storage).raw, A);
  pase.reemplaza(otra.storage, A, 1);
  await otra.vacia();
  assert.equal(ultima(t), A);
});
