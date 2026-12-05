import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "sun-twice-hot";

/** Approved narration (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "What if the Sun suddenly became twice as hot?" },
  {
    id: "c1",
    chapter: { n: 1, title: "EIGHT MINUTES" },
    text: "At first, nothing would change. Sunlight takes about eight minutes to reach Earth. But once that radiation arrived, catastrophe would begin.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "16× BRIGHTER" },
    text: "Doubling the Sun's surface temperature would make it 16 times brighter. Temperatures across Earth would skyrocket.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "WORLD ON FIRE" },
    text: "Glaciers would melt, vegetation would dry out, and wildfires could spread across entire continents.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "RUNAWAY GREENHOUSE" },
    text: "As the oceans heated up, water vapour would trap even more heat. Earth could enter a runaway greenhouse effect, like Venus.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "WASTELAND" },
    text: "The oceans could slowly evaporate, leaving a scorching, uninhabitable wasteland.",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "THE ZONE MOVES" },
    text: "But here's the craziest part. The habitable zone would move four times farther from the Sun. Even Mars would be too hot.",
  },
  {
    id: "c7",
    chapter: { n: 7, title: "A NEW CRADLE" },
    text: "Meanwhile, frozen moons in the outer solar system could begin thawing. Places once too cold for life could suddenly become much more promising. The same Sun that destroyed life on Earth could create the conditions for life somewhere else.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c2: "REAL PHYSICS", c6: "REAL PHYSICS", c7: "HYPOTHESIS" };

/** Caption words always set in brand amber (Scribe writes "sixteen" and "vapor"). */
export const KEYWORDS = [
  "Sun",
  "sun's",
  "twice",
  "hot",
  "nothing",
  "Sunlight",
  "eight",
  "minutes",
  "radiation",
  "catastrophe",
  "Doubling",
  "temperature",
  "sixteen",
  "16",
  "brighter",
  "Temperatures",
  "skyrocket",
  "Glaciers",
  "melt",
  "vegetation",
  "dry",
  "wildfires",
  "continents",
  "oceans",
  "vapor",
  "vapour",
  "trap",
  "heat",
  "runaway",
  "greenhouse",
  "Venus",
  "evaporate",
  "scorching",
  "uninhabitable",
  "wasteland",
  "craziest",
  "habitable",
  "zone",
  "four",
  "farther",
  "Mars",
  "frozen",
  "moons",
  "thawing",
  "cold",
  "life",
  "promising",
  "destroyed",
  "create",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF THE SUN" }, { text: "GOT TWICE", color: P.amber }, { text: "AS HOT?", color: P.amber }];
