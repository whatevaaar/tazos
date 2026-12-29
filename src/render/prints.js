import { artKey, maskId } from "../artkeys.js";
import { cursed } from "../dungeon.js";
import { lighting } from "./inspection.js";
import { thumbnailCache } from "./thumbnails.js";
import { finishPrint } from "./discs.js";
import { printFace } from "./materials.js";
export function prints(printStyle, artwork, reduce) {
  const lightDisc = lighting(printStyle, artwork, reduce);
  const { get: thumbnail, printAhead } = thumbnailCache(
    (d) => artKey({ id: d.id, edition: d.edition }) + "#" + printStyle(d),
    (d) => {
      const face = artKey({ id: d.id, edition: d.edition });
      const args = [artwork(face), maskId(face), printStyle(d)];
      const printed = finishPrint(...args);
      return {
        canvas: printed ?? printFace(...args),
        rim: !!printed || cursed(d.id),
      };
    },
  );
  const url = (d) => thumbnail(d).url;
  // A cursed piece also gets its other face ready: painting it for the first
  // time in the middle of an impact cost a frame.
  function warm(d) {
    printAhead(d);
    if (cursed(d.id)) artwork(artKey({ id: d.id, take: "b" }));
  }
  function faceBackground(d) {
    const { url, rim } = thumbnail(d);
    return `${d.holo ? " foil" : ""}${rim ? " printed" : ""}" style="background-image:url(${url})`;
  }
  return { lightDisc, printAhead: warm, url, faceBackground };
}
