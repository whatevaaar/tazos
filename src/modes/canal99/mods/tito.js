// El Show de Tito (ADR 0005 §3.4, fase M8e): best of three mangas (the
// format, canal.js BOSS) on the review of your Saturday (canal.js plan):
// the first two mangas play the rule of a show you played, the last one
// is Fin de transmisión. The plan comes in with the match (episode:
// createMatch ctx.review) and the match keeps it, so a reload never draws
// again; every rule mod reads the manga's rule from it (canal.js rule).
// He also remarks only on what really happened: your side, twice running,
// and a throw with everything (lines).
//
// Until M8f the mangas live where canal.js kept them, m.canal.tito, last
// in m.canal as start always left it (this init runs right after it).
export const tito = {
  id: "tito",
  init(m, { review = null }) {
    m.canal.tito = {
      manga: 0,
      shots: [0, 0],
      pts: [0, 0],
      mangas: [0, 0],
      plan: review,
    };
  },
  // Your side (canal.js remember: m.canal.sides, gesture), when you score.
  lines(m, event) {
    const c = m.canal,
      s = c.sides;
    if (event !== "yours") return null;
    if (s.length >= 2) {
      const [a, b] = s.slice(-2);
      if (a === b && a)
        return a < 0
          ? "¡Otra vez por la izquierda!"
          : "¡Otra vez por la derecha!";
    }
    if (c.gesture?.p > 0.9) return "¡Uy, con todo! ¿Así se hace?";
    return null;
  },
};
