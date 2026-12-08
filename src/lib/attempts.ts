// The last attempt per lesson, kept for the replay. Stored apart from progress so the main save stays small.

/** One keystroke: a typed character (with whether it was right) or a Backspace, `t` ms after the start. */
export type Stroke = { t: number; ch: string; ok: boolean } | { t: number; back: true };
export interface Attempt { lessonId: string; lines: string[]; strokes: Stroke[]; at: number; ms: number; stars: number; wpm: number; acc: number }

const KEY = 'kids-keyboard-adventure:attempts';

function readAll(): Record<string, Attempt> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveAttempt(a: Attempt) {
  const all = readAll();
  all[a.lessonId] = a;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage full: keep only the newest attempts
    const newest = Object.values(all).sort((x, y) => y.at - x.at).slice(0, 20);
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(newest.map((x) => [x.lessonId, x]))));
    } catch {
      /* give up quietly */
    }
  }
}
export const getAttempt = (lessonId: string): Attempt | null => readAll()[lessonId] ?? null;
export const allAttempts = (): Attempt[] => Object.values(readAll()).sort((a, b) => b.at - a.at);
export const clearAttempts = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

/** Rebuild the typed state of each line at time t (ms) from the strokes. */
export function replayState(a: Attempt, t: number) {
  const typed: { ch: string; ok: boolean }[][] = a.lines.map(() => []);
  let line = 0;
  for (const s of a.strokes) {
    if (s.t > t) break;
    if ('back' in s) {
      typed[line].pop();
      continue;
    }
    typed[line].push({ ch: s.ch, ok: s.ok });
    if (typed[line].length >= a.lines[line].length && line < a.lines.length - 1) line++;
  }
  return { typed, line };
}
