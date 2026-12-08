/**
 * "What If Humans Stopped Aging at 25?" — SLAVOSKI, ep. 8. ~48 s, "mid" detail.
 * Hook: a "25" birthday cake whose flames freeze mid-flicker at midnight, with the hook text
 * TODAY, NOBODY AGES. EVER AGAIN. A WORLD POPULATION readout climbs chapter by chapter.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { FONT, loadHouseFonts } from "../../slavoski/fonts";
import { clamp01, ease } from "../../slavoski/noise";
import { BrandLockup, EndCard, Readout, TitleCard } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { YearStamp } from "../no-work-2036/props";
import { BLOCKS, HOOK, KEYWORDS, POPULATION, SLUG, STAMPS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type StopAgingProps = VoiceoverProps;
export const estimatedStopAging = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

const OUTLINE = (() => {
  const out: string[] = [];
  for (let a = 0; a < 16; a++) {
    const th = (a / 16) * Math.PI * 2;
    out.push(`${(Math.cos(th) * 4).toFixed(1)}px ${(Math.sin(th) * 4).toFixed(1)}px 0 ${P.ink}`);
  }
  out.push("0 10px 24px rgba(0,0,0,0.6)");
  return out.join(", ");
})();

/** The hook text over the first shots: "TODAY, NOBODY AGES." then "EVER AGAIN." in amber. */
const HookText: React.FC<{ t: number; from: number; to: number }> = ({ t, from, to }) => {
  if (t < from || t > to) return null;
  const line = (i: number) => {
    const k = ease(clamp01((t - from - i * 0.45) / 0.18));
    return { opacity: k * (1 - clamp01((t - to + 0.2) / 0.2)), transform: `translateY(${(1 - k) * 24}px) scale(${1.15 - 0.15 * k})` };
  };
  return (
    <div style={{ position: "absolute", left: 120, right: 120, top: 1070, textAlign: "center", fontFamily: FONT, fontWeight: 700, pointerEvents: "none" }}>
      <div style={{ fontSize: 62, color: "#FFFFFF", textShadow: OUTLINE, ...line(0) }}>{HOOK[0]}</div>
      <div style={{ fontSize: 74, color: P.amber, textShadow: OUTLINE, marginTop: 6, ...line(1) }}>{HOOK[1]}</div>
    </div>
  );
};

/** The ending question, big: WHICH WOULD / YOU PICK? (below the lockup, above the button signs). */
const ChoiceText: React.FC<{ t: number; from: number }> = ({ t, from }) => {
  const k = ease(clamp01((t - from) / 0.22));
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 150, right: 150, top: 300, textAlign: "center", fontFamily: FONT, fontWeight: 700, lineHeight: 1.05, opacity: k, transform: `scale(${1.2 - 0.2 * k})`, pointerEvents: "none" }}>
      <div style={{ fontSize: 70, color: "#FFFFFF", textShadow: OUTLINE }}>WHICH WOULD</div>
      <div style={{ fontSize: 84, color: P.amber, textShadow: OUTLINE }}>YOU PICK?</div>
    </div>
  );
};

export const StopAgingEpisode: React.FC<StopAgingProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedStopAging();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the freeze: a bright chime as the flames stop, a whoosh as the pulse crosses the city
      { src: "sfx/notify-chime.mp3", at: 0.5, volume: 0.45 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.1") - 0.05, volume: 0.3 },
      // ep. 8's two new effects
      { src: "sfx/glow-up.mp3", at: start("c1.0") + 0.2, volume: 0.5, duration: 1.6, fade: 0.4 },
      { src: "sfx/tank-lid.mp3", at: start("c2.2") + 1.4, volume: 0.35 },
      { src: "sfx/baby-cry.mp3", at: start("c3.2") + 0.3, volume: 0.32, duration: 1.8, fade: 0.5 },
      { src: "sfx/crow-caws.mp3", at: start("c3.3") + 0.2, volume: 0.28, duration: 1.4, fade: 0.4 },
      { src: "sfx/impact-boom.mp3", at: start("c4.3") + 0.5, volume: 0.25 },
      { src: "sfx/notify-chime.mp3", at: start("c5.2"), volume: 0.3 },
      { src: "sfx/fence-smash.mp3", at: start("c5.3") + 0.45, volume: 0.3 },
      { src: "sfx/jet-flyover.mp3", at: start("c6.3") - 0.1, volume: 0.22, duration: 2.0, fade: 0.5 },
      { src: "sfx/moon-whoosh.mp3", at: start("c6.3"), volume: 0.3 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title with the city shot (the cake opens clean), out just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStart = block.start - LEAD;
  const stamp = STAMPS[block.id];

  // WORLD POPULATION rolls from the chapter's first value to its last across the chapter.
  const [p0, p1] = POPULATION[block.id] ?? [8e9, 8e9];
  const pk = clamp01((t - blockStart) / Math.max(0.5, block.end - blockStart));
  const pop = Math.round(p0 + (p1 - p0) * pk);


  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      <HookText t={t} from={0.1} to={Math.max(1.6, at("cold.2") - 0.05)} />
      {stamp ? <YearStamp year={stamp[1]} label={stamp[0]} lt={t - blockStart} /> : null}
      {block.id !== "cold" ? <Readout label="WORLD POPULATION" value={pop.toLocaleString("en-US")} /> : null}
      {block.id === "c7" ? <ChoiceText t={t} from={blockStart + 0.3} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
