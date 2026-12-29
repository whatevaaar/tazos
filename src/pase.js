// Pasar una partida de un teléfono a otro, o de la web a la app (ADR 0009):
// el guardado tal cual (tazos.v1), en un código de texto que se copia, se manda
// o se guarda en un archivo. Sin servidor y sin DOM.
//
//   VOLTEAZO1.<suma>.<guardado en base64url>
//
// La suma detecta un código a medias. El 1 es la versión del código, no la del
// guardado: esa va dentro y la migra save.js, como siempre.
import { catalog, owned } from "./collection.js";
import { modes } from "./modes/index.js";
import { backup, KEY, migrate } from "./save.js";
import { suma } from "./suma.js";

const VERSION = 1,
  // Bytes que se pasan a texto de una vez.
  TROZO = 8192,
  // Cuántas palabras de más se perdonan después del código.
  COLA = 40;
const FORMA = /VOLTEAZO(\d+)\.([0-9a-f]{8})\.([\w-]+)/i;

export const ERRORES = {
  vacio: "Pega aquí tu código o elige tu archivo.",
  forma: "Eso no es un código de Volteazo. Cópialo otra vez, completo.",
  incompleto: "El código llegó incompleto. Cópialo otra vez, completo.",
  nuevo: "Ese código es de una versión más nueva. Actualiza Volteazo aquí.",
  danado: "Esa partida está dañada y no se puede traer. La tuya sigue igual.",
  escribir: "No se pudo guardar aquí. Tu partida sigue igual.",
};
export class PaseError extends Error {
  constructor(motivo) {
    super(ERRORES[motivo]);
    this.motivo = motivo;
  }
}

export function codigo(raw) {
  const bytes = new TextEncoder().encode(raw);
  let texto = "";
  for (let i = 0; i < bytes.length; i += TROZO)
    texto += String.fromCharCode(...bytes.subarray(i, i + TROZO));
  const base = btoa(texto)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  return `VOLTEAZO${VERSION}.${suma(raw)}.${base}`;
}

// Lee un código, aunque un mensaje lo haya partido en renglones o traiga
// texto alrededor. Devuelve { raw, data }: el guardado como venía y ya
// migrado, para enseñarlo antes de reemplazar nada. Lanza PaseError.
export function descifra(texto) {
  const limpio = String(texto ?? "").trim();
  if (!limpio) throw new PaseError("vacio");
  const m = FORMA.exec(limpio.replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, ""));
  if (!m) throw new PaseError("forma");
  if (Number(m[1]) > VERSION) throw new PaseError("nuevo");
  // Sin espacios, un texto pegado al final parece parte del código: se prueba
  // también quitando los últimos renglones o palabras.
  let raw = null;
  for (const base of cortes(limpio, m[3])) {
    const r = abre(base);
    if (r != null && suma(r) === m[2].toLowerCase()) {
      raw = r;
      break;
    }
  }
  if (raw == null) throw new PaseError("incompleto");
  const lost = [];
  let data;
  try {
    data = migrate(JSON.parse(raw), Math.random, lost);
  } catch (e) {
    throw new PaseError(e.reason === "futura" ? "nuevo" : "danado");
  }
  if (lost.length) throw new PaseError("danado");
  return { raw, data };
}
// El código entero y luego sin sus últimas palabras, hasta COLA de ellas.
function* cortes(texto, entero) {
  yield entero;
  const partes = texto.slice(texto.search(/VOLTEAZO\d/i)).split(/\s+/);
  for (let quita = 1; quita < partes.length && quita <= COLA; quita++) {
    const m = FORMA.exec(partes.slice(0, -quita).join(""));
    if (m) yield m[3];
  }
}
function abre(base) {
  try {
    const texto = atob(base.replaceAll("-", "+").replaceAll("_", "/"));
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(texto, (c) => c.charCodeAt(0)),
    );
  } catch {
    return null;
  }
}

// Una partida en una línea, para compararla con la otra.
export function resumen(data) {
  const n = data.bag.length,
    wins = data.progress?.[modes.canal99.id]?.wins ?? 0,
    socio = !!data.progress?.[modes.club.id]?.member;
  return [
    owned(data.bag).size + "/" + catalog(data.bag) + " personajes",
    n + (n === 1 ? " chapa" : " chapas"),
    wins && "Canal 99 ganado",
    socio && "Socio del Club",
    data.active && "una partida a medias",
  ]
    .filter(Boolean)
    .join(" · ");
}

// Reemplaza la partida: primero respalda la de aquí; si algo falla, la deja
// como estaba y lanza.
export function reemplaza(storage, raw, ahora = Date.now()) {
  const antes = storage.getItem(KEY);
  if (antes === raw) return;
  try {
    if (antes != null) backup(storage, antes, ahora);
    storage.setItem(KEY, raw);
    if (storage.getItem(KEY) !== raw) throw new Error("No quedó");
  } catch {
    try {
      if (antes != null && storage.getItem(KEY) !== antes)
        storage.setItem(KEY, antes);
    } catch {}
    throw new PaseError("escribir");
  }
}
