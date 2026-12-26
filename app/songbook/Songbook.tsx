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
import { decodeLog, encodeLog, type SharedLog } from "@/lib/sharelog";
import { exampleBook } from "@/lib/examplebook";

const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);


export default function Songbook() {
  const [st, setSt] = useState<State | null>(null);
  const [scores, setScores] = useState<Record<string, { notes: Note[]; total: number }>>({});
  const [shared, setShared] = useState<SharedLog | "bad" | null>(null);
  const [linkNote, setLinkNote] = useState("");
  const [example, setExample] = useState<State | "making" | null>(null); // made-up practice shown in memory, never saved
  useEffect(() => {
    setSt(load());
    const code = new URLSearchParams(window.location.search).get("log");
    if (code) setShared(decodeLog(code) ?? "bad");
  }, []);
  const copyLink = async () => {
    if (!st) return;
    const url = `${window.location.origin}${window.location.pathname}?log=${encodeLog(st.attempts, st.settings, st.name, new Date())}`;
    try { await navigator.clipboard.writeText(url); setLinkNote("Link copied. Paste it into an email or message to your therapist. The log is inside the link itself; nothing is stored on a server."); }
    catch { setLinkNote(`Copy this link for your therapist: ${url}`); }
  };

  const view = example && example !== "making" ? example : st;
  const showExample = async () => {
    if (!st) return;
    setExample("making");
    const composeOne = (p: { text: string; high?: number[] }) => apiFetch("/api/compose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: p.text, sps: st.settings.sps, high: p.high }) })
      .then((r) => r.json()).then((j) => j.score ?? null).catch(() => null);
    // let the button show its busy state before the synthesis runs
    await new Promise((r) => setTimeout(r, 30));
    setExample(await exampleBook(st, composeOne));
  };
  const byPhrase = useMemo(() => {
    const m = new Map<string, SavedAttempt[]>();
    for (const a of view?.attempts ?? []) { const k = a.phraseId; m.set(k, [...(m.get(k) ?? []), a]); }
    return m;
  }, [view]);

  // compose each practiced phrase so its ribbon shows the target melody
  useEffect(() => {
    if (!view) return;
    const phrases = view.phrases.filter((p) => byPhrase.has(p.id));
    Promise.all(phrases.map((p) => apiFetch("/api/compose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: p.text, sps: view.settings.sps, high: p.high }) })
      .then((r) => r.json()).then((j) => [p.id, j.score] as const).catch(() => [p.id, null] as const)))
      .then((rows) => setScores(Object.fromEntries(rows.filter((r) => r[1]).map(([id, s]) => [id, { notes: s.notes, total: s.total }]))));
  }, [view, byPhrase]);

  if (!st || !view) return <div className="mx-auto max-w-6xl px-4 py-16 text-muted">Loading…</div>;
  if (shared) return <SharedView log={shared} />;
  const isExample = view !== st;
  const days = new Set(view.attempts.map((a) => a.at.slice(0, 10))).size;
  const practiced = view.phrases.filter((p) => byPhrase.has(p.id));
  const pace = view.settings.sps <= 0.7 ? "slow" : view.settings.sps >= 1.4 ? "quicker" : "steady";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-semibold sm:text-5xl">{view.name ? `${view.name}'s songbook` : "Songbook"}</h1>
          <p className="hidden print:block">Printed {new Date().toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" })} for the next speech therapy visit. Studio settings: step {stepById(view.settings.step).n} ({stepById(view.settings.step).name.toLowerCase()}), {pace} pace, low note {noteName(view.settings.base)}, melody feedback {view.settings.pitchFeedback ? "on" : "off"}.</p>
          <p className="mt-1 text-muted tabular">{view.attempts.length} attempt{view.attempts.length === 1 ? "" : "s"} · {practiced.length} phrase{practiced.length === 1 ? "" : "s"} · {days} practice day{days === 1 ? "" : "s"}</p>
        </div>
        <div className={`no-print flex gap-2 ${isExample ? "hidden" : ""}`}>
          <button className="btn btn-ghost" onClick={() => window.print()} disabled={!view.attempts.length}>Print summary for my therapist</button>
          <button className="btn btn-ghost" onClick={() => void copyLink()} disabled={!view.attempts.some((a) => !a.example)}>Copy a link for my therapist</button>
          {view.attempts.length > 0 && <button className="btn btn-ghost" onClick={() => { if (confirm("Delete all saved attempts on this device?")) { const n = { ...st, attempts: [] }; save(n); setSt(n); } }}>Clear history</button>}
        </div>
      </div>

      {linkNote && <p role="status" className="no-print mt-3 break-all text-[15px]">{linkNote}</p>}
      {isExample && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y-2 border-ink py-3" role="status">
          <p className="max-w-3xl">An example: three days of made-up practice, sung by a synthesized voice and scored by the same analysis as your own attempts. It is not saved and never goes into a link.</p>
          <button className="btn btn-ghost" onClick={() => setExample(null)}>Back to my songbook</button>
        </div>
      )}
      {view.attempts.length === 0 ? (
        <div className="card mt-8 pt-8">
          <p className="text-xl">No songs yet.</p>
          <p className="mt-2 text-muted">Every phrase you practice in the studio is drawn here, with your voice over its melody.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/studio" className="btn btn-primary">Open the studio</Link>
            <button className="btn btn-ghost" onClick={() => void showExample()} disabled={example === "making"}>{example === "making" ? "Making the example…" : "See an example songbook"}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {practiced.map((p) => {
              const list = byPhrase.get(p.id)!;
              const best = [...list].sort((a, b) => stepById(b.step).n - stepById(a.step).n || (b.melody ?? 0) + (b.beat ?? 0) - (a.melody ?? 0) - (a.beat ?? 0))[0];
              const sc = scores[p.id];
              const last = list[list.length - 1];
              const move = nextMove({ melody: last.melody, beat: last.beat ?? 0, heardSyllables: 1 }, last.step, { pitchFeedback: view.settings.pitchFeedback, sps: view.settings.sps });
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
            <LogList rows={[...view.attempts].reverse().slice(0, 60).map((a) => ({ key: a.id, when: new Date(a.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), text: a.text, step: a.step, melody: a.melody, semis: a.stepSemis, beat: a.beat, together: a.together }))} />
            <table className="mt-3 hidden w-full min-w-[560px] text-left text-sm tabular sm:table print:table">
              <caption className="sr-only">Every saved attempt, newest first</caption>
              <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-3 font-semibold">When</th><th className="pr-3 font-semibold">Phrase</th><th className="pr-3 font-semibold">Step</th><th className="pr-3 font-semibold">Melody</th><th className="pr-3 font-semibold">Low→high</th><th className="pr-3 font-semibold">Beat</th><th className="font-semibold">Together</th></tr></thead>
              <tbody>
                {[...view.attempts].reverse().slice(0, 60).map((a) => (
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

/** What the therapist sees when they open the link: the shared log only, nothing from their own browser. */
function SharedView({ log }: { log: SharedLog | "bad" }) {
  if (log === "bad") return <div className="mx-auto max-w-6xl px-4 py-16"><h1 className="text-3xl font-semibold">That practice log link could not be read.</h1><p className="mt-2 text-muted">Ask for the link to be copied again from the songbook.</p></div>;
  const phrases = [...new Set(log.rows.map((r) => r.text))];
  const days = new Set(log.rows.map((r) => r.at.slice(0, 10))).size;
  const when = (iso: string) => new Date(iso + (iso.length === 16 ? ":00Z" : "")).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-4xl font-semibold sm:text-5xl">{log.name ? `${log.name}'s practice log` : "Shared practice log"}</h1>
      <p className="mt-1 text-muted tabular">Sent {log.made ? new Date(log.made + "T12:00:00Z").toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" }) : "recently"} · {log.rows.length} attempt{log.rows.length === 1 ? "" : "s"} · {phrases.length} phrase{phrases.length === 1 ? "" : "s"} · {days} practice day{days === 1 ? "" : "s"} · {log.pace <= 0.7 ? "slow" : log.pace >= 1.4 ? "quicker" : "steady"} pace · melody feedback {log.pitchFeedback ? "on" : "off"}</p>
      <p className="mt-2 max-w-3xl text-[15px] text-muted">This page shows only what is inside the link: summary numbers for each attempt, no recordings. It is not saved in this browser.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {phrases.map((t) => {
          const list = log.rows.filter((r) => r.text === t);
          const furthest = Math.max(...list.map((r) => stepById(r.step).n));
          const best = (k: "melody" | "beat") => { const v = list.map((r) => r[k]).filter((x): x is number => x !== null); return v.length ? Math.max(...v) : null; };
          return (
            <article key={t} className="card pt-3">
              <h2 className="text-2xl font-semibold">{t}</h2>
              <p className="text-[15px] text-muted tabular">Furthest step {furthest} · {list.length} attempt{list.length === 1 ? "" : "s"} · best melody {pct(best("melody"))}, beat {pct(best("beat"))}</p>
            </article>
          );
        })}
      </div>
      <section className="card mt-8 overflow-x-auto pt-4" tabIndex={0} aria-label="Shared practice log">
        <h2 className="text-2xl font-semibold">Practice log</h2>
        <LogList rows={[...log.rows].reverse().map((r, i) => ({ key: String(i), when: when(r.at), text: r.text, step: r.step, melody: r.melody, semis: r.semis, beat: r.beat, together: r.together }))} />
        <table className="mt-3 hidden w-full min-w-[560px] text-left text-sm tabular sm:table print:table">
          <caption className="sr-only">Every shared attempt, newest first</caption>
          <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-3 font-semibold">When</th><th className="pr-3 font-semibold">Phrase</th><th className="pr-3 font-semibold">Step</th><th className="pr-3 font-semibold">Melody</th><th className="pr-3 font-semibold">Low→high</th><th className="pr-3 font-semibold">Beat</th><th className="font-semibold">Together</th></tr></thead>
          <tbody>
            {[...log.rows].reverse().map((r, i) => (
              <tr key={i} className="border-b border-line/60"><td className="py-1.5 pr-3">{when(r.at)}</td><td className="pr-3">{r.text}</td><td className="pr-3">{stepById(r.step).n} · {stepById(r.step).name}</td><td className="pr-3">{pct(r.melody)}</td><td className="pr-3">{r.semis === null ? "–" : `${r.semis.toFixed(1)} st`}</td><td className="pr-3">{pct(r.beat)}</td><td>{pct(r.together)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Melody: share of steps between syllables that went the right way. Low→high: sung distance between low and high notes in semitones; the guide uses 3. Beat: evenness of taps. Practice data, not a clinical measure.</p>
      </section>
    </div>
  );
}

/** The practice log on a phone: one block per attempt, so the scores are never off-screen. */
function LogList({ rows }: { rows: { key: string; when: string; text: string; step: Parameters<typeof stepById>[0]; melody: number | null; semis: number | null; beat: number | null; together: number | null }[] }) {
  return (
    <ul className="mt-3 border-t border-line text-[15px] tabular sm:hidden print:hidden">
      {rows.map((r) => (
        <li key={r.key} className="border-b border-line/60 py-2">
          <p><span className="font-semibold">{r.text}</span> <span className="text-muted">· {r.when}</span></p>
          <p className="text-muted">Step {stepById(r.step).n}, {stepById(r.step).name.toLowerCase()}</p>
          <p>Melody {pct(r.melody)} · low→high {r.semis === null ? "–" : `${r.semis.toFixed(1)} st`} · beat {pct(r.beat)} · together {pct(r.together)}</p>
        </li>
      ))}
    </ul>
  );
}
