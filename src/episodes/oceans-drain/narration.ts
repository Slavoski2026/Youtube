import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "oceans-drain";

/** Approved narration (see script.md): the user's script, unchanged. Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "Overnight, every ocean on Earth drains away. All of it." },
  { id: "c1", chapter: { n: 1, title: "STRANDED" }, text: "Day one: cargo ships are stuck in the mud, and millions of sea creatures are stranded." },
  { id: "c2", chapter: { n: 2, title: "WALK TO FRANCE" }, text: "Britain isn't an island anymore. You could walk from Dover to France in about seven hours." },
  { id: "c3", chapter: { n: 3, title: "TREASURE HUNT" }, text: "Millions of shipwrecks are suddenly exposed… and the biggest treasure hunt in history begins." },
  { id: "c4", chapter: { n: 4, title: "THE TITANIC" }, text: "And the Titanic? You can walk right up to it, nearly four kilometres below where the sea used to be." },
  { id: "c5", chapter: { n: 5, title: "THE DEEP DARK" }, text: "Creatures almost nobody has seen alive are lying in the mud. Giant squid. Anglerfish. Things from the deep dark." },
  { id: "c6", chapter: { n: 6, title: "THE TRENCH" }, text: "The deepest point, the Mariana Trench, is eleven kilometres deep. Drop Mount Everest in, and it vanishes." },
  { id: "c7", chapter: { n: 7, title: "NO MORE RAIN" }, text: "Week one: with no ocean to evaporate, the clouds disappear. It stops raining… everywhere." },
  { id: "c8", chapter: { n: 8, title: "SCORCH AND FREEZE" }, text: "Month one: crops die without rain. And without the ocean holding heat, days get scorching… and nights freezing." },
  { id: "c9", chapter: { n: 9, title: "A RED PLANET" }, text: "Worse, about half our oxygen came from tiny plants in the sea. By year ten, Earth doesn't look blue anymore. It looks like Mars." },
  { id: "c10", chapter: { n: 10, title: "WHERE FIRST?" }, text: "So… before it all goes wrong, where are you exploring first: the Titanic, or the Mariana Trench?" },
];

export const TAGS: Partial<Record<string, TagKind>> = { c6: "REAL SCIENCE", c7: "DRAMATISED", c9: "REAL SCIENCE" };

/** Caption words always set in brand amber (Scribe spells "kilometers" the US way). */
export const KEYWORDS = [
  "ocean",
  "Earth",
  "drains",
  "cargo",
  "ships",
  "mud",
  "millions",
  "creatures",
  "stranded",
  "Britain",
  "island",
  "walk",
  "Dover",
  "France",
  "seven",
  "hours",
  "shipwrecks",
  "exposed",
  "treasure",
  "hunt",
  "Titanic",
  "four",
  "kilometers",
  "kilometres",
  "alive",
  "giant",
  "squid",
  "anglerfish",
  "deep",
  "dark",
  "deepest",
  "Mariana",
  "Trench",
  "eleven",
  "Everest",
  "vanishes",
  "clouds",
  "disappear",
  "raining",
  "everywhere",
  "crops",
  "die",
  "heat",
  "scorching",
  "freezing",
  "oxygen",
  "plants",
  "ten",
  "blue",
  "Mars",
  "exploring",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "OCEAN DRAINED", color: P.amber }, { text: "OVERNIGHT?", size: 46 }];
