import { cast, dungeon, keyFor } from "./src/dungeon.js";
import { PACKED } from "./src/collection.js";
import { seal } from "./src/render/curse.js";
import g58 from "./assets/gen3/58.webp";
import g59 from "./assets/gen3/59.webp";
import g60 from "./assets/gen3/60.webp";
import g61 from "./assets/gen3/61.webp";
import g62 from "./assets/gen3/62.webp";
import g63 from "./assets/gen3/63.webp";
import g64 from "./assets/gen3/64.webp";
import g65 from "./assets/gen3/65.webp";
import gback from "./assets/gen3/back.webp";
import gfloat from "./assets/gen3/float.webp";
import { imagen, url, loaded } from "./src/activos.js";
// Fronts for IDs 12 onward (append-only) and one back per family.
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
import g2devoralunas from "./assets/gen2/fronts/devoralunas.webp";
import g2ojoInfinito from "./assets/gen2/fronts/ojo-infinito.webp";
import g2diosCiego from "./assets/gen2/fronts/dios-ciego.webp";
import g2sinrostro from "./assets/gen2/fronts/sinrostro.webp";
import g2carneEstelar from "./assets/gen2/fronts/carne-estelar.webp";
import g2elDurmiente from "./assets/gen2/fronts/el-durmiente.webp";
import g2laGrieta from "./assets/gen2/fronts/la-grieta.webp";
import g2hilandero from "./assets/gen2/fronts/hilandero.webp";
import g2kraken from "./assets/gen2/fronts/kraken.webp";
import g2leviatan from "./assets/gen2/fronts/leviatan.webp";
import g2serpienteMarina from "./assets/gen2/fronts/serpiente-marina.webp";
import g2pezDiablo from "./assets/gen2/fronts/pez-diablo.webp";
import g2calamarColosal from "./assets/gen2/fronts/calamar-colosal.webp";
import g2sirenaAbisal from "./assets/gen2/fronts/sirena-abisal.webp";
import g2cangrejoFantasma from "./assets/gen2/fronts/cangrejo-fantasma.webp";
import g2medusaAbisal from "./assets/gen2/fronts/medusa-abisal.webp";
import g2kappa from "./assets/gen2/fronts/kappa.webp";
import g2tengu from "./assets/gen2/fronts/tengu.webp";
import g2oni from "./assets/gen2/fronts/oni.webp";
import g2kitsune from "./assets/gen2/fronts/kitsune.webp";
import g2nekomata from "./assets/gen2/fronts/nekomata.webp";
import g2rokurokubi from "./assets/gen2/fronts/rokurokubi.webp";
import g2karakasa from "./assets/gen2/fronts/karakasa.webp";
import g2yukiOnna from "./assets/gen2/fronts/yuki-onna.webp";
import b2horroresCosmicos from "./assets/gen2/backs/horrores-cosmicos.webp";
import b2abisales from "./assets/gen2/backs/abisales.webp";
import b2yokai from "./assets/gen2/backs/yokai.webp";
// Canal 99: lenticular prizes. Take A is the front; take B shows when tilted.
import c9superPancho from "./assets/canal99/fronts/super-pancho.webp";
import c9mugreYPelusa from "./assets/canal99/fronts/mugre-y-pelusa.webp";
import c9chicasDelApocalipsis from "./assets/canal99/fronts/chicas-del-apocalipsis.webp";
import c9capitanMandibula from "./assets/canal99/fronts/capitan-mandibula.webp";
import c9rocco from "./assets/canal99/fronts/rocco.webp";
import c9profesorDesastre from "./assets/canal99/fronts/profesor-desastre.webp";
import c9ultraGalloZ from "./assets/canal99/fronts/ultra-gallo-z.webp";
import c9tito from "./assets/canal99/fronts/tito.webp";
import c9bsuperPancho from "./assets/canal99/flips/super-pancho.webp";
import c9bmugreYPelusa from "./assets/canal99/flips/mugre-y-pelusa.webp";
import c9bchicasDelApocalipsis from "./assets/canal99/flips/chicas-del-apocalipsis.webp";
import c9bcapitanMandibula from "./assets/canal99/flips/capitan-mandibula.webp";
import c9brocco from "./assets/canal99/flips/rocco.webp";
import c9bprofesorDesastre from "./assets/canal99/flips/profesor-desastre.webp";
import c9bultraGalloZ from "./assets/canal99/flips/ultra-gallo-z.webp";
import c9btito from "./assets/canal99/flips/tito.webp";
import c9canal99 from "./assets/canal99/fronts/canal-99.webp";
import c9bcanal99 from "./assets/canal99/flips/canal-99.webp";
import c9reverso from "./assets/canal99/backs/reverso.webp";
import c9estatica from "./assets/canal99/backs/estatica.webp";
import f9pancho from "./assets/canal99/floors/pancho.webp";
import f9mugre from "./assets/canal99/floors/mugre.webp";
import f9chicas from "./assets/canal99/floors/chicas.webp";
import f9mandibula from "./assets/canal99/floors/mandibula.webp";
import f9rocco from "./assets/canal99/floors/rocco.webp";
import f9profesor from "./assets/canal99/floors/profesor.webp";
import f9gallo from "./assets/canal99/floors/gallo.webp";
import f9tito from "./assets/canal99/floors/tito.webp";
import a9dinamita from "./assets/canal99/ads/cereales-dinamita.webp";
import a9pegatodo from "./assets/canal99/ads/chicles-pegatodo.webp";
import a9refresco from "./assets/canal99/ads/refresco-relampago.webp";
import a9rayos from "./assets/canal99/ads/lentes-rayos-x.webp";
import a9rebobin from "./assets/canal99/ads/videoclub-rebobin.webp";
// El Club (C5): the member's tazo, its Eclipse take and the family's back.
// They ship with the first download, not in the Club's own deferred
// bundle: the album shows them whenever the tazo is yours.
import k0front from "./assets/club/fronts/cero.webp";
import k0eclipse from "./assets/club/eclipse/cero.webp";
import coleccionistaA from "./assets/club/fronts/coleccionista.webp";
import fortunaA from "./assets/club/fronts/fortuna.webp";
import quebrantoA from "./assets/club/fronts/quebranto.webp";
import coleccionistaB from "./assets/club/eclipse/coleccionista.webp";
import fortunaB from "./assets/club/eclipse/fortuna.webp";
import quebrantoB from "./assets/club/eclipse/quebranto.webp";
import k0back from "./assets/club/papel/forro.webp";
// UX-1: each import is the asset's key; src/activos.js makes the image and
// sets its src when its bundle arrives (inicio, or resto for Canal 99).
const offsets = new Map();
function load(key) {
  const image = imagen(key);
  // Printed ring centered at x=157 in the 320px master.
  const shift = 0.009375;
  if (key === c9tito) offsets.set(image, shift);
  return image;
}
export function drawFront(ctx, image, size) {
  ctx.drawImage(image, 0, 0, size, size);
  const dx = offsets.get(image);
  if (dx) ctx.drawImage(image, dx * size, 0, size, size);
}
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
  g2devoralunas,
  g2ojoInfinito,
  g2diosCiego,
  g2sinrostro,
  g2carneEstelar,
  g2elDurmiente,
  g2laGrieta,
  g2hilandero,
  g2kraken,
  g2leviatan,
  g2serpienteMarina,
  g2pezDiablo,
  g2calamarColosal,
  g2sirenaAbisal,
  g2cangrejoFantasma,
  g2medusaAbisal,
  g2kappa,
  g2tengu,
  g2oni,
  g2kitsune,
  g2nekomata,
  g2rokurokubi,
  g2karakasa,
  g2yukiOnna,
  c9superPancho,
  c9mugreYPelusa,
  c9chicasDelApocalipsis,
  c9capitanMandibula,
  c9rocco,
  c9profesorDesastre,
  c9ultraGalloZ,
  c9tito,
  c9canal99,
  k0front,
  g58,
  g59,
  g60,
  g61,
  g62,
  g63,
  g64,
  g65,
].map(load);
export const backs = [
  criptidos,
  invasores,
  mitologia,
  b2horroresCosmicos,
  b2abisales,
  b2yokai,
  c9reverso,
  k0back,
  gback,
].map(load);
// Take B of each two-take tazo, in ID order (48 onward: Canal 99 and the
// Club's Eclipse), and Canal 99's static back.
export const flips = [
  c9bsuperPancho,
  c9bmugreYPelusa,
  c9bchicasDelApocalipsis,
  c9bcapitanMandibula,
  c9brocco,
  c9bprofesorDesastre,
  c9bultraGalloZ,
  c9btito,
  c9bcanal99,
  k0eclipse,
].map(load);
// Malditos use two complete prints, outside the metal and foil atlas.
fronts.push(...cast.map((name) => load(keyFor(name))));
for (const [i, id] of dungeon.entries())
  flips[id - PACKED] = load(keyFor(cast[i], true));
