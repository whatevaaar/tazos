// Don Quebranto (ADR 0005 §3.4, C1): «Cada tiro tuyo en blanco quiebra uno
// de tus tazos de la mesa, y se lo queda él.»
//
// Cuando el aspirante tira y no voltea nada, cada `every` tiros en blanco
// (1: todos), el tazo suyo más alto de la mesa pasa al montón del
// examinador, como si lo hubiera volteado: cuenta para él y, al liquidar,
// está en lo perdido (result().hands.lost). Sin tazos tuyos en la mesa, no
// pasa nada, y el último tazo de la mesa no se quiebra (la mesa vacía la
// cierra el formato, no la regla).
//
// En dos tiempos. onResolve, antes de que el formato cuente el tiro: el
// tazo cambia de montón y m.positions queda sin él, así que el formato
// decide (cierre anticipado, último tiro, desempate) con el quiebre ya
// contado. Devuelve null: el tiro sigue su curso. onNext, con lo que dijo
// el formato: "rebuild", y el motor arma la mesa sin esa pieza, siga la
// prueba o haya cerrado (si no, el mundo tendría una pieza más que m.table
// y el render leería un tazo que ya no está).
//
// Estado en m.mods.quiebre: `misses` (tiros en blanco desde el último
// quiebre) y `broke` (este tiro quebró uno; solo vive dentro de settle).
export const quiebre = ({ every = 1 } = {}) => ({
  id: "quiebre",
  init(m) {
    (m.mods ??= {}).quiebre = { misses: 0 };
  },
  onResolve(m, { who, n, at, snap }, emit) {
    const st = m.mods.quiebre;
    if (m.examen || who !== 0 || n > 0) return null;
    if (++st.misses < every) return null;
    const pos = at(),
      mine = m.table.flatMap((d, i) => (d.owner === 0 ? [i] : []));
    if (!mine.length || m.table.length < 2) return null;
    st.misses = 0;
    const i = mine.reduce((a, b) => (pos[b].y > pos[a].y ? b : a));
    m.won[1].push(m.table.splice(i, 1)[0]);
    m.positions = snap().filter((_, j) => j !== i);
    st.broke = true;
    emit("quiebre", { i });
    return null;
  },
  onNext(m) {
    const st = m.mods.quiebre;
    if (!st.broke) return null;
    delete st.broke;
    return "rebuild";
  },
  emits: ["quiebre"],
});
