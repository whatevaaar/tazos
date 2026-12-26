// Ignored Build Step de Vercel (vercel.json → ignoreCommand). Cada push a
// cualquier rama generaba un preview; ahora Vercel solo construye:
// - producción (main), y
// - una rama cuyo último commit diga [preview] en el mensaje.
// Ojo con la semántica de Vercel: exit 0 = NO construir (se salta el
// deploy), exit 1 = construir.
import { pathToFileURL } from "node:url";

export const PREVIEW = "[preview]";

export function decide({
  VERCEL_ENV,
  VERCEL_GIT_COMMIT_REF,
  VERCEL_GIT_COMMIT_MESSAGE = "",
}) {
  if (VERCEL_ENV === "production" || VERCEL_GIT_COMMIT_REF === "main")
    return { build: true, why: "producción (main)" };
  if (VERCEL_GIT_COMMIT_MESSAGE.includes(PREVIEW))
    return { build: true, why: `el último commit pide ${PREVIEW}` };
  return {
    build: false,
    why: `${VERCEL_GIT_COMMIT_REF ?? "?"} no es main y su último commit no dice ${PREVIEW}`,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { build, why } = decide(process.env);
  console.log(`${build ? "Construye" : "Se salta el build"}: ${why}.`);
  process.exit(build ? 1 : 0);
}
