// The lesson map: ~100 short typing lessons generated from data, grouped into units.
// Lessons are deterministic (seeded by id) so a replay of an attempt always matches its text.
import { ACTIVITIES, type ActivityId } from './activities';
import { handOf } from './fingers';
import { idForChar } from './keys';

export type LessonType = 'intro' | 'drill' | 'words' | 'story' | 'game';
export interface StoryPage { text: string; art: string }
export interface MapLesson {
  id: string;
  n: number; // 1-based number on the map
  unit: number;
  title: string;
  type: LessonType;
  newKeys: string[]; // characters introduced in this lesson
  lines: string[]; // what to type (empty for game lessons)
  story?: StoryPage[];
  game?: { activity: ActivityId; level: number };
  hand: 'left' | 'right' | 'both';
  wpmTarget: number;
  strict: boolean; // capitals and shifted symbols must match exactly
}
export interface Unit { title: string; short: string; wpm: number; art: string }

export const UNITS: Unit[] = [
  { title: 'Home row', short: 'Home row', wpm: 4, art: 'keyboard' },
  { title: 'Top row', short: 'Top row', wpm: 5, art: 'keyboard' },
  { title: 'Bottom row', short: 'Bottom row', wpm: 5, art: 'keyboard' },
  { title: 'Numbers', short: 'Numbers', wpm: 3, art: 'numbers' },
  { title: 'Shift and capitals', short: 'Capitals', wpm: 4, art: 'practice' },
  { title: 'Punctuation', short: 'Punctuation', wpm: 4, art: 'practice' },
  { title: 'Words', short: 'Words', wpm: 7, art: 'builder' },
  { title: 'Sentences', short: 'Sentences', wpm: 7, art: 'practice' },
];

// Short, familiar words for children. Filtered per lesson to the keys learned so far.
const WORDS = `a ad add all as ask dad fad fall fast flag flask gag gas glad had half hall has hash lad lag lass sad salad
dash flash glass grass jag jak kid lid did aid ail fail hail jail kail sail tail
a at it is in if fit sit kit hit lit wit tie tied tide ride side hide wide wife life like hike
red rid rug tug hug jug dug fur fir sir stir rest test west jest just dust rust
the they there these their tree free fret great tiger tired type try toy you your yes yet
we wet were wire wise word work world wow was wash wait quit quiet quilt pop pot top tip pit spit
pup put pie pipe ripe paper apple purple people sport port post spot stop step
of off our out up us use used jolly kitty puppy happy hippo
van vat vet move love dove give have five live
me my mum mat map man men mug may make milk mime mile
cat can cup cap car cake cook cow come cold class
box fox six fix wax tax exit
zoo zip zap lazy fizz buzz
bat bag bed big bin bus bee bun ban bell ball book boat bird band
nap net nut nest nice nine nose new now no not
sun sand sock sing song star stem silk soft
ant arm art egg elf end ear eat east even every
hen hot hut hat hop home house horse hand help
ink ice inch idea igloo
jam jet jog joke juice
leg log lip lamp lamb lake leaf lion
pen pig pan pin pink plum plan play park
rat run rain ring rose rock road rabbit
web wind wing wolf wool wave
yak yam yell yoyo yummy
garden monkey banana orange pencil rocket window yellow kitten basket butter dinner jumping sister little winter summer`.split(/\s+/).filter(Boolean);

const LEFT_WORDS = ['we', 'were', 'set', 'sat', 'cat', 'car', 'tea', 'red', 'ref', 'fat', 'fast', 'gas', 'grass', 'dad', 'add', 'saw', 'sew', 'far', 'star', 'rest', 'test', 'west', 'sweet', 'trees', 'great', 'bear', 'beds', 'craft'];
const RIGHT_WORDS = ['you', 'yum', 'him', 'hum', 'hop', 'pop', 'pup', 'pin', 'oil', 'joy', 'jump', 'only', 'pool', 'look', 'kiln', 'lion', 'pony', 'puppy', 'hymn', 'moon', 'noon', 'milk', 'mink', 'monk', 'oh', 'no', 'up', 'in', 'on'];

function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

