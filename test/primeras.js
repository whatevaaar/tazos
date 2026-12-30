// Las primeras operaciones de verdad sobre un guardado recién cargado, con el
// DOM mínimo de dom.js y la física real: pintar el inicio, armar una apuesta
// con cada rival, retomar la partida (y el tiro que quedó en el aire), entrar
// a Canal 99 y al Club. Cada una corre en su copia del estado. Las usa
// saves-danados.test.js para comprobar que nada de eso lanza.
import { stage, element, pen } from "./dom.js";
import { arranca, leccion } from "../src/ayuda.js";
import { tazoArt } from "../src/artkeys.js";
import {
  albumSlots,
  families,
  family,
  names,
  pack,
  provenance,
  risk,
} from "../src/collection.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
import { preferences } from "../src/fx/haptic-patterns.js";
import * as hud from "../src/hud.js";
import {
  bonusPack,
  editions,
  logrosView,
  settleProgress,
} from "../src/mastery.js";
import { open } from "../src/match/engine.js";
import { ready, types } from "../src/match/physics.js";
import { canal99 as tv, modes, play, rivals } from "../src/modes/index.js";
import { createHome } from "../src/ui/home.js";
import { bind } from "../src/ui/screens.js";
import { finishName } from "../src/ui.js";
import { openWelcome } from "../src/welcome.js";
await ready;

// Lo que además usan las hojas viejas del Club (gestos.js).
Object.assign(Object.getPrototypeOf(element()), {
  addEventListener() {},
  after() {},
  ownerDocument: { createElement: element, createElementNS: element },
});

const VISTA = { W: 390, H: 700, S: 40, pieces: [] };
const project = ({ x, z }) => [195 + 40 * x, 380 + 32 * z];
const clone = (x) => JSON.parse(JSON.stringify(x));
function exige(ok, que) {
  if (!ok) throw new Error(que);
}

// El kit de game.js pinta de verdad: una chapa sin arte o sin material lanza.
function cara(d) {
  tazoArt(d);
  exige(names[d.id] && family(d.id) != null, "sin personaje: " + d.id);
  exige(types[d.k], "sin material: " + d.k);
  exige(d.edition == null || editions[d.edition], "sin edición");
  return d;
}

function telefono() {
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent: "Chrome", maxTouchPoints: 5 },
    configurable: true,
  });
  globalThis.matchMedia = () => ({ matches: true });
  // Rapier mide con window.performance; sin AudioContext no suena nada.
  globalThis.window = { performance };
}

