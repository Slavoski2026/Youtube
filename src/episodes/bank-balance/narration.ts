import type { TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "bank-balance";

/** The user's script, word for word (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "Overnight, everyone's bank balance appears above their head. Yours says twelve pounds forty-seven." },
  {
    id: "c1",
    chapter: { n: 1, title: "FAKE RICH" },
    text: "Day one: that guy with the designer clothes and the sports car? Three pounds twelve. Fake rich people get exposed everywhere.",
  },
  { id: "c2", chapter: { n: 2, title: "DATING BY NUMBERS" }, text: "Week one: dating changes overnight. People check your number before your face." },
  { id: "c3", chapter: { n: 3, title: "THE QUIET MILLIONAIRE" }, text: "Week two: the richest person on your street? The quiet cleaner who's been saving for forty years." },
  { id: "c4", chapter: { n: 4, title: "BIG NUMBER, BIG TARGET" }, text: "Month one: thieves start following anyone with a big number." },
  {
    id: "c5",
    chapter: { n: 5, title: "THE BANK RUN" },
    text: "So the rich pull all their money out of the banks. Every number drops to zero… and nobody knows who's really rich anymore. Except you. Still twelve forty-seven.",
  },
  { id: "c6", chapter: { n: 6, title: "SHOW OR HIDE?" }, text: "So… would you want your number on show, or hidden forever?" },
];

/** Time stamps that slam in at chapter starts (the script's on-screen text). */
export const STAMPS: Partial<Record<string, { label: string; n: string }>> = {
  c1: { label: "DAY", n: "1" },
  c2: { label: "WEEK", n: "1" },
  c3: { label: "WEEK", n: "2" },
  c4: { label: "MONTH", n: "1" },
};

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "Overnight",
  "bank",
  "balance",
  "twelve",
  "pounds",
  "forty-seven",
  "designer",
  "sports",
  "car",
  "Three",
  "Fake",
  "rich",
  "exposed",
  "dating",
  "number",
  "face",
  "richest",
  "cleaner",
  "saving",
  "forty",
  "thieves",
  "following",
  "big",
  "money",
  "banks",
  "zero",
  "nobody",
  "Except",
  "Still",
  "show",
  "hidden",
  "forever",
];

export const TITLE: TitleLine[] = [
  { text: "WHAT IF EVERYONE", size: 64 },
  { text: "COULD SEE YOUR", size: 64 },
  { text: "BANK BALANCE?", color: P.amber, size: 84 },
];

/** Slavoski's balance, all episode long. */
export const MINE = 12.47;
