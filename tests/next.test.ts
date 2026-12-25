import { describe, expect, it } from "vitest";
import { nextMove } from "@/lib/next";

const on = { pitchFeedback: true, sps: 1 };
describe("next move", () => {
  it("moves up a step after a strong attempt", () => {
    const m = nextMove({ melody: 0.9, beat: 0.9, heardSyllables: 3 }, "unison", on);
    expect(m.kind).toBe("advance");
    if (m.kind === "advance") expect(m.to).toBe("fade");
  });
  it("does not move up when the melody was weak", () => {
    expect(nextMove({ melody: 0.5, beat: 0.95, heardSyllables: 3 }, "unison", on).kind).toBe("retry");
  });
  it("ignores melody when melody feedback is off", () => {
    expect(nextMove({ melody: 0.2, beat: 0.9, heardSyllables: 3 }, "unison", { pitchFeedback: false, sps: 1 }).kind).toBe("advance");
  });
  it("slows down first, then steps back, when both were weak", () => {
    expect(nextMove({ melody: 0.3, beat: 0.3, heardSyllables: 3 }, "repeat", on).kind).toBe("slower");
    const m = nextMove({ melody: 0.3, beat: 0.3, heardSyllables: 3 }, "repeat", { pitchFeedback: true, sps: 0.7 });
    expect(m.kind).toBe("back");
    if (m.kind === "back") expect(m.to).toBe("fade");
  });
  it("never steps below the first step, and finishes at the last", () => {
    expect(nextMove({ melody: 0.1, beat: 0.1, heardSyllables: 3 }, "hum", { pitchFeedback: true, sps: 0.7 }).kind).toBe("retry");
    expect(nextMove({ melody: 1, beat: 1, heardSyllables: 3 }, "answer", on).kind).toBe("done");
  });
  it("asks to check the microphone when nothing was heard", () => {
    expect(nextMove({ melody: null, beat: null, heardSyllables: 0 }, "unison", on).text).toMatch(/microphone/);
  });
});
