import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { PRINT_SIZE } from "../src/render/print-size.js";
test("Caras nuevas y renovadas a 512 con canal alfa", () => {
  const legacy = JSON.parse(readFileSync("tools/legacy-faces.json", "utf8"));
  for (const file of readdirSync("assets", { recursive: true })) {
    const name = file.replaceAll("\\", "/");
    if (
      !/(^|\/)(fronts|flips|eclipse|mazmorra-infinita)\/[^/]+\.webp$|^gen\d+\/\d+\.webp$/.test(
        name,
      )
    )
      continue;
    const b = readFileSync("assets/" + name);
    if (legacy[name] === createHash("sha256").update(b).digest("hex")) {
      delete legacy[name];
      continue;
    }
    assert.equal(b.toString("ascii", 8, 16), "WEBPVP8X", name);
    assert.ok(b[20] & 16, name);
    for (const offset of [24, 27])
      assert.equal(b.readUIntLE(offset, 3) + 1, PRINT_SIZE, name);
  }
  assert.deepEqual(Object.keys(legacy), []);
});
