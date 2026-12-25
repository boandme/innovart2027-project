import { describe, it, expect } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";
import { scoreAttempt } from "@/lib/score";
import { synthAttempt } from "@/lib/synth";
import { exampleOptions } from "@/lib/example";

const D = dictionary as Record<string, string>;
const score = compose(analyzePhrase("Good morning", D).syllables, 1);

describe("studio example attempts", () => {
  it("the plain example is on target", () => {
    const ex = exampleOptions(score, 147, false);
    expect(ex.wrong).toBeNull();
    const a = synthAttempt(score, ex.options);
    const r = scoreAttempt(a.samples, a.sr, score, 147, a.taps);
    expect(r.melody!).toBeGreaterThan(0.75);
  });
  it("the mistake example sings the last high syllable low, and the feedback names it", () => {
    const ex = exampleOptions(score, 147, true);
    expect(ex.wrong).toBe("mor");
    const a = synthAttempt(score, ex.options);
    const r = scoreAttempt(a.samples, a.sr, score, 147, a.taps);
    expect(r.melody!).toBeLessThan(0.75);
    expect(r.tips[0]).toContain("mor");
  });
});
