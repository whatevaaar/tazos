// El guardado en la app de iOS (ADR 0010). iOS puede borrar localStorage si
// falta espacio, y si mata la app puede no haber bajado a disco lo último. Por
// eso el almacén nativo (UserDefaults, con @capacitor/preferences) lleva la
// copia duradera. src/save.js no se entera: recibe `storage`, con la forma de
// localStorage, y ni la llave ni el formato cambian.
//
// En el almacén nativo hay dos ranuras (KEY + ".a" y ".b"). Cada escritura va
// a la que NO tiene la última buena, con número de orden y suma: si se corta a
// la mitad, la otra sigue entera. En localStorage, SELLO dice qué número y qué
// suma tiene el guardado de al lado.
//
// Al arrancar gana el número más alto que se pueda leer. Lo que pierde y es
// distinto queda como respaldo (tazos.backup.*), nunca se tira. Los respaldos
// y la nota ANTERIOR que falten en una copia se reponen desde la otra.
import { suma } from "../suma.js";

export const KEY = "tazos.v1";
export const BACKUP = "tazos.backup.";
// La nota de src/pase.js: cuál respaldo es la partida que se quitó de aquí.
export const ANTERIOR = "volteazo.anterior";
// Cuántos respaldos deja save.js (los más nuevos).
export const KEEP = 5;
export const SELLO = "volteazo.sello";
export const SLOTS = [KEY + ".a", KEY + ".b"];
export const AVISO =
  "No pudimos leer tu partida guardada. No se borró: cierra la app y ábrela otra vez.";
// Cuánto se espera al almacén nativo y cada cuánto se reintenta (ms).
const ESPERA = 3000,
  INTENTOS = 2,
  REINTENTO = 1500;

// Lo que, además de la partida, se copia al almacén nativo tal cual.
const acompana = (k) => k.startsWith(BACKUP) || k === ANTERIOR;

const parse = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};
// ¿Tiene forma de guardado? Lo demás (migrar, reparar) es de save.js. Uno de
// una versión futura cuenta: es bueno, aunque este código no lo entienda.
export function legible(raw) {
  const d = parse(raw);
  return (
    !!d &&
    typeof d === "object" &&
    Number.isInteger(d.version) &&
    d.version > 0 &&
    Array.isArray(d.bag)
  );
}
// Una ranura, o null si falta, está a medias o no es de fiar.
function ranura(texto) {
  const s = texto == null ? null : parse(texto);
  return s &&
    Number.isInteger(s.n) &&
    typeof s.raw === "string" &&
    s.suma === suma(s.raw) &&
    legible(s.raw)
    ? s
    : null;
}
const conLimite = (promesa, ms) =>
  new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error("El almacén no responde")), ms);
    Promise.resolve(promesa)
      .then(ok, mal)
      .finally(() => clearTimeout(t));
  });
const intenta = (f) => {
  try {
    return f();
  } catch {
    return undefined;
  }
};

