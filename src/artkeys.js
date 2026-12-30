// Llaves de arte (M3 · F5 del ADR 0005).
//
// Una llave nombra una cara pintada: qué arte (personaje o edición de
// maestría), si es holográfica, qué marca de Canal 99 lleva encima y qué
// toma. Hasta F5 era un entero empaquetado (80 + edición, +100 holo, +1000
// por marca, +10000 toma B) que chocaba sin avisar a partir del id 80. Ahora
// es un texto con un campo por parte, sin aritmética:
//
//   c7            personaje 7
//   e2            edición de maestría 2 (la hoja editions.webp)
//   c7+holo+m4@b  personaje 7, holográfico, marca 4, toma B
//
// Solo vive en memoria (cachés de imágenes y texturas por llave); el guardado
// guarda tazos, no llaves. Una variante nueva (otra toma, como la de Eclipse
// del Club, o una marca) se agrega a TAKES o a MARKS, sin tocar el formato.

// Tomas de una cara: "a" la normal; "b" la segunda imagen del acabado de dos
// tomas (lenticular de Canal 99 y, después, Eclipse del Club).
export const TAKES = ["a", "b"];
// Marcas de Canal 99 (canal.js): 1 escudo, 2 blanco del Profesor, 3–4 torres
// de Mugre y Pelusa, 5 escudo ya roto (fase 65). 0 es sin marca.
export const MARKS = 6;

const whole = (v) => Number.isSafeInteger(v) && v >= 0;
function fail(field, value, where = "artKey") {
  throw new RangeError(
    `${where}: valor inválido para ${field}: ${JSON.stringify(value) ?? String(value)}`,
  );
}

/**
 * @param {{ id?: number | null, edition?: number | null, holo?: boolean,
 *   aqua?: boolean, mark?: number, take?: string }} [parts]
 */
export function artKey({
  id,
  edition = null,
  holo = false,
  aqua = false,
  mark = 0,
  take = "a",
} = {}) {
  if (edition == null) {
    if (!whole(id)) fail("id", id);
  } else if (!whole(edition)) fail("edition", edition);
  if (typeof holo !== "boolean") fail("holo", holo);
  if (!Number.isInteger(mark) || mark < 0 || mark >= MARKS) fail("mark", mark);
  if (!TAKES.includes(take)) fail("take", take);
  return (
    (edition == null ? "c" + id : "e" + edition) +
    (aqua ? "+aqua" : holo ? "+holo" : "") +
    (mark ? "+m" + mark : "") +
    (take === "a" ? "" : "@" + take)
  );
}

// Se lee en cada cuadro: una sola vez por llave, congelada.
const parsed = new Map();
const FORMAT = /^([ce])(\d+)(\+holo|\+aqua)?(?:\+m(\d+))?(?:@([a-z]+))?$/;
export function parseArtKey(key) {
  const known = parsed.get(key);
  if (known) return known;
  const m = typeof key === "string" && key.match(FORMAT);
  if (!m) fail("llave", key, "parseArtKey");
  const n = Number(m[2]),
    fields = {
      id: m[1] === "c" ? n : null,
      edition: m[1] === "e" ? n : null,
      holo: m[3] === "+holo",
      ...(m[3] === "+aqua" ? { aqua: true } : {}),
      mark: m[4] ? Number(m[4]) : 0,
      take: m[5] ?? "a",
    };
  // Una sola forma por cara, en rango: "c07", "+m0", "@a" o "+m9" no son
  // llaves.
  let again;
  try {
    again = artKey(fields);
  } catch (e) {
    fail("llave", key + " (" + e.message + ")", "parseArtKey");
  }
  if (again !== key) fail("llave", key, "parseArtKey");
  const v = Object.freeze(fields);
  parsed.set(key, v);
  return v;
}

// La misma cara con otros campos: sin holo, toma B…
export const variant = (key, changes) =>
  artKey({ ...parseArtKey(key), ...changes });

// La marca que pinta un tazo en la mesa (canal.js pone los campos).
export const badge = (d) =>
  d.shield ? 1 : d.mark ? 2 : d.tower != null ? 3 + d.tower : d.cracked ? 5 : 0;

// La cara de un tazo. Solo para pintar: guardado, familia y reverso siguen
// con el personaje original (`d.id`).
export const tazoArt = (d) =>
  artKey({
    id: d.id,
    edition: d.edition,
    holo: !!d.holo,
    aqua: !!d.aqua,
    mark: badge(d),
  });

// Índice en el atlas de máscaras (masks.js) o null: las ediciones traen su
// propio arte y no tienen máscara.
export const maskId = (key) => parseArtKey(key).id;
