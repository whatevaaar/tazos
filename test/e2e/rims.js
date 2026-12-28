import { checkAquaArt } from "./aqua-assets.js";
import assert from "node:assert/strict";

// Reuse the post-pack save in an isolated context. Both copies must expose
// the same art in the grid and the inspector, with exactly one rim.
export async function checkRims(browser, save) {
  for (const fallback of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    try {
      if (!fallback) await checkAquaArt(page);
      await page.addInitScript(
        ({ save, fallback }) => {
          if (fallback) {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
              return kind === "webgl2" ? null : get.call(this, kind, ...args);
            };
          }
          const uid = Math.max(...save.bag.map((d) => d.uid)) + 1;
          const got = { how: "inicial" };
          save.bag.push(
            { id: 58, k: 0, aqua: true, uid: uid + 2, got },
            { id: 12, k: 2, uid, got },
            { id: 12, k: 0, holo: true, uid: uid + 1, got },
          );
          localStorage.setItem("tazos.v1", JSON.stringify(save));
        },
        { save, fallback },
      );
      await page.goto(new URL("../../Tazos.html", import.meta.url).href);
      await page.locator(".dock button").filter({ hasText: "Álbum" }).click();
      for (const kind of ["3", "1", "6"]) {
        await page.locator('[data-key="kind"]').selectOption(kind);
        const card = page.locator(
          `#grid [data-id="${kind === "6" ? 58 : 12}"]`,
        );
        const tile = card.locator(".face");
        const detail = page.locator("#inspect .front");
        const rim = (locator) =>
          locator.evaluate((el) => {
            const before = getComputedStyle(el, "::before");
            return {
              css: before.display !== "none" && before.content !== "none",
              image: el.style.backgroundImage,
            };
          });
        const small = await rim(tile);
        await card.click();
        const large = await rim(detail);
        if (kind === "6")
          assert.match(
            await page.locator(".shelf small").innerText(),
            /Gen III/i,
          );
        // Aqua paints its acrylic rim in Canvas2D too.
        assert.equal(small.css, fallback && kind !== "6");
        assert.deepEqual(large, small);
        assert.equal(await detail.locator("canvas").count(), fallback ? 0 : 1);
        await page.getByText("Volver al álbum", { exact: true }).click();
      }
    } finally {
      await page.close();
    }
  }
}

export async function waitForPending(page) {
  await page.waitForFunction(
    () => !JSON.parse(localStorage.getItem("tazos.v1")).active?.pending,
    null,
    { timeout: 6000 },
  );
}
