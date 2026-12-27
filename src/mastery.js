import { finish4, roll, rollAs } from "./collection.js";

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
export function settleProgress(s, m, outcome, now = Date.now()) {
  if (m.duo || m.scored) return;
  m.scored = true;
  const p = progress(s),
    a = p.stats;
  const add = (key, n = 1) => (a[key] = (a[key] ?? 0) + n);
  const max = (key, n) => (a[key] = Math.max(a[key] ?? 0, n));
  if (m.canal) {
    if (outcome !== "next" && outcome !== "prize") return;
    add("shows");
    if (outcome === "prize") {
      add("tours");
      if (m.noRetry) add("perfect");
    }
  } else {
    const [mine, theirs] = m.won.map((w) => w.length);
    const i = finish4(s.bag.find((d) => d.uid === s.launcher));
    const q = m.skill;
    m.record = (q?.best ?? 0) > (a.best ?? 0) && outcome !== "quit";
    if (outcome !== "quit") {
      max("best", q?.best ?? 0);
      max("best" + i, q?.best ?? 0);
      max("chain" + i, q?.chain ?? 0);
      add("multi" + i, q?.multi ?? 0);
      add("total" + i, mine);
    }
    if ((m.real ? outcome > 0 : mine > theirs) && outcome !== "quit") {
      add("wins");
      add("wins" + i);
      max("run", add("row"));
      if (!theirs) add("clean");
      if (m.real) add("real");
    } else a.row = 0;
  }
  const before = p.news.length;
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
    s.bag.push({
      id,
      k,
      holo,
      edition: i,
      safe: true,
      uid: s.next++,
      got: { how: "mastery", at: now },
    });
    p.news.push("Maestría · " + name);
  });
  m.unlocks = p.news.slice(before);
}
export function bonusPack(s, now) {
  const kind = progress(s).packs.shift();
  if (!kind) return [];
  const pieces = [roll(), roll(), rollAs(kind === 3 ? 2 : 0, kind === 1)].map(
    (d) => ({ ...d, uid: s.next++, got: { how: "sobre", at: now } }),
  );
  s.bag.push(...pieces);
  return pieces;
}
