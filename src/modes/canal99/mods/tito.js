// El Show de Tito (ADR 0005 §3.4, fases M8e, M8f): best of three mangas
// (the format, canal.js BOSS, counts them in m.fmt.series) on the review of
// your Saturday (canal.js plan): the first two mangas play the rule of a
// show you played, the last one is Fin de transmisión. The plan comes in
// with the match (episode: createMatch ctx.review) and the match keeps it,
// so a reload never draws again; every rule mod reads the manga's rule from
// it (canal.js rule). He also hears your throw as you meant it, and remarks
// only on what really happened: your side, twice running, and a throw with
// everything (lines).
//
// State in m.mods.tito: `plan`, and `sides` and `gesture` (canal.js
// remember).
import { remember } from "../canal.js";

export const tito = {
  id: "tito",
  init(m, { review = null }) {
    m.mods.tito = { plan: review, sides: [], gesture: null };
  },
  // Your throw as you meant it (after Rebobín's tape: onAim).
  onThrow(m, who, intent) {
    if (who !== 0 || !intent) return;
    remember(
      m,
      intent.x,
      intent.z,
      intent.p,
      intent.angle ?? 0,
      intent.tilt,
      intent.yaw ?? 0,
      intent.side ?? 0,
    );
  },
  lines(m, event) {
    const { sides: s, gesture } = m.mods.tito;
    if (event !== "yours") return null;
    if (s.length >= 2) {
      const [a, b] = s.slice(-2);
      if (a === b && a)
        return a < 0
          ? "¡Otra vez por la izquierda!"
          : "¡Otra vez por la derecha!";
    }
    if (gesture?.p > 0.9) return "¡Uy, con todo! ¿Así se hace?";
    return null;
  },
};
