// Las vistas de la calle (ADR 0005, §3.8): datos puros para las pantallas de
// src/ui/screens.js. Sin DOM ni state: se prueban en Node.
import { names } from "../../collection.js";
import { resultCue } from "../../fx/haptic-patterns.js";
import { REPEAT } from "../../match/format.js";
import { line } from "./rivals.js";

// La tarjeta de la calle (UX-4, decisión del PO): la regla, cómo se gana
// y, de a devis, lo que está en juego.
export const house = (real) => ({
  rule: "Tres chapas por lado. " + REPEAT,
  how: "Gana quien se lleve más." + (real ? "<br>En juego: tus 3 chapas." : ""),
});

// El fin de una partida de calle (antes results() en game.js). Un titular con
// un solo sentido: la colección de a devis, la cuenta de a mentís.
//
// m       la partida (won, real, duo, quit, rival, stranded, record, skill;
//         lo desbloqueado, m.unlocks, lo avisa la pantalla común)
// r       lo que liquidó collection.finish: gained, lost, recovered, safe
// owned   los ids que tenías antes de liquidar (lo nuevo se señala)
// ctx     who: los dos nombres ([«Tú», rival] o los de la reta), foe: el
//         nombre del rival, finishName(d), rand (la frase del rival)
//
// Acciones: "again" (revancha u otra) y "home".
// Por qué: quién volteó más. De a devis manda la colección: lo que le quitaste
// contra lo que te quitó (lo tuyo que recuperas no cuenta).
function porque(m, r, [uno, otro], foe) {
  const [a, b] = m.won.map((w) => w.length),
    g = r.gained.length,
    l = r.lost.length;
  if (m.quit)
    return l
      ? "Dejaste la partida: " + foe + " se queda con lo que apostaste."
      : "Dejaste la partida a medias.";
  if (m.real)
    return g || l
      ? "Le ganaste " + g + " a " + foe + " y te ganó " + l + "."
      : "Nadie perdió chapas.";
  if (a === b) return "Cada quien volteó " + a + ".";
  if (m.duo) return uno + " volteó " + a + " y " + otro + ", " + b + ".";
  return "Volteaste " + a + " y " + otro + ", " + b + ".";
}

export function matchEnd(m, r, owned, ctx) {
  const { who, foe, finishName, rand = Math.random } = ctx,
    [a, b] = m.won.map((w) => w.length),
    net = r.gained.length - r.lost.length,
    items = (list, note = () => "") =>
      list.map((d) => ({ tazo: d, note: note(d) }));
  // El tazo que vale la pena ver: primero uno nuevo.
  const star = m.real
    ? (r.gained.find((d) => !owned.has(d.id)) ?? r.gained[0])
    : a > b
      ? m.won[0][0]
      : m.duo && b > a
        ? m.won[1][0]
        : null;
  const lead = m.real ? -net : b - a,
    // Se pide siempre, se diga o no (la frase gasta su azar igual que antes).
    said = line(m.rival ?? "lola", lead > 0 ? "win" : "lose", rand, m.real);
  return {
    title: m.quit
      ? "Abandonaste"
      : m.real
        ? net > 0
          ? "Ganaste"
          : net < 0
            ? "Perdiste"
            : "Tablas"
        : a === b
          ? "Empate"
          : a > b
            ? m.duo
              ? "Ganó " + who[0]
              : "Ganaste"
            : "Ganó " + who[1],
    why: porque(m, r, who, foe),
    star: star && {
      tazo: star,
      name: names[star.id],
      note: m.real
        ? (owned.has(star.id) ? "" : "¡Nueva! · ") +
          finishName(star) +
          " · ahora es tuya"
        : m.duo
          ? "Reta · nadie se lleva nada"
          : "De a mentís · no cambia de dueño",
    },
    badges: [m.record && { text: "¡Récord! " + m.skill.best + " de un tiro" }],
    note: m.real
      ? { text: (net > 0 ? "+" : "") + net + " en tu colección" }
      : !star && {
          text: (m.duo ? "Reta" : "De a mentís") + " · no cambian de dueño",
        },
    haul: m.real
      ? [
          {
            label: "Te llevas",
            items: items(r.gained, (d) => (owned.has(d.id) ? "" : "¡Nueva!")),
            tone: "won",
          },
          { label: "Se llevó " + foe, items: items(r.lost), tone: "lost" },
          { label: "Recuperaste", items: items(r.recovered), tone: "" },
          { label: "Regresan a salvo", items: items(r.safe), tone: "" },
        ]
      : [
          {
            label: m.duo ? "Volteó " + who[0] : "Volteaste",
            items: items(m.won[0]),
            tone: "won",
          },
          {
            label: "Volteó " + who[1],
            items: items(m.won[1]),
            tone: m.duo ? "won" : "lost",
          },
        ],
    lines: [
      m.stranded && {
        cls: "quote",
        text: "Nadie volteó a " + m.stranded + ": regresó a su dueño",
      },
      lead && !m.duo && { cls: "quote", text: foe + ": “" + said + "”" },
    ],
    actions: [
      [m.real ? "Revancha" : "Otra", "again", "gold"],
      ["Menú principal", "home"],
    ],
    cue: m.quit ? "defeat" : resultCue(lead, m.duo),
  };
}
