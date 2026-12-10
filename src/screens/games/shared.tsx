import { Heart } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useStore } from '../../lib/store';

export function useWorld() {
  return useStore((s) => s.equipped.world.split(':')[1] ?? 'meadow');
}

/** Game stage with the world the child picked in the Robot Shop. */
export function Stage({ children, height, className = '', label }: { children: ReactNode; height: number | string; className?: string; label: string }) {
  const world = useWorld();
  return (
    <div className={`stage world-${world} ${className}`} style={{ height }} role="region" aria-label={label}>
      <WorldDecor world={world} />
      {children}
    </div>
  );
}

/** Soft cartoon cloud built from overlapping circles (one path, cheap to paint). */
function Cloud({ x, y, s = 1, o = 0.95, cls = '' }: { x: number; y: number; s?: number; o?: number; cls?: string }) {
  return (
    <g className={cls} opacity={o}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx="0" cy="6" rx="46" ry="12" fill="#000" opacity="0.05" />
        <path d="M-44 4 a16 16 0 0 1 18-18 a22 22 0 0 1 40-6 a16 16 0 0 1 28 10 a12 12 0 0 1 2 14 Z" fill="#fff" />
        <path d="M-44 4 h88 a12 12 0 0 1 -6 4 h-76 a12 12 0 0 1 -6 -4 Z" fill="#dbe9f6" opacity="0.8" />
      </g>
    </g>
  );
}

/** Scenery for each world. Static SVG plus a few slow CSS transform loops (off with reduced motion). */
function WorldDecor({ world }: { world: string }) {
  const id = useId().replace(/:/g, '');
  const abs = 'pointer-events-none absolute inset-0 h-full w-full';
  if (world === 'space')
    return (
      <>
        <svg className={abs} aria-hidden>
          <defs>
            <radialGradient id={`${id}p`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffd08a" /><stop offset="0.55" stopColor="#ff9a3c" /><stop offset="1" stopColor="#c4541c" /></radialGradient>
            <radialGradient id={`${id}n`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#8b5cf6" stopOpacity="0.45" /><stop offset="1" stopColor="#8b5cf6" stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx="22%" cy="70%" rx="38%" ry="30%" fill={`url(#${id}n)`} />
          {Array.from({ length: 46 }, (_, i) => (
            <circle key={i} className={i % 5 === 0 ? 'kk-twinkle' : undefined} style={i % 5 === 0 ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined}
              cx={`${(i * 37 + 11) % 100}%`} cy={`${(i * 53 + 7) % 100}%`} r={(i % 3) * 0.7 + 0.8} fill="#fff" opacity={0.55 + (i % 4) * 0.1} />
          ))}
        </svg>
        <svg className="pointer-events-none absolute" style={{ right: '4%', top: '6%', width: 92, height: 92 }} viewBox="0 0 92 92" aria-hidden>
          <ellipse cx="46" cy="50" rx="44" ry="11" fill="none" stroke="#ffe3b3" strokeWidth="4" opacity="0.55" transform="rotate(-16 46 50)" />
          <circle cx="46" cy="46" r="26" fill={`url(#${id}p)`} />
          <circle cx="38" cy="40" r="5" fill="#000" opacity="0.08" /><circle cx="54" cy="54" r="3.5" fill="#000" opacity="0.08" />
          <path d="M4 62 C 30 68 70 52 88 38" fill="none" stroke="#ffe3b3" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
        </svg>
      </>
    );
  if (world === 'ocean')
    return (
      <>
        <svg className={abs} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.32" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          </defs>
          {[10, 32, 56, 80].map((x, i) => <polygon key={i} points={`${x - 3},0 ${x + 3},0 ${x + 12},92 ${x},92`} fill={`url(#${id}r)`} />)}
          <path d="M0 93 C15 90 30 92 50 91 C70 90 85 93 100 91 L100 100 L0 100 Z" fill="#f3d9a4" opacity="0.9" />
        </svg>
        <svg className={abs} aria-hidden>
          {Array.from({ length: 16 }, (_, i) => (
            <circle key={i} className={i % 3 === 0 ? 'kk-rise' : undefined} style={i % 3 === 0 ? { animationDelay: `${i * 0.5}s` } : undefined}
              cx={`${(i * 23 + 5) % 100}%`} cy={`${30 + ((i * 41) % 60)}%`} r={3 + (i % 4) * 2} fill="#fff" fillOpacity={0.12} stroke="#fff" strokeWidth={1.6} opacity={0.6} />
          ))}
        </svg>
      </>
    );
  if (world === 'candy')
    return (
      <svg className={abs} aria-hidden>
        <Cloud x={70} y={36} s={0.9} o={0.9} cls="kk-drift" />
        {Array.from({ length: 12 }, (_, i) => {
          const c = ['#ff6fb5', '#ffc83d', '#22c79a', '#38b6ff'][i % 4];
          return (
            <g key={i} opacity={0.4}>
              <circle cx={`${(i * 29 + 9) % 100}%`} cy={`${(i * 47 + 13) % 100}%`} r={9 + (i % 3) * 2} fill={c} />
              <circle cx={`${(i * 29 + 9) % 100}%`} cy={`${(i * 47 + 13) % 100}%`} r={4} fill="#fff" opacity={0.6} />
            </g>
          );
        })}
        <rect x="0" y="90%" width="100%" height="10%" fill="#f7b9d6" opacity="0.7" />
        <rect x="0" y="90%" width="100%" height="4" fill="#fff" opacity="0.7" />
      </svg>
    );
  if (world === 'jungle')
    return (
      <svg className={abs} aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} cx={`${(i * 31 + 4) % 100}%`} cy="-2%" rx={56} ry={74} fill={i % 2 ? '#2f9e62' : '#3fb574'} opacity={0.55} />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={`b${i}`} cx={`${(i * 17 + 3) % 100}%`} cy="100%" rx={44} ry={34} fill={i % 2 ? '#2f8f58' : '#46ad6c'} opacity={0.6} />
        ))}
      </svg>
    );
  // Sunny meadow: glowing sun, drifting clouds, three layers of rolling hills and a few flowers.
  return (
    <>
      <svg className={abs} aria-hidden>
        <defs>
          <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%"><stop offset="0.35" stopColor="#ffe17a" stopOpacity="0.85" /><stop offset="1" stopColor="#ffe17a" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}s`} cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#fff3b0" /><stop offset="0.6" stopColor="#ffc83d" /><stop offset="1" stopColor="#f4a91a" /></radialGradient>
        </defs>
        <svg x="90%" y="14%" overflow="visible">
          <circle r="64" fill={`url(#${id}g)`} />
          <g className="kk-spin">
            {Array.from({ length: 12 }, (_, i) => <rect key={i} x="-3" y="-50" width="6" height="12" rx="3" fill="#ffc83d" opacity="0.75" transform={`rotate(${i * 30})`} />)}
          </g>
          <circle r="30" fill={`url(#${id}s)`} />
        </svg>
        <svg x="18%" y="16%" overflow="visible"><Cloud x={0} y={0} s={1} cls="kk-drift" /></svg>
        <svg x="56%" y="10%" overflow="visible"><Cloud x={0} y={0} s={0.75} o={0.85} cls="kk-drift slow" /></svg>
      </svg>
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 w-full" style={{ height: '42%' }} viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 22 C60 4 120 8 180 20 C250 34 320 6 400 16 L400 100 L0 100 Z" fill="#c4e6a6" />
        <path d="M0 40 C80 26 140 30 210 42 C280 54 340 34 400 38 L400 100 L0 100 Z" fill="#addb8c" />
        <path d="M0 64 C90 56 170 60 240 68 C310 76 360 62 400 64 L400 100 L0 100 Z" fill="#97cf76" />
      </svg>
      <svg className={abs} aria-hidden>
        {[8, 27, 44, 63, 79, 94].map((x, i) => (
          <g key={i}>
            <circle cx={`${x}%`} cy={`${86 + (i % 3) * 4}%`} r="4.5" fill={['#ff6fb5', '#ffffff', '#ffc83d'][i % 3]} />
            <circle cx={`${x}%`} cy={`${86 + (i % 3) * 4}%`} r="1.8" fill="#f4a91a" />
          </g>
        ))}
      </svg>
    </>
  );
}

