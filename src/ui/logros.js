// La pantalla de Logros y el aviso de desbloqueo en los resultados (el PR
// #102 rehecho sobre el bus de progreso, ADR 0005). Pura salvo `wireLogros`:
// recibe la vista de src/mastery.js (logrosView) o lo que anotaron los
// suscriptores del bus (`m.unlocks`) y devuelve HTML. No sabe de modos: las
// secciones las declara cada modo en su `progress.logros`. Sus estilos, en
// logros-css.js.
import "./logros-css.js";

const plural = (n, one, many) => (n === 1 ? one : many);
const tag = (fresh) => (fresh ? "<em>Nuevo</em>" : "");

// Una meta: estrella, título, detalle, barra si se cuenta de a varios.
const row = (r) =>
  '<div class="feat' +
  (r.earned ? " earned" : "") +
  '"><span aria-hidden="true">' +
  (r.earned ? "★" : "☆") +
  "</span><div><strong>" +
  r.title +
  "</strong>" +
  tag(r.fresh) +
  "<small>" +
  r.detail +
  "</small>" +
  (!r.earned && r.goal > 1
    ? '<progress aria-label="' +
      r.title +
      '" value="' +
      r.value +
      '" max="' +
      r.goal +
      '"></progress>'
    : "") +
  "</div><span>" +
  (r.earned ? "Listo" : r.value + "/" + r.goal) +
  "</span></div>";

const records = (list) =>
  list.length
    ? '<div class="records">' +
      list
        .map(
          (x) => "<div><strong>" + x.value + "</strong>" + x.label + "</div>",
        )
        .join("") +
      "</div>"
    : "";

// Una ruta de maestría: se abre para ver sus tres metas; la edición
// conseguida se puede abrir en el álbum.
const route = (r, kit) =>
  '<details class="route"><summary>' +
  kit.face(r.face) +
  "<span><strong>" +
  r.material +
  "</strong>" +
  tag(r.fresh) +
  "<small>" +
  r.name +
  "</small></span><span>" +
  r.done +
  "/" +
  r.total +
  "</span></summary>" +
  r.rows.map(row).join("") +
  (r.owned
    ? '<button data-ed="' + r.edition + '">Ver edición en el álbum</button>'
    : "") +
  "</details>";

const MASTERY =
  "<small>Cumple las tres metas con el mismo acabado contra Memo, Lola, " +
  "Toño o Chuy en la calle. La edición que ganes queda protegida.</small>";

const section = (x, kit) =>
  '<div role="region" aria-label="' +
  x.label +
  '" hidden>' +
  (x.routes
    ? MASTERY + x.routes.map((r) => route(r, kit)).join("")
    : records(x.records) + x.rows.map(row).join("")) +
  "</div>";

// La página: el medidor (cuántos y cuánto falta para el siguiente sobre),
// una pestaña por sección con su cuenta, y las secciones. Acciones: "pack"
// (si hay sobres de logro) y "home".
export function logrosPage(v, kit) {
  const n = v.next?.remaining;
  const meter =
    '<div class="goal-meter"><strong>' +
    v.count +
    " / " +
    v.total +
    '</strong><progress aria-label="Logros completados" value="' +
    v.count +
    '" max="' +
    v.total +
    '"></progress><small>' +
    (v.next
      ? plural(n, "Falta ", "Faltan ") +
        n +
        plural(n, " logro", " logros") +
        " para un sobre con " +
        v.next.finish +
        " garantizado"
      : "¡Conseguiste todos los logros!") +
    "</small></div>";
  const tabs =
    '<div class="goal-tabs">' +
    v.sections
      .map(
        (x, i) =>
          '<button data-goal="' +
          i +
          '">' +
          x.label +
          (x.fresh ? " •" : "") +
          "<span>" +
          x.done +
          "/" +
          x.total +
          "</span></button>",
      )
      .join("") +
    "</div>";
  const actions = [["Menú principal", "home"]];
  if (v.packs.length)
    actions.unshift([
      "Abrir sobre · " +
        (v.packs[0] === 1 ? "Holográfico" : "Metálico") +
        (v.packs.length > 1 ? " (1/" + v.packs.length + ")" : ""),
      "pack",
      "gold",
    ]);
  return {
    title: "Logros",
    body:
      meter +
      tabs +
      '<div class="masteries">' +
      v.sections.map((x) => section(x, kit)).join("") +
      "</div>",
    actions,
    tone: null,
    cue: null,
    pick: null,
    once: null,
  };
}

// DOM: las pestañas muestran una sección a la vez (abre en `v.open`, la
// primera con algo nuevo) y una edición conseguida llama a `edition(i)`.
export function wireLogros(root, v, edition) {
  const tabs = [...root.querySelectorAll("[data-goal]")],
    body = root.querySelector(".masteries");
  const select = (i) => {
    tabs.forEach((b, j) => {
      b.setAttribute("aria-pressed", String(i === j));
      body.children[j].hidden = i !== j;
    });
    body.scrollTop = 0;
  };
  tabs.forEach((b, i) => (b.onclick = () => select(i)));
  select(v.open);
  for (const b of root.querySelectorAll("[data-ed]"))
    b.onclick = () => edition(Number(b.dataset.ed));
}

// El aviso en los resultados: lo que se desbloqueó al cerrar la partida o el
// programa (`m.unlocks`, `{ text, edition }`), agrupado en uno solo. Vive
// dentro de la pantalla: se va con ella, sin capa ni temporizador, y no
// recibe toques (no tapa controles).
export function unlockNotice(list = []) {
  if (!list?.length) return "";
  const goals = list.filter((u) => !u.edition),
    eds = list.filter((u) => u.edition);
  const head = goals.length
    ? goals.length === 1
      ? "Logro desbloqueado"
      : goals.length + " logros desbloqueados"
    : "Maestría completa";
  return (
    '<div class="unlock-notice" role="status" aria-atomic="true">' +
    '<span aria-hidden="true">★</span><div><small>' +
    head +
    "</small>" +
    (goals.length
      ? "<strong>" +
        goals[0].text +
        (goals.length > 1 ? " · +" + (goals.length - 1) : "") +
        "</strong>"
      : "") +
    eds.map((u) => "<small>Edición · " + u.text + "</small>").join("") +
    "</div></div>"
  );
}
