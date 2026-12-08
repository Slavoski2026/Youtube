import type { TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "age-ten-again";

/** The user's script, unchanged (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "You wake up. You're 10 years old again… but you remember everything." },
  { id: "c1", chapter: { n: 1, title: "DAY ONE" }, text: "Day one: back at school. You already know every answer. Your teacher thinks you're a genius." },
  {
    id: "c2",
    chapter: { n: 2, title: "YEAR ONE" },
    text: "Year one: you put every penny of birthday money into Bitcoin. You know exactly where it's going.",
  },
  { id: "c3", chapter: { n: 3, title: "AGE EIGHTEEN" }, text: "Age eighteen: you're a millionaire. Every mistake from your first life? Avoided." },
  {
    id: "c4",
    chapter: { n: 4, title: "SOMETHING'S WRONG" },
    text: "But something's wrong. You changed one small thing… and your best mate never sits next to you. He doesn't even know your name.",
  },
  { id: "c5", chapter: { n: 5, title: "THE ONE YOU LOVED" }, text: "The person you loved? You never meet them. Different school, different life." },
  { id: "c6", chapter: { n: 6, title: "EVERYTHING, NOBODY" }, text: "You've got everything you ever wanted… and nobody who knows the real you." },
  { id: "c7", chapter: { n: 7, title: "WOULD YOU GO BACK?" }, text: "So… would you go back to 10, knowing you could lose everyone you've ever met?" },
];

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "wake",
  "10",
  "ten",
  "remember",
  "everything",
  "school",
  "answer",
  "genius",
  "penny",
  "birthday",
  "Bitcoin",
  "exactly",
  "eighteen",
  "millionaire",
  "mistake",
  "Avoided",
  "wrong",
  "small",
  "best",
  "mate",
  "name",
  "loved",
  "never",
  "Different",
  "wanted",
  "nobody",
  "real",
  "back",
  "lose",
  "everyone",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF YOU WOKE UP", size: 58 }, { text: "AGE 10", color: P.amber, size: 96 }, { text: "WITH ALL YOUR MEMORIES?", size: 46 }];

/** "YOUR AGE" readout per chapter (hidden from chapter 4 on, when the story turns). */
export const AGE_BY_BLOCK: Record<string, number | undefined> = { cold: 10, c1: 10, c2: 11, c3: 18 };

/** The big stamps from the user's script (DAY 1, YEAR 1, AGE 18). */
export const STAMPS: Record<string, { label: string; value: string } | undefined> = {
  c1: { label: "DAY", value: "1" },
  c2: { label: "YEAR", value: "1" },
  c3: { label: "AGE", value: "18" },
};
