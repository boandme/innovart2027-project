// Syllables and lexical stress for MIT melody composition.
// Stress comes from the CMU Pronouncing Dictionary (passed in, so this file stays client-safe);
// unknown words fall back to spelling rules and are flagged so a caregiver can correct them.

export type Stress = 0 | 1 | 2;
export type Syllable = {
  text: string;      // written chunk shown to the person, e.g. "cof"
  word: number;      // index of the word in the phrase
  stress: Stress;    // lexical stress from the dictionary (1 primary, 2 secondary, 0 none)
  high: boolean;     // sung on the high note
};
export type WordInfo = { text: string; source: "dictionary" | "spelling"; syllables: number; func: boolean };
export type Dict = Record<string, string>;

// Monosyllabic function words are normally unstressed in a phrase ("I want coffee": I is low).
export const FUNCTION_WORDS = new Set(
  ("a an the and or but if of to in on at by for from with as is am are was were be been being do does did " +
    "i me my mine you your yours he him his she her hers it its we us our they them their this that these those " +
    "can could will would shall should may might must have has had not no so than then there here up out off " +
    "just very too what who how when where").split(" "),
);

const VOWELS = "aeiouy";
const isVowel = (s: string, i: number) => {
  const c = s[i];
  if (c === "y") return i > 0 && !"aeiou".includes(s[i - 1] ?? "");
  return VOWELS.includes(c);
};

/** Vowel groups as [start, end) index pairs. */
function vowelGroups(w: string): [number, number][] {
  const g: [number, number][] = [];
  for (let i = 0; i < w.length; i++) {
    if (isVowel(w, i)) {
      const s = i;
      while (i + 1 < w.length && isVowel(w, i + 1)) i++;
      g.push([s, i + 1]);
    }
  }
  return g;
}

/** Syllable count from spelling only (used when the word is not in the dictionary). */
export function spellingSyllableCount(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  let g = vowelGroups(w);
  if (g.length > 1 && /[^aeiouyl]e$|[^aeiouy]es$|[^aeiouytd]ed$/.test(w)) g = g.slice(0, -1);
  if (g.length > 1 && /[^aeiouy]le$/.test(w)) return g.length; // "table" keeps the le syllable
  return Math.max(1, g.length);
}

const DIGRAPHS = ["th", "sh", "ch", "ph", "wh", "gh"];

/** Split a written word into exactly n display chunks using vowel groups and simple boundary rules. */
const ONSET2 = new Set(["bl", "br", "cl", "cr", "dr", "fl", "fr", "gl", "gr", "pl", "pr", "sc", "sk", "sl", "sm", "sn", "sp", "st", "sw", "tr", "tw", "qu", "wr", "kn"]);
export function splitWritten(word: string, n: number): string[] {
  if (n <= 1 || word.length <= 1) return [word];
  const lower = word.toLowerCase();
  let g = vowelGroups(lower);
  // drop a silent final e group
  if (g.length > n && /[^aeiouy]e$/.test(lower) && g[g.length - 1][0] === lower.length - 1) g = g.slice(0, -1);
  // too many groups: merge the closest pair
  while (g.length > n) {
    let best = 0, gap = Infinity;
    for (let i = 0; i < g.length - 1; i++) {
      const d = g[i + 1][0] - g[i][1];
      if (d < gap) { gap = d; best = i; }
    }
    g.splice(best, 2, [g[best][0], g[best + 1][1]]);
  }
  // too few groups: split the longest multi-letter vowel group ("maria" -> ma-ri-a)
  // prefer a pair that is two sounds ("i-a" in Maria, "i-e" in eightieth) over one that is one ("ei", "ou")
  const HIATUS = /^(ia|io|ie|eo|ea|ua|uo|ue|oe|ui|iu)/;
  while (g.length < n) {
    let best = -1, len = 1;
    g.forEach(([s, e], i) => { if (e - s > len) { len = e - s; best = i; } });
    const h = g.findIndex(([s, e]) => e - s >= 2 && HIATUS.test(lower.slice(s, e)));
    if (h >= 0) best = h;
    if (best < 0) break;
    const [s, e] = g[best];
    g.splice(best, 1, [s, s + 1], [s + 1, e]);
  }
  if (g.length < 2) return [word];
  const cuts: number[] = [];
  for (let i = 0; i < g.length - 1; i++) {
    const a = g[i][1], b = g[i + 1][0], k = b - a;
    let cut: number;
    if (k <= 1) cut = a;                                   // V-CV / V-V
    else if (k === 2 && DIGRAPHS.includes(lower.slice(a, b))) cut = a; // keep "th" together
    else if (lower.slice(a, a + 2) === "ck" || lower.slice(a, a + 2) === "ng") cut = a + 2;
    else {
      // never cut inside "gh", "th", "ch"...: after the last one when letters follow ("daugh-ter", "bath-room",
      // "birth-day"), before it when it ends the cluster ("kit-chen")
      let d = -1;
      for (let j = a; j < b - 1; j++) if (DIGRAPHS.includes(lower.slice(j, j + 2))) d = j;
      // three or more consonants: the next syllable starts with the last one, or the last two when they can start
      // an English word ("gran-dma" is "grand-ma", "chil-dren", "hun-dred")
      cut = d >= 0 ? (d + 2 < b ? d + 2 : d) : k >= 3 ? b - (ONSET2.has(lower.slice(b - 2, b)) ? 2 : 1) : a + 1; // VC-CV
    }
    cuts.push(cut);
  }
  const out: string[] = [];
  let prev = 0;
  for (const c of cuts) { out.push(word.slice(prev, c)); prev = c; }
  out.push(word.slice(prev));
  return out.filter((x) => x.length > 0);
}