// Todo el juego alrededor de un estado, como lo arma game.js.
function juego(state) {
  telefono();
  const s = stage(),
    doc = {
      documentElement: element("html"),
      getElementById: () => element("div"),
      createElement: element,
      querySelector: () => null,
    };
  document.querySelector("#rating").append(element("b"));
  s.panel.ownerDocument = doc;
  const kit = {
    ...s.kit,
    finishName,
    face: (d) => s.kit.face(cara(d)),
    token: (d, note) => s.kit.token(cara(d), note),
    url: (d) => s.kit.url(cara(d)),
    title: (d) => names[cara(d).id] + " · " + finishName(d),
  };
  let eng = null,
    match = null;
  const con = Object.fromEntries(
    Object.keys(modes).map((id) => [
      id,
      Object.assign((fn) => fn, { ready: () => true }),
    ]),
  );
  const nada = () => {},
    paint = (p, on) => s.screen(p.title, p.body, bind(p.actions ?? [], on)),
    escena = { intro: () => false, cut: nada, clear: nada };
  const g = { ...s, state, match: () => match };
  // game.js board() y turnReady(): el motor, el tiro pendiente y el turno.
  function table(m) {
    eng?.close();
    eng = null;
    match = m;
    if (!m) return;
    for (const d of [...m.table, ...m.won.flat()]) cara(d);
    eng = open(m, {
      ...play(m),
      on: (type, d) => {
        aire.heard(type, d, m, true);
        club.heard(type, d);
      },
    });
    exige(eng.format, "sin formato");
    if (m.pending) return tiro(m, m.pending);
    turno(m, !!m.examen);
  }
  function turno(m, resume = false) {
    eng.ready(resume);
    m.pending = null;
    aire.turn(m, VISTA);
    letrero(m);
    aire.sponsor(m);
    aire.power(m);
    aire.pin(m);
    const rival = foe(m);
    exige(m.duo || rival?.name, "sin rival");
    cara(m.duo ? { id: 0, k: 0 } : rival.launcher);
    exige(
      club.launcher(m) ?? state.bag.find((d) => d.uid === state.launcher),
      "sin lanzador",
    );
    if (m.examen) {
      const c = pen({ width: 390, height: 844 });
      club.fondo(c, m, project, 40);
      club.marcasMesa(c, m, eng.world.pieces, project, 40);
      club.apuesta(m, element("button"));
    }
    for (const b of eng.world.pieces) {
      const p = b.translation();
      exige([p.x, p.y, p.z].every(Number.isFinite), "pieza sin lugar");
    }
  }
  function letrero(m) {
    const named = (i) => (m.duo ? m.duo[i] : i ? foe(m).name : "Tú"),
      show = aire.hud(m),
      v = show
        ? hud.onAir(m, { ...show, named })
        : (club.hud(m, named) ?? hud.street(m, named));
    for (const { value } of v.sides)
      exige(value === "–" || Number.isFinite(value), "marcador: " + value);
    exige(
      !/NaN|undefined/.test(v.count + (v.chip ?? "")),
      "cuenta: " + v.count,
    );
  }
  const foe = (m) => club.foe(m) ?? aire.foe(m) ?? rivals[m.rival ?? "lola"];
  function tiro(m, params) {
    const res = eng.run(params);
    m.pending = null;
    if (res.next === "refill") eng.refill(false);
    if (aire.owns(m)) return aire.settled(res, true, m);
    if (club.owns(m)) return club.settled(res, true);
    if (m.table.length) turno(m);
  }
  const aire = modes.canal99.live({
    ...{ state, kit, table, status: nada, feel: nada, say: nada, save: nada },
    turnReady: () => turno(match),
    notice: nada,
    question: (_, done) => done(false),
    act: (name, arg) => eng.act(name, arg),
    point: project,
    piece: (i) => project(eng.world.pieces[i].translation()),
    over: (m) => (channel.settle(m, m.fmt.winner === 0), nada),
  });
  const ended = (mode) => (m, how) => settleProgress(state, m, mode, how);
  const channel = modes.canal99.shell({
    ...{ state, kit, panel: s.panel, paint, con, escena, live: aire },
    ...{ save: nada, feel: nada, home: nada, back: nada, inspect: nada },
    ended: ended(modes.canal99),
  });
  const club = modes.club.shell({
    ...{ state: () => state, kit, panel: s.panel, paint, con, table, escena },
    ...{ save: nada, feel: nada, home: nada, back: nada, say: nada },
    ...{ notice: nada, turnReady: () => turno(match) },
    point: (i) => project(eng.world.pieces[i].translation()),
  });
  const calle = modes.calle.shell({
    ...{ state, kit, panel: s.panel, paint, con, table },
    ...{ save: nada, feel: nada, home: nada, say: nada, notice: nada },
    ended: ended(modes.calle),
  });
  const shells = [channel, club, calle];
  const front = createHome({
    ...{ state, kit, panel: s.panel, screen: s.screen },
    packs: { wait: () => "", countdown: nada, gift: nada },
    album: { open: nada, inspect: nada },
    entries: () => shells.map((m) => m.entry()),
    ...{ home: nada, warm: nada, logros: nada, settings: nada },
  });
  const duena = (m) => (aire.owns(m) ? channel : club.owns(m) ? club : calle);
  return Object.assign(g, {
    ...{ front, channel, club, calle, table, duena, letrero },
    motor: () => eng,
    fin: () => eng?.close(),
  });
}

// Un tiro cualquiera al centro de la mesa.
const TIRO = { x: 0.2, z: 0.8, p: 0.6, angle: 0, tilt: 0.7, yaw: 0, kind: 0 };

