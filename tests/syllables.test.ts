import { describe, expect, it } from "vitest";
import { splitWritten } from "@/lib/syllables";

describe("written splits keep gh, th, ch together", () => {
  it("daugh-ter, bath-room, birth-day, high-way, kit-chen", () => {
    expect(splitWritten("daughter", 2)).toEqual(["daugh", "ter"]);
    expect(splitWritten("bathroom", 2)).toEqual(["bath", "room"]);
    expect(splitWritten("birthday", 2)).toEqual(["birth", "day"]);
    expect(splitWritten("highway", 2)).toEqual(["high", "way"]);
    expect(splitWritten("kitchen", 2)).toEqual(["kit", "chen"]);
    expect(splitWritten("mother", 2)).toEqual(["mo", "ther"]);
  });
});
