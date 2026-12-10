import { FINGERS, type Finger } from '../lib/keys';
import { tone } from './ui';

// Two hands seen from above, palms down, fingers coloured like the keys they press.
// The finger to use is drawn bright with a thick outline and lifted; the others are faded.

const LEFT: { f: Finger; x: number; top: number; w: number }[] = [
  { f: 'lp', x: 18, top: 54, w: 26 },
  { f: 'lr', x: 50, top: 30, w: 28 },
  { f: 'lm', x: 84, top: 20, w: 28 },
  { f: 'li', x: 118, top: 32, w: 28 },
];
const PALM_TOP = 104;

function Hand({ active, mirror }: { active: Finger | null; mirror?: boolean }) {
  const map = (f: Finger): Finger => (mirror ? ({ lp: 'rp', lr: 'rr', lm: 'rm', li: 'ri' } as Record<string, Finger>)[f] ?? f : f);
  const anyActive = active !== null;
  const finger = (f: Finger) => {
    const on = active === f;
    return { fill: tone(FINGERS[f].color), opacity: anyActive && !on ? 0.35 : 1, stroke: 'var(--line)', strokeWidth: on ? 5 : 2.5 };
  };
  return (
    <g transform={mirror ? 'translate(400 0) scale(-1 1)' : undefined}>
      {LEFT.map(({ f, x, top, w }) => {
        const id = map(f);
        const lift = active === id ? -10 : 0;
        return <rect key={f} x={x} y={top + lift} width={w} height={PALM_TOP - top + 20} rx={w / 2} {...finger(id)} />;
      })}
      {/* thumb: from the inner side of the palm, tilted in towards the Spacebar */}
      <rect x={146} y={active === 'th' ? 106 : 114} width={28} height={58} rx={14} transform="rotate(18 160 172)" {...finger('th')} />
      <path d={`M14 ${PALM_TOP + 10} Q14 ${PALM_TOP} 30 ${PALM_TOP} L150 ${PALM_TOP} Q166 ${PALM_TOP} 166 ${PALM_TOP + 16} L166 176 Q166 196 146 196 L34 196 Q14 196 14 176 Z`} fill="var(--surface-2)" stroke="var(--line)" strokeWidth={2.5} />
    </g>
  );
}

/** Hands with one finger picked out. `finger` null shows every finger in its colour. */
export function Hands({ finger, className = '' }: { finger: Finger | null; className?: string }) {
  const label = finger ? `Use your ${FINGERS[finger].name}${finger === 'th' ? ' (either thumb)' : ''}` : 'Your hands: each finger has its own colour';
  return (
    <svg viewBox="0 0 400 200" className={className} role="img" aria-label={label} style={{ width: '100%', maxWidth: 420, height: 'auto', display: 'block', margin: '0 auto' }}>
      <Hand active={finger} />
      <Hand active={finger} mirror />
    </svg>
  );
}

/** Colour key for fingers (colour is never the only cue: every prompt also names the finger). */
export function FingerLegend() {
  const items: [string, string][] = [['pink', 'Little finger'], ['orange', 'Ring finger'], ['mint', 'Middle finger'], ['sky', 'Pointer finger'], ['grape', 'Thumb']];
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-2 text-[14px] font-bold" aria-label="Finger colours">
      {items.map(([c, l]) => (
        <li key={c} className="chip" style={{ minHeight: 34 }}>
          <span className="h-3.5 w-3.5 rounded" style={{ background: tone(c), border: '1px solid var(--border-strong)' }} aria-hidden /> {l}
        </li>
      ))}
    </ul>
  );
}
