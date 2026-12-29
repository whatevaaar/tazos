import { KEY } from "./save.js";
import { grant } from "./progress/bus.js";
import { sodas, aquaCopy } from "./collection.js";
import { logo } from "./ui/logo.js";

const key = "gen3:regalo-aqua";
export const pendingGift = (s) => !s.granted?.includes(key);
export function claimGift(s, now, random = Math.random) {
  if (!pendingGift(s)) return [];
  s.granted ??= [];
  const pool = [...sodas];
  const draw = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
  const pieces = [{ id: draw(), k: 0 }, { id: draw(), k: 0 }, aquaCopy(draw())];
  return grant(
    s,
    pieces.map((d) => ({ ...d, got: { how: "regalo-aqua", at: now } })),
    key,
  );
}

export function giftButton(dock, state, store, load, open) {
  if (!store || !pendingGift(state)) return;
  const button = document.createElement("button");
  button.className = "aqua-gift";
  button.setAttribute("aria-label", "Regalo Aqua garantizado");
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40" stroke="#101c1c" stroke-width="2"><path fill="#65efff" d="M6 15h32v22H6z"/><path fill="#ffd34d" d="M3 10h38v9H3zM19 10h6v27h-6z"/><path fill="#fc639a" d="M22 10Q7 11 12 3Q18 0 22 10Q29 -1 33 4Q36 11 22 10Z"/></svg><b>Aqua</b><span>Regalo</span>`;
  button.onclick = load(() => {
    if (button.disabled) return;
    // A previous tab may have claimed the gift since home was painted.
    if (!pendingGift(state)) return;
    try {
      if (localStorage.getItem(KEY) != null) {
        const saved = store.read();
        if (
          !pendingGift(saved) ||
          saved.next !== state.next ||
          saved.last !== state.last
        )
          return location.reload();
      }
    } catch {
      return;
    }
    button.disabled = true;
    open("gift");
  });
  dock.append(button);
}

export function packArt(gift, pieces, backs, family) {
  const abisales = 4;
  const logos = (gift ? pieces.map((d) => family(d.id)) : [0, 2, abisales])
    .map((f) => '<i style="background-image:url(' + backs[f].src + ')"></i>')
    .join("");
  return (
    '<div class="spill"><div class="plane"></div><div class="packet' +
    (gift ? " aqua-pack" : "") +
    '"><div class="strip"><span class="rip"></span></div><div class="body"><span class="logos">' +
    logos +
    "</span><b>" +
    (gift ? "AQUA" : logo("logo-sobre")) +
    "</b><small>" +
    (gift ? "3 Refrescos · Aqua garantizado" : "3 piezas · Gen I · II · III") +
    '</small></div></div><div class="tags"></div></div><small class=hint>Desliza el dedo sobre la tira para romperlo</small>'
  );
}
// Another tab may have opened today's pack since this one loaded.
export function lastPack(state, store) {
  try {
    const saved = store?.read().last;
    if (saved != null && saved > (state.last ?? -Infinity)) state.last = saved;
  } catch {}
}
