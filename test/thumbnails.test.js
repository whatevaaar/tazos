import { test } from "node:test";
import assert from "node:assert/strict";
import { thumbnailCache } from "../src/render/thumbnails.js";

test("idle and synchronous prints keep the rim of the winning image", () => {
  let finish;
  let rim = true;
  const cache = thumbnailCache(
    (key) => key,
    () => ({
      rim,
      canvas: {
        toBlob(cb) {
          finish = cb;
        },
        toDataURL: () => "sync",
      },
    }),
  );
  cache.printAhead("metal");
  rim = false;
  assert.deepEqual(cache.get("metal"), { url: "sync", rim: false });
  finish(new Blob());
  assert.deepEqual(cache.get("metal"), { url: "sync", rim: false });

  rim = true;
  cache.printAhead("foil");
  rim = false;
  finish(new Blob());
  const foil = cache.get("foil");
  assert.equal(foil.rim, true);
  assert.match(foil.url, /^blob:/);
  URL.revokeObjectURL(foil.url);
});
