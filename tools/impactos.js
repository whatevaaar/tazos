import { lab, ready, normal } from "../src/match/physics.js";
await ready;
const stats = {};
for (let i = 0; i < 2160; i++) {
  const type = i % 3,
    n = 1 + 4 * (Math.floor(i / 3) % 2),
    r = [0, 0.3, 0.6, 0.8, 0.95, 1, 1.15, 1.26, 1.4, 2.5][
      Math.floor(i / 6) % 10
    ],
    p = [0.32, 0.65, 1][Math.floor(i / 60) % 3],
    tiltIndex = Math.floor(i / 180) % 3,
    a = [0.42, 0.7, 1.1][tiltIndex],
    angle = (Math.floor(i / 540) * Math.PI) / 2;
  let group = "other";
  if (r >= 2) group = "outside";
  else if (r > 1) group = "graze";
  else if (p >= 0.65 && tiltIndex === 1 && r >= 0.8) group = "clean";
  else if (r <= 0.3 && p === 1) group = "center";
  const s = (stats[group] ??= {
    shots: 0,
    hits: 0,
    flips: 0,
    travel: 0,
    weak: 0,
  });
  const { w, pieces, shoot, advance } = lab(n, [], (e) => {
    if (e === "hit") s.hits++;
  });
  shoot(type, r * Math.sin(angle), r * Math.cos(angle), p, 0, a);
  for (let j = 0; j < 480; j++) advance();
  s.shots++;
  s.flips += pieces.some((b) => normal(b) < -0.8);
  const move = Math.max(
    ...pieces.map((b) => Math.hypot(b.translation().x, b.translation().z)),
  );
  s.weak += move < 0.2;
  s.travel += move;
  w.free();
}
console.table(stats);
