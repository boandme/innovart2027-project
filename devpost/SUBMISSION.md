# Project name
Intone

# Tagline
Many people who lose speech after a stroke can still sing. Intone turns the phrases that matter to them into two-note songs, listens as they sing and tap along, and draws their voice over the melody.

# About the project

## Inspiration
Aphasia is a language disorder that most often follows a stroke; about 2 million people in the United States live with it (NIDCD). In non-fluent aphasia a person may understand what you say and know exactly what they want to answer, yet be unable to get "good morning" out. Some of those same people can *sing* words they cannot say.

Melodic Intonation Therapy (MIT) is built on that. As Norton, Zipse, Marchina and Schlaug (2009) describe it, a phrase is intoned on two pitches a minor third apart, stressed syllables on the higher note, while the therapist taps the person's left hand once per syllable at about one syllable a second. Support is then faded step by step: singing in unison with the therapist, unison with the therapist fading out, immediate repetition, delayed repetition, and finally answering a question with the phrase (Zumbansen, Peretz and Hébert, 2014).

What struck me is how much of this depends on a second person singing with you. Therapy hours are limited, and when someone practices alone at home they can't tell whether their voice went up on the right syllable or whether their taps kept the beat. A randomized trial of a singing program for chronic aphasia (Siponkoski et al., 2022) included home practice on a tablet app that gave pitch and duration feedback, which convinced me feedback at home is worth building. I wanted a tool built around the person's *own* phrases ("Call my daughter", "I need the bathroom", their grandchild's name), composed the MIT way, in any browser.

## What it does
Intone is a practice studio for MIT that runs in the browser.

1. **Type the phrases that matter.** A family member or speech-language pathologist adds phrases. The app splits each word into syllables and reads its lexical stress from the CMU Pronouncing Dictionary. Short function words (I, the, to, my) stay low because they are unstressed inside a phrase. A name the dictionary doesn't know (for example "Oluwaseun") is split by spelling and flagged with a note to check it; tapping any syllable moves it between the high and low note.
2. **Hear it as a song.** Intone composes the melody: stressed syllables on the high note for one beat, unstressed syllables a little shorter on the low note a minor third below, and the last syllable held. The guide voice sings it on a vowel sound (or hums it, in step 1) at the person's own comfortable pitch, which they can find by humming one note for three seconds. A large pad pulses once per syllable.
3. **Sing and tap.** The person sings and taps the pad, or the space bar, once per syllable. Six support steps follow the MIT hierarchy: hum and tap, sing together, sing together while the guide fades out halfway, listen then sing, listen then wait three seconds then sing, and answer a spoken question with the phrase.
4. **See your voice.** While the person sings, their pitch is drawn live as a colored line over the two-note melody. When the attempt ends, the whole recording is analyzed on the device and the line is aligned syllable by syllable, taps appear as dots, and each note is outlined green or amber. Three plain meters (Melody, Beat, Together) and one specific tip follow, for example *Keep "cof" up on the high note, level with "want".* If the voice was too quiet to follow, it says "I couldn't hear" instead of making up a score.
5. **Songbook.** Every practiced phrase is kept as a drawn ribbon with the furthest step reached, and a practice log can be printed for the next therapy visit.
6. **Plans from a therapist.** The "For therapists" page turns a phrase list, an optional question for each phrase, the starting step, the pace, the voice range and melody feedback on/off into a link. The plan travels inside the link, so no account and no server storage are needed.

Melody feedback is about shape, not perfect pitch: for each pair of neighbouring syllables, did the voice go up, down or stay level where the melody does? Everything is measured relative to the person's own voice, so any key and any octave counts. Rhythm is scored separately, and the therapist can switch melody feedback off, because research suggests rhythm does much of the work in MIT.

## How we built it
- **Next.js (App Router, TypeScript) and Tailwind.** The `/api/compose` handler looks words up in the 135,000-entry CMU dictionary. The live site is a static build on GitHub Pages that runs the API handlers in the browser, loading the dictionary only when a phrase needs composing.
- **Syllables and stress** (`lib/syllables.ts`): ARPAbet stress digits from the dictionary, a function-word list for phrase-level stress, a spelling-based syllable counter and splitter for unknown words and for showing written syllables ("cof-fee", "Ma-ri-a"), and caregiver overrides.
- **Composition** (`lib/compose.ts`): two pitches three semitones apart, beat lengths from stress, final lengthening, and three paces.
- **Guide voice** (`lib/audio.ts`): Web Audio oscillators through formant filters for a sung "ah", a softer filtered tone for humming, gentle vibrato, and a tick on each syllable. Step 6 speaks the question with the browser's built-in speech synthesis.
- **Listening** (`lib/pitch.ts`, `lib/onsets.ts`): I implemented the YIN pitch estimator (de Cheveigné and Kawahara, 2002) from the paper. It runs on the newest microphone buffer for the live line, then every 10 ms over the whole recording (downsampled to 16 kHz) for scoring. Syllables are found as peaks in the loudness curve with a dip between them, only where the voice is pitched, the same idea as de Jong and Wempe's (2009) syllable-nuclei method.
- **Scoring** (`lib/score.ts`): each syllable's pitch is the median of its voiced frames, measured around its own syllable peak when the count matches the phrase. Octave jumps are folded back toward the attempt's median so a pitch-tracker octave error can't flip a step. Taps are compared with the melody's rhythm after removing overall speed, so singing slowly is never marked wrong.
- **Tests** (Vitest, 28 tests): stress patterns for real phrases, written syllable splits, YIN accuracy within 1% on tones from 82 to 349 Hz, noise rejected as unvoiced, and full attempts from a deterministic voice synthesizer. Correct attempts at three voice ranges and an octave up score fully. A syllable sung on the wrong note is named in the first tip. A monotone attempt fails the melody. A slow attempt keeps its beat. Uneven taps lose beat. Short audio dropouts don't break the syllable count. Silence reports "I couldn't hear".
- **Screenshots from real runs.** The gallery results came from the actual app: I fed Chromium's fake microphone a synthesized sung attempt and pressed the space bar on the beat, so every meter and line in those images was produced by the real analysis.

## Challenges we ran into
- **Counting syllables in a held note.** My first end-to-end run through a real browser microphone found 8 syllables in a 6-syllable phrase. The audio path added short dropouts and level wobbles inside long notes, and each one looked like a new syllable. I fixed it with a running median on the loudness curve, by filling short unvoiced gaps, and by merging extra syllables only across shallow dips (under 6 dB). A regression test now punches forty 20 ms holes into an attempt and checks that the count still matches.
- **Phrase stress versus word stress.** The dictionary gives "my" and "I" a primary stress, but in "Call my daughter" they're sung low. A function-word list fixed most phrases. For the rest, I chose to let a person tap a syllable rather than pretend a rule is perfect.
- **Judging singing without demanding pitch.** People with aphasia aren't trained singers, and many voices after a stroke are hoarse or quiet. Scoring absolute notes would punish almost everyone. Judging the direction of each step relative to the person's own voice, with a one-semitone threshold, is forgiving and still catches the mistake that matters: a stressed syllable that doesn't rise.
- **The guide leaking into the microphone.** In the sing-together steps the microphone can hear the guide. I ask for the browser's echo cancellation and suggest headphones, and I say so on the page rather than hiding it.
- **Small screens.** Many people practise on a phone or tablet. On a phone the melody drawing shrank with the screen and the syllables became about 12 pixels tall. The studio now redraws the melody taller on narrow screens, with syllables about twice that size.

## Accomplishments that we're proud of
- Any phrase, including a grandchild's name, becomes an MIT melody, and the person can correct where the high notes go.
- The feedback names the exact syllable to fix in plain words, and it never invents a score when it couldn't hear.
- All six MIT support steps run from the same studio, and a therapist can send home a plan as a single link.
- Audio never leaves the device.

## What I learned
I learned how MIT is actually done, and that its evidence is promising but mixed: Zumbansen and colleagues argue rhythm is crucial for the immediate benefit of intoned speech, which changed my design, since I now score rhythm on its own. I learned to implement YIN from the paper and why its cumulative-mean normalization avoids picking the zero-lag dip. And testing through a real browser microphone path instead of only clean signals found a bug my unit tests had missed.

## What's next
- Sit with speech-language pathologists to check the composer's stress choices and the tips' wording against how they run MIT.
- A usability study with people with aphasia and their families, with an SLP leading it: is the tap pad big enough, is one tip at a time right, do the steps feel fair?
- Optional words-in-the-guide: record a family member singing each phrase so the guide is a familiar voice.
- Melodies for other languages, using their pronouncing dictionaries.

# Presentation abstract
Intone is a free browser studio for practicing Melodic Intonation Therapy (MIT) at home. MIT helps some people with non-fluent aphasia after a stroke speak again by intoning phrases on two notes a minor third apart, stressed syllables high, while tapping once per syllable. It normally needs a therapist to sing every phrase with you. Intone composes MIT melodies for any phrase a family or therapist types, using lexical stress from the CMU Pronouncing Dictionary; plays them with a guide voice at the person's own pitch; and runs the six MIT support steps, from humming together to answering a question alone. As the person sings and taps, an on-device YIN pitch tracker and syllable detector draw their voice over the melody and give one plain-language tip about melody, beat and timing. Melody is judged relative to the person's own voice, so any key counts. Audio never leaves the device. A therapist can send a practice plan home as a link, and the songbook prints a log for the next session.

# Track
Therapeutic and adaptive uses of art: music as a path back to speech.

# Built with
Next.js, React, TypeScript, Tailwind CSS, Web Audio API, Web Speech API (speech synthesis), MediaDevices getUserMedia, YIN pitch estimation, CMU Pronouncing Dictionary, Vitest, Playwright, GitHub Pages

# References
1. NIDCD. Aphasia. https://www.nidcd.nih.gov/health/aphasia
2. Norton A, Zipse L, Marchina S, Schlaug G (2009). Melodic Intonation Therapy: shared insights on how it is done and why it might help. Annals of the New York Academy of Sciences 1169:431–436. https://pmc.ncbi.nlm.nih.gov/articles/PMC2780359/
3. Zumbansen A, Peretz I, Hébert S (2014). Melodic Intonation Therapy: back to basics for future research. Frontiers in Neurology 5:7. https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2014.00007/full
4. Siponkoski ST et al. (2022). Efficacy of a multicomponent singing intervention on communication and psychosocial functioning in chronic aphasia: a randomized controlled crossover trial. Brain Communications 5(1):fcac337. https://pmc.ncbi.nlm.nih.gov/articles/PMC9847537/
5. de Cheveigné A, Kawahara H (2002). YIN, a fundamental frequency estimator for speech and music. Journal of the Acoustical Society of America 111(4):1917–1930. https://doi.org/10.1121/1.1458024
6. de Jong NH, Wempe T (2009). Praat script to detect syllable nuclei and measure speech rate automatically. Behavior Research Methods 41(2):385–390. https://doi.org/10.3758/BRM.41.2.385
7. The CMU Pronouncing Dictionary, Carnegie Mellon University. https://github.com/cmusphinx/cmudict

# Links
- GitHub: https://github.com/boandme/intone
- Website: https://boandme.github.io/intone/
