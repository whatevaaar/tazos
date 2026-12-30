// Canal 99 al aire (src/modes/canal99/live.js y fin.js) con el motor de
// verdad y las mesas preparadas de los e2e: qué dice, qué guarda y qué pide
// después de cada tiro. Lo que se ve y los tiempos reales, en
// e2e/canal99.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage, element } from "./dom.js";
import { mesa, mesas } from "./e2e/canal-mesas.js";
import { open } from "../src/match/engine.js";
import { ready } from "../src/match/physics.js";
import { modes, play } from "../src/modes/index.js";
await ready;

// Un tiro que no toca la torre; y uno de ellas.
const MISS = { x: 9, z: -3, p: 0.4, angle: 0.6, tilt: 0.5, yaw: 0, kind: 0 };

function rig(state) {
  mock.timers.enable({ apis: ["setTimeout"] });
  const { kit } = stage(),
    log = [],
    m = state.active;
  document.querySelector("#rating").append(element("b"));
  let eng = null,
    asked = null;
  const line = () => log.findLast((x) => x.startsWith("· "))?.slice(2);
  const aire = modes.canal99.live({
    ...{ state, kit },
    save: () => log.push("save"),
    feel: (cue) => cue && log.push(cue),
    say: (event) => log.push("dice " + event),
    table: (m, wait) => {
      log.push(m ? "mesa" + (wait ? " " + wait : "") : "sin mesa");
      eng?.close();
      eng = m && open(m, { ...play(m), on: (t, d) => aire.heard(t, d, m) });
      eng?.ready();
    },
    turnReady: (draw) => {
      eng.ready();
      aire.turn(m, { W: 390, H: 700, S: 40, pieces: [] });
      log.push(draw ? "turno y pinta" : "turno");
    },
    status: () => log.push("letrero"),
    notice: (t) => log.push("· " + t),
    question: (texts, done) => {
      log.push("? " + texts[0]);
      asked = done;
    },
    act: (name, arg) => eng.act(name, arg),
    point: ({ x, z }) => [x * 10, z * 10],
    piece: (i) => [i, i],
    over: (m) => {
      log.push("se acabó");
      return (silent) => log.push("resultado" + (silent ? " callado" : ""));
    },
  });
  const shoot = (silent = false) => {
    const res = eng.run(eng.throw(MISS, null));
    if (res.next === "refill") eng.refill(false);
    log.length = 0;
    aire.settled(res, silent, m);
    return res;
  };
  aire.resume(m);
  return {
    ...{ aire, m, state, log, line, shoot },
    answer: (yes) => asked(yes),
    $: (q) => document.querySelector(q),
    end: () => (eng?.close(), mock.timers.reset()),
  };
}
// Cada prueba con su mesa, y los relojes de vuelta al terminar.
const on = (name, state, body) =>
  test("Canal 99 · " + name, () => {
    const t = rig(state());
    try {
      body(t);
    } finally {
      t.end();
    }
  });

on("Vicky: rechazar pasa el turno y no la gasta", mesas.vicky, (t) => {
  t.shoot();
  assert.match(t.log.at(-2), /^\? Vicky: ¿repites tu tiro\?/);
  assert.deepEqual(t.aire.hud(t.m), {
    airing: false,
    offering: true,
    last: false,
  });
  t.answer(false);
  assert.deepEqual(t.aire.hud(t.m), {
    airing: false,
    offering: false,
    last: false,
  });
  assert.equal(t.log.at(-1), "turno");
  assert.equal(t.m.turn, 1);
});

on("Vicky: repetir borra el tiro y lo guarda", mesas.vicky, (t) => {
  const table = structuredClone(t.m.table);
  t.shoot();
  t.log.length = 0;
  t.answer(true);
  assert.deepEqual(t.log, [
    "save",
    "mesa",
    "rewind",
    "· Vicky borró el tiro · Tú repite",
  ]);
  assert.equal(t.m.turn, 0);
  assert.deepEqual(t.m.table, table);
});

on(
  "Vicky: una pregunta que se cerró sin responder no deja su letrero",
  mesas.vicky,
  (t) => {
    t.shoot();
    t.aire.turn(t.m, { W: 390, H: 700, S: 40, pieces: [] });
    assert.equal(t.aire.hud(t.m).offering, false);
  },
);

on("Vicky repite sola el tiro de ellas", mesas.ellas, (t) => {
  t.shoot();
  assert.ok(t.log.includes("dice vicky"));
  assert.equal(t.line(), "Vicky borró el tiro · Vicky repite");
});

