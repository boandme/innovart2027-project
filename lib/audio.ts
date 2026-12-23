"use client";
// Web Audio guide voice, tap ticks and microphone capture.
import type { Score } from "./compose";
import { hz } from "./compose";

let ctx: AudioContext | null = null;
export function audio(): AudioContext {
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Schedule the guide melody. Returns the context time it starts at. */
export function playGuide(score: Score, base: number, o: { mode: "sing" | "hum"; volume: number; fadeAt?: number; startIn?: number; ticks?: boolean }): number {
  const c = audio();
  const t0 = c.currentTime + (o.startIn ?? 0.15);
  const master = c.createGain();
  master.gain.value = o.volume;
  if (o.fadeAt !== undefined) {
    const tf = t0 + score.total * o.fadeAt;
    master.gain.setValueAtTime(o.volume, tf);
    master.gain.linearRampToValueAtTime(0.0001, tf + 1.2);
  }
  master.connect(c.destination);
  // vowel-like timbre: two detuned saws through formant filters ("ah"), or a soft hum
  const bus = c.createGain();
  if (o.mode === "sing") {
    const f1 = c.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 750; f1.Q.value = 6;
    const f2 = c.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1200; f2.Q.value = 8;
    const body = c.createBiquadFilter(); body.type = "lowpass"; body.frequency.value = 2800;
    const g1 = c.createGain(); g1.gain.value = 1.6; const g2 = c.createGain(); g2.gain.value = 0.9; const g0 = c.createGain(); g0.gain.value = 0.25;
    bus.connect(f1).connect(g1).connect(master);
    bus.connect(f2).connect(g2).connect(master);
    bus.connect(body).connect(g0).connect(master);
  } else {
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 650; lp.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 1.3;
    bus.connect(lp).connect(g).connect(master);
  }
  for (const n of score.notes) {
    const start = t0 + n.start, end = start + n.dur * 0.94;
    const f = hz(base, n.high, score.interval);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(0.22, start + 0.07);
    env.gain.setValueAtTime(0.2, end - 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    env.connect(bus);
    const lfo = c.createOscillator(); lfo.frequency.value = 5.2;
    const lfoG = c.createGain(); lfoG.gain.value = f * 0.006;
    lfo.connect(lfoG);
    const types: OscillatorType[] = o.mode === "sing" ? ["sawtooth", "sawtooth"] : ["triangle", "sine"];
    types.forEach((type, k) => {
      const osc = c.createOscillator(); osc.type = type;
      osc.frequency.setValueAtTime(f * (k ? 1.004 : 1), start);
      lfoG.connect(osc.frequency);
      osc.connect(env); osc.start(start); osc.stop(end + 0.05);
    });
    lfo.start(start); lfo.stop(end + 0.05);
    if (o.ticks) tick(start, 0.12 * o.volume);
  }
  return t0;
}

export function tick(at?: number, vol = 0.12) {
  const c = audio();
  const t = at ?? c.currentTime;
  const o = c.createOscillator(); o.type = "sine"; o.frequency.value = 1400;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.06);
}

export function speak(text: string): Promise<void> {
  return new Promise((res) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.85; u.onend = () => res(); u.onerror = () => res();
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    setTimeout(res, 8000);
  });
}

export type Recorder = { stop: () => { samples: Float32Array; sr: number }; t0: number; level: () => number; latest: () => Float32Array | null; sr: number; close: () => void };

export async function getMic(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } });
}

/** Record raw samples from a mic stream. t0 is the context time recording began. */
export function record(stream: MediaStream): Recorder {
  const c = audio();
  const src = c.createMediaStreamSource(stream);
  const proc = c.createScriptProcessor(2048, 1, 1);
  const chunks: Float32Array[] = [];
  let last = 0;
  proc.onaudioprocess = (e) => {
    const d = e.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(d));
    let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * d[i];
    last = Math.sqrt(s / (d.length / 4));
  };
  const mute = c.createGain(); mute.gain.value = 0;
  src.connect(proc); proc.connect(mute).connect(c.destination);
  const t0 = c.currentTime;
  const close = () => { try { src.disconnect(); proc.disconnect(); } catch { /* already closed */ } };
  return {
    t0,
    sr: c.sampleRate,
    level: () => last,
    latest: () => (chunks.length ? chunks[chunks.length - 1] : null),
    close,
    stop: () => {
      close();
      const n = chunks.reduce((a, b) => a + b.length, 0);
      const out = new Float32Array(n);
      let o = 0; for (const ch of chunks) { out.set(ch, o); o += ch.length; }
      return { samples: out, sr: c.sampleRate };
    },
  };
}
