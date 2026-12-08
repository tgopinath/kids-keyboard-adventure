import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Modal } from './ui';
import { replayState, type Attempt } from '../lib/attempts';
import { LESSON_BY_ID } from '../lib/lessons';

/** Typed text with right/wrong colouring and a cursor; shared by the lesson and the replay. */
export function TypedLines({ lines, typed, line, size = 36, showAll = true }: { lines: string[]; typed: { ch: string; ok: boolean }[][]; line: number; size?: number; showAll?: boolean }) {
  return (
    <div className="grid gap-2">
      {lines.map((text, li) => {
        if (!showAll && li !== line) return null;
        const t = typed[li] ?? [];
        const isCur = li === line;
        return (
          <p key={li} className="text-center font-bold leading-[1.3] tracking-wide" style={{ fontSize: isCur ? size : size * 0.6, opacity: li < line ? 0.55 : li > line ? 0.4 : 1, fontFamily: 'var(--font-key)' }} aria-hidden={!isCur}>
            {text.split('').map((c, j) => {
              const s = t[j];
              const cls = s ? (s.ok ? 'done' : 'miss') : isCur && j === t.length ? 'current' : 'todo';
              return (
                <span key={j} className={`tchar ${cls}`}>
                  {c === ' ' ? <span style={{ display: 'inline-block', width: '0.45em' }}>&nbsp;</span> : c}
                </span>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

/** Replays a saved attempt as a typing animation. */
export function Playback({ attempt, onClose }: { attempt: Attempt | null; onClose: () => void }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const raf = useRef(0);
  const end = attempt ? (attempt.strokes[attempt.strokes.length - 1]?.t ?? 0) + 600 : 0;
  useEffect(() => {
    setT(0);
    setPlaying(true);
  }, [attempt]);
  useEffect(() => {
    if (!attempt || !playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setT((x) => {
        const n = x + dt * speed;
        if (n >= end) {
          setPlaying(false);
          return end;
        }
        return n;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [attempt, playing, speed, end]);
  if (!attempt) return null;
  const lesson = LESSON_BY_ID[attempt.lessonId];
  const st = replayState(attempt, t);
  const secs = (x: number) => `${Math.floor(x / 1000)}.${Math.floor((x % 1000) / 100)} s`;
  return (
    <Modal open={!!attempt} onClose={onClose} label="Replay of the last try" wide>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[20px]">Replay: {lesson ? `Lesson ${lesson.n}, ${lesson.title}` : 'lesson'}</h2>
        <span className="text-[13px] muted tnum">{new Date(attempt.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {attempt.stars} of 5 stars · {attempt.wpm} wpm · {attempt.acc}% right</span>
      </div>
      <div className="panel mt-4 p-4" data-playback>
        <TypedLines lines={attempt.lines} typed={st.typed} line={st.line} size={30} />
      </div>
      <div className="mt-3">
        <input type="range" min={0} max={end} value={Math.round(t)} onChange={(e) => { setT(Number(e.target.value)); setPlaying(false); }} aria-label="Replay position" className="w-full accent-[var(--primary)]" />
        <div className="flex justify-between text-[13px] tnum muted"><span>{secs(t)}</span><span>{secs(end)}</span></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => (t >= end ? (setT(0), setPlaying(true)) : setPlaying((p) => !p))} data-autofocus>
          {playing ? <><Pause size={16} aria-hidden /> Pause</> : <><Play size={16} aria-hidden /> Play</>}
        </button>
        <button type="button" className="btn btn-sm" onClick={() => { setT(0); setPlaying(true); }}><RotateCcw size={16} aria-hidden /> From the start</button>
        <div className="ml-auto flex gap-1" role="radiogroup" aria-label="Replay speed">
          {[1, 2, 4].map((v) => (
            <button key={v} type="button" role="radio" aria-checked={speed === v} className="kb-tab" onClick={() => setSpeed(v)}>{v}×</button>
          ))}
        </div>
        <button type="button" className="btn btn-sm" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
