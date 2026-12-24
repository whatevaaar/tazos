// Gen I expansion fronts (IDs 12–23, append-only) and one back per family.
import nessie from "./assets/gen1/fronts/nessie.webp";
import jersey from "./assets/gen1/fronts/jersey-devil.webp";
import mokele from "./assets/gen1/fronts/mokele-mbembe.webp";
import rana from "./assets/gen1/fronts/hombre-rana.webp";
import cerebro from "./assets/gen1/fronts/cerebro-de-marte.webp";
import insectoide from "./assets/gen1/fronts/insectoide.webp";
import gusano from "./assets/gen1/fronts/gusano-lunar.webp";
import robot from "./assets/gen1/fronts/robot-sonda.webp";
import hidra from "./assets/gen1/fronts/hidra.webp";
import quimera from "./assets/gen1/fronts/quimera.webp";
import pegaso from "./assets/gen1/fronts/pegaso.webp";
import escila from "./assets/gen1/fronts/escila.webp";
import criptidos from "./assets/gen1/backs/criptidos.webp";
import invasores from "./assets/gen1/backs/invasores.webp";
import mitologia from "./assets/gen1/backs/mitologia.webp";
const load = (src) => {
  const i = new Image();
  i.src = src;
  return i;
};
export const fronts = [
  nessie,
  jersey,
  mokele,
  rana,
  cerebro,
  insectoide,
  gusano,
  robot,
  hidra,
  quimera,
  pegaso,
  escila,
].map(load);
export const backs = [criptidos, invasores, mitologia].map(load);
export const loaded = Promise.all([...fronts, ...backs].map((i) => i.decode()));
