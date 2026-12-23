# Intone: 7-minute talk (plus about 3 minutes of Q&A)

Setup before going live: Chrome, the site open on /studio, headphones on (so the microphone hears me and not the guide), microphone already allowed, the "Good morning, Maria" phrase added, step 2 selected. A second tab on the songbook with a few attempts saved. Backup: the "See an example attempt" button works with no microphone at all.

## 0:00–1:00 · The problem (slides or the landing page)
- About 2 million people in the US live with aphasia; stroke is the leading cause (NIDCD).
- In non-fluent aphasia people often know what they want to say and can't get it out, but some can sing words they cannot speak.
- Melodic Intonation Therapy uses that: two notes, stressed syllables high, tap once per syllable, then fade the support.
- The catch: it needs a therapist singing with you. Alone at home you can't tell whether your voice went up in the right place.

## 1:00–1:45 · The idea in one sentence
"Intone turns the phrases that matter to someone into MIT songs, sings them with them, and draws their voice back over the melody, at home, in a browser, with the audio never leaving the device."

## 1:45–5:15 · Live demo (in this order)
1. **Compose (30 s).** Type "Good night, Oluwaseun". Point out the high and low notes, the flagged name, and tap a syllable to move the high note. Then switch to "Good morning, Maria".
2. **Sing together, step 2 (60 s).** Press Start, sing and tap the space bar. Point at the live line following my voice, then the aligned line drawn over the melody, the three meters and the single tip.
3. **Make a mistake on purpose (45 s).** Sing "mor" low. Show the amber outline and the tip naming "mor".
4. **Support steps (30 s).** Click through steps 1–6 and explain fading: hum, sing together, guide fades, listen then sing, wait three seconds, answer a question.
5. **Songbook and therapist link (45 s).** Show the drawn songs and the practice log. Open For therapists, change the step, copy the link, and explain that the plan lives in the link, with no accounts and no server storage.

## 5:15–6:15 · How it works (the How it works page)
- Stress from the CMU Pronouncing Dictionary on the server; function words low; spelling fallback flagged.
- YIN pitch tracking in the browser, live while singing and every 10 ms afterwards; syllables from loudness peaks with dips, only where the voice is pitched.
- Melody judged by direction relative to your own voice (any key, any octave); octave errors folded; rhythm scored tempo-free.
- 28 automated tests, including synthesized attempts with a wrong note, a monotone, a slow singer and audio dropouts.

## 6:15–7:00 · Honest limits and what's next
- The evidence for MIT is promising but mixed; rhythm may matter most, so rhythm is scored separately and melody feedback can be turned off.
- It checks melody and rhythm, not pronunciation, and it is a practice aid, not a medical device.
- Next: review with speech-language pathologists, then a usability study they lead with people with aphasia and their families; a family member's recorded voice as the guide; other languages.

## Likely judge questions
**Does MIT actually work?** Studies are promising but mixed, and researchers disagree about whether pitch or rhythm does the work. Zumbansen, Peretz and Hébert (2014) argue rhythm is crucial for the immediate effect. A 2022 randomized crossover trial of a multicomponent singing program (Siponkoski et al.) improved everyday communication in chronic aphasia. I built Intone so a therapist chooses: melody plus rhythm, or rhythm only.

**Have you tested it with patients?** No. I haven't, and I don't claim any outcomes. I tested the analysis with synthesized voices with known mistakes and through a real browser microphone path. The next step is review by speech-language pathologists and a study they lead.

**Why not use speech recognition to check the words?** General speech recognizers are trained mostly on typical speech and can be unreliable on aphasic speech, and MIT practice is about getting the melody and rhythm going first. Wrong-word feedback from a machine could also be discouraging. Pronunciation stays the therapist's job.

**What if the person can't sing in tune?** The melody check uses the direction of each step relative to their own voice, with a one-semitone threshold. They don't need the right notes, only a voice that rises on stressed syllables. If the pitch is unclear, it says so and still scores the beat.

**Why tap with the left hand?** In classic MIT the therapist taps the left hand. One idea is that it engages right-hemisphere networks for sensorimotor and rhythm processing. The pad works with any hand, and the space bar lets an adaptive switch that sends a key press be used too.

**How is it different from other aphasia apps?** Apps I found use fixed songs or rhythm-only practice, or record speech for self-rating. Intone composes the MIT melody for any phrase from its stress, runs all six support steps and gives pitch and beat feedback on the person's own voice, in a browser, for free.

**Privacy?** Audio is analyzed in the browser and discarded. Only the phrase text goes to the server to compose the melody. History stays in local storage, and you can clear it.

**How many people could it help?** About 2 million people in the US live with aphasia. Not all have non-fluent aphasia and not all are MIT candidates, which is why a therapist decides who uses it.
