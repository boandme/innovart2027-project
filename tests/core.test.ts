import { describe, it, expect } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase, splitWritten, spellingSyllableCount, stressPattern, tokenize } from "@/lib/syllables";
import { compose, MINOR_THIRD } from "@/lib/compose";
import { yin, track, voicedMask } from "@/lib/pitch";
import { nuclei, mergeExtra } from "@/lib/onsets";
import { scoreAttempt, foldOctaves } from "@/lib/score";
import { synthAttempt } from "@/lib/synth";

const D = dictionary as Record<string, string>;
const hl = (t: string) => analyzePhrase(t, D).syllables.map((s) => (s.high ? "H" : "L")).join("");

describe("syllables and stress", () => {
  it("reads stress digits", () => expect(stressPattern("K AA1 F IY0")).toEqual([1, 0]));
  it("tokenizes punctuation and dashes", () => expect(tokenize("Good morning, Maria! (well-known)")).toEqual(["Good", "morning", "Maria", "well", "known"]));
  it("composes MIT contour from lexical stress", () => {
    expect(hl("I want coffee")).toBe("LHHL");
    expect(hl("Good morning")).toBe("HHL");
    expect(hl("thank you")).toBe("HL");
    expect(hl("tomorrow")).toBe("LHL");
    expect(hl("I need the bathroom")).toBe("LHLHL");
  });
  it("raises something when every word is a function word", () => expect(hl("I am")).toContain("H"));
  it("splits written words for display", () => {
    expect(splitWritten("coffee", 2)).toEqual(["cof", "fee"]);
    expect(splitWritten("banana", 3)).toEqual(["ba", "na", "na"]);
    expect(splitWritten("Maria", 3)).toEqual(["Ma", "ri", "a"]);
    expect(splitWritten("please", 1)).toEqual(["please"]);
    expect(splitWritten("mother", 2)).toEqual(["mo", "ther"]);
  });
  it("falls back to spelling for unknown words and flags them", () => {
    const r = analyzePhrase("Hi Zorbulon", D);
    expect(r.words[1].source).toBe("spelling");
    expect(spellingSyllableCount("zorbulon")).toBe(3);
    expect(r.syllables.filter((s) => s.word === 1).map((s) => s.high)).toEqual([false, true, false]);
  });
  it("honors caregiver overrides", () => {
    expect(analyzePhrase("hello", D, [0]).syllables.map((s) => s.high)).toEqual([true, false]);
  });
});

describe("compose", () => {
  it("sets timing: one beat for highs, shorter lows, long final", () => {
    const s = compose(analyzePhrase("I want coffee", D).syllables, 1);
    expect(s.interval).toBe(MINOR_THIRD);
    expect(s.notes.map((n) => +n.dur.toFixed(2))).toEqual([0.8, 1, 1, 1.6]);
    expect(s.total).toBeCloseTo(4.4);
    expect(compose(analyzePhrase("I want coffee", D).syllables, 2).total).toBeCloseTo(2.2);
  });
});

describe("pitch", () => {
  const tone = (f: number, sr = 16000, n = 640) => Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * f * i) / sr) + 0.4 * Math.sin((4 * Math.PI * f * i) / sr));
  it.each([82, 110, 147, 196, 262, 349])("YIN finds %d Hz within 1%%", (f) => {
    const r = yin(tone(f), 16000);
    expect(r.f0).not.toBeNull();
    expect(Math.abs(r.f0! - f) / f).toBeLessThan(0.01);
  });
  it("calls noise unvoiced", () => {
    let s = 1;
    const noise = Float32Array.from({ length: 640 }, () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1);
    expect(yin(noise, 16000).f0).toBeNull();
  });
  it("folds octave errors toward the median", () => {
    expect(foldOctaves([0, 3, 15, 0, -12])).toEqual([0, 3, 3, 0, 0]);
  });
});

describe("nuclei merging", () => {
  it("merges shallow wobbles but keeps real syllable breaks", () => {
    const n = [{ t: 1, db: -20, dip: Infinity }, { t: 2, db: -21, dip: 12 }, { t: 2.4, db: -22, dip: 3 }, { t: 3, db: -20, dip: 20 }];
    expect(mergeExtra(n, 3).map((x) => x.t)).toEqual([1, 2, 3]);
    expect(mergeExtra(n, 2).map((x) => x.t)).toEqual([1, 2, 3]);
  });
});

