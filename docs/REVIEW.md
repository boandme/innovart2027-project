# Review (strict judge pass)

Scores before fixes (1-10): Impact 8 · Creativity 9 · Execution 7 · Presentation 8.

Three biggest weaknesses and what I changed:
1. **No feedback while singing.** The voice appeared only after the attempt, so the demo had a dead moment and the
   person couldn't adjust mid-phrase. Fixed: live YIN on the newest microphone buffer draws the voice over the melody
   as they sing; the aligned line replaces it after analysis.
2. **The guide never says the words.** It sings on a vowel. Fixed partly: a "Hear the words spoken" button (browser
   speech synthesis) next to Start, plus syllable highlighting during the guide. A recorded family voice is listed under What's next.
3. **Syllable counting broke on a real browser microphone path** (8 found in a 6-syllable phrase). Fixed with a
   running-median level curve, short-gap filling and merging across shallow dips; regression test added.

Also fixed in this pass: Space no longer presses the focused button (focus moves to the tap pad), hydration warning on
the therapist page, mobile navigation labels, larger ribbons, -0.0 display.

Verification: `npm run build` passes; 28 Vitest tests pass; no keys or secrets in the repo; every reference opened
(NIDCD, Norton 2009, Zumbansen 2014, Siponkoski 2022, YIN paper PDF, de Jong & Wempe method page and DOI, CMUdict repo).
Gallery images were produced by the real analysis via Chromium's fake microphone (`scripts/shoot.mjs`).
