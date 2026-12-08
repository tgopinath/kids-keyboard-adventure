import { describe, expect, it } from 'vitest';
import { LESSONS, UNITS, isUnlocked, lessonStars, visibleLessons, gameToStars } from './lessons';
import { idForChar, typedChar } from './keys';
import { fingerOf, handOf } from './fingers';
import { replayState, type Attempt } from './attempts';

describe('lesson map', () => {
  it('has 60 to 100 lessons across all units, with unique ids and numbers in order', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(60);
    expect(LESSONS.length).toBeLessThanOrEqual(100);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    LESSONS.forEach((l, i) => expect(l.n).toBe(i + 1));
    UNITS.forEach((_, u) => expect(LESSONS.some((l) => l.unit === u)).toBe(true));
  });
  it('starts with the home row F and J', () => {
    expect(LESSONS[0].newKeys).toEqual(['f']);
    expect(LESSONS[1].newKeys).toEqual(['j']);
    expect(LESSONS[2].lines[0]).toBe('fff jjj fjf jfj');
  });
  it('only asks for keys the keyboard has, and every key has a finger', () => {
    for (const l of LESSONS) {
      if (l.type === 'game') { expect(l.game).toBeTruthy(); continue; }
      expect(l.lines.length).toBeGreaterThan(0);
      for (const ch of l.lines.join('')) {
        const id = idForChar(ch);
        expect(id, `${l.id}: ${ch}`).toBeTruthy();
        expect(fingerOf(id!), `${l.id}: ${ch}`).toBeTruthy();
      }
    }
  });
  it('uses only letters learned so far in the home row unit', () => {
    const home = LESSONS.filter((l) => l.unit === 0 && l.type !== 'game');
    const allowed = new Set('fjdksla;gh '.split(''));
    home.forEach((l) => l.lines.join('').split('').forEach((c) => expect(allowed.has(c), `${l.id}: ${c}`).toBe(true)));
  });
  it('includes every lesson type', () => {
    for (const t of ['intro', 'drill', 'words', 'story', 'game']) expect(LESSONS.some((l) => l.type === t)).toBe(true);
  });
  it('filters one-hand lessons to that hand', () => {
    const left = visibleLessons('left');
    const right = visibleLessons('right');
    expect(left.length).toBeGreaterThan(5);
    expect(right.length).toBeGreaterThan(5);
    left.forEach((l) => l.lines.join('').replace(/ /g, '').split('').forEach((c) => expect(handOf(idForChar(c)!)).toBe('left')));
  });
});

describe('five-star scoring and unlocking', () => {
  it('scores accuracy first, then speed against the target', () => {
    expect(lessonStars(50, 30, 5)).toBe(0);
    expect(lessonStars(70, 1, 5)).toBe(1);
    expect(lessonStars(92, 1, 5)).toBe(2);
    expect(lessonStars(98, 1, 5)).toBe(3);
    expect(lessonStars(98, 5, 5)).toBe(4);
    expect(lessonStars(98, 8, 5)).toBe(5);
    expect(lessonStars(85, 20, 5)).toBe(2); // fast but sloppy can't get the top star
    expect(gameToStars(3)).toBe(5);
  });
  it('opens a lesson when the one before has a star', () => {
    expect(isUnlocked(LESSONS, 0, {})).toBe(true);
    expect(isUnlocked(LESSONS, 1, {})).toBe(false);
    expect(isUnlocked(LESSONS, 1, { [LESSONS[0].id]: 1 })).toBe(true);
  });
});

describe('typing helpers', () => {
  it('types lower case unless Shift or Caps Lock', () => {
    expect(typedChar('KeyF')).toBe('f');
    expect(typedChar('KeyF', true)).toBe('F');
    expect(typedChar('KeyF', false, true)).toBe('F');
    expect(typedChar('Slash', true)).toBe('?');
    expect(typedChar('Digit1', true)).toBe('!');
    expect(typedChar('Space')).toBe(' ');
  });
  it('replays an attempt stroke by stroke, with Backspace', () => {
    const a: Attempt = { lessonId: 'x', lines: ['abc', 'd'], at: 0, ms: 0, stars: 0, wpm: 0, acc: 0, strokes: [
      { t: 10, ch: 'a', ok: true }, { t: 20, ch: 'x', ok: false }, { t: 30, back: true }, { t: 40, ch: 'b', ok: true }, { t: 45, ch: 'c', ok: true }, { t: 50, ch: 'd', ok: true },
    ] };
    expect(replayState(a, 25).typed[0]).toEqual([{ ch: 'a', ok: true }, { ch: 'x', ok: false }]);
    expect(replayState(a, 35).typed[0]).toEqual([{ ch: 'a', ok: true }]);
    const end = replayState(a, 100);
    expect(end.typed[0].map((s) => s.ch).join('')).toBe('abc');
    expect(end.typed[1].map((s) => s.ch).join('')).toBe('d');
    expect(end.line).toBe(1);
  });
});
