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