/** Stress digits from an ARPAbet string, e.g. "K AA1 F IY0" -> [1, 0]. */
export function stressPattern(arpabet: string): Stress[] {
  return arpabet.split(" ").filter((p) => /\d$/.test(p)).map((p) => Number(p.slice(-1)) as Stress);
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** Whole numbers up to 9999 as words, so "I need 2 pills" is sung "I need two pills" instead of losing the number. */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + numberWords(n % 100) : "");
  return numberWords(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + numberWords(n % 1000) : "");
}
const ORD: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
/** "80th" is "eightieth", "21st" "twenty first": the last word of the number becomes its ordinal. */
export function ordinalWords(n: number): string {
  const w = numberWords(n).split(" ");
  const last = w.pop()!;
  const o = ORD[last] ?? (last.endsWith("y") ? last.slice(0, -1) + "ieth" : last + "th");
  return [...w, o].join(" ");
}
/** "1990s" is "nineteen nineties". */
const decade = (century: number, tens: number) => `${numberWords(century)} ${TENS[tens].slice(0, -1)}ies`;

/** Spoken forms for written short forms that a dictionary lookup would get wrong. */
const SPOKEN: Record<string, string> = { dr: "doctor", mr: "mister", mrs: "missus", ok: "okay", tv: "tee vee" };

/** MIT works on short phrases; a longer one would lose its end from the melody, so the studio asks for a shorter one. */
export const MAX_WORDS = 16;

