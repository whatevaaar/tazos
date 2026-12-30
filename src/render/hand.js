// Where the tazo about to be thrown waits: yours over your thumb, tilted with
// the grip; the rival's on the far side, across the circle.
import { CY, rotateFace, turn } from "../match/camera.js";
import { trajectory } from "../match/stroke.js";
import { DEPTH, RISE } from "./view.js";

// Heights on screen, as a share of the table's, and in the world (units).
const MINE = { at: 0.742, y: 12, out: 7.2 },
  // Low and past the far edge of the circle: never over the tower.
  RIVAL = { at: 0.15, y: 6, out: 3.6 };

export function handSpot({ H, S, X, Z, yaw }, rival, x, stroke = 0) {
  const lift = trajectory(stroke).height;
  return turn(
    rival
      ? {
          x: X,
          y: RIVAL.y,
          z: Z + (RIVAL.out - ((CY - RIVAL.at) * H) / S) / DEPTH,
        }
      : {
          x,
          y: MINE.y + lift,
          z: Z + (((MINE.at - CY) * H) / S + MINE.out + lift * RISE) / DEPTH,
        },
    -yaw,
  );
}
// angle: where it points; tilt: the grip's (none until you touch it).
export function handTurn({ yaw }, angle, tilt) {
  const h = tilt / 2;
  return rotateFace(
    {
      x: -Math.cos(angle) * Math.sin(h),
      y: 0,
      z: -Math.sin(angle) * Math.sin(h),
      w: Math.cos(h),
    },
    -yaw,
  );
}
