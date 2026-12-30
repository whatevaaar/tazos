import { cursed } from "../dungeon.js";
import { inspectCurse } from "./curse.js";
import { artKey } from "../artkeys.js";
import { liquid, advance, drink } from "./aqua.js";
import { cursePrint, finishPrint } from "./discs.js";
const HALF_TURN = 180;
export const lighting =
  (printStyle, artwork, reduce) =>
  (d, disc, reveal = false) =>
    cursed(d.id)
      ? inspectCurse(d.id, disc, artwork, reduce, cursePrint)
      : inspectorLight(
          d,
          disc,
          printStyle(d),
          artwork(artKey({ id: d.id })),
          reduce,
          reveal,
        );
function inspectorLight(d, disc, style, image, reduce, reveal = false) {
  const id = d.id;
  let angle = 0,
    bank = 0;
  // Idle thumbnail work can reuse the printer without changing this copy.
  const bath = d.aqua ? liquid(drink(id)) : null;
  let pitch = 0,
    preview;
  function relight(a, tilt) {
    angle = a;
    pitch = tilt;
    if (style < 2 || d.edition != null) return;
    const slope = Math.sin((a * Math.PI) / HALF_TURN);
    if (bath)
      advance(
        bath,
        drink(id),
        performance.now(),
        slope * 2,
        tilt,
        slope + bank,
      );
    const frame = finishPrint(
      image,
      id,
      style,
      Math.sin((a * Math.PI) / HALF_TURN),
      -Math.sin((tilt * Math.PI) / HALF_TURN),
      bath,
    );
    if (!frame) {
      preview?.canvas.remove();
      preview = null;
      return;
    }
    if (!preview) {
      const canvas = document.createElement("canvas");
      canvas.width = frame.width;
      canvas.height = frame.height;
      canvas.style.cssText =
        "display:block;width:100%;height:100%;border-radius:50%;pointer-events:none";
      canvas.setAttribute("aria-hidden", "true");
      disc.querySelector(".front").prepend(canvas);
      preview = canvas.getContext("2d");
    }
    preview.drawImage(frame, 0, 0);
  }
  if (bath && !reduce.matches) {
    const interval = 33;
    const orientation = (event) => {
      if (Number.isFinite(event.gamma))
        bank = Math.sin((event.gamma * Math.PI) / HALF_TURN);
    };
    if (!reveal) window.addEventListener("deviceorientation", orientation);
    else {
      bath.wave = 0.24;
      bath.velocity[0] = 2;
      bath.velocity[3] = 2;
    }
    let last = 0;
    function refresh(now) {
      if (!disc.isConnected || !preview) {
        window.removeEventListener("deviceorientation", orientation);
        return;
      }
      if (now - last >= interval) {
        relight(angle, pitch);
        last = now;
      }
      requestAnimationFrame(refresh);
    }
    requestAnimationFrame(refresh);
  }
  return relight;
}
