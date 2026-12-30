// La pantalla del sobre y su reloj (src/ui/pack.js), sobre el DOM mínimo de
// dom.js: qué se guarda antes de mostrar, cuándo salen las acciones y qué
// dice el botón del sobre gratis. El gesto y la caída, en mobile.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage, element } from "./dom.js";
import { bindTransformation, createPack } from "../src/ui/pack.js";
import { ready } from "../src/match/physics.js";
import { pour } from "../src/render/pack.js";
import { DAY, fresh } from "../src/collection.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
import { newcomer, welcomeLeft } from "../src/welcome.js";
await ready;

const NOW = Date.UTC(2026, 11, 28, 12);
// disco: el guardado, en texto; guarda(texto): cada escritura.
function rig({ last, store = null, reduce = false, disco, guarda } = {}) {
  const s = stage(),
    log = [],
    state = disco
      ? migrate(JSON.parse(disco))
      : { ...migrate(fresh(seeded(1)), seeded(1)), last };
  const packs = createPack({
    ...{ state, store, kit: s.kit, panel: s.panel },
    save: () => (log.push("save"), guarda?.(JSON.stringify(state))),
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

test("sobre diario: el reloj y sus chapas van en la misma escritura, y no se repite", () => {
  mock.timers.enable({ apis: ["Date"], now: NOW });
  const antes = JSON.stringify(rig().state);
  let disco = antes;
  const abre = () => {
    const t = rig({ disco, guarda: (raw) => (disco = raw) });
    t.packs.open();
    return t;
  };
  const cuantas = (raw) => JSON.parse(raw).bag.length;
  abre();
  assert.equal(JSON.parse(disco).last, NOW);
  assert.equal(cuantas(disco), cuantas(antes) + 3);
  // Recargar y tocarlo otra vez, o en otra pestaña: al inicio, sin chapas.
  const despues = disco,
    otra = abre();
  assert.deepEqual(otra.log, ["home"]);
  assert.equal(disco, despues);
  // Si el teléfono pierde esa escritura, se pierde entera: el sobre vuelve
  // a estar listo, pero sin las chapas del que no quedó.
  disco = antes;
  assert.equal(rig({ disco }).packs.wait(), "");
  abre();
  assert.equal(cuantas(disco), cuantas(antes) + 3);
  mock.timers.reset();
});

test("sobre: se guarda antes de mostrarlo, y se abre con un toque en la tira", async () => {
  frames();
  mock.timers.enable({ apis: ["Date"], now: NOW });
  // La misma caída en cada corrida.
  mock.method(Math, "random", seeded(7));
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
  // Los que ya cayeron de cara salieron solos; los demás, al tocarlos ya
  // quietos. Cada toque es una caída nueva.
  const tags = () => t.panel.querySelectorAll(".tags em").length;
  for (let i = 0, was = ""; tags() < 3; i++) {
    assert.ok(i < 2000, "no se abrió");
    await wait(20);
    const tazos = t.panel.querySelectorAll(".tz"),
      now = tazos.map((x) => x.style.transform).join(),
      up = t.panel.querySelector(".lift");
    if (up) up.click();
    else if (now === was)
      tazos.find((x) => !x.classList.contains("shown"))?.click();
    was = now;
  }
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
  mock.restoreAll();
  mock.timers.reset();
});

// Sin animación la caída entera corre dentro de pour(): un tazo que queda de
// cara avisa antes de que haya escena. Se busca una semilla en que pasa.
test("sobre: con movimiento reducido, un tazo que cae de cara también se abre", async () => {
  const list = [0, 0, 0].map((kind) => ({ kind, r: 1 })),
    lands = (seed) => {
      const up = [];
      const plane = stage().panel;
      pour(plane, list, {
        instant: true,
        rand: seeded(seed),
        onFace: (i) => up.push(i),
      }).stop();
      return up.length;
    };
  let seed = 1;
  while (!lands(seed)) assert.ok(++seed < 500, "ninguna cae de cara");
  const t = rig({ reduce: true }),
    random = Math.random;
  // Tres de plástico, como los de la búsqueda.
  Math.random = () => 0.5;
  t.packs.open();
  assert.ok(t.state.bag.slice(-3).every((d) => d.k === 0));
  const packet = t.panel.querySelector(".packet");
  packet.onpointerdown({ clientX: 0, pointerId: 1 });
  packet.onpointerup({ clientX: 0 });
  Math.random = seeded(seed);
  try {
    await wait(20);
  } finally {
    Math.random = random;
  }
  assert.ok(t.panel.querySelector(".lift"), "el que cayó de cara sale solo");
  for (let i = 0; i < 20; i++) {
    const up = t.panel.querySelector(".lift");
    if (up) up.click();
    else
      t.panel
        .querySelectorAll(".tz")
        .find((x) => !x.classList.contains("shown"))
        ?.click();
  }
  assert.equal(t.panel.querySelectorAll(".tags em").length, 3);
  assert.equal(t.button("Menú principal").hidden, false, "hay salida");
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

// Rompe el sobre y voltea sus tazos hasta que salen las acciones.
async function openAll(t) {
  const packet = t.panel.querySelector(".packet");
  packet.onpointerdown({ clientX: 0, pointerId: 1 });
  packet.onpointerup({ clientX: 0 });
  await wait(20);
  for (let i = 0; i < 40; i++) {
    const up = t.panel.querySelector(".lift");
    if (up) up.click();
    else
      t.panel
        .querySelectorAll(".tz")
        .find((x) => !x.classList.contains("shown"))
        ?.click();
  }
}

test("bienvenida: van antes que el diario, uno tras otro, y se puede salir", async () => {
  const t = rig({ last: Date.now(), reduce: true }),
    b = element("button"),
    seen = [];
  newcomer(t.state);
  t.packs.countdown(b, (...a) => seen.push(a));
  assert.deepEqual(seen, [["", 3]], "aunque el diario espere");
  assert.match(b.getAttribute("aria-label"), /bienvenida, quedan 3$/);
  b.click();
  assert.equal(t.title(), "Bienvenida");
  assert.equal(welcomeLeft(t.state), 2);
  assert.deepEqual(
    t.log.slice(-2),
    ["save", "screen"],
    "guardado y luego visto",
  );
  await openAll(t);
  assert.match(t.panel.querySelector(".hint").textContent, /diario sigue/);
  assert.equal(t.button("Menú principal").hidden, false);
  t.press("Abrir otro · quedan 2");
  assert.equal(welcomeLeft(t.state), 1);
  t.press("Abrir otro · queda 1");
  assert.equal(t.button("Abrir otro"), undefined, "era el último");
  assert.equal(t.button("Ver álbum").className, "gold");
  t.packs.countdown(b, (...a) => seen.push(a));
  assert.match(seen.at(-1)[0], /h/, "el diario sigue en su espera");
  assert.equal(seen.at(-1)[1], 0);
});

test("bienvenida: si otra pestaña abrió uno, se recarga sin abrir nada", () => {
  const ahead = { welcome: { left: 2, special: false } },
    t = rig({ store: { read: () => ahead } });
  newcomer(t.state);
  const was = globalThis.location,
    had = t.state.bag.length;
  let reloads = 0;
  globalThis.location = { reload: () => reloads++ };
  try {
    t.packs.open("welcome");
  } finally {
    globalThis.location = was;
  }
  assert.equal(reloads, 1);
  assert.equal(t.state.bag.length, had);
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

test("La transformación del sobre no consume el siguiente toque corto", () => {
  const disc = { setPointerCapture: mock.fn() };
  const event = {
    button: 0,
    isPrimary: true,
    pointerId: 3,
    stopPropagation: mock.fn(),
    preventDefault: mock.fn(),
  };
  const feel = mock.fn();
  let held = true;
  bindTransformation(
    disc,
    {
      press: (_, done) => {
        if (held) done();
      },
      release: () => held,
    },
    feel,
  );
  disc.oncontextmenu(event);
  assert.equal(event.preventDefault.mock.callCount(), 1);
  disc.onpointerdown({ ...event, isPrimary: false });
  disc.onpointerdown(event);
  assert.equal(disc.setPointerCapture.mock.callCount(), 1);
  assert.equal(feel.mock.callCount(), 1);
  disc.onpointerup(event);
  held = false;
  disc.onlostpointercapture(event);
  disc.onclick(event);
  assert.equal(event.stopPropagation.mock.callCount(), 1);
  disc.onpointerdown(event);
  disc.onpointerup(event);
  disc.onclick(event);
  assert.equal(event.stopPropagation.mock.callCount(), 1);
});
