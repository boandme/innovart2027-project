import { expect, it } from "vitest";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";

// Everyday practice phrases and the melody each one gets ([high] syllables). A change here changes what someone
// sings, so it has to be looked at, not just re-recorded.
const D = dictionary as Record<string, string>;
const PHRASES = ["Good morning", "Good afternoon", "Good evening", "I want coffee", "I need water", "I'm thirsty", "I'm hungry", "I need to go to the bathroom", "Help me, please", "Thank you", "You're welcome", "I love you", "I miss you", "See you later", "What time is it?", "Where are my keys?", "Turn on the TV", "Turn off the light", "Open the door", "Close the window", "I feel sick", "My head hurts", "I'm in pain", "Call the doctor", "Call my wife", "Call my husband", "Call my son", "Call 911", "Call my daughter", "My name is Robert", "I live in Chicago", "I'm seventy two", "My birthday is in June", "I want to go home", "Let's go for a walk", "I'm tired", "I want to sleep", "Good night", "Sweet dreams", "Happy birthday", "Happy 80th birthday", "Merry Christmas", "Happy New Year", "How are you?", "I'm fine, thanks", "Not today", "Maybe later", "I don't understand", "Say that again", "Slow down, please", "I can do it", "One more time", "Yes, please", "No, thank you", "Excuse me", "I'm sorry", "Of course", "Hello, Margaret", "Bye for now", "Can I have tea?", "Pass the salt", "Where's the remote?", "My medicine, please", "I need 2 pills", "It's 3:30", "I love you, Grandma", "Dr. O'Brien", "Water, please", "Let's get McDonald's", "Call me ASAP"];

it("every phrase gets the melody recorded for it", () => {
  const out = PHRASES.map((p) => `${p} -> ${compose(analyzePhrase(p, D).syllables, 1).notes.map((n) => (n.high ? `[${n.text}]` : n.text)).join(" ")}`);
  expect(out.join("\n")).toMatchSnapshot();
});

it("every syllable carries some of the written word, even when the spelling split falls short", () => {
  for (const p of ["Let's get McDonald's", "Call me ASAP", "Ibuprofen", "FaceTime"])
    expect(analyzePhrase(p, D).syllables.every((s) => s.text !== "·" && s.text.length > 0)).toBe(true);
});

it("sings heights, Saint and Street, and splits n't contractions where they are said", () => {
  const sung = (p: string) => analyzePhrase(p, D).syllables.map((x) => x.text).join(" ");
  expect(sung("I'm 5'6\"")).toBe("I'm five foot six");
  expect(sung("St. Louis")).toMatch(/^Saint /);
  expect(sung("I live on Oak St.")).toBe("I live on Oak Street");
  expect(sung("It doesn't matter")).toBe("It does n't mat ter");
  expect(sung("I didn't sleep")).toBe("I did n't sleep");
});

