// A practice log a family can send to the speech-language pathologist as a link: the log travels inside the link,
// nothing is stored on a server. Only the summary numbers go in (no audio, no pitch traces).
import type { SavedAttempt, Settings } from "./store";
import type { StepId } from "./steps";

const STEPS: StepId[] = ["hum", "unison", "fade", "repeat", "delayed", "answer"];
export type SharedRow = { at: string; text: string; step: StepId; melody: number | null; beat: number | null; together: number | null; semis: number | null };
export type SharedLog = { name?: string; made: string; pace: number; pitchFeedback: boolean; rows: SharedRow[] };

const p = (v: number | null) => (v === null ? -1 : Math.round(v * 100));
const back = (v: unknown) => (typeof v === "number" && v >= 0 && v <= 100 ? v / 100 : null);
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

/** The most recent `max` attempts (real ones only, not the built-in examples), newest last. */
/** The sender's own calendar date, YYYY-MM-DD (not the UTC date, which is tomorrow on an evening in the Americas). */
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function encodeLog(attempts: SavedAttempt[], settings: Settings, name: string | undefined, now: Date, max = 40): string {
  const rows = attempts.filter((a) => !a.example).slice(-max).map((a) => [a.at.slice(0, 16), a.text.slice(0, 120), STEPS.indexOf(a.step), p(a.melody), p(a.beat), p(a.together), a.stepSemis === null ? -1 : Math.round(a.stepSemis * 10)]);
  return b64(JSON.stringify({ v: 1, n: name?.slice(0, 60), d: localDay(now), s: settings.sps, f: settings.pitchFeedback, r: rows }));
}

export function decodeLog(code: string): SharedLog | null {
  try {
    const o = JSON.parse(unb64(code));
    if (!o || o.v !== 1 || !Array.isArray(o.r)) return null;
    const rows: SharedRow[] = o.r.slice(0, 200).filter((r: unknown) => Array.isArray(r) && typeof r[0] === "string" && typeof r[1] === "string").map((r: unknown[]) => ({
      at: String(r[0]).slice(0, 16), text: String(r[1]).slice(0, 120), step: STEPS[Number(r[2])] ?? "unison",
      melody: back(r[3]), beat: back(r[4]), together: back(r[5]), semis: typeof r[6] === "number" && r[6] >= 0 && r[6] < 240 ? r[6] / 10 : null,
    }));
    return { name: typeof o.n === "string" ? o.n.slice(0, 60) : undefined, made: typeof o.d === "string" ? o.d.slice(0, 10) : "", pace: typeof o.s === "number" ? o.s : 1, pitchFeedback: o.f !== false, rows };
  } catch { return null; }
}
