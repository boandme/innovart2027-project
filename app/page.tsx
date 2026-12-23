import Link from "next/link";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";
import { synthAttempt } from "@/lib/synth";
import { scoreAttempt } from "@/lib/score";
import { ribbonPoints, mapTaps } from "@/lib/ribbon";
import { STEPS } from "@/lib/steps";
import { Ribbon } from "@/components/Ribbon";

const D = dictionary as Record<string, string>;

function demo(text: string) {
  const score = compose(analyzePhrase(text, D).syllables, 1);
  const a = synthAttempt(score, { base: 143, stretch: 1.12, stepSemis: 2.7, seed: 11 });
  const at = scoreAttempt(a.samples, a.sr, score, 147, a.taps);
  return { score, points: ribbonPoints(at, score), taps: mapTaps(at, score) };
}

export default function Home() {
  const hero = demo("Good morning, Maria");
  const small = ["I want coffee", "Thank you", "Call my daughter"].map((t) => ({ t, ...demo(t) }));
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">For people relearning to speak after a stroke</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-6xl">Sing the words back.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted sm:text-xl">
            Many people with non-fluent aphasia can sing words they cannot say. Intone turns the phrases that matter to someone
            into two-note songs, the way Melodic Intonation Therapy does, then listens as they sing and tap along and draws their
            voice over the melody.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/studio" className="btn btn-primary px-6 py-3 text-base">Open the studio</Link>
            <Link href="/setup" className="btn btn-ghost px-6 py-3 text-base">I&apos;m a speech therapist</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Free, in the browser, no account. The voice is analyzed on your device and never uploaded.</p>
        </div>
        <figure className="card p-4 sm:p-6">
          <Ribbon notes={hero.score.notes} total={hero.score.total} points={hero.points} taps={hero.taps} height={360} labelSize={34} title="Example melody ribbon for Good morning, Maria, with a sung attempt drawn over it" />
          <figcaption className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span><span className="chip bg-high-soft text-high">high</span> stressed syllables</span>
            <span><span className="chip bg-low-soft text-low">low</span> a minor third below</span>
            <span><span className="inline-block h-1.5 w-6 rounded-full align-middle" style={{ background: "linear-gradient(90deg,#7c3aed,#e11d48)" }} /> the voice</span>
            <span><span className="inline-block h-2.5 w-2.5 rounded-full bg-brand align-middle" /> taps</span>
          </figcaption>
        </figure>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-3">
          {[
            ["1 · Type their phrases", "“Good morning, Maria.” “I need the bathroom.” Intone finds each syllable and its stress in a pronouncing dictionary of more than 130,000 entries and composes the melody: stressed syllables high, the rest low, the last one held."],
            ["2 · Sing and tap", "The guide hums or sings at a pitch that suits their voice while a pad pulses once per syllable. They sing along and tap with the left hand, the core of MIT, at whatever support step they are on."],
            ["3 · See the voice", "A pitch tracker draws their voice over the melody as they sing. Feedback is about shape and beat, never perfect pitch: did the voice step up on “mor”? Were the taps even? One gentle tip at a time."],
          ].map(([h, p]) => (
            <div key={h}><h2 className="text-2xl font-semibold">{h}</h2><p className="mt-2 text-muted">{p}</p></div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-semibold">Six steps, from most help to none</h2>
        <p className="mt-2 max-w-3xl text-muted">MIT fades support step by step until the person says the phrase on their own. A therapist picks the step; Intone runs it the same way every time, between sessions.</p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.id} className="card p-4">
              <p className="text-sm font-semibold text-brand">Step {s.n}</p>
              <h3 className="text-xl font-semibold">{s.name}</h3>
              <p className="mt-1 text-muted">{s.short}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-3xl font-semibold">A songbook of a voice coming back</h2>
          <p className="mt-2 max-w-3xl text-muted">Every practiced phrase becomes a small drawn song. The songbook keeps them, and prints a one-page summary for the next therapy visit.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {small.map((d) => (
              <figure key={d.t} className="card p-3">
                <Ribbon notes={d.score.notes} total={d.score.total} points={d.points} taps={d.taps} height={330} labelSize={44} title={`Example ribbon for ${d.t}`} />
                <figcaption className="px-1 pb-1 text-center font-semibold" style={{ fontFamily: "var(--font-serif)" }}>{d.t}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">Examples on this page use a synthesized voice run through the same analysis as a real attempt.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold">Why this matters</h2>
          <p className="mt-3 text-muted">About 2 million people in the United States live with aphasia, and stroke is its leading cause (NIDCD). MIT asks a clinician to sing every phrase with the person and tap their hand, which makes practice depend on therapy hours. At home, alone, it is hard to know whether the melody went up in the right place or the beat held.</p>
          <p className="mt-3 text-muted">The evidence is promising but mixed, and research suggests rhythm does much of the work. So Intone scores rhythm on its own, and a therapist can switch melody feedback off.</p>
          <Link href="/how" className="mt-4 inline-block font-semibold text-brand underline">How it works, sources and limits</Link>
        </div>
        <div className="card p-5">
          <h2 className="text-2xl font-semibold">Built to be safe to use</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li>✓ An educational practice tool, not a medical device. It does not diagnose or replace therapy.</li>
            <li>✓ Microphone audio is analyzed in the browser and thrown away; only scores and the drawn line are saved, on this device.</li>
            <li>✓ It says “I couldn&apos;t hear that” instead of inventing a score.</li>
            <li>✓ Large type and a big tap target. The space bar also taps, so a keyboard or an adaptive switch that sends a key press works.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
