// Prototipo de Cero. Las distancias usan las unidades de la mesa.
// Se evalúa la posición en reposo, antes de devolver piezas al círculo.
export function abrirVacio(table, radioMesa, rondas = 6) {
  if (
    ![0, 1].every((side) => table.some((d) => d.owner === side)) ||
    table.some((d) => ![0, 1].includes(d.owner)) ||
    !Number.isFinite(radioMesa) ||
    radioMesa <= 0 ||
    !Number.isSafeInteger(rondas) ||
    rondas < 1
  )
    throw new RangeError("Mesa inválida");
  return {
    table: table.slice(),
    radioMesa,
    rondas,
    tiros: 0,
    radio: radioMesa * 0.15,
    turn: 0,
    done: false,
    winner: null,
  };
}

// Cada pareja de tiros comparte radio. En el último cierre se conserva
// el orden radial de caída para que no desaparezcan todos de golpe.
export function resolverVacio(state, snap) {
  if (state.done) throw new Error("Prueba cerrada");
  if (snap.length !== state.table.length)
    throw new RangeError("Faltan posiciones");
  const distancias = Array.from(snap, (d) => {
    const { x, z } = d?.p ?? {};
    if (!Number.isFinite(x) || !Number.isFinite(z))
      throw new RangeError("Posición inválida");
    return Math.hypot(x, z);
  });
  const tiros = state.tiros + 1;
  const limite =
    state.radioMesa * (0.15 + (0.85 * Math.floor(tiros / 2)) / state.rondas);
  const caidas = new Set();
  const vivos = [0, 0];
  state.table.forEach((d, i) => {
    if (distancias[i] <= state.radio) caidas.add(i);
    else vivos[d.owner]++;
  });
  let radio = state.radio;
  if (tiros % 2 === 0 && vivos.every(Boolean)) {
    const orden = distancias
      .map((_, i) => i)
      .filter((i) => !caidas.has(i))
      .sort((a, b) => distancias[a] - distancias[b]);
    for (const i of orden) {
      const r = distancias[i];
      if (
        r > radio &&
        (!vivos.every(Boolean) || (r > limite && tiros < 2 * state.rondas))
      )
        break;
      radio = r;
      caidas.add(i);
      vivos[state.table[i].owner]--;
    }
    if (vivos.every(Boolean)) radio = limite;
  }
  const done = !vivos.every(Boolean);
  const winner = !done || !vivos.some(Boolean) ? null : vivos[0] ? 0 : 1;
  const queda = (_, i) => !caidas.has(i);
  return {
    ...state,
    tiros,
    radio,
    done,
    winner,
    turn: done ? null : 1 - state.turn,
    table: state.table.filter(queda),
    positions: snap.filter(queda),
    fallen: [...caidas],
  };
}
