import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Hand, Home, Map, Play, RotateCcw, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Bot, Confetti, Modal, ProgressBar, Toggle, TopBar } from '../components/ui';
import { BotDock } from '../components/KeyBotToast';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { Hands } from '../components/Hands';
import { HubArt } from '../components/HubArt';
import { Art } from '../components/Art';
import { Playback, TypedLines } from '../components/Playback';
import { LESSONS, LESSON_BY_ID, UNITS, isUnlocked, lessonPic, lessonRoute, lessonStars, visibleLessons, type MapLesson } from '../lib/lessons';
import { FINGER_NAME, fingerOf, shiftFor } from '../lib/fingers';
import { KEYS, idForChar, typedChar } from '../lib/keys';
import { accuracyOf, wpm } from '../lib/adaptive';
import { actions, getState, lessonStarsOf, useStore } from '../lib/store';
import { getAttempt, saveAttempt, type Attempt, type Stroke } from '../lib/attempts';
import { useCapture, useKeys } from '../lib/input';
import { sfx, speak } from '../lib/audio';
import { go } from '../lib/router';
import { secVars } from '../lib/sections';
import { PRAISE, pickOne } from '../lib/content';

type Phase = 'ready' | 'play' | 'done';
interface Result { stars: number; wpm: number; acc: number; ms: number; missed: string[]; improved: boolean; best: number }

const keyName = (ch: string) => {
  const id = idForChar(ch);
  if (ch === ' ') return 'the Spacebar';
  if (!id) return ch;
  const k = KEYS[id];
  return k.kind === 'letter' ? ch.toUpperCase() : k.name;
};
/** The key to press for a character, and whether Shift is needed. */
function keyFor(ch: string | undefined) {
  if (!ch) return { id: null as string | null, shift: false };
  const id = idForChar(ch);
  if (!id) return { id: null, shift: false };
  const k = KEYS[id];
  const shift = k.kind === 'letter' ? ch !== ch.toLowerCase() : k.shift === ch;
  return { id, shift };
}

function NextLessonOf(l: MapLesson) {
  const list = visibleLessons(getState().settings.oneHand);
  const i = list.findIndex((x) => x.id === l.id);
  return i >= 0 ? list[i + 1] ?? null : null;
}

export function TypingLesson({ id }: { id: string | null }) {
  const lesson = id ? LESSON_BY_ID[id] : undefined;
  if (!lesson || lesson.type === 'game') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-[22px]">That lesson isn't here</h1>
        <button type="button" className="btn btn-primary mt-6" onClick={() => go(lesson ? lessonRoute(lesson) : '/path')}>Go to the lesson map</button>
      </div>
    );
  }
  return <LessonPlayer key={lesson.id} lesson={lesson} />;
}

