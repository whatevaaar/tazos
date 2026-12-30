// How the table is seen: its size on screen and the camera over it. One
// object for the whole game, changed in place: it is read many times a frame.
import { CY, turn } from "../match/camera.js";

// The camera looks down at a slant: how much of the depth and of the height
// of a thing shows.
export const DEPTH = 0.8,
  RISE = 0.6;
// The scale with nothing to frame, over the width and the height; and the
// share of each that the pieces may take, with the air around them (units).
const SCALE = { w: 0.16, h: 0.075 },
  FILL = { w: 0.94, h: 0.44, air: 2.9 };

export function createView() {
  const view = {
    // Canvas units.
    W: 0,
    H: 0,
    // Canvas units per world unit.
    S: 0,
    // The world point at the centre of the board, and the turn of the table.
    X: 0,
    Z: 0,
    yaw: 0,
    // World to screen.
    project(point) {
      const q = turn(point, view.yaw);
      return [
        view.W / 2 + (q.x - view.X) * view.S,
        view.H * CY + ((q.z - view.Z) * DEPTH - q.y * RISE) * view.S,
      ];
    },
    // Screen to the floor, in the camera's frame (the table's yaw apart).
    floorX: (x) => view.X + (x - view.W / 2) / view.S,
    floorZ: (y) => view.Z + (y - view.H * CY) / (DEPTH * view.S),
    // Frames every piece.
    fit(pieces) {
      const { W, H } = view;
      view.X = view.Z = 0;
      view.S = Math.min(W * SCALE.w, H * SCALE.h);
      if (!pieces.length) return;
      const pts = pieces.map((b) => turn(b.translation(), view.yaw)),
        xs = pts.map((q) => q.x),
        zs = pts.map((q) => q.z),
        left = Math.min(...xs),
        right = Math.max(...xs),
        far = Math.min(...zs),
        near = Math.max(...zs);
      view.X = (left + right) / 2;
      view.Z = (far + near) / 2;
      view.S = Math.min(
        view.S,
        (W * FILL.w) / (right - left + FILL.air),
        (H * FILL.h) / (near - far + FILL.air),
      );
    },
    // Moves a share of the way to that framing.
    follow(pieces, share) {
      const { X, Z, S } = view;
      view.fit(pieces);
      view.X = X + (view.X - X) * share;
      view.Z = Z + (view.Z - Z) * share;
      view.S = S + (view.S - S) * share;
    },
  };
  return view;
}
