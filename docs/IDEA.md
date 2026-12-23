# Idea: Intone — a home practice studio for Melodic Intonation Therapy

## Problem
About 2 million people in the United States live with aphasia, and stroke is its leading cause
(NIDCD). In non-fluent (Broca's) aphasia people often understand speech and can still *sing*
words they cannot say. Melodic Intonation Therapy (MIT) turns that into therapy: a phrase is
intoned on two pitches a minor third apart, stressed syllables on the high note, while the
person's left hand is tapped once per syllable (Norton et al., 2009). Support is faded step by
step: unison with the clinician, unison with fading, immediate repetition, delayed repetition,
response to a question (Zumbansen, Peretz & Hébert, 2014).

The catch: MIT needs a clinician to sing every phrase with you, and therapy hours are scarce.
At home, a person practicing alone cannot tell whether their melody went up on the right
syllable or whether they kept the beat; it is hard for people with aphasia to self-correct in
real time. In the Finnish singing RCT (Siponkoski et al., 2022) home practice used a research
tablet app (Singalonger) with pitch and duration feedback, which shows the value of feedback,
but that tool is not something a family in the US can open in a browser, and it plays fixed
songs rather than the person's own words.

## Who it helps
People with non-fluent aphasia between therapy sessions; the family members who practice with
them; speech-language pathologists who want to send home *their* phrase list at *their* chosen
step of the hierarchy.

## Solution
A website where a caregiver or SLP types the phrases that matter to this person
("I want coffee", "Good morning, Maria", "Call my daughter"). The server:
1. splits each word into syllables and finds lexical stress from the bundled CMU Pronouncing
   Dictionary (public domain, 134k words), with a rule-based fallback for names;
2. composes the MIT melody: stressed syllables high, unstressed low, minor third, about one
   syllable per second at the start, phrase-final lengthening;
3. returns the score, which the browser plays with a warm synthesized voice and a pulsing tap
   pad, at the person's own comfortable pitch (found by a 5-second "hum a note" calibration).

The person intones back while tapping the pad (or the space bar) with the left hand. In the
browser, a YIN pitch tracker and an energy onset detector turn the attempt into a
"melody ribbon" drawn over the target: a picture of their voice. Feedback is octave-invariant
and relative (did the voice step up on the stressed syllable?), so it works for any voice and
does not demand perfect pitch. Rhythm (taps and syllable onsets vs the beat) is scored
separately, because the evidence says rhythm carries much of the effect.

The five MIT support steps are built in: the guide voice sings along (unison), fades out
mid-phrase (unison with fading), plays once then goes silent (immediate repetition), waits
3 seconds (delayed repetition), or asks a question and expects the phrase as the answer. A
practice log and a printable one-page summary go to the SLP. Audio never leaves the device.

Art angle: every phrase becomes a small two-note song and a drawn ribbon; the person's
"songbook" of ribbons is a visible record of their voice coming back.

## Ideas considered (8)
1. Intone: MIT home practice with stress-aware melody composer and pitch/rhythm feedback.
2. Tremor-adaptive drawing canvas (tremor-frequency calibration + adaptive notch filter).
3. Breath-paced generative painting for anxiety (mic breath detection drives a canvas).
4. Painting-to-tactile relief layers for blind museum visitors (swell paper export).
5. Colour-vision-deficiency palette auditor for painters.
6. Sonified heart-rate-variability music for biofeedback.
7. Reminiscence music timeline for dementia care from a person's birth year.
8. One-switch adaptive music instrument with scan-and-select chords for cerebral palsy.

Uniqueness checks (WebSearch): tremor drawing has several projects (Reclaim Creative, Statheros,
stroke-stabilizer libraries, SteadyScript); colour-blind tools and dementia playlists are
common; one-switch instruments exist commercially. For MIT I found a Toronto course app (iPhasia,
speech accuracy text feedback), Tactus's MIT-inspired app (no pitch tracking), a Devpost game
"Tune to Talk" (phrases set to familiar tunes with videos), AphasiaTunes (hit-song segments),
and research apps (Speech Hero rhythm; Singalonger with fixed songs). None composes an MIT
melody from arbitrary personal phrases with lexical stress and scores the attempt by relative
contour and tap rhythm through the full support hierarchy in a browser.

## Scoring (1-10; weights: Impact 30, Creativity 25, Execution 25, Presentation 20)
| Idea | Impact | Creativity | Execution | Presentation | Weighted |
|---|---|---|---|---|---|
| Intone (MIT) | 9 | 9 | 8 | 9 | 8.75 |
| Tremor canvas | 7 | 6 | 8 | 8 | 7.20 |
| Tactile relief | 7 | 7 | 6 | 7 | 6.75 |
| Breath painting | 5 | 7 | 8 | 8 | 6.85 |

## Critique rounds
**Round 1 — skeptical judge:** "MIT evidence is mixed and pitch may not matter." Fix: say so
plainly, cite Zumbansen et al. on rhythm being key for immediate facilitation, score rhythm
separately and let the SLP turn pitch feedback off (rhythmic speech mode).
**Round 1b:** "Pitch tracking fails on hoarse or quiet voices." Fix: only voiced frames with
YIN confidence count; contour is judged relatively per syllable, octave-invariant; show
"couldn't hear pitch" instead of a fake score; rhythm feedback still works.
**Round 2:** "A website can't replace a therapist." Fix: positioned as between-session
practice; the SLP sets phrases and the support step through a share link; clear
not-a-medical-device notice; no claims of outcomes.
**Round 2b:** "Is it art?" Fix: the composer is a real (tiny) composition system with
phrase-final lengthening and singable range, the ribbon is drawn as the visual artwork, and
the songbook makes progress beautiful rather than clinical.

## Final scope
- Landing page; Studio (phrase → song → listen → intone + tap → ribbon + feedback);
  Songbook (saved phrases and attempts, localStorage); SLP/caregiver setup with share link;
  printable summary; "How it works" with sources.
- API routes: `/api/compose` (syllables, stress, melody), `/api/lookup` (word stress).
- Libraries: `lib/syllables.ts`, `lib/compose.ts`, `lib/pitch.ts` (YIN), `lib/onsets.ts`,
  `lib/score.ts`; vitest tests on synthetic signals.

## Sources
- NIDCD, Aphasia: https://www.nidcd.nih.gov/health/aphasia
- Norton, Zipse, Marchina, Schlaug (2009). Melodic Intonation Therapy: shared insights on how it is done and why it might help. Ann NY Acad Sci 1169:431-436. https://pmc.ncbi.nlm.nih.gov/articles/PMC2780359
- Zumbansen, Peretz, Hébert (2014). Melodic Intonation Therapy: back to basics for future research. Front Neurol 5:7. https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2014.00007/full
- Siponkoski et al. (2022). Efficacy of a multicomponent singing intervention ... in chronic aphasia: a randomized controlled crossover trial. Brain Commun 5(1):fcac337. https://pmc.ncbi.nlm.nih.gov/articles/PMC9847537
- de Cheveigné & Kawahara (2002). YIN, a fundamental frequency estimator for speech and music. JASA 111(4).
- CMU Pronouncing Dictionary: http://www.speech.cs.cmu.edu/cgi-bin/cmudict
