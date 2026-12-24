import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("pageerror", console.error);
  await page.goto(new URL("Tazos.html", import.meta.url).href);
  await page.waitForSelector("[aria-pressed=true]");
  await page.screenshot({ path: "start.png" });
  for (const label of ["Plástico", "Jumbo", "Metálico"]) {
    await page.getByLabel("Reiniciar torre").tap();
    await page.getByText(label).tap();
    await page.touchscreen.tap(195, 600);
    await page.waitForFunction(
      () => document.querySelector("output").innerText.includes("TIROS 1"),
      null,
      { timeout: 6000 },
    );
    assert.match(await page.locator("output").innerText(), /VOLTEADOS [1-5]/);
    console.log(await page.locator("output").innerText());
    await page.screenshot({ path: label + ".png" });
  }
} finally {
  await browser.close();
}
