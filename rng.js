// Azar con semilla (mulberry32): la única copia del repo. El cursor vive en
// `box.s`, un objeto que se puede guardar con la partida, así que una recarga
// repite los mismos sorteos (Canal 99 lo guarda en match.canal.box).
export function draw(box) {
  box.s = (box.s + 0x6d2b79f5) | 0;
  let t = box.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// Un generador () => [0, 1) que avanza el cursor de `box`.
export const stream = (box) => () => draw(box);
// Lo mismo desde una semilla suelta, con su propio cursor.
export const seeded = (seed) => stream({ s: seed });
