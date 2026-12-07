import type { Caption } from "@remotion/captions";
import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "all-volcanoes";

/**
 * Approved narration (option B, the light trim; see script.md). Block texts are written as the captions
 * read after `fixWords()` ("1,350", "1815"), so `blockTimes()` finds every chapter start.
 */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "What would happen if every volcano on Earth erupted at the exact same time?" },
  {
    id: "c1",
    chapter: { n: 1, title: "1,350 VOLCANOES" },
    text: "There are around 1,350 potentially active volcanoes on our planet, plus many more underwater.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "THE ASH RISES" },
    text: "If they all erupted simultaneously, enormous clouds of ash would rise into the atmosphere.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "BURIED" },
    text: "Entire cities near volcanoes could be buried, aircraft would be grounded, and underwater eruptions could trigger tsunamis.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "THE REAL THREAT" },
    text: "But lava wouldn't be humanity's biggest problem. It would be the sky.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "THE SUN FADES" },
    text: "If enough volcanic sulphur reached the upper atmosphere, it could form particles that reflect sunlight back into space. Global temperatures could plummet,",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "VOLCANIC WINTER" },
    text: "crops could fail, food could run out, and whole countries could freeze in the middle of summer. It's called a volcanic winter.",
  },
  {
    id: "c7",
    chapter: { n: 7, title: "1815" },
    text: "In 1815, the eruption of just ONE volcano, Mount Tambora, helped cause the Year Without a Summer.",
  },
  {
    id: "c8",
    chapter: { n: 8, title: "YEARS OF COLD" },
    text: "Now imagine hundreds of major eruptions happening simultaneously. The effects could last for years. Ironically, a catastrophe caused by fire could leave humanity fighting to survive the cold.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c1: "REAL SCIENCE", c5: "REAL SCIENCE", c7: "REAL HISTORY", c8: "HYPOTHESIS" };

/** Caption words always set in brand amber. */
export const KEYWORDS = [
  "every",
  "volcano",
  "volcanoes",
  "erupted",
  "1,350",
  "active",
  "underwater",
  "simultaneously",
  "ash",
  "atmosphere",
  "cities",
  "buried",
  "aircraft",
  "grounded",
  "eruptions",
  "tsunamis",
  "lava",
  "sky",
  "sulphur",
  "sunlight",
  "space",
  "temperatures",
  "plummet",
  "crops",
  "food",
  "freeze",
  "summer",
  "winter",
  "1815",
  "ONE",
  "Tambora",
  "Year",
  "Summer",
  "hundreds",
  "years",
  "fire",
  "cold",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF EVERY" }, { text: "VOLCANO", color: P.amber }, { text: "ERUPTED AT ONCE?", size: 46 }];

export const VOLCANO_COUNT = 1350;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

/**
 * Caption fixes on the Scribe words (applied at runtime, so a re-import keeps them): spoken numbers as
 * digits ("one thousand three hundred fifty" → "1,350", "eighteen fifteen" → "1815"), the user's spelling
 * "sulphur", the script's emphasis on ONE and the capitals of "the Year Without a Summer".
 */
export const fixWords = (words: Caption[]): Caption[] => {
  const out: Caption[] = [];
  const merge = (i: number, n: number, text: string) => {
    const a = words[i];
    const b = words[i + n - 1];
    const trail = b.text.trim().replace(/^[A-Za-z0-9']+/, "");
    out.push({ ...a, text: (a.text.startsWith(" ") ? " " : "") + text + trail, endMs: b.endMs, timestampMs: Math.round((a.startMs + b.endMs) / 2) });
  };
  const seq = (i: number, toks: string[]) => toks.every((t, k) => words[i + k] && norm(words[i + k].text) === t);
  const ywas = words.findIndex((_, i) => seq(i, ["the", "year", "without", "a", "summer"]));
  const caps = new Set(ywas >= 0 ? [ywas + 1, ywas + 2, ywas + 4] : []);
  for (let i = 0; i < words.length; i++) {
    if (seq(i, ["one", "thousand", "three", "hundred", "fifty"])) {
      merge(i, 5, "1,350");
      i += 4;
      continue;
    }
    if (seq(i, ["eighteen", "fifteen"])) {
      merge(i, 2, "1815");
      i += 1;
      continue;
    }
    const w = words[i];
    const lead = w.text.startsWith(" ") ? " " : "";
    const core = w.text.trim();
    let text = w.text;
    if (norm(core) === "sulfur") text = lead + core.replace(/sulfur/i, "sulphur");
    else if (norm(core) === "one" && seq(i + 1, ["volcano"])) text = lead + "ONE";
    else if (caps.has(i)) text = lead + core.charAt(0).toUpperCase() + core.slice(1);
    out.push(text === w.text ? w : { ...w, text });
  }
  return out;
};
