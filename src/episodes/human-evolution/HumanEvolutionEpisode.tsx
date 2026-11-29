/**
 * "What Will Humans Look Like in a Million Years?" — SLAVOSKI, ep. 8. ~73 s (the user's full script), "mid" detail.
 * Hook: Slavoski's reflection evolves in his bedroom mirror while he doesn't. A "YEARS FROM NOW" readout
 * teases 1,000,000 in the cold open, resets to today, then climbs chapter by chapter.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { loadHouseFonts } from "../../slavoski/fonts";
import { clamp01, ease } from "../../slavoski/noise";
import { BrandLockup, EndCard, Readout, Tag, TitleCard } from "../../slavoski/Overlays";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt, wordAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { BLOCKS, KEYWORDS, SLUG, TAGS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type HumanEvolutionProps = VoiceoverProps;
export const estimatedHumanEvolution = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

/** Rounds a year count to something that reads like a rolling counter. */
const roll = (v: number) => (v < 1000 ? Math.round(v) : v < 100000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100);

export const HumanEvolutionEpisode: React.FC<HumanEvolutionProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedHumanEvolution();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the mirror: a whoosh for every change of the reflection
      { src: "sfx/moon-whoosh.mp3", at: start("cold.0") + 0.85, volume: 0.16, duration: 0.8, fade: 0.3 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.1") - 0.05, volume: 0.3 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.2"), volume: 0.22, duration: 1.0 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.3"), volume: 0.2, duration: 0.9 },
      { src: "sfx/tv-static.mp3", at: start("cold.4"), volume: 0.1, duration: 0.35, fade: 0.1 },
      { src: "sfx/power-down.mp3", at: start("cold.4") + 0.05, volume: 0.14, duration: 0.9, fade: 0.4 },
      // evolution ×1,000
      { src: "sfx/moon-whoosh.mp3", at: start("c1.2") + 1.35, volume: 0.32 },
      { src: "sfx/notify-chime.mp3", at: start("c1.3") + 0.05, volume: 0.1 },
      // Mars: the big leap and its landing
      { src: "sfx/moon-whoosh.mp3", at: start("c3.1") + 0.1, volume: 0.2, duration: 1.2 },
      { src: "sfx/impact-boom.mp3", at: start("c3.1") + 1.6, volume: 0.1, duration: 0.8 },
      // incompatible
      { src: "sfx/power-down.mp3", at: start("c4.4") + 0.65, volume: 0.18, duration: 0.9, fade: 0.4 },
      // the photograph lights up; the being rises
      { src: "sfx/notify-chime.mp3", at: start("c5.1") + 0.1, volume: 0.14 },
      { src: "sfx/moon-whoosh.mp3", at: start("c6.2"), volume: 0.2, duration: 1.4 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the march (the mirror opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // YEARS FROM NOW: 0 → 1,000,000 on "a million years?", back to today in chapter 1, then climbing.
  const years = useMemo(() => {
    const b = (id: string) => blocks.find((x) => x.id === id)!.start - LEAD;
    const tm = wordAt(words, "million", 0, 1.5);
    const accel = wordAt(words, "accelerated", 10, 13);
    return [
      [0, 0],
      [tm, 0],
      [tm + 0.9, 1_000_000],
      [b("c1") - 0.01, 1_000_000],
      [b("c1"), 0],
      [accel, 0],
      [b("c2"), 2_000],
      [b("c3"), 60_000],
      [b("c4"), 150_000],
      [b("c5"), 600_000],
      [b("c5") + 2.5, 1_000_000],
    ] as [number, number][];
  }, [blocks, words]);
  let value = years[years.length - 1][1];
  for (let i = 0; i + 1 < years.length; i++) {
    const [ta, va] = years[i];
    const [tb, vb] = years[i + 1];
    if (t >= ta && t < tb) {
      value = va + (vb - va) * (i === 1 ? ease(clamp01((t - ta) / (tb - ta))) : clamp01((t - ta) / (tb - ta)));
      break;
    }
  }
  const beyond = block.id === "c6";
  const label = block.id === "c1" && value < 1 ? "TODAY" : beyond ? "1,000,000+" : roll(value).toLocaleString("en-US");

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {block.id !== "cold" || frame >= titleIn ? <Readout label="YEARS FROM NOW" value={label} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
