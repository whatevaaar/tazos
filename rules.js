export function round(mine, theirs, real = false) {
  return {
    real,
    table: mine.flatMap((d, i) => [d, theirs[i]]),
    won: [[], []],
    turn: 0,
  };
}
export function take(m, indices) {
  const captures = m.table.filter((_, i) => indices.includes(i));
  m.won[m.turn].push(...captures);
  m.table = m.table.filter((_, i) => !indices.includes(i));
  if (!captures.length) m.turn = 1 - m.turn;
  return captures;
}
export function cpu(table, rand = Math.random) {
  const target = table.reduce((a, b) => (b.y > a.y ? b : a));
  return [
    target.x + (rand() - 0.5) * 1.3,
    target.z + (rand() - 0.35) * 1.3,
    0.42 + rand() * 0.55,
    0,
    0.28 + rand() * 0.65,
  ];
}
