// El trabajo de cada cuadro (HANDOFF §5, «Rendimiento en iPhone»): qué se
// adelanta, qué se junta y cuánto tiempo del tiro cabe. Con el ahorro de
// batería, iOS da 30 cuadros por segundo: lo que no cabe en uno se nota.

// El mundo del próximo tiro se asienta de a poco (engine.prepare): estos
// pasos por turno del hilo, a partir de este rato (ms) tras quedar la mesa.
const PARTE = { pasos: 8, espera: 60 };
let turno;
export function adelanta(prepare) {
  clearTimeout(turno);
  const sigue = () => {
    if (!prepare(PARTE.pasos)) turno = setTimeout(sigue, 0);
  };
  turno = setTimeout(sigue, PARTE.espera);
}
