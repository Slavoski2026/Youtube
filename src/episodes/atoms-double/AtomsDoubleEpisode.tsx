/**
 * "What If Every Atom on Earth Doubled in Size?" — SLAVOSKI, ep. 8. ~60 s, "mid" detail.
 * The hook opens on Slavoski's breakfast mug popping to double size (not Earth from space), then a doubling
 * wave rolls down his street, then one atom swells. A per-chapter HUD readout carries the numbers.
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

export type AtomsDoubleProps = VoiceoverProps;
export const estimatedAtomsDouble = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const roll = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));

/** The HUD readout for time t: one quantity per beat, rolling to its new value as it is spoken. */
const readoutAt = (words: VoiceoverManifest["words"], t: number): { label: string; value: string; alert?: boolean } => {
  const w = (p: string, from: number, fb: number) => wordAt(words, p, from, fb);
  const doubled = w("doubled", 0, 2.36);
  const c1 = w("In an instant", 3, 3.78);
  const swell = w("swell", c1, 8.3);
  const mass = w("But Earth's", c1, 10.34);
  const c2 = w("So surface", mass, 13.14);
  const weaker = w("weaker", c2, 15.3);
  const oneDay = w("One day", c2, 20.36);
  const hours = w("hours", oneDay, 22.5);
  const c3 = w("The atmosphere", oneDay, 23.38);
  const higher = w("higher", c3, 25.32);
  const press = w("Air pressure", c3, 28.98);
  const sixteenth = w("one-sixteenth", press, 30.08);
  const c4 = w("In orbit", sixteenth, 34.22);
  const buried = w("buried", c4, 39.2);
  const under = w("underground", buried, 41.08);
  const c5 = w("But here's", under, 42.08);
  const weaken = w("weaken", c5, 48.1);
  const place = w("place", weaken, 49.86);
  if (t < c1 - LEAD) return { label: "ATOM SIZE", value: t < doubled ? "×1" : "×2" };
  if (t < mass - LEAD) return { label: "EARTH DIAMETER", value: `${fmt(12742 * (1 + roll(t, swell, swell + 0.9)))} KM` };
  if (t < c2 - LEAD) return { label: "EARTH MASS", value: "SAME" };
  if (t < oneDay - LEAD) return { label: "SURFACE GRAVITY", value: `${fmt(100 - 75 * roll(t, weaker - 0.5, weaker + 0.3))}%` };
  if (t < c3 - LEAD) return { label: "LENGTH OF A DAY", value: `${fmt(24 + 72 * roll(t, oneDay + 0.3, hours + 0.3))} H` };
  if (t < press - LEAD) return { label: "ATMOSPHERE HEIGHT", value: `×${fmt(1 + 3 * roll(t, higher - 1.0, higher + 0.2))}` };
  if (t < c4 - LEAD) {
    const k = roll(t, press + 0.4, sixteenth + 0.8);
    return { label: "AIR PRESSURE", value: `${k >= 1 ? "6.25" : fmt(100 - 93.75 * k)}%`, alert: k >= 1 };
  }
  if (t < c5 - LEAD) {
    const k = roll(t, buried, under + 0.5);
    const km = 420 - 6370 * k;
    return { label: "SPACE STATION", value: km >= 0 ? `${fmt(km)} KM UP` : `${fmt(Math.min(5950, -km))} KM DEEP`, alert: km < 0 };
  }
  return { label: "BOND STRENGTH", value: `${fmt(100 - 75 * roll(t, weaken, place + 0.3))}%`, alert: t > place + 0.3 };
};

export const AtomsDoubleEpisode: React.FC<AtomsDoubleProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedAtomsDouble();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: the mug pops, the street swells, the atom grows
      { src: "sfx/moon-whoosh.mp3", at: start("cold.0") + 0.4, volume: 0.22, duration: 0.8, fade: 0.3 },
      { src: "sfx/impact-boom.mp3", at: start("cold.0") + 0.52, volume: 0.12 },
      { src: "sfx/quake-rumble.mp3", at: start("cold.1"), volume: 0.22, duration: 1.0, fade: 0.4 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.2") + 0.45, volume: 0.28 },
      // 01: the doubling wave, the house, the planet
      { src: "sfx/impact-boom.mp3", at: start("c1.0") + 0.05, volume: 0.2 },
      { src: "sfx/impact-boom.mp3", at: start("c1.2") + 0.15, volume: 0.12 },
      { src: "sfx/moon-whoosh.mp3", at: start("c1.4") + 1.0, volume: 0.25 },
      { src: "sfx/quake-rumble.mp3", at: start("c1.4") + 1.1, volume: 0.25, duration: 1.4, fade: 0.5 },
      // 02: the jump, the scale settling
      { src: "sfx/moon-whoosh.mp3", at: start("c2.1") + 0.25, volume: 0.2 },
      { src: "sfx/notify-chime.mp3", at: start("c2.2") + 1.25, volume: 0.25 },
      // 03: the bag bursts
      { src: "sfx/impact-boom.mp3", at: start("c3.2") + 2.0, volume: 0.22 },
      // 04: the planet rises over the orbit, the dive down
      { src: "sfx/quake-rumble.mp3", at: start("c4.1"), volume: 0.28, duration: 1.8, fade: 0.6 },
      { src: "sfx/moon-whoosh.mp3", at: start("c4.2"), volume: 0.22 },
      // 05: the twist, the mountains, Slavoski coming apart
      { src: "sfx/tv-static.mp3", at: start("c5.0") + 0.1, volume: 0.07, duration: 0.3, fade: 0.1 },
      { src: "sfx/quake-rumble.mp3", at: start("c5.6"), volume: 0.4, duration: 1.8, fade: 0.6 },
      { src: "sfx/impact-boom.mp3", at: start("c5.6") + 0.3, volume: 0.18 },
      { src: "sfx/power-down.mp3", at: start("c5.8") + 0.3, volume: 0.22, duration: 1.8, fade: 0.6 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the street shot (the mug opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];
  const ro = readoutAt(words, t);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      <Readout label={ro.label} value={ro.value} accent={ro.alert ? "#FF5A4A" : undefined} />
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
