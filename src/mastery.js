import { roll, rollAs } from "./collection.js";
import { modes } from "./modes/index.js";
import { emit, grant, on } from "./progress/bus.js";

// Stable keys in saves. The art index is independent of the character ID.
export const editions = [
  { id: 0, k: 0, name: "Yeti Primordial", material: "Plástico" },
  {
    id: 1,
    k: 0,
    holo: true,
    name: "Chupacabra Cósmico",
    material: "Holográfico",
  },
  { id: 9, k: 1, name: "Medusa, Reina de Piedra", material: "Jumbo" },
  { id: 48, k: 2, name: "Pancho 2099", material: "Metálico" },
];
export const quests = [
  ["first", "Buen comienzo", "Gana una partida", "wins", 1],
  ["triple", "Triplete", "Voltea tres de un tiro", "best", 3],
  ["five", "Manita", "Voltea cinco de un tiro", "best", 5],
  ["clean", "Ni las manos metió", "Gana sin conceder volteos", "clean", 1],
  ["real", "De a devis", "Gana tres partidas con apuesta", "real", 3],
  ["run", "Enrachado", "Gana tres partidas seguidas", "run", 3],
  ["show", "En el aire", "Gana un programa de Canal 99", "shows", 1],
  ["final", "Hasta el cierre", "Completa Canal 99", "tours", 1],
  ["perfect", "Sin revancha", "Completa Canal 99 sin perder", "perfect", 1],
  ...editions.flatMap((_, i) => [
    ["win" + i, "Debut", "Gana con tu lanzador", "wins" + i, 1, i],
    ["total" + i, "Constancia", "Acumula 20 volteos", "total" + i, 20, i],
    [
      "skill" + i,
      ["Pulso firme", "Destello", "Avalancha", "Demolición"][i],
      [
        "Encadena 3 tiros con volteos",
        "Gana 3 veces",
        "Haz 4 tiros de dos o más",
        "Voltea 3 de un tiro",
      ][i],
      ["chain", "wins", "multi", "best"][i] + i,
      [3, 3, 4, 3][i],
      i,
    ],
  ]),
];
export function progress(s) {
  return (s.mastery ??= { stats: {}, earned: {}, packs: [], news: [] });
}
export function recordShot(m, n) {
  const a = (m.skill ??= { best: 0, chain: 0, row: 0, multi: 0 });
  a.best = Math.max(n, a.best);
  a.row = n ? a.row + 1 : 0;
  a.chain = Math.max(a.chain, a.row);
  if (n >= 2) a.multi++;
}
// La partida terminó: sus eventos van al bus una sola vez (ADR 0005, §3.9).
// La reta local no cuenta. Deja en `m` lo que muestran los resultados: el
// récord de tiro y lo que se desbloqueó. Los eventos los arma el modo
// (`mode.progress.ended(m, outcome)`, en src/modes/<id>/progress.js).
// Antes de M6 decidía aquí por `m.canal`.
export function settleProgress(s, m, mode, outcome, now = Date.now()) {
  if (m.duo || m.scored) return;
  m.scored = true;
  const p = progress(s),
    before = p.news.length,
    events = mode.progress.ended(m, outcome);
  const sent = events.map((e) => emit(s, { at: now, ...e }));
  m.record = sent.some((e) => e.record);
  m.unlocks = p.news.slice(before);
}
// Los logros de un modo, en el orden de `quests` (la pantalla los agrupa
// por modo; las maestrías de cada lanzador no son de ningún modo).
export const questsOf = (id) =>
  quests.filter((q) => modes[id]?.progress?.logros.quests.includes(q[0]));
// Suscriptores del bus: cada modo anota la partida en sus logros
// (`progress.logros` en src/modes/<id>/), y después se revisan metas,
// sobres y ediciones. Un modo sin logros no anota nada.
const subscribe = (type, hook) =>
  on(type, (s, e) => {
    const l = modes[e.mode]?.progress?.logros;
    if (!l) return;
    l[hook]?.(progress(s).stats, e, s);
    check(s, e.at);
  });
subscribe("match:end", "match");
subscribe("run:complete", "run");
function check(s, now = Date.now()) {
  const p = progress(s),
    a = p.stats;
  for (const [key, title, , metric, target, i] of quests) {
    if (p.earned[key] || !(a[metric] >= target)) continue;
    p.earned[key] = true;
    p.news.push(i == null ? title : editions[i].material + " · " + title);
    const count = Object.keys(p.earned).length;
    if ([3, 6, 9, 12, 15, 18, 21].includes(count))
      p.packs.push(count % 6 ? 1 : 3);
  }
  editions.forEach(({ id, k, holo, name }, i) => {
    if (s.bag.some((d) => d.edition === i)) return;
    if (!quests.filter((q) => q[5] === i).every((q) => p.earned[q[0]])) return;
    const got = { how: "mastery", at: now },
      piece = { id, k, holo, edition: i, safe: true, got };
    if (grant(s, [piece], "mastery:edition:" + i).length)
      p.news.push("Maestría · " + name);
  });
}
export function bonusPack(s, now) {
  const kind = progress(s).packs.shift();
  if (!kind) return [];
  const pieces = [roll(), roll(), rollAs(kind === 3 ? 2 : 0, kind === 1)];
  return grant(
    s,
    pieces.map((d) => ({ ...d, got: { how: "sobre", at: now } })),
  );
}
