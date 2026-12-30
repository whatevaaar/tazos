// Tu lanzador al caer después del golpe (ADR 0002): con el motor real, un
// pulso por tiro, en el paso en que aterriza. El aterrizaje se mide aparte,
// por el salto de su velocidad, sin preguntarle a los contactos.
import test from "node:test";
import assert from "node:assert/strict";
import { ready, types } from "../src/match/physics.js";
import { open } from "../src/match/engine.js";
import { createHaptics } from "../src/fx/haptics.js";
import { contactCue, patterns } from "../src/fx/haptic-patterns.js";
import { estilo } from "../src/nativo/vibra.js";

await ready;

const NAMES = ["plastic", "jumbo", "metal"];
const STEP = 1000 / 240;
const LIP = { x: 0, z: 0.8, p: 0.7, tilt: 0.75 };

// Un tiro como lo cuenta game.js: qué vibró, en qué paso, y qué pasó.
function shot(intent, { spots, table = [0, 1, 2], walls = false } = {}) {
  const m = { table: table.map((k) => ({ k })), won: [[], []], turn: 0 },
    pulses = [],
    events = [];
  let time = 0,
    step = 0,
    hit = 0,
    struck = false;
  const haptics = createHaptics(
    {
      available: true,
      stop() {},
      play: (p, event) => pulses.push({ event, step, ms: p[0] }),
    },
    () => time,
  );
  const e = open(m, {
    mods: [{ world: () => ({ walls, spots }) }],
    on(type, d) {
      if (type !== "contact") return;
      events.push({ ...d, step });
      const cue = contactCue(d.event, d.impulse, d.kind, hit);
      if (!cue) return;
      if (d.event === "hit") hit = cue.strength;
      haptics.play(cue.event, { strength: cue.strength });
    },
  });
  e.ready();
  e.fire(e.throw({ angle: 0, kind: 0, ...LIP, ...intent }, null));
  let before = 0,
    fell = null;
  for (let done = false; !done;) {
    step++;
    time += STEP;
    done = e.step();
    const v = e.shot.isEnabled() ? e.shot.linvel().y : 0;
    // El salto del golpe mismo no cuenta: ahí la velocidad vuelve a empezar.
    if (struck && fell === null && before < -1 && v > before + 0.5) fell = step;
    before = v;
    struck ||= hit > 0;
  }
  const { n } = e.settle();
  e.close();
  const of = (name) => events.filter((x) => x.event === name);
  return { pulses, of, fell, n };
}
const landings = (s) => s.pulses.filter((p) => p.event.startsWith("land-"));

test("después del golpe se siente caer a tu lanzador, una vez y a tiempo", () => {
  const seen = { flips: 0, blanks: 0 };
  for (const kind of [0, 1, 2])
    for (const p of [0.3, 0.6, 1])
      for (const z of [0, 0.4, 0.8, -0.8]) {
        const s = shot({ kind, p, z }),
          at = `${NAMES[kind]} p ${p} z ${z}`;
        assert.equal(s.of("hit").length, 1, at);
        assert.equal(landings(s).length, 1, at);
        assert.equal(landings(s)[0].event, "land-" + NAMES[kind], at);
        assert.equal(landings(s)[0].step, s.fell, at);
        // Golpe y caída, nada más: ni rodar, ni deslizar, ni las otras.
        const after = s.pulses.filter((q) => q.step >= s.of("hit")[0].step);
        assert.equal(after.length, 2, at);
        seen[s.n ? "flips" : "blanks"]++;
      }
  assert.ok(seen.flips && seen.blanks, "con captura y sin ella");
});

test("cae sobre otra chapa, o tras rebotar en la pared: también", () => {
  // El rebote lo lleva hacia +z: ahí espera otra chapa.
  const spots = [
    { x: 0, z: 0, level: 0 },
    { x: 0, z: 2.6, level: 0 },
  ];
  const onPiece = [0.3, 0.5, 0.7, 0.9].map((p) =>
    shot({ p }, { spots, table: [0, 1] }),
  );
  for (const s of onPiece) assert.equal(landings(s)[0].step, s.fell);
  assert.ok(
    onPiece.some((s) => !s.of("floor").some((f) => f.step === s.fell)),
    "alguna cayó en la chapa y no en el piso",
  );
  const bank = shot({ z: -3.4, p: 0.8, tilt: 0.6 }, { walls: true });
  assert.equal(bank.of("hit").length, 1);
  assert.deepEqual(
    landings(bank).map((q) => q.step),
    [bank.fell],
  );
});

test("un fallo al piso se siente como siempre y no es una caída", () => {
  for (const kind of [0, 1, 2]) {
    const s = shot({ kind, x: 6 });
    assert.equal(s.of("hit").length, 0);
    assert.equal(s.of("land").length, 0);
    assert.deepEqual(
      s.pulses.map((p) => p.event),
      ["floor"],
    );
  }
});

test("la caída: más suave que el golpe, y nunca imperceptible", () => {
  const ms = (cue, level = 1) =>
    Math.round(patterns[cue.event].pulses[0] * cue.strength * level);
  const tap = { LIGHT: 0, MEDIUM: 1, HEAVY: 2 };
  for (const kind of [0, 1, 2]) {
    const mass = types[kind][1],
      land = (speed, hit) => contactCue("land", speed * mass, kind, hit);
    assert.ok(land(16, 1).strength > land(9, 1).strength, "según la caída");
    for (const impulse of [30, 40, 65, 120]) {
      const hit = contactCue("hit", impulse, kind),
        down = land(16, hit.strength);
      assert.ok(ms(down) < ms(hit), NAMES[kind] + " " + impulse);
      assert.ok(ms(down) >= 12);
      // En iPhone, un golpe menos fuerte.
      if (estilo(ms(hit)) !== "LIGHT")
        assert.ok(tap[estilo(ms(down))] < tap[estilo(ms(hit))]);
    }
  }
});
