import { describe, expect, it } from 'vitest';
import { actions, getBook, getState, loadBook } from './store';

// A save written by the app before profiles existed (v1, one child).
const V1 = {
  v: 1,
  profile: { name: 'Asha', avatar: 3 },
  stars: 57,
  coins: 140,
  keyStats: { KeyA: { c: 9, w: 1, ms: 8000 } },
  activities: { find: { level: 2, unlocked: 3, best: { 1: 90 }, rating: { 1: 3 }, plays: 4, hints: false, lastAcc: 90 } },
  lessons: ['l1', 'l2'],
  badges: ['first-key', 'perfect'],
  badgeDates: { 'first-key': 1, perfect: 2 },
  owned: ['skin:sky', 'head:none', 'face:none', 'neck:none', 'world:meadow', 'head:party'],
  equipped: { skin: 'skin:sky', head: 'head:party', face: 'face:none', neck: 'neck:none', world: 'world:meadow' },
  days: {},
  streak: { last: '2026-11-20', count: 3, best: 4 },
  daily: { date: '2026-11-20', progress: [0, 0, 0], claimed: [false, false, false] },
  dailyMetrics: {},
  sessions: [],
  explored: ['KeyA'],
  lettersFound: ['A'],
  wordsBuilt: 2,
  chests: 1,
  gamesPlayed: ['bubbles'],
  bestWpm: 9,
  settings: { music: false, musicVol: 0.3, sfx: true, sfxVol: 0.7, voice: false, voiceVol: 1, theme: 'dark', contrast: true, reducedMotion: true, captions: true },
  createdAt: 1700000000000,
};

describe('profile migration', () => {
  it('turns the old single-child save into the first profile, keeping everything', () => {
    const b = loadBook(null, JSON.stringify(V1));
    expect(b.v).toBe(2);
    expect(b.profiles).toHaveLength(1);
    const p = b.profiles[0];
    expect(b.active).toBe(p.id);
    expect(p.profile).toEqual({ name: 'Asha', avatar: 3, color: 'sky' });
    expect(p.stars).toBe(57);
    expect(p.coins).toBe(140);
    expect(p.badges).toEqual(['first-key', 'perfect']);
    expect(p.owned).toContain('head:party');
    expect(p.equipped.head).toBe('head:party');
    expect(p.lessons).toEqual(['l1', 'l2']);
    expect(p.keyStats.KeyA).toEqual({ c: 9, w: 1, ms: 8000 });
    expect(p.activities.find.unlocked).toBe(3);
    expect(p.settings.theme).toBe('dark');
    expect(p.settings.contrast).toBe(true);
    expect(p.createdAt).toBe(1700000000000);
    // activities added after that save exist with fresh progress
    expect(p.activities.fingers.level).toBe(1);
    expect(p.activities.tamil.unlocked).toBe(1);
  });

  it('prefers the profiles save, and keeps who was playing', () => {
    const a = loadBook(null, JSON.stringify(V1));
    const second = { ...a.profiles[0], id: 'kid2', profile: { name: 'Ravi', avatar: 1, color: 'mint' }, stars: 3 };
    const saved = JSON.stringify({ v: 2, active: 'kid2', profiles: [a.profiles[0], second] });
    const b = loadBook(saved, JSON.stringify({ ...V1, stars: 999 }));
    expect(b.profiles.map((p) => p.profile.name)).toEqual(['Asha', 'Ravi']);
    expect(b.active).toBe('kid2');
    expect(b.profiles[0].stars).toBe(57); // the old save is not read again
  });

  it('falls back to the old save if the profiles save is damaged, and never throws', () => {
    expect(loadBook('{not json', JSON.stringify(V1)).profiles[0].stars).toBe(57);
    expect(loadBook('{"v":2,"profiles":[]}', JSON.stringify(V1)).profiles[0].stars).toBe(57);
    const empty = loadBook('garbage', 'garbage');
    expect(empty.profiles).toHaveLength(1);
    expect(empty.profiles[0].stars).toBe(0);
    expect(loadBook(null, null).profiles).toHaveLength(1);
  });

  it('repairs a missing or unknown active id and duplicate ids', () => {
    const a = loadBook(null, JSON.stringify(V1)).profiles[0];
    const b = loadBook(JSON.stringify({ v: 2, active: 'gone', profiles: [a, { ...a }] }), null);
    expect(b.active).toBe(b.profiles[0].id);
    expect(new Set(b.profiles.map((p) => p.id)).size).toBe(2);
  });
});

describe('profiles', () => {
  it('keeps progress, coins, badges, items and settings separate per child', () => {
    const first = getState().id;
    actions.addCoins(50);
    actions.settings({ theme: 'dark' });
    const second = actions.addProfile({ name: 'Ravi', avatar: 2, color: 'mint' })!;
    expect(getState().id).toBe(second);
    expect(getState().coins).toBe(0);
    expect(getState().badges).toEqual([]);
    expect(getState().settings.theme).toBe('dark'); // starts from the current settings…
    actions.settings({ theme: 'light' }); // …but changes only this child's
    actions.addCoins(5);
    actions.switchProfile(first);
    expect(getState().coins).toBe(50);
    expect(getState().settings.theme).toBe('dark');
    actions.profile({ name: 'Riya' }, second);
    expect(getBook().profiles.find((p) => p.id === second)!.profile.name).toBe('Riya');
    expect(actions.deleteProfile(second)).toBe(true);
    expect(getBook().profiles).toHaveLength(1);
    expect(actions.deleteProfile(first)).toBe(false); // the last child stays
  });

  it('resets one child without touching their name, picture or settings', () => {
    actions.profile({ name: 'Asha', avatar: 4, color: 'pink' });
    actions.addCoins(9);
    const id = getState().id;
    actions.resetAll();
    expect(getState().id).toBe(id);
    expect(getState().coins).toBe(0);
    expect(getState().profile).toEqual({ name: 'Asha', avatar: 4, color: 'pink' });
  });
});
