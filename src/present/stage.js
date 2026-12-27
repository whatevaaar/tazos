// El escenario (ADR 0005, §3.7 y M9): aplica el Theme de un encuentro. No
// conoce modos ni encuentros: recibe el tema (dato, de
// src/modes/<id>/themes.js) y lo pone en pantalla.
//
//   intro(panel, theme)     viste la cortinilla: clase, piso, paleta,
//                           título palabra por palabra, la capa del marco,
//                           el sting y el háptico (la firma)
//   cut(el, theme, panel)   el corte a la mesa: no recibe toques, se va solo
//   cover(el, css, ms)      otra capa en el lugar del corte, con su reloj
//   clear(el)               quita el vestuario (cada pantalla nueva)
//   play(theme)             la mesa de una partida: monta el motivo, o lo
//                           quita si el tema no tiene
//   on(type, data)          los eventos del motor (`heard` en game.js): el
//                           motivo, su firma y el remate (`outro`) al cerrar
//   styles(modes, doc)      el CSS que declara cada modo (`mode.css`)
//
// Un Theme (todas las llaves son opcionales; null o sin poner = no hay):
//
//   css      clase de sus estilos («c-<id>»); el CSS es del modo
//   palette  { ink, accent, … }: variables --tema-<llave> donde se viste
//   floor    llave del piso (la ruta del WebP, «assets/…/x.webp»): el fondo
//            de la cortinilla y del corte (--piso) y la mesa (game.js)
//   portrait, border, mark   llaves de arte que el modo usa en sus pantallas
//   intro    { look, entrada, words?, frame? }: la cortinilla. `entrada`, en
//            ms, es lo que tarda en asentarse (techo ENTRADA); `words` parte
//            el título en <span> por palabra; `frame` es el HTML de la capa
//            decorativa que va primero (el marco del canal en Canal 99)
//   cut      { ms, kind? }: el corte a la mesa (techo CORTE)
//   sting    notas (fx/effects.js `sting`) que suenan con la cortinilla;
//            caben en intro.entrada
//   feel     patrón háptico existente (ADR 0002), con la cortinilla
//   motif    { asset?, on: { <evento>: cue | { cue, sting?, feel? } } }: un
//            elemento sobre la mesa (`i.motivo-mesa.<css>`, sin toques) que
//            recibe data-cue=<cue> cuando el motor avisa. Solo eventos de
//            turno o de cierre (MOTIF_EVENTS): el motivo subraya un cambio
//            de turno, nunca simula un impacto ni tapa la trayectoria
//   outro    { win, lose }: al terminar la partida (`end`), data-outro en el
//            mismo elemento
//
// Nada aquí espera: la cortinilla toma el toque desde el primer cuadro y el
// corte nunca lo recibe. Se importa en Node (las pruebas): el DOM solo se
// toca dentro de las funciones.

// Techos, en ms: la entrada entera (lo último en asentarse) y el corte.
export const ENTRADA = 800;
export const CORTE = 450;
// Lo único que puede mover un motivo.
export const MOTIF_EVENTS = ["turn", "round-end", "early", "end"];

// Cuánto suena un sting, en segundos.
export const largo = (sting) =>
  Math.max(0, ...sting.map((n) => (n.at ?? 0) + (n.d ?? 0)));

// El tema `id` de un modo, o null (también para «toString»).
export const look = (themes, id) =>
  themes && id != null && Object.hasOwn(themes, id) ? themes[id] : null;

const KEYS = [
  "css",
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
];
const text = (v) => typeof v === "string" && v.length > 0;
const none = (v) => v == null;
const ms = (v, top) => Number.isFinite(v) && v > 0 && v <= top;
const cueOf = (entry) => (typeof entry === "string" ? entry : entry?.cue);

// Lo que le falta o tiene mal a un tema, en palabras; [] si está completo.
// feels: los patrones hápticos que existen (null: no se revisa).
export function problems(t, { feels = null } = {}) {
  const out = [];
  if (!t || typeof t !== "object") return ["theme"];
  for (const k of Object.keys(t)) if (!KEYS.includes(k)) out.push(k);
  const dressed = t.intro || t.cut || t.motif || t.outro;
  if (dressed ? !/^c-[a-z0-9-]+$/.test(t.css ?? "") : !none(t.css))
    out.push("css");
  if (!none(t.palette))
    if (typeof t.palette !== "object") out.push("palette");
    else
      for (const [k, v] of Object.entries(t.palette))
        if (!/^[a-z]+$/.test(k) || !text(v)) out.push("palette." + k);
  for (const k of ["floor", "portrait", "border", "mark"])
    if (!none(t[k]) && !text(t[k])) out.push(k);
  if (!none(t.intro)) {
    if (!text(t.intro.look)) out.push("intro.look");
    if (!ms(t.intro.entrada, ENTRADA)) out.push("intro.entrada");
    if (!none(t.intro.words) && typeof t.intro.words !== "boolean")
      out.push("intro.words");
    if (!none(t.intro.frame) && typeof t.intro.frame !== "string")
      out.push("intro.frame");
  }
  if (!none(t.cut)) {
    if (!ms(t.cut.ms, CORTE)) out.push("cut.ms");
    if (!none(t.cut.kind) && !text(t.cut.kind)) out.push("cut.kind");
  }
  const sting = (s, at) => {
    if (!Array.isArray(s) || !s.length) out.push(at);
    else if (t.intro && largo(s) * 1000 > t.intro.entrada) out.push(at);
  };
  if (!none(t.sting)) sting(t.sting, "sting");
  const feel = (f, at) => {
    if (!text(f) || (feels && !Object.hasOwn(feels, f))) out.push(at);
  };
  if (!none(t.feel)) feel(t.feel, "feel");
  if (!none(t.motif)) {
    if (!none(t.motif.asset) && !text(t.motif.asset)) out.push("motif.asset");
    const on = t.motif.on;
    if (!on || typeof on !== "object" || !Object.keys(on).length)
      out.push("motif.on");
    else
      for (const [type, entry] of Object.entries(on)) {
        const at = "motif.on." + type;
        if (!MOTIF_EVENTS.includes(type)) out.push(at);
        else if (!/^[a-z][a-z0-9-]*$/.test(cueOf(entry) ?? "")) out.push(at);
        else if (typeof entry === "object") {
          if (!none(entry.sting)) sting(entry.sting, at + ".sting");
          if (!none(entry.feel)) feel(entry.feel, at + ".feel");
        }
      }
  }
  if (!none(t.outro))
    for (const k of ["win", "lose"])
      if (!none(t.outro[k]) && !/^[a-z][a-z0-9-]*$/.test(t.outro[k]))
        out.push("outro." + k);
  return out;
}

