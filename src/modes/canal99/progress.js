// Lo que un programa de Canal 99 cuenta para el progreso (ADR 0005, §3.9,
// M6): los eventos que avisa al bus y cómo los anotan los logros.

// El programa terminó con `outcome` (src/modes/canal99/canal.js: "next" o
// "prize" al ganarlo, "rematch" u "off" al perderlo o rendirse). Ganar el
// programa es una ronda ganada, y cada manga de Tito que ganaste, otra
// (aunque el programa se pierda). El premio cierra la programación.
/** @import { ProgressEvent } from "../../contratos.d.ts" */
/** @returns {ProgressEvent[]} */
export function ended(m, outcome) {
  const won = outcome === "next" || outcome === "prize",
    /** @type {ProgressEvent[]} */
    out = [
      {
        type: "match:end",
        mode: "canal99",
        won,
        rounds: m.fmt?.series?.mangas?.[0] ?? 0,
      },
    ];
  if (outcome === "prize")
    out.push({
      type: "run:complete",
      mode: "canal99",
      run: { flawless: !!m.noRetry },
    });
  return out;
}

// Los logros de esta sección (src/mastery.js, `quests`), su nombre y sus
// récords en la pantalla de Logros (`label`, `records`): programas
// ganados, programaciones completas y sin revancha.
export const logros = {
  label: "Canal 99",
  records: [
    ["shows", "Programas"],
    ["tours", "Programaciones"],
    ["perfect", "Sin revancha"],
  ],
  quests: ["show", "final", "perfect"],
  match(a, e) {
    if (e.won) a.shows = (a.shows ?? 0) + 1;
  },
  run(a, e) {
    a.tours = (a.tours ?? 0) + 1;
    if (e.run.flawless) a.perfect = (a.perfect ?? 0) + 1;
  },
};
