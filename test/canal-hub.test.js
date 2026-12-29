// Las pantallas de Canal 99 (src/modes/canal99/hub.js), sobre el DOM mínimo
// de dom.js: el sábado entero con la misma secuencia que juega
// tools/campaign.js (run.js), qué se guarda antes de cada pantalla y a dónde
// lleva cada salida. Lo que pasa en la mesa, en e2e/canal99.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import { modes } from "../src/modes/index.js";
import { fresh } from "../src/collection.js";
import { settleProgress } from "../src/mastery.js";
import { SERIES } from "../src/modes/canal99/canal.js";
import { migrate } from "../src/save.js";
import { bind } from "../src/ui/screens.js";
import { seeded } from "../src/rng.js";

function rig({ reduce = false, state } = {}) {
  globalThis.matchMedia = () => ({ matches: reduce });
  const s = stage(),
    log = [];
  state ??= { ...migrate(fresh(seeded(1)), seeded(1)), warmed: true };
  let match = null;
  const channel = modes.canal99.shell({
    ...{ state, panel: s.panel, kit: s.kit },
    save: () => log.push("save"),
    paint: (p, on) => {
      s.screen(p.title, p.body, bind(p.actions, on));
      log.push("» " + p.title);
    },
    feel: (cue) => log.push(cue),
    escena: {
      intro: (_, t) => log.push("viste " + (t?.css ?? "nada")),
      cut: () => log.push("corte"),
    },
    home: () => log.push("home"),
    back: () => log.push("a jugar"),
    inspect: (d) => log.push("ver " + d.id),
    ended: (m, how) => (
      log.push("fin " + how),
      settleProgress(state, m, modes.canal99, how)
    ),
    live: {
      start: (m, { rematch, known }) => (
        (match = m),
        log.push(
          (rematch ? "revancha" : "al aire") + (known ? " conocida" : ""),
        )
      ),
      resume: (m) => ((match = m), log.push("de vuelta")),
      leave: () => ((match = null), log.push("sin mesa")),
    },
  });
  const slot = () => state.progress.canal99;
  // Lo que hace la mesa al cerrar un programa.
  const over = (winner, silent = false) => {
    const m = match;
    m.fmt.winner = winner;
    m.noRetry = slot().tour.again == null;
    state.active = null;
    const how = channel.settle(m, winner === 0);
    channel.aired(m, how, false, silent);
    return how;
  };
  return { ...s, log, state, channel, slot, over, match: () => match };
}
const gold = (t) => t.panel.querySelector("button.gold");

test("un sábado: guía, cortes, cinco programas, premio y otra vez la guía", () => {
  const t = rig();
  t.channel.open();
  assert.equal(t.title(), "Canal 99");
  assert.match(t.panel.textContent, /Aquí no pierdes tus chapas/);
  const next = t.slot().next;
  assert.ok(next != null, "la guía ya enseña lo que saldrá");
  t.press("Sintonizar");
  const { tour } = t.slot();
  assert.equal(tour.seed, next);
  assert.equal(
    t.panel.querySelector(".meta").textContent,
    "Voltea más chapas que Pancho.",
    "cómo se gana, en la primera cortinilla",
  );
  assert.equal(t.slot().flags.told, true);
  for (let i = 0; i < 5; i++) {
    if (i) {
      assert.equal(t.title(), "¡Ganaste!");
      assert.equal(tour.seen, i - 1 || undefined, "sin seguir, no se cierra");
      if (i === 1) {
        assert.ok(gold(t).hidden, "nada elegido");
        const [a, b] = t.panel.querySelectorAll(".ads .ad"),
          pide = t.panel.querySelector(".pide");
        assert.equal(pide.textContent, "Escoge uno");
        a.click();
        assert.equal(tour.ad, a.dataset.ad, "un toque y ya es tuyo");
        assert.equal(t.log.at(-1), "ad-ready");
        assert.ok(t.button("Ahora no").hidden);
        a.click();
        assert.equal(tour.ad, null, "otro toque lo suelta");
        assert.ok(gold(t).hidden);
        a.click();
        b.click();
        assert.equal(b.getAttribute("aria-pressed"), "true");
        assert.equal(a.getAttribute("aria-pressed"), "false");
        assert.equal(pide.textContent, "");
        gold(t).click();
        assert.equal(tour.ad, b.dataset.ad);
      } else if (i === 2) {
        const had = tour.ad,
          [a] = t.panel.querySelectorAll(".ads .ad");
        a.click();
        assert.match(t.panel.querySelector(".pide").textContent, /^Dejas /);
        t.press("Me quedo con ");
        assert.equal(tour.ad, had);
      } else t.press("Me quedo con ");
      assert.equal(tour.seen, i);
      assert.ok(!("gift" in tour));
    }
    if (i) assert.equal(t.panel.querySelector(".meta"), null);
    t.log.length = 0;
    gold(t).click();
    assert.deepEqual(t.log, ["save", "al aire", "corte"]);
    assert.equal(t.match().enc, tour.eps[i]);
    assert.equal(t.state.active, t.match());
    assert.equal(t.over(0), i < 4 ? "next" : "prize");
  }
  assert.equal(t.slot().tour, null);
  assert.equal(t.channel.waiting(), true);
  t.press("Abrir tu premio");
  assert.equal(t.title(), "¡Tu premio!");
  const had = t.state.bag.length;
  t.press("Saltar");
  assert.equal(t.channel.waiting(), false);
  assert.equal(t.state.bag.length, had, "abrir no entrega otra vez");
  assert.equal(t.log.at(-1), "reward");
  t.panel.querySelector(".lenti").click();
  assert.ok(t.panel.querySelector(".lenti").classList.contains("flip"));
  t.press("Ver en el álbum");
  t.press("Sintonizar otra");
  assert.equal(t.title(), "Canal 99");
  t.press("Volver");
  assert.equal(t.log.at(-1), "a jugar");
});