function introLines(k: string) {
  return [`${k} ${k} ${k} ${k}`, `${k}${k} ${k}${k} ${k}${k}`, `${k}${k}${k} ${k} ${k}${k}${k}`];
}
function drillLines(seed: string, keys: string[], lines = 3, groups = 4) {
  const r = rng(seed);
  const out: string[] = [];
  // first line: each new key three times, like "fff jjj fjf jfj"
  if (keys.length >= 2) {
    const [a, b] = keys;
    out.push(`${a}${a}${a} ${b}${b}${b} ${a}${b}${a} ${b}${a}${b}`);
  }
  while (out.length < lines) {
    const g: string[] = [];
    for (let i = 0; i < groups; i++) g.push(Array.from({ length: 2 + Math.floor(r() * 2) }, () => pick(r, keys)).join(''));
    out.push(g.join(' '));
  }
  return out;
}
function wordLines(seed: string, allowed: Set<string>, must: string[], pool = WORDS, lines = 3, per = 4) {
  const ok = pool.filter((w) => [...w].every((c) => allowed.has(c)));
  const withNew = ok.filter((w) => must.some((m) => w.includes(m)));
  const r = rng(seed);
  if (ok.length < 4) return null;
  const out: string[] = [];
  for (let l = 0; l < lines; l++) {
    const ws: string[] = [];
    for (let i = 0; i < per; i++) ws.push(pick(r, withNew.length && r() < 0.6 ? withNew : ok));
    out.push(ws.join(' '));
  }
  return out;
}

