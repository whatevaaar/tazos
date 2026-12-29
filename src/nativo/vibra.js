// El motor nativo de vibración (ADR 0002 y 0009): traduce los mismos pulsos
// del catálogo (duración en ms, ya con la intensidad de Ajustes) a golpes del
// Taptic Engine. Los pares son golpes; los nones, la pausa entre ellos. Si la
// vibración está apagada en el teléfono, iOS los ignora.
//
// golpe(estilo): @capacitor/haptics, impact({ style }).
const ESTILOS = [
  // Hasta cuántos ms, y con qué golpe.
  [13, "LIGHT"],
  [26, "MEDIUM"],
  [Infinity, "HEAVY"],
];
export const estilo = (ms) => ESTILOS.find(([tope]) => ms <= tope)[1];

export function motorNativo(golpe, reloj = globalThis) {
  let turnos = [];
  const stop = () => {
    for (const t of turnos) reloj.clearTimeout(t);
    turnos = [];
  };
  const da = (ms) => {
    try {
      Promise.resolve(golpe(estilo(ms))).catch(() => {});
    } catch {
      // Sin vibración se juega igual.
    }
  };
  return {
    available: true,
    stop,
    play(pulsos) {
      stop();
      let cuando = 0;
      pulsos.forEach((ms, i) => {
        if (i % 2 === 0 && ms > 0) {
          if (cuando) turnos.push(reloj.setTimeout(() => da(ms), cuando));
          else da(ms);
        }
        cuando += ms;
      });
      return true;
    },
  };
}
