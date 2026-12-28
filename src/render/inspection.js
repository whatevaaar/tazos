import { liquid, advance, drink } from "./aqua.js";
import { finishPrint } from "./discs.js";
const HALF_TURN = 180;
export function inspectorLight(d, disc, style, image, reduce) {
  const id = d.id;
  let angle = 0;
  // Idle thumbnail work can reuse the printer without changing this copy.
  const bath = d.aqua ? liquid() : null;
  let pitch = 0,
    preview;
  function relight(a, tilt) {
    angle = a;
    pitch = tilt;
    if (style < 2 || d.edition != null) return;
    const slope = Math.sin((a * Math.PI) / HALF_TURN);
    if (bath)
      advance(bath, drink(id), performance.now(), slope * 2, tilt, slope);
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
      canvas.setAttribute("aria-hidden", "true");
      disc.querySelector(".front").prepend(canvas);
      preview = canvas.getContext("2d");
    }
    preview.drawImage(frame, 0, 0);
  }
  if (bath && !reduce.matches) {
    const interval = 33;
    let last = 0;
    function refresh(now) {
      if (!disc.isConnected || !preview) return;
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
