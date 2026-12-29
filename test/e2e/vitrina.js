import assert from "node:assert/strict";
export async function checkVitrina(page, tap, finishIds) {
  const discBox = await page.locator(".vitrina .disc").boundingBox();
  for (const dx of [-40, 40]) {
    const x = discBox.x + discBox.width / 2,
      y = discBox.y + discBox.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y);
    assert.equal(
      await page
        .locator(".vitrina .disc")
        .evaluate((el) => el.style.getPropertyValue("--t")),
      "1",
    );
    await page.mouse.up();
  }
  // Read actual pixels: a failed shader can leave the CSS thumbnail visible.
  await tap("Volver al álbum");
  await page.locator('#grid [data-id="0"]').tap();
  const prints = [];
  for (const uid of finishIds) {
    await page.locator(`.copies [data-uid="${uid}"]`).tap();
    const face = page.locator(".vitrina .front canvas");
    const sample = () => face.evaluate((c) => c.toDataURL("image/png"));
    const before = await sample();
    await face.scrollIntoViewIfNeeded();
    const box = await face.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6);
    assert.notEqual(await sample(), before, "el reflejo responde al arrastre");
    await page.mouse.up();
    prints.push(before);
  }
  assert.equal(new Set(prints).size, 2, "Cristal y Cromo son distintos");
  await tap("Volver al álbum");
  await page.locator('#grid [data-id="70"]').tap();
  const front = page.locator(".vitrina .front canvas");
  await front.scrollIntoViewIfNeeded();
  const rect = await front.boundingBox();
  await page.mouse.move(rect.x + rect.width / 3, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.locator('.vitrina canvas[data-revealed="true"]').waitFor();
  const revealed = await front.evaluate((c) => c.toDataURL());
  await page.mouse.up();
  const disc = page.locator(".vitrina .disc");
  await page.locator(".vitrina .disc:not(.held)").waitFor();
  assert.match(
    await disc.evaluate((el) => el.style.transform),
    /rotateY\(0deg\)/,
  );
  await page.locator('.vitrina canvas[data-revealed="false"]').waitFor();
  await page.waitForFunction(
    (before) =>
      document.querySelector(".vitrina canvas").toDataURL() !== before,
    revealed,
  );
  await disc.tap();
  await page.waitForFunction(() =>
    document
      .querySelector(".vitrina .disc")
      .style.transform.includes("rotateY(180deg)"),
  );
}
