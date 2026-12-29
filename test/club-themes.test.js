// C4 · los temas de los examinadores del Club (ADR 0005 §3.7, M9), como
// test/themes.test.js para Canal 99: cada examinador con tema propio tiene
// su mesa, ficha, corte, motivo y firma; el arte es el entregado en
// assets/club/ (en disco, en el paquete del Club y con la medida de la
// especificación); el CSS lo viste dentro de los techos y sin movimiento
// también se lee; y el motivo nunca oye un impacto.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import club from "../src/modes/club/index.js";
import { BASE } from "../src/modes/club/themes.js";
import {
  look,
  largo,
  problems,
  ENTRADA,
  CORTE,
  MOTIF_EVENTS,
} from "../src/present/stage.js";
import { patterns } from "../src/fx/haptic-patterns.js";
import { themes as canal } from "../src/modes/canal99/themes.js";

const { ORDER } = club.config,
  css = club.css,
  themes = club.themes;
// Los examinadores que ya tienen tema (C4 los agrega de a uno).
const dressed = ORDER.filter((id) => Object.hasOwn(themes, id));
const file = (key) => new URL("../" + key, import.meta.url);

// Cada regla de CSS más interna: selector y declaraciones.
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, s, b]) => ({
  sel: s.trim(),
  body: b,
}));
// La animación finita más larga (duración + retraso) de unas reglas, en ms.
const longest = (list) =>
  Math.max(
    0,
    ...list.flatMap(({ body }) =>
      [...body.matchAll(/animation:([^;]+);/g)].flatMap(([, value]) =>
        value
          .split(",")
          .filter((item) => !/infinite/.test(item))
          .map((item) =>
            [...item.matchAll(/(\d*\.?\d+)(ms|s)\b/g)]
              .slice(0, 2)
              .reduce(
                (ms, [, n, unit]) => ms + (unit === "s" ? n * 1000 : +n),
                0,
              ),
          ),
      ),
    ),
  );
// Ancho, alto y alfa de un WebP (su cabecera RIFF).
function webp(key) {
  const b = readFileSync(file(key)),
    kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X")
    return {
      w: 1 + b.readUIntLE(24, 3),
      h: 1 + b.readUIntLE(27, 3),
      alpha: !!(b[20] & 0x10),
    };
  if (kind === "VP8L") {
    const v = b.readUInt32LE(21);
    return {
      w: 1 + (v & 0x3fff),
      h: 1 + ((v >> 14) & 0x3fff),
      alpha: !!((v >> 28) & 1),
    };
  }
  return {
    w: b.readUInt16LE(26) & 0x3fff,
    h: b.readUInt16LE(28) & 0x3fff,
    alpha: false,
  };
}

test("C4 · hay al menos un examinador con tema, en el orden de la especificación", () => {
  assert.ok(dressed.length >= 1);
  // El Coleccionista primero; después, en orden (sin huecos).
  assert.deepEqual(dressed, ORDER.slice(0, dressed.length));
  // Los que faltan juegan en la sala de admisión.
  for (const id of ORDER)
    assert.equal(
      club.encounters[id].theme,
      dressed.includes(id) ? id : BASE,
      id,
    );
});

test("C4 · cada examinador: tema completo y válido, con su firma", () => {
  for (const id of dressed) {
    const t = look(themes, id);
    assert.deepEqual(problems(t, { feels: patterns }), [], id);
    assert.equal(t.css, "c-" + id);
    for (const k of [
      "palette",
      "floor",
      "portrait",
      "border",
      "mark",
      "intro",
      "cut",
      "sting",
      "feel",
      "motif",
      "outro",
    ])
      assert.ok(t[k], id + ": sin " + k);
    // El papel del Club no usa el marco de tele de Canal 99.
    assert.equal(t.intro.frame, undefined, id);
    assert.ok(t.intro.entrada <= ENTRADA && t.cut.ms <= CORTE, id);
    assert.ok(largo(t.sting) * 1000 <= t.intro.entrada, id + ": sting");
    assert.ok(Object.hasOwn(patterns, t.feel), id + ": háptico");
    // El motivo solo oye turno y cierre; el remate, ganar y perder.
    for (const type of Object.keys(t.motif.on))
      assert.ok(MOTIF_EVENTS.includes(type), id + ": " + type);
    assert.ok(t.outro.win && t.outro.lose, id + ": remate");
    assert.notEqual(t.outro.win, t.outro.lose, id);
  }
});

