// Writes a synthesized sung attempt as a WAV, used to feed Chromium's fake microphone in screenshot runs.
import { writeFileSync } from "node:fs";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "../lib/syllables";
import { compose } from "../lib/compose";
import { synthAttempt } from "../lib/synth";

const [text = "Good morning", out = "attempt.wav", lead = "1.0", base = "147", flip = ""] = process.argv.slice(2);
const score = compose(analyzePhrase(text, dictionary as Record<string, string>).syllables, 1);
const a = synthAttempt(score, { base: Number(base) * 0.98, sr: 48000, stretch: 1.12, stepSemis: 2.8, lead: Number(lead), seed: 3, flip: flip ? flip.split(",").map(Number) : [] });
const tail = new Float32Array(48000 * 4);
const x = new Float32Array(a.samples.length + tail.length); x.set(a.samples);
const buf = Buffer.alloc(44 + x.length * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + x.length * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(48000, 24);
buf.writeUInt32LE(96000, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(x.length * 2, 40);
for (let i = 0; i < x.length; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 30000))), 44 + i * 2);
writeFileSync(out, buf);
console.log(out, (x.length / 48000).toFixed(1) + "s", score.notes.map((n) => n.text + (n.high ? "^" : "")).join(" "), "taps", a.taps.map((t) => t.toFixed(2)).join(","));
