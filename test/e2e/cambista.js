import assert from "node:assert/strict";
export async function pruebaCambista({
  open,
  veteran,
  run,
  ORDER,
  club_,
  done,
}) {
  const s = veteran();
  const r = run.begin(s, { seed: 14, revision: 3 });
  r.at = 1;
  r.pool[0].origen = "El Coleccionista";
  r.log.push({ enc: ORDER[0], winner: 0, start: 4, end: 4 });
  run.seen(s, "rules");
  const { context, page, tap, read, errors } = await open(s);
  await tap("Jugar");
  await tap("El Club de la Última Chapa");
  await tap("Seguir el examen");
  // La ficha cabe entera, y tocar una chapa tuya la saca de la apuesta.
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const fuera = await page.evaluate(() =>
      [...document.querySelectorAll("section :is(button, .pieza, .riesgo)")]
        .map((b) => [b.textContent, b.getBoundingClientRect()])
        .filter(
          ([, q]) =>
            q.top < 0 || q.bottom > innerHeight || q.right > innerWidth,
        )
        .map(([text, q]) => text + " " + q.bottom),
    );
    assert.deepEqual(fuera, [], `la ficha a ${width}×${height}`);
  }
  const mia = page.locator(".tuyas button").nth(1);
  await mia.click();
  assert.equal(await mia.getAttribute("aria-pressed"), "false");
  assert.equal(
    await page.locator(".pista").innerText(),
    "Las grises no se juegan.",
  );
  assert.deepEqual(club_(await read()).run.elegidos, [1, 3, 4]);
  await page.getByRole("button", { name: "Apostar tres" }).waitFor();
  await mia.click();
  await tap("El Cambista");
  await tap("Elegir apuesta");
  await page.locator("button.premio").first().click();
  await tap("Apostar · 1/4");
  assert.deepEqual(club_(await read()).run.elegidos, [1]);
  await tap("El Cambista");
  await tap("Retirarme con una chapa");
  await page.locator("button.premio").first().click();
  await tap("Confirmar retiro · 1/1");
  assert.equal(club_(await read()).run, null);
  assert.equal((await read()).bag.at(-1).got.origen, "El Coleccionista");
  assert.deepEqual(errors, []);
  await context.close();
  done("El Cambista guarda la apuesta y liquida el retiro");
}
