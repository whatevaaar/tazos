import { stroke } from "./stroke.js";
import { elige, LABIO } from "./tecnica.js";

export function round(mine, theirs, real = false, first = 0) {
  return {
    real,
    table: mine.flatMap((d, i) => [d, theirs[i]]),
    won: [[], []],
    turn: first,
    first,
    // The first shot of the match is still to come (format.js opened).
    opening: true,
  };
}
export const toss = (rand = Math.random) => (rand() < 0.5 ? 0 : 1);
export function take(m, indices) {
  const captures = m.table.filter((_, i) => indices.includes(i));
  m.won[m.turn].push(...captures);
  m.table = m.table.filter((_, i) => !indices.includes(i));
  if (!captures.length) m.turn = 1 - m.turn;
  m.dry = captures.length ? 0 : (m.dry ?? 0) + 1;
  return captures;
}
// Nobody flips for a while: the leftovers go back into a tower, and a last
// tazo left alone goes home to its owner.
export const DRY = 4;
export const regroup = (m) => m.dry >= DRY && m.table.length > 1;
export const stranded = (m) => m.dry >= DRY + 1 && m.table.length === 1;
const mix = ([a, b], t) => a + (b - a) * t;
// Normal deviate from two uniforms (Box-Muller).
export const gauss = (rand) =>
  Math.sqrt(-2 * Math.log(1 - rand() * 0.999)) * Math.cos(2 * Math.PI * rand());
// The one hand shake of the game, for you and for every rival (ADR 0009): how
// far a throw lands from where it was aimed (standard deviation per axis, in
// tazo radii of the plain one). At medium force the hand decides; the shake
// is mostly the price of throwing hard: base + hard * power ** grow.
export const PULSE = { base: 0.03, hard: 0.3, grow: 5 };
export const wobble = (p) => PULSE.base + PULSE.hard * p ** PULSE.grow;
export function scatter(x, z, p, rand = Math.random) {
  const s = wobble(p);
  return [x + gauss(rand) * s, z + gauss(rand) * s];
}
const loose = { aim: 0.3, power: [0.45, 0.85], tilt: [0.4, 1] };
// Throws from across the circle at the near lip of the top piece,
// then misses like a person would.
// One who knows more than the classic throw (style.tecnicas) reads the table
// first: same hand, same error, another grip. abre: the match's first shot.
export function cpu(table, rand = Math.random, style = loose, abre = false) {
  const { tiro, blanco, mano } = elige(table, style.tecnicas, { abre }),
    { aim, power, tilt } = { ...style, ...mano },
    p = mix(power, rand()),
    [x, z] = scatter(
      blanco.x + gauss(rand) * aim,
      blanco.z - LABIO[tiro] * (blanco.r ?? 1) + gauss(rand) * aim,
      p,
      rand,
    ),
    shot = [x, z, p, Math.PI, mix(tilt, rand())];
  return mano ? [...shot, stroke(shot.at(-1))] : shot;
}
