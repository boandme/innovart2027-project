// Debug helper: run the attempt analysis on a 16-bit mono WAV.
import { readFileSync } from "node:fs";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "../lib/syllables";
import { compose } from "../lib/compose";
import { scoreAttempt } from "../lib/score";
const [file, text, base = "147"] = process.argv.slice(2);
const b = readFileSync(file);
const sr = b.readUInt32LE(24);
const n = (b.length - 44) / 2;
const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = b.readInt16LE(44 + i * 2) / 32768;
const score = compose(analyzePhrase(text, dictionary as Record<string, string>).syllables, 1);
const r = scoreAttempt(x, sr, score, Number(base), []);
console.log({ sr, span: r.span, nuclei: r.nuclei.map((t) => +t.toFixed(2)), syl: r.syllables.map((s) => s.st?.toFixed(1)), melody: r.melody, step: r.step, tips: r.tips });
