// Deterministic "sung attempt" synthesizer: a harmonic voice-like tone that follows a melody,
// with syllable dips, vibrato and jitter. Used by tests and by the no-microphone example.
import type { Score } from "./compose";
import { hz } from "./compose";

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export type SynthOptions = {
  base: number; sr?: number; stretch?: number; lead?: number; flip?: number[]; flat?: boolean;
  octave?: number; noise?: number; seed?: number; stepSemis?: number;
};

export function synthAttempt(score: Score, o: SynthOptions): { samples: Float32Array; sr: number; taps: number[] } {
  const sr = o.sr ?? 16000, stretch = o.stretch ?? 1.1, lead = o.lead ?? 0.4;
  const R = rng(o.seed ?? 7);
  const total = lead + score.total * stretch + 0.5;
  const x = new Float32Array(Math.ceil(total * sr));
  const flips = new Set(o.flip ?? []);
  let phase = 0;
  const taps: number[] = [];
  for (const n of score.notes) {
    const t0 = lead + n.start * stretch, d = n.dur * stretch * 0.92;
    taps.push(t0 + (R() - 0.5) * 0.06);
    let high = n.high;
    if (flips.has(n.i)) high = !high;
    const semis = o.flat ? 0 : (high ? (o.stepSemis ?? 3) : 0);
    const f = o.base * Math.pow(2, semis / 12) * Math.pow(2, o.octave ?? 0);
    void hz;
    const i0 = Math.floor(t0 * sr), i1 = Math.floor((t0 + d) * sr);
    for (let i = i0; i < i1 && i < x.length; i++) {
      const tt = (i - i0) / sr, u = (i - i0) / (i1 - i0);
      const env = Math.min(1, u / 0.1) * (1 - 0.45 * u) * Math.min(1, (1 - u) / 0.12);
      const fi = f * (1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * tt)) * (1 + 0.002 * (R() - 0.5));
      phase += (2 * Math.PI * fi) / sr;
      const v = Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase) + 0.15 * Math.sin(4 * phase);
      x[i] += 0.25 * env * v;
    }
  }
  const nz = o.noise ?? 0.003;
  for (let i = 0; i < x.length; i++) x[i] += nz * (R() * 2 - 1);
  return { samples: x, sr, taps };
}
