# Intone

**Live site: https://boandme.github.io/innovart2027-project/**

A home practice studio for Melodic Intonation Therapy (MIT). A caregiver or speech-language pathologist types the
phrases that matter to someone with non-fluent aphasia; Intone composes each one as a two-note MIT melody from its
lexical stress, plays it with a guide voice at the person's own pitch, and listens as they sing and tap along. A
pitch tracker draws their voice over the melody and gives one gentle tip about shape and beat. Six support steps
follow the MIT hierarchy, from humming together to answering a question alone.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/syllables.ts`: syllables and stress (CMU Pronouncing Dictionary, spelling fallback, function words)
- `lib/compose.ts`: MIT melody (minor third, stressed high, final lengthening)
- `lib/pitch.ts`: YIN f0 tracker; `lib/onsets.ts`: syllable nuclei; `lib/score.ts`: melody, beat, together, tips
- `app/api/compose`: composer (`POST { text, sps, high? }`)
- Audio is analyzed in the browser and never uploaded. Practice history stays in localStorage.
- Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. No environment variables.

Educational practice prototype, not a medical device and not medical advice.

Data: CMU Pronouncing Dictionary via the `cmu-pronouncing-dictionary` package (ISC; dictionary from Carnegie Mellon University).
