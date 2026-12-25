import { describe, expect, it } from "vitest";
import { restorePhrase } from "@/lib/store";

describe("putting a removed phrase back", () => {
  const a = { id: "a", text: "Good morning" }, b = { id: "b", text: "I want coffee" }, c = { id: "c", text: "Hi Jamal" };
  it("returns it to its old place", () => {
    expect(restorePhrase([a, c], b, 1).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
  it("adds it at the end when the list got shorter", () => {
    expect(restorePhrase([a], c, 5).map((p) => p.id)).toEqual(["a", "c"]);
  });
  it("never adds it twice", () => {
    expect(restorePhrase([a, b], b, 0).map((p) => p.id)).toEqual(["a", "b"]);
  });
});
