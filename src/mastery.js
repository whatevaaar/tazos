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
// récord de tiro y lo que se desbloqueó (`m.unlocks`: lo que los
// suscriptores anotaron en cada evento, `{ text, edition }`). Los eventos los
// arma el modo (`mode.progress.ended(m, outcome)`, en
// src/modes/<id>/progress.js). Antes de M6 decidía aquí por `m.canal`.
export function settleProgress(s, m, mode, outcome, now = Date.now()) {
  if (m.duo || m.scored) return;
  m.scored = true;
  const events = mode.progress.ended(m, outcome);
  const sent = events.map((e) => emit(s, { at: now, ...e }));
  m.record = sent.some((e) => e.record);
  m.unlocks = sent.flatMap((e) => e.unlocks ?? []);
}
// Los logros de un modo, en el orden de `quests` (la pantalla los agrupa
// por modo; las maestrías de cada lanzador no son de ningún modo).
export const questsOf = (id) =>
  quests.filter((q) => modes[id]?.progress?.logros.quests.includes(q[0]));
// Suscriptores del bus: cada modo anota la partida en sus logros
// (`progress.logros` en src/modes/<id>/), y después se revisan metas,
// sobres y ediciones. Un modo sin logros no anota nada. Lo desbloqueado se
// anota en el evento (`e.unlocks`): es el aviso de los resultados.
/** @type {(type: "match:end" | "run:complete", hook: string) => () => void} */
const subscribe = (type, hook) =>
  on(type, (s, e) => {
    const l = modes[e.mode]?.progress?.logros;
    if (!l) return;
    l[hook]?.(progress(s).stats, e, s);
    const got = check(s, e.at);
    if (got.length) e.unlocks = [...(e.unlocks ?? []), ...got];
  });
subscribe("match:end", "match");
subscribe("run:complete", "run");
// Cómo se nombra un logro en las novedades (`news`, guardadas): el título, o
// «Acabado · título» si es de una maestría.
const newsOf = ([, title, , , , i]) =>
  i == null ? title : editions[i].material + " · " + title;
// Revisa metas, sobres y ediciones; devuelve lo que se desbloqueó.
function check(s, now = Date.now()) {
  const p = progress(s),
    a = p.stats,
    got = [];
  for (const q of quests) {
    const [key, , , metric, target] = q;
    if (p.earned[key] || !(a[metric] >= target)) continue;
    p.earned[key] = true;
    p.news.push(newsOf(q));
    got.push({ text: newsOf(q), edition: false });
    const count = Object.keys(p.earned).length;
    if ([3, 6, 9, 12, 15, 18, 21].includes(count))
      p.packs.push(count % 6 ? 1 : 3);
  }
  editions.forEach(({ id, k, holo, name }, i) => {
    if (s.bag.some((d) => d.edition === i)) return;
    if (!quests.filter((q) => q[5] === i).every((q) => p.earned[q[0]])) return;
    const piece = { id, k, holo, edition: i, safe: true };
    if (
      !grant(
        s,
        [{ ...piece, got: { how: "mastery", at: now } }],
        "mastery:edition:" + i,
      ).length
    )
      return;
    p.news.push("Maestría · " + name);
    got.push({ text: name, edition: true });
  });
  return got;
}
// La pantalla de Logros como datos (src/ui/logros.js la pinta): una sección
// por modo con logros, en el orden del registro (`logros.label`, sus récords
// `logros.records` y sus metas por `questsOf`), y al final las maestrías,
// una ruta por acabado. `recent`: las novedades que aún no se vieron.
export function logrosView(s, recent = []) {
  const p = progress(s),
    a = p.stats,
    fresh = new Set(recent),
    count = Object.keys(p.earned).length;
  const row = (q) => {
    const [key, title, detail, metric, goal] = q;
    return {
      title,
      detail,
      goal,
      value: Math.min(a[metric] ?? 0, goal),
      earned: !!p.earned[key],
      fresh: fresh.has(newsOf(q)),
    };
  };
  // Lo nuevo primero; luego lo que falta antes que lo cumplido.
  const rows = (list) =>
    list.map(row).sort((x, y) => y.fresh - x.fresh || x.earned - y.earned);
  const tally = (list) => ({
    done: list.filter((r) => r.earned).length,
    total: list.length,
    fresh: list.some((r) => r.fresh),
  });
  const modal = Object.entries(modes)
    .filter(([, m]) => m.progress?.logros?.label)
    .map(([id, m]) => {
      const list = rows(questsOf(id));
      return {
        label: m.progress.logros.label,
        ...tally(list),
        records: (m.progress.logros.records ?? []).map(([key, label]) => ({
          value: a[key] ?? 0,
          label,
        })),
        rows: list,
      };
    });
  const routes = editions.map((e, i) => {
    const list = rows(quests.filter((q) => q[5] === i));
    return {
      edition: i,
      face: { ...e, edition: i },
      material: e.material,
      name: e.name,
      owned: s.bag.some((d) => d.edition === i),
      ...tally(list),
      rows: list,
    };
  });
  const mastery = {
    label: "Maestrías",
    done: routes.reduce((n, r) => n + r.done, 0),
    total: routes.reduce((n, r) => n + r.total, 0),
    fresh: routes.some((r) => r.fresh),
    routes,
  };
  const sections = [...modal, mastery];
  // Cada 3 logros, un sobre: holográfico y metálico se alternan.
  const remaining = 3 - (count % 3);
  return {
    count,
    total: quests.length,
    next:
      count === quests.length
        ? null
        : {
            remaining,
            finish: Math.floor(count / 3) % 2 ? "metálico" : "holográfico",
          },
    packs: p.packs.slice(),
    sections,
    open: Math.max(
      0,
      sections.findIndex((x) => x.fresh),
    ),
  };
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
