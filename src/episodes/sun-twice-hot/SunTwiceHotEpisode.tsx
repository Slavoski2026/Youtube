/**
 * "What If the Sun Became Twice as Hot?" — SLAVOSKI, ep. 8. ~58 s, "mid" detail.
 * Hook: Slavoski's ice cream collapsing in a white flash, then the Sun itself flaring white-hot.
 * HUD: a "LIGHT ARRIVES IN" countdown (8:20 → 0:00), then "SUN BRIGHTNESS" ×1 → ×16, then
 * "HABITABLE ZONE" 1.0 → 4.0 AU.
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
import { BLOCKS, KEYWORDS, SLUG, TAGS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type SunTwiceHotProps = VoiceoverProps;
export const estimatedSunTwiceHot = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const SunTwiceHotEpisode: React.FC<SunTwiceHotProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedSunTwiceHot();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: the flash over the ice cream, then the Sun flaring
      { src: "sfx/moon-whoosh.mp3", at: start("cold.0") + 0.3, volume: 0.28 },
      { src: "sfx/impact-boom.mp3", at: start("cold.1") + 0.3, volume: 0.22 },
      { src: "sfx/quake-rumble.mp3", at: start("cold.1") + 0.25, volume: 0.25, duration: 1.8, fade: 0.6 },
      // the light arrives
      { src: "sfx/moon-whoosh.mp3", at: start("c1.2") + 0.85, volume: 0.25 },
      { src: "sfx/impact-boom.mp3", at: start("c1.3"), volume: 0.24 },
      { src: "sfx/quake-rumble.mp3", at: start("c1.3"), volume: 0.2, duration: 1.6, fade: 0.6 },
      { src: "sfx/tv-static.mp3", at: start("c2.2") + 1.9, volume: 0.08, duration: 0.5, fade: 0.2 },
      // glacier calving, then the wildfire
      { src: "sfx/impact-boom.mp3", at: start("c3.0") + 0.8, volume: 0.26 },
      { src: "sfx/fire-roar.mp3", at: start("c3.2") - 0.1, volume: 0.42, duration: 3.6, fade: 1.0 },
      // ep. 8's two new effects: fire and steam
      { src: "sfx/steam-hiss.mp3", at: start("c4.0"), volume: 0.4, duration: 3.2, fade: 1.0 },
      { src: "sfx/steam-hiss.mp3", at: start("c5.0") + 0.2, volume: 0.22, duration: 2.0, fade: 0.8 },
      { src: "sfx/ship-foghorn.mp3", at: start("c5.0") + 1.2, volume: 0.18 },
      { src: "sfx/quake-rumble.mp3", at: start("c5.2"), volume: 0.16, duration: 1.6, fade: 0.6 },
      // space
      { src: "sfx/moon-whoosh.mp3", at: start("c6.0") - 0.05, volume: 0.24 },
      { src: "sfx/moon-whoosh.mp3", at: start("c6.2") + 0.05, volume: 0.2 },
      { src: "sfx/steam-hiss.mp3", at: start("c7.2"), volume: 0.18, duration: 1.4, fade: 0.6 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the Sun (the ice cream opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // HUD: light-travel countdown (chapter 1), brightness (chapters 2–5), habitable zone (6–7).
  const c1 = blocks[1].start - LEAD;
  const arrive = wordAt(words, "arrived", c1, c1 + 5.6);
  const c2 = blocks[2].start - LEAD;
  const s16 = wordAt(words, "sixteen", c2, c2 + 2.3);
  const c6 = blocks[6].start - LEAD;
  const zone0 = wordAt(words, "move", c6, c6 + 3);
  const zone1 = wordAt(words, "sun", zone0, zone0 + 1.8) + 0.3;
  let hud: { label: string; value: string; accent?: string } | null = null;
  if (block.id === "c1") {
    const left = 500 * (1 - clamp01((t - c1) / (arrive - c1)));
    hud = { label: "LIGHT ARRIVES IN", value: mmss(Math.ceil(left)), accent: left <= 0 ? "#FF5A4A" : undefined };
  } else if (["c2", "c3", "c4", "c5"].includes(block.id)) {
    const k = clamp01((t - s16 + 0.1) / 0.9);
    hud = { label: "SUN BRIGHTNESS", value: `×${Math.max(1, Math.round(1 + 15 * k))}`, accent: k >= 1 ? "#DDEBFF" : undefined };
  } else if (block.id === "c6" || block.id === "c7") {
    const k = clamp01((t - zone0) / (zone1 - zone0));
    hud = { label: "HABITABLE ZONE", value: `${(1 + 3 * k).toFixed(1)} AU`, accent: "#7FF0A8" };
  }

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {hud ? <Readout label={hud.label} value={hud.value} accent={hud.accent} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
