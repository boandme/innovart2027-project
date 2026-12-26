import { describe, expect, it } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";
import { exampleBook, EXAMPLE_PLAN } from "@/lib/examplebook";
import { DEFAULT_PHRASES, DEFAULT_SETTINGS } from "@/lib/store";

const D = dictionary as Record<string, string>;

describe("example songbook", () => {
  it("three days of made-up practice, scored by the real analysis; the mistake attempt loses melody", async () => {
    const st = { v: 1 as const, phrases: DEFAULT_PHRASES, settings: DEFAULT_SETTINGS, attempts: [] };
    const book = await exampleBook(st, async (p) => compose(analyzePhrase(p.text, D).syllables, st.settings.sps), new Date(2026, 11, 26, 12));
    expect(book.attempts).toHaveLength(EXAMPLE_PLAN.length);
    expect(book.attempts.every((a) => a.example)).toBe(true);
    expect(new Set(book.attempts.map((a) => new Date(a.at).getDate()))).toEqual(new Set([24, 25, 26]));
    const coffee = book.attempts.filter((a) => a.text === "I want coffee");
    expect(coffee[1].melody!).toBeLessThan(1);
    expect(book.attempts.filter((a, i) => i !== 3).every((a) => a.melody === 1)).toBe(true);
    expect(st.attempts).toHaveLength(0);
  });
});
