// Lo que el jugador elige en Ajustes, como operaciones con nombre sobre el
// guardado (ADR 0013, «Dueño del estado»): la pantalla dice qué pasó y aquí
// se sabe en qué campo y con qué forma queda. Puras: cambian `s` y nada más.
// Quien llama guarda (`save()`) y avisa al audio o a la vibración.
import { preferences } from "../fx/haptic-patterns.js";

// El sonido, sí o no. Se guarda al revés (`quiet`): sin el campo, suena.
export function eligeSonido(s, suena) {
  s.quiet = !suena;
}

// La vibración: `{ level, ui }`, completada y corregida (ADR 0002). Devuelve
// lo que quedó guardado, para configurar el servicio.
export function eligeVibracion(s, valor) {
  s.haptics = preferences(valor);
  return s.haptics;
}
