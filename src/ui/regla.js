// La tarjeta de una regla: lo que se ve (una miniatura), una frase corta y,
// tras «?», la regla completa. La usan las cortinillas de Canal 99 y la ficha
// del Club. Sus estilos, en minis-css.js (.corta).
//
// vista: HTML de lo que se ve; frase: 8 palabras o menos; extra: HTML que va
// abajo de la frase; completa: HTML de lo que está tras «?».
export const tarjeta = ({ vista, frase, extra = "", completa }) =>
  '<div class="regla corta">' +
  '<button type="button" class="duda" aria-expanded="false" aria-label="La regla completa">?</button>' +
  `<div class="vista">${vista}<small class="frase">${frase}</small>${extra}</div>` +
  `<div class="completa" hidden>${completa}</div></div>`;

// «?» cambia lo que se ve por la regla completa, y de regreso. El panel lleva
// `leyendo` mientras tanto.
export function wireRegla(panel) {
  const duda = panel.querySelector(".duda");
  duda.onclick = () => {
    const abre = duda.getAttribute("aria-expanded") !== "true";
    duda.setAttribute("aria-expanded", String(abre));
    panel.querySelector(".vista").hidden = abre;
    panel.querySelector(".completa").hidden = !abre;
    panel.classList.toggle("leyendo", abre);
  };
}