test("C4 · el arte de cada examinador es el entregado, con su medida", () => {
  const llaves = club.assets.llaves;
  for (const id of dressed) {
    const t = look(themes, id);
    assert.equal(t.floor, `assets/club/floors/${id}.webp`);
    assert.equal(t.portrait, `assets/club/fichas/${id}.webp`);
    assert.equal(t.border, `assets/club/bordes/${id}.webp`);
    assert.equal(t.mark, `assets/club/marcas/${id}.svg`);
    for (const key of [t.floor, t.portrait, t.border, t.mark, t.motif.asset])
      assert.ok(existsSync(file(key)), key);
    // Los WebP entran al paquete del Club (M12, §3.11).
    for (const key of [t.floor, t.portrait, t.border])
      assert.ok(llaves.test(key), key);
    // La medida de la spec de arte (HANDOFF, «El Club: arte entregado»).
    assert.deepEqual(webp(t.floor), { w: 1024, h: 1024, alpha: false });
    assert.deepEqual(webp(t.border), { w: 1024, h: 1024, alpha: true });
    assert.deepEqual(webp(t.portrait), { w: 1024, h: 1280, alpha: true });
  }
});

test("C4 · cada examinador es distinto: look, corte, háptico, sting y remates", () => {
  const all = dressed.map((id) => look(themes, id));
  const distinct = (f) => new Set(all.map(f)).size === all.length;
  assert.ok(distinct((t) => t.intro.look));
  assert.ok(distinct((t) => t.cut.kind));
  assert.ok(distinct((t) => t.feel));
  assert.ok(distinct((t) => JSON.stringify(t.sting)));
  assert.ok(distinct((t) => t.outro.win + t.outro.lose));
  // Ni una cortinilla de Canal 99 repetida.
  const tv = Object.values(canal).map((t) => JSON.stringify(t.sting));
  for (const t of all) assert.ok(!tv.includes(JSON.stringify(t.sting)));
});

test("C4 · el CSS de cada examinador viste ficha, corte, motivo y remates", () => {
  for (const id of dressed) {
    const t = look(themes, id),
      c = "c-" + id,
      own = (s) => rules.filter((r) => r.sel.includes(s));
    assert.ok(own(`section.${c}`).length, id + ": ficha");
    assert.ok(own(`section.expediente.${c}`).length, id + ": papel");
    assert.ok(own(`#corte.${c}`).length, id + ": corte");
    assert.ok(own(`.motivo-mesa.${c}`).length, id + ": motivo");
    for (const entry of Object.values(t.motif.on)) {
      const cue = typeof entry === "string" ? entry : entry.cue;
      assert.ok(own(`.motivo-mesa.${c}[data-cue="${cue}"]`).length, cue);
    }
    for (const outro of [t.outro.win, t.outro.lose])
      assert.ok(own(`.motivo-mesa.${c}[data-outro="${outro}"]`).length, outro);
    // El borde entregado, por la variable que pone hub.js.
    assert.match(css, new RegExp(`var\\(--club-borde-${id}\\b`));
    // Nada del motivo ni del corte recibe un toque: el corte es de
    // src/ui/cortinilla.css (#corte) y el motivo lleva pointer-events en línea
    // (stage.js); aquí no se les da ninguno.
    for (const r of [...own(`#corte.${c}`), ...own(`.motivo-mesa.${c}`)])
      assert.doesNotMatch(r.body, /pointer-events:\s*(auto|all)/, r.sel);
  }
});

test("C4 · ninguna ficha alarga la espera y el corte cabe en su techo", () => {
  for (const id of dressed) {
    const t = look(themes, id),
      c = "c-" + id,
      ficha = longest(rules.filter((r) => r.sel.includes(`section.${c}`))),
      cut = longest(rules.filter((r) => r.sel.includes(`#corte.${c}`)));
    assert.ok(ficha > 0 && ficha <= t.intro.entrada, id + ": ficha " + ficha);
    assert.ok(cut > 0 && cut <= t.cut.ms, id + ": corte " + cut);
    // Los cues y remates del motivo son cortos (menos de un segundo) y
    // no se repiten solos.
    const motif = rules.filter((r) => r.sel.includes(`.motivo-mesa.${c}`));
    assert.ok(longest(motif) <= 1000, id + ": motivo " + longest(motif));
    for (const r of motif) assert.doesNotMatch(r.body, /infinite/, r.sel);
  }
});

test("C4 · con movimiento reducido no se mueve nada y el corte es un fundido", () => {
  const reduced = css
    .split("@media (prefers-reduced-motion: reduce)")
    .slice(1)
    .join("");
  for (const id of dressed) {
    const c = "c-" + id;
    assert.match(reduced, new RegExp(`#corte\\.${c}[^}]*c-funde`), id);
    for (const sel of [`.motivo-mesa.${c}`, `section.${c}`])
      assert.ok(reduced.includes(sel), id + ": " + sel);
    assert.match(reduced, /animation: none !important/);
  }
  // El fundido es de la cortinilla de todos.
  const hoja = readFileSync(
    new URL("../src/ui/cortinilla.css", import.meta.url),
    "utf8",
  );
  assert.match(hoja, /@keyframes c-funde/);
});

test("C4 · solo se animan transform y opacity", () => {
  const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?)\n\}/g)];
  assert.ok(frames.length > 0);
  for (const [, name, body] of frames) {
    const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map(([, p]) => p);
    for (const p of props)
      assert.ok(["transform", "opacity"].includes(p), name + ": " + p);
  }
});
