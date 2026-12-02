/**
 * "What If Every Mosquito Exploded at Once?" — SLAVOSKI, ep. 8. ~73 s (the user kept the full script), "mid" detail.
 * The hook is personal: a mosquito lands on Slavoski's hand at a sunset swamp, he winds up to slap it, and it
 * pops a split second before his hand lands. Rice Krispies is named in the narration only (a plain, unbranded bowl).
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
import { BLOCKS, KEYWORDS, MOSQUITO_COUNT, SLUG, TAGS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type MosquitoPopProps = VoiceoverProps;
export const estimatedMosquitoPop = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

export const MosquitoPopEpisode: React.FC<MosquitoPopProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedMosquitoPop();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const pop = (at: number, volume = 0.5): Sfx => ({ src: "sfx/pop-crackle.mp3", at, volume, duration: 0.3, fade: 0.08 });
    const cues: Sfx[] = [
      // the hook: the whine, the pop just before the slap lands, then the whole swamp crackling
      { src: "sfx/mosquito-whine.mp3", at: 0, volume: 0.45, duration: 3.2, fade: 0.4 },
      pop(start("cold.2") + 0.26, 0.6),
      { src: "sfx/slap.mp3", at: start("cold.2") + 0.38, volume: 0.7 },
      { src: "sfx/pop-crackle.mp3", at: start("cold.3") + 0.1, volume: 0.5, duration: 1.8, fade: 0.5 },
      // 01: the wave of pops and the slow-motion burst
      { src: "sfx/mosquito-whine.mp3", at: start("c1.0"), volume: 0.2, duration: 1.8, fade: 0.5 },
      { src: "sfx/pop-crackle.mp3", at: start("c1.3") + 1.2, volume: 0.5, duration: 1.4, fade: 0.4 },
      pop(start("c1.4") + 0.12, 0.45),
      // 02: crackling swamp, cereal bowl, the swarm round his head
      { src: "sfx/pop-crackle.mp3", at: start("c2.0"), volume: 0.4, duration: 2.6, fade: 0.5 },
      { src: "sfx/pop-crackle.mp3", at: start("c2.1"), volume: 0.35, duration: 1.8, fade: 0.5 },
      { src: "sfx/mosquito-whine.mp3", at: start("c2.2"), volume: 0.3, duration: 1.45, fade: 0.1 },
      { src: "sfx/pop-crackle.mp3", at: start("c2.2") + 1.45, volume: 0.5, duration: 0.6, fade: 0.2 },
      // 03: the carrier pops mid-air
      { src: "sfx/mosquito-whine.mp3", at: start("c3.2"), volume: 0.15, duration: 1.6, fade: 0.4 },
      pop(start("c3.3") + 0.3, 0.45),
      // 06: the spray and the swatter in the bin, fireworks
      { src: "sfx/tank-lid.mp3", at: start("c6.3") + 0.95, volume: 0.35, duration: 0.8, fade: 0.3 },
      { src: "sfx/impact-boom.mp3", at: start("c6.5") + 0.4, volume: 0.15 },
      { src: "sfx/pop-crackle.mp3", at: start("c6.5") + 0.5, volume: 0.3, duration: 1.5, fade: 0.5 },
      { src: "sfx/impact-boom.mp3", at: start("c6.6") + 0.3, volume: 0.12 },
      { src: "sfx/pop-crackle.mp3", at: start("c6.6") + 0.4, volume: 0.25, duration: 1.5, fade: 0.5 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the face shot (the hand close-up opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // MOSQUITOES ON EARTH: shown from chapter 1, racing to 0 as they "burst".
  const t0 = wordAt(words, "burst", 0, 12.2);
  const k = clamp01((t - t0) / 0.6);
  const count = Math.round(MOSQUITO_COUNT * (1 - k) ** 3);
  const showCount = block.id !== "cold";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {showCount ? <Readout label="MOSQUITOES ON EARTH" value={count.toLocaleString("en-US")} accent={count > 0 ? undefined : "#FF5A4A"} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
