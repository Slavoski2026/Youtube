/**
 * "What If Every Ocean Drained Overnight?" — SLAVOSKI, ep. 8. ~60 s (the user's full script, the take tightened
 * and sped up ×1.087 to fit a minute), "mid" detail. The hook opens on a moonlit beach as the sea pulls away
 * from Slavoski's sneakers, not on Earth from space.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { VoiceoverManifest, VoiceoverProps } from "../../lib/voiceover";
import { loadHouseFonts } from "../../slavoski/fonts";
import { BrandLockup, EndCard, Readout, Tag, TitleCard } from "../../slavoski/Overlays";
import { Soundtrack, type Sfx } from "../../slavoski/Soundtrack";
import { estimateManifest, scheduleShots, shotAt, wordAt } from "../../slavoski/timeline";
import { WordCaptions } from "../../slavoski/WordCaptions";
import { BLOCKS, KEYWORDS, SLUG, TAGS, TITLE } from "./narration";
import { BigLabel, TimeStamp } from "./props";
import { SHOTS } from "./shots";

loadHouseFonts();

export type OceansDrainProps = VoiceoverProps;
export const estimatedOceansDrain = (): VoiceoverManifest => estimateManifest(SLUG, BLOCKS);

const LEAD = 0.12;
const VOICE_VOLUME = 1.6;

export const schedule = (words: VoiceoverManifest["words"]) => scheduleShots(words, BLOCKS, SHOTS, LEAD);

export const OceansDrainEpisode: React.FC<OceansDrainProps> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const m = manifest ?? estimatedOceansDrain();
  const words = m.words;
  const { blocks, shots } = useMemo(() => schedule(words), [words]);
  const { shot, local, next } = shotAt(shots, t);
  const block = blocks[shot.block];
  const at = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
  const blockAt = (id: string) => blocks.find((b) => b.id === id)?.start ?? -1;

  const sfx = useMemo<Sfx[]>(() => {
    const start = (name: string) => shots.find((x) => x.name === name)?.at ?? -1;
    const last = blocks[blocks.length - 1];
    const cues: Sfx[] = [
      // the hook: the sea sucked away with a low rumble under it
      { src: "sfx/quake-rumble.mp3", at: start("cold.0") + 0.2, volume: 0.22 },
      { src: "sfx/sea-drain.mp3", at: start("cold.0") + 0.3, volume: 0.6 },
      { src: "sfx/quake-rumble.mp3", at: start("cold.1"), volume: 0.2 },
      { src: "sfx/sea-drain.mp3", at: start("cold.2") - 0.2, volume: 0.35, fade: 0.6 },
      // 01: the stranded ship groans, fish flapping on the mud
      { src: "sfx/ship-foghorn.mp3", at: start("c1.0") + 0.25, volume: 0.45 },
      { src: "sfx/fish-flop.mp3", at: start("c1.1"), volume: 0.5, duration: 2.2, fade: 0.5 },
      // 03: detectors beeping, the chest bursting open
      { src: "sfx/metal-detector.mp3", at: start("c3.1") + 0.15, volume: 0.28 },
      { src: "sfx/metal-detector.mp3", at: start("c3.2") + 0.1, volume: 0.24 },
      { src: "sfx/coins-spill.mp3", at: start("c3.3") + 0.2, volume: 0.55 },
      // 04: the Titanic reveal
      { src: "sfx/impact-boom.mp3", at: start("c4.0") + 0.05, volume: 0.22 },
      // 05: the anglerfish snaps
      { src: "sfx/fish-flop.mp3", at: start("c5.0"), volume: 0.18, duration: 1.6, fade: 0.4 },
      { src: "sfx/impact-boom.mp3", at: start("c5.3") + 0.08, volume: 0.2 },
      // 06: Everest dropped into the trench
      { src: "sfx/moon-whoosh.mp3", at: start("c6.2"), volume: 0.35, duration: 1.2, fade: 0.3 },
      { src: "sfx/impact-boom.mp3", at: start("c6.2") + 0.95, volume: 0.35 },
      { src: "sfx/quake-rumble.mp3", at: start("c6.2") + 1.0, volume: 0.25 },
      // 09: years pass in a whoosh
      { src: "sfx/moon-whoosh.mp3", at: start("c9.2") - 0.1, volume: 0.25, duration: 1.6, fade: 0.5 },
      { src: "sfx/end-sting.mp3", at: last.end + 0.6, volume: 0.7 },
    ];
    return cues.filter((c) => c.at >= 0);
  }, [shots, blocks]);

  // Title appears with the rush shot (the beach opens clean) and leaves just before chapter 1.
  const titleIn = Math.round(Math.max(0, at("cold.1")) * fps);
  const titleOut = Math.round(((blocks[1]?.start ?? 4) - LEAD - 0.3) * fps);
  const last = blocks[blocks.length - 1];
  const endCardFrame = Math.round((last.end + 0.6) * fps);
  const blockStartFrame = Math.round((block.start - LEAD) * fps);
  const tag = TAGS[block.id];

  // SINCE THE DRAIN: TONIGHT → DAY 1 → WEEK 1 → MONTH 1 → YEAR 10, each with a stamp on its chapter cut.
  const year10 = wordAt(words, "year", 0, 49.6) - LEAD;
  const stamps: { at: number; label: string; value: string }[] = [
    { at: blockAt("c1") - LEAD, label: "DAY", value: "1" },
    { at: blockAt("c7") - LEAD, label: "WEEK", value: "1" },
    { at: blockAt("c8") - LEAD, label: "MONTH", value: "1" },
    { at: year10, label: "YEAR", value: "10" },
  ];
  const current = [...stamps].reverse().find((s) => s.at >= 0 && t >= s.at);
  const since = current ? `${current.label} ${current.value}` : "TONIGHT";

  const q = blockAt("c10") - LEAD;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shot.fn({ lt: local, dur: next - shot.at, t, words, width, height })}
      {stamps.map((s) => (s.at >= 0 ? <TimeStamp key={s.label} label={s.label} value={s.value} lt={t - s.at} /> : null))}
      {q >= 0 && t >= q ? <BigLabel value="TITANIC OR" caption="" y={300} k={(t - q - 0.2) / 0.3} size={76} color="#FFFFFF" /> : null}
      {q >= 0 && t >= q ? <BigLabel value="MARIANA TRENCH?" caption="" y={390} k={(t - q - 0.35) / 0.3} size={76} /> : null}
      {block.id === "cold" && frame < titleOut + 10 ? <TitleCard lines={TITLE} startFrame={titleIn} outFrame={titleOut} /> : <BrandLockup chapter={block.chapter} />}
      {tag ? <Tag kind={tag} appearFrame={blockStartFrame + 4} /> : null}
      <Readout label="SINCE THE DRAIN" value={since} />
      <WordCaptions words={words} keywords={KEYWORDS} />
      {frame >= endCardFrame - 2 ? <EndCard startFrame={endCardFrame} /> : null}
      <Soundtrack voice={m.audio} words={words} sfx={sfx} voiceVolume={VOICE_VOLUME} />
    </AbsoluteFill>
  );
};
