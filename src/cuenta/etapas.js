// En qué etapa va una cuenta y qué le toca ver en el inicio. Todo se deduce
// de lo que el guardado ya trae: nada se anota ni se migra para esto. Puro;
// lo pinta src/ui/home.js.
import { cursed } from "../dungeon.js";
import { exclusive, STARTER } from "../collection.js";
import { WELCOME, welcomeLeft } from "../welcome.js";

/** @import { Save, Tazo } from "../contratos.d.ts" */

// Lo que llegó sin jugar: la colección inicial, los sobres y el regalo.
const SIN_JUGAR = new Set(["inicial", "sobre", "regalo-aqua"]);

// ¿Hay rastro de una partida, además de Calentar? Una a medias, un programa
// de Canal 99 sintonizado, un intento del Club, una reta, estadísticas de
// maestrías, una chapa que te ganó un rival, o una tuya que no sea de las
// iniciales, de un sobre ni del regalo (las de antes de la procedencia no
// traen `got`).
/** @param {Partial<Save>} s */
export function jugo(s) {
  return (
    !!s.active ||
    !!s.duo ||
    Object.values(s.progress ?? {}).some(
      (p) =>
        p?.tour || p?.parked || p?.tours || p?.wins || p?.aired || p?.attempts,
    ) ||
    Object.keys(s.mastery?.stats ?? {}).length > 0 ||
    Object.values(s.rivals ?? {}).some((r) =>
      r?.bag?.some((d) => d.from === "you"),
    ) ||
    (s.bag ?? []).some((d) => !SIN_JUGAR.has(d.got?.how))
  );
}

// Primer arranque: nunca ha tirado. `warmed` lo pone Calentar al entrar y
// `coach` cuenta los tiros buenos de cualquier modo. Un guardado de antes de
// que existiera `warmed` no es nuevo si trae cualquier rastro de juego.
/** @param {Partial<Save>} s */
export const novato = (s) => !s.warmed && !s.coach && !jugo(s);

// ¿Ya abrió algún sobre? El diario deja `last`; los de bienvenida bajan.
/** @param {Partial<Save>} s */
const abrioSobre = (s) =>
  Number.isFinite(s.last) || (!!s.welcome && welcomeLeft(s) < WELCOME);

// Lo que muestra el inicio y qué va en dorado, una sola cosa por visita:
//
//   lead     "aprende" (nunca ha tirado), "sigue" (hay una campaña a medias)
//            o "jugar"
//   avisos   lo que pide verse antes (una carta sin abrir): arriba, sin oro
//   sigue    la entrada dorada cuando lead es "sigue", o null
//   resto    las demás tarjetas
//   logros   ya jugó: hay algo que contar ahí
//   regalo   ya jugó o ya abrió un sobre: sabe qué es una chapa
//
// `entradas` son las de src/ui/home.js, en el orden de los modos.
export function inicio(s, entradas) {
  const nuevo = novato(s),
    vistas = entradas.filter((e) => e?.card && !(nuevo && e.espera)),
    prioridad = (e) => e.card.priority ?? 0,
    avisos = vistas
      .filter((e) => prioridad(e) > 0)
      .sort((a, b) => prioridad(b) - prioridad(a)),
    demas = vistas.filter((e) => prioridad(e) <= 0),
    sigue = (!nuevo && demas.find((e) => e.ongoing)) || null,
    jugado = jugo(s);
  return {
    lead: nuevo ? "aprende" : sigue ? "sigue" : "jugar",
    avisos,
    sigue,
    resto: demas
      .filter((e) => e !== sigue)
      .sort((a, b) => Number(!!b.ongoing) - Number(!!a.ongoing)),
    logros: jugado || Object.keys(s.mastery?.earned ?? {}).length > 0,
    regalo: jugado || abrioSobre(s),
  };
}

// Qué tan especial es una chapa, de más a menos.
const ESPECIAL = [
  (d) => d.edition != null,
  (d) => exclusive(d.id),
  (d) => cursed(d.id),
  (d) => d.aqua,
  (d) => d.k === 2,
  (d) => d.holo,
  (d) => d.k === 1,
  () => true,
];
const rango = (d) => ESPECIAL.findIndex((es) => es(d));

// Las iniciales que acompañan a quien todavía no tiene otras, en orden.
const DE_ENTRADA = [9, 1, 4, 2, 0];

// Las dos chapas junto al lanzador: a la izquierda la más especial de tu
// álbum (entre iguales, la más nueva) y a la derecha la última que te
// llegó. Tres diseños distintos siempre; lo que falte, de las iniciales. No
// hay azar: solo cambian cuando cambia la colección o el lanzador.
/**
 * @param {Pick<Save, "bag" | "launcher">} s
 * @returns {Tazo[]}
 */
export function acompanan({ bag, launcher }) {
  const usadas = new Set([bag.find((d) => d.uid === launcher)?.id ?? 0]),
    propia = (d) => d.got?.how !== "inicial" && !(d.safe && !d.got),
    nuevas = bag.filter(propia).sort((a, b) => b.uid - a.uid),
    // El orden es estable: entre iguales queda antes la más nueva.
    especiales = [...nuevas].sort((a, b) => rango(a) - rango(b)),
    iniciales = [...DE_ENTRADA, ...STARTER].map((id) => ({ id, k: 0 }));
  const toma = (/** @type {any[]} */ lista) => {
    const d = [...lista, ...iniciales].find((x) => !usadas.has(x.id));
    usadas.add(d.id);
    return d;
  };
  return [toma(especiales), toma(nuevas)];
}
