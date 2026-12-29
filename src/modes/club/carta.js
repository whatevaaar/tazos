// La carta de invitación (C2, ADR 0005 §3.8: «la carta de invitación es de
// cada modo»). Una página como las de screens.js (la pinta el shell,
// hub.js) y el gesto del lacre (wire). Su CSS y sus tiempos, en carta*.css.
//
// Está construida en código, de atrás hacia delante: el fondo del sobre con
// la solapa abierta (.atras), la hoja, el bolsillo con la solapa cerrada y el
// lacre (.frente) y las esquirlas. Cada cosa que gira sobre un doblez son dos
// caras que se relevan a los 90°: así la hoja sale por delante de la solapa
// abierta. El arte es el entregado; pliegues, filetes y sombras son SVG con
// los colores de la hoja de estilos.
//
// El gesto: el dedo arrastra el lacre hacia arriba; el sobre se resiste, la
// solapa se tensa y la cera se agrieta. Antes del umbral, soltar lo regresa.
// Al cruzarlo el lacre se rompe: media pieza se va con la solapa, la otra
// queda en el sobre y las esquirlas caen. No exige precisión: el umbral es
// corto y cualquier arrastre hacia arriba cuenta.
// La alternativa: el lacre es un botón (tocarlo, Enter o Espacio lo
// rompen) y «Abrir la carta» hace lo mismo. Con movimiento reducido el
// lacre no sigue al dedo y la carta se muestra abierta sin animación.
//
// Lo que se guarda lo decide el shell: la carta queda entregada antes de
// pintarse y abierta antes de animarse (broke), así que recargar a media
// animación o a medio gesto no la pierde ni la repite.
import { LETTER } from "./config.js";
import { cerradura, svg } from "./arte.js";
import { esc } from "./view.js";

export const TONE = "carta-club";
export const ART = {
  cubierta: "assets/club/carta/cubierta.webp",
  lacre: "assets/club/carta/lacre.webp",
  marfil: "assets/club/papel/marfil.webp",
  forro: "assets/club/papel/forro.webp",
  tapete: "assets/club/floors/admision.webp",
};
// Cuánto hay que subir el lacre (px) para romperlo, y lo que dura la
// apertura (ms; el folio termina de estamparse).
export const UMBRAL = 56;
export const ABRE = 1850;
// Los golpes que suenan durante la apertura (ms desde que se rompe el
// lacre), al paso de carta-abre.css: la solapa se despega, la hoja se
// despliega y cae el folio.
export const COMPAS = { solapa: 90, hoja: 900, folio: 1650 };
// Cada golpe: el clip con su volumen y su velocidad (fx/effects.js) y, si
// vibra, su patrón (ADR 0002). La cera cruje y truena seca; la solapa y la
// hoja, papel; el folio, un sello de goma contra el escritorio.
const SUENA = {
  cruje: { clip: [0, 0.22, 1.9], vibra: "grip" },
  lacre: { clip: [0, 0.8, 0.6], vibra: "impact-metal" },
  solapa: { clip: [2, 0.35, 0.7] },
  hoja: { clip: [2, 0.22, 1.05] },
  folio: { clip: [3, 0.6, 0.55], vibra: "impact-jumbo" },
};
export function suena(host, id) {
  const { clip, vibra } = SUENA[id];
  host.sound?.(...clip);
  if (vibra) host.feel(vibra, { ui: true });
}
// La tensión a la que la cera empieza a crujir.
const CRUJE = 0.6;

const dibujo = (cls, caja, d) =>
  '<svg class="' +
  cls +
  '" viewBox="0 0 ' +
  caja +
  '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
  d.map(([c, p]) => '<path class="' + c + '" d="' + p + '"/>').join("") +
  "</svg>";
// Los dobleces del bolsillo: las dos alas y la lengua que las cubre.
const BOLSILLO = dibujo("trazo", "300 200", [
  ["lengua", "M0 200 138 110Q150 101 162 110L300 200Z"],
  ["canto-sombra", "M0 200 138 110Q150 101 162 110L300 200"],
  ["canto", "M0 201 138 111Q150 102 162 111L300 201"],
  ["labio", "M0 0 140 97Q150 104 160 97L300 0"],
]);
const PICO = "M0 0 140 113Q150 121 160 113L300 0";
const SOMBRA = dibujo(
  "trazo sombra",
  "300 120",
  ["s1", "s2", "s3", "s4"].map((c) => [c, PICO]),
);
const SOLAPA = dibujo("trazo", "300 120", [
  ["filete", "M15 0 143 103Q150 108.500 157 103L285 0"],
  ["filete fino", "M22 0 145 98.500Q150 102.500 155 98.500L278 0"],
  ["canto", PICO],
]);
const GRIETAS = dibujo("grietas", "100 100", [
  ["una", "M3 50 14 55 26 47 38 56 50 49"],
  ["dos", "M50 49 62 57 74 48 87 54 98 47M38 56 48 66 45 78M62 57 66 42 60 30"],
]);
const CORTE = dibujo("corte", "100 100", [
  ["", "M0 50 14 55 24 60 38 56 48 66 62 57 72 63 87 54 100 47"],
]);
// La huella incompleta de la guía: nadie dice de quién es.
const HUELLA = dibujo("huella", "100 120", [
  ["surco", "M46 64q0-10 8-10t8 10q0 14-7 24"],
  ["surco", "M38 82q2-8 0-18 0-19 16-19 17 0 16 20-1 12-5 22"],
  ["surco", "M30 88q1-12-1-24 0-28 25-28 14 0 21 10M78 56q2 14-2 30"],
  ["surco", "M22 84q0-10-1-20 0-22 15-32M46 28q24-5 35 14 6 12 4 30"],
  ["surco", "M13 72q-3-30 17-45M42 20q30-6 45 18"],
  ["surco", "M22 22q14-13 34-11"],
]);
const ESQUIRLAS = 9;

