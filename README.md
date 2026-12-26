# Intone

**Live site: https://boandme.github.io/intone/**

A home practice studio for Melodic Intonation Therapy (MIT). A caregiver or speech-language pathologist types the
phrases that matter to someone with non-fluent aphasia; Intone composes each one as a two-note MIT melody from its
lexical stress, plays it with a guide voice at the person's own pitch, and listens as they sing and tap along. A
pitch tracker draws their voice over the melody and gives one gentle tip about shape and beat. Six support steps
follow the MIT hierarchy, from humming together to answering a question alone. After each attempt it suggests one
next move (stay, slow down, step back or move up a step), and the songbook prints a summary for the therapist. The phrase sheet (`/sheet`) writes chosen phrases as standard notation (bass or treble clef, the singer's own low note and the minor third above, one note per syllable, tempo from the pace) with the syllables and tap marks underneath, to print and sing from on paper. Before any practice, the songbook can show an example of three made-up days, sung by the synthesized voice (`lib/examplebook.ts`); it is never saved.

It is for people with non-fluent aphasia after a stroke, the family members who practise with them, and their
speech-language pathologists.

![The studio after an attempt: the voice drawn over the melody on a staff, and a suggested next step](docs/screenshots/04-result-right-on.png)

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/syllables.ts`: syllables and stress (CMU Pronouncing Dictionary, spelling fallback, function words)
- `lib/compose.ts`: MIT melody (minor third, stressed high, final lengthening)
- `lib/pitch.ts`: YIN f0 tracker; `lib/onsets.ts`: syllable nuclei; `lib/score.ts`: melody, beat, together, tips; `lib/next.ts`: the suggested next move; `lib/sheet.ts`: phrases as staff notation
- `app/api/compose`: composer (`POST { text, sps, high? }`)
- `lib/sharelog.ts`: the practice log as a link for the therapist (summary numbers only, inside the link, nothing stored on a server)
- `lib/example.ts`: the two example attempts (on target, and with the last high syllable sung low) for trying the feedback without a microphone
- Audio is analyzed in the browser and never uploaded. Practice history stays in localStorage.
- Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. No environment variables.

Educational practice prototype, not a medical device and not medical advice. The suggested next move is practice guidance;
the speech-language pathologist's plan comes first.

Data: CMU Pronouncing Dictionary via the `cmu-pronouncing-dictionary` package (ISC; dictionary from Carnegie Mellon University).