// local: localStorage (o una función que lo da: leerlo puede lanzar).
// nativo: { get(k), set(k, v), remove(k), keys() }, todo con promesas.
// Devuelve { storage, aviso, vacia(), baja(), gano }: `storage` es lo que
// recibe save.js. Nunca lanza.
export async function abrirGuardado(
  local,
  nativo,
  {
    espera = ESPERA,
    reintento = REINTENTO,
    ahora = Date.now,
    log = console,
  } = {},
) {
  const disco = intenta(() => (typeof local === "function" ? local() : local));
  // Lo que hay, en memoria: es lo que el juego lee. localStorage y el almacén
  // nativo son copias, y si una falla queda la otra.
  const datos = new Map();
  intenta(() => {
    for (let i = 0; i < disco.length; i++) {
      const k = disco.key(i);
      if (k !== SELLO) datos.set(k, disco.getItem(k));
    }
  });
  const sello = parse(intenta(() => disco.getItem(SELLO)) ?? "null");
  let lectura = null;
  for (let i = 0; i < INTENTOS && !lectura; i++)
    try {
      lectura = await conLimite(leer(nativo), espera);
    } catch (e) {
      log.warn?.("Guardado nativo: no se pudo leer", e);
    }
  const ranuras = lectura?.ranuras ?? [null, null];
  const mejor = ranuras.reduce(
    (a, s, i) => (s && s.n > (a?.n ?? -1) ? { ...s, i } : a),
    null,
  );

  // Escribe en localStorage sin lanzar: dice si quedó.
  const enDisco = (k, v) => {
    try {
      if (v == null) disco.removeItem(k);
      else disco.setItem(k, v);
      return true;
    } catch (e) {
      log.warn?.("Guardado: localStorage no acepta escribir", e);
      return false;
    }
  };
  // El número del guardado local. Sin sello, o con uno que no es el suyo, no
  // se sabe cuál es: pudo quedar viejo. Pierde contra un nativo igual o más
  // nuevo que el sello, y siempre queda respaldado.
  const mio = datos.get(KEY) ?? null,
    n0 = Number.isInteger(sello?.n) ? sello.n : 0;
  const sirve = mio != null && legible(mio);
  let n = n0,
    orden = -Infinity;
  if (sirve && !sello?.duda) {
    const igual = ranuras.find((s) => s?.raw === mio);
    orden = sello?.suma === suma(mio) ? n0 : (igual?.n ?? n0 - 1 / 2);
  }
  // Se empezó sin poder ver el almacén nativo y sin nada local: por mucho que
  // se juegue así, no le gana a la partida que quizá estaba allá.
  const duda = !lectura && (!sirve || !!sello?.duda);
  const sellar = (n, raw) =>
    enDisco(
      SELLO,
      JSON.stringify({ n, suma: suma(raw), ...(duda && { duda }) }),
    );

  // Un solo escritor, con lo último: lo que llega mientras se escribe
  // reemplaza a lo que espera. Sin lectura no se escribe: puede haber una
  // partida buena que no vimos, y esta sesión no la pisa.
  const puede = !!lectura;
  let buena = mejor?.i ?? 1,
    pendiente = null,
    activo = null,
    otra = null;
  // Los respaldos y la nota que faltan de bajar: llave → texto, o null si se
  // borra. Van antes que la partida: la nueva no llega sin la que quitó.
  const sueltos = new Map();
  const sube = async (f, falla) => {
    try {
      await conLimite(f(), espera);
      return true;
    } catch (e) {
      log.warn?.("Guardado nativo: no se pudo escribir", e);
      falla();
      return false;
    }
  };
  async function escribir() {
    while (pendiente || sueltos.size) {
      let bien = true;
      if (sueltos.size) {
        const van = [...sueltos];
        sueltos.clear();
        const fueron = await Promise.all(
          van.map(([k, v]) =>
            sube(
              () => (v == null ? nativo.remove(k) : nativo.set(k, v)),
              () => sueltos.has(k) || sueltos.set(k, v),
            ),
          ),
        );
        bien = !fueron.includes(false);
        // Mientras tanto pudo llegar otro.
        if (bien && sueltos.size) continue;
      }
      if (pendiente) {
        const p = pendiente,
          i = 1 - buena;
        pendiente = null;
        const texto = JSON.stringify({ n: p.n, suma: suma(p.raw), raw: p.raw });
        if (
          await sube(
            () => nativo.set(SLOTS[i], texto),
            () => (pendiente ??= p),
          )
        )
          buena = i;
        else bien = false;
      }
      if (!bien) {
        clearTimeout(otra);
        otra = setTimeout(vacia, reintento);
        otra.unref?.();
        return false;
      }
    }
    return true;
  }
  // Baja lo que falte. Se llama sola en cada guardado y al salir de la app.
  function vacia() {
    clearTimeout(otra);
    return (activo ??= escribir().finally(() => (activo = null)));
  }
  // Lo mismo, antes de recargar: espera un rato y no más. Dice si bajó todo;
  // si no, lo que falte se repone al abrir.
  const baja = () => conLimite(vacia(), espera).catch(() => false);
  const guarda = (raw) => {
    if (!puede) return;
    pendiente = { n, raw };
    void vacia();
  };
  const copia = (k, v) => {
    if (!puede) return;
    sueltos.set(k, v);
    void vacia();
  };

  const storage = {
    get length() {
      return datos.size;
    },
    key: (i) => [...datos.keys()][i] ?? null,
    getItem: (k) => datos.get(k) ?? null,
    setItem(k, v) {
      const raw = String(v);
      datos.set(k, raw);
      const quedo = enDisco(k, raw);
      if (k === KEY) {
        n++;
        sellar(n, raw);
        guarda(raw);
      } else if (acompana(k)) copia(k, raw);
      // Ninguna copia lo tiene: que el juego lo diga.
      if (!quedo && !puede) throw new Error("No hay dónde guardar");
    },
    removeItem(k) {
      datos.delete(k);
      enDisco(k, null);
      if (acompana(k)) copia(k, null);
    },
  };

  // Las dos copias quedan con los mismos respaldos: lo que falta en una se
  // toma de la otra. La nota va con la partida que gana.
  const ganaNativo = !!mejor && mejor.n > orden;
  if (puede) {
    const alla = lectura.respaldos;
    for (const [k, v] of Object.entries(alla))
      if (!datos.has(k) || (k === ANTERIOR && ganaNativo))
        (datos.set(k, v), enDisco(k, v));
    // Uno ya podado que quedó en una sola copia no regresa: se poda en las dos,
    // salvo que sea la partida anterior.
    const sobran = [...datos.keys()]
      .filter((k) => k.startsWith(BACKUP))
      .sort((a, b) => (a < b ? -1 : 1))
      .slice(0, -KEEP);
    for (const k of sobran)
      if (k !== datos.get(ANTERIOR)) storage.removeItem(k);
    for (const [k, v] of datos) if (acompana(k) && alla[k] !== v) copia(k, v);
  }

  let gano = "ninguno";
  if (ganaNativo) {
    gano = "nativo";
    if (mio != null && mio !== mejor.raw) respalda(storage, mio, ahora());
    n = Math.max(n0, mejor.n);
    datos.set(KEY, mejor.raw);
    // Primero el sello viejo fuera: si se corta aquí, el local no presume.
    enDisco(SELLO, null);
    if (enDisco(KEY, mejor.raw)) sellar(mejor.n, mejor.raw);
  } else if (sirve) {
    gano = "local";
    n = Math.max(1, n0, mejor?.n ?? 0);
    sellar(n, mio);
    if (mejor?.raw !== mio) {
      if (mejor && orden === mejor.n) n++;
      guarda(mio);
    }
  }
  return {
    ...{ storage, gano, vacia, baja },
    aviso: duda ? AVISO : "",
  };
}

async function leer(nativo) {
  const ranuras = [];
  for (const k of SLOTS) ranuras.push(ranura(await nativo.get(k)));
  const respaldos = {};
  for (const k of (await nativo.keys()) ?? [])
    if (acompana(k)) {
      const v = await nativo.get(k);
      if (v != null) respaldos[k] = v;
    }
  return { ranuras, respaldos };
}
// Igual que backup() de save.js (que trae consigo todo el juego): misma llave
// y sin repetir un texto. La poda la hace save.js con su KEEP.
function respalda(storage, raw, ahora) {
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k.startsWith(BACKUP) && storage.getItem(k) === raw) return;
  }
  let k = BACKUP + new Date(ahora).toISOString();
  for (let i = 2; storage.getItem(k) != null; i++)
    k = BACKUP + new Date(ahora).toISOString() + "-" + i;
  storage.setItem(k, raw);
}
