// Un arrastre incompleto o cancelado no debe convertirse en un click.
const umbral = { arrastre: 7, rasgado: 0.48, giro: 0.35, moneda: 26 };
function arrastrar(el, validar, ejecutar, mostrar, activo = () => true) {
  let inicio,
    ignorar = false;
  el.onpointerdown = (e) => {
    if (!activo() || !e.isPrimary || e.button !== 0) return;
    inicio = e;
    ignorar = false;
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (inicio?.pointerId !== e.pointerId) return;
    const x = e.clientX - inicio.clientX,
      y = e.clientY - inicio.clientY;
    if (Math.hypot(x, y) > umbral.arrastre) ignorar = true;
    if (ignorar) mostrar(x, y);
  };
  el.onpointercancel = (e) => {
    if (inicio?.pointerId !== e.pointerId) return;
    ignorar = true;
    inicio = null;
    mostrar(0, 0);
  };
  el.onpointerup = (e) => {
    if (inicio?.pointerId !== e.pointerId) return;
    const ok = validar(
      e.clientX - inicio.clientX,
      e.clientY - inicio.clientY,
      e,
    );
    inicio = null;
    mostrar(0, 0);
    if (ok) {
      ignorar = true;
      ejecutar();
    }
  };
  el.addEventListener(
    "click",
    (e) => {
      if (e.detail && ignorar) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}
export function trato(panel, tipo, opt, aceptar, arte) {
  const hoja = panel.querySelector?.(".trato .hoja");
  if (!hoja) return;
  const objeto = hoja.ownerDocument.createElement(
    opt.bloqueada ? "div" : "button",
  );
  objeto.className = "objeto";
  objeto.setAttribute("aria-label", opt.label);
  if (tipo === "archivo") objeto.style.backgroundImage = "url(" + arte() + ")";
  hoja.prepend(objeto);
  if (opt.bloqueada) return;
  const caja = tipo === "custodia",
    foto = tipo === "archivo";
  const guia = hoja.ownerDocument.createElement("small");
  guia.textContent = caja
    ? "Arrastra la primera pieza a la caja"
    : foto
      ? "Desliza para voltear"
      : "Desliza para rasgar";
  objeto.after(guia);
  let listo = false;
  function abrir() {
    if (listo) return;
    listo = true;

    const reducir = hoja.ownerDocument.defaultView.matchMedia(
      "(prefers-reduced-motion:reduce)",
    ).matches;
    if (!objeto.animate || reducir) return aceptar();
    const fin = foto
      ? "rotateY(180deg)"
      : caja
        ? "scale(.9)"
        : "translateY(-15%) rotate(-9deg)";
    objeto
      .animate([{ transform: "none" }, { transform: fin }], {
        duration: 260,
        fill: "forwards",
      })
      .finished.then(
        () => {
          if (hoja.isConnected) aceptar();
        },
        () => {
          listo = false;
        },
      );
  }
  objeto.onclick = abrir;
  const fuente = caja ? hoja.querySelector(".saldo .token") : objeto;
  if (!fuente) return;
  fuente.style.touchAction = "none";
  arrastrar(
    fuente,
    (x, y, e) => {
      const r = objeto.getBoundingClientRect();
      if (caja)
        return (
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom
        );
      return (
        Math.abs(x) > objeto.offsetWidth * (foto ? umbral.giro : umbral.rasgado)
      );
    },
    abrir,
    (x, y) => {
      if (caja) fuente.style.transform = "translate(" + x + "px," + y + "px)";
      else if (foto) objeto.style.transform = "rotateY(" + x + "deg)";
      else
        objeto.style.setProperty(
          "--corte",
          Math.min(100, (Math.abs(x) * 100) / objeto.offsetWidth) + "%",
        );
    },
  );
}
export function moneda(boton) {
  if (!boton.addEventListener || boton.dataset.moneda) return;
  boton.dataset.moneda = "1";
  arrastrar(
    boton,
    (x, y) =>
      boton.classList.contains("apuesta") &&
      (y > umbral.moneda || x < -umbral.moneda),
    () => boton.click(),
    (x, y) => {
      if (boton.classList.contains("apuesta"))
        boton.style.translate = x + "px " + y + "px";
    },
    () => boton.classList.contains("apuesta"),
  );
}
export function firmar(panel) {
  const sello = panel.querySelector?.("button.gold"),
    hoja = panel.querySelector?.(".carpeta .hoja");
  if (!sello || !hoja) return;
  sello.style.touchAction = "none";
  sello.title = "Arrastra el sello a la hoja";
  arrastrar(
    sello,
    (_x, _y, e) => {
      const r = hoja.getBoundingClientRect();
      return (
        e.clientY < r.bottom &&
        e.clientY > r.top &&
        e.clientX > r.left &&
        e.clientX < r.right
      );
    },
    () => sello.click(),
    (x, y) => {
      sello.style.translate = x + "px " + y + "px";
    },
  );
}

// El clic y el arrastre comparten selección y confirmación. Soltar fuera cancela.
export function entregar(pieza, destino) {
  pieza.style.touchAction = "none";
  arrastrar(
    pieza,
    (_x, _y, e) => {
      const r = destino.getBoundingClientRect();
      return (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      );
    },
    () => {
      if (pieza.getAttribute("aria-pressed") !== "true") pieza.click();
    },
    (x, y) => {
      pieza.style.translate = x + "px " + y + "px";
      pieza.style.zIndex = x || y ? "2" : "";
    },
  );
}
