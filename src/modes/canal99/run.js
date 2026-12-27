// La programación de Canal 99 como RunDefinition (ADR 0005 §3.6, M11):
// la misma progresión de siempre, delegando en canal.js. El run es la
// programación al aire (slot.tour); p es el slot (state.progress.canal99)
// y ctx.s el guardado entero, que canal.js necesita para el álbum (grant).
//
// start(p, { s, seed })        → la programación nueva (tune)
// nodes(t)                     → los cinco programas: done, now o next
// encounter(t)                 → { encounter, match, extraMods }: el
//                                programa al aire (episode), con los
//                                comerciales que caben en él
// between(t)                   → el corte comercial que toca ({ offer,
//                                held }) o null (due, offer)
// choose(t, ad)                → el comercial elegido en el corte (tuneIn)
// commit(p, t, { won }, ctx)   → "next" | "retry" | "fail" | "complete":
//                                advance, lose y award, como siempre
// rewards(p)                   → el premio que dejó award, como Grant
// view(p, t, outcome)          → la guía (view.js guide)
import * as tv from "./canal.js";
import { encounters, episode, commercials } from "./encounters.js";
import { guide } from "./view.js";

export const run = {
  start: (p, { s, seed }) => tv.tune(s, seed),
  nodes: (t) =>
    t.eps.map((id, i) => ({
      id,
      state: i < t.at ? "done" : i === t.at ? "now" : "next",
    })),
  encounter(t) {
    const ep = t.eps[t.at];
    return {
      encounter: encounters[ep],
      match: episode(t),
      extraMods: commercials(ep),
    };
  },
  between: (t) =>
    tv.due(t)
      ? { kind: "break", offer: tv.offer(t), held: t.ad ?? null }
      : null,
  choose: (t, ad = null) => tv.tuneIn(t, ad),
  commit(p, t, { won }, { s, now = Date.now(), r = Math.random } = {}) {
    if (!won) return tv.lose(s) === "rematch" ? "retry" : "fail";
    if (tv.advance(s)) return "next";
    tv.award(s, now, r);
    return "complete";
  },
  rewards: (p) =>
    p.prize
      ? [
          {
            kind: "tazo",
            uid: p.prize.uid,
            how: "canal",
            key: "canal99:tour:" + p.prize.tour,
          },
        ]
      : [],
  view: (p, t) => ({ guide: t ? guide(t) : [] }),
};
