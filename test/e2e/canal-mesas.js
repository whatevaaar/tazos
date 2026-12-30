// Mesas de Canal 99 preparadas para las pruebas (canal99.js): cada una deja
// el programa justo antes de lo que se quiere ver, así que basta un tiro. El
// tiro siempre falla hacia un lado; lo que «voltea» es un tazo que ya está
// boca abajo en la mesa guardada, porque el motor cuenta lo que ve al caer.
import { episode } from "../../src/modes/canal99/encounters.js";
import { fresh } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { seeded } from "../../src/rng.js";

// Una semilla con la que el volado de Mandíbula te toca a ti.
const ABRES = 2;
// La pila en fila, lejos de la mano: de pie o, con `down`, boca abajo.
const spread = (m, down = []) =>
  m.table.map((_, i) => ({
    p: {
      x: ((i % 3) - 1) * 2.1,
      y: 0.091,
      z: (Math.floor(i / 3) - 1) * 2.1,
    },
    q: down.includes(i)
      ? { x: 1, y: 0, z: 0, w: 0 }
      : { x: 0, y: 0, z: 0, w: 1 },
  }));

// ep: el programa; at: su lugar en una programación que cierra Tito.
// opening: la partida empieza aquí (si no, ya va a la mitad: ADR 0009).
export function mesa(
  ep,
  { turn = 0, down, tour = {}, slot = {}, opening = false, set } = {},
) {
  const s = {
      ...migrate(fresh(seeded(1)), seeded(1)),
      warmed: true,
      coach: 9,
    },
    eps = ep === "tito" ? ["pancho", "rocco", "tito"] : ["mugre", ep, "tito"],
    at = eps.indexOf(ep),
    t = { id: 1, seed: 5, eps, at, seen: at, ...tour };
  const m = episode(t);
  m.turn = turn;
  if (!opening) delete m.opening;
  if (down) m.positions = spread(m, down);
  set?.(m);
  s.progress = {
    ...s.progress,
    canal99: {
      ...{ v: 1, tours: 1, wins: 0, found: [], prize: null, flags: {} },
      aired: 1,
      ...slot,
      tour: t,
    },
  };
  s.active = m;
  return s;
}
const serie = (m, o) => Object.assign(m.fmt.series, o);

export const mesas = {
  // Vicky manda la segunda ronda: tu tiro fallado se puede repetir.
  vicky: () => mesa("chicas", { set: (m) => (m.mods.canal99.turns = 2) }),
  // El mismo turno, de ellas: Vicky repite sin preguntar.
  ellas: () =>
    mesa("chicas", {
      turn: 1,
      set: (m) => {
        m.first = 1;
        m.mods.canal99.turns = 2;
      },
    }),
  // Rebobín al aire: un fallo tuyo regresa la mesa.
  rebobin: () => mesa("rocco", { set: (m) => (m.mods.canal99.ad = "rebobin") }),
  // Se cierra la ronda con el tazo marcado en la mesa: sale una copia.
  copia: () =>
    mesa("profesor", {
      down: [],
      set: (m) => {
        m.mods.canal99.turns = 1;
        m.first = 1;
        m.fmt.shots = [0, 1];
      },
    }),
  // Último tiro de la primera manga, arriba 1–0: es tuya.
  manga: () =>
    mesa("tito", { set: (m) => serie(m, { shots: [2, 3], pts: [1, 0] }) }),
  // El mismo tiro con la manga empatada: desempate.
  empate: () =>
    mesa("tito", { set: (m) => serie(m, { shots: [2, 3], pts: [1, 1] }) }),
  // La última manga, y con ella la programación.
  final: () =>
    mesa("tito", {
      set: (m) =>
        serie(m, { manga: 2, shots: [2, 3], pts: [1, 0], mangas: [1, 1] }),
    }),
  // Un patrocinador en la mano, tu turno.
  patrocinador: () => mesa("rocco", { tour: { ad: "rayos" } }),
  relampago: () => mesa("rocco", { tour: { ad: "refresco" } }),
  // Tu último tiro, arriba, con Pegatodo al aire sin estrenar.
  gana: () =>
    mesa("rocco", {
      set: (m) => {
        m.mods.canal99.ad = "pegatodo";
        m.fmt.shots = [5, 6];
        m.won[0].push(m.table.pop());
      },
    }),
  pierde: () =>
    mesa("rocco", {
      tour: { ad: "rayos" },
      set: (m) => {
        m.fmt.shots = [5, 6];
        m.won[1].push(m.table.pop());
      },
    }),
  // Lo mismo en la revancha: se corta la señal.
  corta: () =>
    mesa("rocco", {
      tour: { ad: "rayos", again: 1 },
      set: (m) => {
        m.turn = 0;
        m.fmt.shots = [5, 6];
        m.won[1].push(m.table.pop());
      },
    }),
  // Sin mesa: el programa que sigue es Mandíbula. vistos: los ya jugados. La
  // semilla te deja abrir.
  entrada(vistos = []) {
    const s = mesa("mandibula", { tour: { seed: ABRES } });
    s.active = null;
    s.progress.canal99.flags = { told: true, vistos };
    return s;
  },
  // Dos de un tiro: el mismo lado sigue, con su tiro extra.
  voltea: () => mesa("rocco", { down: [0, 1] }),
  // Los mismos dos en el primer tiro de la partida: el turno pasa.
  abre: () => mesa("rocco", { down: [0, 1], opening: true }),
};
