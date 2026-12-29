// Lo que TypeScript no puede deducir de un import (ADR 0012). Solo tipos:
// nada de esto llega al build.

// tools/build.js cambia cada imagen importada por su URL.
declare module "*.webp" {
  const url: string;
  export default url;
}
declare module "*.png" {
  const url: string;
  export default url;
}
