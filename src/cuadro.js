// El trabajo de cada cuadro (HANDOFF §5, «Rendimiento en iPhone»): qué se
// adelanta, qué se junta y cuánto tiempo del tiro cabe. Con el ahorro de
// batería, iOS da 30 cuadros por segundo: lo que no cabe en uno se nota.

const HZ = 60,
  SEGUNDO = 1000;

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

// Cuántos cuadros de 60 por segundo pasaron desde la vuelta anterior: lo que
// avanza por cuadros (la caída del sobre) dura igual a 30. Un cuadro que llega
// un poco antes también cuenta; un hueco largo no se recupera.
const HOLGURA = 0.2,
  MUCHOS = 6;
export function compas() {
  let antes = null,
    debe = 0;
  return (ahora) => {
    debe += antes == null ? 1 : ((ahora - antes) * HZ) / SEGUNDO;
    antes = ahora;
    const n = Math.floor(debe + HOLGURA);
    debe -= n;
    return Math.min(n, MUCHOS);
  };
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

// Cuánto del cuadro le toca al tiro. Al golpe la mesa se detiene un instante y
// luego va despacio; las dos cosas duran lo mismo a 30 que a 60 cuadros, y lo
// que sobra de la pausa ya corre. Los pasos de la física no cambian: cambia
// cuántos entran en este cuadro.
const LENTO = 0.3,
  PRISA = 3,
  // Un cuadro más largo que esto (s) no se recupera: el tiro no da un salto.
  // Con prisa caben el triple de pasos: recuperar más haría largo también el
  // cuadro siguiente.
  ATRASO = { normal: 0.1, prisa: 0.05 };
// Los tiempos se afinaron a 60 cuadros por segundo, que los redondeaban.
export const enCuadros = (s) => Math.ceil(s * HZ) / HZ;
export function reparte(ms, freeze, slow, prisa) {
  const tope = prisa ? ATRASO.prisa : ATRASO.normal,
    delta = Math.min(tope, Math.max(0, ms / SEGUNDO)),
    pausa = Math.min(freeze, delta),
    sigue = delta - pausa,
    lento = Math.min(slow, sigue);
  return {
    sigue,
    freeze: freeze - pausa,
    slow: slow - lento,
    parado: pausa > 0 && !sigue,
    tiempo: prisa ? sigue * PRISA : lento * LENTO + sigue - lento,
  };
}
