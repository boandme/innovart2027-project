// The MIT support hierarchy (Zumbansen, Peretz & Hébert 2014; Norton et al. 2009),
// from most support to least.
export type StepId = "hum" | "unison" | "fade" | "repeat" | "delayed" | "answer";
export type Step = { id: StepId; n: number; name: string; short: string; guide: "hum" | "sing" | "none"; together: boolean; fade: boolean; wait: number };

export const STEPS: Step[] = [
  { id: "hum", n: 1, name: "Hum and tap", short: "The guide hums the melody. Hum and tap along.", guide: "hum", together: true, fade: false, wait: 0 },
  { id: "unison", n: 2, name: "Sing together", short: "The guide sings the whole phrase with you.", guide: "sing", together: true, fade: false, wait: 0 },
  { id: "fade", n: 3, name: "Sing together, guide fades", short: "The guide starts with you, then fades out halfway.", guide: "sing", together: true, fade: true, wait: 0 },
  { id: "repeat", n: 4, name: "Listen, then sing", short: "Hear it once, then sing it back right away.", guide: "sing", together: false, fade: false, wait: 0.6 },
  { id: "delayed", n: 5, name: "Listen, wait, then sing", short: "Hear it, hold it in your head for 3 seconds, then sing.", guide: "sing", together: false, fade: false, wait: 3 },
  { id: "answer", n: 6, name: "Answer a question", short: "Hear a question and answer with the phrase, on your own.", guide: "none", together: false, fade: false, wait: 0.6 },
];
export const stepById = (id: string) => STEPS.find((s) => s.id === id) ?? STEPS[1];
