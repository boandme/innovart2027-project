import { describe, expect, it } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";
import { VOICE_PRESETS, noteName } from "@/lib/notes";
import { clefFor, ledgers, midiOf, sheetFor, spellLow, staffStep, thirdAbove } from "@/lib/sheet";

const D = dictionary as Record<string, string>;
const score = (t: string, sps = 1) => compose(analyzePhrase(t, D).syllables, sps);

describe("phrase sheet", () => {
  it("spells the low note as the studio names it, and the third two letters up", () => {
    for (const v of VOICE_PRESETS) expect(spellLow(midiOf(v.base)).name).toBe(noteName(v.base));
    expect(thirdAbove(spellLow(midiOf(147))).name).toBe("F3"); // D3 -> F3
    expect(thirdAbove(spellLow(midiOf(110))).name).toBe("C3"); // A2 -> C3
    expect(thirdAbove(spellLow(midiOf(131))).name).toBe("E♭3"); // C3 -> E♭3
    expect(thirdAbove(spellLow(midiOf(175))).name).toBe("A♭3"); // F3 -> A♭3
    expect(thirdAbove(spellLow(midiOf(220))).name).toBe("C4"); // A3 -> C4, crossing the octave
  });
  it("is always three semitones", () => {
    for (let m = 40; m < 70; m++) { const lo = spellLow(m); expect(thirdAbove(lo).midi - lo.midi).toBe(3); }
  });
  it("places notes on the staff", () => {
    expect(staffStep(spellLow(43), "bass")).toBe(0); // G2 bottom line
    expect(staffStep(spellLow(57), "bass")).toBe(8); // A3 top line
    expect(staffStep(spellLow(60), "bass")).toBe(10); // C4 one ledger line above
    expect(staffStep(spellLow(64), "treble")).toBe(0); // E4 bottom line in treble
    expect(ledgers(10)).toEqual([10]);
    expect(ledgers(-3)).toEqual([-2]);
    expect(ledgers(4)).toEqual([]);
  });
  it("uses bass clef up to A3 and treble above", () => {
    expect(clefFor(spellLow(57))).toBe("bass");
    expect(clefFor(spellLow(59))).toBe("treble");
  });
  it("writes one note per syllable, stressed high, the last held as a half note, tempo from the pace", () => {
    const s = sheetFor(score("Good morning", 1), 147);
    expect(s.notes.map((n) => n.pitch.name)).toEqual(["F3", "F3", "D3"]);
    expect(s.notes.map((n) => n.kind)).toEqual(["quarter", "quarter", "half"]);
    expect(s.bpm).toBe(60);
    expect(sheetFor(score("Good morning", 0.7), 147).bpm).toBe(42);
    expect(s.clef).toBe("bass");
  });
  it("keeps every note within three ledger lines over the studio's whole range", () => {
    for (let f = 80; f <= 330; f += 5) {
      const s = sheetFor(score("I want coffee"), f);
      for (const n of s.notes) expect(n.step).toBeGreaterThanOrEqual(-6), expect(n.step).toBeLessThanOrEqual(14);
    }
  });
});
