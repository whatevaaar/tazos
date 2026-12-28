import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("Vercel solo despliega main sin gastar cuota en cancelaciones", () => {
  const url = new URL("../vercel.json", import.meta.url);
  const config = JSON.parse(readFileSync(url, "utf8"));
  assert.equal("ignoreCommand" in config, false);
  assert.deepEqual(config.git.deploymentEnabled, { "**": false, main: true });
});
