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

import { tokenize } from "@/lib/syllables";
describe("ordinals, money, percents, decimals, am/pm, decades", () => {
  it("are sung as spoken", () => {
    expect(tokenize("Happy 80th birthday").join(" ")).toBe("Happy eightieth birthday");
    expect(tokenize("my 2nd try, 21st").join(" ")).toBe("my second try twenty first");
    expect(tokenize("I owe you $5").join(" ")).toBe("I owe you five dollars");
    expect(tokenize("50% off").join(" ")).toBe("fifty percent off");
    expect(tokenize("3.5 miles").join(" ")).toBe("three point five miles");
    expect(tokenize("1,000 thanks").join(" ")).toBe("one thousand thanks");
    expect(tokenize("at 7:30 pm").join(" ")).toBe("at seven thirty pee em");
    expect(tokenize("It is 7am").join(" ")).toBe("It is seven ay em");
    expect(tokenize("the 1990s").join(" ")).toBe("the nineteen nineties");
  });
});

describe("splitting a two-sound vowel pair", () => {
  it("eigh-ti-eth, Ma-ri-a", () => {
    expect(splitWritten("eightieth", 3)).toEqual(["eigh", "ti", "eth"]);
    expect(splitWritten("Maria", 3)).toEqual(["Ma", "ri", "a"]);
  });
});
