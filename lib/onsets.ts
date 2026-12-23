// Syllable nuclei from the level envelope: peaks in smoothed level, separated by a dip,
// inside voiced speech (after de Jong & Wempe's intensity-peak approach to counting syllables).
import type { Frame } from "./pitch";

export function smooth(a: number[], k: number): number[] {
  const out = new Array(a.length).fill(0);
  for (let i = 0; i < a.length; i++) {
    let s = 0, n = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(a.length - 1, i + k); j++) { s += a[j]; n++; }
    out[i] = s / n;
  }
  return out;
}

/** Times (s) of syllable nuclei. `minDip` is the dB drop required between two nuclei. */
export function nuclei(frames: Frame[], voiced: boolean[], minDip = 2.5, minGap = 0.12): number[] {
  if (frames.length < 3) return [];
  const db = smooth(frames.map((f) => f.db), 3);
  const sorted = [...db].sort((a, b) => a - b);
  const peak = sorted[Math.floor(sorted.length * 0.99)];
  const gate = peak - 22;
  const cands: number[] = [];
  for (let i = 1; i < db.length - 1; i++) {
    if (db[i] >= db[i - 1] && db[i] > db[i + 1] && db[i] >= gate) {
      // voiced near the peak
      let v = false;
      for (let j = Math.max(0, i - 3); j <= Math.min(db.length - 1, i + 3); j++) if (voiced[j]) v = true;
      if (v) cands.push(i);
    }
  }
  const keep: number[] = [];
  for (const i of cands) {
    if (!keep.length) { keep.push(i); continue; }
    const p = keep[keep.length - 1];
    let lo = Infinity;
    for (let j = p; j <= i; j++) lo = Math.min(lo, db[j]);
    const dip = Math.min(db[p], db[i]) - lo;
    const unvoicedGap = voiced.slice(p, i + 1).some((v) => !v);
    if ((dip >= minDip || unvoicedGap) && frames[i].t - frames[p].t >= minGap) keep.push(i);
    else if (db[i] > db[p]) keep[keep.length - 1] = i;
  }
  return keep.map((i) => frames[i].t);
}
