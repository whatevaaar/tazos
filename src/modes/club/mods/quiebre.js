// Don Quebranto (ADR 0005 §3.4, C1): «Cada tiro tuyo en blanco quiebra uno
// de tus tazos de la mesa, y se lo queda él.»
//
// Cuando el aspirante tira y no voltea nada, cada `every` tiros en blanco
// (1: todos), el tazo suyo más alto de la mesa pasa al montón del
// examinador, como si lo hubiera volteado: cuenta para él y, al liquidar,
// está en lo perdido (result().hands.lost). Corre después de que el
// formato contó el tiro (onNext): si la mesa sigue, el motor la arma de
// nuevo sin esa pieza ("rebuild"); si la prueba cerró, solo cambia de
// montón. Sin tazos tuyos en la mesa, no pasa nada, y el último tazo de la
// mesa no se quiebra (la mesa vacía la cierra el formato, no la regla).
//
// Estado en m.mods.quiebre: `misses` (tiros en blanco desde el último
// quiebre).
export const quiebre = ({ every = 1 } = {}) => ({
  id: "quiebre",
  init(m) {
    (m.mods ??= {}).quiebre = { misses: 0 };
  },
  onNext(m, next, { who, n, at, snap }, emit) {
    const st = m.mods.quiebre;
    if (who !== 0 || n > 0) return null;
    if (++st.misses < every) return null;
    const pos = at(),
      mine = m.table.flatMap((d, i) => (d.owner === 0 ? [i] : []));
    if (!mine.length || m.table.length < 2) return null;
    st.misses = 0;
    const i = mine.reduce((a, b) => (pos[b].y > pos[a].y ? b : a));
    m.won[1].push(m.table.splice(i, 1)[0]);
    emit("quiebre", { i });
    if (next !== "go") return null;
    m.positions = snap().filter((_, j) => j !== i);
    return "rebuild";
  },
  emits: ["quiebre"],
});
