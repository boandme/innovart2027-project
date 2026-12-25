import type { Score } from "./compose";
import type { SynthOptions } from "./synth";

/**
 * The studio's example attempts, sung by the synthesized voice so the feedback can be seen without a microphone.
 * The mistake version sings the last high syllable on the low note: the error the melody check is built to catch.
 */
export function exampleOptions(score: Score, base: number, mistake: boolean): { options: SynthOptions; wrong: string | null } {
  const wrong = mistake ? [...score.notes].reverse().find((n) => n.high) ?? null : null;
  return {
    options: { base: base * 0.97, stretch: 1.15, stepSemis: 2.6, seed: score.notes.length * 13 + 5, noise: 0.004, flip: wrong ? [wrong.i] : [] },
    wrong: wrong ? wrong.text : null,
  };
}
