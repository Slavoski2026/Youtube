import type { TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "nine-lives";

/** Approved narration (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  {
    id: "cold",
    chapter: null,
    text: "You have nine lives. Every time you die, you come back completely unharmed. But once your ninth life is gone, you're gone forever.",
  },
  {
    id: "c1",
    chapter: { n: 1, title: "RECKLESS" },
    text: "At first, humanity would become incredibly reckless. Extreme sports would become more dangerous. People would take risks they would never normally consider.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "COUNTED" },
    text: "But governments could begin counting how many lives every citizen had remaining. Insurance companies might charge more if you've already lost several lives,",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "SENTENCED IN LIVES" },
    text: "and criminals could face punishments measured in lives rather than years.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "STATUS SYMBOL" },
    text: "Eventually, having nine lives remaining could become a symbol of status. Meanwhile, someone with only one life left would live in constant fear.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "DYING OF OLD AGE" },
    text: "But imagine being eighty years old and dying naturally. You come back completely healed, but you're still eighty. Would your remaining lives disappear within days?",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "THE LAST LIFE" },
    text: "And perhaps the most heartbreaking thing would be watching someone you love lose their final life while you still have eight remaining.",
  },
  {
    id: "c7",
    chapter: { n: 7, title: "THE FEAR" },
    text: "Because having nine lives wouldn't eliminate the fear of death, it would just give you eight opportunities to underestimate it. How many lives do you think you'd have left by now?",
  },
];

/** Caption words always set in brand amber (Scribe writes "80" as "eighty" here; both are listed). */
export const KEYWORDS = [
  "nine",
  "ninth",
  "lives",
  "life",
  "die",
  "unharmed",
  "forever",
  "reckless",
  "Extreme",
  "sports",
  "dangerous",
  "risks",
  "governments",
  "counting",
  "citizen",
  "Insurance",
  "charge",
  "criminals",
  "punishments",
  "years",
  "symbol",
  "status",
  "one",
  "fear",
  "eighty",
  "80",
  "naturally",
  "healed",
  "disappear",
  "days",
  "heartbreaking",
  "love",
  "final",
  "eight",
  "8",
  "9",
  "death",
  "opportunities",
  "underestimate",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "HUMAN HAD" }, { text: "NINE LIVES?", color: P.amber }];
