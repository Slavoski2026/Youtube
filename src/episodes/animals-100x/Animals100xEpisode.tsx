/**
 * "What If Every Animal Grew 100× Bigger?" — SLAVOSKI, ep. 8. ~58 s, "mid" detail.
 * The hook starts small (an ant on Slavoski's fist in his sunny garden), not on Earth.
 * Non-graphic: animals that don't survive slump or lie down, eyes closed.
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
import { BLOCKS, CLOCK, KEYWORDS, SLUG, TAGS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type Animals100xProps = VoiceoverProps;
export const estimatedAnimals100x = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

export const Animals100xEpisode: React.FC<Animals100xProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedAnimals100x();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: a coo in the garden, the growth whoosh, the giant pigeon's coo
      { src: "sfx/pigeon-coo.mp3", at: start("cold.1") + 0.1, volume: 0.25, duration: 1.2 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.2") - 0.05, volume: 0.4 },
      { src: "sfx/impact-boom.mp3", at: start("cold.2") + 0.5, volume: 0.2 },
      { src: "sfx/pigeon-coo.mp3", at: start("cold.3") + 0.15, volume: 0.45, duration: 1.2 },
      // 01: skittering spider, the cat purring over the roof
      { src: "sfx/rat-swarm.mp3", at: start("c1.2"), volume: 0.22, duration: 1.6, fade: 0.5 },
      { src: "sfx/cat-purr.mp3", at: start("c1.3") + 0.1, volume: 0.5, duration: 2.4, fade: 0.6 },
      // 02: giant footsteps, the roof caving in, stomps
      { src: "sfx/quake-rumble.mp3", at: start("c2.0"), volume: 0.3, duration: 5, fade: 1 },
      { src: "sfx/dog-grumble.mp3", at: start("c2.0") + 0.4, volume: 0.3 },
      { src: "sfx/fence-smash.mp3", at: start("c2.1") + 0.3, volume: 0.4 },
      { src: "sfx/impact-boom.mp3", at: start("c2.1") + 0.35, volume: 0.25 },
      { src: "sfx/impact-boom.mp3", at: start("c2.2") + 0.15, volume: 0.22 },
      // 03: the weight slams the balance, the bone cracks
      { src: "sfx/impact-boom.mp3", at: start("c3.4") + 0.42, volume: 0.3 },
      { src: "sfx/fence-smash.mp3", at: start("c3.5") + 2.45, volume: 0.25, duration: 0.8 },
      // 04: the elephant (ep. 8's new trumpet), the collapse, flapping wings
      { src: "sfx/elephant-trumpet.mp3", at: start("c4.0") + 0.2, volume: 0.45 },
      { src: "sfx/impact-boom.mp3", at: start("c4.1") + 0.83, volume: 0.4 },
      { src: "sfx/quake-rumble.mp3", at: start("c4.1") + 0.8, volume: 0.35, duration: 1.8, fade: 0.8 },
      { src: "sfx/chicken-flurry.mp3", at: start("c4.2"), volume: 0.3, duration: 1.9, fade: 0.4 },
      { src: "sfx/crow-caws.mp3", at: start("c4.2") + 0.3, volume: 0.22, duration: 1.2 },
      // 05: whale song (new)
      { src: "sfx/whale-song.mp3", at: start("c5.0") - 0.1, volume: 0.4, duration: 3.8, fade: 1.2 },
      // 06: dominoes clatter, the chain hits US
      { src: "sfx/pebble-scratch.mp3", at: start("c6.0") + 0.4, volume: 0.25, duration: 1.4 },
      { src: "sfx/impact-boom.mp3", at: start("c6.0") + 1.55, volume: 0.15 },
      // 07: the growl, the quiet end
      { src: "sfx/dog-grumble.mp3", at: start("c7.1"), volume: 0.4 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the garden shot (the ant close-up opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 6) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // Readout: ANIMAL SIZE ×1 → ×100 over "100 times bigger" in the hook, then TIME SINCE THE GROWTH.
  const g0 = wordAt(words, "100", 0, 2.9);
  const g1 = wordAt(words, "except", 0, 5.0);
  const size = t < g0 ? 1 : Math.round(1 + 99 * clamp01((t - g0) / (g1 - g0 - 0.2)) ** 1.5);
  const cold = block.id === "cold";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {cold && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {cold ? (
        <Readout label="ANIMAL SIZE" value={`×${size}`} pulse={t > g0 && t < g1 ? 1 : 0} />
      ) : (
        <Readout label="TIME SINCE THE GROWTH" value={CLOCK[block.id] ?? ""} />
      )}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
