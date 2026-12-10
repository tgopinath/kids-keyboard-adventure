import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Frame, useRound } from '../components/Frame';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { FingerLegend, Hands } from '../components/Hands';
import { Bot, ProgressBar, StarBurst, StarPill, TargetMark } from '../components/ui';
import type { Mood } from '../components/KeyBot';
import { BOTTOM_ROW, FINGER_OF, FINGERS, HOME_KEYS, KEYS, LETTER_SAY, TOP_ROW, shortName, type Finger } from '../lib/keys';
import { weightedPick } from '../lib/adaptive';
import { ENCOURAGE, PRAISE, pickOne } from '../lib/content';
import { actions, getState, missedKeys } from '../lib/store';
import { useKeys } from '../lib/input';
import { sfx } from '../lib/audio';

const QUESTIONS = 12;
const HOME = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
const BOTTOM = [...BOTTOM_ROW, 'Comma', 'Period', 'Slash'];
/** Home row first, then reach up, then reach down, then everything. */
export const FINGER_POOLS: string[][] = [
  HOME,
  [...HOME, 'KeyG', 'KeyH'],
  TOP_ROW,
  BOTTOM,
  [...HOME, 'KeyG', 'KeyH', ...TOP_ROW, ...BOTTOM],
];

/** Every key in the lessons, coloured by the finger that presses it. */
const FINGER_COLOURS: Record<string, string> = Object.fromEntries(
  [...FINGER_POOLS[4], 'Space'].map((id) => [id, `var(--${FINGERS[FINGER_OF[id]].color}-soft)`]),
);

const say = (id: string) => (KEYS[id].kind === 'letter' ? LETTER_SAY[KEYS[id].label] : KEYS[id].name);
const show = (id: string) => KEYS[id].label;

/** How to get from the finger's home key to this key. */
function reach(id: string): string {
  const f = FINGER_OF[id] as Exclude<Finger, 'th'>;
  const home = HOME_KEYS[f];
  if (id === home) return 'It is the home key for that finger.';
  const from = show(home);
  if (TOP_ROW.includes(id)) return `Reach up from ${from}, then come back home.`;
  if (BOTTOM.includes(id)) return `Reach down from ${from}, then come back home.`;
  return `Stretch sideways from ${from}, then come back home.`;
}

export function Fingers({ level }: { level: number | null }) {
  const round = useRound('fingers', level);
  const pool = FINGER_POOLS[round.level - 1] ?? FINGER_POOLS[0];
  const targets = useMemo(() => weightedPick(pool, missedKeys(getState()), QUESTIONS), [round.roundId, round.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState(0);
  const [tries, setTries] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [line, setLine] = useState({ text: '', say: '' });
  const [good, setGood] = useState<string | null>(null);
  const [oops, setOops] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [stars, setStars] = useState(0);
  const askedAt = useRef(performance.now());
  const busy = useRef(false);
  const target = targets[q];
  const finger = target ? FINGER_OF[target] : null;

  useEffect(() => {
    setQ(0);
    setStars(0);
  }, [round.roundId]);
  useEffect(() => {
    if (round.phase !== 'play' || !target) return;
    const f = FINGERS[FINGER_OF[target]];
    const first = q === 0 ? 'Fingers on the home row. ' : '';
    setLine({ text: `${first}Press ${show(target)} with your ${f.name}.`, say: `${first}Press ${say(target)} with your ${f.name}.` });
    setMood('happy');
    setTries(0);
    setGood(null);
    setOops(null);
    askedAt.current = performance.now();
    busy.current = false;
  }, [q, target, round.phase, round.roundId]);

  useKeys((p) => {
    if (busy.current || !target || p.id === 'Escape') return;
    if (p.source === 'physical') sfx.key(p.id);
    if (p.id === target) {
      busy.current = true;
      round.hit(target, performance.now() - askedAt.current);
      if (tries === 0) {
        actions.addStars(1);
        setStars((s) => s + 1);
        setBurst(Date.now());
        sfx.star();
      }
      sfx.correct();
      setGood(target);
      setMood('excited');
      const wow = pickOne(PRAISE);
      setLine({ text: `${wow} ${show(target)} is a ${FINGERS[FINGER_OF[target]].name} key.`, say: wow });
      window.setTimeout(() => {
        if (q + 1 >= QUESTIONS) round.finish();
        else setQ(q + 1);
      }, 950);
    } else {
      if (tries === 0) round.miss(target);
      sfx.wrong();
      setOops(p.id);
      window.setTimeout(() => setOops(null), 500);
      setTries((t) => t + 1);
      setMood('oops');
      const f = FINGERS[FINGER_OF[target]];
      const was = KEYS[p.id] ? shortName(p.id) : 'another key';
      const tip = reach(target);
      setLine({ text: `That was ${was}. ${pickOne(ENCOURAGE)} Use your ${f.name} for ${show(target)}. ${tip}`, say: `That was ${KEYS[p.id] ? say(p.id) : 'another key'}. Use your ${f.name} for ${say(target)}. ${tip}` });
    }
  }, round.phase === 'play' && !round.paused);

  return (
    <Frame round={round} wide hud={<StarPill n={stars} label="stars this round" />}
      introExtra={
        <div className="mt-5">
          <Hands finger={null} />
          <FingerLegend />
          <p className="mt-3 text-center text-[15px] muted">Home row: <b>A S D F</b> (left hand) and <b>J K L ;</b> (right hand). Thumbs rest on the Spacebar.</p>
        </div>
      }>
      <TargetMark id={target} />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Bot text={line.text} say={line.say} mood={mood} className="panel p-4" />
        <div className="panel relative flex flex-wrap items-center justify-center gap-4 p-4">
          <span className="eyebrow absolute left-4 top-3">Press this key</span>
          {target && finger && (
            <motion.div key={`${q}-${round.roundId}`} className="kcap mt-5" data-kind="letter"
              style={{ width: 96, height: 96, fontSize: 56, cursor: 'default', background: `var(--${FINGERS[finger].color}-soft)` }}
              initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }} aria-label={`Target: ${shortName(target)}`}>
              {show(target)}
            </motion.div>
          )}
          {finger && <p className="mt-5 text-[17px] font-bold">{FINGERS[finger].name.replace(/^./, (c) => c.toUpperCase())}</p>}
          <StarBurst fire={burst} />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="whitespace-nowrap text-[15px] font-bold tnum" style={{ color: 'var(--muted)' }}>{Math.min(q + 1, QUESTIONS)} / {QUESTIONS}</span>
        <ProgressBar pct={(q / QUESTIONS) * 100} label="Keys pressed" />
      </div>
      <section className="panel mt-4 p-3 sm:p-5">
        <VirtualKeyboard layout="touch" heat={FINGER_COLOURS} glow={target ? [target] : []} hint={tries >= 2 || (round.hints && tries >= 1) ? target : null} good={good} oops={oops} label="Keyboard coloured by finger" />
        <div className="mt-4"><Hands finger={finger} /></div>
        <FingerLegend />
      </section>
    </Frame>
  );
}
