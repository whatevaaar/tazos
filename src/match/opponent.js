// Opponent (ADR 0005 §3.2, fase M7): the one shape of a rival, the
// street's (src/modes/calle/rivals.js) and a show's host (canal.js
// opponent()). The engine throws with `style` (rules.js cpu) and `speak`
// is the one way any of them talks.
//
// {
//   name,                         who throws («Lola», «Pancho»)
//   team?, hosts?, tag?, quote?,  how the mode presents it
//   launcher: { id, k },          its own launcher
//   style: { aim, power: [lo, hi], tilt: [lo, hi], spread? },
//   lines: { start, capture, miss, yours, win, lose, …: [line] },
//   restack?,                     the street's «¿apilamos?» (rivals.js)
// }
// A line is a string, or { real: "…" } for a match where tazos change
// hands (de a devis).
export const LINES = ["start", "capture", "miss", "yours", "win", "lose"];

const pair = (v) =>
  Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);

// What an Opponent is missing, in words; [] when it is complete.
export function problems(o) {
  const out = [];
  if (!o || typeof o !== "object") return ["no es un objeto"];
  if (typeof o.name !== "string" || !o.name) out.push("name");
  if (!Number.isInteger(o.launcher?.id) || !Number.isInteger(o.launcher?.k))
    out.push("launcher");
  if (!Number.isFinite(o.style?.aim)) out.push("style.aim");
  if (!pair(o.style?.power)) out.push("style.power");
  if (!pair(o.style?.tilt)) out.push("style.tilt");
  for (const k of LINES)
    if (!Array.isArray(o.lines?.[k]) || !o.lines[k].length)
      out.push("lines." + k);
  return out;
}

// One line for an event (the start lines when it has none of its own).
// real: a match where tazos change hands; otherwise { real } lines are out.
export function speak(lines, event, rand = Math.random, real = false) {
  const list = (lines[event] ?? lines.start).filter((l) => real || !l.real),
    pick = list[Math.floor(rand() * list.length)];
  return pick.real ?? pick;
}
