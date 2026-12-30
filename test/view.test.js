// La cámara sobre la mesa (src/render/view.js): encuadra, proyecta y deshace
// la proyección sobre el piso, que es lo que convierte un gesto en un tiro.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createView } from "../src/render/view.js";
import { turn } from "../src/match/camera.js";

const piece = (x, z, y = 0) => ({ translation: () => ({ x, y, z }) });
const rig = (pieces, yaw = 0) => {
  const view = Object.assign(createView(), { W: 390, H: 844, yaw });
  view.fit(pieces);
  return view;
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " ≈ " + b);

test("vista: el centro del encuadre cae siempre en el mismo punto", () => {
  for (const yaw of [0, 0.7, -2]) {
    const view = rig([piece(-2, 1), piece(3, 4)], yaw),
      [x, y] = view.project(turn({ x: view.X, y: 0, z: view.Z }, -yaw));
    close(x, 390 / 2);
    close(y, 844 * 0.45);
  }
});

test("vista: del piso a la pantalla y de vuelta", () => {
  const view = rig([piece(-2, 1), piece(3, 4)]),
    [x, y] = view.project({ x: 1.3, y: 0, z: -0.4 });
  close(view.floorX(x), 1.3);
  close(view.floorZ(y), -0.4);
});

test("vista: una mesa regada se aleja; una sola pieza no se acerca de más", () => {
  const one = rig([piece(0, 0)]).S,
    none = rig([]).S;
  assert.equal(one, none);
  assert.ok(rig([piece(-6, 0), piece(6, 0)]).S < one);
});

test("vista: seguir avanza una parte del camino, sin pasarse", () => {
  const view = rig([piece(0, 0)]),
    { X, Z, S } = view,
    far = [piece(4, 2), piece(12, 6)],
    goal = rig(far);
  view.follow(far, 0);
  assert.deepEqual([view.X, view.Z, view.S], [X, Z, S]);
  view.follow(far, 0.5);
  close(view.X, (X + goal.X) / 2);
  close(view.S, (S + goal.S) / 2);
  view.follow(far, 1);
  close(view.Z, goal.Z);
});