on("Rebobín regresa la mesa", mesas.rebobin, (t) => {
  t.shoot();
  assert.deepEqual(t.log.slice(0, 3), ["save", "mesa", "rewind"]);
  assert.equal(t.$("#fx").className, "vhs");
  assert.equal(t.$("#fx").querySelector("b").textContent, "Rebobinando");
  mock.timers.tick(1000);
  assert.equal(t.$("#fx").hidden, true);
  assert.equal(t.m.fmt.shots[0], 0);
});

on("la copia del Profesor se guarda antes de mostrarse", mesas.copia, (t) => {
  assert.deepEqual(t.aire.pin(t.m), { copying: true, left: 1 });
  t.shoot();
  assert.ok(t.log.indexOf("save") < t.log.indexOf("mesa"));
  assert.ok(t.log.includes("duplicate"));
  assert.equal(t.line(), "¡El duplicador hizo una copia!");
});

on("un volteo doble deja seguir", mesas.voltea, (t) => {
  t.shoot();
  assert.match(t.line(), /^Vuelves a tirar · \+\d/);
  assert.equal(t.aire.busy(), false);
});

on("el primer tiro de la partida no repite", mesas.abre, (t) => {
  t.shoot();
  assert.match(t.line(), /^El primer tiro no repite · \+2/);
  assert.equal(t.m.turn, 1);
  assert.equal(t.m.fmt.free, false);
  assert.deepEqual(t.m.fmt.shots, [1, 0]);
});

on(
  "Relámpago: el turno va por la casa",
  () => mesa("rocco", { set: (m) => (m.mods.canal99.ad = "refresco") }),
  (t) => {
    t.shoot();
    assert.ok(t.log.includes("lightning"));
    assert.equal(t.$("#fx").className, "rayo");
  },
);

on(
  "Pegatodo: el primero que voltea el rival se queda",
  () =>
    mesa("rocco", {
      turn: 1,
      down: [0, 1],
      set: (m) => {
        m.first = 1;
        m.mods.canal99.ad = "pegatodo";
      },
    }),
  (t) => {
    t.shoot();
    assert.match(t.line(), /^Rocco repite · \+/);
    assert.equal(t.aire.stuck(), false, "se dice una vez");
    assert.equal(t.$("#fx").className, "chicle");
  },
);

on(
  "Pegatodo en el primer tiro de la partida: el rival no repite",
  () =>
    mesa("rocco", {
      turn: 1,
      down: [0, 1],
      opening: true,
      set: (m) => {
        m.first = 1;
        m.mods.canal99.ad = "pegatodo";
      },
    }),
  (t) => {
    t.shoot();
    assert.match(t.line(), /^El primer tiro no repite · \+1$/);
    assert.equal(t.m.turn, 0);
  },
);

on(
  "Tito: la manga cierra, y el cambio de pila tiene su propio reloj",
  mesas.manga,
  (t) => {
    t.shoot();
    assert.equal(t.aire.busy(), true);
    assert.match(t.$("#flash").textContent, /^¡Manga para ti!1–0 · Mangas 1–0/);
    assert.ok(t.log.includes("save"));
    assert.ok(t.log.includes("victory"));
    assert.equal(t.$("#rating").dataset.level, "0");
    t.log.length = 0;
    mock.timers.tick(1199);
    assert.deepEqual(t.log, []);
    mock.timers.tick(1);
    assert.deepEqual(t.log, ["mesa", "· ", "ad-ready"]);
    assert.equal(t.aire.busy(), false);
    assert.match(t.$("#flash").textContent, /^Manga 2/);
    mock.timers.tick(2400);
    assert.equal(t.$("#flash").hidden, true);
  },
);

on("Tito: empatada, un desempate", mesas.empate, (t) => {
  t.shoot();
  assert.match(t.$("#flash").textContent, /^Manga empatada/);
  mock.timers.tick(1200);
  assert.equal(t.line(), "Desempate · un tiro cada quien · tú primero");
});

on(
  "un cambio de pila que ya no es de esta partida no pone la mesa",
  mesas.empate,
  (t) => {
    t.shoot();
    t.state.active = null;
    t.log.length = 0;
    mock.timers.tick(1200);
    assert.deepEqual(t.log, []);
  },
);

