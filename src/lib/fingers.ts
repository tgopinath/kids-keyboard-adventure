// Which finger presses which key (standard touch-typing), used by the finger guide and the hands.

export type Finger = 'lp' | 'lr' | 'lm' | 'li' | 'ri' | 'rm' | 'rr' | 'rp' | 'th';
export const FINGER_NAME: Record<Finger, string> = {
  lp: 'left little finger', lr: 'left ring finger', lm: 'left middle finger', li: 'left pointer finger',
  ri: 'right pointer finger', rm: 'right middle finger', rr: 'right ring finger', rp: 'right little finger', th: 'thumb',
};

const MAP: Record<string, Finger> = {};
const put = (f: Finger, ids: string[]) => ids.forEach((id) => (MAP[id] = f));
const K = (s: string) => s.split('').map((c) => `Key${c}`);
put('lp', ['Backquote', 'Digit1', 'Tab', 'CapsLock', 'ShiftLeft', 'ControlLeft', 'Escape', ...K('QAZ')]);
put('lr', ['Digit2', ...K('WSX')]);
put('lm', ['Digit3', ...K('EDC')]);
put('li', ['Digit4', 'Digit5', ...K('RTFGVB')]);
put('ri', ['Digit6', 'Digit7', ...K('YUHJNM')]);
put('rm', ['Digit8', 'Comma', ...K('IK')]);
put('rr', ['Digit9', 'Period', ...K('OL')]);
put('rp', ['Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Slash', 'Enter', 'Backspace', 'ShiftRight', 'ControlRight', ...K('P')]);
put('th', ['Space', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight']);

export const fingerOf = (id: string): Finger | null => MAP[id] ?? null;
export const handOf = (id: string): 'left' | 'right' | 'both' => {
  const f = MAP[id];
  if (!f || f === 'th') return 'both';
  return f[0] === 'l' ? 'left' : 'right';
};

/** Finger colours (one per finger, mirrored on both hands). Light tints for keys, a strong tone for the hands. */
export const FINGER_TINT: Record<Finger, string> = {
  lp: 'var(--f-pinky)', lr: 'var(--f-ring)', lm: 'var(--f-middle)', li: 'var(--f-index)',
  ri: 'var(--f-index2)', rm: 'var(--f-middle)', rr: 'var(--f-ring)', rp: 'var(--f-pinky)', th: 'var(--f-thumb)',
};
export const FINGER_STRONG: Record<Finger, string> = {
  lp: 'var(--f-pinky-s)', lr: 'var(--f-ring-s)', lm: 'var(--f-middle-s)', li: 'var(--f-index-s)',
  ri: 'var(--f-index2-s)', rm: 'var(--f-middle-s)', rr: 'var(--f-ring-s)', rp: 'var(--f-pinky-s)', th: 'var(--f-thumb-s)',
};

/** Shift: a capital or a shifted symbol is typed with Shift on the other hand. */
export const shiftFor = (id: string) => (handOf(id) === 'left' ? 'ShiftRight' : 'ShiftLeft');
