import { ready, lab, normal } from "./physics.js";
await ready;
for (let k = 0; k < 3; k++)
  for (let p of [0.45, 0.95]) {
    let results = [];
    for (let x of [0, 0.6, 1])
      for (let z of [-0.6, -0.3, 0, 0.3, 0.6]) {
        const { shoot, advance, w, pieces } = lab(5, [1, 0, 2, 0, 0]);
        shoot(k, x, z, p, 0, 0.54);
        for (let i = 0; i < 450; i++) advance();
        results.push(pieces.filter((b) => normal(b) < 0).length);
        w.free();
      }
    console.log(k, p, results.join(""));
  }
