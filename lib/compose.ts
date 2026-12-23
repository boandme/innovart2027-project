// Compose the MIT melody for a phrase: two pitches a minor third apart, stressed syllables high,
// about one syllable per second at the start, the last syllable held longer.
import type { Syllable } from "./syllables";

export type Note = { i: number; text: string; word: number; high: boolean; start: number; dur: number };
export type Score = { notes: Note[]; total: number; sps: number; interval: number };

export const MINOR_THIRD = 3; // semitones (Norton et al. 2009)

export function compose(syllables: Syllable[], sps = 1, interval = MINOR_THIRD): Score {
  const rate = Math.min(2.5, Math.max(0.4, sps));
  const beat = 1 / rate;
  let t = 0;
  const notes: Note[] = syllables.map((s, i) => {
    const last = i === syllables.length - 1;
    const dur = beat * (last ? 1.6 : s.high ? 1 : 0.8);
    const n = { i, text: s.text, word: s.word, high: s.high, start: t, dur };
    t += dur;
    return n;
  });
  return { notes, total: t, sps: rate, interval };
}

export const hz = (base: number, high: boolean, interval = MINOR_THIRD) => base * Math.pow(2, (high ? interval : 0) / 12);
export const semitones = (f: number, base: number) => 12 * Math.log2(f / base);
