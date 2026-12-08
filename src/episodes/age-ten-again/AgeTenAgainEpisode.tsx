/**
 * "What If You Woke Up Age 10 With ALL Your Memories?" — SLAVOSKI, ep. 8. ~47 s, "mid" detail.
 * The hook opens on a ringing alarm clock in a sunny childhood bedroom; kid Slavoski for the school years,
 * full-size from 18. A "YOUR AGE" readout until the story turns in chapter 4.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { FONT, loadHouseFonts } from "../../slavoski/fonts";
import { clamp01 } from "../../slavoski/noise";
import { BrandLockup, EndCard, Readout, TitleCard } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { AGE_BY_BLOCK, BLOCKS, KEYWORDS, SLUG, STAMPS, TITLE } from "./narration";
import { SHOTS } from "./shots";

loadHouseFonts();

export type AgeTenAgainProps = VoiceoverProps;
export const estimatedAgeTenAgain = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

/** Big stamp that slams in at a chapter start (DAY 1, YEAR 1, AGE 18). */
const Stamp: React.FC<{ label: string; value: string; lt: number }> = ({ label, value, lt }) => {
  if (lt > 1.3 || lt < 0) return null;
  const inK = clamp01(lt / 0.12);
  const out = clamp01((lt - 1.0) / 0.3);
  const scale = 1.25 - 0.25 * inK;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: FONT, opacity: inK * (1 - out), transform: `scale(${scale})`, transformOrigin: "50% 0", pointerEvents: "none" }}>
      <div style={{ display: "inline-block", padding: "8px 40px 10px", background: "rgba(8,8,14,0.72)", border: `4px solid ${P.amber}` }}>
        <div style={{ fontSize: 24, letterSpacing: "0.4em", marginRight: "-0.4em", color: "rgba(255,255,255,0.75)" }}>{label}</div>
        <div style={{ fontWeight: 700, fontSize: 110, lineHeight: 1, color: P.amber }}>{value}</div>
      </div>
    </div>
  );
};

/** "WOULD YOU GO BACK?" (the user's on-screen line for the ending). */
const Question: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - startFrame, fps, config: { damping: 14, stiffness: 150 } });
  return (
    <div style={{ position: "absolute", left: 150, right: 150, top: 300, textAlign: "center", fontFamily: FONT, fontWeight: 700, opacity: s, transform: `translateY(${(1 - s) * 24}px)` }}>
      <div style={{ fontSize: 30, letterSpacing: "0.3em", marginRight: "-0.3em", color: "rgba(255,255,255,0.8)" }}>WOULD YOU</div>
      <div style={{ fontSize: 92, lineHeight: 1.05, color: P.amber, textShadow: "0 6px 24px rgba(0,0,0,0.5)" }}>GO BACK?</div>
    </div>
  );
};

export const AgeTenAgainEpisode: React.FC<AgeTenAgainProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedAgeTenAgain();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: the alarm rings until the fist lands on it
      { src: "sfx/alarm-ring.mp3", at: 0, volume: 0.5, duration: 0.56, fade: 0.04 },
      { src: "sfx/impact-boom.mp3", at: 0.5, volume: 0.12, duration: 0.4, fade: 0.2 },
      { src: "sfx/moon-whoosh.mp3", at: start("cold.3") - 0.1, volume: 0.22 },
      { src: "sfx/school-bell.mp3", at: start("c1.0") + 0.05, volume: 0.24, duration: 2.0, fade: 0.5 },
      { src: "sfx/piggy-smash.mp3", at: start("c2.0") + 1.36, volume: 0.6, duration: 2.2, fade: 0.6 },
      { src: "sfx/moon-whoosh.mp3", at: start("c2.3"), volume: 0.35 },
      { src: "sfx/notify-chime.mp3", at: start("c3.0") + 0.2, volume: 0.25 },
      { src: "sfx/power-down.mp3", at: start("c4.0") + 0.3, volume: 0.16, duration: 1.2, fade: 0.5 },
      { src: "sfx/gate-creak.mp3", at: start("c7.2") + 0.35, volume: 0.3, duration: 1.6, fade: 0.5 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the second shot (the clock opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStart = block.start - (shot.block === 0 ? 0 : LEAD);
  const age = AGE_BY_BLOCK[block.id];
  const stamp = STAMPS[block.id];
  const qFrame = Math.round((blocks[blocks.length - 1].start - LEAD) * fps);
  const readoutO = interpolate(frame, [titleIn, titleIn + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {/* the first shot is clean: the title and lockup arrive with the second shot */}
      {block.id === "cold" && frame < titleIn ? null : block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {age !== undefined ? (
        <div style={{ opacity: readoutO }}>
          <Readout label="YOUR AGE" value={String(age)} />
        </div>
      ) : null}
      {stamp ? <Stamp label={stamp.label} value={stamp.value} lt={t - blockStart} /> : null}
      {block.id === "c7" && frame < endCardFrame ? <Question startFrame={qFrame + 4} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
