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
const loose = { spread: 1.3, power: [0.42, 0.97], tilt: [0.28, 0.93] };
const mix = ([a, b], t) => a + (b - a) * t;
export function cpu(table, rand = Math.random, style = loose) {
  const target = table.reduce((a, b) => (b.y > a.y ? b : a));
  return [
    target.x + (rand() - 0.5) * style.spread,
    target.z + (rand() - 0.35) * style.spread,
    mix(style.power, rand()),
    0,
    mix(style.tilt, rand()),
  ];
}