// La página. `open`: la carta ya abierta, quieta (después de la animación,
// o al volver a ella).
export function page(kit, { open = false, folio = "0001" } = {}) {
  const vars = Object.entries(ART)
    .map(([k, key]) => {
      const u = kit.art?.(key);
      return u ? "--carta-" + k + ":url(" + u + ")" : "";
    })
    .filter(Boolean)
    .join(";");
  const [observado, chapa, solo] = LETTER.lines.map(esc);
  const hoja =
    '<div class="hoja"' +
    (open ? "" : ' aria-hidden="true"') +
    '><div class="pliego">' +
    svg(cerradura, "membrete") +
    "<p>" +
    observado +
    '</p></div><div class="pie"><p>' +
    chapa +
    '</p><p class="solo">' +
    solo +
    '</p><p class="firma">' +
    esc(LETTER.sign) +
    "</p>" +
    HUELLA +
    '<span class="registro">Nº ' +
    esc(folio) +
    '</span></div><i class="reverso" aria-hidden="true">' +
    svg(cerradura, "membrete") +
    "</i></div>";
  const lacre = open
    ? ""
    : '<button class="lacre" type="button" aria-label="Romper el lacre y abrir la carta">' +
      '<i class="mitad arriba"></i><i class="entero"></i><i class="brillo"></i>' +
      GRIETAS +
      "</button>";
  const esquirlas = open
    ? ""
    : '<div class="esquirlas" aria-hidden="true"><i class="fogonazo"></i>' +
      '<i class="cera"><i class="esquirla"></i></i>'.repeat(ESQUIRLAS) +
      "</div>";
  return {
    title: "Una carta para ti",
    body:
      '<div class="carta" data-estado="' +
      (open ? "leida" : "cerrada") +
      '" style="' +
      vars +
      '"><i class="tapete" aria-hidden="true"></i>' +
      '<div class="atras" aria-hidden="true"><i class="forro"><i></i></i><i class="dorso"></i></div>' +
      hoja +
      '<div class="frente"><i class="bolsillo" aria-hidden="true"></i>' +
      BOLSILLO +
      (open
        ? ""
        : '<i class="cera mitad abajo" aria-hidden="true">' + CORTE + "</i>") +
      SOMBRA +
      '<div class="solapa"><i class="cara" aria-hidden="true"></i>' +
      SOLAPA +
      lacre +
      "</div></div>" +
      esquirlas +
      '<i class="penumbra" aria-hidden="true"></i></div>',
    actions: open
      ? [
          ["Presentarse", "enter", "gold"],
          ["Volver", "home", "small"],
        ]
      : [
          ["Abrir la carta", "open", "gold"],
          ["Más tarde", "later", "small"],
        ],
    tone: TONE,
    cue: null,
    pick: null,
    once: null,
  };
}

// DOM: el gesto del lacre. `broke()` corre una vez, al romperse (el shell
// guarda la apertura y suena); `shown()` cuando la hoja terminó de
// desplegarse (de inmediato con movimiento reducido); `creak()` cuando la
// cera empieza a ceder y `beat(id)` en cada golpe de COMPAS. Devuelve
// `open()`, la misma apertura para el botón «Abrir la carta».
export function wire(
  root,
  {
    broke,
    shown,
    creak = () => {},
    beat = (_id) => {},
    reduced = false,
    wait = setTimeout,
  },
) {
  const carta = root.querySelector(".carta"),
    lacre = root.querySelector(".lacre");
  if (!carta || !lacre) return () => {};
  let from = null,
    creaked = false,
    done = false;
  const tension = (t) => {
    if (reduced) return;
    carta.style.setProperty("--t", t.toFixed(3));
  };
  function open() {
    if (done) return;
    done = true;
    from = null;
    carta.classList.remove("tirando");
    carta.dataset.estado = "abierta";
    lacre.disabled = true;
    broke();
    if (!reduced)
      for (const [id, ms] of Object.entries(COMPAS)) wait(() => beat(id), ms);
    wait(shown, reduced ? 0 : ABRE);
  }
  lacre.onpointerdown = (e) => {
    if (done) return;
    lacre.setPointerCapture?.(e.pointerId);
    from = { y: e.clientY, moved: 0 };
    creaked = false;
    carta.classList.add("tirando");
  };
  lacre.onpointermove = (e) => {
    if (!from) return;
    const up = Math.max(0, from.y - e.clientY);
    from.moved = Math.max(from.moved, Math.abs(from.y - e.clientY));
    const t = Math.min(1, up / UMBRAL);
    // La tensión se queda puesta al romperse: de ahí arranca la animación.
    tension(t);
    if (t === 1) return open();
    if (t <= CRUJE || creaked || reduced) return;
    creaked = true;
    creak();
  };
  // Tocar el lacre, Enter o Espacio: la alternativa sin arrastre. Un
  // arrastre que no llegó al umbral no cuenta como toque.
  let dragged = false;
  lacre.onpointerup = lacre.onpointercancel = () => {
    if (!from) return;
    // Antes del umbral, el lacre regresa (transición de CSS).
    dragged = from.moved > 8;
    from = null;
    carta.classList.remove("tirando");
    carta.style.removeProperty("--t");
  };
  lacre.onclick = () => {
    if (dragged) return void (dragged = false);
    open();
  };
  return open;
}
