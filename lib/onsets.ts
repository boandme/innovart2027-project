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

/** Running median, to remove short dropouts (buffer glitches, clicks) from the level curve. */
export function medianFilter(a: number[], k: number): number[] {
  return a.map((_, i) => {
    const w = a.slice(Math.max(0, i - k), Math.min(a.length, i + k + 1)).sort((x, y) => x - y);
    return w[w.length >> 1];
  });
}

/** Fill unvoiced gaps shorter than `maxGap` frames that sit between voiced frames. */
export function fillGaps(v: boolean[], maxGap: number): boolean[] {
  const out = v.slice();
  let i = 0;
  while (i < out.length) {
    if (!out[i]) {
      let j = i;
      while (j < out.length && !out[j]) j++;
      if (i > 0 && j < out.length && j - i <= maxGap) for (let k = i; k < j; k++) out[k] = true;
      i = j;
    } else i++;
  }
  return out;
}

export type Nucleus = { t: number; db: number; dip: number };

/** Times (s) of syllable nuclei. `minDip` is the dB drop required between two nuclei. */
export function nuclei(frames: Frame[], voiced: boolean[], minDip = 2.5, minGap = 0.12): number[] {
  return nucleiDetailed(frames, voiced, minDip, minGap).map((n) => n.t);
}

/**
 * If more nuclei were found than the phrase has syllables, merge the ones separated by the
 * shallowest dips (under `maxDip` dB): a long held note can wobble in level without being two syllables.
 */
export function mergeExtra(nuc: Nucleus[], want: number, maxDip = 6): Nucleus[] {
  const out = nuc.map((n) => ({ ...n }));
  while (out.length > want) {
    let k = -1, lo = maxDip;
    for (let i = 1; i < out.length; i++) if (out[i].dip < lo) { lo = out[i].dip; k = i; }
    if (k < 0) break;
    const [a, b] = [out[k - 1], out[k]];
    const keep = a.db >= b.db ? { ...a } : { ...b, dip: a.dip };
    out.splice(k - 1, 2, keep);
  }
  return out;
}

export function nucleiDetailed(frames: Frame[], voicedIn: boolean[], minDip = 2.5, minGap = 0.12): Nucleus[] {
  if (frames.length < 3) return [];
  const voiced = fillGaps(voicedIn, 6);
  const db = smooth(medianFilter(frames.map((f) => f.db), 4), 2);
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
  const dips: number[] = [];
  for (const i of cands) {
    if (!keep.length) { keep.push(i); dips.push(Infinity); continue; }
    const p = keep[keep.length - 1];
    let lo = Infinity;
    for (let j = p; j <= i; j++) lo = Math.min(lo, db[j]);
    const dip = Math.min(db[p], db[i]) - lo;
    const unvoicedGap = voiced.slice(p, i + 1).some((v) => !v);
    if ((dip >= minDip || unvoicedGap) && frames[i].t - frames[p].t >= minGap) { keep.push(i); dips.push(unvoicedGap ? Math.max(dip, 20) : dip); }
    else if (db[i] > db[p]) keep[keep.length - 1] = i;
  }
  return keep.map((i, k) => ({ t: frames[i].t, db: db[i], dip: dips[k] }));
}
