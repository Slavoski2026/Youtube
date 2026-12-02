import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "mosquito-pop";

/** Approved narration (the user's full script, unchanged; see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "What would happen if every mosquito on Earth suddenly exploded at the exact same time?" },
  {
    id: "c1",
    chapter: { n: 1, title: "TRILLIONS" },
    text: "There are potentially trillions of mosquitoes on our planet. And within a single second, every single one would burst into tiny pieces.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "THE GREAT POP" },
    text: "Swamps would sound like giant bowls of Rice Krispies. Anyone standing near a mosquito swarm would be covered in insect remains.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "A HEALTHIER WORLD" },
    text: "But after the initial chaos, humanity would experience something incredible. Diseases like malaria and dengue would lose their primary method of transmission, potentially saving hundreds of thousands of lives every year.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "HUNGRY NATURE" },
    text: "However, nature wouldn't be celebrating. Fish, frogs, spiders and other animals would suddenly lose a source of food. Certain plants that rely on mosquitoes for pollination could struggle to reproduce.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "NATURE ADAPTS" },
    text: "But surprisingly, many ecosystems could eventually adapt, with other insects filling the gap.",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "QUIET SUMMER" },
    text: "And because mosquitoes would no longer exist, humanity could finally enjoy summer evenings without constantly slapping themselves. No more itchy bites. No more buzzing next to your ear at three in the morning. For once, an explosion might actually make the world a better place.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c1: "EXPERT ESTIMATE", c3: "REAL SCIENCE", c4: "REAL SCIENCE" };

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "mosquito",
  "mosquitoes",
  "exploded",
  "trillions",
  "planet",
  "second",
  "burst",
  "pieces",
  "Swamps",
  "Rice",
  "Krispies",
  "swarm",
  "covered",
  "remains",
  "chaos",
  "incredible",
  "Diseases",
  "malaria",
  "dengue",
  "transmission",
  "saving",
  "lives",
  "nature",
  "Fish",
  "frogs",
  "spiders",
  "food",
  "plants",
  "pollination",
  "reproduce",
  "ecosystems",
  "adapt",
  "insects",
  "summer",
  "slapping",
  "itchy",
  "bites",
  "buzzing",
  "three",
  "3",
  "explosion",
  "better",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "MOSQUITO", color: P.amber }, { text: "EXPLODED AT ONCE?", size: 46 }];

/** "MOSQUITOES ON EARTH" readout: a commonly cited estimate (~110 trillion), racing to 0 on "burst". */
export const MOSQUITO_COUNT = 110e12;
