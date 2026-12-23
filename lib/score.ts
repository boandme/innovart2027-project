// Score one attempt: melody (relative contour, octave-invariant), beat (taps vs the guide's
// rhythm, tempo-free) and together (does the voice land on the taps).
import type { Note, Score } from "./compose";
import { semitones } from "./compose";
import { median, track, voicedMask, type Frame } from "./pitch";
import { nucleiDetailed, mergeExtra } from "./onsets";

export type SylResult = { i: number; text: string; high: boolean; st: number | null; heard: boolean };
export type Transition = { from: number; to: number; want: "up" | "down" | "same"; got: "up" | "down" | "same" | "unknown"; ok: boolean | null };
export type Attempt = {
  frames: { t: number; st: number | null; db: number }[]; // for drawing the ribbon
  span: [number, number] | null;
  nuclei: number[];
  taps: number[];
  syllables: SylResult[];
  transitions: Transition[];
  melody: number | null;   // 0..1 share of correct steps, null if pitch not heard
  step: number | null;     // sung high minus low in semitones
  beat: number | null;     // 0..1 tap steadiness against the guide's pattern
  together: number | null; // 0..1 share of sung syllables with a tap at their onset
  tempo: number | null;    // user's duration / guide's duration
  heardSyllables: number;
  tips: string[];
  alignment: "nuclei" | "time" | "none";
};

const UP = 1, SAME = 1.5;

/** Fold octave jumps toward the attempt's median so YIN octave errors don't flip the contour. */
export function foldOctaves(st: (number | null)[]): (number | null)[] {
  const vals = st.filter((v): v is number => v !== null);
  const m = median(vals);
  return st.map((v) => {
    if (v === null) return null;
    let x = v;
    while (x - m > 7) x -= 12;
    while (m - x > 7) x += 12;
    return x;
  });
}

export function scoreAttempt(
  samples: Float32Array, sr: number, score: Score, base: number, taps: number[], opts: { pitchFeedback?: boolean } = {},
): Attempt {
  const raw = track(samples, sr);
  return scoreFrames(raw, score, base, taps, opts);
}

