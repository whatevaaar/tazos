// «Pasar mi partida», en Ajustes (ADR 0010): copiar el código de tu partida, o
// guardarlo en un archivo, traer el de otro teléfono y recuperar la partida que
// había antes. Antes de reemplazar enseña las dos; la de aquí queda respaldada.
//
// host = { state, save, panel, screen, back() }, como en settings.js.
import { almacen } from "../nativo/juego.js";
import {
  anterior,
  codigo,
  descifra,
  PaseError,
  reemplaza,
  resumen,
} from "../pase.js";
import { KEY } from "../save.js";

const ARCHIVO = "mi-partida-volteazo.txt",
  // Cuánto espera la URL del archivo antes de soltarse (ms).
  SUELTA = 10000;
const css = `
.pase{width:100%;height:22vh;min-height:110px;padding:10px;border:3px solid var(--ink);border-radius:10px;
background:var(--paper);color:var(--ink);font:16px ui-monospace,monospace;resize:none;touch-action:pan-y;
user-select:text;-webkit-user-select:text}
.partidas{margin:2vh 0;display:grid;gap:12px;text-align:left}
.partidas>div{margin:0;padding:12px 14px;border-radius:10px;background:#0d1818;font:600 17px/1.3 "Barlow Condensed",sans-serif}
.partidas b{display:block;color:#ffd34d;font:18px Anton,sans-serif;transform:none;text-shadow:none}
`;

// En la app y en navegadores viejos no hay portapapeles moderno: se copia de
// un cuadro de texto, que siempre se puede dentro de un toque.
async function copia(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {}
  const t = document.createElement("textarea");
  t.value = texto;
  t.readOnly = true;
  t.style.cssText = "position:fixed;top:0;opacity:0;user-select:text";
  document.body.append(t);
  t.select();
  t.setSelectionRange(0, texto.length);
  const ok = document.execCommand("copy");
  t.remove();
  return ok;
}
function descarga(texto) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
  a.download = ARCHIVO;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), SUELTA);
}

export function createPase({ state, save, panel, screen, back }) {
  const aviso = (texto) => {
    panel.querySelector("[role=status]").textContent = texto;
  };
  const mio = () => {
    // Una cuenta nueva no se escribe hasta que juega.
    if (almacen().getItem(KEY) == null) save();
    return almacen().getItem(KEY);
  };
  // `hace` recibe el código; si no hay partida guardada, lo dice.
  const con = (hace) => () => {
    let raw = null;
    try {
      raw = mio();
    } catch {}
    if (raw == null) return aviso("Aquí no hay una partida guardada.");
    return hace(codigo(raw));
  };
  const previa = () => {
    try {
      return anterior(almacen());
    } catch {
      return null;
    }
  };
  function open(error = "") {
    screen(
      "Pasar mi partida",
      "<small>Llévate tu álbum a otro teléfono o a la app. Tu partida se queda también aquí.</small>" +
        '<small role="status"></small>',
      [
        [
          "Copiar mi código",
          con(async (texto) =>
            aviso(
              (await copia(texto))
                ? "Copiado. En el otro teléfono: Ajustes, Pasar mi partida, Traer una partida."
                : "No se pudo copiar aquí.",
            ),
          ),
          "gold",
        ],
        // La app no descarga archivos; ahí se copia.
        ...(globalThis.__nativo
          ? []
          : [["Guardar en un archivo", con(descarga)]]),
        ["Traer una partida", () => trae()],
        ...(previa() ? [["Recuperar la anterior", recupera]] : []),
        ["Volver", back, "small"],
      ],
    );
    aviso(error);
  }
  function trae(texto = "", error = "") {
    screen(
      "Traer una partida",
      `<style>${css}</style><small>Pega el código que copiaste en el otro teléfono, o elige tu archivo.</small>` +
        '<textarea class="pase" aria-label="Código de tu partida" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
        '<input type="file" accept=".txt,text/plain" hidden><small role="status"></small>',
      [
        [
          "Revisar",
          () => revisa(panel.querySelector("textarea").value),
          "gold",
        ],
        ["Elegir archivo", () => panel.querySelector("input").click()],
        ["Volver", () => open(), "small"],
      ],
    );
    panel.querySelector("textarea").value = texto;
    aviso(error);
    panel.querySelector("input").onchange = async (e) => {
      const f = e.target.files[0];
      if (f) revisa(await f.text());
    };
  }
  // Lo que falle se dice en la pantalla de donde se vino (`regresa`).
  const intenta = (regresa, f) => {
    try {
      return f();
    } catch (e) {
      if (!(e instanceof PaseError)) throw e;
      regresa(e.message);
    }
  };
  function revisa(texto) {
    const regresa = (error) => trae(texto, error),
      llega = intenta(regresa, () => descifra(texto));
    if (llega) compara("La que llega", "Reemplazar mi partida", llega, regresa);
  }
  function recupera() {
    const vuelve = previa();
    if (!vuelve) return open("Esa partida ya no está aquí.");
    compara("La que vuelve", "Recuperar esta partida", vuelve, open);
  }
  function compara(titulo, boton, { raw, data }, regresa) {
    screen(
      "¿Cambiar?",
      `<style>${css}</style><div class="partidas"><div><b>${titulo}</b>${resumen(data)}</div>` +
        `<div><b>La de aquí, que se quita</b>${resumen(state)}</div></div>` +
        "<small>La de aquí no se pierde: queda en «Recuperar la anterior».</small>",
      [
        [boton, () => cambia(raw, regresa), "gold"],
        ["Dejar la mía", () => open()],
      ],
    );
  }
  function cambia(raw, regresa) {
    intenta(regresa, () => {
      reemplaza(almacen(), raw);
      // Lo que quedaba en memoria ya no cuenta: si algo lo guardara al
      // recargar, vuelve a quedar la que llegó.
      addEventListener("pagehide", () => almacen().setItem(KEY, raw));
      location.reload();
    });
  }
  return { open };
}