function LessonPlayer({ lesson }: { lesson: MapLesson }) {
  const settings = useStore((s) => s.settings);
  const best = useStore((s) => s.path[lesson.id]);
  const starsMap = useStore((s) => s.path);
  const [phase, setPhase] = useState<Phase>('ready');
  const [paused, setPaused] = useState(false);
  const [li, setLi] = useState(0);
  const [typed, setTyped] = useState<{ ch: string; ok: boolean }[][]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [replay, setReplay] = useState<Attempt | null>(null);
  const [fire, setFire] = useState(0);
  const [line, setLine] = useState({ text: '', say: '' });
  const [misses, setMisses] = useState(0);
  const stats = useRef({ right: 0, wrong: 0, chars: 0, missed: new Set<string>() });
  const strokes = useRef<Stroke[]>([]);
  const t0 = useRef(0);
  const pausedMs = useRef(0);
  const pausedAt = useRef(0);
  const lastAt = useRef(0);
  const busy = useRef(false);
  useCapture(phase === 'play' && !paused);

  // a locked lesson can't be played from a typed-in address
  const list = visibleLessons(settings.oneHand);
  const idx = list.findIndex((l) => l.id === lesson.id);
  const open = idx < 0 || isUnlocked(list, idx, lessonStarsOf(getState()));

  useEffect(() => {
    const unit = UNITS[lesson.unit].title;
    if (lesson.type === 'intro' && lesson.newKeys.length) {
      const k = lesson.newKeys[0];
      const kid = idForChar(k);
      const f = kid ? fingerOf(kid) : null;
      const t = `${lesson.title}! ${lesson.newKeys.length > 1 ? 'These keys are' : 'This key is'} shown in yellow. ${f ? `Press it with your ${FINGER_NAME[f]}.` : ''}`;
      setLine({ text: t, say: t });
    } else if (lesson.type === 'story') {
      setLine({ text: 'Type the story, one sentence at a time.', say: 'Type the story, one sentence at a time.' });
    } else setLine({ text: `${unit}: ${lesson.title}. Type each line.`, say: `${lesson.title}. Type each line.` });
  }, [lesson]);

  const target = lesson.lines[li] ?? '';
  const cur = typed[li] ?? [];
  const nextChar = target[cur.length];
  const nk = keyFor(nextChar);
  const shiftKey = nk.id && nk.shift ? shiftFor(nk.id) : null;
  const finger = nk.id ? fingerOf(nk.id) : null;
  const elapsed = () => performance.now() - t0.current - pausedMs.current;

  const start = () => {
    stats.current = { right: 0, wrong: 0, chars: 0, missed: new Set() };
    strokes.current = [];
    setTyped(lesson.lines.map(() => []));
    setLi(0);
    setResult(null);
    setMisses(0);
    busy.current = false;
    t0.current = performance.now();
    lastAt.current = t0.current;
    pausedMs.current = 0;
    setPaused(false);
    setPhase('play');
  };

  const finish = () => {
    const s = stats.current;
    const ms = Math.round(elapsed());
    const acc = accuracyOf(s.right, s.wrong);
    const w = wpm(s.chars, ms);
    const stars = lessonStars(acc, w, lesson.wpmTarget);
    const missed = [...s.missed];
    const prev = getState().path[lesson.id]?.stars ?? 0;
    const r = actions.lessonResult(lesson.id, { stars, wpm: w, acc, ms, missed });
    saveAttempt({ lessonId: lesson.id, lines: lesson.lines, strokes: strokes.current, at: Date.now(), ms, stars, wpm: w, acc });
    setResult({ stars, wpm: w, acc, ms, missed, improved: r.improved && stars > prev, best: r.best.stars });
    setPhase('done');
    if (stars >= 1) {
      sfx.celebrate();
      setFire(Date.now());
    }
    const msg = stars === 5 ? 'Five stars! Super typing!' : stars >= 1 ? `${pickOne(PRAISE)} You got ${stars} ${stars === 1 ? 'star' : 'stars'}. Try again for more stars!` : 'Good try! Get one star to open the next lesson. Slow and steady!';
    setLine({ text: msg, say: msg });
  };

  useKeys((p) => {
    if (phase !== 'play' || paused || busy.current) return;
    if (p.id === 'Escape') {
      pausedAt.current = performance.now();
      setPaused(true);
      return;
    }
    if (p.source === 'physical') sfx.key(p.id);
    const now = performance.now();
    if (p.id === 'Backspace') {
      if (!cur.length) return;
      strokes.current.push({ t: Math.round(now - t0.current - pausedMs.current), back: true });
      setTyped((t) => t.map((l, i) => (i === li ? l.slice(0, -1) : l)));
      return;
    }
    const ch = typedChar(p.id, p.shift, p.caps);
    if (!ch || !nextChar) return;
    const ok = lesson.strict ? ch === nextChar : ch.toLowerCase() === nextChar.toLowerCase();
    const wantId = idForChar(nextChar);
    if (wantId) actions.keyResult(wantId, ok, now - lastAt.current);
    lastAt.current = now;
    if (ok) {
      stats.current.right++;
      setMisses(0);
    } else {
      stats.current.wrong++;
      stats.current.missed.add(nextChar === ' ' ? 'Space' : nextChar.toLowerCase());
      setMisses((m) => m + 1);
      sfx.wrong();
    }
    stats.current.chars++;
    strokes.current.push({ t: Math.round(now - t0.current - pausedMs.current), ch, ok });
    const nl = [...cur, { ch, ok }];
    setTyped((t) => t.map((l, i) => (i === li ? nl : l)));
    // read each finished word aloud (voice-over), using the voice setting
    const endOfWord = nextChar === ' ' || nl.length === target.length;
    if (endOfWord && settings.readWords && settings.voice) {
      const upto = nextChar === ' ' ? nl.length - 1 : nl.length;
      const word = target.slice(0, upto).split(' ').pop() ?? '';
      if (/[a-z]{2,}/i.test(word)) speak(word.replace(/[^a-z']/gi, ''), { rate: 1 });
    }
    if (nl.length >= target.length) {
      busy.current = true;
      sfx.correct();
      window.setTimeout(() => {
        busy.current = false;
        if (li + 1 >= lesson.lines.length) finish();
        else setLi(li + 1);
      }, 350);
    }
  }, phase === 'play');

  const resume = () => {
    pausedMs.current += performance.now() - pausedAt.current;
    setPaused(false);
  };
  const nextLesson = NextLessonOf(lesson);
  const nextOpen = nextLesson ? (starsMap[lesson.id]?.stars ?? 0) >= 1 : false;
  const last = getAttempt(lesson.id);
  const textSize = (settings.largeText ? 1.25 : 1) * (target.length <= 12 ? 48 : target.length <= 22 ? 38 : 30);
  // the yellow guide shows the next key; it starts after the child has looked once (intro lessons show it at once)
  const showGuide = lesson.type === 'intro' || settings.fingerGuide || misses >= 2;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-6" style={secVars('learn')}>
      <TopBar title={`Lesson ${lesson.n} · ${lesson.title}`} parent="/path" onPause={phase === 'play' ? () => { pausedAt.current = performance.now(); setPaused(true); } : undefined}>
        <button type="button" className="chip" aria-pressed={settings.fingerGuide} onClick={() => actions.settings({ fingerGuide: !settings.fingerGuide })} title="Finger colours and hands">
          <Hand size={16} aria-hidden /> {settings.fingerGuide ? 'Fingers on' : 'Fingers off'}
        </button>
      </TopBar>
      <Bot text={line.text} say={line.say} mood={phase === 'done' && (result?.stars ?? 0) >= 1 ? 'excited' : 'happy'} />
      <Confetti fire={fire} />

      {phase === 'ready' && (
        <section className="panel sec-tile mx-auto mt-2 max-w-2xl p-5 text-center sm:p-6" aria-label="Lesson start">
          <div className="flex flex-col items-center gap-2">
            <HubArt name={lessonPic(lesson)} size={96} />
            <p className="eyebrow" style={{ color: 'var(--sec-ink)' }}>Unit {lesson.unit + 1} · {UNITS[lesson.unit].title}</p>
            <h2 className="text-[22px]">{lesson.title}</h2>
            {lesson.newKeys.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                {lesson.newKeys.map((k) => {
                  const kid = idForChar(k);
                  const f = kid ? fingerOf(kid) : null;
                  return (
                    <div key={k} className="flex flex-col items-center gap-1">
                      <span className="kcap is-glow" data-kind={kid ? KEYS[kid].kind : 'letter'} style={{ width: 72, height: 72, fontSize: 38, cursor: 'default' }}>{k}</span>
                      {f && <span className="text-[13px] muted">{FINGER_NAME[f]}</span>}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="mt-2 muted">{lesson.lines.length} {lesson.type === 'story' ? 'sentences' : 'lines'} · aim for {lesson.wpmTarget} words a minute</p>
            {best && <p className="text-[14px] font-bold">Best so far: {best.stars} of 5 stars</p>}
          </div>
          {!open ? (
            <p className="mt-5 font-bold">This lesson opens when the one before it has a star.</p>
          ) : (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-primary min-w-[180px]" style={{ minHeight: 52 }} onClick={start} autoFocus><Play size={18} fill="currentColor" aria-hidden /> Start</button>
              {last && <button type="button" className="btn" onClick={() => setReplay(last)}>Watch my last try</button>}
            </div>
          )}
          <p className="mt-4 text-[13px] muted">Type the letters you see. Backspace fixes a mistake. Esc pauses.</p>
        </section>
      )}

      {phase === 'play' && (
        <div className="mx-auto grid w-full max-w-4xl gap-3">
          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap text-[14px] font-bold tnum muted">{lesson.type === 'story' ? 'Page' : 'Line'} {li + 1} of {lesson.lines.length}</span>
            <ProgressBar pct={(li / lesson.lines.length) * 100} label="Lines typed" />
          </div>
          <section className="panel flex min-h-[180px] flex-col items-center justify-center gap-3 p-4 sm:p-6" aria-label="Text to type">
            {lesson.story && (
              <AnimatePresence mode="wait">
                <motion.div key={li} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Art name={lesson.story[li]?.art ?? 'star'} size={110} label={lesson.story[li]?.art} />
                </motion.div>
              </AnimatePresence>
            )}
            <TypedLines lines={lesson.lines} typed={typed} line={li} size={textSize} showAll={!lesson.story} />
            <p className="sr-only" aria-live="polite">{nextChar !== undefined ? `Next: ${keyName(nextChar)}` : ''}</p>
          </section>
          <span hidden data-target={nk.id ?? ''} data-shift={nk.shift ? '1' : ''} />
        </div>
      )}

      {phase === 'done' && result && (
        <section className="panel sec-tile mx-auto mt-2 max-w-2xl p-5 text-center sm:p-6" aria-label="Lesson result" data-result>
          <h2 className="text-[24px]">{result.stars === 5 ? 'Five stars!' : result.stars >= 1 ? 'Lesson done!' : 'Good try!'}</h2>
          <div className="mt-3 flex justify-center gap-1" aria-label={`${result.stars} of 5 stars`}>
            {Array.from({ length: 5 }, (_, i) => (
              <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15 * i, type: 'spring', stiffness: 400, damping: 15 }}>
                <Star size={40} fill={i < result.stars ? 'var(--sun)' : 'transparent'} stroke={i < result.stars ? '#b7860b' : 'var(--star-empty)'} strokeWidth={1.6} aria-hidden />
              </motion.span>
            ))}
          </div>
          {result.improved && result.stars > 0 && <p className="mt-2 text-[14px] font-bold" style={{ color: 'var(--good)' }}>New best!</p>}
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Words a minute', String(result.wpm), `goal ${lesson.wpmTarget}`],
              ['Right', `${result.acc}%`, ''],
              ['Time', `${Math.floor(result.ms / 60000)}:${String(Math.round((result.ms % 60000) / 1000)).padStart(2, '0')}`, ''],
              ['Best', `${result.best} of 5`, 'stars'],
            ].map(([k, v, sub]) => (
              <div key={k} className="toy px-2 py-3">
                <dt className="text-[13px] muted">{k}</dt>
                <dd className="m-0 text-[22px] font-bold tnum">{v}</dd>
                {sub && <dd className="m-0 text-[12px] muted">{sub}</dd>}
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <p className="text-[14px] font-bold">{result.missed.length ? 'Keys to practise' : 'No missed keys. Wonderful!'}</p>
            {result.missed.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {result.missed.map((k) => (
                  <span key={k} className="kcap" data-kind="letter" style={{ minWidth: 44, height: 44, fontSize: k === 'Space' ? 12 : 22, padding: '0 8px', cursor: 'default' }} aria-label={`missed ${k}`}>{k}</span>
                ))}
              </div>
            )}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {result.stars < 5 && (
              <button type="button" className={`btn ${result.stars === 0 ? 'btn-primary sm:col-span-2' : ''}`} onClick={start} data-autofocus>
                <RotateCcw size={18} aria-hidden /> Try again for more stars
              </button>
            )}
            {nextLesson && nextOpen && (
              <button type="button" className={`btn ${result.stars >= 1 ? 'btn-primary' : ''}`} onClick={() => go(lessonRoute(nextLesson))}>
                Next lesson <ArrowRight size={18} aria-hidden />
              </button>
            )}
            <button type="button" className="btn" onClick={() => setReplay(getAttempt(lesson.id))}><Play size={18} aria-hidden /> Watch my typing</button>
            <button type="button" className="btn" onClick={() => go('/path')}><Map size={18} aria-hidden /> Lesson map</button>
          </div>
        </section>
      )}

      {phase === 'done' && <BotDock />}
      {phase !== 'done' && (
        <>
          <BotDock />
          <section className="panel p-3 sm:p-5" aria-label="Keyboard">
            <VirtualKeyboard layout="auto" fingers={settings.fingerGuide} glow={phase === 'play' && showGuide && nk.id ? [nk.id, ...(shiftKey ? [shiftKey] : [])] : phase === 'ready' ? lesson.newKeys.map((k) => idForChar(k) ?? '') : []} hint={phase === 'play' && misses >= 2 ? nk.id : null} defaultSection={lesson.unit === 3 ? 'num' : 'abc'} />
            {settings.fingerGuide && <Hands finger={phase === 'play' ? finger : lesson.newKeys[0] ? fingerOf(idForChar(lesson.newKeys[0]) ?? '') : null} shiftFinger={phase === 'play' && shiftKey ? fingerOf(shiftKey) : null} />}
          </section>
        </>
      )}

      <Modal open={paused} onClose={resume} label="Paused">
        <h2 className="text-center text-[22px]">Paused</h2>
        <div className="mt-4 grid gap-2">
          <button type="button" className="btn btn-primary" data-autofocus onClick={resume}><Play size={18} aria-hidden /> Keep typing</button>
          <button type="button" className="btn" onClick={start}><RotateCcw size={18} aria-hidden /> Start again</button>
          <button type="button" className="btn" onClick={() => go('/path')}><Home size={18} aria-hidden /> Lesson map</button>
        </div>
        <div className="mt-4 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
          <Toggle on={settings.fingerGuide} onChange={(v) => actions.settings({ fingerGuide: v })} label="Finger colours and hands" />
          <Toggle on={settings.readWords} onChange={(v) => actions.settings({ readWords: v })} label="Read each word aloud" />
        </div>
      </Modal>
      <Playback attempt={replay} onClose={() => setReplay(null)} />
      <p className="sr-only">{LESSONS.length} lessons</p>
    </div>
  );
}
