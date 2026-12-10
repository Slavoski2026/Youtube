/**
 * "What If Everyone Could See Your Bank Balance?" — SLAVOSKI, ep. 8. ~46 s, "mid" detail.
 * Overnight, everyone's exact balance floats above their head as a glowing tag. The hook opens on a busy
 * morning street as the tags pop; Slavoski's rolls to £12.47. Generic world: no real banks, brands or people.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { loadHouseFonts } from "../../slavoski/fonts";
import { BrandLockup, EndCard, Readout, TitleCard } from "../../slavoski/Overlays";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt, wordAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { BLOCKS, KEYWORDS, MINE, SLUG, STAMPS, TITLE } from "./narration";
import { TAG, TimeStamp, money } from "./props";
import { SHOTS } from "./shots";

loadHouseFonts();

export type BankBalanceProps = VoiceoverProps;
export const estimatedBankBalance = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
/** 1.45, not 1.6: this take peaks at -3.8 dB, and 1.6 pushed it to full scale. */
const VOICE_VOLUME = 1.45;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

export const BankBalanceEpisode: React.FC<BankBalanceProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedBankBalance();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: soft chimes as the tags pop, a glitchy roll, a till "ka-ching" as £12.47 lands
      { src: "sfx/notify-chime.mp3", at: start("cold.0") + 0.25, volume: 0.22 },
      { src: "sfx/notify-chime.mp3", at: start("cold.1") + 0.1, volume: 0.16 },
      { src: "sfx/tv-static.mp3", at: start("cold.2") + 0.05, volume: 0.1, duration: 0.6, fade: 0.2 },
      { src: "sfx/cash-register.mp3", at: wordAt(words, "forty-seven", 0, 5.04) - 0.1, volume: 0.22 },
      // the fake-rich reveal: a sad power-down as £3.12 pops
      { src: "sfx/power-down.mp3", at: start("c1.3") + 0.15, volume: 0.2, duration: 1.0, fade: 0.4 },
      // the quiet millionaire: a loud ka-ching and the whole street gasping
      { src: "sfx/cash-register.mp3", at: start("c3.1") + 0.28, volume: 0.42 },
      { src: "sfx/crowd-gasp.mp3", at: start("c3.2"), volume: 0.4, duration: 2.0, fade: 0.6 },
      // the chase
      { src: "sfx/running-footsteps.mp3", at: start("c4.2") + 0.1, volume: 0.4, duration: 2.5, fade: 0.5 },
      // the bank run: the sign flips, every number powers down to zero
      { src: "sfx/gate-creak.mp3", at: start("c5.1") + 0.5, volume: 0.18, duration: 0.8, fade: 0.3 },
      { src: "sfx/power-down.mp3", at: start("c5.2") + 0.1, volume: 0.3, duration: 1.6, fade: 0.5 },
      { src: "sfx/notify-chime.mp3", at: start("c5.4") + 0.1, volume: 0.18 },
      // the choice
      { src: "sfx/notify-chime.mp3", at: start("c6.0") + 0.9, volume: 0.15 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks, words]);

  // Title appears with the wide street (the first shot opens clean) and is gone by the close-up on £12.47.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round((at("cold.3") > 0 ? at("cold.3") : 4.9) * fps) - 8;
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const stamp = STAMPS[block.id];
  const stampLt = t - (block.start - LEAD);

  // YOUR BALANCE: appears once his tag has landed on £12.47 and never changes.
  const landed = wordAt(words, "forty-seven", 0, 5.04);
  const exceptAt = wordAt(words, "Except", 0, 36.72);
  const pulse = t > exceptAt && t < exceptAt + 2.4 ? 1 : 0;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {stamp ? <TimeStamp label={stamp.label} n={stamp.n} lt={stampLt} /> : null}
      {t >= landed && t < last.end + 0.6 ? <Readout label="YOUR BALANCE" value={money(MINE)} accent={TAG.broke} pulse={pulse} /> : null}
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
