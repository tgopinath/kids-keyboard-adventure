import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Frame, useRound } from '../components/Frame';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { Bot, ProgressBar, StarBurst, StarPill, TargetMark, tone } from '../components/ui';
import type { Mood } from '../components/KeyBot';
import type { Row } from '../lib/keys';
import { ENCOURAGE, PRAISE, pickOne } from '../lib/content';
import { shuffle } from '../lib/adaptive';
import { actions, useStore } from '../lib/store';
import { useKeys } from '../lib/input';
import { canSpeak, sfx, speak, voiceFor } from '../lib/audio';
import { MEI, PULLI, TAMIL99, TAMIL99_SHIFT, TAMIL_LEVELS, UYIR, compose, isMei, isUyir, keysFor, type TamilItem } from '../lib/tamil99';

/** The Tamil 99 keys: the letter block plus [ ] ; ' / where five consonants live. */
const TAMIL_ROWS: Row[] = [
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  [{ gap: 0.25 }, 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', { gap: 0.75 }],
  [{ gap: 0.75 }, 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', { gap: 1.25 }],
  [{ gap: 3.5 }, 'Space', { gap: 3.5 }],
];
const ROMAN: Record<string, string> = Object.fromEntries([...UYIR, ...MEI].map((x) => [x.ch, x.roman]));
const kind = (ch: string) => (isUyir(ch) ? 'uyir' : isMei(ch) ? 'mei' : ch === PULLI ? 'pulli' : 'other');
const KIND_COLOUR: Record<string, string> = { uyir: 'pink', mei: 'sky', pulli: 'sun' };
const HEAT: Record<string, string> = Object.fromEntries(
  Object.entries(TAMIL99).map(([id, ch]) => [id, `var(--${KIND_COLOUR[kind(ch)]}-soft)`]),
);
const NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(TAMIL99).map(([id, ch]) => [id, ch === PULLI ? 'pulli (dot)' : `${ch}, ${ROMAN[ch]}`]),
);
/** English voices stumble on ṭ ṇ ḷ: say the plain letters. */
const plain = (r: string) => r.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** How a key's letter is written and said in a prompt. */
const keyWord = (id: string) => {
  const ch = TAMIL99[id];
  if (!ch) return { text: 'another key', say: 'another key' };
  if (ch === PULLI) return { text: 'புள்ளி ( ் )', say: 'pulli' };
  return { text: `${ch} (${ROMAN[ch]})`, say: plain(ROMAN[ch]) };
};

/** Whether this device can say Tamil. Voices arrive late in some browsers, so listen for them. */
function useTamilVoice() {
  const [has, setHas] = useState(() => !!voiceFor('ta'));
  useEffect(() => {
    if (!canSpeak()) return;
    const on = () => setHas(!!voiceFor('ta'));
    window.speechSynthesis.addEventListener?.('voiceschanged', on);
    const t = window.setTimeout(on, 800);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', on);
      window.clearTimeout(t);
    };
  }, []);
  return has;
}

function LetterCard({ item, typed, tamilVoice }: { item: TamilItem; typed: string; tamilVoice: boolean }) {
  const voiceOn = useStore((s) => s.settings.voice);
  const big = [...item.text].length <= 2 ? 112 : item.text.length <= 4 ? 84 : 64;
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <span lang="ta" className="font-bold" style={{ fontSize: `clamp(56px, 16vw, ${big}px)`, lineHeight: 1.2 }}>{item.text}</span>
      <span className="text-[18px] font-bold muted">{item.roman}{item.meaning ? ` · ${item.meaning}` : ''}</span>
      {item.parts && (
        <span className="flex items-center gap-2 text-[26px] font-bold" lang="ta" aria-label={`${item.parts.join(' and ')} make ${item.text}`}>
          {item.parts.map((p, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="muted">+</span>}
              <span className="toy px-3 py-1" style={{ background: `var(--${KIND_COLOUR[kind(p)]}-soft)` }}>{p === PULLI ? '்' : p}</span>
            </span>
          ))}
          <span aria-hidden className="muted">=</span>
          <span className="toy px-3 py-1">{item.text}</span>
        </span>
      )}
      <span className="min-h-[36px] text-[28px]" lang="ta" aria-label={typed ? `You typed ${typed}` : undefined}>{typed || ' '}</span>
      {tamilVoice ? (
        <button type="button" className="btn btn-sm" disabled={!voiceOn} onClick={() => speak(item.text, { lang: 'ta' })} aria-label={`Hear ${item.roman} in Tamil`}>
          <Volume2 size={18} aria-hidden /> Hear it
        </button>
      ) : (
        <span className="text-[13px] muted">This device has no Tamil voice, so KeyBot shows the sound in English letters.</span>
      )}
    </div>
  );
}

