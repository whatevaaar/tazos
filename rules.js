export function round(mine, theirs, real = false, first = 0) {
  return {
    real,
    table: mine.flatMap((d, i) => [d, theirs[i]]),
    won: [[], []],
    turn: first,
    first,
  };
}
export const toss = (rand = Math.random) => (rand() < 0.5 ? 0 : 1);
export function take(m, indices) {
  const captures = m.table.filter((_, i) => indices.includes(i));
  m.won[m.turn].push(...captures);
  m.table = m.table.filter((_, i) => !indices.includes(i));
  if (!captures.length) m.turn = 1 - m.turn;
  return captures;
}
const mix = ([a, b], t) => a + (b - a) * t;
// Normal deviate from two uniforms (Box-Muller).
const gauss = (rand) =>
  Math.sqrt(-2 * Math.log(1 - rand() * 0.999)) * Math.cos(2 * Math.PI * rand());
// Execution error grows with power: a hard throw is a gamble.
export const wobble = (p) => 0.09 + 0.42 * p ** 3;
export function scatter(x, z, p, rand = Math.random) {
  const s = wobble(p);
  return [x + gauss(rand) * s, z + gauss(rand) * s];
}
const loose = { aim: 0.3, power: [0.45, 0.85], tilt: [0.4, 1] };
// Throws from across the circle at the near lip of the top piece,
// then misses like a person would.
export function cpu(table, rand = Math.random, style = loose) {
  const target = table.reduce((a, b) => (b.y > a.y ? b : a)),
    lip = -0.86 * (target.r ?? 1),
    p = mix(style.power, rand()),
    [x, z] = scatter(
      target.x + gauss(rand) * style.aim,
      target.z + lip + gauss(rand) * style.aim,
      p,
      rand,
    );
  return [x, z, p, Math.PI, mix(style.tilt, rand())];
}
