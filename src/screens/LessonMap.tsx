import { BookOpen, Gamepad2, Hand, Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Bot, ProgressBar, TopBar } from '../components/ui';
import { HubArt } from '../components/HubArt';
import { LESSONS, UNITS, isUnlocked, lessonRoute, visibleLessons, type MapLesson } from '../lib/lessons';
import { lessonStarsOf, nextMapLesson, useStore } from '../lib/store';
import { secVars } from '../lib/sections';
import { go } from '../lib/router';

/** Five tiny stars for a tile: filled or outlined (never colour alone: the count is in the label). */
function Five({ n }: { n: number }) {
  return (
    <span className="flex justify-center gap-[1px]" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 10 10" width={9} height={9}>
          <path d="M5 0.6 6.3 3.6 9.5 3.8 7 5.9 7.8 9.2 5 7.4 2.2 9.2 3 5.9 0.5 3.8 3.7 3.6Z" fill={i < n ? 'var(--sun)' : 'transparent'} stroke={i < n ? '#b7860b' : 'var(--star-empty)'} strokeWidth={0.9} />
        </svg>
      ))}
    </span>
  );
}

function tileFace(l: MapLesson) {
  if (l.type === 'game') return <Gamepad2 size={20} aria-hidden />;
  if (l.type === 'story') return <BookOpen size={20} aria-hidden />;
  if (l.newKeys.length) return <span className="font-key text-[18px] font-bold leading-none" style={{ fontFamily: 'var(--font-key)' }}>{l.newKeys.join(' ')}</span>;
  return <span className="text-[13px] font-bold">abc</span>;
}

export function LessonMap() {
  const s = useStore((st) => st);
  const list = visibleLessons(s.settings.oneHand);
  const stars = lessonStarsOf(s);
  const next = nextMapLesson(s);
  const done = list.filter((l) => (stars[l.id] ?? 0) >= 1).length;
  const total = list.reduce((a, l) => a + (stars[l.id] ?? 0), 0);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    nextRef.current?.scrollIntoView({ block: 'center' });
  }, []);
  const line = next ? `Next is lesson ${next.n}: ${next.title}. Get one star to open the lesson after it.` : 'You finished every lesson! Try again for more stars.';

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-12 sm:px-6" style={secVars('learn')}>
      <TopBar title="Lesson map" parent="/learn" />
      <Bot text={line} mood="happy" />
      <section className="panel sec-tile flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <HubArt name="path" size={64} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow" style={{ color: 'var(--sec-ink)' }}>Your typing path</p>
          <p className="mt-1 font-bold tnum">{done} of {list.length} lessons · {total} of {list.length * 5} stars</p>
          <div className="mt-2"><ProgressBar pct={(done / list.length) * 100} label="Lessons with a star" /></div>
          {s.settings.oneHand !== 'off' && (
            <p className="mt-2 flex items-center gap-2 text-[14px] muted"><Hand size={16} aria-hidden /> One-hand mode: showing {s.settings.oneHand}-hand lessons only. Change it in Settings.</p>
          )}
        </div>
        {next && (
          <button type="button" className="btn btn-primary" onClick={() => go(lessonRoute(next))}>Lesson {next.n}</button>
        )}
      </section>

      {UNITS.map((u, ui) => {
        const items = list.filter((l) => l.unit === ui);
        if (!items.length) return null;
        const uStars = items.reduce((a, l) => a + (stars[l.id] ?? 0), 0);
        return (
          <section key={u.title} className="mt-6" aria-labelledby={`unit-${ui}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`unit-${ui}`} className="text-[18px]">Unit {ui + 1} · {u.title}</h2>
              <span className="text-[13px] font-bold tnum muted">{uStars} of {items.length * 5} stars</span>
            </div>
            <ol className="mt-3 grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}>
              {items.map((l) => {
                const i = list.indexOf(l);
                const open = isUnlocked(list, i, stars);
                const n = stars[l.id] ?? 0;
                const isNext = next?.id === l.id;
                return (
                  <li key={l.id}>
                    <button type="button" ref={isNext ? nextRef : undefined} disabled={!open} onClick={() => go(lessonRoute(l))}
                      data-lesson={l.id}
                      className="flex h-[92px] w-full flex-col items-center justify-between rounded-xl px-1 py-2 text-center transition-colors"
                      style={{
                        background: isNext ? 'var(--sec-soft)' : n ? 'var(--surface)' : 'var(--surface-2)',
                        border: `1px solid ${isNext ? 'var(--sec-base)' : 'var(--border)'}`,
                        boxShadow: isNext ? '0 0 0 2px var(--sec-base)' : undefined,
                        opacity: open ? 1 : 0.55,
                        color: 'var(--ink)',
                      }}
                      aria-label={`Lesson ${l.n}: ${l.title}. ${open ? `${n} of 5 stars` : 'Locked. Get a star on the lesson before it.'}`}>
                      <span className="text-[12px] font-bold tnum muted">{l.n}</span>
                      <span className="grid h-7 place-items-center">{open ? tileFace(l) : <Lock size={18} aria-hidden />}</span>
                      <Five n={n} />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      <p className="mt-8 text-center text-[13px] muted">{LESSONS.length} lessons in {UNITS.length} units. Each lesson opens when the one before it has at least one star. You can replay any lesson.</p>
    </div>
  );
}
