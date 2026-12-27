// El shell del Club (ADR 0005 §3.1 `hub`, C3): el expediente, las hojas del
// intento y la partida en vivo sobre la mesa de game.js. Las vistas son
// puras (view.js) y las pantallas, las de todos (src/ui/screens.js); esto
// decide qué sigue y cuándo se guarda. game.js lo crea una vez con lo que
// necesita de la mesa (`host`) y le pregunta en sus puntos de partida
// (owns, foe, launcher, line, hud, pause, heard, settled): una prueba del
// Club usa el render, la cámara, el HUD y el escenario de siempre.
//
// host = {
//   state()       el estado (game.js lo reemplaza al restaurar)
//   save()        lo escribe
//   paint(page, on)  pinta una página de screens.js con sus acciones
//   panel         el <section> de las pantallas
//   kit           el de las pantallas (url, token, art…)
//   table(m)      pone la partida en la mesa (match = m; board()), o la
//                 quita con null
//   turnReady()   el turno siguiente: ready() del motor y luego guarda
//   notice(t)     la línea de avisos bajo la mesa
//   say(event)    el examinador habla
//   feel(cue, o)  háptico (ADR 0002)
//   home()        el inicio
//   back()        la lista de modos («A jugar»)
//   escena        (C4) el escenario (src/present/stage.js): viste la ficha
//                 de la prueba con el tema del examinador y hace su corte
// }
//
// Guardado (riesgos de C1 y M10):
// - La prueba se guarda con la mesa lista para el turno: turnReady (ready()
//   y después save()). Entre el reposo de un tiro y el turno siguiente no se
//   guarda nada, salvo la liquidación (commit), que ya no deja partida.
// - commit y choose se guardan antes de mostrar su hoja; la llave `once` de
//   la primera hoja, antes de pintarla. Recargar no repite nada.
// - `run.live` dice que el intento está en la mesa: al arrancar, game.js
//   retoma la prueba (y un tiro a medias se resuelve igual, replay). Salir y
//   seguir después la deja guardada con `live` en false.
import * as screens from "../../ui/screens.js";
import { speak } from "../../match/opponent.js";
import { look } from "../../present/stage.js";
import { HOUSE, ORDER } from "./config.js";
import { ID, of } from "./match.js";
import { encounters } from "./encounters.js";
import { themes } from "./themes.js";
import * as run from "./run.js";
import * as view from "./view.js";
import * as socio from "./socio.js";

