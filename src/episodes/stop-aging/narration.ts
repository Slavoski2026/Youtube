import type { TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "stop-aging";

/** Approved narration (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "At midnight, every human on Earth stops aging at twenty-five." },
  { id: "c1", chapter: { n: 1, title: "THE GLOW-UP" }, text: "Your grandparents wake up looking younger than your parents." },
  { id: "c2", chapter: { n: 2, title: "DAY 1" }, text: "Day one: anti-aging cream becomes the most useless product on Earth." },
  { id: "c3", chapter: { n: 3, title: "YEAR 1" }, text: "Year one: nobody dies of old age. But babies keep being born… and nobody leaves." },
  { id: "c4", chapter: { n: 4, title: "YEAR 20" }, text: "Year twenty: the planet is packed. A one-bed flat costs four million pounds." },
  { id: "c5", chapter: { n: 5, title: "YEAR 80" }, text: "Year eighty: five generations, all twenty-five. Pensions are scrapped, because nobody ever retires." },
  { id: "c6", chapter: { n: 6, title: "YEAR 500" }, text: "Year five hundred: the only way to die is an accident. So crossing the road feels like skydiving." },
  { id: "c7", chapter: { n: 7, title: "YOUR CHOICE" }, text: "So… would you stop at twenty-five, or keep getting older? Tell me in the comments." },
];

/** Caption words always set in brand amber (digit forms too, in case of a re-transcription). */
export const KEYWORDS = [
  "midnight",
  "human",
  "stops",
  "aging",
  "twenty-five",
  "25",
  "grandparents",
  "younger",
  "parents",
  "Day",
  "anti-aging",
  "cream",
  "useless",
  "Year",
  "nobody",
  "dies",
  "old",
  "babies",
  "born",
  "leaves",
  "twenty",
  "20",
  "packed",
  "one-bed",
  "flat",
  "four",
  "million",
  "pounds",
  "eighty",
  "80",
  "generations",
  "Pensions",
  "scrapped",
  "retires",
  "hundred",
  "500",
  "die",
  "accident",
  "crossing",
  "road",
  "skydiving",
  "stop",
  "older",
  "comments",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF HUMANS" }, { text: "STOPPED AGING", color: P.amber }, { text: "AT 25?", color: P.amber }];

/** The hook text over the first shots. */
export const HOOK = ["TODAY, NOBODY AGES.", "EVER AGAIN."];

/** Chapter stamps: label + big value, shown on the cut into each chapter. */
export const STAMPS: Partial<Record<string, [string, string]>> = {
  c2: ["DAY", "1"],
  c3: ["YEAR", "1"],
  c4: ["YEAR", "20"],
  c5: ["YEAR", "80"],
  c6: ["YEAR", "500"],
};

/** WORLD POPULATION per chapter (dramatised: births continue, nobody dies of old age). [from, to] */
export const POPULATION: Record<string, [number, number]> = {
  cold: [8_000_000_000, 8_000_000_000],
  c1: [8_000_000_000, 8_000_000_040],
  c2: [8_000_000_400, 8_000_380_000],
  c3: [8_000_400_000, 8_134_000_000],
  c4: [10_620_000_000, 10_640_000_000],
  c5: [19_300_000_000, 19_330_000_000],
  c6: [71_800_000_000, 71_850_000_000],
  c7: [71_850_000_000, 71_860_000_000],
};
