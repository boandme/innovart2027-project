"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { Score } from "@/lib/compose";
import { load, type State } from "@/lib/store";
import { VOICE_PRESETS, noteName } from "@/lib/notes";
import { sheetFor } from "@/lib/sheet";
import { Staff } from "@/components/Staff";

const PACES = [{ label: "Slow", sps: 0.7 }, { label: "Steady", sps: 1 }, { label: "Quicker", sps: 1.4 }];

export default function PhraseSheet() {
  const [st, setSt] = useState<State | null>(null);
  const [base, setBase] = useState(147);
  const [sps, setSps] = useState(1);
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [scores, setScores] = useState<Record<string, Score | string>>({});

  useEffect(() => {
    const s = load();
    setSt(s);
    setBase(s.settings.base);
    setSps(s.settings.sps);
    setChosen(Object.fromEntries(s.phrases.slice(0, 4).map((p) => [p.id, true])));
  }, []);

  useEffect(() => {
    if (!st) return;
    let alive = true;
    for (const p of st.phrases) {
      apiFetch("/api/compose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: p.text, sps, high: p.high }) })
        .then(async (r) => { const j = await r.json(); if (alive) setScores((x) => ({ ...x, [p.id]: r.ok ? (j.score as Score) : (j.error ?? "Could not write this phrase.") })); })
        .catch(() => alive && setScores((x) => ({ ...x, [p.id]: "Could not reach the composer." })));
    }
    return () => { alive = false; };
  }, [st, sps]);

  if (!st) return <div className="mx-auto max-w-6xl px-4 py-10">Loading your phrases…</div>;
  const voices = VOICE_PRESETS.some((v) => v.base === st.settings.base) ? VOICE_PRESETS : [{ label: "Your note from the studio", base: st.settings.base }, ...VOICE_PRESETS];
  const picked = st.phrases.filter((p) => chosen[p.id]);
  const anySheet = picked.map((p) => scores[p.id]).find((s): s is Score => typeof s === "object");
  const keyLine = anySheet ? sheetFor(anySheet, base) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="no-print">
        <h1 className="text-4xl font-semibold">Phrase sheet</h1>
        <p className="mt-2 max-w-3xl text-lg text-muted">
          The phrases written as music, at the low note and pace that suit the singer, to sing from on paper: away from the screen, at the
          kitchen table, or with a family member who reads music.
        </p>
        <div className="mt-6 grid gap-6 border-t-2 border-ink pt-6 md:grid-cols-3">
          <div>
            <label className="block font-semibold" htmlFor="sh-voice">Low note</label>
            <select id="sh-voice" className="mt-2 min-h-12 w-full rounded-full border-2 border-line bg-white px-4" value={base} onChange={(e) => setBase(Number(e.target.value))}>
              {voices.map((v) => <option key={v.label} value={v.base}>{v.label} ({noteName(v.base)})</option>)}
            </select>
            <p className="mt-1 text-[15px] text-muted">The high note is a minor third above. &ldquo;Find my note&rdquo; in the studio measures it.</p>
          </div>
          <fieldset>
            <legend className="font-semibold">Pace</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PACES.map((p) => (
                <button key={p.sps} type="button" aria-pressed={sps === p.sps} onClick={() => setSps(p.sps)}
                  className={`min-h-12 rounded-full border-2 px-5 ${sps === p.sps ? "border-ink bg-ink font-semibold text-white" : "border-line bg-white hover:border-ink"}`}>{p.label}</button>
              ))}
            </div>
            <p className="mt-1 text-[15px] text-muted">{Math.round(sps * 60)} beats a minute, one syllable a beat.</p>
          </fieldset>
          <fieldset>
            <legend className="font-semibold">Phrases on the sheet</legend>
            <ul className="mt-2 space-y-1">
              {st.phrases.map((p) => (
                <li key={p.id}>
                  <label className="flex min-h-10 items-center gap-3">
                    <input type="checkbox" className="h-5 w-5 accent-ink" checked={!!chosen[p.id]} onChange={(e) => setChosen((c) => ({ ...c, [p.id]: e.target.checked }))} />
                    {p.text}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button className="btn btn-primary" onClick={() => window.print()} disabled={!picked.length}>Print the phrase sheet</button>
          <Link className="font-semibold underline underline-offset-4 hover:decoration-2" href="/studio">Back to the studio</Link>
        </div>
      </div>

      <section aria-labelledby="sheet-h" className="mt-10 print:mt-0">
        <h2 id="sheet-h" className="text-2xl font-semibold">Songs to sing{st.name ? ` with ${st.name}` : ""}</h2>
        {keyLine && (
          <p className="mt-1 text-[17px]">
            Low note <strong className="text-low">{keyLine.low.name}</strong>, high note <strong className="text-high">{keyLine.high.name}</strong>, {keyLine.clef} clef, {keyLine.bpm} beats a minute.
          </p>
        )}
        <ol className="mt-3 max-w-3xl list-decimal space-y-1 pl-6 text-[17px]">
          <li>Hum the two notes first: the low one, then the high one a little above it.</li>
          <li>Sing each phrase slowly: <strong className="text-high">bold</strong> syllables on the high note, the rest on the low note, the last one held.</li>
          <li>Tap the table with the left hand once for each syllable, at each green dot.</li>
        </ol>
        {!picked.length && <p className="mt-6 text-lg">Tick at least one phrase above to put it on the sheet.</p>}
        <div className="mt-6 grid gap-8 md:grid-cols-2 print:grid-cols-2 print:gap-4">
          {picked.map((p) => {
            const s = scores[p.id];
            return (
              <article key={p.id} className="border-t-2 border-ink pt-3 break-inside-avoid">
                <h3 className="text-2xl font-semibold">{p.text}</h3>
                {typeof s === "string" ? <p className="mt-2 text-warn">{s}</p> : s ? <div className="mt-2"><Staff sheet={sheetFor(s, base)} title={p.text} /></div> : <p className="mt-2 text-muted">Writing the music…</p>}
              </article>
            );
          })}
        </div>
        <p className="mt-8 text-[15px] text-muted">Written from the same melody the studio sings. The studio plays unstressed syllables a little shorter than a beat; the sheet writes every syllable as one beat and the held last syllable as two. A practice sheet, not a treatment plan: your speech therapist decides which phrases and which support step to use.</p>
      </section>
    </div>
  );
}
