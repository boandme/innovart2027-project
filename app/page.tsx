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
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-6 sm:pt-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h1 className="text-5xl font-semibold sm:text-6xl">Sing the words back.</h1>
          <p className="mt-4 max-w-xl text-xl sm:mt-5">
            For people with non-fluent aphasia after a stroke, their families and speech therapists. Many people with this kind
            of aphasia can sing words they cannot say. Intone turns their own phrases into two-note songs, as in Melodic Intonation
            Therapy, and draws their voice over the melody as they sing and tap.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 sm:mt-7">
            <Link href="/studio" className="btn btn-primary !min-h-14 px-8 text-xl">Open the studio</Link>
            <Link href="/setup" className="text-lg font-semibold underline underline-offset-4 hover:decoration-2">I&apos;m a speech therapist</Link>
          </div>
          <p className="mt-4 text-[15px] text-muted">Free, in the browser, no account. The voice is analyzed on your device and never uploaded.</p>
        </div>
        <figure>
          <Ribbon notes={hero.score.notes} total={hero.score.total} points={hero.points} taps={hero.taps} height={520} labelSize={40} title="Example melody for Good morning, Maria, on a staff, with a sung attempt drawn over it" />
          <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-muted">
            <span><span className="font-bold text-high">Bold, high:</span> stressed syllables</span>
            <span><span className="text-low">Low:</span> a minor third below</span>
            <span><span className="inline-block h-1 w-6 bg-ink align-middle" /> the voice</span>
            <span><span className="inline-block h-3 w-3 rounded-full bg-good align-middle" /> taps</span>
          </figcaption>
        </figure>
      </section>

      <section className="card mx-auto max-w-6xl px-4 pt-8 pb-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-semibold">How a practice works</h2>
          <dl className="divide-y divide-line">
            {[
              ["Type their phrases", "“Good morning, Maria.” “I need the bathroom.” Intone finds each syllable and its stress in a pronouncing dictionary of more than 130,000 entries and writes the melody: stressed syllables high, the rest low, the last one held."],
              ["Sing and tap", "The guide hums or sings at a pitch that suits their voice while a pad pulses once per syllable. They sing along and tap with the left hand, the core of MIT, at whatever support step they are on."],
              ["See the voice", "A pitch tracker draws their voice over the melody. Feedback is about shape and beat, never perfect pitch: did the voice step up on “mor”? Were the taps even? Then one suggestion for what to do next."],
            ].map(([h, p]) => (
              <div key={h} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[12rem_1fr] sm:gap-6"><dt className="text-xl font-semibold">{h}</dt><dd className="text-muted">{p}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="card mx-auto max-w-6xl px-4 pt-8 pb-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-3xl font-semibold">Six steps, from most help to none</h2>
            <p className="mt-3 text-muted">MIT fades support step by step until the person says the phrase on their own. A therapist picks the step; Intone runs it the same way every time, between sessions.</p>
          </div>
          <ol className="divide-y divide-line" aria-label="The six support steps">
            {STEPS.map((s) => (
              <li key={s.id} className="grid grid-cols-[3rem_1fr] items-baseline gap-3 py-3 first:pt-0">
                <span className="text-3xl font-semibold tabular">{s.n}</span>
                <span><span className="text-xl font-semibold">{s.name}</span><span className="block text-muted">{s.short}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="card mx-auto max-w-6xl px-4 pt-8 pb-10">
        <h2 className="text-3xl font-semibold">A songbook of a voice coming back</h2>
        <p className="mt-2 max-w-3xl text-muted">Every practised phrase becomes a small drawn song. The songbook keeps them, and prints a one-page summary for the next therapy visit, with a suggested next step for each phrase. The <Link className="font-semibold underline underline-offset-4 hover:decoration-2" href="/sheet">phrase sheet</Link> prints the phrases as sheet music at the singer&apos;s own notes, to sing from on paper.</p>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          {small.map((d) => (
            <figure key={d.t}>
              <Ribbon notes={d.score.notes} total={d.score.total} points={d.points} taps={d.taps} height={330} labelSize={44} title={`Example ribbon for ${d.t}`} />
              <figcaption className="mt-1 text-center text-xl font-semibold">{d.t}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-3 text-[15px] text-muted">Examples on this page use a synthesized voice run through the same analysis as a real attempt.</p>
      </section>

      <section className="card mx-auto grid max-w-6xl gap-10 px-4 pt-8 pb-12 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold">Why this matters</h2>
          <p className="mt-3 text-muted">About 2 million people in the United States live with aphasia, and stroke is its leading cause (NIDCD). MIT asks a clinician to sing every phrase with the person and tap their hand, which makes practice depend on therapy hours. At home, alone, it is hard to know whether the melody went up in the right place or the beat held.</p>
          <p className="mt-3 text-muted">The evidence is promising but mixed, and research suggests rhythm does much of the work. So Intone scores rhythm on its own, and a therapist can switch melody feedback off.</p>
          <Link href="/how" className="mt-4 inline-block font-semibold underline underline-offset-4 hover:decoration-2">How it works, sources and limits</Link>
        </div>
        <div>
          <h2 className="text-3xl font-semibold">Built to be safe to use</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>An educational practice tool, not a medical device. It does not diagnose or replace therapy.</li>
            <li>Microphone audio is analyzed in the browser and thrown away; only scores and the drawn line are saved, on this device.</li>
            <li>It says &ldquo;I couldn&apos;t hear that&rdquo; instead of inventing a score.</li>
            <li>Large type and a big tap target. The space bar also taps, so a keyboard or an adaptive switch that sends a key press works.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
