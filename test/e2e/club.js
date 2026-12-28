import { restaurarMesa } from "./piso.js";
// C3 · el Club del Último Tazo en el navegador (Playwright, Tazos.html).
// Prueba ingreso, persistencia, reanudación y veredicto con el motor real.
// 3. Un intento completo aprobado: las cuatro pruebas, cada una a un tiro de
//    cerrarse (armada en Node con el run real: la semilla fija la apuesta y
//    la mesa; el tiro final se juega en la mesa), con su hoja entre
//    pruebas, APROBADO con credencial y rango, elegir un tazo del saldo y
//    recargar sin que se repita. C5: el Eclipse entra al aprobar, una vez;
//    la iniciación lo revela, la credencial se consulta desde el
//    expediente y el álbum lo muestra con su barrido al arrastrar.
// 5. C5: un socio de antes de C5 (Eclipse como deuda) lo cobra al entrar.
// 4. Un intento reprobado por perder: Cero gana su prueba y te vas en cero.
//
// node test/e2e/club.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh, MEMBER } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { seeded, draw } from "../../src/rng.js";
import { slot as fmt } from "../../src/match/format.js";
import { modes } from "../../src/modes/index.js";

const club = modes.club,
  { run } = club,
  ORDER = club.config.ORDER,
  // C4: el tema de un examinador (el de admisión si todavía no tiene).
  theme = (id) => club.themes[club.encounters[id].theme];

