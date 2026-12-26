import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { decide } from "../tools/vercel-ignore.js";

const script = fileURLToPath(
  new URL("../tools/vercel-ignore.js", import.meta.url),
);
// Lo que hace Vercel: correr el comando con sus variables y mirar el exit
// code (0 = saltar el build, 1 = construir).
const exit = (env) =>
  spawnSync(process.execPath, [script], {
    env: { PATH: process.env.PATH, ...env },
    encoding: "utf8",
  }).status;

test("vercel ignoreCommand: main construye, aunque no diga [preview]", () => {
  assert.equal(
    exit({
      VERCEL_ENV: "production",
      VERCEL_GIT_COMMIT_REF: "main",
      VERCEL_GIT_COMMIT_MESSAGE: "Merge pull request #120",
    }),
    1,
  );
  assert.equal(decide({ VERCEL_GIT_COMMIT_REF: "main" }).build, true);
});

test("vercel ignoreCommand: una rama solo construye con [preview]", () => {
  const ref = "refactor/f2-orden";
  assert.equal(
    exit({
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_REF: ref,
      VERCEL_GIT_COMMIT_MESSAGE: "Ajusta el sobre\n\nCo-Authored-By: x",
    }),
    0,
  );
  assert.equal(
    exit({
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_REF: ref,
      VERCEL_GIT_COMMIT_MESSAGE: "Ajusta el sobre [preview]\n\nCuerpo",
    }),
    1,
  );
  // En el cuerpo del mensaje también cuenta.
  assert.equal(
    decide({
      VERCEL_GIT_COMMIT_REF: ref,
      VERCEL_GIT_COMMIT_MESSAGE: "Título\n\n[preview] para el playtest",
    }).build,
    true,
  );
  // Sin variables (no es Vercel): no construye.
  assert.equal(exit({}), 0);
  assert.equal(decide({ VERCEL_GIT_COMMIT_MESSAGE: "[PREVIEW]" }).build, false);
});