export function Tamil({ level }: { level: number | null }) {
  const round = useRound('tamil', level);
  const cfg = TAMIL_LEVELS[round.level - 1] ?? TAMIL_LEVELS[0];
  const items = useMemo(() => shuffle(cfg.items).slice(0, cfg.pick), [round.roundId, round.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const tamilVoice = useTamilVoice();
  const [i, setI] = useState(0);
  const [pressed, setPressed] = useState<string[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [line, setLine] = useState({ text: '', say: '' });
  const [good, setGood] = useState<string | null>(null);
  const [oops, setOops] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [stars, setStars] = useState(0);
  const missed = useRef(false);
  const busy = useRef(false);
  const item = items[i];
  const seq = useMemo(() => (item ? keysFor(item.text) : []), [item]);
  const next = seq[pressed.length];

  useEffect(() => {
    setI(0);
    setStars(0);
  }, [round.roundId]);
  useEffect(() => {
    if (round.phase !== 'play' || !item) return;
    setPressed([]);
    setMood('happy');
    missed.current = false;
    busy.current = false;
    const steps = keysFor(item.text).length;
    const how = steps > 1 ? ` It takes ${steps} keys.` : '';
    setLine({ text: `Type ${item.text} (${item.roman}).${how}`, say: `Type ${plain(item.roman)}.${how}` });
    // then read the letter in Tamil, if this device has a Tamil voice
    const t = window.setTimeout(() => speak(item.text, { lang: 'ta', interrupt: false }), 80);
    return () => window.clearTimeout(t);
  }, [i, item, round.phase, round.roundId]);

  useKeys((p) => {
    if (busy.current || !next || p.id === 'Escape' || p.id === 'Backspace') return;
    if (p.source === 'physical') sfx.key(p.id);
    if (p.id === next) {
      round.hit();
      const now = [...pressed, p.id];
      setPressed(now);
      setGood(p.id);
      window.setTimeout(() => setGood(null), 300);
      if (now.length < seq.length) {
        const w = keyWord(seq[now.length]);
        setLine({ text: `Yes! Now ${w.text}.`, say: `Yes! Now ${w.say}.` });
        return;
      }
      busy.current = true;
      sfx.correct();
      setMood('excited');
      if (!missed.current) {
        actions.addStars(1);
        setStars((s) => s + 1);
        setBurst(Date.now());
        sfx.star();
      }
      const wow = pickOne(PRAISE);
      setLine({ text: `${wow} ${item.text}!`, say: wow });
      window.setTimeout(() => speak(item.text, { lang: 'ta', interrupt: false }), 80);
      window.setTimeout(() => {
        if (i + 1 >= items.length) round.finish();
        else setI(i + 1);
      }, 1300);
    } else {
      if (!missed.current) round.miss();
      missed.current = true;
      sfx.wrong();
      setOops(p.id);
      window.setTimeout(() => setOops(null), 500);
      setMood('oops');
      const got = keyWord(p.id);
      const want = keyWord(next);
      setLine({ text: `That key types ${got.text}. ${pickOne(ENCOURAGE)} Look for ${want.text}, it is glowing.`, say: `That key types ${got.say}. Look for ${want.say}. It is glowing.` });
    }
  }, round.phase === 'play' && !round.paused);

  return (
    <Frame round={round} wide hud={<StarPill n={stars} label="stars this round" />}
      introText={`Vanakkam! Let us type Tamil on the Tamil 99 keyboard. Vowels are on the left, consonants on the right, and F adds the dot called pulli.${tamilVoice ? '' : ' This device has no Tamil voice, so I will show each sound in English letters.'}`}
      introExtra={
        <div className="mt-5">
          <VirtualKeyboard layout="touch" rows={TAMIL_ROWS} labels={TAMIL99} subs={TAMIL99_SHIFT} names={NAMES} lang="ta" heat={HEAT} interactive={false} label="Tamil 99 keyboard" />
          <TamilLegend />
        </div>
      }>
      <TargetMark id={next ?? null} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <Bot text={line.text} say={line.say} mood={mood} className="panel p-4" />
          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap text-[15px] font-bold tnum" style={{ color: 'var(--muted)' }}>{Math.min(i + 1, items.length)} / {items.length}</span>
            <ProgressBar pct={(i / items.length) * 100} label="Letters typed" />
          </div>
        </div>
        <section className="panel relative flex min-h-[220px] items-center justify-center p-5" aria-label="Letter to type">
          {item && (
            <motion.div key={`${i}-${round.roundId}`} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              <LetterCard item={item} typed={compose(pressed)} tamilVoice={tamilVoice} />
            </motion.div>
          )}
          <StarBurst fire={burst} />
        </section>
      </div>
      <p className="sr-only" aria-live="polite">{next ? `Next key: ${NAMES[next] ?? next}` : ''}</p>
      <section className="panel mt-4 p-3 sm:p-5">
        <VirtualKeyboard layout="touch" rows={TAMIL_ROWS} labels={TAMIL99} subs={TAMIL99_SHIFT} names={NAMES} lang="ta" heat={HEAT} glow={next ? [next] : []} good={good} oops={oops} label="Tamil 99 keyboard" />
        <TamilLegend />
      </section>
    </Frame>
  );
}

function TamilLegend() {
  const items: [string, string][] = [['pink', 'உயிர் · vowels'], ['sky', 'மெய் · consonants'], ['sun', 'புள்ளி · pulli']];
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-2 text-[14px] font-bold" aria-label="Key colours">
      {items.map(([c, l]) => (
        <li key={c} className="chip" style={{ minHeight: 34 }} lang="ta">
          <span className="h-3.5 w-3.5 rounded" style={{ background: tone(c), border: '1px solid var(--border-strong)' }} aria-hidden /> {l}
        </li>
      ))}
      <li className="chip" style={{ minHeight: 34 }}>Small letters: with Shift</li>
    </ul>
  );
}