// Una cuenta con un programa sintonizado y en la mesa.
function onAir(opts) {
  const t = rig(opts);
  t.channel.open();
  t.press("Sintonizar");
  gold(t).click();
  t.log.length = 0;
  return t;
}

test("perder da una revancha; perderla corta la señal y se lleva el comercial", () => {
  const t = onAir();
  t.slot().tour.ad = "rayos";
  assert.equal(t.over(1), "rematch");
  assert.equal(t.match().lost, null);
  t.press("Revancha");
  assert.ok(t.log.includes("revancha conocida"), "directo a la mesa");
  assert.ok(!t.log.includes("corte"));
  assert.equal(t.over(1), "off");
  assert.equal(t.match().lost, "rayos");
  assert.equal(t.slot().tour, null);
});

test("un comercial al aire sin estrenar vuelve a su lugar", () => {
  const t = onAir();
  t.match().mods.canal99.ad = "pegatodo";
  t.over(0);
  assert.equal(t.match().back, "pegatodo");
  assert.equal(t.slot().tour.ad, "pegatodo");
});

test("salir con el regalo a medias: espera, o se va contigo si ya elegiste", () => {
  const t = onAir();
  t.over(0);
  const { tour } = t.slot(),
    { pair } = tour.gift;
  t.press("Salir");
  assert.equal(t.log.at(-1), "home");
  assert.deepEqual(tour.gift.pair, pair, "sigue esperando");
  t.channel.open();
  t.press("Seguir viendo");
  assert.equal(t.title(), "¡Ganaste!");
  assert.equal(t.panel.querySelector(".placa"), null);
  assert.deepEqual(
    t.panel.querySelectorAll(".ad").map((b) => b.dataset.ad),
    pair,
  );
  t.panel.querySelector(".ad").click();
  t.press("Salir");
  assert.equal(tour.ad, pair[0]);
  assert.equal(tour.seen, 1);
  t.channel.open();
  t.press("Seguir viendo");
  assert.ok(t.panel.querySelector(".regla"), "directo al programa");
});

test("un resultado retomado al recargar no vibra", () => {
  const t = onAir();
  t.over(0, true);
  assert.deepEqual(t.log.slice(0, 1), ["fin next"]);
  assert.ok(t.log.at(-1).startsWith("» "));
});

test("la pausa: seguir después guarda el programa como estaba", () => {
  const t = onAir(),
    m = t.match(),
    { rule, how, extra, exits } = t.channel.pause(m);
  assert.ok(rule);
  assert.match(how, /6 tiros por lado/);
  assert.equal(extra, "");
  exits[0][1]();
  assert.deepEqual(t.log, ["sin mesa", "save", "home"]);
  assert.equal(t.state.active, null);
  assert.equal(t.slot().parked, m);
  t.log.length = 0;
  t.channel.open();
  assert.deepEqual(t.log, ["save", "de vuelta"]);
  assert.equal(t.state.active, m);
  assert.equal(t.slot().parked, null);
});

test("la pausa: rendirse es perder, y se guarda antes de decirlo", () => {
  const t = onAir(),
    [text, quit] = t.channel.pause(t.match()).exits[1];
  assert.equal(text, "Rendirse");
  assert.match(t.channel.pause(t.match()).warning, /revancha/);
  quit();
  assert.deepEqual(t.log.slice(0, 3), ["sin mesa", "fin rematch", "save"]);
  assert.equal(t.slot().tour.again, 0);
});

test("Tito: su cortinilla y su pausa traen las tres mangas", () => {
  const t = rig();
  t.channel.open();
  t.press("Sintonizar");
  Object.assign(t.slot().tour, { at: 4, seen: 4 });
  t.channel.open();
  t.press("Seguir viendo");
  assert.ok(t.panel.classList.contains("envivo"));
  assert.equal(t.panel.querySelectorAll(".repaso li").length, 3);
  t.press("¡Que empiece el show!");
  const m = t.match();
  assert.equal(m.enc, "tito");
  m.fmt.series.manga = 1;
  const { extra } = t.channel.pause(m);
  assert.match(extra, /class="done".*class="now".*class=""/);
});

test("la despedida: una vez, con y sin movimiento", () => {
  for (const reduce of [true, false]) {
    mock.timers.enable({ apis: ["setTimeout"] });
    const t = rig({ reduce });
    t.channel.open();
    t.slot().found = [...SERIES];
    t.channel.open();
    assert.equal(t.title(), "Fin de transmisión");
    assert.equal(t.panel.querySelectorAll(".byes li").length, SERIES.length);
    t.press("Apagar la tele");
    if (!reduce) {
      assert.equal(t.title(), "Fin de transmisión");
      assert.equal(document.body.children.length, 1);
      mock.timers.tick(1700);
    }
    assert.equal(document.body.children.length, 0);
    assert.equal(t.slot().memento.shown, true);
    assert.equal(t.state.bag.filter((d) => d.id === 56).length, 1);
    t.channel.open();
    assert.equal(t.title(), "Canal 99", "ya se despidió");
    mock.timers.reset();
  }
});

test("un premio cuyo tazo no está no atora el canal", () => {
  const t = rig();
  t.channel.open();
  t.slot().prize = { tour: 1, uid: 999, opened: false };
  t.log.length = 0;
  t.channel.open();
  assert.deepEqual(t.log, ["save", "home"]);
  assert.equal(t.slot().prize, null);
});
