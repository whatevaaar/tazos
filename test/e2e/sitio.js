// Tazos.html por HTTP para las pruebas que recargan la página, no por
// file://: con el contexto en memoria de Playwright y la máquina cargada,
// Chromium pierde lo escrito en localStorage al recargar una página file://
// (18 de 83 recargas; por HTTP, 0 de 173). La prueba ve entonces una partida
// vieja, o la que ella misma siembra, y parece que el juego no guardó.
// 127.0.0.1 y no localhost: sin service worker (src/activos.js).
//
// La dirección es `url`; el servidor no detiene el final de la prueba.
import fs from "node:fs";
import http from "node:http";

const html = fs.readFileSync(
  process.env.TAZOS ?? new URL("../../Tazos.html", import.meta.url),
);
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
server.unref();
export const url = `http://127.0.0.1:${server.address().port}/Tazos.html`;
