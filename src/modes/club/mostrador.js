import { entregar } from "./gestos.js";
import {
  apuesta,
  apostar,
  comprar,
  ofertas,
  retirarables,
} from "./cambista.js";
import { retirar } from "./run.js";
import * as view from "./view.js";
import { rewardReveal } from "../../ui/screens.js";
import { ORDER } from "./config.js";

function indicacion(tipo, o, limite, final) {
  if (tipo === "retiro")
    return "Elige la única chapa que llevarás al álbum. Termina el intento.";
  if (tipo === "apuesta")
    return final
      ? "Elige " + limite + " para empezar. Las demás quedan de reserva."
      : "Elige tus vidas. La primera pieza va abajo. Perder acaba el intento.";
  if (o.seguro)
    return "Primero elige la pieza a proteger y luego la que entregas. La protegida vuelve si ganas.";
  if (o.pacto)
    return "Recibe una metálica. Apuestas todo y renuncias a retirarte hasta ganar la siguiente mesa.";
  if (o.racha)
    return "Entrega dos piezas para encadenar un tercer tiro en la siguiente mesa.";
  const efecto = o.k
    ? "Dura todo el intento."
    : o.sobre
      ? "Recibes una holográfica."
      : o.firme
        ? "El tiro va donde apuntas durante una mesa."
        : "Repite un fallo tuyo en la siguiente mesa, salvo el primer tiro.";
  return "Arrastra o elige " + limite + " para " + o.nombre + ". " + efecto;
}

export function mostrador(host, s, paint, sheet, now) {
  const r = s.progress.club.run;
  const lista = ofertas(r);
  const opciones = retirarables(r);
  const base = view.pick({ run: r });
  function menu() {
    const actions = r.pacto ? [] : [["Elegir apuesta", "elegir", "gold"]];
    const on = { sheet, elegir: () => elegir("apuesta") };
    for (const [i, o] of lista.entries()) {
      if (r.pool.length <= o.precio) continue;
      const key = "trato" + i;
      actions.push([o.nombre, key, "oferta-club"]);
      on[key] = () => elegir(i);
    }
    if (opciones.length) {
      actions.push(["Retirarme con una chapa", "salir"]);
      on.salir = () => elegir("retiro");
    }
    actions.push(["Volver a la hoja", "sheet", "small"]);
    const pagina = rewardReveal(
      {
        ...base,
        title: "El Cambista",
        quote: {
          text:
            "Saldo " +
            r.pool.length +
            " · " +
            (r.lanzador
              ? r.lanzador.k === 1
                ? "Jumbo"
                : "Metálico"
              : "Lanzador de la casa") +
            (r.compra === r.at ? " · Trato cerrado" : " · Un trato por mesa"),
        },
        items: [],
        pick: null,
        actions,
      },
      host.kit,
    );
    const maximo = 6;
    pagina.body =
      '<div class="canje" aria-hidden="true">' +
      r.pool
        .slice(0, maximo)
        .map(
          (d) =>
            '<i style="background-image:url(' + host.kit.url(d) + ')"></i>',
        )
        .join("") +
      "</div>" +
      pagina.body;
    paint(pagina, on);
    const visibles = lista.filter((o) => r.pool.length > o.precio);
    host.panel.querySelectorAll("button.oferta-club").forEach((el, i) => {
      const o = visibles[i];
      el.dataset.precio = o.precio
        ? o.precio + (o.precio === 1 ? " chapa" : " chapas")
        : "Sin costo";
      el.setAttribute("aria-label", o.nombre + " · " + el.dataset.precio);
    });
  }
  function elegir(tipo) {
    const retiro = tipo === "retiro",
      jugar = tipo === "apuesta",
      o = lista[tipo];
    const piezas = o?.pacto ? [] : retiro ? opciones : r.pool;
    const final = ORDER[r.at] === "cero";
    const limite = jugar
      ? final
        ? apuesta(r).length
        : piezas.length
      : retiro
        ? 1
        : o.seguro
          ? 2
          : o.precio;
    const ids = new Set();
    const items = piezas.map((d) => base.items[r.pool.indexOf(d)]);
    const page = rewardReveal(
      {
        ...base,
        title: retiro ? "Retirarte" : jugar ? "Tu apuesta" : o.nombre,
        quote: { text: indicacion(tipo, o, limite, final) },
        items,
        pick: "seleccion",
        actions: [
          [
            retiro
              ? "Confirmar retiro"
              : jugar
                ? "Apostar"
                : o.pacto
                  ? "Firmar pacto"
                  : "Entregar",
            "confirmar",
            "gold",
          ],
          ["Volver", "menu", "small"],
        ],
      },
      host.kit,
    );
    page.body = '<div class="seleccion-club"></div>' + page.body;
    const botones = () => host.panel.querySelectorAll("button.premio");
    function pintar() {
      const confirmar = host.panel.querySelector("button.gold");
      confirmar.disabled = !(
        ids.size === limite ||
        (jugar && !final && ids.size)
      );
      confirmar.textContent = o?.pacto
        ? "Firmar pacto"
        : page.actions[0][0] + " · " + ids.size + "/" + limite;
      botones().forEach((el, i) => {
        const activo = ids.has(piezas[i].tid);
        el.setAttribute("aria-pressed", String(activo));
        el.style.outline = activo ? "3px solid #ffd04e" : "";
        if (o?.seguro && activo)
          el.style.outline =
            [...ids][0] === piezas[i].tid
              ? "3px solid #5fecaa"
              : "3px solid #ff6250";
      });
    }
    paint(page, {
      menu,
      seleccion(i) {
        const id = piezas[i].tid;
        if (ids.has(id)) ids.delete(id);
        else {
          if (limite === 1) ids.clear();
          if (ids.size < limite) ids.add(id);
        }
        pintar();
      },
      confirmar() {
        if (retiro) {
          const d = retirar(s, [...ids][0], now());
          if (!d) return;
          host.save();
          const v = view.kept(d);
          v.quote.text = "Te retiraste con tu pieza.";
          v.actions = [["Salir", "home", "gold"]];
          paint(rewardReveal(v, host.kit), { home: host.home });
          return;
        }
        const pago = [...ids];
        const protegido = o?.seguro ? pago.shift() : undefined;
        if (jugar ? apostar(r, pago) : comprar(r, tipo, pago, protegido)) {
          host.save();
          sheet();
        }
      },
    });
    pintar();
    if (o)
      botones().forEach((el) =>
        entregar(el, host.panel.querySelector("button.gold")),
      );
  }
  menu();
}
