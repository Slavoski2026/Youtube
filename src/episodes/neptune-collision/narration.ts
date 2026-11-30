import type { TagKind, TitleLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import type { NarrationBlock } from "../../slavoski/timeline";

export const SLUG = "neptune-collision";

/** The user's script, unchanged (see script.md). Edit here and in script.md together. */
export const BLOCKS: NarrationBlock[] = [
  { id: "cold", chapter: null, text: "Neptune is heading directly towards Earth. And it's nearly 17 times more massive than our planet." },
  {
    id: "c1",
    chapter: { n: 1, title: "THE PULL" },
    text: "Long before the collision, its enormous gravity would begin pulling on Earth. Ocean tides would become increasingly extreme, flooding coastal cities as Neptune grew larger in the sky. Eventually, the blue giant would dominate the entire horizon.",
  },
  {
    id: "c2",
    chapter: { n: 2, title: "NO SOLID GROUND" },
    text: "But here's where things get terrifying. Neptune doesn't have a solid surface like Earth. Instead, it has an enormous atmosphere containing hydrogen, helium and methane.",
  },
  {
    id: "c3",
    chapter: { n: 3, title: "ENTRY" },
    text: "As Earth entered this atmosphere, the collision would generate unimaginable temperatures and powerful shock waves. Our atmosphere would be stripped away. The oceans would vaporise. And Earth's rocky surface would begin melting.",
  },
  {
    id: "c4",
    chapter: { n: 4, title: "TORN APART" },
    text: "As our planet plunged deeper, extreme pressure and gravitational forces could tear it apart. Billions of years of evolution, entire civilisations and everything humanity had ever built would disappear.",
  },
  {
    id: "c5",
    chapter: { n: 5, title: "A SCARRED GIANT" },
    text: "Neptune wouldn't escape unharmed either. The collision could dramatically heat its interior and eject enormous amounts of material into space. Eventually, Earth's remains could become incorporated into Neptune.",
  },
  {
    id: "c6",
    chapter: { n: 6, title: "A DISTANT FLASH" },
    text: "And from a distant solar system, an alien civilisation might witness an extraordinary flash of light. Without ever knowing… They had just witnessed the end of humanity.",
  },
];

export const TAGS: Partial<Record<string, TagKind>> = { c1: "REAL PHYSICS", c2: "REAL SCIENCE", c3: "DRAMATISED", c5: "HYPOTHESIS" };

/** Caption words always set in brand amber (Scribe spells US forms and number words: both are listed). */
export const KEYWORDS = [
  "Neptune",
  "Neptune,",
  "Earth",
  "seventeen",
  "17",
  "massive",
  "collision",
  "gravity",
  "pulling",
  "tides",
  "extreme",
  "flooding",
  "coastal",
  "cities",
  "larger",
  "blue",
  "giant",
  "horizon",
  "terrifying",
  "solid",
  "surface",
  "atmosphere",
  "hydrogen",
  "helium",
  "methane",
  "unimaginable",
  "temperatures",
  "shockwaves",
  "stripped",
  "oceans",
  "vaporize",
  "vaporise",
  "melting",
  "deeper",
  "pressure",
  "gravitational",
  "tear",
  "apart",
  "Billions",
  "evolution",
  "civilizations",
  "civilisations",
  "humanity",
  "disappear",
  "unharmed",
  "heat",
  "interior",
  "eject",
  "material",
  "space",
  "remains",
  "incorporated",
  "distant",
  "alien",
  "civilization",
  "flash",
  "light",
  "knowing",
  "end",
];

export const TITLE: TitleLine[] = [{ text: "WHAT IF NEPTUNE" }, { text: "HIT EARTH?", color: P.amber }];

/** "DISTANCE TO NEPTUNE" readout: its real distance, racing to 0 at the moment of entry. */
export const NEPTUNE_KM = 4_300_000_000;
