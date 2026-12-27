// Cereales Dinamita (ADR 0005 §3.4, fase M8d), a commercial: your next
// throw blows up on the first piece it touches (physics BLAST), and it is
// spent on that throw, hit or miss. The run injects it as an extraMod
// (encounters.js commercials()); it waits for m.canal.ad to be its own
// (the `ad` action of match.js). Until M8f it writes m.canal.ad.
import { boost, thrown } from "../canal.js";

export const dinamita = {
  id: "dinamita",
  // After match.js reported the sponsor on the air (and after Gallo's
  // charge: neither reads what the other writes).
  onThrow(m, who) {
    if (who !== 0 || boost(m) !== "dinamita") return;
    return { blast: true, spent: thrown(m) };
  },
};
