import { ready, lab, normal } from "./physics.js";
await ready;
for (let n of [1, 5])
  for (let k of [0, 1, 2]) {
    let a = [];
    for (let z = -1.5; z < 1.6; z += 0.25) {
      let { w, pieces, shoot, advance } = lab(n);
      shoot(k, 0, z);
      for (let i = 0; i < 720; i++) advance();
      a.push(pieces.filter((b) => normal(b) < 0).length);
      w.free();
    }
    console.log(n, k, a.join(" "));
  }
