import { mostrador } from "./mostrador.js";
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
//   con           (C2) las puertas de src/activos.js: con[ID](abre) envuelve
//                 una pantalla del Club; con[ID].ready() y .precarga()
//   sound(i, v, r)  (C2) un sonido del juego (fx/effects.js)
// }
//
// La invitación (C2, unlock.js y carta.js):
// - Se evalúa tras cada evento del bus (el registro) y además en mail(),
//   que game.js llama desde home(): el punto seguro, después de los
//   resultados y de un premio de Canal 99 sin abrir. Un perfil de antes de
//   C2 que ya cumplía recibe la carta así, en el inicio.
// - La carta solo se muestra con el paquete del Club listo (con[ID].ready):
//   abrirla y no poder entrar sería peor. Mientras tanto, con una carta por
//   mostrar, un intento en curso o siendo socio, se pide en segundo plano (precarga); si llega
//   con el jugador en el inicio, la carta aparece ahí.
// - Se guarda entregada antes de pintarla y abierta antes de animar la
//   apertura. Entregada y sin abrir, sale una vez por sesión en el inicio y
//   siempre en su tarjeta y en «A jugar» («Una carta para ti»). Abierta, el
//   Club queda ahí para siempre (portada.js).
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
import { sealed } from "./ritual.js";
import { trato, moneda, firmar } from "./gestos.js";
import { VERSION_VIDAS, cobrar } from "./vidas.js";
import { oferta, decidir, propuesta } from "./pacto.js";
import { contorno, fondo, marcasMesa, sleeves, effect } from "./mesa.js";
import * as screens from "../../ui/screens.js";
import { speak } from "../../match/opponent.js";
import { look } from "../../present/stage.js";
import { on } from "../../progress/bus.js";
import { EVENTS } from "../../progress/conditions.js";
import { HOUSE, ORDER } from "./config.js";
import { ID, of } from "./match.js";
import { encounters } from "./encounters.js";
import { themes } from "./themes.js";
import * as run from "./run.js";
import * as view from "./view.js";
import * as ficha from "./ficha.js";
import * as socio from "./socio.js";
import * as unlock from "./unlock.js";
import * as carta from "./carta.js";
import * as portada from "./portada.js";

// ?club en la URL: el flag de desarrollo y de los e2e (C3). Abre el Club
// sin invitación; un jugador no lo tiene.
const dev = () =>
  new URLSearchParams(globalThis.location?.search ?? "").has(ID);
