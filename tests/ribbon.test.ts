import { describe, it, expect } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";
import { fitLabelSize } from "@/lib/ribbon";

const D = dictionary as Record<string, string>;
const score = (t: string) => compose(analyzePhrase(t, D).syllables, 1);
const gaps = (t: string, fs: number) => {
  const s = score(t);
  const x = (u: number) => 18 + (u / s.total) * (1000 - 36);
  const c = s.notes.map((n) => (x(n.start) + x(n.start + n.dur)) / 2);
  const h = s.notes.map((n) => (n.text.length * (n.high ? 0.7 : 0.64) * fs) / 2);
  return c.slice(1).map((ck, k) => ck - c[k] - h[k] - h[k + 1]);
};

describe("syllable label size", () => {
  it("keeps a short phrase at the size asked for", () => {
    const s = score("Thank you");
    expect(fitLabelSize(s.notes, s.total, 62)).toBe(62);
  });
  it("shrinks labels that would run together on a phone", () => {
    const s = score("Good morning, Maria");
    const fs = fitLabelSize(s.notes, s.total, 62);
    expect(fs).toBeLessThan(62);
    expect(Math.min(...gaps("Good morning, Maria", fs))).toBeGreaterThan(0);
  });
  it("never goes below the smallest readable size", () => {
    const s = score("Supercalifragilistic expialidocious international");
    expect(fitLabelSize(s.notes, s.total, 62)).toBeGreaterThanOrEqual(16);
  });
});
