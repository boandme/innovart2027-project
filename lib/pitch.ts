// YIN fundamental-frequency estimator (de Cheveigné & Kawahara, 2002) and a frame tracker.
// Runs entirely in the browser on the recorded attempt; audio never leaves the device.

export type Frame = { t: number; f0: number | null; conf: number; db: number };

/** Box-filter + decimate to roughly 16 kHz to keep YIN fast. */
export function downsample(x: Float32Array, sr: number, target = 16000): { y: Float32Array; sr: number } {
  const k = Math.max(1, Math.floor(sr / target));
  if (k === 1) return { y: x, sr };
  const y = new Float32Array(Math.floor(x.length / k));
  for (let i = 0; i < y.length; i++) {
    let s = 0;
    for (let j = 0; j < k; j++) s += x[i * k + j];
    y[i] = s / k;
  }
  return { y, sr: sr / k };
}

/** YIN on one frame. Returns f0 in Hz (or null) and aperiodicity (lower = more periodic). */
export function yin(frame: Float32Array, sr: number, fmin = 65, fmax = 600, threshold = 0.15): { f0: number | null; ap: number } {
  const tauMin = Math.max(2, Math.floor(sr / fmax));
  const tauMax = Math.min(Math.floor(sr / fmin), Math.floor(frame.length / 2));
  const W = frame.length - tauMax;
  if (W <= 0) return { f0: null, ap: 1 };
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) { const v = frame[j] - frame[j + tau]; s += v * v; }
    d[tau] = s;
  }
  const c = new Float32Array(tauMax + 1);
  c[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; c[tau] = run > 0 ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (c[t] < threshold) {
      while (t + 1 <= tauMax && c[t + 1] < c[t]) t++;
      tau = t; break;
    }
  }
  if (tau < 0) {
    let best = tauMin;
    for (let t = tauMin; t <= tauMax; t++) if (c[t] < c[best]) best = t;
    if (c[best] > 0.35) return { f0: null, ap: c[best] };
    tau = best;
  }
  // parabolic interpolation around the minimum
  let better = tau;
  if (tau > 1 && tau < tauMax) {
    const a = c[tau - 1], b = c[tau], g = c[tau + 1];
    const den = a + g - 2 * b;
    if (den !== 0) better = tau + (a - g) / (2 * den);
  }
  return { f0: sr / better, ap: c[tau] };
}

/** Track f0 and level every `hop` seconds. */
export function track(x: Float32Array, srIn: number, hop = 0.01, win = 0.04): Frame[] {
  const { y, sr } = downsample(x, srIn);
  const H = Math.round(hop * sr), N = Math.round(win * sr);
  const frames: Frame[] = [];
  for (let s = 0; s + N <= y.length; s += H) {
    const fr = y.subarray(s, s + N);
    let e = 0;
    for (let i = 0; i < N; i++) e += fr[i] * fr[i];
    const rms = Math.sqrt(e / N);
    const db = 20 * Math.log10(rms + 1e-9);
    let f0: number | null = null, conf = 0;
    if (db > -55) {
      const r = yin(fr, sr);
      f0 = r.f0; conf = 1 - r.ap;
    }
    frames.push({ t: (s + N / 2) / sr, f0, conf, db });
  }
  return frames;
}

/** Mark frames as voiced: periodic, and loud relative to the attempt's own noise floor. */
export function voicedMask(frames: Frame[]): boolean[] {
  if (!frames.length) return [];
  const dbs = frames.map((f) => f.db).sort((a, b) => a - b);
  const floor = dbs[Math.floor(dbs.length * 0.1)];
  const peak = dbs[Math.floor(dbs.length * 0.98)];
  const gate = Math.max(floor + 10, peak - 30, -50);
  return frames.map((f) => f.f0 !== null && f.conf > 0.65 && f.db >= gate);
}

export function median(a: number[]): number {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
