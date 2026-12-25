"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { load, save, type State, type SavedAttempt } from "@/lib/store";
import { stepById } from "@/lib/steps";
import type { Note } from "@/lib/compose";
import { Ribbon } from "@/components/Ribbon";
import { nextMove } from "@/lib/next";
import { noteName } from "@/lib/notes";

const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);


export default function Songbook() {
  const [st, setSt] = useState<State | null>(null);
  const [scores, setScores] = useState<Record<string, { notes: Note[]; total: number }>>({});
  useEffect(() => { setSt(load()); }, []);

  const byPhrase = useMemo(() => {
    const m = new Map<string, SavedAttempt[]>();
    for (const a of st?.attempts ?? []) { const k = a.phraseId; m.set(k, [...(m.get(k) ?? []), a]); }
    return m;
  }, [st]);

  // compose each practiced phrase so its ribbon shows the target melody
  useEffect(() => {
    if (!st) return;
    const phrases = st.phrases.filter((p) => byPhrase.has(p.id));
    Promise.all(phrases.map((p) => apiFetch("/api/compose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: p.text, sps: st.settings.sps, high: p.high }) })
      .then((r) => r.json()).then((j) => [p.id, j.score] as const).catch(() => [p.id, null] as const)))
      .then((rows) => setScores(Object.fromEntries(rows.filter((r) => r[1]).map(([id, s]) => [id, { notes: s.notes, total: s.total }]))));
  }, [st, byPhrase]);

  if (!st) return <div className="mx-auto max-w-6xl px-4 py-16 text-muted">Loading…</div>;
  const days = new Set(st.attempts.map((a) => a.at.slice(0, 10))).size;
  const practiced = st.phrases.filter((p) => byPhrase.has(p.id));
  const pace = st.settings.sps <= 0.7 ? "slow" : st.settings.sps >= 1.4 ? "quicker" : "steady";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-semibold sm:text-5xl">{st.name ? `${st.name}'s songbook` : "Songbook"}</h1>
          <p className="hidden print:block">Printed {new Date().toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" })} for the next speech therapy visit. Studio settings: step {stepById(st.settings.step).n} ({stepById(st.settings.step).name.toLowerCase()}), {pace} pace, low note {noteName(st.settings.base)}, melody feedback {st.settings.pitchFeedback ? "on" : "off"}.</p>
          <p className="mt-1 text-muted tabular">{st.attempts.length} attempt{st.attempts.length === 1 ? "" : "s"} · {practiced.length} phrase{practiced.length === 1 ? "" : "s"} · {days} practice day{days === 1 ? "" : "s"}</p>
        </div>
        <div className="no-print flex gap-2">
          <button className="btn btn-ghost" onClick={() => window.print()} disabled={!st.attempts.length}>Print summary for my therapist</button>
          {st.attempts.length > 0 && <button className="btn btn-ghost" onClick={() => { if (confirm("Delete all saved attempts on this device?")) { const n = { ...st, attempts: [] }; save(n); setSt(n); } }}>Clear history</button>}
        </div>
      </div>

      {st.attempts.length === 0 ? (
        <div className="card mt-8 pt-8">
          <p className="text-xl">No songs yet.</p>
          <p className="mt-2 text-muted">Every phrase you practice in the studio is drawn here, with your voice over its melody.</p>
          <Link href="/studio" className="btn btn-primary mt-5">Open the studio</Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {practiced.map((p) => {
              const list = byPhrase.get(p.id)!;
              const best = [...list].sort((a, b) => stepById(b.step).n - stepById(a.step).n || (b.melody ?? 0) + (b.beat ?? 0) - (a.melody ?? 0) - (a.beat ?? 0))[0];
              const sc = scores[p.id];
              const last = list[list.length - 1];
              const move = nextMove({ melody: last.melody, beat: last.beat ?? 0, heardSyllables: 1 }, last.step, { pitchFeedback: st.settings.pitchFeedback, sps: st.settings.sps });
              return (
                <article key={p.id} className="card pt-3">
                  {sc ? <Ribbon notes={sc.notes} total={sc.total} points={best.total ? best.ribbon.map((r) => ({ t: (r.t * sc.total) / best.total, st: r.st })) : best.ribbon} height={330} labelSize={44} title={`Best attempt for ${p.text}`} /> : <div className="h-32" />}
                  <h2 className="px-1 text-2xl font-semibold">{p.text}</h2>
                  <p className="px-1 text-[15px] text-muted tabular">Furthest step {stepById(best.step).n} · {list.length} attempt{list.length === 1 ? "" : "s"} · best melody {pct(best.melody)}, beat {pct(best.beat)}</p>
                  <p className="px-1 pb-1 text-[15px]"><strong>Suggested next:</strong> {move.text}</p>
                </article>
              );
            })}
          </div>
          <section className="card mt-10 overflow-x-auto pt-4" tabIndex={0} aria-label="Practice log">
            <h2 className="text-2xl font-semibold">Practice log</h2>
            <table className="mt-3 w-full min-w-[560px] text-left text-sm tabular">
              <caption className="sr-only">Every saved attempt, newest first</caption>
              <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-3 font-semibold">When</th><th className="pr-3 font-semibold">Phrase</th><th className="pr-3 font-semibold">Step</th><th className="pr-3 font-semibold">Melody</th><th className="pr-3 font-semibold">Low→high</th><th className="pr-3 font-semibold">Beat</th><th className="font-semibold">Together</th></tr></thead>
              <tbody>
                {[...st.attempts].reverse().slice(0, 60).map((a) => (
                  <tr key={a.id} className="border-b border-line/60"><td className="py-1.5 pr-3">{new Date(a.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td className="pr-3">{a.text}</td><td className="pr-3">{stepById(a.step).n} · {stepById(a.step).name}</td><td className="pr-3">{pct(a.melody)}</td><td className="pr-3">{a.stepSemis === null ? "–" : `${a.stepSemis.toFixed(1)} st`}</td><td className="pr-3">{pct(a.beat)}</td><td>{pct(a.together)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted">Melody: share of steps between syllables that went the right way (up, down or level). Low→high: sung distance between low and high notes in semitones; the guide uses 3. Beat: evenness of taps against the melody&apos;s rhythm, at the person&apos;s own speed. Practice data, not a clinical measure.</p>
          </section>
        </>
      )}
    </div>
  );
}
