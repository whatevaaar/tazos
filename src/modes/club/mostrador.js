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

export function mostrador(host, s, paint, sheet, now) {
  const r = s.progress.club.run;
  const lista = ofertas(r);
  const opciones = retirarables(r);
  const base = view.pick({ run: r });
  function menu() {
    const actions = [["Elegir apuesta", "elegir", "gold"]];
    const on = { sheet, elegir: () => elegir("apuesta") };
    for (const [i, o] of lista.entries()) {
      if (r.pool.length <= o.precio) continue;
      const key = "trato" + i;
      actions.push([o.nombre + " · " + o.precio, key]);
      on[key] = () => elegir(i);
    }
    if (opciones.length) {
      actions.push(["Retirarme con un tazo", "salir"]);
      on.salir = () => elegir("retiro");
    }
    actions.push(["Volver a la hoja", "sheet", "small"]);
    paint(
      rewardReveal(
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
      ),
      on,
    );
  }
  function elegir(tipo) {
    const retiro = tipo === "retiro",
      jugar = tipo === "apuesta",
      o = lista[tipo];
    const piezas = retiro ? opciones : r.pool;
    const final = ORDER[r.at] === "cero";
    const limite = jugar
      ? final
        ? apuesta(r).length
        : piezas.length
      : retiro
        ? 1
        : o.precio;
    const ids = new Set();
    const items = piezas.map((d) => base.items[r.pool.indexOf(d)]);
    const page = rewardReveal(
      {
        ...base,
        title: retiro ? "Retirarte" : jugar ? "Tu apuesta" : o.nombre,
        quote: {
          text: retiro
            ? "Elige el único tazo que llevarás al álbum. Termina el intento."
            : jugar
              ? final
                ? "Elige " +
                  limite +
                  " para empezar. Los demás quedan de reserva."
                : "Elige las vidas que pondrás en la mesa. Perder acaba el intento."
              : "Entrega " +
                limite +
                " para " +
                o.nombre +
                ". " +
                (o.k
                  ? "Dura todo el intento."
                  : o.sobre
                    ? "Recibes un holográfico."
                    : "Dura una mesa."),
        },
        items,
        pick: "seleccion",
        actions: [
          [
            retiro ? "Confirmar retiro" : jugar ? "Apostar" : "Entregar",
            "confirmar",
            "gold",
          ],
          ["Volver", "menu", "small"],
        ],
      },
      host.kit,
    );
    const botones = () => host.panel.querySelectorAll("button.premio");
    function pintar() {
      const confirmar = host.panel.querySelector("button.gold");
      confirmar.disabled = !(
        ids.size === limite ||
        (jugar && !final && ids.size)
      );
      confirmar.textContent =
        page.actions[0][0] + " · " + ids.size + "/" + limite;
      botones().forEach((el, i) => {
        const activo = ids.has(piezas[i].tid);
        el.setAttribute("aria-pressed", String(activo));
        el.style.outline = activo ? "3px solid #ffd04e" : "";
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
        if (jugar ? apostar(r, [...ids]) : comprar(r, tipo, [...ids])) {
          host.save();
          sheet();
        }
      },
    });
    pintar();
  }
  menu();
}
