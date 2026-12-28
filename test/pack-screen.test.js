// La pantalla del sobre y su reloj (src/ui/pack.js), sobre el DOM mínimo de
// dom.js: qué se guarda antes de mostrar, cuándo salen las acciones y qué
// dice el botón del sobre gratis. El gesto y la caída, en mobile.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage, element } from "./dom.js";
import { createPack } from "../src/ui/pack.js";
import { ready } from "../src/match/physics.js";
import { DAY, fresh } from "../src/collection.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
await ready;

const NOW = Date.UTC(2026, 11, 28, 12);
function rig({ last, store = null, reduce = false } = {}) {
  const s = stage(),
    log = [],
    state = { ...migrate(fresh(seeded(1)), seeded(1)), last };
  const packs = createPack({
    ...{ state, store, kit: s.kit, panel: s.panel },
    save: () => log.push("save"),
    screen: (...a) => (log.push("screen"), s.screen(...a)),
    feel: (cue) => log.push(cue),
    reduce: { matches: reduce },
    concrete: () => ({ toDataURL: (type, q) => type + q }),
    load: (fn) => (log.push("load"), fn),
    home: () => log.push("home"),
    album: () => log.push("album"),
  });
  return { ...s, log, state, packs };
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// La caída, cuadro a cuadro y sin esperar al reloj.
const frames = () => {
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  globalThis.cancelAnimationFrame = clearTimeout;
};

test("sobre: se guarda antes de mostrarlo, y se abre con un toque en la tira", async () => {
  frames();
  mock.timers.enable({ apis: ["Date"], now: NOW });
  const t = rig(),
    had = t.state.bag.length;
  t.packs.open();
  assert.deepEqual(t.log, ["save", "screen"]);
  assert.equal(t.state.bag.length, had + 3);
  assert.equal(t.title(), "Tu sobre");
  assert.equal(
    t.panel.querySelector(".plane").style.getPropertyValue("--floor"),
    "url(image/jpeg0.8)",
  );
  assert.ok(t.button("Ver álbum").hidden, "las salidas, al final");
  const packet = t.panel.querySelector(".packet");
  // Un arrastre corto no la rompe; un toque, sí, y una sola vez.
  packet.onpointerdown({ clientX: 0, pointerId: 1 });
  packet.onpointermove({ clientX: 30 });
  assert.equal(packet.style.getPropertyValue("--rip"), "0.3");
  packet.onpointerup({ clientX: 30 });
  assert.equal(packet.style.getPropertyValue("--rip"), "0");
  assert.ok(!packet.classList.contains("torn"));
  packet.onpointerdown({ clientX: 0, pointerId: 1 });
  packet.onpointermove({ clientX: 60 });
  assert.ok(packet.classList.contains("torn"));
  assert.equal(t.log.filter((x) => x === "tear").length, 1);
  await wait(700);
  assert.equal(t.panel.querySelectorAll(".tz").length, 3);
  // Los que ya cayeron de cara salieron solos; los demás, al tocarlos.
  for (let i = 0; i < 400; i++) {
    if (t.panel.querySelectorAll(".tags em").length === 3) break;
    const up = t.panel.querySelector(".lift");
    if (up) up.click();
    else if (i % 40 === 39)
      t.panel
        .querySelectorAll(".tz")
        .find((x) => !x.classList.contains("shown"))
        ?.click();
    await wait(10);
  }
  assert.equal(t.panel.querySelectorAll(".tags em").length, 3);
  assert.equal(t.button("Ver álbum").hidden, false);
  assert.equal(
    t.panel.querySelector(".hint").textContent,
    "El próximo sobre llega en 24 h",
  );
  t.press("Ver álbum");
  assert.equal(t.log.at(-1), "album");
  // El sobre del día ya se abrió: otro intento regresa al inicio.
  t.packs.open();
  assert.equal(t.log.at(-1), "home");
  assert.equal(t.state.bag.length, had + 3);
  mock.timers.reset();
});

test("sobre: el regalo y el de maestría no gastan el del día", () => {
  const t = rig();
  t.packs.open("gift");
  assert.equal(t.title(), "Tu regalo");
  assert.ok(t.panel.querySelector(".packet").classList.contains("aqua-pack"));
  assert.equal(t.state.last, undefined);
  t.packs.open("gift");
  assert.equal(t.log.at(-1), "home", "el regalo es uno");
  t.packs.open("mastery");
  assert.equal(t.log.at(-1), "home", "sin sobres de logro no hay nada");
});

test("sobre: el botón cuenta el tiempo, se queja antes y luego abre", () => {
  mock.timers.enable({ apis: ["Date", "setInterval", "setTimeout"], now: NOW });
  const t = rig({ last: NOW - DAY + 60000 }),
    seen = [],
    b = element("button");
  t.panel.append(b);
  assert.match(t.packs.wait(), /min$/);
  t.packs.countdown(b, (left) => seen.push(left));
  assert.match(b.getAttribute("aria-label"), /^Siguiente sobre en /);
  b.click();
  assert.equal(t.log.at(-1), "select", "todavía no: se sacude");
  mock.timers.tick(75000);
  assert.equal(seen.at(-1), "");
  assert.equal(b.getAttribute("aria-label"), "Sobre gratis");
  const n = seen.length;
  mock.timers.tick(60000);
  assert.equal(seen.length, n, "listo: deja de contar");
  b.click();
  assert.equal(t.title(), "Tu sobre");
  mock.timers.reset();
});

test("sobre: con el botón fuera de pantalla, el reloj se detiene", () => {
  mock.timers.enable({ apis: ["Date", "setInterval"], now: NOW });
  const t = rig({ last: NOW }),
    seen = [];
  t.packs.countdown(element("button"), (left) => seen.push(left));
  mock.timers.tick(60000);
  assert.equal(seen.length, 1);
  mock.timers.reset();
});

test("sobre: el regalo pendiente se ofrece en el muelle solo con guardado", () => {
  const none = rig(),
    dock = element("div");
  none.packs.gift(dock);
  assert.equal(dock.children.length, 0);
  rig({ store: { read: () => ({}) } }).packs.gift(dock);
  assert.equal(dock.children.length, 1);
});