on("el final se liquida y se guarda antes de mostrarse", mesas.gana, (t) => {
  t.shoot(true);
  assert.equal(t.state.active, null);
  assert.ok(t.log.indexOf("se acabó") < t.log.indexOf("save"));
  assert.equal(t.aire.busy(), true);
  mock.timers.tick(1200);
  assert.equal(t.log.at(-1), "resultado callado");
  assert.equal(t.aire.busy(), false);
});

on(
  "un programa decidido antes de su último tiro lo dice",
  () =>
    mesa("rocco", {
      set: (m) => {
        m.fmt.shots = [4, 6];
        m.won[1].push(...m.table.splice(0, 6));
        m.fmt.shots[0] = 4;
      },
    }),
  (t) => {
    t.shoot();
    assert.ok(t.line(), "la línea dice a quién se fue");
    assert.equal(t.m.fmt.winner, 1);
  },
);

on(
  "el comercial: un toque se lo pone a tu chapa y otro se lo quita",
  mesas.patrocinador,
  (t) => {
    const ad = t.$("#ad"),
      tour = t.state.progress.canal99.tour,
      ropa = () => t.$("main").children.at(-1);
    t.aire.sponsor(t.m);
    assert.equal(ad.hidden, false);
    assert.ok(ad.classList.contains("ready"));
    assert.ok(ad.classList.contains("nuevo"), "la primera vez dice ¡Úsalo!");
    assert.equal(
      ad.getAttribute("aria-label"),
      "Lentes Rayos X. Te marca dónde pegarle.",
    );
    assert.equal(ropa().id, "puesto");
    assert.equal(ropa().hidden, true);
    t.log.length = 0;
    t.aire.offerAd(t.m);
    assert.equal(t.m.mods.canal99.ad, "rayos");
    assert.equal(tour.ad, null);
    // Dónde pegarle: el canto de este lado de la de arriba. Cerca, se arrima;
    // lejos, no.
    const pts = [
        { x: 0, y: 0.1, z: 0, r: 1 },
        { x: 0, y: 0.3, z: 0, r: 1 },
      ],
      ve = (at) => t.aire.marca(t.m, () => pts, 0, at && { tilt: 0.3, ...at });
    assert.equal(ve(null).i, 1);
    assert.equal(ve(null).fijo, false);
    assert.equal(ve({ x: 3, z: 3 }).fijo, null);
    assert.equal(ve({ x: 0.1, z: 0.8 }).fijo.z, ve(null).z);
    assert.deepEqual(t.log, ["save", "turno y pinta", "ad-ready"]);
    t.aire.sponsor(t.m);
    assert.equal(ad.getAttribute("aria-pressed"), "true");
    assert.equal(ropa().hidden, false);
    assert.equal(ropa().style.getPropertyValue("--r"), "40px");
    // Quitárselo: vuelve entero a su lugar, y ya no hace falta la pista.
    t.aire.offerAd(t.m);
    assert.equal(t.m.mods.canal99.ad, null);
    assert.equal(tour.ad, "rayos");
    t.aire.sponsor(t.m);
    assert.equal(ad.getAttribute("aria-pressed"), "false");
    assert.ok(!ad.classList.contains("nuevo"));
    assert.equal(ropa().hidden, true);
    // Con el tiro en el aire o en el turno del rival no se toca.
    t.aire.offerAd(t.m);
    t.m.pending = {};
    t.aire.offerAd(t.m);
    assert.equal(t.m.mods.canal99.ad, "rayos");
    t.m.pending = null;
    t.m.turn = 1;
    t.aire.offerAd(t.m);
    assert.equal(t.m.mods.canal99.ad, "rayos");
    t.aire.sponsor(t.m);
    assert.equal(ad.hidden, true);
    mock.timers.tick(90);
  },
);

on(
  "el comercial que no se puede usar dice por qué",
  () => mesa("chicas", { tour: { ad: "rebobin" } }),
  (t) => {
    t.m.turn = 0;
    t.aire.sponsor(t.m);
    assert.ok(t.$("#ad").classList.contains("off"));
    assert.equal(t.$("#ad").getAttribute("aria-disabled"), "true");
    t.aire.offerAd(t.m);
    assert.match(t.line(), /Vicky ya rebobina$/);
    assert.equal(t.m.mods.canal99.ad, null);
  },
);

