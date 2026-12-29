// Ajustes (out of game.js): sound, vibration, the tutorial and installing.
// The sound's row is also in the pause.
//
// host = {
//   state          the save
//   save()         writes it
//   panel          the <section> of the screens
//   screen(title, body, actions)  paints one
//   feel(cue, o)   haptics (ADR 0002)
//   haptics        their service: available, configure()
//   tutorial       { on(), set(on) }
//   install()      the browser's install dialog
//   home()         the way out
// }
import { offer } from "../../install.js";
import { setSound } from "../fx/effects.js";
import { levels, preferences } from "../fx/haptic-patterns.js";
import { createPase } from "./pase.js";

const share =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M8 10H5v11h14V10h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function createSettings(host) {
  const { state, save, panel, screen, feel } = host,
    { haptics, tutorial, install, home } = host,
    pase = createPase({
      ...{ state, save, panel, screen },
      back: () => open(),
    });
  // Sound, installing and anything else that is not playing.
  function open() {
    const how = offer(),
      on = !state.quiet,
      pref = preferences(state.haptics),
      names = ["no", "suave", "normal", "intensa"],
      rows = [
        [
          "Sonido: " + (on ? "sí" : "no"),
          () => (sfx(!on), open()),
          "",
          "Golpes, caídas y el sobre al romperse",
        ],
      ];
    if (haptics.available)
      rows.push(
        [
          "Vibración: " + names[levels.indexOf(pref.level)],
          () => {
            setHaptics({
              ...pref,
              level: levels[(levels.indexOf(pref.level) + 1) % levels.length],
            });
            open();
            feel("impact");
          },
          "",
          "Toca para cambiar la intensidad",
        ],
        [
          "Vibración en menús: " + (pref.ui ? "sí" : "no"),
          () => {
            setHaptics({ ...pref, ui: !pref.ui });
            open();
          },
          "",
          "Independiente de los golpes y el sonido",
        ],
      );
    else
      rows.push([
        "Vibración no disponible",
        () => {},
        "later",
        "Este navegador no ofrece vibración",
      ]);
    rows.push([
      "Tutorial: " + (tutorial.on() ? "sí" : "no"),
      () => {
        tutorial.set(!tutorial.on());
        open();
      },
      "",
      "Consejos antes del primer tiro en Calentar",
    ]);
    if (how === "prompt" || how === "ios")
      rows.push([
        "Instalar en el teléfono",
        how === "ios" ? steps : () => install().then(open),
        "",
        "Pantalla completa y se juega sin internet",
      ]);
    rows.push([
      "Pasar mi partida",
      pase.open,
      "",
      "A otro teléfono o a la app, con un código",
    ]);
    // La App Store pide la política de privacidad dentro de la app.
    if (globalThis.__nativo)
      rows.push(["Privacidad", privacy, "", "Qué guarda el juego y dónde"]);
    screen("Ajustes", "", [...rows, ["Volver", home, "small"]]);
    panel
      .querySelectorAll(":scope > button")
      .forEach((b, i) => rows[i] && (b.dataset.note = rows[i][3]));
  }
  function setHaptics(value) {
    state.haptics = preferences(value);
    haptics.configure(state.haptics);
    save();
  }
  // Sound on or off, remembered between visits. Fase 68: it lives in the
  // menus (Ajustes and the pause), not as a chip over the table.
  function sfx(on) {
    setSound(on);
    state.quiet = !on;
    save();
  }
  const soundRow = (back) => [
    "Sonido: " + (state.quiet ? "no" : "sí"),
    () => (sfx(!!state.quiet), back()),
    "small sound" + (state.quiet ? " off" : ""),
  ];
  function privacy() {
    screen(
      "Privacidad",
      "<small>Volteazo no recopila datos. No pide cuenta, no tiene anuncios ni medidores, y no se conecta a internet.</small>" +
        "<small>Tu partida se guarda solo en este teléfono y en tu respaldo de iCloud, si lo usas. Se borra al eliminar la app.</small>" +
        "<small>Si copias tu código en «Pasar mi partida», tú decides a quién se lo mandas.</small>",
      [["Volver", open, "gold"]],
    );
  }
  // Safari has no install dialog: show the taps it takes.
  function steps() {
    screen(
      "Instálalo",
      '<ol class="steps"><li>Toca <b>Compartir</b> ' +
        share +
        "<small>En la barra de Safari. Si no lo ves, está en el menú ⋯</small></li>" +
        "<li>Elige <b>Agregar a inicio</b></li><li>Toca <b>Agregar</b></li></ol>" +
        "<small>Ábrelo desde el ícono: pantalla completa y sin internet.</small>",
      [["Listo", home, "gold"]],
    );
  }
  return { open, sfx, soundRow };
}
