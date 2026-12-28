import test from "node:test";
import assert from "node:assert/strict";
import { trato, firmar, moneda, entregar } from "../src/modes/club/gestos.js";

function elemento() {
  return {
    dataset: {},
    style: {
      setProperty(k, v) {
        this[k] = v;
      },
    },
    offsetWidth: 100,
    isConnected: true,
    setAttribute(k, v) {
      this[k] = v;
    },
    after() {},
    prepend(el) {
      this.objeto = el;
    },
    getBoundingClientRect: () => ({
      left: 20,
      right: 120,
      top: 20,
      bottom: 90,
    }),
    setPointerCapture(id) {
      this.captura = id;
    },
    addEventListener(k, fn) {
      this[k + "Listener"] = fn;
    },
    click(detail = 0) {
      let bloqueado = false;
      this.clickListener?.({
        detail,
        preventDefault() {
          bloqueado = true;
        },
        stopImmediatePropagation() {},
      });
      if (!bloqueado) this.onclick?.();
    },
    animate(frames) {
      this.fin = frames.at(-1).transform;
      return { finished: Promise.resolve() };
    },
  };
}
function evento(clientX, clientY, pointerId = 1) {
  return { clientX, clientY, pointerId, isPrimary: pointerId === 1, button: 0 };
}
function arrastre(el, x, y) {
  el.onpointerdown(evento(10, 140));
  el.onpointermove(evento(x, y));
  el.onpointerup(evento(x, y));
  el.click(1);
}
function oferta(tipo, { quieto = false, bloqueada = false } = {}) {
  const hoja = elemento(),
    pieza = elemento();
  hoja.ownerDocument = {
    createElement: elemento,
    defaultView: { matchMedia: () => ({ matches: quieto }) },
  };
  hoja.querySelector = () => pieza;
  let veces = 0;
  trato(
    { querySelector: () => hoja },
    tipo,
    { label: "Aceptar", bloqueada },
    () => veces++,
    () => "cero.webp",
  );
  return { objeto: hoja.objeto, hoja, pieza, cuenta: () => veces };
}
test("El sobre ignora un rasgado corto y un segundo dedo, y abre solo una vez", async () => {
  const { objeto, cuenta } = oferta("sobre");
  arrastre(objeto, 30, 140);
  assert.equal(cuenta(), 0);
  objeto.onpointerdown(evento(10, 140, 2));
  objeto.onpointerdown(evento(10, 140));
  objeto.onpointermove(evento(12, 140));
  objeto.onpointermove(evento(99, 140, 2));
  objeto.onpointerup(evento(99, 140, 2));
  objeto.onpointercancel(evento(99, 140, 2));
  objeto.onpointermove(evento(90, 140));
  assert.equal(objeto.style["--corte"], "80%");
  objeto.onpointerup(evento(90, 140));
  objeto.click();
  await Promise.resolve();
  assert.equal(cuenta(), 1);
});
test("Cancelar impide el clic residual. El teclado funciona con movimiento reducido", () => {
  const { objeto, cuenta } = oferta("archivo", { quieto: true });
  assert.equal(objeto.style.backgroundImage, "url(cero.webp)");
  objeto.onpointerdown(evento(0, 0));
  objeto.onpointermove(evento(70, 0));
  objeto.onpointercancel(evento(70, 0));
  objeto.click(1);
  assert.equal(cuenta(), 0);
  objeto.click();
  assert.equal(cuenta(), 1);
  assert.equal(objeto.fin, undefined);
});
test("El negativo admite giro inverso y descarta la decisión de una hoja retirada", async () => {
  const { objeto, hoja, cuenta } = oferta("archivo");
  arrastre(objeto, -80, 140);
  hoja.isConnected = false;
  await Promise.resolve();
  assert.equal(objeto.fin, "rotateY(180deg)");
  assert.equal(cuenta(), 0);
});
test("Custodia exige soltar dentro de la caja y respeta el bloqueo", async () => {
  const { pieza, cuenta } = oferta("custodia");
  for (const [x, y] of [
    [0, 30],
    [130, 30],
    [40, 0],
    [40, 120],
  ])
    arrastre(pieza, x, y);
  await Promise.resolve();
  assert.equal(cuenta(), 0);
  arrastre(pieza, 50, 50);
  await Promise.resolve();
  assert.equal(cuenta(), 1);
  assert.equal(
    oferta("custodia", { bloqueada: true }).objeto.onclick,
    undefined,
  );
});
test("El sello exige caer dentro de la hoja", () => {
  const sello = elemento(),
    hoja = elemento();
  let firmas = 0;
  sello.onclick = () => firmas++;
  firmar({ querySelector: (k) => (k === "button.gold" ? sello : hoja) });
  for (const [x, y] of [
    [0, 30],
    [140, 40],
    [50, 10],
    [40, 140],
  ])
    arrastre(sello, x, y);
  assert.equal(firmas, 0);
  arrastre(sello, 40, 40);
  assert.equal(firmas, 1);
});
test("La moneda apuesta una sola vez por deslizamiento y se desactiva fuera de Fortuna", () => {
  const b = elemento();
  let n = 0,
    activa = true;
  b.onclick = () => n++;
  b.classList = { contains: () => activa };
  moneda(b);
  moneda(b);
  arrastre(b, 50, 140);
  assert.equal(n, 0);
  arrastre(b, 0, 190);
  arrastre(b, -60, 140);
  assert.equal(n, 2);
  activa = false;
  arrastre(b, -60, 140);
  assert.equal(n, 2);
});

test("El Cambista ignora un arrastre fuera y no duplica el pago con el click sintético", () => {
  const pieza = elemento();
  let contador = 0;
  pieza.getAttribute = () => String(contador > 0);
  pieza.onclick = () => contador++;
  entregar(pieza, elemento());
  arrastre(pieza, 160, 100);
  assert.equal(contador, 0);
  arrastre(pieza, 60, 40);
  arrastre(pieza, 60, 40);
  assert.equal(contador, 1);
});
