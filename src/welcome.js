// Los sobres de bienvenida: una cuenta nueva trae WELCOME sobres, aparte del
// diario (no miran ni mueven `last`). Los pone save.js al crear la cuenta;
// un guardado que ya existía no tiene `welcome` y no los recibe.
//
//   s.welcome = { left, special, designs }
//     left     cuántos quedan por abrir
//     special  ya salió un holográfico, un metálico, un Aqua o un Maldito
//     designs  los diseños que se vieron por primera vez aquí. No cuentan
//              para la invitación del Club ("designs.new", bus.js grant); la
//              lista es para no sumarlos si save.js rehace ese contador
//
// El sobre se compromete al abrirlo: `left` baja en la misma escritura en
// que entran sus tazos. Cerrar el juego a medias no pierde ni repite ninguno.
import { discover, roll, rollAs } from "./collection.js";
import { cursed, packPiece } from "./dungeon.js";
import { grant } from "./progress/bus.js";

export const WELCOME = 3;
const PIECES = 3,
  // Tiradas para dar con un especial antes de poner un metálico.
  TRIES = 200;

export const newcomer = (s) =>
  Object.assign(s, { welcome: { left: WELCOME, special: false, designs: [] } });
export const valid = (w) =>
  !!w && Number.isInteger(w.left) && w.left >= 0 && w.left <= WELCOME;
export const welcomeLeft = (s) => (valid(s?.welcome) ? s.welcome.left : 0);
// Lo que save.js descuenta al rehacer los contadores.
export const welcomed = (s) =>
  Array.isArray(s?.welcome?.designs) ? s.welcome.designs : [];
export const special = (d) => !!d.holo || !!d.aqua || d.k === 2 || cursed(d.id);

// Un especial con las probabilidades de siempre: se tira hasta que salga.
function lucky(rand) {
  for (let i = 0; i < TRIES; i++) {
    const d = packPiece(roll, rand);
    if (special(d)) return d;
  }
  return rollAs(2, false, rand);
}

// Abre uno. El último asegura un especial si no salió ninguno antes; todo lo
// demás es el azar de cualquier sobre. Devuelve [] si ya no quedan.
export function openWelcome(s, now, rand = Math.random) {
  if (!welcomeLeft(s)) return [];
  const w = s.welcome,
    pieces = discover(
      s,
      Array.from({ length: PIECES }, () => packPiece(roll, rand)),
    );
  w.left--;
  if (!w.left && !w.special && !pieces.some(special)) {
    pieces[PIECES - 1] = lucky(rand);
    // Si es el primer Refresco de la cuenta, le toca ser Aqua.
    discover(s, pieces);
  }
  w.special ||= pieces.some(special);
  const before = new Set(s.designs ?? s.bag.map((d) => d.id)),
    first = pieces.map((d) => d.id).filter((id) => !before.has(id));
  w.designs = [...new Set([...welcomed(s), ...first])];
  return grant(
    s,
    pieces.map((d) => ({ ...d, got: { how: "sobre", at: now } })),
    null,
    { counts: false },
  );
}

// ¿Otra pestaña abrió alguno desde que esta cargó? Sin nada guardado, no.
export function staleWelcome(s, store) {
  try {
    return !!store && welcomeLeft(store.read()) !== welcomeLeft(s);
  } catch {
    return false;
  }
}