export function shell(host) {
  const s = () => host.state(),
    slot = () => run.slot(s()),
    // Sin crear el slot: mientras nadie entra, el guardado no cambia.
    raw = () => s().progress?.[ID] ?? null,
    now = () => Date.now(),
    seed = () => (Math.random() * 0x7fffffff) | 0;
  let notes = [],
    wait = null,
    ending = null;
  const paint = (page, on) => {
    clearTimeout(wait);
    host.paint(page, on);
  };

  // El papel de las hojas, y los bordes de los examinadores para su motivo
  // (temas/): sus WebP llegan con el paquete del Club, así que se ponen al
  // entrar, ya pasada la puerta.
  function paper() {
    const root = host.panel.ownerDocument.documentElement,
      set = (k, key) => {
        const u = key && host.kit.art(key);
        if (u) root.style.setProperty("--club-" + k, "url(" + u + ")");
      };
    for (const [k, key] of Object.entries(view.papel)) set(k, key);
    for (const [id, t] of Object.entries(themes)) set("borde-" + id, t.border);
  }
  // El tema del examinador de la prueba en curso (o null).
  const theme = (r) =>
    r ? look(themes, encounters[ORDER[r.at]]?.theme) : null;

  // ── El expediente ──────────────────────────────────────────────────────
  function hub(tab = null) {
    paper();
    const p = slot();
    paint(view.hub(p, host.kit, tab), {
      begin,
      sheet,
      resume,
      approved,
      back: host.back,
    });
    for (const b of host.panel.querySelectorAll("[data-tab]"))
      b.onclick = () => hub(+b.dataset.tab);
    for (const b of host.panel.querySelectorAll("[data-credencial]"))
      b.onclick = credencial;
  }
  // C5: la credencial del socio, para volver a consultarla.
  function credencial() {
    paper();
    const page = socio.credencial(slot(), host.kit);
    if (!page) return hub();
    paint(page, { hub: () => hub() });
    socio.wire(host.panel);
  }
  // Entrar al Club (ya pasada su puerta): el expediente, o el premio que
  // quedó por elegir.
  function open() {
    const p = slot();
    host.save();
    if (p.run?.done) return approved();
    hub();
  }
  function begin() {
    run.begin(s(), { seed: seed(), now: now() });
    host.save();
    sheet();
  }
  // La hoja entre pruebas. La primera explica las reglas: su llave se
  // guarda antes de pintarla, así una recarga no la repite.
  function sheet() {
    paper();
    const b = run.between(s());
    if (!b) return hub();
    if (b.rules) {
      run.seen(s(), b.rules);
      host.save();
    }
    paint(screens.runSheet(view.between(b, slot()), host.kit), {
      intro,
      hub: () => hub(),
    });
  }
  function intro() {
    const r = slot().run;
    if (!r || r.match || r.done) return hub();
    paint(screens.introScreen(view.intro(r), host.kit), {
      enter,
      hub: () => hub(),
    });
    // C4: la ficha vestida con el tema del examinador (stage.intro la
    // vuelve cortinilla; sigue siendo papel del expediente).
    if (host.escena?.intro(host.panel, theme(r)))
      host.panel.classList.add(view.TONE);
  }
  // A la mesa: la prueba nueva (o la que estaba a medias). Se guarda en
  // turnReady, con la mesa lista.
  function enter() {
    const m = run.match(s());
    if (!m) return hub();
    slot().run.live = true;
    host.table(m);
    // El corte del examinador a su mesa: no recibe toques y se va solo.
    const doc = host.panel.ownerDocument;
    host.escena?.cut(
      doc.getElementById("corte"),
      theme(slot().run),
      host.panel,
    );
    host.notice(
      "Prueba " + (slot().run.at + 1) + " de " + view.TOTAL + " · abres tú",
    );
    host.say("start");
  }
  function resume() {
    const r = slot().run;
    if (!r?.match) return hub();
    r.live = true;
    paper();
    host.table(r.match);
    host.notice("De vuelta en la prueba " + (r.at + 1));
  }
  // ¿Hay una prueba en la mesa para retomar al arrancar?
  const live = () => !!(raw()?.run?.live && raw().run.match);

  // ── Resultados ─────────────────────────────────────────────────────────
  function failed() {
    paper();
    const last = slot().last;
    if (!last) return hub();
    paint(screens.runSheet(view.failed(last), host.kit), {
      // Inmediato y con semilla nueva: otro folio, la misma primera hoja
      // (sin reglas: ya se vieron).
      retry: begin,
      home: host.home,
    });
    host.feel("defeat", { ui: true });
  }
  // APROBADO, la iniciación (C5, socio.js): la hoja recibe el sello, se
  // perfora la credencial y entra a la carpeta; luego el tazo del Club y,
  // al final, el tazo del saldo. La membresía y el Eclipse ya se guardaron
  // al liquidar (run.commit): recargar en cualquier paso vuelve aquí y no
  // entrega nada otra vez.
  function approved() {
    paper();
    const p = slot();
    if (!p.run?.done) return hub();
    paint(screens.runSheet(view.approved(p), host.kit), { tazo });
    host.feel("victory", { ui: true });
  }
  function tazo() {
    if (!slot().run?.done) return hub();
    paint(screens.rewardReveal(socio.tazo(), host.kit), { pick });
    socio.wire(host.panel);
    host.feel("reveal", { ui: true });
  }
  function pick() {
    const p = slot();
    if (!p.run?.done) return hub();
    paint(screens.rewardReveal(view.pick(p), host.kit), {
      keep(i) {
        const d = p.run.pool[i];
        if (!d) return;
        run.choose(s(), i, { now: now() });
        host.save();
        paint(screens.rewardReveal(view.kept(d), host.kit), {
          hub: () => hub(),
          home: host.home,
        });
        host.feel("reveal", { ui: true });
      },
    });
  }

  // ── La mesa ────────────────────────────────────────────────────────────
  const owns = (m) => !!of(m);
  // Lo que la regla del examinador hizo en el tiro: se dice al llegar el
  // turno siguiente (antes, turnReady borraría la línea).
  function heard(type, d) {
    const m = s().progress?.[ID]?.run?.match;
    const t = view.note(type, d, m?.enc);
    if (t) notes.push(t);
  }
  // Después de engine.settle(): el turno siguiente o el fin de la prueba.
  // Nada se guarda antes de ready() (turnReady) salvo la liquidación.
  function settled({ who, n, ids, next }, silent = false) {
    const said = notes;
    notes = [];
    if (next === "go") {
      host.turnReady();
      const m = slot().run.match,
        line =
          n && m.turn === who
            ? (who ? "Repite" : "Vuelves a tirar") + " · +" + n
            : "";
      host.notice([line, ...said].filter(Boolean).join(" · "));
      return;
    }
    // "refill" no llega: el desempate del Club (sudden) es sobre la mesa
    // como está, y el formato solo devuelve "go" o "end".
    // El fin de la prueba: se liquida y se guarda antes de mostrar nada.
    const p = slot(),
      out = run.commit(s(), { now: now() });
    if (p.run) p.run.live = false;
    host.save();
    if (said.length) host.notice(said.join(" · "));
    ending = out;
    const show = { next: sheet, fail: failed, complete: approved }[out];
    if (!show) return;
    wait = setTimeout(
      () => {
        host.table(null);
        show();
      },
      silent ? 0 : 300 + 180 * ids.length + 900,
    );
  }
  // La pausa: salir la deja guardada (live en false) y rendirse es
  // REPROBADO.
  // Ya liquidada (el ☰ mientras caen los últimos tazos): no hay pausa, la
  // hoja sale de una vez (null).
  function pause() {
    const m = slot().run?.match;
    if (!m) {
      clearTimeout(wait);
      host.table(null);
      ({ next: sheet, fail: failed, complete: approved })[ending]?.();
      return null;
    }
    return {
      ...view.pause(m),
      exits: [
        [
          "Salir y seguir después",
          () => {
            slot().run.live = false;
            host.table(null);
            host.save();
            host.home();
          },
        ],
        [
          "Rendirse · REPROBADO",
          () => {
            run.quit(s(), { now: now() });
            host.table(null);
            host.save();
            failed();
          },
        ],
      ],
    };
  }

  return {
    // Hasta la invitación (C2), el Club solo se abre con ?club en la URL.
    visible: () =>
      new URLSearchParams(globalThis.location?.search ?? "").has(ID),
    live,
    open,
    resume,
    owns,
    foe: (m) => of(m)?.opponent ?? null,
    // El lanzador lo presta la casa (config.js HOUSE).
    launcher: (m) => (of(m) ? { id: HOUSE.id, k: HOUSE.k } : null),
    line: (m, event, rand = Math.random) =>
      of(m) ? speak(of(m).opponent.lines, event, rand) : null,
    hud: (m, named) => (of(m) ? view.hud(m, named) : null),
    pause,
    heard,
    settled,
  };
}
