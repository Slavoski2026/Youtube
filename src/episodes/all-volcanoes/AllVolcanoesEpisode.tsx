/**
 * "What If Every Volcano Erupted at Once?" — SLAVOSKI, ep. 8. ~63 s, "mid" detail.
 * The hook is small and personal: the lemonade on Slavoski's garden table ripples, then the mountain behind
 * his town blows. Summer turns to a volcanic winter; the backyard returns as the bookend, snowed in.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { loadHouseFonts } from "../../slavoski/fonts";
import { clamp01 } from "../../slavoski/noise";
import { BrandLockup, EndCard, Readout, Tag, TitleCard } from "../../slavoski/Overlays";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt, wordAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { BLOCKS, fixWords, KEYWORDS, SLUG, TAGS, TITLE, VOLCANO_COUNT } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type AllVolcanoesProps = VoiceoverProps;
export const estimatedAllVolcanoes = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(fixWords(words), BLOCKS, SHOTS, LEAD);

export const AllVolcanoesEpisode: React.FC<AllVolcanoesProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedAllVolcanoes();
  const words = useMemo(() => fixWords(m.words), [m.words]);
  const { blocks, shots } = useMemo(() => scheduleShots(words, BLOCKS, SHOTS, LEAD), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: a low rumble under the lemonade, the blast, then the whole chain
      { src: "sfx/quake-rumble.mp3", at: 0.25, volume: 0.22, duration: 1.4, fade: 0.4 },
      { src: "sfx/eruption-roar.mp3", at: start("cold.1") + 0.12, volume: 0.75 },
      { src: "sfx/impact-boom.mp3", at: start("cold.1") + 0.15, volume: 0.35 },
      { src: "sfx/quake-rumble.mp3", at: start("cold.1") + 0.4, volume: 0.3, duration: 2.6, fade: 0.6 },
      { src: "sfx/eruption-roar.mp3", at: start("cold.2"), volume: 0.6 },
      { src: "sfx/eruption-roar.mp3", at: start("cold.2") + 0.35, volume: 0.4 },
      // underwater rumble
      { src: "sfx/quake-rumble.mp3", at: start("c1.2"), volume: 0.18, duration: 1.8, fade: 0.5 },
      // all at once
      { src: "sfx/eruption-roar.mp3", at: wordAt(words, "erupted", start("c2.0"), start("c2.0") + 0.6), volume: 0.7 },
      { src: "sfx/impact-boom.mp3", at: wordAt(words, "erupted", start("c2.0"), start("c2.0") + 0.6) + 0.1, volume: 0.3 },
      { src: "sfx/quake-rumble.mp3", at: start("c2.1"), volume: 0.28, duration: 2.6, fade: 0.6 },
      { src: "sfx/eruption-roar.mp3", at: start("c2.1") + 0.2, volume: 0.35 },
      // ash, the airport, the sea blast, the wave
      { src: "sfx/blizzard-wind.mp3", at: start("c3.0") + 0.2, volume: 0.18 },
      { src: "sfx/blizzard-wind.mp3", at: start("c3.0") + 1.1, volume: 0.18 },
      { src: "sfx/power-down.mp3", at: start("c3.1") + 0.2, volume: 0.14, duration: 1.0, fade: 0.4 },
      { src: "sfx/impact-boom.mp3", at: start("c3.2") + 0.2, volume: 0.32 },
      { src: "sfx/moon-whoosh.mp3", at: start("c3.3") - 0.1, volume: 0.25 },
      { src: "sfx/tsunami-wave.mp3", at: start("c3.3") + 0.05, volume: 0.7 },
      { src: "sfx/tsunami-wave.mp3", at: start("c3.3") + 0.8, volume: 0.45 },
      // lava night
      { src: "sfx/quake-rumble.mp3", at: start("c4.0"), volume: 0.2, duration: 2.8, fade: 0.8 },
      // the cold comes: wind, chained (the effect is only ~1 s long)
      ...[0, 0.9].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c5.2") + 0.3 + d, volume: 0.2 })),
      ...[0, 0.9, 1.8].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c6.2") + 0.1 + d, volume: 0.24 })),
      ...[0, 0.9].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c6.3") + 0.2 + d, volume: 0.22 })),
      // 1815
      { src: "sfx/eruption-roar.mp3", at: wordAt(words, "eruption", start("c7.0"), start("c7.0") + 1.4), volume: 0.6 },
      { src: "sfx/impact-boom.mp3", at: wordAt(words, "eruption", start("c7.0"), start("c7.0") + 1.4) + 0.05, volume: 0.25 },
      ...[0, 0.9].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c7.2") + 0.2 + d, volume: 0.2 })),
      // hundreds at once, then years of cold, then the fire
      { src: "sfx/eruption-roar.mp3", at: start("c8.1"), volume: 0.45 },
      { src: "sfx/quake-rumble.mp3", at: start("c8.1"), volume: 0.2, duration: 1.6, fade: 0.5 },
      ...[0, 0.9, 1.8].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c8.2") + 0.1 + d, volume: 0.22 })),
      ...[0, 0.9, 1.8, 2.7].map((d) => ({ src: "sfx/blizzard-wind.mp3", at: start("c8.3") + 0.1 + d, volume: 0.13 })),
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks, words]);

  // Title appears with the blast (the glass opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // ERUPTING: 0 until "erupted", racing to 1,350 by the end of "time"; shown through chapter 4.
  // In chapter 7 (1815) it reads 1.
  const t0 = wordAt(words, "erupted", 0, 2.6);
  const t1 = wordAt(words, "time", 0, 4.3) + 0.3;
  const count = t < t0 ? 0 : Math.round(VOLCANO_COUNT * clamp01((t - t0) / (t1 - t0)) ** 1.6);
  const bi = shot.block;
  const readout =
    bi <= 4 ? (
      <Readout label="ERUPTING" value={count.toLocaleString("en-US")} accent={count >= VOLCANO_COUNT ? "#FF5A4A" : undefined} />
    ) : block.id === "c7" ? (
      <Readout label="ERUPTING IN 1815" value="1" accent="#FF5A4A" />
    ) : null;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {readout}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