describe("full attempt", () => {
  const score = compose(analyzePhrase("I want a cup of coffee", D).syllables, 1);
  it("counts syllable nuclei in a sung phrase", () => {
    const a = synthAttempt(score, { base: 150 });
    const fr = track(a.samples, a.sr);
    expect(nuclei(fr, voicedMask(fr)).length).toBe(score.notes.length);
  });
  it.each([[110, 0], [180, 0], [140, 1]])("scores a correct attempt at base %d Hz (octave %d) as right on", (base, octave) => {
    const a = synthAttempt(score, { base, octave });
    const r = scoreAttempt(a.samples, a.sr, score, 150, a.taps);
    expect(r.melody).toBe(1);
    expect(r.step).toBeGreaterThan(2.5);
    expect(r.step).toBeLessThan(3.5);
    expect(r.beat).toBeGreaterThan(0.85);
    expect(r.together).toBeGreaterThan(0.85);
    expect(r.alignment).toBe("nuclei");
  });
  it("catches a syllable sung on the wrong note and names it", () => {
    const a = synthAttempt(score, { base: 150, flip: [1] });
    const r = scoreAttempt(a.samples, a.sr, score, 150, a.taps);
    expect(r.melody!).toBeLessThan(0.75);
    expect(r.tips[0]).toContain(score.notes[1].text);
  });
  it("calls a monotone attempt off-melody", () => {
    const a = synthAttempt(score, { base: 150, flat: true });
    expect(scoreAttempt(a.samples, a.sr, score, 150, a.taps).melody!).toBeLessThan(0.5);
  });
  it("survives short audio dropouts inside notes", () => {
    const a = synthAttempt(score, { base: 150 });
    const R = (() => { let s = 5; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    for (let k = 0; k < 40; k++) { const at = Math.floor(R() * a.samples.length); a.samples.fill(0, at, at + Math.floor(a.sr * 0.02)); }
    const r = scoreAttempt(a.samples, a.sr, score, 150, a.taps);
    expect(r.alignment).toBe("nuclei");
    expect(r.melody).toBe(1);
  });
  it("is tempo-free: a slow attempt keeps a good beat", () => {
    const a = synthAttempt(score, { base: 150, stretch: 1.6 });
    const r = scoreAttempt(a.samples, a.sr, score, 150, a.taps);
    expect(r.beat).toBeGreaterThan(0.85);
    expect(r.tempo).toBeGreaterThan(1.4);
  });
  it("penalizes uneven taps", () => {
    const a = synthAttempt(score, { base: 150 });
    const taps = a.taps.map((t, i) => t + (i % 2 ? 0.45 : -0.2));
    expect(scoreAttempt(a.samples, a.sr, score, 150, taps).beat!).toBeLessThan(0.7);
  });
  it("reports silence honestly", () => {
    const r = scoreAttempt(new Float32Array(16000 * 3), 16000, score, 150, []);
    expect(r.span).toBeNull();
    expect(r.melody).toBeNull();
    expect(r.tips[0]).toMatch(/couldn't hear/);
  });
  it("can switch pitch feedback off (rhythmic speech mode)", () => {
    const a = synthAttempt(score, { base: 150, flat: true });
    const r = scoreAttempt(a.samples, a.sr, score, 150, a.taps, { pitchFeedback: false });
    expect(r.melody).toBeNull();
    expect(r.tips.join(" ")).not.toMatch(/melody steps/);
  });
});

describe("written forms are sung as spoken", () => {
  const words = (t: string) => analyzePhrase(t, D).words.map((w) => w.text.toLowerCase()).join(" ");
  it("numbers and clock times become words instead of disappearing", () => {
    expect(words("I need 2 pills")).toBe("i need two pills");
    expect(words("See you at 10:30")).toBe("see you at ten thirty");
    expect(words("Lunch at 1:00")).toBe("lunch at one o'clock");
    expect(words("Room 112")).toBe("room one hundred twelve");
  });
  it("short forms and accents", () => {
    expect(words("Dr. Smith")).toBe("doctor smith");
    expect(words("I'm OK")).toBe("i'm okay");
    expect(analyzePhrase("café", D).words[0].source).toBe("dictionary");
  });
});