function handOfText(lines: string[]): 'left' | 'right' | 'both' {
  const hands = new Set<string>();
  for (const ch of lines.join('')) {
    if (ch === ' ') continue;
    const id = idForChar(ch);
    if (!id) continue;
    if (ch !== ch.toLowerCase() || /[!?:"]/.test(ch)) hands.add('both'); // needs Shift on the other hand
    hands.add(handOf(id));
  }
  if (hands.size === 1) return [...hands][0] as 'left' | 'right' | 'both';
  return 'both';
}

const NAME = (k: string) => (k === ';' ? 'semicolon' : k === ',' ? 'comma' : k === '.' ? 'full stop' : k === '/' ? 'slash' : k === '?' ? 'question mark' : k === '!' ? 'exclamation mark' : k === "'" ? 'apostrophe' : k.toUpperCase());

function build(): MapLesson[] {
  const out: MapLesson[] = [];
  const known = new Set<string>([' ']);
  const add = (l: Omit<MapLesson, 'n' | 'hand' | 'wpmTarget'> & { wpmTarget?: number }) => {
    out.push({ ...l, n: out.length + 1, hand: l.type === 'game' ? 'both' : handOfText(l.lines), wpmTarget: l.wpmTarget ?? UNITS[l.unit].wpm });
  };
  const letterUnit = (unit: number, groups: [string, string][], wordsAfter: number[], game: MapLesson['game'], story?: StoryPage[]) => {
    groups.forEach(([a, b], gi) => {
      for (const k of [a, b]) {
        known.add(k);
        add({ id: `u${unit}-${k}`, unit, title: `Meet ${NAME(k)}`, type: 'intro', newKeys: [k], lines: introLines(k), strict: false, wpmTarget: Math.max(2, UNITS[unit].wpm - 2) });
      }
      add({ id: `u${unit}-d${gi}`, unit, title: `${NAME(a)} and ${NAME(b)}`, type: 'drill', newKeys: [a, b], lines: drillLines(`u${unit}-d${gi}`, [a, b, ...(gi > 0 ? groups[gi - 1] : [])]), strict: false });
      if (wordsAfter.includes(gi)) {
        const lines = wordLines(`u${unit}-w${gi}`, known, [a, b]);
        if (lines) add({ id: `u${unit}-w${gi}`, unit, title: 'Words so far', type: 'words', newKeys: [], lines, strict: false });
      }
    });
    if (story) add({ id: `u${unit}-story`, unit, title: 'A little story', type: 'story', newKeys: [], lines: story.map((p) => p.text), story, strict: false });
    if (game) add({ id: `u${unit}-game`, unit, title: 'Game checkpoint', type: 'game', newKeys: [], lines: [], game, strict: false });
  };

  letterUnit(0, [['f', 'j'], ['d', 'k'], ['s', 'l'], ['a', ';'], ['g', 'h']], [2, 3, 4], { activity: 'bubbles', level: 1 });
  letterUnit(1, [['e', 'i'], ['r', 'u'], ['t', 'y'], ['w', 'o'], ['q', 'p']], [0, 2, 4], { activity: 'falling', level: 2 }, [
    { text: 'i see a red kite', art: 'kite' },
    { text: 'the kite is up high', art: 'sun' },
    { text: 'it flies far away', art: 'tree' },
  ]);
  letterUnit(2, [['v', 'm'], ['c', ','], ['x', '.'], ['z', '/'], ['b', 'n']], [1, 3, 4], { activity: 'catcher', level: 1 });

  // Numbers: one intro per pair, then a drill
  const nums: [string, string][] = [['4', '7'], ['3', '8'], ['2', '9'], ['1', '0'], ['5', '6']];
  nums.forEach(([a, b], gi) => {
    known.add(a);
    known.add(b);
    add({ id: `u3-${a}${b}`, unit: 3, title: `Meet ${a} and ${b}`, type: 'intro', newKeys: [a, b], lines: [...introLines(a).slice(0, 2), ...introLines(b).slice(0, 2)], strict: false });
    add({ id: `u3-d${gi}`, unit: 3, title: `${a} ${b} drill`, type: 'drill', newKeys: [a, b], lines: drillLines(`u3-d${gi}`, [a, b, ...(gi > 0 ? nums[gi - 1] : [])]), strict: false });
  });
  add({ id: 'u3-game', unit: 3, title: 'Game checkpoint', type: 'game', newKeys: [], lines: [], game: { activity: 'numbers', level: 5 }, strict: false });

  // Shift and capitals: right-hand capitals use the left Shift, and the other way round
  add({ id: 'u4-shiftl', unit: 4, title: 'Left Shift', type: 'intro', newKeys: ['J', 'K', 'L'], lines: ['J J J', 'K K K', 'L L L', 'Jj Kk Ll'], strict: true });
  add({ id: 'u4-dl', unit: 4, title: 'Capitals with left Shift', type: 'drill', newKeys: [], lines: ['Jim Kim Lily', 'Max Nina Pip', 'Hop Jog Kick'], strict: true });
  add({ id: 'u4-shiftr', unit: 4, title: 'Right Shift', type: 'intro', newKeys: ['F', 'D', 'S'], lines: ['F F F', 'D D D', 'S S S', 'Ff Dd Ss'], strict: true });
  add({ id: 'u4-dr', unit: 4, title: 'Capitals with right Shift', type: 'drill', newKeys: [], lines: ['Sam Tess Dev', 'Ada Ravi Ezra', 'Wow Get Set'], strict: true });
  add({ id: 'u4-names', unit: 4, title: 'Names', type: 'words', newKeys: [], lines: ['Asha Ben Cara Dev', 'Ella Finn Gita Hari', 'Ivy Jai Kiran Leo'], strict: true });
  add({ id: 'u4-caps', unit: 4, title: 'Capital first', type: 'words', newKeys: [], lines: ['The sun is up', 'My cat is fat', 'We can run'], strict: true });

  // Punctuation (. and , came with the bottom row)
  for (const [k, lines] of [['?', ['? ? ?', 'who? why?', 'is it fun?']], ['!', ['! ! !', 'yes! wow!', 'we won!']], ["'", ["' ' '", "it's I'm", "we're here"]]] as [string, string[]][]) {
    add({ id: `u5-${k === '?' ? 'q' : k === '!' ? 'x' : 'a'}`, unit: 5, title: `Meet ${NAME(k)}`, type: 'intro', newKeys: [k], lines: lines.slice(0, 1).concat(lines.slice(0, 1)), strict: true });
    add({ id: `u5-d${k === '?' ? 'q' : k === '!' ? 'x' : 'a'}`, unit: 5, title: `Using ${NAME(k)}`, type: 'drill', newKeys: [k], lines: lines.slice(1), strict: true });
  }
  add({ id: 'u5-mix', unit: 5, title: 'Mixed marks', type: 'words', newKeys: [], lines: ['Is it hot? Yes!', "I'm here, Mum.", 'Wow, a big dog!'], strict: true });

  // Words
  const all = new Set('abcdefghijklmnopqrstuvwxyz '.split(''));
  const byLen = (min: number, max: number) => WORDS.filter((w) => w.length >= min && w.length <= max);
  add({ id: 'u6-short', unit: 6, title: 'Little words', type: 'words', newKeys: [], lines: wordLines('u6-short', all, [], byLen(2, 3))!, strict: false });
  add({ id: 'u6-four', unit: 6, title: 'Four-letter words', type: 'words', newKeys: [], lines: wordLines('u6-four', all, [], byLen(4, 4))!, strict: false });
  add({ id: 'u6-five', unit: 6, title: 'Five-letter words', type: 'words', newKeys: [], lines: wordLines('u6-five', all, [], byLen(5, 5), 3, 3)!, strict: false });
  add({ id: 'u6-long', unit: 6, title: 'Long words', type: 'words', newKeys: [], lines: wordLines('u6-long', all, [], byLen(6, 9), 3, 2)!, strict: false });
  add({ id: 'u6-left', unit: 6, title: 'Left-hand words', type: 'words', newKeys: [], lines: wordLines('u6-left', all, [], LEFT_WORDS)!, strict: false });
  add({ id: 'u6-right', unit: 6, title: 'Right-hand words', type: 'words', newKeys: [], lines: wordLines('u6-right', all, [], RIGHT_WORDS)!, strict: false });
  add({ id: 'u6-game', unit: 6, title: 'Game checkpoint', type: 'game', newKeys: [], lines: [], game: { activity: 'builder', level: 2 }, strict: false });

  // Sentences and stories
  add({ id: 'u7-s1', unit: 7, title: 'First sentences', type: 'words', newKeys: [], lines: ['I like my cat.', 'The sun is hot.', 'We can run fast.'], strict: true });
  add({ id: 'u7-s2', unit: 7, title: 'At the park', type: 'words', newKeys: [], lines: ['We go to the park.', 'I see a big tree.', 'A bird sings.'], strict: true });
  add({ id: 'u7-story1', unit: 7, title: 'Story: the cat and the dog', type: 'story', newKeys: [], lines: [], story: [
    { text: 'The cat sat on a mat.', art: 'cat' },
    { text: 'Then a dog came by.', art: 'dog' },
    { text: 'They had a long nap.', art: 'moon' },
  ], strict: true });
  add({ id: 'u7-s3', unit: 7, title: 'Questions', type: 'words', newKeys: [], lines: ['Can you hop?', 'Is it time to eat?', 'Who has my hat?'], strict: true });
  add({ id: 'u7-story2', unit: 7, title: 'Story: the red ball', type: 'story', newKeys: [], lines: [], story: [
    { text: 'Sam has a red ball.', art: 'ball' },
    { text: 'He kicks it up high.', art: 'sun' },
    { text: 'It lands in a tree!', art: 'tree' },
  ], strict: true });
  add({ id: 'u7-s4', unit: 7, title: 'Long sentences', type: 'words', newKeys: [], lines: ['My dog likes to run in the sand.', 'We had cake and juice at noon.'], strict: true });
  add({ id: 'u7-game', unit: 7, title: 'Game checkpoint', type: 'game', newKeys: [], lines: [], game: { activity: 'treasure', level: 3 }, strict: false });

  // story lessons type their pages
  for (const l of out) if (l.story) { l.lines = l.story.map((p) => p.text); l.hand = handOfText(l.lines); }
  return out;
}

export const LESSONS: MapLesson[] = build();
export const LESSON_BY_ID: Record<string, MapLesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

/** 0–5 stars from accuracy and speed. Under 60% accuracy is a try-again (0 stars). */
export function lessonStars(acc: number, wpm: number, target: number): number {
  if (acc < 60) return 0;
  let s = acc >= 97 ? 3 : acc >= 90 ? 2 : 1;
  if (wpm >= target) s++;
  if (wpm >= target * 1.6 && acc >= 90) s++;
  return Math.min(5, s);
}
/** Game checkpoints: the game's own 0–3 rating as map stars. */
export const gameToStars = (rating: number) => [0, 3, 4, 5][rating] ?? 0;

/** Lessons shown for the one-hand setting. */
export function visibleLessons(oneHand: 'off' | 'left' | 'right'): MapLesson[] {
  if (oneHand === 'off') return LESSONS;
  return LESSONS.filter((l) => l.hand === oneHand);
}
/** A lesson is open when the one before it (in the visible list) has at least one star. */
export function isUnlocked(list: MapLesson[], i: number, stars: Record<string, number>) {
  return i === 0 || (stars[list[i - 1].id] ?? 0) >= 1;
}

/** Where a lesson tile goes: the typing lesson screen, or the game for a checkpoint. */
export const lessonRoute = (l: MapLesson) =>
  l.game ? `${ACTIVITIES[l.game.activity].route}?level=${l.game.level}&lesson=${l.id}` : `/lesson?id=${l.id}`;

/** Picture for a lesson tile or card. */
export const lessonPic = (l: MapLesson) =>
  l.type === 'game' ? 'games' : l.type === 'story' ? 'alphabet' : l.type === 'words' ? 'builder' : l.unit === 3 ? 'numbers' : l.type === 'intro' ? 'find' : 'practice';
