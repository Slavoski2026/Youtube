import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "animals-100x";

/** Approved narration (the 60 s trim, see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "What if every animal on Earth suddenly became 100 times bigger, except humans?" },
  {
    id: "c1",
    chapter: { n: 1, title: "WITHIN SECONDS" },
    text: "Within seconds, ants would be the size of dogs, spiders bigger than cars, and your cat bigger than your house.",
  },
  { id: "c2", chapter: { n: 2, title: "CITY CHAOS" }, text: "Cities would fall into chaos, as insects crush buildings just by moving." },
  {
    id: "c3",
    chapter: { n: 3, title: "THE SQUARE-CUBE LAW" },
    text: "But here's the twist: most of them wouldn't survive. Because of the square-cube law. Make an animal 100 times taller, and its weight grows a MILLION times, but its bones only get 10,000 times stronger.",
  },
  { id: "c4", chapter: { n: 4, title: "TOO HEAVY TO LIVE" }, text: "Elephants would collapse under their own weight. Giant birds couldn't fly. Giant insects would suffocate." },
  { id: "c5", chapter: { n: 5, title: "SAVED BY WATER" }, text: "Only sea creatures might last longer, because water holds them up." },
  { id: "c6", chapter: { n: 6, title: "COLLAPSE" }, text: "Within days, food chains would collapse, and rotting remains would poison our water." },
  {
    id: "c7",
    chapter: { n: 7, title: "THE REAL THREAT" },
    text: "We'd fear being eaten by giant predators. But the biggest threat wouldn't be the animals surviving. It would be billions of them dying.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c3: "REAL PHYSICS", c4: "REAL SCIENCE" };

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "animal",
  "100",
  "bigger",
  "humans",
  "ants",
  "dogs",
  "spiders",
  "cars",
  "cat",
  "house",
  "chaos",
  "insects",
  "crush",
  "buildings",
  "twist",
  "survive",
  "square-cube",
  "law",
  "taller",
  "weight",
  "MILLION",
  "bones",
  "10,000",
  "stronger",
  "Elephants",
  "collapse",
  "birds",
  "fly",
  "suffocate",
  "sea",
  "water",
  "food",
  "chains",
  "poison",
  "eaten",
  "predators",
  "threat",
  "billions",
  "dying",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "ANIMAL GREW", color: P.amber }, { text: "100× BIGGER?", color: P.amber }];

/** "TIME SINCE THE GROWTH" readout per chapter (the cold open shows ANIMAL SIZE ×1 → ×100 instead). */
export const CLOCK: Record<string, string> = {
  c1: "10 SEC",
  c2: "5 MIN",
  c3: "1 HOUR",
  c4: "6 HOURS",
  c5: "1 DAY",
  c6: "3 DAYS",
  c7: "1 WEEK",
};
