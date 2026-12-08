import { motion, useReducedMotion } from 'framer-motion';
import { FINGER_NAME, FINGER_STRONG, FINGER_TINT, type Finger } from '../lib/fingers';

// Two simple hands under the keyboard. The finger to use next is filled in its finger colour.
const LEFT: { f: Finger; x: number; y: number; h: number }[] = [
  { f: 'lp', x: 8, y: 34, h: 34 },
  { f: 'lr', x: 30, y: 18, h: 46 },
  { f: 'lm', x: 52, y: 10, h: 52 },
  { f: 'li', x: 74, y: 18, h: 46 },
];

function Hand({ side, active, shiftFinger }: { side: 'left' | 'right'; active: Finger | null; shiftFinger: Finger | null }) {
  const reduce = useReducedMotion();
  const fingers = LEFT.map((d) => ({ ...d, f: (side === 'left' ? d.f : ({ lp: 'rp', lr: 'rr', lm: 'rm', li: 'ri' } as const)[d.f as 'lp']) as Finger }));
  const thumbOn = active === 'th';
  return (
    <svg viewBox="0 0 130 120" className="h-[92px] w-auto sm:h-[112px]" style={{ transform: side === 'right' ? 'scaleX(-1)' : undefined }} aria-hidden>
      <rect x={6} y={60} width={94} height={56} rx={24} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={2} />
      {fingers.map((d) => {
        const on = d.f === active || d.f === shiftFinger;
        return (
          <g key={d.f}>
            {on && !reduce && (
              <motion.rect x={d.x - 4} y={d.y - 4} width={26} height={d.h + 36} rx={13} fill="none" stroke={FINGER_STRONG[d.f]} strokeWidth={3}
                animate={{ opacity: [0.9, 0.2, 0.9] }} transition={{ duration: 1.2, repeat: Infinity }} />
            )}
            <rect x={d.x} y={d.y} width={18} height={d.h + 28} rx={9} fill={on ? FINGER_STRONG[d.f] : FINGER_TINT[d.f]} stroke={on ? FINGER_STRONG[d.f] : 'var(--border-strong)'} strokeWidth={2} />
          </g>
        );
      })}
      <g transform="rotate(-38 104 92)">
        <rect x={96} y={70} width={18} height={44} rx={9} fill={thumbOn ? FINGER_STRONG.th : FINGER_TINT.th} stroke={thumbOn ? FINGER_STRONG.th : 'var(--border-strong)'} strokeWidth={2} />
      </g>
    </svg>
  );
}

/** Shows which finger to use. `shiftFinger` lights the little finger on the other hand when Shift is needed. */
export function Hands({ finger, shiftFinger = null }: { finger: Finger | null; shiftFinger?: Finger | null }) {
  const text = finger ? `Use your ${FINGER_NAME[finger]}${shiftFinger ? ` and hold Shift with your ${FINGER_NAME[shiftFinger]}` : ''}` : 'Rest your fingers on the home row';
  return (
    <div className="mt-3 flex flex-col items-center gap-1" role="img" aria-label={text}>
      <div className="flex items-end justify-center gap-6 sm:gap-16">
        <Hand side="left" active={finger && (finger[0] === 'l' || finger === 'th') ? finger : null} shiftFinger={shiftFinger?.[0] === 'l' ? shiftFinger : null} />
        <Hand side="right" active={finger && (finger[0] === 'r' || finger === 'th') ? finger : null} shiftFinger={shiftFinger?.[0] === 'r' ? shiftFinger : null} />
      </div>
      <p className="text-[14px] font-bold muted" aria-hidden>{text}</p>
    </div>
  );
}