// Por HTTP, no por file:// (la recarga pierde el storage en Linux; ver
// caracterizacion.js).
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/Tazos.html`;
const url = base + "?prueba&club";
const W = 390,
  H = 844;

// Antes de cualquier script: el guardado inicial (si el storage está vacío),
// Math.random con semilla y el registro de cada escritura de tazos.v1.
function prime({ save, seed, rng }) {
  window.__primed = localStorage.getItem("tazos.v1") == null;
  if (window.__primed) localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: seed };
  Math.random = () => step(box);
  window.__writes = [];
  // C4: los remates del motivo del examinador (data-outro), en orden.
  window.__outros = [];
  new MutationObserver((list) => {
    for (const r of list)
      if (r.target.dataset?.outro) window.__outros.push(r.target.dataset.outro);
  }).observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-outro"],
  });
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "tazos.v1") window.__writes.push(String(v));
    return set.call(this, k, v);
  };
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
async function open(save, { seed = 7, at = url, dpr = 1 } = {}) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: dpr,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    seed,
    rng: draw.toString(),
  });
  await page.goto(at);
  // click y no tap: después de un tiro por CDP (con su reloj fijo), Chromium
  // descarta el clic sintético de un tap posterior.
  const tap = (t) =>
    page.getByRole("button", { name: t, exact: true }).first().click();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  return { context, page, errors, tap, read };
}
const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);
const veteran = () => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  warmed: true,
  coach: 9,
});
const myTurn = (page) =>
  page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 60000 },
  );
// Un tiro con el gesto y el reloj fijos (como caracterizacion.js): el mismo
// tiro en cada corrida.
async function shoot(page) {
  const session = await page.context().newCDPSession(page),
    at = 1_800_000_000,
    touch = (type, x, y, dt) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
        timestamp: at + dt,
      });
  await touch("touchStart", 195, 625, 0);
  await touch("touchMove", 200, 520, 0.01);
  await touch("touchEnd", 0, 0, 0.02);
}
const club_ = (s) => s.progress?.club;
// C5: cuántos tazos del Club hay en el álbum, y capturas (CAPTURAS=dir).
const eclipses = (s) => s.bag.filter((d) => d.id === MEMBER).length;
// Con CAPTURAS, espera a que terminen las animaciones de la escena.
async function snap(page, name) {
  if (!process.env.CAPTURAS) return;
  await page.waitForTimeout(2800);
  await page.screenshot({ path: process.env.CAPTURAS + "/" + name + ".png" });
}
const match_ = (s) => club_(s)?.run?.match ?? null;

try {
  // ── 1. Acceso ───────────────────────────────────────────────────────────
  {
    const { context, page, errors, tap, read } = await open(veteran(), {
      at: base + "?prueba",
    });
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await page.getByText("Calentar", { exact: true }).waitFor();
    assert.equal(
      await page.getByText("El Club del Último Tazo").count(),
      0,
      "sin ?club, el Club no se ve",
    );
    assert.equal(club_(await read()), undefined, "ni su slot");
    assert.deepEqual(errors, []);
    await context.close();
    done("sin ?club no hay Club");
  }

  // ── 2. Reprobado: hojas, mesa, recarga en pleno vuelo, salir y rendirse ──
  let start;
  {
    const { context, page, errors, tap, read } = await open(veteran(), {
      dpr: 3,
    });
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".expediente-hub").waitFor({ timeout: 30000 });
    assert.equal(await page.locator(".pestanas [disabled]").count(), 3);
    assert.equal(await page.locator(".credencial.vacia").count(), 1);
    await tap("Presentarse al examen");
    await page.locator(".hoja .reglas").waitFor();
    // La llave de las reglas ya estaba guardada cuando se pintó la hoja.
    const s1 = await read();
    assert.deepEqual(club_(s1).once, ["rules"]);
    assert.equal(club_(s1).run.folio, "0001");
    assert.equal(club_(s1).run.pool.length, 4);
    // Recargar en la hoja: al inicio, y el expediente sigue sin reglas.
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await tap("Seguir el examen");
    await page.locator(".hoja .filas").waitFor();
    assert.equal(await page.locator(".hoja .reglas").count(), 0);
    assert.equal(await page.locator(".carpeta .visados > *").count(), 4);
    const piece = page.locator(".pieza").first();
    await piece.click();
    assert.equal(await piece.getAttribute("aria-pressed"), "true");
    await piece.click();
    await tap("Ver la ficha");
    await page.locator("section.cortinilla .retrato").waitFor();
    // C4: la ficha vestida con el tema del examinador, y sigue en papel.
    const first = theme(ORDER[0]);
    if (first.intro) {
      const cls = await page.locator("section").getAttribute("class");
      for (const c of ["cortinilla", first.css, "expediente"])
        assert.ok(cls.split(" ").includes(c), cls);
    }
    assert.match(
      await page.locator("section").innerText(),
      /TÚ APUESTAS · 4 TAZOS[\s\S]*EL COLECCIONISTA PONE · 3 TAZOS/i,
    );
    await tap("Volver a la hoja");
    await tap("Aceptar la prueba");
    await myTurn(page);
    assert.equal(await page.locator("main.campaign #say").count(), 1);
    assert.equal(await page.locator("#piles > div > span:visible").count(), 0);
    // C4: el motivo del examinador sobre la mesa, sin recibir toques.
    if (first.motif) {
      const motif = page.locator(".motivo-mesa." + first.css);
      assert.equal(await motif.count(), 1);
      assert.equal(await motif.getAttribute("aria-hidden"), "true");
      assert.equal(
        await motif.evaluate((el) => getComputedStyle(el).pointerEvents),
        "none",
      );
    }
    // Un contexto 2D restaurado pierde la escala sin que cambie el viewport.
    // Simularlo en reposo: incluso la esquina opuesta debe repintarse.
    for (const viewport of [
      { width: 354, height: 768 },
      { width: W, height: H },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForFunction(() => {
        const el = document.querySelector("main > canvas");
        return el.width === innerWidth * 2 && el.height === innerHeight * 2;
      });
      const pixels = await page.evaluate(restaurarMesa);
      assert.deepEqual(pixels, [255, 0, 2, 2]);
    }
    // La mesa se guarda después de ready(): con su foto, sin tiro.
    const s2 = await read(),
      m = match_(s2);
    assert.ok(club_(s2).run.live);
    assert.ok(m.positions?.length === 7 && !m.pending);
    assert.ok(!s2.active, "una prueba no va en state.active");
    assert.match(await page.locator("output").innerText(), /VIDAS/);
    start = s2;
    assert.deepEqual(errors, []);
    await context.close();
    done("expediente, primera hoja una vez, ficha y mesa guardada");
  }
  {
    // a) Sin recargar: el tiro corre en vivo.
    const pendingOf = (page) =>
      page.evaluate(() =>
        JSON.parse(
          window.__writes.find(
            (w) => JSON.parse(w).progress?.club?.run?.match?.pending,
          ),
        ),
      );
    const resolved = (page) =>
      page
        .waitForFunction(
          () => {
            const has = (w) => JSON.parse(w).progress?.club?.run?.match,
              i = window.__writes.findIndex((w) => has(w)?.pending);
            return (
              i >= 0 &&
              window.__writes
                .slice(i + 1)
                .find((w) => has(w) && !has(w).pending)
            );
          },
          null,
          { timeout: 30000 },
        )
        .then((h) => h.jsonValue())
        .then(JSON.parse);
    const live = await open(start);
    await myTurn(live.page);
    await shoot(live.page);
    const livePending = await pendingOf(live.page),
      liveResult = await resolved(live.page);
    assert.deepEqual(live.errors, []);
    await live.context.close();
    // b) Recargando en pleno vuelo: la prueba se retoma (run.live) y
    //    replay() resuelve el mismo tiro.
    const reload = await open(start);
    await myTurn(reload.page);
    await shoot(reload.page);
    await reload.page.waitForFunction(() =>
      window.__writes.some(
        (w) => JSON.parse(w).progress?.club?.run?.match?.pending,
      ),
    );
    const reloadPending = await pendingOf(reload.page);
    await reload.page.reload();
    const after = await reload.page
      .waitForFunction(() => window.__writes[0], null, { timeout: 60000 })
      .then((h) => h.jsonValue())
      .then(JSON.parse);
    assert.equal(await reload.page.evaluate(() => window.__primed), false);
    assert.deepEqual(
      match_(reloadPending).pending,
      match_(livePending).pending,
      "el mismo tiro en las dos corridas",
    );
    const a = match_(after),
      b = match_(liveResult);
    assert.ok(!a.pending);
    for (const k of ["table", "won", "turn", "positions", "fmt", "mods"])
      assert.deepEqual(a[k], b[k], `recargar en pleno vuelo: el mismo ${k}`);
    // Sigue en la mesa, no en el inicio.
    await reload.page.waitForFunction(
      () => document.querySelector("section").hidden,
    );
    assert.deepEqual(reload.errors, []);

    // Salir y seguir después: el intento queda, fuera de la mesa.
    const { page, read, tap } = reload;
    await myTurn(page);
    await page.locator("#home").click();
    await page.locator("section.pausa").waitFor();
    assert.equal(
      await page
        .locator("section.pausa .actions")
        .evaluate((el) => getComputedStyle(el).backgroundImage),
      "none",
    );
    await tap("Salir y seguir después");
    await page.locator(".dock").waitFor();
    const parked = await read();
    assert.equal(club_(parked).run.live, false);
    assert.ok(match_(parked));
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    assert.equal(
      await page.locator("section").isHidden(),
      false,
      "recargar después de salir abre el inicio",
    );
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await tap("Volver a la mesa");
    await myTurn(page);
    assert.deepEqual(
      match_(await read()).positions,
      match_(parked).positions,
      "la misma prueba",
    );
    // Rendirse es REPROBADO, con su hoja y sin escena intermedia.
    const bag = (await read()).bag;
    await page.locator("#home").click();
    await page.locator("section.pausa").waitFor();
    await tap("Rendirse · REPROBADO");
    await page.locator('.sello[aria-label="REPROBADO"]').waitFor();
    const sheet = await page.locator(".hoja").innerText();
    assert.match(sheet, /FOLIO 0001/i);
    assert.match(sheet, /Última prueba\s*1 de 4 · El Coleccionista/);
    assert.match(sheet, /Al empezar esa prueba\s*4 tazos/);
    assert.match(sheet, /Saldo final\s*0 tazos/);
    const failed = await read();
    assert.equal(club_(failed).run, null);
    assert.equal(club_(failed).last.outcome, "fail");
    assert.deepEqual(failed.bag, bag, "el álbum no se toca");
    // Reintentar: inmediato, otro folio y otra semilla, sin reglas.
    await tap("Reintentar");
    await page.locator(".hoja .filas").waitFor();
    const again = await read();
    assert.equal(club_(again).run.folio, "0002");
    assert.notEqual(club_(again).run.seed, club_(start).run.seed);
    assert.equal(await page.locator(".hoja .reglas").count(), 0);
    assert.deepEqual(reload.errors, []);
    await reload.context.close();
    done("recarga en pleno vuelo, salir y seguir, rendirse y reintentar");
  }

  // ── 3. Un intento completo aprobado ─────────────────────────────────────
  // La prueba en curso, a un tiro de cerrarse a favor del aspirante: el
  // examinador ya no tira y casi toda su apuesta ya es tuya. Cualquier tiro
  // la cierra (sin volteo, se acaban los tiros; con volteo, el examinador
  // ya no alcanza).
  function nearWin(s) {
    const m = run.match(s);
    const theirs = m.table.filter((d) => d.owner === 1);
    m.won[0].push(...theirs.slice(1));
    m.table = m.table.filter((d) => d.owner === 0 || d === theirs[0]);
    fmt(m).shots = [5, 6];
    m.turn = 0;
    m.positions = null;
    club_(s).run.live = true;
    return s;
  }
  // Lo contrario: el examinador volteó casi todo y ya no se le alcanza.
  function nearLoss(s) {
    const m = run.match(s);
    const theirs = m.table.filter((d) => d.owner === 1);
    m.won[1].push(...m.table.filter((d) => d !== theirs[0]));
    m.table = [theirs[0]];
    fmt(m).shots = [5, 6];
    m.turn = 0;
    m.positions = null;
    club_(s).run.live = true;
    return s;
  }
  // Juega el tiro que la cierra (puede tomar más de uno con Fortuna) y
  // espera la hoja.
  async function close(page, sheet) {
    for (let k = 0; k < 6; k++) {
      await myTurn(page);
      const before = await page.evaluate(() => window.__writes.length);
      await shoot(page);
      // La hoja, o el turno siguiente guardado con la prueba todavía abierta.
      const out = await Promise.race([
        page
          .locator(sheet)
          .waitFor({ timeout: 30000 })
          .then(() => true),
        page
          .waitForFunction(
            (n) =>
              window.__writes.slice(n).some((w) => {
                const m = JSON.parse(w).progress.club.run?.match;
                return m && !m.pending && m.positions;
              }),
            before,
            { timeout: 30000, polling: 200 },
          )
          .then(() => false),
      ]);
      if (out) return;
    }
    const left = await page.evaluate(() => {
      const r = JSON.parse(localStorage.getItem("tazos.v1")).progress.club.run;
      return JSON.stringify({
        at: r.at,
        live: r.live,
        m: r.match && {
          turn: r.match.turn,
          fmt: r.match.fmt,
          table: r.match.table.length,
          won: r.match.won.map((w) => w.length),
          pending: !!r.match.pending,
        },
      });
    });
    await page.screenshot({ path: "club-no-cerro.png" });
    throw new Error("la prueba no cerró: " + left);
  }
  {
    const s = veteran();
    run.begin(s, { seed: 2027, now: Date.UTC(2026, 11, 27, 12) });
    run.seen(s, "rules");
    const bag = JSON.parse(JSON.stringify(s.bag));
    const { context, page, errors, tap, read } = await open(nearWin(s));
    for (let i = 0; i < ORDER.length; i++) {
      // Retoma la prueba al arrancar (run.live), detrás de la puerta del Club.
      await close(page, i < ORDER.length - 1 ? ".hoja .proximo" : ".sello");
      // C4: al cerrar la prueba ganada, el remate del examinador.
      const t = theme(ORDER[i]);
      if (t.outro)
        assert.deepEqual(await page.evaluate(() => window.__outros), [
          t.outro.win,
        ]);
      const now = await read(),
        r = club_(now).run;
      assert.equal(r.log.length, i + 1);
      assert.equal(r.log[i].enc, ORDER[i]);
      assert.equal(r.log[i].winner, 0);
      assert.equal(match_(now), null, "liquidada y guardada");
      if (i === ORDER.length - 1) break;
      assert.equal(r.at, i + 1);
      const sheet = await page.locator(".hoja").innerText();
      assert.match(
        sheet,
        new RegExp("Saldo\\s*" + r.pool.length + " tazo", "i"),
      );
      assert.equal(await page.locator(".carpeta .rubrica").count(), r.at);
      assert.match(sheet, /Prueba \d de 4/);
      assert.match(
        sheet,
        new RegExp(club.encounters[ORDER[i + 1]].opponent.name, "i"),
      );
      // La siguiente, a un tiro de cerrarse (desde lo que guardó el juego).
      await page.evaluate(
        (v) => localStorage.setItem("tazos.v1", v),
        JSON.stringify(nearWin(now)),
      );
      await page.reload();
    }
    // APROBADO: credencial con número y rango, y el saldo final.
    const passed = await read(),
      p = club_(passed);
    assert.ok(p.run.done && p.member);
    const sheet = await page.locator("section").innerText();
    assert.match(sheet, /APROBADO/);
    assert.match(sheet, /Socio Nº 0001/i);
    assert.match(sheet, new RegExp(p.member.rank, "i"));
    assert.match(
      sheet,
      new RegExp("desde " + club.view.fecha(p.member.since), "i"),
    );
    // C5: al aprobar ya entró el tazo del Club (Eclipse), y nada más.
    const eclipse = passed.bag.at(-1);
    assert.deepEqual(passed.bag.slice(0, -1), bag, "solo el Eclipse");
    assert.deepEqual([eclipse.id, eclipse.safe], [MEMBER, true]);
    assert.equal(eclipse.got.how, "socio");
    assert.ok(passed.granted.includes("club:eclipse"));
    assert.equal(p.member.eclipse.paid, true);
    await snap(page, "iniciacion-aprobado");
    // Recargar antes de elegir: el premio sigue esperando en el Club, y el
    // Eclipse no se repite.
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".sello").waitFor({ timeout: 30000 });
    assert.equal(eclipses(await read()), 1);
    await tap("Recibir el tazo del Club");
    await page.locator(".lenti.eclipse").waitFor();
    await snap(page, "iniciacion-tazo");
    // Tocarlo cambia de toma (sin giroscopio).
    await page.locator(".lenti.eclipse").click();
    assert.ok(
      await page
        .locator(".lenti.eclipse")
        .evaluate((e) => e.classList.contains("flip")),
    );
    await page.waitForTimeout(1000);
    await snap(page, "iniciacion-tazo-b");
    assert.equal(eclipses(await read()), 1, "revelar no entrega otro");
    await tap("Elegir tu tazo del saldo");
    await page.locator("button.premio").first().waitFor();
    assert.equal(
      await page.locator("button.premio").count(),
      p.run.pool.length,
    );
    await page.locator("button.premio").nth(1).click();
    await page.getByText("Para tu álbum").waitFor();
    const got = await read();
    assert.equal(got.bag.length, bag.length + 2);
    const d = got.bag.at(-1);
    assert.equal(d.id, p.run.pool[1].id);
    assert.equal(d.got.how, "club");
    assert.ok(!d.play && d.uid);
    assert.equal(club_(got).run, null);
    assert.equal(club_(got).last.outcome, "complete");
    // Recargar no repite el premio, y el expediente muestra la credencial.
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".credencial.socio").waitFor();
    assert.match(
      await page.locator(".credencial.socio").innerText(),
      /Socio Nº 0001/i,
    );
    assert.equal((await read()).bag.length, bag.length + 2);
    await snap(page, "expediente-socio");
    // C5: la credencial se vuelve a consultar, con el tazo del Club.
    await page.locator(".credencial.socio").click();
    await page.locator(".credencial-grande .lenti.eclipse").waitFor();
    const card = await page.locator(".credencial-grande").innerText();
    assert.match(card, /Socio Nº\s*0001/i);
    assert.match(card, /Permanente/i);
    assert.match(card, new RegExp(p.member.rank, "i"));
    await snap(page, "credencial");
    await tap("Al expediente");
    await page.locator(".expediente-hub").waitFor();
    // El Eclipse en el álbum: su vitrina se arrastra para ver la toma B.
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    assert.equal(eclipses(await read()), 1, "recargar no lo duplica");
    await page.locator(".dock button").first().click();
    await page.locator(`#grid [data-id="${MEMBER}"]`).click();
    await page.locator(".vitrina .lent.eclipse").waitFor();
    assert.match(await page.locator(".copies").innerText(), /Eclipse/);
    assert.match(
      await page.locator(".copies").innerText(),
      /Credencial del Club/,
    );
    await snap(page, "album-eclipse");
    const disc = await page.locator(".vitrina .disc").boundingBox();
    await page.mouse.move(disc.x + disc.width / 2, disc.y + disc.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      disc.x + disc.width / 2 + 14,
      disc.y + disc.height / 2,
      { steps: 4 },
    );
    const t = await page
      .locator(".vitrina .disc")
      .evaluate((e) => +getComputedStyle(e).getPropertyValue("--t"));
    assert.ok(t > 0 && t <= 1, "arrastrar mueve la sombra: " + t);
    await snap(page, "album-eclipse-arrastre");
    await page.mouse.up();
    assert.deepEqual(errors, []);
    await context.close();
    done("intento completo: APROBADO, Eclipse, credencial, premio y álbum");
  }

  // ── 4. Reprobado por perder: Cero gana y te vas en cero ─────────────────
  {
    const s = veteran();
    run.begin(s, { seed: 99, now: 1 });
    run.seen(s, "rules");
    for (let i = 0; i < ORDER.length - 1; i++) {
      const m = run.match(s);
      m.won[0].push(...m.table.splice(0));
      fmt(m).winner = 0;
      run.commit(s);
    }
    const before = club_(s).run.pool.length;
    const { context, page, errors, tap, read } = await open(nearLoss(s));
    await close(page, ".sello");
    // C4: el remate de la prueba perdida.
    const t = theme(ORDER.at(-1));
    if (t.outro)
      assert.deepEqual(await page.evaluate(() => window.__outros), [
        t.outro.lose,
      ]);
    const sheet = await page.locator(".hoja").innerText();
    assert.match(sheet, /REPROBADO/);
    assert.match(sheet, /Última prueba\s*4 de 4 · El Número Cero/);
    assert.match(
      sheet,
      new RegExp("Al empezar esa prueba\\s*" + before + " tazos"),
    );
    assert.match(sheet, /Saldo final\s*0 tazos/);
    assert.equal(club_(await read()).last.quit, false);
    await tap("Salir");
    await page.locator(".dock").waitFor();
    assert.deepEqual(errors, []);
    await context.close();
    done("REPROBADO por perder la última prueba");
  }

  // ── 5. C5: un socio de antes, con el Eclipse como deuda ─────────────────
  {
    const s = veteran();
    run.begin(s, { seed: 12, now: Date.UTC(2026, 11, 27, 12) });
    for (let i = 0; i < ORDER.length; i++) {
      const m = run.match(s);
      m.won[0].push(...m.table.splice(0));
      fmt(m).winner = 0;
      run.commit(s, { now: Date.UTC(2026, 11, 27, 12) });
    }
    run.choose(s, 0);
    // Como quedaba un aprobado antes de C5.
    s.bag = s.bag.filter((d) => d.id !== MEMBER);
    s.granted = s.granted.filter((k) => k !== "club:eclipse");
    club_(s).member.eclipse.paid = false;
    const { context, page, errors, tap, read } = await open(s);
    await page.locator(".dock").waitFor({ timeout: 30000 });
    assert.equal(eclipses(await read()), 0, "la carga no lo paga");
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".credencial.socio").waitFor({ timeout: 30000 });
    const paid = await read();
    assert.equal(eclipses(paid), 1, "entrar al Club paga la deuda");
    assert.equal(club_(paid).member.eclipse.paid, true);
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".credencial.socio").waitFor({ timeout: 30000 });
    assert.equal(eclipses(await read()), 1, "una sola vez");
    assert.deepEqual(errors, []);
    await context.close();
    done("la deuda del Eclipse se paga al entrar, una vez");
  }

  // ── 6. Quebranto: el último tiro de la prueba sale en blanco ────────────
  // Bug de C4 (#147): el quiebre sacaba el tazo de la mesa sin que el mundo
  // se armara de nuevo, y el render tronaba en artKey. La mesa, lejos de
  // donde cae el tiro fijo: el tiro sale en blanco y cierra la prueba
  // (2–1 con el quiebre contado).
  {
    const s = veteran();
    run.begin(s, { seed: 2027, now: 1 });
    run.seen(s, "rules");
    for (let i = 0; i < 2; i++) {
      const m = run.match(s);
      m.won[0].push(...m.table.splice(0));
      fmt(m).winner = 0;
      run.commit(s);
    }
    const m = run.match(s);
    assert.equal(m.enc, "quebranto");
    const theirs = m.table.filter((d) => d.owner === 1),
      lead = theirs.slice(0, 2);
    m.won[0].push(...lead);
    m.table = m.table.filter((d) => !lead.includes(d));
    assert.ok(m.table.filter((d) => d.owner === 0).length >= 1);
    fmt(m).shots = [5, 6];
    m.turn = 0;
    // En el borde del círculo, del lado del examinador.
    m.positions = m.table.map((_, i, all) => {
      const a = Math.PI * (1.15 + (0.7 * i) / Math.max(1, all.length - 1));
      return {
        p: { x: 2.7 * Math.cos(a), y: 0.1, z: 2.7 * Math.sin(a) },
        q: { x: 0, y: 0, z: 0, w: 1 },
      };
    });
    club_(s).run.live = true;
    const { context, page, errors, read } = await open(s);
    await myTurn(page);
    await shoot(page);
    await page.locator(".hoja .proximo").waitFor({ timeout: 30000 });
    // Que la mesa siga dibujándose unos cuadros después del cierre.
    await page.waitForTimeout(600);
    const r = club_(await read()).run;
    assert.equal(r.log.at(-1).enc, "quebranto");
    assert.equal(r.log.at(-1).winner, 0);
    // Tu saldo: menos el quebrado, más los dos suyos que volteaste.
    assert.equal(r.log.at(-1).end, r.log.at(-1).start + 1, "se quedó uno");
    assert.deepEqual(errors, []);
    await context.close();
    done("Quebranto: el último tiro en blanco cierra sin romper la mesa");
  }
  {
    const s = veteran();
    const r = run.begin(s, { seed: 24, revision: 2 });
    r.at = 3;
    r.log = ORDER.slice(0, 3).map((enc) => ({
      enc,
      start: 1,
      end: 1,
      winner: 0,
    }));
    const m = run.match(s);
    r.live = true;
    const { context, page, read, errors } = await open(s);
    await myTurn(page);
    assert.match(await page.locator("output").innerText(), /EN PIE/);
    await shoot(page);
    await page.waitForFunction(
      () => {
        const next = JSON.parse(localStorage.getItem("tazos.v1")).progress.club
          .run?.match;
        return !next || next.examen.vacio.tiros > 0;
      },
      null,
      { timeout: 60000 },
    );
    const current = match_(await read());
    if (current) assert.ok(current.examen.vacio.tiros > m.examen.vacio.tiros);
    assert.deepEqual(errors, []);
    await context.close();
    done("Cero cuenta supervivientes tras el lanzamiento");
  }
  {
    const s = veteran();
    const r = run.begin(s, { seed: 14, revision: 2 });
    r.at = 1;
    r.log.push({ enc: ORDER[0], winner: 0, start: 1, end: 1 });
    run.seen(s, "rules");
    const { context, page, tap, read, errors } = await open(s);
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await tap("Seguir el examen");
    const sobre = page.locator(".sobre .objeto");
    const rect = await sobre.boundingBox();
    await page.mouse.move(rect.x + 12, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width - 12, rect.y + rect.height / 2, {
      steps: 10,
    });
    await page.mouse.up();
    await sobre.waitFor({ state: "detached" });
    const elegida = club_(await read()).run;
    assert.ok(elegida.pool[0].holo);
    await tap("Aceptar la prueba");
    await myTurn(page);
    await tap("Doble");
    await page.reload();
    await myTurn(page);
    await tap("Cancelar doble");
    const vuelta = club_(await read()).run;
    assert.deepEqual(vuelta.pool, elegida.pool);
    assert.equal(vuelta.match.examen.apuesta, false);
    assert.deepEqual(errors, []);
    await context.close();
    done("El sobre y Doble se conservan al reanudar");
  }
  {
    const s = veteran();
    const r = run.begin(s, { seed: 14, revision: 3 });
    r.at = 1;
    r.pool[0].origen = "El Coleccionista";
    r.log.push({ enc: ORDER[0], winner: 0, start: 4, end: 4 });
    run.seen(s, "rules");
    const { context, page, tap, read, errors } = await open(s);
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await tap("Seguir el examen");
    await tap("El Cambista");
    await tap("Elegir apuesta");
    await page.locator("button.premio").first().click();
    await tap("Apostar · 1/4");
    assert.deepEqual(club_(await read()).run.elegidos, [1]);
    await tap("El Cambista");
    await tap("Retirarme con un tazo");
    await page.locator("button.premio").first().click();
    await tap("Confirmar retiro · 1/1");
    assert.equal(club_(await read()).run, null);
    assert.equal((await read()).bag.at(-1).got.origen, "El Coleccionista");
    assert.deepEqual(errors, []);
    await context.close();
    done("El Cambista guarda la apuesta y liquida el retiro");
  }
} finally {
  await browser.close();
  server.close();
}
