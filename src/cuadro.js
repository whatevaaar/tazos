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

// Lo que se dibujó la última vez, en valores sueltos: si no cambió ninguno, la
// capa se queda como está. Lo más barato de dibujar es lo que no se dibuja.
export function firma() {
  let antes = [];
  return {
    igual(ahora) {
      const si =
        ahora.length === antes.length &&
        ahora.every((v, i) => Object.is(v, antes[i]));
      antes = ahora;
      return si;
    },
    // La capa se borró o la pintó otro: la próxima vez se dibuja.
    olvida: () => (antes = []),
  };
}
