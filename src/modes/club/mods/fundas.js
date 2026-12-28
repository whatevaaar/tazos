// El Coleccionista (ADR 0005 §3.4, C1): «Sus tazos raros vienen en funda:
// el primer golpe directo solo rompe la funda.»
//
// Al crear la partida, las piezas del examinador con acabado de rareza
// `from` o más (0 plástico, 1 holográfico, 2 jumbo, 3 metálico) llevan
// `funda`. El primer contacto directo del lanzador en un tiro (el `strike`
// del motor, como los escudos de Canal 99) rompe la funda de esa pieza; si
// además la volteó, no cuenta: vuelve boca arriba, ya sin funda. Vale para
// los dos lados (el examinador también puede romper las suyas).
//
// Estado en m.mods.fundas: `hit` (ya hubo contacto directo en este tiro) y
// `broke` (la pieza cuya funda se rompió en él).
const rarity = (d) => (d.holo ? 1 : d.k === 1 ? 2 : d.k === 2 ? 3 : 0);

export const fundas = ({ from = 1 } = {}) => ({
  id: "fundas",
  init(m) {
    (m.mods ??= {}).fundas = { hit: false, broke: null };
    for (const d of m.table ?? [])
      if (d.owner === 1 && rarity(d) >= from) d.funda = true;
  },
  onContact(m, ev) {
    const st = m.mods.fundas;
    if (ev.event !== "strike" || st.hit) return;
    st.hit = true;
    if (m.table[ev.i]?.funda) st.broke = ev.i;
  },
  onSettle(m, ids, who, emit) {
    const st = m.mods.fundas,
      b = st.broke;
    st.hit = false;
    st.broke = null;
    if (m.examen) {
      const i = m.examen.sello;
      m.examen.sello = null;
      const back = [];
      for (const [j, d] of m.table.entries()) {
        if (!d.funda) continue;
        if (
          i != null &&
          Math.hypot(
            m.positions[i].p.x - m.positions[j].p.x,
            m.positions[i].p.z - m.positions[j].p.z,
          ) < 3.15
        ) {
          delete d.funda;
          if (who === 0 && !ids.includes(j))
            (m.examen.abiertas ??= []).push(d.tid);
          emit("funda", { i: j });
        } else if (ids.includes(j)) back.push(j);
      }
      return { ids: ids.filter((k) => !back.includes(k)), back };
    }
    if (b == null) return null;
    delete m.table[b].funda;
    emit("funda", { i: b });
    if (!ids.includes(b)) return null;
    return { ids: ids.filter((i) => i !== b), back: [b] };
  },
  emits: ["funda"],
});