// El escenario de una pantalla. floor(llave) → URL del piso, o null si
// todavía no llega; sting(notas) y feel(patrón, opciones) son los del juego
// (respetan el sonido y la vibración); mount(el) pone el motivo en su lugar
// (sobre la mesa, bajo el encabezado); doc, el documento.
export function createStage({
  floor = () => null,
  sting = () => {},
  feel = () => {},
  mount = () => {},
  doc = globalThis.document,
} = {}) {
  const dressed = new WeakMap();
  let timer = null,
    now = null,
    motif = null;
  // Piso y paleta, recordando qué se puso para poder quitarlo.
  function wear(el, t) {
    const vars = [];
    const src = t.floor ? floor(t.floor) : null;
    if (src != null) {
      el.style.setProperty("--piso", "url(" + src + ")");
      vars.push("--piso");
    }
    for (const [k, v] of Object.entries(t.palette ?? {})) {
      el.style.setProperty("--tema-" + k, v);
      vars.push("--tema-" + k);
    }
    dressed.set(el, vars);
  }
  function clear(el) {
    el.className = "";
    el.style.removeProperty("--piso");
    for (const v of dressed.get(el) ?? []) el.style.removeProperty(v);
    dressed.delete(el);
  }
  function intro(panel, t) {
    if (!t?.intro) return false;
    panel.className = "cortinilla " + t.css;
    wear(panel, t);
    const h = panel.querySelector("h1");
    if (t.intro.words && h)
      h.innerHTML = h.textContent
        .split(" ")
        .map((w) => "<span>" + w + "</span>")
        .join(" ");
    if (t.intro.frame) panel.insertAdjacentHTML("afterbegin", t.intro.frame);
    if (t.sting) sting(t.sting);
    if (t.feel) feel(t.feel, { ui: true });
    return true;
  }
  // El corte del tema, sobre todo por menos de medio segundo. La cortinilla
  // de abajo ya se fue, y su vestuario también. → ms, o 0 sin corte.
  function cut(el, t, panel) {
    clearTimeout(timer);
    el.hidden = true;
    if (panel) clear(panel);
    if (!t?.cut) return 0;
    el.className = t.css;
    wear(el, t);
    void el.offsetWidth;
    return show(el, t.cut.ms);
  }
  // Otra capa en el mismo lugar (el regreso del corte comercial de Canal
  // 99): comparte el reloj, así que un corte nuevo la reemplaza.
  function cover(el, css, ms) {
    clearTimeout(timer);
    el.className = css;
    return show(el, ms);
  }
  function show(el, ms) {
    el.hidden = false;
    timer = setTimeout(() => (el.hidden = true), ms);
    return ms;
  }
  function play(t) {
    now = t?.motif || t?.outro ? t : null;
    motif?.remove();
    motif = null;
    if (!now) return;
    motif = doc.createElement("i");
    motif.className = "motivo-mesa " + now.css;
    motif.setAttribute("aria-hidden", "true");
    // Nunca recibe un toque, aunque el CSS del modo lo olvide.
    motif.style.pointerEvents = "none";
    mount(motif);
  }
  function on(type, data) {
    if (!motif) return;
    if (now.motif?.on && Object.hasOwn(now.motif.on, type)) {
      const e = now.motif.on[type];
      // Otra vez el mismo cue: la animación vuelve a empezar.
      delete motif.dataset.cue;
      void motif.offsetWidth;
      motif.dataset.cue = cueOf(e);
      if (typeof e === "object") {
        if (e.sting) sting(e.sting);
        if (e.feel) feel(e.feel);
      }
    }
    if (type === "end" && now.outro) {
      const w = data?.winner,
        outro = w === 0 ? now.outro.win : w === 1 ? now.outro.lose : null;
      if (outro) motif.dataset.outro = outro;
    }
  }
  return { intro, cut, cover, clear, play, on };
}

// El CSS de cada modo que lo declara (`mode.css`, una cadena), una vez y al
// final del body, después de los estilos de index.html.
export function styles(modes, doc) {
  const out = [];
  for (const [id, mode] of Object.entries(modes)) {
    if (typeof mode.css !== "string") continue;
    const s = doc.createElement("style");
    s.dataset.modo = id;
    s.textContent = mode.css;
    doc.body.append(s);
    out.push(s);
  }
  return out;
}
