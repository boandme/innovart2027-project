import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "How it works · Intone" };

const SOURCES = [
  ["NIDCD. Aphasia (fact sheet).", "https://www.nidcd.nih.gov/health/aphasia"],
  ["Norton A, Zipse L, Marchina S, Schlaug G (2009). Melodic Intonation Therapy: shared insights on how it is done and why it might help. Annals of the New York Academy of Sciences 1169:431–436.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2780359/"],
  ["Zumbansen A, Peretz I, Hébert S (2014). Melodic Intonation Therapy: back to basics for future research. Frontiers in Neurology 5:7.", "https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2014.00007/full"],
  ["Siponkoski ST et al. (2022). Efficacy of a multicomponent singing intervention on communication and psychosocial functioning in chronic aphasia: a randomized controlled crossover trial. Brain Communications 5(1):fcac337.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9847537/"],
  ["de Cheveigné A, Kawahara H (2002). YIN, a fundamental frequency estimator for speech and music. JASA 111(4):1917–1930.", "https://doi.org/10.1121/1.1458024"],
  ["de Jong NH, Wempe T (2009). Praat script to detect syllable nuclei and measure speech rate automatically. Behavior Research Methods 41(2):385–390.", "https://doi.org/10.3758/BRM.41.2.385"],
  ["The CMU Pronouncing Dictionary (Carnegie Mellon University).", "https://github.com/cmusphinx/cmudict"],
];

export default function How() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold">How Intone works</h1>
      <p className="mt-3 text-lg text-muted">Intone is a practice studio for Melodic Intonation Therapy (MIT). It is an educational prototype, not a medical device, and it does not replace a speech-language pathologist.</p>

      <h2 className="mt-10 text-2xl font-semibold">The therapy it follows</h2>
      <p className="mt-2">In MIT a phrase is intoned on two pitches. The stressed syllables go on the higher note and the others on the lower note, a minor third apart, while the person&apos;s left hand is tapped once per syllable at about one syllable a second (Norton et al., 2009). Support is withdrawn step by step: singing in unison with the clinician, unison with the clinician fading out, immediate repetition, delayed repetition, then answering a question with the phrase (Zumbansen et al., 2014). Norton et al. also describe humming the melody first; Intone uses that as step 1.</p>

      <h2 className="mt-8 text-2xl font-semibold">From phrase to melody</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li><strong>Syllables and stress.</strong> The app looks up each word in the CMU Pronouncing Dictionary (more than 130,000 entries) and reads the stress mark on each vowel. Short function words (I, the, to, my) are sung low because they are unstressed in a phrase. Words not in the dictionary are split by spelling and flagged.</li>
        <li><strong>Composition.</strong> Stressed syllables get one beat on the high note, unstressed syllables a slightly shorter beat on the low note, and the last syllable is held for 1.6 beats. The pace starts at one syllable a second and can be slowed.</li>
        <li><strong>The guide.</strong> The browser plays the melody with a synthesized vowel-like voice (or a hum in step 1) at the person&apos;s own comfortable pitch, found by humming one note for three seconds.</li>
      </ol>

      <h2 className="mt-8 text-2xl font-semibold">Listening to an attempt</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li><strong>Pitch.</strong> While the person sings, the newest microphone buffer is tracked for a live line. Afterwards the whole recording is tracked every 10 ms with the YIN estimator (de Cheveigné & Kawahara, 2002). Only clearly periodic, loud-enough frames count as voice. Octave jumps are folded back so a pitch-tracker octave error can&apos;t flip a step.</li>
        <li><strong>Syllables.</strong> Sung syllables are found as peaks in the loudness envelope separated by dips, the same idea as de Jong & Wempe&apos;s syllable-nuclei method. If the count matches the phrase, each syllable is measured around its own peak; otherwise the melody is stretched over the sung part.</li>
        <li><strong>Melody score.</strong> For each pair of neighbouring syllables, did the voice go up, down or stay level as the melody does? A step counts as up or down at one semitone or more. Because everything is relative, any key and any octave is fine.</li>
        <li><strong>Beat and together.</strong> Taps are compared with the melody&apos;s rhythm after removing overall speed, so slow is never wrong. “Together” is the share of sung syllables with a tap at their start.</li>
      </ol>
      <p className="mt-3">The test suite checks the tracker on pure tones from 82 to 349 Hz, and checks the scorer on synthesized attempts: correct ones at three voice ranges and an octave up score fully; a syllable on the wrong note is named in the first tip; a monotone attempt fails the melody; a slow attempt keeps its beat; silence reports “I couldn&apos;t hear”.</p>

      <h2 className="mt-8 text-2xl font-semibold">What next, after each attempt</h2>
      <p className="mt-2">One suggestion follows every attempt, with a button that does it. When the beat was steady (85% or more) and, with melody feedback on, the melody was too, it suggests the next support step. When both were weak (under 50%), it first suggests the slow pace, then going back one step. Otherwise it suggests staying on the step. It never goes below step 1, and it ignores melody when melody feedback is off. These thresholds are practice guidance chosen for this app, not clinical criteria; the therapist&apos;s plan comes first.</p>

      <h2 className="mt-8 text-2xl font-semibold">Limits, plainly</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li>The evidence for MIT is promising but mixed. Zumbansen et al. note that rhythm appears crucial for the immediate benefit of intoned speech; that is why rhythm is scored on its own and melody feedback can be turned off.</li>
        <li>Intone checks melody and rhythm, not whether the words were pronounced correctly. A therapist judges speech.</li>
        <li>Very breathy or quiet voices may not give a clear pitch. Intone says so rather than guessing.</li>
        <li>In the sing-together steps the microphone can hear the guide. Headphones fix this; the browser&apos;s echo cancellation helps without them.</li>
        <li>Scores are practice feedback. They have not been validated as a clinical measure.</li>
      </ul>

      <h2 className="mt-8 text-2xl font-semibold">Privacy</h2>
      <p className="mt-2">Audio is processed in the browser and discarded. Phrases are composed on the device too. Scores and the drawn voice line are saved in this browser&apos;s local storage, and you can clear them in the songbook.</p>

      <h2 className="mt-8 text-2xl font-semibold">Sources</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
        {SOURCES.map(([t, u]) => <li key={u}>{t} <a className="break-all text-brand underline" href={u}>{u}</a></li>)}
      </ol>
      <p className="mt-8"><Link href="/studio" className="btn btn-primary">Open the studio</Link></p>
    </div>
  );
}
