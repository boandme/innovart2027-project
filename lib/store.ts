"use client";
// Practice data lives in this browser only (localStorage).
import type { StepId } from "./steps";

export type Phrase = { id: string; text: string; question?: string; high?: number[] };
export type SavedAttempt = {
  id: string; phraseId: string; text: string; at: string; step: StepId;
  melody: number | null; beat: number | null; together: number | null; stepSemis: number | null;
  ribbon: { t: number; st: number | null }[]; total: number; example?: boolean;
};
export type Settings = { base: number; sps: number; step: StepId; pitchFeedback: boolean; guideVolume: number };
export type State = { v: 1; name?: string; phrases: Phrase[]; settings: Settings; attempts: SavedAttempt[] };

export const DEFAULT_PHRASES: Phrase[] = [
  { id: "p1", text: "Good morning", question: "What do you say when you wake up?" },
  { id: "p2", text: "I want coffee", question: "What would you like to drink?" },
  { id: "p3", text: "Thank you", question: "What do you say when someone helps you?" },
  { id: "p4", text: "I love you", question: "What do you tell the people you care about?" },
  { id: "p5", text: "I need help", question: "What do you say if something is wrong?" },
  { id: "p6", text: "Call my daughter", question: "Who should I phone for you?" },
  { id: "p7", text: "Water, please", question: "What would you like with your pills?" },
  { id: "p8", text: "How are you today?", question: "What do you ask a friend when they visit?" },
];
export const DEFAULT_SETTINGS: Settings = { base: 147, sps: 1, step: "unison", pitchFeedback: true, guideVolume: 0.8 };
const KEY = "intone.v1";

export function load(): State {
  if (typeof window === "undefined") return { v: 1, phrases: DEFAULT_PHRASES, settings: DEFAULT_SETTINGS, attempts: [] };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
    if (s && s.v === 1) return { ...s, settings: { ...DEFAULT_SETTINGS, ...s.settings }, phrases: s.phrases?.length ? s.phrases : DEFAULT_PHRASES, attempts: s.attempts ?? [] };
  } catch { /* fall through */ }
  return { v: 1, phrases: DEFAULT_PHRASES, settings: DEFAULT_SETTINGS, attempts: [] };
}
export function save(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...s, attempts: s.attempts.slice(-300) })); } catch { /* storage full or blocked */ }
}
export const uid = () => Math.random().toString(36).slice(2, 10);

// Share links carry a plan (phrases + settings) in the URL; nothing is stored on a server.
export type Plan = { name?: string; phrases: Phrase[]; settings: Partial<Settings> };
export function encodePlan(p: Plan): string {
  const json = JSON.stringify(p);
  const b = btoa(unescape(encodeURIComponent(json)));
  return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const STEP_IDS: StepId[] = ["hum", "unison", "fade", "repeat", "delayed", "answer"];
const clamp = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined);
/** A link can carry anything, so only known settings in safe ranges are taken from it (a huge guide volume could hurt). */
export function cleanSettings(x: unknown): Partial<Settings> {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const out: Partial<Settings> = {};
  const base = clamp(o.base, 60, 400); if (base !== undefined) out.base = base;
  const sps = clamp(o.sps, 0.5, 2); if (sps !== undefined) out.sps = sps;
  const vol = clamp(o.guideVolume, 0.1, 1); if (vol !== undefined) out.guideVolume = vol;
  if (typeof o.step === "string" && (STEP_IDS as string[]).includes(o.step)) out.step = o.step as StepId;
  if (typeof o.pitchFeedback === "boolean") out.pitchFeedback = o.pitchFeedback;
  return out;
}
export function decodePlan(s: string): Plan | null {
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    const p = JSON.parse(decodeURIComponent(escape(atob(b)))) as Plan;
    if (!Array.isArray(p.phrases)) return null;
    p.phrases = p.phrases.filter((x) => x && typeof x.text === "string" && x.text.trim()).slice(0, 30).map((x, i) => ({
      id: typeof x.id === "string" && x.id ? x.id.slice(0, 40) : `s${i}`,
      text: x.text.slice(0, 120),
      question: typeof x.question === "string" ? x.question.slice(0, 160) : undefined,
      high: Array.isArray(x.high) ? x.high.filter((n) => Number.isInteger(n) && n >= 0 && n < 64) : undefined,
    }));
    if (!p.phrases.length) return null;
    p.settings = cleanSettings(p.settings);
    p.name = typeof p.name === "string" ? p.name.slice(0, 60) : undefined;
    return p;
  } catch { return null; }
}

/** Puts a removed phrase back where it was in the list (once: a phrase already in the list is left alone). */
export function restorePhrase(list: Phrase[], phrase: Phrase, index: number): Phrase[] {
  if (list.some((p) => p.id === phrase.id)) return list;
  const at = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), phrase, ...list.slice(at)];
}