const operaciones = {
  inicio(g) {
    const { state } = g;
    exige(preferences(state.haptics), "vibración");
    arranca(state);
    leccion(state, {});
    g.front.menu("");
    g.front.modes();
    logrosView(state);
  },
  album({ state }) {
    exige(state.bag.length, "álbum vacío");
    for (const { copies } of albumSlots(state.bag))
      for (const d of copies) {
        cara(d);
        provenance(d, rivals);
        exige(families[family(d.id)], "sin familia");
      }
  },
  sobres({ state }) {
    openWelcome(state, 1);
    pack(state, 1, true);
    bonusPack(state, 1);
    for (const d of state.bag) cara(d);
  },
  retomar(g) {
    const m = g.state.active;
    if (!m) return;
    g.table(m);
    if (g.state.active !== m || !g.motor()) return;
    if (m.pending || m.fmt?.winner != null || !m.table.length) return;
    // La pausa y sus salidas, y el turno que sigue: una vez por lado.
    exige(g.duena(m).pause(m).exits.length, "sin salida");
    for (let i = 0; i < 2 && g.motor() && m.table.length; i++) {
      const eng = g.motor(),
        plan = m.turn ? eng.cpu({ rand: () => 0.4 }) : TIRO;
      if (!plan) return;
      const { offers, next } = eng.run(eng.throw({ ...plan }, null));
      if (offers.length || next !== "go") return;
      eng.ready();
      g.letrero(m);
    }
  },
  rendirse(g) {
    const m = g.state.active;
    if (!m || m.pending) return;
    g.table(m);
    g.duena(m).pause(m).exits.at(-1)[1]();
  },
  apostar({ state, calle, panel }) {
    for (const who in rivals) {
      stock(state, who);
      const mias = state.bag.filter((d) => d.uid !== state.launcher);
      for (let i = 0; i + 3 <= mias.length; i += 3)
        offer(state, mias.slice(i, i + 3), who).forEach(cara);
      // Lo más que puede pedir: tres iguales de cada acabado del rival.
      for (const d of state.rivals[who].bag)
        offer(
          state,
          [d, d, d].map(({ id, k, holo, aqua }) => ({ id, k, holo, aqua })),
          who,
        ).forEach(cara);
    }
    state.active = null;
    mias(state)
      .slice(0, 3)
      .some((d) => risk(state, d));
    calle.prepare(false);
    const oro = panel.querySelector("button.gold");
    if (!oro.disabled) oro.click();
    calle.prepare(true);
  },
  reta({ state, calle }) {
    state.active = null;
    calle.entry().rows[2][1]();
  },
  canal(g) {
    g.state.active = null;
    g.channel.open();
    for (let i = 0; i < 3; i++) g.panel.querySelector("button.gold")?.click();
  },
  "canal, programación nueva"(g) {
    g.state.active = null;
    const p = g.state.progress?.canal99;
    if (!p) return;
    p.tour = null;
    p.parked = null;
    tv.preview(p);
    const t = tv.tune(g.state);
    exige(Number.isInteger(t.id), "programación sin número");
    t.at = 4;
    tv.advance(g.state);
    tv.award(g.state, 1);
  },
  club(g) {
    g.state.active = null;
    g.club.mail();
    g.club.open();
    if (!g.state.progress.club.run)
      g.panel.querySelector("button.gold").click();
    const r = g.state.progress.club.run;
    if (r.done) {
      for (const b of ["gold", "gold", "gold"])
        g.panel.querySelector("button." + b)?.click();
      return;
    }
    for (let i = 0; i < 5 && !g.motor(); i++)
      (g.button("Pasar") ?? g.panel.querySelector("button.gold"))?.click();
    exige(g.motor(), "no llega a la mesa: " + g.title());
    if (r.match) g.club.pause();
  },
};
const mias = (s) => s.bag.filter((d) => d.uid !== s.launcher);

// Corre todas sobre copias de `state`. Devuelve lo que lanzó: [[nombre, e]].
export function primeras(state, solo = Object.keys(operaciones)) {
  const out = [];
  for (const nombre of solo) {
    const g = juego(clone(state));
    try {
      operaciones[nombre](g);
    } catch (e) {
      out.push([nombre, e]);
    } finally {
      try {
        g.fin();
      } catch {}
    }
  }
  return out;
}
export const NOMBRES = Object.keys(operaciones);
