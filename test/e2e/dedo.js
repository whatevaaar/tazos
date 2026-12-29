// Un dedo por CDP con reloj propio: cada evento va 10 ms después del anterior,
// tarde lo que tarde la máquina. Soltar tras una pausa no es un tiro
// (gesture.js, slip), así que en un runner lento el tiro se perdería.
// touch(type, x, y, at): `at` (segundos desde 1970) fija la hora de ese evento.
const PASO = 0.01;
export const dedo = (session) => {
  let clock = 0;
  return (type, x, y, at) => {
    clock = at ?? (type === "touchStart" ? Date.now() / 1000 : clock + PASO);
    return session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      timestamp: clock,
    });
  };
};