export function Lives({ left, of }: { left: number; of: number }) {
  return (
    <span className="chip" aria-label={`${left} of ${of} hearts left`}>
      {Array.from({ length: of }, (_, i) => (
        <Heart key={i} size={16} fill={i < left ? 'var(--coral)' : 'transparent'} stroke="var(--line)" strokeWidth={2.2} aria-hidden />
      ))}
    </span>
  );
}

export function Score({ n }: { n: number }) {
  return <span className="chip tnum" aria-label={`Score ${n}`}>Score {n}</span>;
}

/** Parachute letter used by Falling Letters. */
export function ParaLetter({ ch, color }: { ch: string; color: string }) {
  return (
    <span className="flex flex-col items-center" aria-hidden>
      <svg width="64" height="36" viewBox="0 0 64 36">
        <path d="M4 26 Q32 -12 60 26 Q53 20 46 26 Q39 20 32 26 Q25 20 18 26 Q11 20 4 26 Z" fill={color} stroke="#1d1a38" strokeWidth={3} strokeLinejoin="round" />
        <path d="M12 18 Q24 2 40 4" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" opacity={0.55} />
        <path d="M8 26 L26 36 M56 26 L38 36 M32 26 L32 36" stroke="#1d1a38" strokeWidth={2} />
      </svg>
      <span className="kcap" data-kind="letter" style={{ width: 52, height: 52, fontSize: 30, cursor: 'default' }}>{ch}</span>
    </span>
  );
}

export const BRIGHTS = ['#ff6fb5', '#ffc83d', '#22c79a', '#38b6ff', '#8b5cf6', '#ff9a3c', '#ff5a5f'];

/** Stage height that leaves room for the on-screen keyboard on small screens. */
export function useStageHeight(max: number, reserve = 470) {
  const calc = () => Math.round(Math.max(260, Math.min(max, window.innerHeight - reserve)));
  const [h, setH] = useState(calc);
  useEffect(() => {
    const on = () => setH(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return h;
}
