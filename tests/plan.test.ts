import { describe, it, expect } from "vitest";
import { encodePlan, decodePlan, cleanSettings } from "@/lib/store";

describe("practice links", () => {
  it("round-trip a therapist's plan", () => {
    const p = decodePlan(encodePlan({ name: "Ana", phrases: [{ id: "a", text: "Good morning, Ana", question: "What do you say?" }], settings: { step: "fade", sps: 0.7 } }))!;
    expect(p.name).toBe("Ana");
    expect(p.phrases[0].text).toBe("Good morning, Ana");
    expect(p.settings).toEqual({ step: "fade", sps: 0.7 });
  });
  it("keep only known settings in safe ranges from a link", () => {
    expect(cleanSettings({ guideVolume: 500, base: -3, sps: "fast", step: "shout", pitchFeedback: "yes", extra: 1 })).toEqual({ guideVolume: 1, base: 60 });
  });
  it("refuse a link with no usable phrase, and drop malformed fields", () => {
    expect(decodePlan(encodePlan({ phrases: [], settings: {} }))).toBeNull();
    const bad = decodePlan(encodePlan({ phrases: [{ id: "x", text: "Hi", question: 5 as unknown as string, high: [1, -2, "x" as unknown as number] }], settings: {} }))!;
    expect(bad.phrases[0].question).toBeUndefined();
    expect(bad.phrases[0].high).toEqual([1]);
    expect(decodePlan("not-a-plan")).toBeNull();
  });
});
