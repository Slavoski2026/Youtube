import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "atoms-double";

/** Approved narration (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "What if every atom on Earth suddenly doubled in size?" },
  {
    id: "c1",
    chapter: { n: 1, title: "EVERYTHING GROWS" },
    text: "In an instant, your phone, your house, the oceans, the whole planet swell to twice their size. But Earth’s mass stays exactly the same.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "FEATHERWEIGHT" },
    text: "So surface gravity becomes four times weaker. You’d weigh a quarter of what you do now. And a bigger Earth spins slower: one day now lasts ninety-six hours.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "THIN AIR" },
    text: "The atmosphere puffs up four times higher, but the same air is spread over four times the area. Air pressure drops to one-sixteenth. Almost thin enough to boil the spit on your tongue.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "BURIED SATELLITES" },
    text: "In orbit, nothing moved. The ground rose to meet it. The Space Station is now buried six thousand kilometres underground.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "THE REAL TWIST" },
    text: "But here’s the real twist. Atoms are this size because of nature’s constants. To double them, you’d have to weaken the force holding electrons in place. Bonds loosen, colours shift, mountains crumble. And the chemistry keeping you alive? It might simply stop working.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c2: "REAL PHYSICS", c3: "REAL PHYSICS", c4: "REAL PHYSICS", c5: "HYPOTHESIS" };

/** Caption words always set in brand amber (Scribe spells "kilometers" and "colors" the US way). */
export const KEYWORDS = [
  "every",
  "atom",
  "atoms",
  "Earth",
  "Earth's",
  "doubled",
  "double",
  "phone",
  "house",
  "oceans",
  "planet",
  "swell",
  "twice",
  "mass",
  "gravity",
  "four",
  "weaker",
  "quarter",
  "spins",
  "slower",
  "ninety-six",
  "96",
  "hours",
  "atmosphere",
  "puffs",
  "higher",
  "area",
  "pressure",
  "one-sixteenth",
  "boil",
  "spit",
  "orbit",
  "space",
  "station",
  "buried",
  "six",
  "thousand",
  "6,000",
  "kilometers",
  "kilometres",
  "underground",
  "twist",
  "constants",
  "weaken",
  "force",
  "electrons",
  "Bonds",
  "loosen",
  "colors",
  "colours",
  "shift",
  "mountains",
  "crumble",
  "chemistry",
  "alive",
  "working",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "ATOM ON EARTH", color: P.amber }, { text: "DOUBLED IN SIZE?", size: 46 }];
