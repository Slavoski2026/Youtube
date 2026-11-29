/**
 * "What If Every Human Had NINE Lives?" — SLAVOSKI, ep. 8. ~68 s (the user chose the full script), "mid" detail.
 * Every person carries a row of nine floating hearts. The hook opens mid-action on a bright street: a cartoon
 * safe, a heart breaking off, a golden respawn. Non-graphic throughout (deaths are a white flash).
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { loadHouseFonts } from "../../slavoski/fonts";
import { clamp01 } from "../../slavoski/noise";
import { BrandLockup, EndCard, TitleCard } from "../../slavoski/Overlays";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt, wordAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { BLOCKS, KEYWORDS, SLUG, TITLE } from "./narration";
import { LivesHud } from "./props";
import { SHOTS } from "./shots";

loadHouseFonts();

export type NineLivesProps = VoiceoverProps;
export const estimatedNineLives = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

export const NineLivesEpisode: React.FC<NineLivesProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedNineLives();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const hit = start("cold.2") + 0.6;
    const cues: Sfx[] = [
      // the hook: the safe whistles down, slams, and he pops back with a soft chime
      { src: "sfx/moon-whoosh.mp3", at: start("cold.1") + 0.1, volume: 0.3 },
      { src: "sfx/impact-boom.mp3", at: hit, volume: 0.5 },
      { src: "sfx/notify-chime.mp3", at: start("cold.3") + 0.15, volume: 0.35 },
      { src: "sfx/power-down.mp3", at: start("cold.5") + 0.3, volume: 0.22, duration: 1.0, fade: 0.4 },
      // reckless: the cannon, the plane, the respawn on the roof
      { src: "sfx/impact-boom.mp3", at: start("c1.1") + 0.35, volume: 0.28 },
      { src: "sfx/jet-flyover.mp3", at: start("c1.2"), volume: 0.22, duration: 1.6, fade: 0.5 },
      { src: "sfx/moon-whoosh.mp3", at: start("c1.3"), volume: 0.22 },
      { src: "sfx/notify-chime.mp3", at: start("c1.5") + 0.9, volume: 0.3 },
      // counted: the scanner beeps
      { src: "sfx/notify-chime.mp3", at: start("c2.2") + 0.45, volume: 0.25 },
      // sentenced: the gavel
      { src: "sfx/impact-boom.mp3", at: start("c3.1") + 0.26, volume: 0.3, duration: 0.6, fade: 0.3 },
      // fear: thunder over the one-lifer
      { src: "sfx/quake-rumble.mp3", at: start("c4.4") + 0.75, volume: 0.3, duration: 1.6, fade: 0.6 },
      // old age: a gentle chime as he comes back
      { src: "sfx/notify-chime.mp3", at: start("c5.2") + 0.2, volume: 0.25 },
      // the last life: a soft fade
      { src: "sfx/power-down.mp3", at: start("c6.2") + 0.3, volume: 0.12, duration: 1.2, fade: 0.5 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the second shot (the walk opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 8) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);

  // LIVES LEFT (Slavoski's): 9 until the safe lands, then 8 for good. At the last line it asks the viewer.
  const hit = at("cold.2") + 0.0;
  const lives = t < hit ? 9 : 8;
  const losing = t >= hit ? clamp01((t - hit) / 0.65) : 0;
  const askAt = wordAt(words, "How many", 60, 63.2);
  const question = clamp01((t - askAt - 0.2) / 0.3);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      <LivesHud lives={lives} losing={losing} question={question} />
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