export function tokenize(text: string): string[] {
  return text
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    // phone and emergency numbers are said digit by digit ("call 911" is "nine one one", not "nine hundred eleven")
    .replace(/\b\d{3}[-. ]\d{3}[-. ]\d{4}\b|\b\d{3}[-.]\d{4}\b|(?<=\b(?:call|dial|ring|phone)\s+)\d{3}\b|\b911\b/gi, (n: string) => [...n.replace(/\D/g, "")].map((x) => ONES[Number(x)]).join(" "))
    .replace(/\b(\d{1,3}),(\d{3})\b/g, "$1$2")
    .replace(/\b(1[0-9])([1-9])0'?s\b/g, (_, c, t) => decade(Number(c), Number(t)))
    .replace(/\b(\d{1,4})(st|nd|rd|th)\b/gi, (_, d) => ordinalWords(Number(d)))
    .replace(/\$(\d{1,4})\b/g, (_, d) => `${numberWords(Number(d))} ${Number(d) === 1 ? "dollar" : "dollars"}`)
    .replace(/\b(\d{1,4})\s?%/g, (_, d) => `${numberWords(Number(d))} percent`)
    .replace(/\b(\d{1,4})\.(\d{1,3})\b/g, (_, a, b: string) => `${numberWords(Number(a))} point ${[...b].map((x) => ONES[Number(x)]).join(" ")}`)
    .replace(/\b(\d{1,2})(?::(\d{2}))?\s?([ap])\.?m\b\.?/gi, (_, h, m, ap: string) => `${numberWords(Number(h))}${m && Number(m) ? (Number(m) < 10 ? " oh " : " ") + numberWords(Number(m)) : ""} ${ap.toLowerCase() === "a" ? "ay" : "pee"} em`)
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => `${numberWords(Number(h))} ${Number(m) === 0 ? "o'clock" : Number(m) < 10 ? "oh " + numberWords(Number(m)) : numberWords(Number(m))}`)
    // a height: "5'6"" is "five foot six", "6'" is "six feet"
    .replace(/\b(\d)'\s?(\d{1,2})(?:"|'')?/g, (_, f, i) => `${numberWords(Number(f))} foot ${numberWords(Number(i))}`)
    .replace(/\b(\d)'(?![A-Za-z])/g, (_, f) => `${numberWords(Number(f))} ${f === "1" ? "foot" : "feet"}`)
    .replace(/\b\d{1,4}\b/g, (d) => numberWords(Number(d)))
    .replace(/\b(Dr|Mr|Mrs|OK|TV)\b\.?/gi, (_, w: string) => SPOKEN[w.toLowerCase()])
    // "St." before a name is Saint ("St. Louis"), after one it is Street ("Oak St.")
    .replace(/\bSt\.?(?=\s+[A-Z])/g, "Saint")
    .replace(/(?<=[A-Za-z]\s+)St\b\.?/g, "Street")
    .split(/[\s\-–—/]+/)
    .map((t) => t.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ""))
    .filter((t) => /[A-Za-z]/.test(t));
}

/**
 * Turn a phrase into MIT syllables. Rules (Norton et al. 2009): stressed syllables high,
 * unstressed low. Phrase-level: function words are low; if nothing is high, the last
 * word's stressed syllable is raised. `highOverride` (syllable indices) replaces the result.
 */
export function analyzePhrase(text: string, dict: Dict, highOverride?: number[]): { syllables: Syllable[]; words: WordInfo[] } {
  const tokens = tokenize(text).slice(0, MAX_WORDS);
  const syllables: Syllable[] = [];
  const words: WordInfo[] = [];
  tokens.forEach((tok, wi) => {
    const key = tok.toLowerCase();
    const pron = dict[key];
    let stress: Stress[];
    let source: WordInfo["source"] = "dictionary";
    if (pron) stress = stressPattern(pron);
    else {
      source = "spelling";
      const n = spellingSyllableCount(key);
      stress = Array.from({ length: n }, (_, i) => ((n <= 2 ? i === 0 : i === n - 2) ? 1 : 0) as Stress);
    }
    if (stress.length === 0) stress = [1];
    const func = FUNCTION_WORDS.has(key) && tokens.length > 1;
    // "doesn't", "didn't", "couldn't": the second syllable is the "n't" ("does-n't", not "do-esn't")
    const nt = /^(.+)(n't)$/i.exec(tok);
    let chunks = nt && stress.length === 2 ? [nt[1], nt[2]] : splitWritten(tok, stress.length);
    // if the written split could not match, cut the text further rather than leave a syllable with no text:
    // an initialism letter by letter ("ASAP"), then at a capital inside the word ("McDonald's"), then the longest piece near its middle
    if (chunks.length < stress.length && /^[A-Z]+$/.test(tok) && tok.length === stress.length) chunks = [...tok];
    while (chunks.length < stress.length) {
      const cap = chunks.findIndex((c) => /[a-z][A-Z]/.test(c));
      if (cap >= 0) {
        const at = chunks[cap].search(/(?<=[a-z])[A-Z]/);
        chunks.splice(cap, 1, chunks[cap].slice(0, at), chunks[cap].slice(at));
        continue;
      }
      let li = -1;
      chunks.forEach((c, i) => { if (c.replace(/'/g, "").length >= 2 && (li < 0 || c.length > chunks[li].length)) li = i; });
      if (li < 0) { chunks.push("·"); continue; }
      const c = chunks[li], mid = Math.round(c.length / 2);
      let at = mid;
      for (let d = 0; d < c.length; d++) { if (mid + d < c.length && /[aeiouy]/i.test(c[mid + d]) && mid + d > 0) { at = mid + d; break; } if (mid - d > 0 && /[aeiouy]/i.test(c[mid - d])) { at = mid - d; break; } }
      if (c[at - 1] === "'" || c[at] === "'") at = mid;
      chunks.splice(li, 1, c.slice(0, at), c.slice(at));
    }
    while (chunks.length > stress.length) { const last = chunks.pop()!; chunks[chunks.length - 1] += last; }
    stress.forEach((s, si) => {
      const lexical = func ? 0 : s;
      syllables.push({ text: chunks[si], word: wi, stress: lexical as Stress, high: lexical === 1 });
    });
    words.push({ text: tok, source, syllables: stress.length, func });
  });
  if (syllables.length && !syllables.some((s) => s.high)) {
    // raise the last word that carries meaning: in "I can do it" that is "do", not "it"
    const WEAK = new Set(["it", "me", "him", "her", "us", "them", "a", "an", "the", "to", "of", "my"]);
    let lastWord = syllables[syllables.length - 1].word;
    for (let w = lastWord; w >= 0; w--) if (!WEAK.has((words[w]?.text ?? "").toLowerCase().replace(/[^a-z']/g, ""))) { lastWord = w; break; }
    const inLast = syllables.map((s, i) => ({ s, i })).filter((x) => x.s.word === lastWord);
    const pick = inLast.find((x) => x.s.stress === 1) ?? inLast[0];
    if (pick) syllables[pick.i].high = true;
  }
  if (highOverride && highOverride.length) {
    const set = new Set(highOverride);
    syllables.forEach((s, i) => (s.high = set.has(i)));
  }
  return { syllables, words };
}