on("al agarrar tu chapa, lo que lleva se aparta", mesas.patrocinador, (t) => {
  const main = t.$("main"),
    on = {};
  main.addEventListener = (type, fn) => (on[type] = fn);
  t.aire.sponsor(t.m);
  const ropa = main.children.at(-1);
  on.pointerdown({ target: { matches: () => false } });
  assert.ok(!ropa.classList.contains("agarrada"));
  on.pointerdown({ target: { matches: (q) => q === "canvas" } });
  assert.ok(ropa.classList.contains("agarrada"));
  on.pointercancel();
  assert.ok(!ropa.classList.contains("agarrada"));
});

on(
  "Gallo: cargar entrega el turno, y al tope dice por qué no",
  () => mesa("gallo"),
  (t) => {
    assert.deepEqual(t.aire.power(t.m), { block: null });
    assert.equal(t.aire.charge(t.m), true);
    assert.equal(t.m.turn, 1);
    assert.ok(t.log.includes("charge-one"));
    assert.equal(t.log.at(-1), "turno y pinta");
    assert.equal(t.aire.power(t.m), null, "en el turno del rival no es tuyo");
    t.m.turn = 0;
    t.m.mods.charge.charge[0] = 2;
    assert.match(t.aire.power(t.m).block, /^Carga al máximo/);
    t.aire.charge(t.m);
    assert.match(t.line(), /^Carga al máximo/);
    t.aire.stored(t.m, 0);
    assert.ok(t.log.includes("charge-two"));
  },
);

on(
  "empezar: el volado se lee antes de que tire el anfitrión",
  () => mesa("rocco", { turn: 1 }),
  (t) => {
    t.log.length = 0;
    t.aire.start(t.m, { rematch: false });
    assert.equal(t.log[0], "mesa 2000");
    assert.equal(t.line(), "Volado · empieza Rocco");
    assert.ok(t.log.includes("dice start"));
    t.m.turn = 0;
    t.aire.start(t.m, { rematch: true });
    assert.equal(t.line(), "Revancha · abres tú");
  },
);

on(
  "Fin de transmisión: la estática avanza y deja ver a dónde tiras",
  mesas.final,
  (t) => {
    const tube = t.$("#tv"),
      view = { W: 390, H: 700, S: 40, pieces: [[195, 300, 40]] },
      left = () => parseInt(tube.style.getPropertyValue("--l"));
    t.m.fmt.series.shots = [0, 1];
    t.aire.turn(t.m, view);
    assert.ok(tube.classList.contains("fin"));
    assert.ok(left() > 0);
    t.log.length = 0;
    t.m.fmt.series.shots = [3, 3];
    t.aire.turn(t.m, view);
    assert.deepEqual(t.log, ["flip"], "se nota al avanzar");
    const was = left();
    t.aire.clearOf([[was + 5, 300, 20]], view);
    assert.ok(left() < was);
    assert.ok(tube.classList.contains("apuntando"));
    t.aire.clearOf([[195, 350, 5]], view);
    t.aire.turn(null, view);
    assert.ok(!tube.classList.contains("fin"));
    assert.equal(tube.style.getPropertyValue("--l"), "");
    t.aire.clearOf([[0, 0, 50]], view);
  },
);

on(
  "el estudio de Tito: su set, y la nieve se pinta una vez",
  mesas.manga,
  (t) => {
    let painted = 0;
    const make = document.createElement;
    document.createElement = (tag) =>
      Object.assign(make(tag), {
        getContext: () => ({
          createImageData: (w, h) => ({ data: new Uint8Array(w * h * 4) }),
          putImageData: () => painted++,
        }),
        toDataURL: () => "nieve",
      });
    t.aire.dress(t.m);
    t.aire.dress(t.m);
    assert.equal(painted, 1);
    const tube = t.$("#tv");
    assert.ok(tube.classList.contains("tito"));
    assert.equal(tube.style.getPropertyValue("--estatica"), "url(nieve)");
    assert.equal(t.aire.studio(t.m), true);
  },
);

on("fuera del aire no contesta por nadie", mesas.gana, (t) => {
  const calle = { table: [], won: [[], []], turn: 0 };
  for (const q of ["foe", "line", "portrait", "hud", "pin", "power"])
    assert.equal(t.aire[q](calle), null, q);
  for (const q of ["owns", "walled", "studio", "charge"])
    assert.equal(t.aire[q](calle), false, q);
  t.aire.heard("glue", {}, calle);
  assert.equal(t.aire.stuck(), false);
  t.aire.dress(calle);
  assert.equal(t.$("#tv").hidden, true);
  t.aire.sponsor(calle);
  assert.equal(t.$("#ad").hidden, true);
  assert.equal(t.aire.owns(t.m), true);
  assert.equal(t.aire.walled(t.m), true);
  assert.equal(t.aire.foe(t.m).name, "Rocco");
  assert.ok(t.aire.line(t.m, "start"));
  t.aire.leave();
  assert.equal(t.log.at(-1), "sin mesa");
});