export function scoreFrames(raw: Frame[], score: Score, base: number, taps: number[], opts: { pitchFeedback?: boolean } = {}): Attempt {
  const pitchFeedback = opts.pitchFeedback ?? true;
  const voiced = voicedMask(raw);
  const stRaw = raw.map((f, i) => (voiced[i] && f.f0 ? semitones(f.f0, base) : null));
  const st = foldOctaves(stRaw);
  const frames = raw.map((f, i) => ({ t: f.t, st: st[i], db: f.db }));
  const vIdx = voiced.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  const notes = score.notes;
  const N = notes.length;
  const tips: string[] = [];
  const nuc = mergeExtra(nucleiDetailed(raw, voiced), N).map((n) => n.t);
  const span: [number, number] | null = vIdx.length >= 5 ? [raw[vIdx[0]].t, raw[vIdx[vIdx.length - 1]].t] : null;

  // syllable windows
  let windows: [number, number][] = [];
  let alignment: Attempt["alignment"] = "none";
  if (span) {
    if (nuc.length === N && N > 0) {
      alignment = "nuclei";
      windows = nuc.map((t, k) => {
        const lo = k === 0 ? span[0] : (nuc[k - 1] + t) / 2;
        const hi = k === N - 1 ? span[1] : (t + nuc[k + 1]) / 2;
        return [lo, hi];
      });
    } else {
      alignment = "time";
      const s = (span[1] - span[0]) / score.total;
      windows = notes.map((n) => [span[0] + n.start * s, span[0] + (n.start + n.dur) * s]);
    }
  }
  const syllables: SylResult[] = notes.map((n, k) => {
    if (!windows[k]) return { i: k, text: n.text, high: n.high, st: null, heard: false };
    const [lo, hi] = windows[k];
    const pad = (hi - lo) * 0.15;
    const vals = frames.filter((f) => f.t >= lo + pad && f.t <= hi - pad && f.st !== null).map((f) => f.st as number);
    const heard = vals.length >= 3;
    return { i: k, text: n.text, high: n.high, st: heard ? median(vals) : null, heard };
  });
  const heardSyllables = syllables.filter((s) => s.heard).length;

  const transitions: Transition[] = [];
  for (let k = 0; k < N - 1; k++) {
    const a = syllables[k], b = syllables[k + 1];
    const want = a.high === b.high ? "same" : b.high ? "up" : "down";
    if (a.st === null || b.st === null) { transitions.push({ from: k, to: k + 1, want, got: "unknown", ok: null }); continue; }
    const d = b.st - a.st;
    const got = want === "same" ? (Math.abs(d) < SAME ? "same" : d > 0 ? "up" : "down") : d >= UP ? "up" : d <= -UP ? "down" : "same";
    transitions.push({ from: k, to: k + 1, want, got, ok: got === want });
  }
  const judged = transitions.filter((t) => t.ok !== null);
  let melody: number | null = null;
  if (N === 1) melody = syllables[0].heard ? 1 : null;
  else if (judged.length >= Math.max(1, Math.ceil((N - 1) / 2))) melody = judged.filter((t) => t.ok).length / judged.length;
  const hiSt = syllables.filter((s) => s.high && s.st !== null).map((s) => s.st as number);
  const loSt = syllables.filter((s) => !s.high && s.st !== null).map((s) => s.st as number);
  const step = hiSt.length && loSt.length ? median(hiSt) - median(loSt) : null;

  // beat: compare tap pattern with the guide's onset pattern, after removing overall tempo
  let beat: number | null = null, tempo: number | null = null;
  const m = Math.min(taps.length, N);
  if (m >= 2) {
    const tgt = notes.slice(0, m).map((n) => n.start);
    const tp = taps.slice(0, m);
    const s = (tp[m - 1] - tp[0]) / Math.max(1e-6, tgt[m - 1] - tgt[0]);
    tempo = s;
    const beatLen = (1 / score.sps) * s;
    const errs = tp.map((t, k) => Math.abs(t - tp[0] - s * (tgt[k] - tgt[0])) / beatLen);
    beat = errs.reduce((acc, e) => acc + (1 - Math.min(1, e / 0.5)), 0) / m;
    if (taps.length !== N) beat *= 1 - Math.min(1, Math.abs(taps.length - N) / N) * 0.5;
  } else if (span && N > 1) {
    tempo = (span[1] - span[0]) / score.total;
  }
  let together: number | null = null;
  if (taps.length && nuc.length) {
    // a tap belongs to a syllable if it falls just before (up to 450 ms) or just after (150 ms) its nucleus
    together = nuc.filter((t) => taps.some((tp) => tp - t <= 0.15 && t - tp <= 0.45)).length / nuc.length;
  }

  // tips, most important first
  if (!span) tips.push("I couldn't hear a voice. Check that the microphone is allowed, then sing a little louder or closer.");
  else {
    if (Math.abs(nuc.length - N) >= 2) tips.push(`I heard about ${nuc.length} syllable${nuc.length === 1 ? "" : "s"}; this phrase has ${N}. One tap and one sung syllable at a time.`);
    if (taps.length === 0) tips.push("Tap the pad (or press the space bar) once for every syllable. The beat helps the words come out.");
    else if (taps.length !== N) tips.push(`You tapped ${taps.length} time${taps.length === 1 ? "" : "s"}; this phrase has ${N} syllables.`);
    if (pitchFeedback) {
      if (melody === null) tips.push("Your voice was too quiet or breathy for me to follow the melody. Rhythm feedback still counts.");
      else {
        const bad = transitions.find((t) => t.ok === false);
        if (bad) {
          const target = notes[bad.to].text;
          tips.push(bad.want === "same"
            ? `Keep “${target}” ${notes[bad.to].high ? "up on the high note" : "down on the low note"}, level with “${notes[bad.from].text}”.`
            : `On “${target}” the melody steps ${bad.want}. ${bad.want === "up" ? "Lift" : "Let"} your voice ${bad.want === "up" ? "a little higher" : "drop back down"}.`);
        } else if (step !== null && step < 1.5) tips.push("The shape is right; let the high note be a little higher.");
      }
    }
    if (beat !== null && beat < 0.6) tips.push("Try to keep the taps evenly spaced, like a slow walk.");
    if (!tips.length) tips.push(pitchFeedback ? "Melody and beat both on target. Try the next support step when this feels easy." : "Beat on target. Try the next support step when this feels easy.");
  }

  return {
    frames, span, nuclei: nuc, taps, syllables, transitions,
    melody: pitchFeedback ? melody : null, step, beat, together, tempo, heardSyllables, tips, alignment,
  };
}

export function label(v: number | null): string {
  if (v === null) return "Not heard";
  if (v >= 0.85) return "Right on";
  if (v >= 0.6) return "Close";
  return "Getting there";
}