fronts.push(...[coleccionistaA, fortunaA, quebrantoA].map(load));
flips.push(...[coleccionistaB, fortunaB, quebrantoB].map(load));
let dungeonBack;
Object.defineProperty(backs, backs.length, {
  enumerable: true,
  get: () => (dungeonBack ??= seal()),
});
export const statik = load(c9estatica);
export const floating = load(gfloat);
export { loaded };
// Canal 99: each show plays on its own floor, a seamless tile drawn in the
// world (see game.js). Shows without one keep the banqueta. Keyed by the
// art's key (its path, which is what an import gives after the build): a
// theme names its floor by that key (M9, src/present/stage.js).
export const floors = Object.fromEntries(
  [
    f9pancho,
    f9mugre,
    f9chicas,
    f9mandibula,
    f9rocco,
    f9profesor,
    f9gallo,
    f9tito,
  ].map((key) => [key, load(key)]),
);
// Canal 99 sponsors, keyed as canal.js names them. Plain URLs: shown as
// <img>, read when a screen is drawn (after the rest of the art is in).
export const brands = Object.defineProperties(
  {},
  Object.fromEntries(
    Object.entries({
      dinamita: a9dinamita,
      pegatodo: a9pegatodo,
      refresco: a9refresco,
      rayos: a9rayos,
      rebobin: a9rebobin,
    }).map(([k, key]) => [k, { get: () => url(key), enumerable: true }]),
  ),
);