on(
  "el último tiro se anuncia una vez, con lo que hace falta",
  mesas.pierde,
  (t) => {
    const flash = t.$("#flash");
    t.aire.turn(t.m, { W: 390, H: 700, S: 40, pieces: [] });
    assert.equal(flash.hidden, false);
    assert.ok(flash.classList.contains("ultimo"));
    assert.match(flash.innerHTML ?? flash.textContent, /Último tiro/);
    assert.equal(t.aire.hud(t.m).last, true);
    flash.hidden = true;
    t.aire.turn(t.m, { W: 390, H: 700, S: 40, pieces: [] });
    assert.equal(flash.hidden, true, "volver de la pausa no lo repite");
  },
);

on(
  "las Chicas se presentan una por una la primera vez, y ya no después",
  () => mesa("chicas"),
  (t) => {
    const flash = t.$("#flash");
    t.aire.start(t.m, { rematch: false });
    assert.equal(flash.textContent, "ItzelTodo flota");
    assert.ok(flash.classList.contains("chica"));
    t.m.mods.canal99.turns = 1;
    t.m.turn = 1;
    t.shoot();
    assert.equal(flash.textContent, "VickyRepites un tiro");
    flash.innerHTML = "";
    t.aire.start(t.m, { rematch: false, known: true });
    assert.equal(flash.textContent, "", "conocidas: el marcador basta");
    assert.ok(!t.log.includes("dice start"), "ya habló en la franja");
  },
);

on(
  "en la manga de las Chicas de Tito manda la tarjeta de la manga",
  () => mesa("tito", { set: (m) => (m.mods.tito.plan[0] = "chicas") }),
  (t) => {
    t.aire.start(t.m, { rematch: false });
    assert.equal(t.$("#flash").className, "manga");
    assert.match(t.$("#flash").textContent, /^Manga 1Lo mejor de Las Chicas/);
  },
);

on(
  "Dinamita truena donde pegó, una vez, y no al recargar",
  mesas.voltea,
  (t) => {
    const fx = t.$("#fx"),
      pasa = (type, d, quiet) => t.aire.heard(type, d, t.m, quiet),
      golpe = (quiet) =>
        pasa("contact", { event: "hit", at: { x: 3, z: -2 } }, quiet);
    fx.className = "";
    golpe();
    assert.equal(fx.className, "", "un tiro cualquiera no truena");
    pasa("throw", { spent: "dinamita" });
    pasa("contact", { event: "fall" });
    assert.equal(fx.className, "");
    golpe();
    assert.equal(fx.className, "pum");
    const { style } = fx.children[0];
    assert.deepEqual(
      ["--x", "--y"].map((k) => style.getPropertyValue(k)),
      ["30px", "-20px"],
    );
    fx.className = "";
    golpe();
    assert.equal(fx.className, "", "ya se gastó");
    pasa("throw", { spent: "dinamita" }, true);
    golpe(true);
    assert.equal(fx.className, "", "resuelto al recargar, no se repite");
    mock.timers.tick(1000);
    assert.equal(fx.hidden, true);
  },
);

on(
  "Relámpago: el primero que toma lo deja fijo hasta el segundo turno",
  () => mesa("rocco", { tour: { ad: "refresco" } }),
  (t) => {
    const ad = t.$("#ad");
    t.aire.offerAd(t.m);
    assert.equal(t.line(), "Tus próximos dos turnos salen gratis.");
    t.shoot();
    assert.equal(t.m.mods.refresco.left, 1);
    t.m.turn = 0;
    t.aire.sponsor(t.m);
    assert.equal(ad.hidden, false, "se sigue viendo puesto");
    assert.ok(ad.classList.contains("on") && ad.classList.contains("fijo"));
    assert.equal(ad.getAttribute("aria-disabled"), "true");
    t.log.length = 0;
    t.aire.offerAd(t.m);
    assert.deepEqual(t.log, [], "ya no se quita");
    t.shoot();
    t.m.turn = 0;
    t.aire.sponsor(t.m);
    assert.equal(ad.hidden, true);
  },
);
