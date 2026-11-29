import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "human-evolution";

/** Approved narration (the user's full script, see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  {
    id: "cold",
    chapter: null,
    text: "What will humans look like in a million years? Will we have enormous brains, longer limbs, or look nothing like humans at all?",
  },
  {
    id: "c1",
    chapter: { n: 1, title: "STILL EVOLVING" },
    text: "The truth is, humans have never stopped evolving. But imagine if evolution suddenly accelerated a thousand times.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "BUILT FOR EXTREMES" },
    text: "Within generations, humans living in extreme heat could develop bodies better suited to cooling down. Those living at high altitudes could become increasingly efficient at surviving with less oxygen.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "MARTIANS" },
    text: "And if humanity colonised Mars, weaker gravity could favour entirely different physical characteristics over generations.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "NEW SPECIES" },
    text: "But here's where things get interesting. If populations remained separated for long enough, they could evolve into completely different species. Humans on Earth might become biologically incompatible with humans born on other planets. We could develop different appearances, different abilities, and potentially even different ways of thinking.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "THE NEW ANCESTORS" },
    text: "Eventually, our descendants might look at photographs of us the same way we look at ancient human ancestors. Primitive creatures from a distant past.",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "BEYOND HUMAN" },
    text: "And perhaps the most mind-blowing part? Humanity might never actually go extinct. We might simply evolve into something that can no longer be called human.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c1: "REAL SCIENCE", c2: "REAL SCIENCE", c4: "HYPOTHESIS" };

/** Caption words always set in brand amber (Scribe spells "colonized" / "favor"). */
export const KEYWORDS = [
  "million",
  "years",
  "enormous",
  "brains",
  "longer",
  "limbs",
  "nothing",
  "evolving",
  "evolution",
  "accelerated",
  "thousand",
  "generations",
  "heat",
  "cooling",
  "altitudes",
  "oxygen",
  "Mars",
  "colonized",
  "colonised",
  "gravity",
  "interesting",
  "separated",
  "species",
  "incompatible",
  "planets",
  "appearances",
  "abilities",
  "thinking",
  "descendants",
  "photographs",
  "ancestors",
  "primitive",
  "creatures",
  "mind-blowing",
  "extinct",
  "evolve",
  "human",
];

export const TITLE: TitleLine[] = [{ text: "HUMANS IN A" }, { text: "MILLION YEARS", color: P.amber }, { text: "WHAT WILL WE LOOK LIKE?", size: 46 }];
