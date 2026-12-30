// Guardados sanos de todo lo que se puede dejar a medias, y cómo dañarlos
// campo por campo. Determinista: todo sale de semillas y de los fixtures. Los
// usa saves-danados.test.js.
import fs from "node:fs";
import { mesas } from "./e2e/canal-mesas.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
import { open } from "../src/match/engine.js";
import { ready } from "../src/match/physics.js";
import { round } from "../src/match/rules.js";
import { modes, play } from "../src/modes/index.js";
import { seeded } from "../src/rng.js";
import { migrate } from "../src/save.js";
await ready;

const dir = new URL("./fixtures/saves/", import.meta.url);
export const fixture = (name) =>
  JSON.parse(fs.readFileSync(new URL(name, dir), "utf8"));
export const clone = (x) => JSON.parse(JSON.stringify(x));

// El turno listo y un tiro en el aire, como los guarda game.js.
const TIRO = { x: 0.2, z: 0.8, p: 0.6, angle: 0, tilt: 0.7, yaw: 0, kind: 0 };
function enMesa(m, vuelo = false) {
  const eng = open(m, play(m));
  eng.ready();
  if (vuelo) m.pending = eng.throw({ ...TIRO }, null);
  eng.close();
  return m;
}

// Una cuenta con de todo: logros, sobres, buzón, gustos y una de a devis con
// un tiro en el aire.
function cuenta() {
  const s = migrate(fixture("v3-m5-maestrias.json"), seeded(1));
  Object.assign(s, {
    ...{
      warmed: true,
      coach: 6,
      ayuda: { canto: 1, tecnicas: 1 },
      foe: "tono",
    },
    ...{ duo: ["Ana", "Beto"], practice: [2, 3], quiet: true, aquaSeen: true },
    haptics: { level: "strong", ui: false },
    welcome: { left: 1, special: false, designs: [24] },
    inbox: [{ id: "club:invite", state: "opened", at: 1, opened: 2 }],
    granted: ["mastery:edition:1"],
  });
  s.mastery = {
    stats: { wins: 3, best: 4, ...s.mastery?.stats },
    earned: { first: true, ...s.mastery?.earned },
    packs: [1, 3],
    news: ["Triplete"],
  };
  const c = s.progress.canal99;
  c.last = ["pancho", "mugre", "rocco", "gallo", "tito"];
  c.next = 77;
  c.flags = { told: true, usado: true, vistos: ["pancho"] };
  return s;
}
function calle(real) {
  const s = cuenta(),
    mias = s.bag.filter((d) => d.uid !== s.launcher).slice(0, 3);
  stock(s, "tono", seeded(2));
  s.active = { ...round(mias, offer(s, mias, "tono"), real), rival: "tono" };
  enMesa(s.active, real);
  return s;
}
function reta() {
  const s = calle(false);
  delete s.active.rival;
  s.active.duo = ["Ana", "Beto"];
  return s;
}
// Un intento del Club en la prueba `at`: en la hoja, en la mesa o aprobado.
function club(revision, at, donde) {
  const s = cuenta(),
    { run, config } = modes.club,
    r = run.begin(s, { seed: 23, now: 5, revision });
  r.pool = Array.from({ length: 1 + 2 * at }, (_, i) => ({
    ...{ id: 10 + i, k: i % 3, play: true, tid: i + 1 },
    ...(i ? { origen: "Madame Fortuna" } : {}),
  }));
  r.next = r.pool.length + 1;
  r.log = config.ORDER.slice(0, at).map((enc) => ({
    ...{ enc, start: 1, end: 2, winner: 0 },
  }));
  r.at = at;
  if (at === config.ORDER.length) {
    r.done = true;
    Object.assign(s.progress.club, { passed: 1, best: r.pool.length });
    s.progress.club.member = {
      ...{ number: r.folio, since: 5, rank: "Socio titular" },
      eclipse: { from: "cero", finish: "eclipse", paid: false },
    };
  }
  if (donde === "mesa") {
    enMesa(run.match(s));
    r.live = true;
  }
  return s;
}
function socio() {
  const s = club(3, 4);
  modes.club.run.choose(s, 0, { now: 9 });
  return s;
}

export const sanos = {
  ...{ "calle, de a devis y un tiro en el aire": () => calle(true) },
  ...{ "calle, de a mentís": () => calle(false), reta },
  ...Object.fromEntries(
    Object.entries(mesas).map(([k, f]) => [
      "canal " + k,
      () => {
        const s = f();
        if (s.active) enMesa(s.active);
        return s;
      },
    ]),
  ),
  "canal, premio sin abrir"() {
    const s = cuenta(),
      c = s.progress.canal99;
    c.prize = { tour: 2, uid: s.bag.at(-1).uid, opened: false, eps: c.last };
    c.memento = { uid: s.bag[0].uid, shown: false };
    return s;
  },
  "canal, regalo por elegir"() {
    const s = mesas.vicky(),
      { tour } = s.progress.canal99;
    s.active = null;
    delete tour.seen;
    tour.gift = { at: tour.at, pair: ["dinamita", "rayos"], held: null };
    return s;
  },
  ...Object.fromEntries(
    [1, 2, 3].flatMap((rev) =>
      [0, 1, 2, 3].flatMap((at) =>
        ["hoja", "mesa"].map((donde) => [
          `club r${rev}, prueba ${at + 1}, ${donde}`,
          () => club(rev, at, donde),
        ]),
      ),
    ),
  ),
  "club aprobado": () => club(3, 4),
  "club, socio": socio,
};

// Con qué se daña cada campo; QUITA lo borra.
const QUITA = Symbol("quita");
export const DANOS = [null, "x", -1, 7.5, 999, true, [], {}, [null], QUITA];
export const nombre = (v) => (v === QUITA ? "quitado" : JSON.stringify(v));

// Cada ruta de un guardado. De una lista larga, sus dos primeros y el último:
// los demás tienen la misma forma.
export function* rutas(x, path = []) {
  if (path.length) yield path;
  if (!x || typeof x !== "object") return;
  const claves = Object.keys(x);
  for (const k of Array.isArray(x) && claves.length > 3
    ? [0, 1, claves.length - 1]
    : claves)
    yield* rutas(x[k], [...path, k]);
}
export function dana(s, path, v) {
  const d = clone(s),
    at = path.slice(0, -1).reduce((o, k) => o[k], d);
  if (v === QUITA) delete at[path.at(-1)];
  else at[path.at(-1)] = clone(v);
  return d;
}
