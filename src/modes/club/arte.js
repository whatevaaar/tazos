// El arte vectorial del Club (C3): la cerradura (el único emblema común) y
// la marca de cada examinador, tal cual están en assets/club/ (identidad/ y
// marcas/). Van como texto porque son SVG chicos (menos de 1 KB cada uno) y
// el build solo empaqueta WebP; test/club-view.test.js comprueba que son
// idénticos a los archivos, así que si cambia el arte se copia aquí.
//
// svg(texto, clase) los pone en línea sin tamaño fijo y fuera del árbol de
// accesibilidad (decoran: el nombre del examinador va en texto).
export const cerradura =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><path fill="#ffd21a" stroke="#191722" stroke-width="10" d="M44 180L60 104A55 55 0 1 1 140 104L156 180Z"/><path fill="#191722" d="M83 160L92 81A21 21 0 1 1 108 81L117 160Z"/></svg>';

export const marcas = {
  coleccionista:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><g id="huella" transform="rotate(22 100 100)" stroke="#191722" stroke-width="6" fill="none" stroke-linecap="round"><path id="surco0" d="M90 162V90a10 10 0 1 1 20 0q0 32 -18 36"/><path id="surco1" d="M78 156V90a22 22 0 1 1 44 0q0 36 -18 44"/><path id="surco2" d="M66 150V90a34 34 0 1 1 68 0q0 40 -18 52"/><path id="surco3" d="M54 144V90a46 46 0 1 1 92 0q0 44 -18 60"/><path id="surco4" d="M42 138V90a58 58 0 1 1 116 0q0 48 -18 68"/><path id="surco5" d="M30 132V90a70 70 0 1 1 140 0q0 52 -18 76"/><path id="surco6" d="M18 126V90a82 82 0 1 1 164 0q0 56 -18 84"/></g></svg>',
  fortuna:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><g id="ala"><path fill="#191722" d="M7 181Q32 23 194 10Q181 174 7 181"/><path fill="#ed2883" d="M20 165Q48 50 177 26Q154 142 20 165"/></g><g id="ocelo" transform="rotate(-42 100 96)"><ellipse cx="100" cy="96" rx="69" ry="35" fill="#191722"/><ellipse cx="100" cy="96" rx="48" ry="24" fill="#ffd21a"/><ellipse cx="100" cy="96" rx="24" ry="16" fill="#191722"/></g></svg>',
  quebranto:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><g id="fractura" fill="#163aab"><path d="M116 0L87 66L124 85L68 142L78 159L29 200L62 158L50 138L100 89L69 72Z"/><path id="ramas" d="M108 93L153 58L171 60L200 27L176 69L155 67L105 111ZM80 64L35 48L0 8L41 40L83 48ZM62 140L120 132L158 178L196 184L153 186L113 144Z"/></g></svg>',
  cero: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><g id="ecos" fill="none" stroke="#191722" stroke-width="5"><circle cx="77" cy="100" r="73"/><circle cx="98" cy="100" r="78"/></g><circle id="disco" cx="118" cy="100" r="81" fill="#191722"/><ellipse id="iris" cx="137" cy="100" rx="22" ry="52" transform="rotate(16 137 100)" fill="none" stroke="#fe3717" stroke-width="13"/></svg>',
};

export const svg = (text, cls) =>
  text
    .replace(/ id="[^"]*"/g, "")
    .replace(
      / width="200" height="200"/,
      ` class="${cls}" aria-hidden="true" focusable="false"`,
    );
