// Picture icons for hub and home tiles, drawn in the same chunky key-cap style as the on-screen keyboard
// so a 3–5-year-old can tell activities apart without reading.
import type { ReactElement } from 'react';

const K = '#1d1a38';
const st = { stroke: K, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** A key cap with a little depth, like the on-screen keyboard. */
function Cap({ x, y, w = 22, h = 22, fill = '#dff2ff', label, fs = 13, labelFill = K }: { x: number; y: number; w?: number; h?: number; fill?: string; label?: string; fs?: number; labelFill?: string }) {
  return (
    <g>
      <rect x={x} y={y + 3} width={w} height={h} rx={5} fill={K} />
      <rect x={x} y={y} width={w} height={h} rx={5} fill={fill} {...st} />
      {label && <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontFamily="Fredoka, Lato, sans-serif" fontWeight={700} fontSize={fs} fill={labelFill}>{label}</text>}
    </g>
  );
}

const PICS: Record<string, ReactElement> = {
  keyboard: (
    <g>
      <rect x={6} y={20} width={68} height={44} rx={8} fill="#ffffff" {...st} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={`a${i}`} x={12 + i * 12} y={27} width={9} height={8} rx={2} fill="#dff2ff" stroke={K} strokeWidth={1.6} />)}
      {[0, 1, 2, 3, 4].map((i) => <rect key={`b${i}`} x={12 + i * 12} y={38} width={9} height={8} rx={2} fill={i === 2 ? '#ffc83d' : '#dff2ff'} stroke={K} strokeWidth={1.6} />)}
      <rect x={18} y={49} width={44} height={8} rx={2} fill="#ffe0ee" stroke={K} strokeWidth={1.6} />
      <circle cx={40.5} cy={42} r={9} fill="#ffc83d" opacity={0.35} />
    </g>
  ),
  find: (
    <g>
      <Cap x={12} y={22} w={32} h={32} label="B" fs={20} />
      <circle cx={50} cy={36} r={15} fill="#ffffff" fillOpacity={0.6} {...st} strokeWidth={4} />
      <path d="M61 47 L71 57" {...st} strokeWidth={7} />
      <path d="M61 47 L71 57" stroke="#ff9a3c" strokeWidth={3.5} strokeLinecap="round" />
    </g>
  ),
  alphabet: (
    <g>
      <Cap x={8} y={26} w={30} h={30} label="A" fs={19} />
      <path d="M58 30 C46 22 38 32 41 45 C44 58 53 64 58 60 C63 64 72 58 75 45 C78 32 70 22 58 30 Z" fill="#ff5a5f" {...st} />
      <path d="M58 30 Q59 22 64 18" fill="none" {...st} />
      <path d="M61 24 Q70 17 75 23 Q68 29 61 24 Z" fill="#22c79a" {...st} strokeWidth={2} />
    </g>
  ),
  numbers: (
    <g>
      <Cap x={5} y={36} w={22} h={22} fill="#fff0bf" label="1" fs={14} />
      <Cap x={29} y={26} w={22} h={22} fill="#fff0bf" label="2" fs={14} />
      <Cap x={53} y={16} w={22} h={22} fill="#fff0bf" label="3" fs={14} />
    </g>
  ),
  memory: (
    <g>
      <Cap x={5} y={28} w={22} h={22} label="A" fs={14} />
      <Cap x={29} y={28} w={22} h={22} fill="#ffc83d" label="?" fs={15} />
      <Cap x={53} y={28} w={22} h={22} label="C" fs={14} />
    </g>
  ),
  path: (
    <g>
      <path d="M10 62 C22 62 20 44 34 44 C48 44 44 26 58 26 C66 26 68 20 70 16" fill="none" stroke={K} strokeWidth={2.5} strokeDasharray="4 5" strokeLinecap="round" />
      <circle cx={12} cy={62} r={6} fill="#22c79a" {...st} />
      <circle cx={34} cy={44} r={6} fill="#38b6ff" {...st} />
      <circle cx={57} cy={27} r={6} fill="#ffc83d" {...st} />
      <path d="M68 6 L68 22" {...st} />
      <path d="M68 6 L78 10 L68 14 Z" fill="#ff5a5f" {...st} strokeWidth={2} />
    </g>
  ),
  falling: (
    <g>
      <path d="M14 30 Q40 2 66 30 Q59 25 53 30 Q46 25 40 30 Q34 25 27 30 Q21 25 14 30 Z" fill="#38b6ff" {...st} />
      <path d="M18 30 L33 44 M62 30 L47 44 M40 30 L40 44" stroke={K} strokeWidth={1.8} />
      <Cap x={28} y={42} w={24} h={24} label="K" fs={15} />
    </g>
  ),
  bubbles: (
    <g>
      {[[26, 44, 18, '#ff6fb5', 'O'], [56, 30, 15, '#38b6ff', 'P']].map(([cx, cy, r, c, l]) => (
        <g key={l as string}>
          <circle cx={cx as number} cy={cy as number} r={r as number} fill={`${c}44`} stroke={c as string} strokeWidth={3} />
          <circle cx={(cx as number) - (r as number) * 0.4} cy={(cy as number) - (r as number) * 0.45} r={(r as number) * 0.2} fill="#ffffff" />
          <text x={cx as number} y={(cy as number) + (r as number) * 0.4} textAnchor="middle" fontFamily="Fredoka, Lato, sans-serif" fontWeight={700} fontSize={(r as number) * 1.1} fill={K}>{l}</text>
        </g>
      ))}
      <circle cx={60} cy={60} r={6} fill="#22c79a44" stroke="#22c79a" strokeWidth={2.5} />
    </g>
  ),
  catcher: (
    <g>
      <path d="M6 30 L22 30 M10 40 L24 40 M4 50 L22 50" {...st} stroke="#22c79a" strokeWidth={4} />
      <Cap x={28} y={26} w={30} h={30} label="M" fs={19} />
      <path d="M64 41 L76 41 M70 35 L76 41 L70 47" fill="none" {...st} />
    </g>
  ),
  builder: (
    <g>
      <Cap x={5} y={30} w={21} h={23} fill="#d4f7e6" label="C" fs={14} />
      <Cap x={29.5} y={30} w={21} h={23} fill="#d4f7e6" label="A" fs={14} />
      <rect x={54} y={33} width={21} height={23} rx={5} fill="#ffffff" stroke={K} strokeWidth={2.5} strokeDasharray="4 3" />
      <path d="M60 50 L69 50" {...st} />
    </g>
  ),
  treasure: (
    <g>
      <rect x={14} y={38} width={52} height={28} rx={5} fill="#b5651d" {...st} />
      <path d="M14 38 Q14 20 40 20 Q66 20 66 38 Z" fill="#c8742a" {...st} />
      <rect x={14} y={44} width={52} height={6} fill="#ffc83d" {...st} strokeWidth={2} />
      <rect x={35} y={40} width={10} height={13} rx={3} fill="#ffc83d" {...st} strokeWidth={2} />
      <path d="M58 12 L60 17 L65 18 L61 21 L62 26 L58 23 L54 26 L55 21 L51 18 L56 17 Z" fill="#ffc83d" {...st} strokeWidth={1.6} />
    </g>
  ),
  island: (
    <g>
      <path d="M6 60 Q40 50 74 60 Q74 68 40 68 Q6 68 6 60 Z" fill="#7fd3ff" {...st} strokeWidth={2} />
      <path d="M16 58 Q40 40 64 58 Z" fill="#ffd98a" {...st} />
      <path d="M40 48 Q38 30 44 18" fill="none" stroke="#8a5a2b" strokeWidth={4} strokeLinecap="round" />
      <path d="M44 18 Q32 14 26 22 M44 18 Q56 12 62 20 M44 18 Q40 8 32 8 M44 18 Q52 8 58 10" fill="none" stroke="#22c79a" strokeWidth={5} strokeLinecap="round" />
    </g>
  ),
  practice: (
    <g>
      <rect x={6} y={18} width={68} height={26} rx={6} fill="#ffffff" {...st} />
      <text x={14} y={36} fontFamily="Fredoka, Lato, sans-serif" fontWeight={700} fontSize={15} letterSpacing={1} fill="#128a5a">CAT</text>
      <rect x={48} y={24} width={3} height={14} rx={1} fill="#8b5cf6" />
      <Cap x={28} y={48} w={24} h={20} fill="#ece4ff" label="S" fs={13} />
    </g>
  ),
  rewards: (
    <g>
      <path d="M24 14 L56 14 L54 36 Q52 48 40 50 Q28 48 26 36 Z" fill="#ffc83d" {...st} />
      <path d="M24 18 Q10 18 14 30 Q18 38 27 38 M56 18 Q70 18 66 30 Q62 38 53 38" fill="none" {...st} />
      <rect x={35} y={50} width={10} height={8} fill="#ffc83d" {...st} strokeWidth={2} />
      <rect x={26} y={58} width={28} height={8} rx={2} fill="#b5651d" {...st} strokeWidth={2} />
      <path d="M40 22 L43 29 L50 29 L44 33 L46 40 L40 36 L34 40 L36 33 L30 29 L37 29 Z" fill="#ffffff" />
    </g>
  ),
  progress: (
    <g>
      <rect x={10} y={46} width={14} height={18} rx={3} fill="#5eead4" {...st} />
      <rect x={30} y={34} width={14} height={30} rx={3} fill="#2dd4bf" {...st} />
      <rect x={50} y={22} width={14} height={42} rx={3} fill="#14b8a6" {...st} />
      <path d="M57 6 L59 11 L64 11 L60 14 L62 19 L57 16 L52 19 L54 14 L50 11 L55 11 Z" fill="#ffc83d" {...st} strokeWidth={1.6} />
      <path d="M6 66 L74 66" {...st} />
    </g>
  ),
  games: (
    <g>
      <circle cx={24} cy={30} r={14} fill="#ff6fb544" stroke="#ff6fb5" strokeWidth={3} />
      <text x={24} y={35.5} textAnchor="middle" fontFamily="Fredoka, Lato, sans-serif" fontWeight={700} fontSize={15} fill={K}>A</text>
      <Cap x={40} y={36} w={28} h={28} fill="#ffe0ee" label="S" fs={17} />
      <circle cx={19} cy={25} r={3} fill="#ffffff" />
    </g>
  ),
  badges: (
    <g>
      <path d="M28 8 L36 30 M52 8 L44 30" stroke="#ff6fb5" strokeWidth={7} strokeLinecap="round" />
      <circle cx={40} cy={46} r={20} fill="#ffc83d" {...st} />
      <circle cx={40} cy={46} r={12} fill="#fff1bf" {...st} strokeWidth={2} />
    </g>
  ),
  robot: (
    <g>
      <line x1={40} y1={18} x2={40} y2={10} {...st} />
      <circle cx={40} cy={8} r={4} fill="#ffc83d" {...st} strokeWidth={2} />
      <rect x={14} y={18} width={52} height={40} rx={14} fill="#38b6ff" {...st} />
      <rect x={21} y={25} width={38} height={26} rx={9} fill={K} />
      <path d="M28 40 Q32 34 36 40 M44 40 Q48 34 52 40" fill="none" stroke="#7cf5ff" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  world: (
    <g>
      <circle cx={40} cy={40} r={24} fill="#38b6ff" {...st} />
      <path d="M24 30 Q32 26 34 34 Q36 42 28 46 M46 22 Q56 26 52 34 Q48 40 56 46" fill="#22c79a" stroke="#22c79a" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={40} cy={40} rx={34} ry={9} fill="none" stroke="#ffc83d" strokeWidth={3} transform="rotate(-18 40 40)" />
    </g>
  ),
};

export type PicName = keyof typeof PICS;

/** A picture in a soft section-coloured backdrop (set --sec-soft with secVars on a parent). */
export function HubArt({ name, size = 72, bare = false }: { name: string; size?: number; bare?: boolean }) {
  const pic = PICS[name] ?? PICS.keyboard;
  const svg = (
    <svg viewBox="0 0 80 80" width={bare ? size : size * 0.86} height={bare ? size : size * 0.86} aria-hidden>
      {pic}
    </svg>
  );
  if (bare) return svg;
  return <span className="sec-art" style={{ width: size, height: size }} aria-hidden>{svg}</span>;
}

export const ACTIVITY_PIC: Record<string, string> = {
  explore: 'keyboard', find: 'find', alphabet: 'alphabet', numbers: 'numbers', memory: 'memory',
  falling: 'falling', bubbles: 'bubbles', catcher: 'catcher', builder: 'builder', treasure: 'treasure',
  words: 'island', practice: 'practice',
};
