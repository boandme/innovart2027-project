"use client";
import { apiFetch } from "@/lib/api-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Score } from "@/lib/compose";
import { MAX_WORDS, tokenize, type Syllable, type WordInfo } from "@/lib/syllables";
import { STEPS, stepById, type StepId } from "@/lib/steps";

/** True on phone-width screens, where the ribbon needs a taller drawing and bigger syllables to stay readable. */
function useNarrow(max = 640) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(`(max-width: ${max}px)`);
    const on = () => setNarrow(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [max]);
  return narrow;
}
import { load, save, uid, decodePlan, restorePhrase, type State, type Phrase } from "@/lib/store";
import { audio, getMic, playGuide, record, speak, tick, type Recorder } from "@/lib/audio";
import { scoreAttempt, type Attempt } from "@/lib/score";
import { ribbonPoints, mapTaps, type RibbonPoint } from "@/lib/ribbon";
import { exampleOptions } from "@/lib/example";
import { synthAttempt } from "@/lib/synth";
import { track, voicedMask, median, downsample, yin } from "@/lib/pitch";
import { semitones } from "@/lib/compose";
import { noteName, VOICE_PRESETS } from "@/lib/notes";
import { Ribbon } from "@/components/Ribbon";
import { Meter } from "@/components/Meter";
import { nextMove } from "@/lib/next";

type Composed = { syllables: Syllable[]; words: WordInfo[]; score: Score };
type Phase = "idle" | "listen" | "wait" | "record" | "analyzing" | "result" | "calibrate";
type Result = { attempt: Attempt; points: RibbonPoint[]; taps: number[]; example: boolean; step: StepId };

const TEMPOS = [{ label: "Slow", sps: 0.7 }, { label: "Steady", sps: 1 }, { label: "Quicker", sps: 1.4 }];

