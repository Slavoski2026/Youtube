import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "sand-gold";

/** Approved narration (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "At midnight, every grain of sand on Earth turns into pure gold." },
  { id: "c1", chapter: { n: 1, title: "DAY ONE" }, text: "Day one: everyone races to the beach. But gold is heavy. One bucket weighs more than you do." },
  { id: "c2", chapter: { n: 2, title: "A GOLDEN PLANET" }, text: "The Sahara is now the biggest pile of gold in history. From space, Africa glows." },
  { id: "c3", chapter: { n: 3, title: "THE CRASH" }, text: "Week one: there's so much gold, it's worth almost nothing. Your gold chain? Same value as a handful of sand." },
  { id: "c4", chapter: { n: 4, title: "EMPTY VAULTS" }, text: "Countries kept gold in their vaults as a safety net. Overnight, that safety net is gone." },
  {
    id: "c5",
    chapter: { n: 5, title: "NO SAND, NO CONCRETE" },
    text: "Then builders realise something. Concrete is made with sand. So is glass. Without sand, nothing new gets built.",
  },
  { id: "c6", chapter: { n: 6, title: "NO NEW CHIPS" }, text: "Computer chips are made from silicon, and silicon comes from sand. New phones and laptops? Stuck." },
  { id: "c7", chapter: { n: 7, title: "THE NEW GOLD" }, text: "Factories start smashing up rocks to make new sand. A single bag of it now costs more than a gold bar." },
  { id: "c8", chapter: { n: 8, title: "HOT FEET" }, text: "And a day at the beach? Gold heats up like a frying pan. Bring flip-flops." },
  { id: "c9", chapter: { n: 9, title: "GOLD OR SAND?" }, text: "So… if you could only keep one, gold or sand?" },
];

export const TAGS: Partial<Record<string, TagKind>> = { c1: "REAL PHYSICS", c5: "REAL SCIENCE", c6: "REAL SCIENCE", c8: "REAL PHYSICS" };

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "midnight",
  "sand",
  "gold",
  "beach",
  "heavy",
  "bucket",
  "Sahara",
  "biggest",
  "Africa",
  "glows",
  "nothing",
  "chain",
  "vaults",
  "safety",
  "gone",
  "Concrete",
  "glass",
  "built",
  "chips",
  "silicon",
  "phones",
  "laptops",
  "Stuck",
  "rocks",
  "bag",
  "bar",
  "frying",
  "pan",
  "flip-flops",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF ALL SAND" }, { text: "TURNED INTO", size: 64 }, { text: "GOLD?", color: P.amber }];
