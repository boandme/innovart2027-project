import type { Attempt } from "./score";
import { STEPS, type StepId } from "./steps";

export type Move =
  | { kind: "advance"; text: string; to: StepId }
  | { kind: "back"; text: string; to: StepId }
  | { kind: "slower"; text: string }
  | { kind: "retry"; text: string }
  | { kind: "done"; text: string };

type Scores = Pick<Attempt, "melody" | "beat" | "heardSyllables">;

/**
 * What to do after an attempt, in one sentence and one button. Moves up a support step only when the beat
 * and (if melody feedback is on) the melody were both strong; steps back or slows down when both were weak.
 * Practice guidance for the person and their helper, not a clinical judgement.
 */
export function nextMove(a: Scores, stepId: StepId, opts: { pitchFeedback: boolean; sps: number }): Move {
  const i = Math.max(0, STEPS.findIndex((s) => s.id === stepId));
  if (a.heardSyllables === 0) return { kind: "retry", text: "I couldn't hear you that time. Check the microphone, then try again." };
  const melodyCounts = opts.pitchFeedback && a.melody !== null;
  const beat = a.beat ?? 0;
  const strong = beat >= 0.85 && (!melodyCounts || (a.melody as number) >= 0.85);
  const weak = beat < 0.5 && (!melodyCounts || (a.melody as number) < 0.5);
  if (strong) {
    if (i === STEPS.length - 1) return { kind: "done", text: "You answered on your own, with a steady beat. Pick another phrase to practise." };
    const next = STEPS[i + 1];
    return { kind: "advance", text: `That was steady. When you are ready, move on to step ${next.n}: ${next.name.toLowerCase()}.`, to: next.id };
  }
  if (weak) {
    if (opts.sps > 0.7) return { kind: "slower", text: "This one was hard. Try it again at the slow pace." };
    if (i > 0) {
      const prev = STEPS[i - 1];
      return { kind: "back", text: `This step is hard today. Go back to step ${prev.n} (${prev.name.toLowerCase()}) for a few tries.`, to: prev.id };
    }
    return { kind: "retry", text: "Take a breath and try again. Hum it first if that helps." };
  }
  return { kind: "retry", text: "Nearly there. Stay on this step and try it again." };
}