export default function Studio() {
  const params = useSearchParams();
  const [st, setSt] = useState<State | null>(null);
  const [planNote, setPlanNote] = useState<string | null>(null);
  const [phraseId, setPhraseId] = useState<string>("");
  const [composed, setComposed] = useState<Composed | null>(null);
  const [composeErr, setComposeErr] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [active, setActive] = useState(-1);
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [tapFlash, setTapFlash] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [level, setLevel] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [micErr, setMicErr] = useState<string | null>(null);
  const [newText, setNewText] = useState("");
  const [newQ, setNewQ] = useState("");
  // the last phrase removed, so a slip of the hand can be undone
  const [removed, setRemoved] = useState<{ phrase: Phrase; index: number } | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (removed) undoRef.current?.focus(); }, [removed]);
  const [calib, setCalib] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<Recorder | null>(null);
  const tapsRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);
  const timers = useRef<number[]>([]);
  const runRef = useRef(0);
  const padRef = useRef<HTMLButtonElement>(null);
  const narrow = useNarrow();
  const liveRef = useRef<RibbonPoint[]>([]);
  const [live, setLive] = useState<RibbonPoint[]>([]);

  // load state (and a therapist's plan from the URL)
  useEffect(() => {
    let s = load();
    const plan = params.get("plan");
    if (plan) {
      const p = decodePlan(plan);
      if (p) {
        s = { ...s, name: p.name ?? s.name, phrases: p.phrases, settings: { ...s.settings, ...p.settings } };
        save(s);
        setPlanNote(`Loaded ${p.phrases.length} phrase${p.phrases.length === 1 ? "" : "s"}${p.name ? ` for ${p.name}` : ""} from your therapist's link.`);
      } else setPlanNote("That practice link could not be read. Your saved phrases are shown instead.");
    }
    setSt(s);
    setPhraseId(params.get("phrase") ?? s.phrases[0]?.id ?? "");
  }, [params]);

  const update = useCallback((f: (s: State) => State) => setSt((prev) => { if (!prev) return prev; const n = f(prev); save(n); return n; }), []);
  const phrase: Phrase | undefined = st?.phrases.find((p) => p.id === phraseId) ?? st?.phrases[0];
  const settings = st?.settings;
  const step = stepById(settings?.step ?? "unison");

  // compose again whenever the phrase, tempo or stress override changes
  useEffect(() => {
    if (!phrase || !settings) return;
    let alive = true;
    setComposeErr(null);
    apiFetch("/api/compose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: phrase.text, sps: settings.sps, high: phrase.high }) })
      .then(async (r) => { const j = await r.json(); if (!alive) return; if (!r.ok) { setComposeErr(j.error ?? "Could not compose that phrase."); setComposed(null); } else setComposed(j); })
      .catch(() => alive && setComposeErr("Could not reach the composer. Check your connection and try again."));
    return () => { alive = false; };
  }, [phrase?.text, phrase?.high?.join(","), settings?.sps]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearTimers = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; cancelAnimationFrame(rafRef.current); };
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => { clearTimers(); recRef.current?.close(); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  // live pitch: run YIN on the newest microphone buffer and draw it while the person sings
  const sampleLive = (tScore: number) => {
    const rec = recRef.current;
    if (!rec || !st) return;
    const buf = rec.latest();
    if (!buf) return;
    const last = liveRef.current[liveRef.current.length - 1];
    if (last && tScore - last.t < 0.03) return;
    let e = 0; for (let i = 0; i < buf.length; i++) e += buf[i] * buf[i];
    const rms = Math.sqrt(e / buf.length);
    let stv: number | null = null;
    if (rms > 0.01) {
      const { y, sr } = downsample(buf, rec.sr);
      const r = yin(y, sr);
      if (r.f0 && r.ap < 0.3) {
        stv = semitones(r.f0, st.settings.base);
        while (stv > 9) stv -= 12;
        while (stv < -6) stv += 12;
      }
    }
    liveRef.current = [...liveRef.current, { t: tScore, st: stv }];
    setLive(liveRef.current);
  };

  const follow = (t0: number, score: Score, extra = 0) => {
    const c = audio();
    const loop = () => {
      const t = c.currentTime - t0;
      setPlayhead(t >= -0.2 && t <= score.total + 0.2 ? Math.max(0, t) : null);
      setActive(score.notes.findIndex((n) => t >= n.start && t < n.start + n.dur));
      if (recRef.current) { setLevel(recRef.current.level()); if (t >= 0) sampleLive(t); }
      if (t < score.total + extra) rafRef.current = requestAnimationFrame(loop);
      else { setActive(-1); setPlayhead(null); }
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const finish = useCallback((example = false, data?: { samples: Float32Array; sr: number; taps: number[] }) => {
    if (!composed || !st) return;
    clearTimers();
    const rec = recRef.current;
    recRef.current = null;
    const run = runRef.current;
    const got = data ?? (rec ? { ...rec.stop(), taps: tapsRef.current.slice() } : null);
    if (!got) { setPhase("idle"); return; }
    setPhase("analyzing"); setActive(-1); setPlayhead(null);
    window.setTimeout(() => {
      if (run !== runRef.current) return;
      const attempt = scoreAttempt(got.samples, got.sr, composed.score, st.settings.base, got.taps, { pitchFeedback: st.settings.pitchFeedback });
      const points = ribbonPoints(attempt, composed.score);
      const taps = mapTaps(attempt, composed.score);
      setResult({ attempt, points, taps, example, step: st.settings.step });
      setPhase("result");
      if (!example && attempt.span) {
        update((s) => ({
          ...s,
          attempts: [...s.attempts, {
            id: uid(), phraseId: phrase!.id, text: phrase!.text, at: new Date().toISOString(), step: s.settings.step,
            melody: attempt.melody, beat: attempt.beat, together: attempt.together, stepSemis: attempt.step === null ? null : +attempt.step.toFixed(2),
            ribbon: points.filter((_, i) => i % 2 === 0), total: composed.score.total,
          }],
        }));
      }
    }, 30);
  }, [composed, st, phrase, update]);

  const beginRecording = (score: Score, withGuideAt?: number) => {
    const rec = record(streamRef.current!);
    recRef.current = rec; tapsRef.current = []; setTapCount(0);
    liveRef.current = []; setLive([]);
    setPhase("record");
    // move focus to the tap pad so the space bar taps instead of pressing another button
    window.setTimeout(() => padRef.current?.focus(), 60);
    if (withGuideAt !== undefined) {
      follow(withGuideAt, score, 1.0);
      later(() => finish(), (withGuideAt - audio().currentTime + score.total + 1.2) * 1000);
    } else {
      // your turn: stop after a long silence once the voice has started, or at the time limit
      const limit = score.total * 2.2 + 2.5;
      let heard = false, quietSince = 0, firstVoice = 0;
      const c = audio();
      const startT = c.currentTime;
      const watch = () => {
        if (!recRef.current) return;
        const lv = recRef.current.level();
        setLevel(lv);
        const t = c.currentTime - startT;
        if (lv > 0.02) { if (!heard) firstVoice = t; heard = true; quietSince = t; }
        if (heard) sampleLive(t - firstVoice);
        if ((heard && t - quietSince > 1.6 && t > 1) || t > limit) { finish(); return; }
        rafRef.current = requestAnimationFrame(watch);
      };
      rafRef.current = requestAnimationFrame(watch);
    }
  };

  const start = async () => {
    setLeftPage(false);
    if (!composed || !st) return;
    setMicErr(null); setResult(null);
    runRef.current++;
    try {
      if (!streamRef.current) streamRef.current = await getMic();
    } catch {
      setMicErr("The microphone is blocked or missing. Allow microphone access in your browser, or try the example attempt below.");
      return;
    }
    audio();
    const score = composed.score, base = st.settings.base, vol = st.settings.guideVolume;
    if (step.together) {
      const t0 = playGuide(score, base, { mode: step.guide === "hum" ? "hum" : "sing", volume: vol, fadeAt: step.fade ? 0.45 : undefined, ticks: true, startIn: 0.9 });
      beginRecording(score, t0);
    } else if (step.guide === "sing") {
      setPhase("listen");
      const t0 = playGuide(score, base, { mode: "sing", volume: vol, ticks: true, startIn: 0.3 });
      follow(t0, score);
      const after = (t0 - audio().currentTime + score.total) * 1000 + 200;
      later(() => {
        setPhase("wait");
        let left = Math.ceil(step.wait);
        setCountdown(left);
        const tickDown = () => {
          left -= 1; setCountdown(left);
          if (left <= 0) { tick(undefined, 0.2); beginRecording(score); } else later(tickDown, 1000);
        };
        if (step.wait >= 1) later(tickDown, 1000); else later(() => { tick(undefined, 0.2); beginRecording(score); }, step.wait * 1000);
      }, after);
    } else {
      setPhase("listen");
      await speak(phrase?.question || "What would you like to say?");
      later(() => { tick(undefined, 0.2); beginRecording(score); }, 300);
    }
  };

  // Leaving the page mid-attempt (a call, another app, the screen locking) would save a broken attempt to the log a therapist reads.
  const [leftPage, setLeftPage] = useState(false);
  useEffect(() => {
    if (phase !== "listen" && phase !== "wait" && phase !== "record") return;
    const vis = () => {
      if (document.visibilityState !== "hidden") return;
      clearTimers(); runRef.current++; recRef.current?.close(); recRef.current = null;
      setPhase("idle"); setActive(-1); setPlayhead(null); setLeftPage(true);
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  });

  const stopNow = () => { if (phase === "record") finish(); else { clearTimers(); runRef.current++; recRef.current?.close(); recRef.current = null; setPhase("idle"); setActive(-1); setPlayhead(null); } };

  const [exampleMistake, setExampleMistake] = useState<string | null>(null);
  const exampleAttempt = (mistake = false) => {
    if (!composed || !st) return;
    clearTimers(); runRef.current++;
    const ex = exampleOptions(composed.score, st.settings.base, mistake);
    setExampleMistake(ex.wrong);
    const a = synthAttempt(composed.score, ex.options);
    finish(true, a);
  };

  const onTap = useCallback(() => {
    if (phase !== "record" || !recRef.current) return;
    tapsRef.current.push(audio().currentTime - recRef.current.t0);
    setTapCount(tapsRef.current.length);
    setTapFlash((x) => x + 1);
  }, [phase]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (phase === "record") { e.preventDefault(); onTap(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [phase, onTap]);

  // when an attempt ends, the Start/Stop controls are replaced: put focus on the suggestion so keyboard and screen-reader users land there
  const nextHeadRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (phase === "result") nextHeadRef.current?.focus({ preventScroll: true }); }, [phase]);

  const calibrate = async () => {
    setCalib(null); setMicErr(null);
    try { if (!streamRef.current) streamRef.current = await getMic(); } catch { setMicErr("The microphone is blocked or missing, so I can't find your note. Pick a voice range instead."); return; }
    setPhase("calibrate");
    const rec = record(streamRef.current);
    later(() => {
      const { samples, sr } = rec.stop();
      const fr = track(samples, sr); const v = voicedMask(fr);
      const f0s = fr.filter((_, i) => v[i]).map((f) => f.f0 as number);
      setPhase("idle");
      if (f0s.length < 40) { setCalib("I couldn't hear a steady hum. Try again a little louder, or pick a voice range."); return; }
      const base = Math.round(Math.min(330, Math.max(80, median(f0s))));
      update((s) => ({ ...s, settings: { ...s.settings, base } }));
      setCalib(`Your comfortable note is about ${noteName(base)} (${base} Hz). The low note is set there; the high note is a minor third above.`);
    }, 3200);
  };

  const toggleHigh = (i: number) => {
    if (!composed || !phrase) return;
    const highs = composed.syllables.map((s, k) => (k === i ? !s.high : s.high)).map((h, k) => (h ? k : -1)).filter((k) => k >= 0);
    update((s) => ({ ...s, phrases: s.phrases.map((p) => (p.id === phrase.id ? { ...p, high: highs.length ? highs : undefined } : p)) }));
    setResult(null);
  };

  const [addErr, setAddErr] = useState<string | null>(null);
  const addPhrase = (e: React.FormEvent) => {
    e.preventDefault();
    const t = newText.trim();
    if (!t) return;
    const n = tokenize(t).length;
    if (n === 0) return setAddErr("There are no words to sing in that phrase. Type it in letters or numbers.");
    if (n > MAX_WORDS) return setAddErr(`That phrase has ${n} words. Singing works best with short phrases: split it into phrases of ${MAX_WORDS} words or fewer.`);
    setAddErr(null);
    const id = uid();
    update((s) => ({ ...s, phrases: [...s.phrases, { id, text: t.slice(0, 120) }] }));
    setPhraseId(id); setNewText(""); setResult(null); setRemoved(null);
  };

  const stepIdx = STEPS.findIndex((s) => s.id === step.id);
  const guessed = composed?.words.filter((w) => w.source === "spelling") ?? [];
  const busy = phase !== "idle" && phase !== "result";
  const recentForPhrase = useMemo(() => st?.attempts.filter((a) => a.phraseId === phrase?.id).slice(-5).reverse() ?? [], [st, phrase]);

  if (!st || !settings) return <div className="mx-auto max-w-6xl px-4 py-16 text-muted">Loading your studio...</div>;

  const move = phase === "result" && result ? nextMove(result.attempt, result.step, { pitchFeedback: settings.pitchFeedback, sps: settings.sps }) : null;
  const setStep = (id: StepId) => { update((x) => ({ ...x, settings: { ...x.settings, step: id } })); setResult(null); setPhase("idle"); };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {planNote && <p className="mb-5 border-2 border-good bg-good-soft px-4 py-3 text-good" role="status">{planNote}</p>}

      {/* the practice itself comes first */}
      <section aria-label="Practice">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[17px] font-semibold text-muted">Step {step.n} of 6: {step.name}</p>
            <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">{phrase?.text ?? "Add a phrase"}</h1>
            <p className="mt-1 text-lg">{step.short}</p>
          </div>
        </div>

        <div className="mt-5">
          {composed ? (
            <Ribbon notes={composed.score.notes} total={composed.score.total} interval={composed.score.interval} active={active} playhead={playhead} height={narrow ? 460 : 280} labelSize={narrow ? (composed.score.notes.length > 6 ? 44 : 62) : composed.score.notes.length > 9 ? 26 : 34}
              points={phase === "result" ? result?.points : phase === "record" ? live : undefined} taps={phase === "result" ? result?.taps : undefined}
              statuses={phase === "result" && result ? composed.score.notes.map((_, k) => {
                const tr = result.attempt.transitions.find((t) => t.to === k);
                if (k === 0) return result.attempt.syllables[0]?.heard ? true : null;
                return tr ? tr.ok : null;
              }) : undefined} />
          ) : (
            <div className="flex h-40 items-center justify-center text-muted">{composeErr ?? "Writing the melody..."}</div>
          )}
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted">
            <span><span className="font-bold text-high">Bold</span> syllables go on the high note</span>
            <span><span className="text-low">plain</span> ones on the low note</span>
            {phase === "result" && <><span><span className="inline-block h-1 w-6 bg-ink align-middle" /> your voice</span><span><span className="inline-block h-3 w-3 rounded-full bg-good align-middle" /> your taps</span><span><span className="inline-block h-3.5 w-7 rounded-full border-[3px] border-good align-middle" /> note reached</span><span><span className="inline-block h-3.5 w-7 rounded-full border-[3px] border-dashed border-[#8a4b00] align-middle" /> note missed</span></>}
          </p>
        </div>

        <div className="mt-6 grid items-center gap-6 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div aria-live="polite" className="min-h-14">
              {phase === "idle" && step.guide === "none" && phrase && !phrase.question && (
                <form className="mb-3" onSubmit={(e) => { e.preventDefault(); const q = newQ.trim(); if (!q) return; update((s) => ({ ...s, phrases: s.phrases.map((p) => (p.id === phrase.id ? { ...p, question: q.slice(0, 160) } : p)) })); setNewQ(""); }}>
                  <label htmlFor="newq" className="block text-[15px]">This phrase has no question yet, so the guide asks &ldquo;What would you like to say?&rdquo;. A question it answers works better:</label>
                  <div className="mt-2 flex gap-2">
                    <input id="newq" value={newQ} onChange={(e) => setNewQ(e.target.value)} maxLength={160} placeholder="e.g. Who is at the door?" className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-ink bg-white px-5 py-2 text-lg" />
                    <button className="btn btn-ghost" type="submit">Save</button>
                  </div>
                </form>
              )}
              {phase === "idle" && leftPage && <p className="mb-2 text-lg font-semibold" role="status">That attempt stopped when you left the page, so it was not saved.</p>}
              {phase === "idle" && <p className="text-xl">{step.together ? "Press Start. The guide begins after a short count, and you join in." : step.guide === "none" ? "Press Start to hear the question, then answer with the phrase." : "Press Start to listen. Your turn comes right after."}</p>}
              {phase === "listen" && <p className="text-xl font-semibold">{step.guide === "none" ? "Listen to the question..." : "Listen..."}</p>}
              {phase === "wait" && <p className="text-xl font-semibold">Hold it in your head... {countdown > 0 ? countdown : ""}</p>}
              {phase === "record" && <p className="text-xl font-semibold text-high">{step.together ? "Sing along and tap each syllable" : "Your turn: sing it and tap each syllable"} <span className="tabular text-muted">· taps {tapCount}</span></p>}
              {phase === "analyzing" && <p className="text-xl text-muted">Listening back...</p>}
              {phase === "result" && result && <p className="text-xl font-semibold">{result.attempt.tips[0]}</p>}
              {phase === "record" && <div className="mt-2 h-2 w-48 bg-line" aria-hidden="true"><div className="h-2 bg-ink" style={{ width: `${Math.min(100, level * 900)}%` }} /></div>}
              {micErr && <p className="mt-2 bg-warn-soft px-3 py-2 text-[15px] text-warn" role="alert">{micErr}</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {!busy ? (
                <button className="btn btn-primary min-w-40 !min-h-16 text-xl" onClick={start} disabled={!composed}>{phase === "result" ? "Try again" : "Start"}</button>
              ) : (
                <button className="btn btn-ghost min-w-40 !min-h-16 text-xl" onClick={stopNow} disabled={phase === "analyzing"}>{phase === "record" ? "I'm done" : "Stop"}</button>
              )}
              {!busy && phrase && <button className="btn btn-ghost" onClick={() => void speak(phrase.text)}>Hear the words spoken</button>}
            </div>
            {step.together && phase === "idle" && <p className="mt-3 text-[15px] text-muted">Headphones help in the sing-together steps, so the microphone hears your voice and not the guide.</p>}
            {phase === "idle" && composed && (
              <p className="mt-2 text-[15px] text-muted">
                No microphone, or just looking?{" "}
                <button type="button" className="inline-block min-h-11 py-2 font-semibold text-ink underline underline-offset-4 hover:decoration-2" onClick={() => exampleAttempt(false)}>See an example attempt</button>
                {" "}or{" "}
                <button type="button" className="inline-block min-h-11 py-2 font-semibold text-ink underline underline-offset-4 hover:decoration-2" onClick={() => exampleAttempt(true)}>one with a mistake</button>
                {" "}of this phrase, sung by a synthesized voice.
              </p>
            )}
          </div>
          <button type="button" ref={padRef} onPointerDown={(e) => { e.preventDefault(); onTap(); }} disabled={phase !== "record"}
            className={`relative mx-auto flex h-36 w-36 touch-manipulation flex-col items-center justify-center rounded-full border-4 text-xl font-semibold ${phase === "record" ? "border-good bg-good-soft text-good" : "border-line bg-white text-muted"}`}>
            {tapFlash > 0 && phase === "record" && <span key={tapFlash} className="pulse pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />}
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className="mb-1"><circle cx="17" cy="17" r="6" fill="currentColor" /><circle cx="17" cy="17" r="13" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            Tap{" "}<span className="text-sm font-normal">or space bar</span><span className="sr-only">, once per syllable</span>
          </button>
        </div>
      </section>

      {move && (
        <section className="card mt-8 pt-4" aria-labelledby="next-h">
          <h2 id="next-h" ref={nextHeadRef} tabIndex={-1} className="text-lg font-semibold text-muted">What next</h2>
          <p className="mt-1 text-2xl font-semibold">{move.text}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {move.kind === "advance" && <button className="btn btn-primary" onClick={() => setStep(move.to)}>Go to step {stepById(move.to).n}</button>}
            {move.kind === "back" && <button className="btn btn-primary" onClick={() => setStep(move.to)}>Go back to step {stepById(move.to).n}</button>}
            {move.kind === "slower" && <button className="btn btn-primary" onClick={() => { update((x) => ({ ...x, settings: { ...x.settings, sps: 0.7 } })); setResult(null); setPhase("idle"); }}>Use the slow pace</button>}
            {(move.kind === "retry" || move.kind === "done") && <button className="btn btn-primary" onClick={start}>Try again</button>}
          </div>
          <p className="mt-2 text-[15px] text-muted">A suggestion for practice. Your speech therapist&apos;s plan comes first.</p>
        </section>
      )}

      {phase === "result" && result && (
        <section className="mt-8 space-y-5" aria-label="How it went">
          {result.example && <p className="bg-low-soft px-4 py-3 text-[15px] text-low">This is an example attempt made with a synthesized voice{exampleMistake ? `, which sang "${exampleMistake}" on the low note instead of the high one` : ""}, so you can see the feedback without a microphone. It is not saved.</p>}
          <div className="grid gap-6 sm:grid-cols-3">
            <Meter name="Melody" value={result.attempt.melody} hint={!settings.pitchFeedback ? "Melody feedback is off." : result.attempt.step !== null ? `Your step from low to high: ${Math.abs(result.attempt.step) < 0.05 ? "0.0" : result.attempt.step.toFixed(1)} semitones (guide: 3).` : "Steps up and down on the right syllables."} />
            <Meter name="Beat" value={result.attempt.beat} hint={result.attempt.tempo ? `Even taps, at your own speed${result.attempt.tempo > 1.25 ? " (slower than the guide, which is fine)" : ""}.` : "Tap once per syllable."} />
            <Meter name="Together" value={result.attempt.together} hint="Voice and taps landing at the same time." />
          </div>
          {result.attempt.tips.length > 1 && (
            <div>
              <h2 className="text-lg font-semibold">More to try</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">{result.attempt.tips.slice(1).map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          )}
          <details className="text-[15px]">
            <summary className="cursor-pointer font-semibold hover:underline">What I measured</summary>
            <p className="mt-2 text-muted">Heard {result.attempt.heardSyllables} of {composed?.score.notes.length} syllables with a clear pitch; found {result.attempt.nuclei.length} sung syllables and {result.attempt.taps.length} taps; aligned by {result.attempt.alignment === "nuclei" ? "your syllables" : result.attempt.alignment === "time" ? "time (syllable count did not match)" : "nothing (no voice)"}. Melody is judged by the direction of each step relative to your own voice, so any key and any octave counts.</p>
          </details>
        </section>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section className="card min-w-0 pt-4" aria-labelledby="ph-h">
          <h2 id="ph-h" className="text-2xl font-semibold">{st.name ? `${st.name}'s phrases` : "Phrases"}</h2>
          <ul className="mt-3 space-y-2" aria-label="Choose a phrase">
            {st.phrases.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <button aria-pressed={p.id === phrase?.id} disabled={busy}
                  onClick={() => { setPhraseId(p.id); setResult(null); setPhase("idle"); }}
                  className={`min-h-12 flex-1 rounded-full border-2 px-5 py-2 text-left text-lg ${p.id === phrase?.id ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                  {p.text}
                </button>
                {st.phrases.length > 1 && (
                  <button aria-label={`Remove ${p.text}`} disabled={busy} className="h-11 w-11 rounded-full text-xl text-muted hover:bg-high-soft hover:text-high"
                    onClick={() => { setRemoved({ phrase: p, index: st.phrases.indexOf(p) }); update((s) => ({ ...s, phrases: s.phrases.filter((x) => x.id !== p.id) })); }}>×</button>
                )}
              </li>
            ))}
          </ul>
          <div role="status" className="min-h-0">
            {removed && (
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
                <span>Removed &ldquo;{removed.phrase.text}&rdquo;.</span>
                <button ref={undoRef} type="button" className="btn btn-ghost" onClick={() => {
                  const { phrase: back, index } = removed;
                  update((s) => ({ ...s, phrases: restorePhrase(s.phrases, back, index) }));
                  setRemoved(null);
                }}>Put it back</button>
              </p>
            )}
          </div>
          {addErr && <p className="mt-3 font-semibold text-[#8a4b00]" role="alert">{addErr}</p>}
          <form onSubmit={addPhrase} className="mt-4 flex gap-2">
            <label htmlFor="newp" className="sr-only">New phrase</label>
            <input id="newp" value={newText} onChange={(e) => setNewText(e.target.value)} maxLength={120} placeholder="Add a phrase, e.g. Hi Jamal"
              className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-ink bg-white px-5 py-2 text-lg" />
            <button className="btn btn-ghost" type="submit">Add</button>
          </form>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2"><Link className="font-semibold underline underline-offset-4 hover:decoration-2" href="/songbook">Open the songbook</Link><Link className="font-semibold underline underline-offset-4 hover:decoration-2" href="/sheet">Print these as sheet music</Link></p>
        </section>

        <details className="card min-w-0 pt-4" open={!narrow}>
          <summary className="cursor-pointer text-2xl font-semibold hover:underline">Settings for the helper</summary>
          <div className="mt-4 space-y-6">
            <fieldset>
              <legend className="font-semibold">Support step</legend>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Support step">
                {STEPS.map((s) => (
                  <button key={s.id} disabled={busy} title={s.name} aria-label={`Step ${s.n}: ${s.name}`} aria-pressed={s.id === step.id}
                    onClick={() => setStep(s.id)}
                    className={`h-12 w-12 rounded-full border-2 text-lg font-semibold ${s.id === step.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{s.n}</button>
                ))}
              </div>
              <p className="mt-1 text-[15px] text-muted">{step.name}. Step 1 gives the most help, step 6 none.</p>
            </fieldset>

            {composed && (
              <div>
                <p className="font-semibold">High and low notes</p>
                <p className="text-[15px] text-muted">Tap a syllable to move it to the other note.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {composed.syllables.map((s, i) => (
                    <button key={i} type="button" disabled={busy} onClick={() => toggleHigh(i)}
                      className={`chip border-2 ${s.high ? "border-high bg-high-soft text-high" : "border-low bg-low-soft text-low"}`}>{s.text}{" "}<span className="ml-1 text-sm font-normal">{s.high ? "high" : "low"}</span><span className="sr-only"> note. Switch to {s.high ? "low" : "high"}.</span></button>
                  ))}
                  {phrase?.high && <button className="text-[15px] font-semibold underline" onClick={() => update((s) => ({ ...s, phrases: s.phrases.map((p) => (p.id === phrase.id ? { ...p, high: undefined } : p)) }))}>Reset to natural stress</button>}
                </div>
                {guessed.length > 0 && <p className="mt-2 bg-warn-soft px-3 py-2 text-[15px] text-warn">I guessed the stress for {guessed.map((w) => `“${w.text}”`).join(", ")} from its spelling. Say it aloud and tap a syllable if the high note is in the wrong place.</p>}
              </div>
            )}

            <div>
              <label htmlFor="voice" className="font-semibold">Low note</label>
              <div className="mt-1 flex flex-wrap gap-2">
                <select id="voice" disabled={busy} value={VOICE_PRESETS.some((v) => v.base === settings.base) ? settings.base : "custom"}
                  onChange={(e) => e.target.value !== "custom" && update((s) => ({ ...s, settings: { ...s.settings, base: Number(e.target.value) } }))}
                  className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-ink bg-white px-4 py-2">
                  {VOICE_PRESETS.map((v) => <option key={v.base} value={v.base}>{v.label} ({noteName(v.base)})</option>)}
                  {!VOICE_PRESETS.some((v) => v.base === settings.base) && <option value="custom">My note ({noteName(settings.base)})</option>}
                </select>
                <button className="btn btn-ghost" disabled={busy} onClick={calibrate}>{phase === "calibrate" ? "Hum now..." : "Find my note"}</button>
              </div>
              {phase === "calibrate" && <p className="mt-2 font-semibold" role="status">Hum one comfortable note for 3 seconds.</p>}
              {calib && <p className="mt-2 text-muted" role="status">{calib}</p>}
            </div>
            <fieldset>
              <legend className="font-semibold">Pace</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {TEMPOS.map((t) => (
                  <button key={t.sps} disabled={busy} aria-pressed={settings.sps === t.sps}
                    onClick={() => { update((s) => ({ ...s, settings: { ...s.settings, sps: t.sps } })); setResult(null); }}
                    className={`min-h-12 rounded-full border-2 px-5 ${settings.sps === t.sps ? "border-ink bg-ink font-semibold text-white" : "border-line bg-white hover:border-ink"}`}>{t.label}</button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="vol" className="font-semibold">Guide volume</label>
              <input id="vol" type="range" min={0.1} max={1} step={0.05} value={settings.guideVolume} disabled={busy}
                onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, guideVolume: Number(e.target.value) } }))} className="mt-1 h-11 w-full accent-[#16181d]" />
            </div>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={settings.pitchFeedback} disabled={busy} className="mt-1.5 h-5 w-5 accent-[#16181d]"
                onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, pitchFeedback: e.target.checked } }))} />
              <span><strong>Melody feedback</strong><br /><span className="text-[15px] text-muted">Turn off for rhythm-only practice if your therapist prefers it.</span></span>
            </label>
            {!busy && <button className="btn btn-ghost" onClick={() => exampleAttempt(false)} disabled={!composed}>See an example attempt</button>}
          </div>
        </details>
      </div>

      {recentForPhrase.length > 0 && (
        <section className="card mt-10 pt-4">
          <h2 className="text-2xl font-semibold">Recent attempts at this phrase</h2>
          <ul className="mt-2 divide-y divide-line">
            {recentForPhrase.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{new Date(a.at).toLocaleString()} · step {stepById(a.step).n}</span>
                <span className="tabular text-muted">melody {a.melody === null ? "–" : Math.round(a.melody * 100) + "%"} · beat {a.beat === null ? "–" : Math.round(a.beat * 100) + "%"}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
