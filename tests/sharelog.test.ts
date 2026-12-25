import { describe, it, expect } from "vitest";
import { encodeLog, decodeLog } from "@/lib/sharelog";
import { DEFAULT_SETTINGS, type SavedAttempt } from "@/lib/store";

const att = (id: string, at: string, step: SavedAttempt["step"], melody: number | null, example = false): SavedAttempt =>
  ({ id, phraseId: "p1", text: "Good morning", at, step, melody, beat: 0.9, together: 0.8, stepSemis: 2.6, ribbon: [{ t: 0, st: 1 }], total: 1.5, example });

describe("log link for the therapist", () => {
  it("round-trips the summary numbers and leaves out examples and pitch traces", () => {
    const code = encodeLog([att("a", "2026-12-20T10:00:00.000Z", "hum", 0.6), att("x", "2026-12-20T11:00:00.000Z", "unison", 1, true), att("b", "2026-12-21T09:30:00.000Z", "fade", null)], DEFAULT_SETTINGS, "Ana", new Date("2026-12-22T00:00:00Z"));
    const log = decodeLog(code)!;
    expect(log.name).toBe("Ana");
    expect(log.made).toBe("2026-12-22");
    expect(log.rows.map((r) => [r.at, r.step, r.melody, r.beat, r.semis])).toEqual([["2026-12-20T10:00", "hum", 0.6, 0.9, 2.6], ["2026-12-21T09:30", "fade", null, 0.9, 2.6]]);
    expect(code).not.toMatch(/ribbon/);
  });
  it("keeps only the latest attempts and rejects a garbled link", () => {
    const many = Array.from({ length: 100 }, (_, i) => att(String(i), `2026-12-${String(1 + (i % 28)).padStart(2, "0")}T10:00:00.000Z`, "unison", 0.5));
    expect(decodeLog(encodeLog(many, DEFAULT_SETTINGS, undefined, new Date()))!.rows).toHaveLength(40);
    expect(decodeLog("nonsense")).toBeNull();
  });
});
