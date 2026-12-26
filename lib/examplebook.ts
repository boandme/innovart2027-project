// An example songbook for someone who hasn't practiced yet: three days of made-up practice on four default phrases,
// sung by the same synthesized voice as the studio's example attempts and scored by the real analysis.
// Shown in memory only; it is never saved and never goes into a therapist link.
import type { Score } from "./compose";
import type { Phrase, SavedAttempt, State } from "./store";
import type { StepId } from "./steps";
import { exampleOptions } from "./example";
import { synthAttempt } from "./synth";
import { scoreAttempt } from "./score";
import { ribbonPoints } from "./ribbon";

/** [days ago, hour, phrase text, step, sung with a mistake] */
export const EXAMPLE_PLAN: [number, number, string, StepId, boolean][] = [
  [2, 9.5, "Good morning", "hum", false],
  [2, 9.6, "I want coffee", "hum", false],
  [1, 10, "Good morning", "unison", false],
  [1, 10.1, "I want coffee", "unison", true],
  [1, 10.2, "Thank you", "hum", false],
  [0, 9.75, "Good morning", "fade", false],
  [0, 9.85, "I want coffee", "unison", false],
  [0, 9.95, "Call my daughter", "hum", false],
];

export async function exampleBook(st: State, scoreOf: (p: Phrase) => Promise<Score | null>, now = new Date()): Promise<State> {
  const attempts: SavedAttempt[] = [];
  const scores = new Map<string, Score | null>();
  for (const [ago, hour, text, step, mistake] of EXAMPLE_PLAN) {
    const p = st.phrases.find((x) => x.text === text) ?? { id: `ex-${text}`, text };
    if (!scores.has(p.id)) scores.set(p.id, await scoreOf(p));
    const score = scores.get(p.id);
    if (!score) continue;
    const ex = exampleOptions(score, st.settings.base, mistake);
    const a = synthAttempt(score, ex.options);
    const r = scoreAttempt(a.samples, a.sr, score, st.settings.base, a.taps, { pitchFeedback: st.settings.pitchFeedback });
    const at = new Date(now);
    at.setDate(at.getDate() - ago);
    at.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
    attempts.push({
      id: `example-${attempts.length}`, phraseId: p.id, text: p.text, at: at.toISOString(), step,
      melody: r.melody, beat: r.beat, together: r.together, stepSemis: r.step === null ? null : +r.step.toFixed(2),
      ribbon: ribbonPoints(r, score).filter((_, i) => i % 2 === 0), total: score.total, example: true,
    });
  }
  const phrases = st.phrases.some((x) => x.text === "Good morning") ? st.phrases : [...st.phrases, ...attempts.filter((a, i, all) => all.findIndex((b) => b.phraseId === a.phraseId) === i).map((a) => ({ id: a.phraseId, text: a.text }))];
  return { ...st, phrases, name: undefined, attempts };
}