const reduced = () =>
  !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function shell(host) {
  const s = () => host.state(),
    slot = () => run.slot(s()),
    // Sin crear el slot: mientras nadie entra, el guardado no cambia.
    raw = () => s().progress?.[ID] ?? null,
    now = () => Date.now(),
    seed = () => (Math.random() * 0x7fffffff) | 0;
  let notes = [],
    wait = null,
    ending = null,
    // La carta entregada ya salió sola en esta sesión (después, en «Jugar»).
    shown = false;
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
    for (const [id, t] of Object.entries(themes)) {
      set("borde-" + id, t.border);
      set("examinador-" + id, t.portrait);
    }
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
    host.panel.classList?.add("ingreso");
  }
  function begin() {
    run.begin(s(), { seed: seed(), now: now(), revision: VERSION_VIDAS });
    host.save();
    sheet();
  }
  // La hoja entre pruebas. La primera explica las reglas: su llave se
  // guarda antes de pintarla, así una recarga no la repite.
  function sheet() {
    paper();
    const b = run.between(s());
    if (!b) return hub();
    const r = slot().run;
    if (oferta(r)) {
      const opt = propuesta(r);
      const acuerdo = (acepta) => {
        if (!decidir(r, acepta)) return;
        host.save();
        sheet();
      };
      const page = view.between(b, slot());
      page.next = {
        name: opt.name,
        note: opt.bloqueada ? "La caja exige dos piezas." : opt.note,
      };
      page.title = "Trato privado";
      page.rows = [];
      page.actions = [["Pasar", "pasar", "small"]];
      page.pick = null;
      const dialog = screens.runSheet(page, host.kit);
      dialog.body =
        '<div class="trato ' + oferta(r) + '">' + dialog.body + "</div>";
      const aceptar = () => acuerdo(true);
      paint(dialog, {
        aceptar,
        pasar: () => acuerdo(false),
      });
      trato(host.panel, oferta(r), opt, aceptar, () =>
        host.kit.art(view.ficha("cero")),
      );
      return;
    }
    if (b.rules) {
      run.seen(s(), b.rules);
      host.save();
    }
    if (r.revision === VERSION_VIDAS) return prueba(r, !!b.rules);
    // Un folio de antes de las vidas sigue con su hoja y su ficha.
    const hoja = view.between(b, slot());
    paint(
      sealed(screens.runSheet(hoja, host.kit), slot().run.log, false, b.folio),
      { enter, intro, hub: () => hub() },
    );
    firmar(host.panel);
    const pieces = host.panel.querySelectorAll?.(".pieza") ?? [];
    for (const piece of pieces)
      piece.onclick = () => {
        const open = piece.getAttribute("aria-pressed") !== "true";
        for (const other of pieces)
          other.setAttribute("aria-pressed", String(open && piece === other));
        host.sound?.(1, 0.2, 0.85);
      };
  }
  // La ficha de la prueba (ficha.js): regla, chapas de los dos y apuesta en
  // una sola hoja, vestida por su examinador.
  function prueba(r, first) {
    const { kit, panel, save } = host;
    paint(ficha.page(r, kit, { first }), {
      enter,
      cambiar: () => mostrador(host, s(), paint, sheet, now),
      hub: () => hub(),
    });
    if (host.escena?.intro(panel, theme(r))) panel.classList.add(view.TONE);
    ficha.wire(panel, r, { kit, save, reduce: reduced() });
  }
  function intro() {
    const r = slot().run;
    if (!r || r.match || r.done) return hub();
    paint(screens.introScreen(view.intro(r), host.kit), {
      enter,
      sheet,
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
    const papel = host.panel.querySelector?.(".hoja.sellada");
    if (papel && ORDER.includes(last.enc))
      papel.insertAdjacentHTML(
        "afterbegin",
        '<i class="foto-baja" aria-hidden="true" style="background-image:url(' +
          host.kit.art(view.ficha(last.enc)) +
          ')"></i>',
      );
    const impact = () => {
      host.sound?.(2, 0.55, 0.62);
      host.feel("defeat", { ui: true });
    };
    const stamp = host.panel.querySelector?.(".sello");
    if (stamp?.parentElement) {
      const prensa = stamp.ownerDocument.createElement("div");
      prensa.className = "prensa";
      stamp.replaceWith(prensa);
      prensa.append(stamp);
    }
    if (
      stamp?.getAnimations?.().some((a) => a.animationName === "club-golpe")
    ) {
      stamp.addEventListener("animationstart", impact, { once: true });
    } else impact();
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
    const first = p.passed === 1 && !p.once.includes("iniciacion");
    if (first) {
      run.seen(s(), "iniciacion");
      host.save();
    }
    const page = screens.runSheet(view.approved(p), host.kit);
    paint(sealed(page, p.run.log, first), { tazo, pick });
    host.feel("victory", { ui: true });
  }
  function tazo() {
    if (!slot().run?.done) return hub();
    paint(screens.rewardReveal(socio.tazo(slot()), host.kit), { pick });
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

  // ── La invitación (C2) ─────────────────────────────────────────────────
  const assets = () => host.con?.[ID];
  // ¿Toca mostrar la carta en el inicio? Pendiente, o entregada y todavía
  // no mostrada en esta sesión.
  function due() {
    const k = unlock.status(s());
    return k === "pending" || (k === "delivered" && !shown);
  }
  // En el inicio (el menú pintado, sin una puerta esperando).
  const atHome = () =>
    !host.panel.hidden &&
    !!host.panel.querySelector(":scope > .dock") &&
    !host.panel.ownerDocument.getElementById("sintoniza");
  // El paquete del Club, en segundo plano, solo si hace falta: una carta
  // por mostrar, un intento o un socio. Si llega con el jugador en el inicio y la carta
  // espera, aparece ahí.
  function prefetch() {
    if (!unlock.wanted(s())) return;
    assets()
      ?.precarga?.()
      ?.then(
        () => due() && atHome() && host.home(),
        () => {},
      );
  }
  // Pide el paquete en cuanto se cumple la condición (al terminar la
  // partida o la adquisición), para que esté al volver al inicio.
  for (const type of EVENTS) on(type, () => prefetch());
  // Desde home(): ¿se pintó la carta? (si no, home() sigue con el menú).
  function mail() {
    if (unlock.check(s(), now())) host.save();
    prefetch();
    if (!due() || !assets()?.ready?.()) return false;
    letter();
    return true;
  }
  // La carta cerrada. Se guarda entregada antes de pintarla.
  function letter() {
    shown = true;
    if (unlock.opened(s())) return unfolded();
    unlock.deliver(s(), now());
    host.save();
    let open = () => {};
    paint(carta.page(host.kit, { folio: view.folio(slot()) }), {
      open: () => open(),
      later: host.home,
    });
    const el = host.panel.querySelector(".carta");
    open = carta.wire(host.panel, {
      reduced: reduced(),
      // Abierta antes de animarse: recargar a media apertura ya no la
      // vuelve a cerrar.
      broke() {
        unlock.open(s(), now());
        host.save();
        carta.suena(host, "lacre");
      },
      creak: () => carta.suena(host, "cruje"),
      beat: (id) => host.panel.contains(el) && carta.suena(host, id),
      // Al terminar, la misma carta quieta con sus acciones (si el jugador
      // no se fue a otra pantalla mientras se abría).
      shown: () => {
        if (!host.panel.contains(el)) return;
        unfolded();
        if (reduced()) carta.suena(host, "folio");
      },
    });
  }
  // La carta abierta, quieta: «Presentarse» lleva al expediente.
  function unfolded() {
    paint(carta.page(host.kit, { open: true, folio: view.folio(slot()) }), {
      enter: () => (assets() ? assets()(open)() : open()),
      home: host.home,
    });
  }
  // Lo que aporta al inicio y a «A jugar» (portada.js).
  function entry() {
    const via = (fn) => (assets() ? assets()(fn) : fn),
      on = { open: via(open), letter: via(letter), dev: dev() };
    return portada.entry(s(), host.kit, on);
  }

  // ── La mesa ────────────────────────────────────────────────────────────
  const owns = (m) => !!of(m);
  // Lo que la regla del examinador hizo en el tiro: se dice al llegar el
  // turno siguiente (antes, turnReady borraría la línea).
  function heard(type, d) {
    const m = s().progress?.[ID]?.run?.match;
    if (type === "cobro" && m?.examen && !reduced()) {
      const intervalo = 180,
        tamano = 76;
      host.fly?.(
        m.table[d.i],
        host.point(d.i),
        tamano,
        d.lado,
        d.n * intervalo,
      );
      return;
    }
    if (!m || !["volado", "funda", "quiebre"].includes(type)) return;
    if (!reduced()) {
      const root = host.panel.ownerDocument.querySelector?.(".motivo-mesa");
      if (root)
        effect(
          root,
          type,
          d,
          d.i == null ? null : host.point(d.i),
          type === "quiebre"
            ? host.kit.url(m.examen ? m.table[d.i] : m.won[1].at(-1))
            : null,
        );
    }
    if (m.examen && type === "quiebre") return;
    const t = view.note(type, d, m?.enc);
    if (t) notes.push(t);
  }
  // Después de engine.settle(): el turno siguiente o el fin de la prueba.
  // Nada se guarda antes de ready() (turnReady) salvo la liquidación.
  function settled({ who, n, ids, next, opening }, silent = false) {
    const said = notes;
    const activa = slot().run.match;
    if (activa.examen?.aviso) said.push(activa.examen.aviso);
    if (!silent && activa.examen?.vacio && activa.examen.aviso)
      host.sound?.(2, 0.45, 0.53);
    notes = [];
    if (next === "go") {
      host.turnReady();
      const m = slot().run.match,
        line = view.turno({ who, n, opening, again: m.turn === who });
      host.notice([line, ...new Set(said)].filter(Boolean).join(" · "));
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
      warning: "Si te rindes, repruebas.",
      exits: [
        [
          "Guardar y salir",
          () => {
            slot().run.live = false;
            host.table(null);
            host.save();
            host.home();
          },
        ],
        [
          "Rendirse",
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
    // C2: se ve con la carta abierta; ?club lo abre para desarrollo.
    visible: () => dev() || unlock.opened(s()),
    entry,
    mail,
    live,
    open,
    resume,
    owns,
    foe: (m) => of(m)?.opponent ?? null,
    launcher: (m) =>
      of(m) ? (m.lanzador ?? { id: HOUSE.id, k: HOUSE.k }) : null,
    line: (m, event, rand = Math.random) =>
      m?.examen?.vacio
        ? null
        : of(m)
          ? speak(of(m).opponent.lines, event, rand)
          : null,
    hud: (m, named) => (of(m) ? view.hud(m, named) : null),
    pause,
    heard,
    sleeves,
    fondo,
    marcasMesa,
    contorno,
    apuesta(m, boton, cambiar = false) {
      boton.classList?.remove("apuesta", "arriesga");
      if (
        !m?.examen ||
        m.enc !== "fortuna" ||
        m.turn ||
        m.pending ||
        m.table.length < 2 ||
        !m.table.some((d) => !d.owner) ||
        !m.table.some((d) => d.owner)
      )
        return false;
      if (m.examen.vidas) {
        if (!m.examen.bote) return false;
        if (cambiar) {
          cobrar(m);
          host.turnReady();
          return true;
        }
        boton.hidden = false;
        boton.classList.add("apuesta");
        moneda(boton);
        boton.textContent = "Cobrar " + (m.examen.bote + (m.examen.extra ?? 0));
        return true;
      }
      if (cambiar) {
        m.examen.apuesta = !m.examen.apuesta;
        host.save();
        host.notice(
          m.examen.apuesta ? "Voltea o pierdes una pieza" : "Apuesta retirada",
        );
      }
      boton.hidden = false;
      boton.classList?.add("apuesta");
      boton.classList?.toggle("arriesga", m.examen.apuesta);
      moneda(boton);
      boton.textContent = m.examen.apuesta ? "Cancelar doble" : "Doble";
      return true;
    },
    settled,
  };
}
