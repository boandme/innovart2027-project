// Map an attempt onto the score's timeline so the sung trace can be drawn over the target notes.
import type { Score } from "./compose";
import type { Attempt } from "./score";

export type RibbonPoint = { t: number; st: number | null };

export function ribbonPoints(a: Attempt, score: Score, maxPoints = 400): RibbonPoint[] {
  if (!a.span) return [];
  const [s0, s1] = a.span;
  const knotsX: number[] = [s0], knotsY: number[] = [0];
  if (a.alignment === "nuclei" && a.nuclei.length === score.notes.length) {
    a.nuclei.forEach((t, k) => {
      const n = score.notes[k];
      const y = n.start + Math.min(0.3, n.dur * 0.3);
      if (t > knotsX[knotsX.length - 1] && y > knotsY[knotsY.length - 1]) { knotsX.push(t); knotsY.push(y); }
    });
  }
  if (s1 > knotsX[knotsX.length - 1]) { knotsX.push(s1); knotsY.push(score.total); }
  const map = (t: number) => {
    if (t <= knotsX[0]) return knotsY[0] - (knotsX[0] - t);
    for (let k = 1; k < knotsX.length; k++) {
      if (t <= knotsX[k]) {
        const u = (t - knotsX[k - 1]) / (knotsX[k] - knotsX[k - 1]);
        return knotsY[k - 1] + u * (knotsY[k] - knotsY[k - 1]);
      }
    }
    return score.total + (t - knotsX[knotsX.length - 1]);
  };
  const inSpan = a.frames.filter((f) => f.t >= s0 - 0.05 && f.t <= s1 + 0.05);
  const step = Math.max(1, Math.ceil(inSpan.length / maxPoints));
  const pts: RibbonPoint[] = [];
  for (let i = 0; i < inSpan.length; i += step) {
    const f = inSpan[i];
    pts.push({ t: +map(f.t).toFixed(3), st: f.st === null ? null : +f.st.toFixed(2) });
  }
  return pts;
}

export function mapTaps(a: Attempt, score: Score): number[] {
  if (!a.span) return [];
  const [s0, s1] = a.span;
  const k = score.total / Math.max(0.1, s1 - s0);
  return a.taps.map((t) => (t - s0) * k);
}

// Largest label size (in viewBox units, at most `wanted`) at which each syllable label, centred under its note,
// stays clear of its neighbours and of the ends. Widths are estimated for Lexend: about 0.64 em a character, 0.7 bold.
export function fitLabelSize(
  notes: { text: string; start: number; dur: number; high?: boolean }[],
  total: number, wanted: number, width = 1000, padX = 18, min = 16,
): number {
  if (!notes.length) return wanted;
  const x = (t: number) => padX + (Math.max(-0.3, Math.min(total + 0.3, t)) / Math.max(0.1, total)) * (width - 2 * padX);
  const half = (n: { text: string; high?: boolean }) => (n.text.length * (n.high ? 0.7 : 0.64)) / 2; // half-width per unit of font size
  const centre = notes.map((n) => (x(n.start) + x(n.start + n.dur)) / 2);
  let fs = wanted;
  for (let k = 0; k + 1 < notes.length; k++) {
    const room = centre[k + 1] - centre[k];
    fs = Math.min(fs, room / (half(notes[k]) + half(notes[k + 1]) + 0.35));
  }
  fs = Math.min(fs, centre[0] / half(notes[0]), (width - centre[notes.length - 1]) / half(notes[notes.length - 1]));
  return Math.max(min, Math.floor(fs));
}
