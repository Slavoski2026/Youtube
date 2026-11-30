/**
 * "What If Neptune Hit Earth?" — SLAVOSKI, ep. 8. ~85 s (the user chose their full script), "mid" detail.
 * The hook does not start on Earth from space: a glass of water on a beach-bar counter tilts toward the
 * sky, then Slavoski looks up at Neptune rising over the sea.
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
import { BLOCKS, KEYWORDS, NEPTUNE_KM, SLUG, TAGS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type NeptuneCollisionProps = VoiceoverProps;
export const estimatedNeptuneCollision = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

/** 4,300,000,000 → "4.30 BILLION KM", 12,400,000 → "12.4 MILLION KM", 385,000 → "385,000 KM". */
const km = (d: number) => {
  if (d >= 1e9) return `${(d / 1e9).toFixed(2)} BILLION KM`;
  if (d >= 1e6) return `${(d / 1e6).toFixed(1)} MILLION KM`;
  return `${(Math.round(d / 100) * 100).toLocaleString("en-US")} KM`;
};

export const NeptuneCollisionEpisode: React.FC<NeptuneCollisionProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedNeptuneCollision();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the reveal: a deep whoosh as Neptune appears over the sea
      { src: "sfx/moon-whoosh.mp3", at: start("cold.1") - 0.1, volume: 0.32 },
      { src: "sfx/quake-rumble.mp3", at: start("c1.2"), volume: 0.22 },
      // the tide pulls out, the wave, the flood
      { src: "sfx/moon-whoosh.mp3", at: start("c1.3") + 0.2, volume: 0.16 },
      { src: "sfx/quake-rumble.mp3", at: start("c1.4"), volume: 0.4 },
      { src: "sfx/quake-rumble.mp3", at: start("c1.4") + 0.8, volume: 0.32 },
      { src: "sfx/impact-boom.mp3", at: start("c1.5") + 0.2, volume: 0.22 },
      { src: "sfx/moon-whoosh.mp3", at: start("c1.7") - 0.1, volume: 0.24 },
      { src: "sfx/moon-whoosh.mp3", at: start("c2.2") + 0.4, volume: 0.18 },
      // entry
      { src: "sfx/moon-whoosh.mp3", at: start("c3.1") - 0.1, volume: 0.34 },
      { src: "sfx/quake-rumble.mp3", at: start("c3.1") + 0.3, volume: 0.35 },
      { src: "sfx/impact-boom.mp3", at: start("c3.3") + 0.05, volume: 0.3 },
      { src: "sfx/impact-boom.mp3", at: start("c3.3") + 0.5, volume: 0.24 },
      { src: "sfx/quake-rumble.mp3", at: start("c3.6"), volume: 0.36 },
      { src: "sfx/quake-rumble.mp3", at: start("c3.6") + 0.9, volume: 0.3 },
      // torn apart
      { src: "sfx/quake-rumble.mp3", at: start("c4.1"), volume: 0.3 },
      { src: "sfx/planet-breakup.mp3", at: start("c4.2"), volume: 0.55 },
      { src: "sfx/quake-rumble.mp3", at: start("c4.5"), volume: 0.26 },
      { src: "sfx/quake-rumble.mp3", at: start("c4.5") + 0.9, volume: 0.22 },
      // Neptune scarred
      { src: "sfx/impact-boom.mp3", at: start("c5.2") + 0.1, volume: 0.28 },
      // the distant flash, then the sting
      { src: "sfx/moon-whoosh.mp3", at: start("c6.2") + 0.75, volume: 0.14 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the second shot (the glass opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 6) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // DISTANCE TO NEPTUNE: 4.3 billion km at the reveal, ~400,000 km when it fills the horizon, 0 at entry.
  const tShow = at("cold.1");
  const tHorizon = wordAt(words, "horizon", 15, 21);
  const tContact = wordAt(words, "collision", 33, 34.8);
  const tMelt = wordAt(words, "melting", 40, 45.4) + 0.4;
  const logD =
    t < tHorizon
      ? Math.log10(NEPTUNE_KM) + (5.6 - Math.log10(NEPTUNE_KM)) * clamp01((t - tShow) / (tHorizon - tShow)) ** 0.8
      : 5.6 + (1 - 5.6) * clamp01((t - tHorizon) / (tContact - tHorizon)) ** 0.7;
  const dist = t >= tContact ? 0 : 10 ** logD;
  // SURFACE TEMP after contact (dramatised): 15 °C → 4,000 °C by "melting".
  const temp = 15 + (4000 - 15) * clamp01((t - tContact) / (tMelt - tContact)) ** 2;
  const inC3 = block.id === "c3";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      {t >= tShow && t < tContact + 0.6 ? (
        <Readout label="DISTANCE TO NEPTUNE" value={km(dist)} accent={dist > 0 ? undefined : "#FF5A4A"} />
      ) : inC3 ? (
        <Readout label="SURFACE TEMP" value={`${(Math.round(temp / 5) * 5).toLocaleString("en-US")} °C`} accent={temp > 1000 ? "#FF7A3A" : undefined} pulse={clamp01((temp - 1000) / 3000)} />
      ) : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
