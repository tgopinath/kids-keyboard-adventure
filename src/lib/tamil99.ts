// Tamil 99: the Tamil keyboard layout approved by the Government of Tamil Nadu (G.O., 13 June 1999).
// Key positions checked against two independent implementations:
//   - Microsoft's KBDTAM99 layout (kbdlayout.info/kbdtam99, KLC export)
//   - m17n-db ta-tamil99.mim (Red Hat), which also spells out the typing rules used by compose() below.
// Vowels (உயிர்) sit under the left hand, consonants (மெய்) under the right, புள்ளி (pulli) on F.

/** Unshifted character on each key (key ids are KeyboardEvent.code). */
export const TAMIL99: Record<string, string> = {
  KeyQ: 'ஆ', KeyW: 'ஈ', KeyE: 'ஊ', KeyR: 'ஐ', KeyT: 'ஏ', KeyY: 'ள', KeyU: 'ற', KeyI: 'ன', KeyO: 'ட', KeyP: 'ண', BracketLeft: 'ச', BracketRight: 'ஞ',
  KeyA: 'அ', KeyS: 'இ', KeyD: 'உ', KeyF: '்', KeyG: 'எ', KeyH: 'க', KeyJ: 'ப', KeyK: 'ம', KeyL: 'த', Semicolon: 'ந', Quote: 'ய',
  KeyZ: 'ஔ', KeyX: 'ஓ', KeyC: 'ஒ', KeyV: 'வ', KeyB: 'ங', KeyN: 'ல', KeyM: 'ர', Slash: 'ழ',
};
/** Shift characters that are Tamil letters: the grantha consonants and ஆய்த எழுத்து (aytham). */
export const TAMIL99_SHIFT: Record<string, string> = {
  KeyQ: 'ஸ', KeyW: 'ஷ', KeyE: 'ஜ', KeyR: 'ஹ', KeyT: 'க்ஷ', KeyY: 'ஶ்ரீ', KeyU: 'ஶ', KeyF: 'ஃ',
};

export const PULLI = '்';

/** The 12 vowels, in alphabet order, with the sign each one becomes after a consonant. */
export const UYIR: { ch: string; sign: string; roman: string }[] = [
  { ch: 'அ', sign: '', roman: 'a' },
  { ch: 'ஆ', sign: 'ா', roman: 'aa' },
  { ch: 'இ', sign: 'ி', roman: 'i' },
  { ch: 'ஈ', sign: 'ீ', roman: 'ee' },
  { ch: 'உ', sign: 'ு', roman: 'u' },
  { ch: 'ஊ', sign: 'ூ', roman: 'oo' },
  { ch: 'எ', sign: 'ெ', roman: 'e' },
  { ch: 'ஏ', sign: 'ே', roman: 'ae' },
  { ch: 'ஐ', sign: 'ை', roman: 'ai' },
  { ch: 'ஒ', sign: 'ொ', roman: 'o' },
  { ch: 'ஓ', sign: 'ோ', roman: 'oa' },
  { ch: 'ஔ', sign: 'ௌ', roman: 'au' },
];
/** The 18 consonants, in alphabet order (each carries the vowel அ until a sign or pulli changes it). */
export const MEI: { ch: string; roman: string; group: 'hard' | 'soft' | 'middle' }[] = [
  { ch: 'க', roman: 'ka', group: 'hard' },
  { ch: 'ங', roman: 'nga', group: 'soft' },
  { ch: 'ச', roman: 'cha', group: 'hard' },
  { ch: 'ஞ', roman: 'nya', group: 'soft' },
  { ch: 'ட', roman: 'ṭa', group: 'hard' },
  { ch: 'ண', roman: 'ṇa', group: 'soft' },
  { ch: 'த', roman: 'tha', group: 'hard' },
  { ch: 'ந', roman: 'na', group: 'soft' },
  { ch: 'ப', roman: 'pa', group: 'hard' },
  { ch: 'ம', roman: 'ma', group: 'soft' },
  { ch: 'ய', roman: 'ya', group: 'middle' },
  { ch: 'ர', roman: 'ra', group: 'middle' },
  { ch: 'ல', roman: 'la', group: 'middle' },
  { ch: 'வ', roman: 'va', group: 'middle' },
  { ch: 'ழ', roman: 'zha', group: 'middle' },
  { ch: 'ள', roman: 'ḷa', group: 'middle' },
  { ch: 'ற', roman: 'ṟa', group: 'hard' },
  { ch: 'ன', roman: 'ṉa', group: 'soft' },
];

export const KEY_OF: Record<string, string> = Object.fromEntries(Object.entries(TAMIL99).map(([k, ch]) => [ch, k]));
const VOWEL_SIGN: Record<string, string> = Object.fromEntries(UYIR.map((u) => [u.ch, u.sign]));
const CONSONANTS = new Set(MEI.map((m) => m.ch));
/** Soft consonant followed by its hard partner gets a pulli by itself: ங்க ஞ்ச ண்ட ந்த ம்ப ன்ற. */
const SOFT_HARD: Record<string, string> = { 'ங': 'க', 'ஞ': 'ச', 'ண': 'ட', 'ந': 'த', 'ம': 'ப', 'ன': 'ற' };

export const isUyir = (ch: string) => ch in VOWEL_SIGN;
export const isMei = (ch: string) => CONSONANTS.has(ch);

/**
 * What a run of unshifted key presses types on a Tamil 99 keyboard. Follows the layout's rules:
 *  - consonant + vowel key → one joined letter (க + ஆ → கா); consonant + அ just confirms க
 *  - consonant + pulli (F) → க்
 *  - the same consonant twice → the first gets a pulli (க + க → க்க), and so does a soft consonant
 *    before its hard partner (ந + த → ந்த); right after an automatic pulli that rule rests for one key
 *  - அ after a consonant unlinks it: the next vowel stands alone and the next consonant gets no pulli
 */
export function compose(keys: string[]): string {
  let out = '';
  let prev: string | null = null; // the last thing typed, if it was a bare consonant that can still join
  let rest = false; // automatic pulli is resting for this key
  for (const id of keys) {
    const ch = TAMIL99[id];
    if (!ch) {
      if (id === 'Space') out += ' ';
      prev = null;
      rest = false;
      continue;
    }
    if (ch === PULLI) {
      out += PULLI;
      prev = null;
      rest = false;
      continue;
    }
    if (isUyir(ch)) {
      if (prev && ch === 'அ') {
        prev = null;
        rest = true; // அ unlinks the consonant before it
        continue;
      }
      out += prev ? VOWEL_SIGN[ch] : ch;
      prev = null;
      rest = false;
      continue;
    }
    // a consonant
    if (prev && !rest && (prev === ch || SOFT_HARD[prev] === ch)) {
      out += PULLI + ch;
      rest = true;
    } else {
      out += ch;
      rest = false;
    }
    prev = ch;
  }
  return out;
}

/** Shortest key presses that type a Tamil word on Tamil 99 (letters, signs, pulli). */
export function keysFor(text: string): string[] {
  const keys: string[] = [];
  const cps = [...text];
  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    if (c === ' ') {
      keys.push('Space');
      continue;
    }
    if (c === PULLI) {
      // a doubled or soft-hard pair: the pulli comes by itself, so F is skipped
      const before = cps[i - 1];
      const next = cps[i + 1];
      const auto = !!before && !!next && isMei(before) && (before === next || SOFT_HARD[before] === next) && !autoBlocked(cps, i - 1);
      if (!auto) keys.push(KEY_OF[c]);
      continue;
    }
    if (KEY_OF[c]) {
      keys.push(KEY_OF[c]);
      continue;
    }
    const vowel = UYIR.find((u) => u.sign === c);
    if (vowel) {
      keys.push(KEY_OF[vowel.ch]);
      continue;
    }
    throw new Error(`No Tamil 99 key for ${c}`);
  }
  return keys;
}
// An automatic pulli can't follow another automatic pulli straight away (க்க்க is typed with F).
function autoBlocked(cps: string[], consonantAt: number): boolean {
  const p1 = cps[consonantAt - 1];
  const p2 = cps[consonantAt - 2];
  return p1 === PULLI && !!p2 && (p2 === cps[consonantAt] || SOFT_HARD[p2] === cps[consonantAt]);
}

/** Joined letter (உயிர்மெய்) for a consonant and a vowel: க + ஆ → கா. */
export const join = (mei: string, uyir: string) => mei + (VOWEL_SIGN[uyir] ?? '');

// ---------- lesson content ----------

export interface TamilItem {
  /** what the child types */
  text: string;
  /** shown under the letter, e.g. "aa" or "kaa" */
  roman: string;
  /** a little sum explaining a joined letter: க + ஆ = கா */
  parts?: string[];
  /** English meaning for words */
  meaning?: string;
}

const MEI_ROMAN: Record<string, string> = Object.fromEntries(MEI.map((m) => [m.ch, m.roman]));
const consonantRoot = (m: string) => MEI_ROMAN[m].replace(/a$/, '');

const UYIRMEI_SET: [string, string][] = [
  ['க', 'ஆ'], ['க', 'இ'], ['க', 'ஈ'], ['க', 'உ'], ['க', 'ஊ'], ['க', 'எ'], ['க', 'ஏ'], ['க', 'ஐ'], ['க', 'ஒ'], ['க', 'ஓ'], ['க', 'ஔ'],
  ['ம', 'ஆ'], ['ப', 'ஆ'], ['த', 'ஆ'], ['ந', 'ஆ'], ['ம', 'ஈ'], ['ப', 'ஊ'], ['வ', 'ஈ'], ['ச', 'ஏ'], ['ல', 'ஐ'], ['ர', 'ஓ'], ['ட', 'உ'], ['ய', 'ஆ'],
];

export const TAMIL_LEVELS: { name: string; pick: number; items: TamilItem[] }[] = [
  { name: 'உயிர் எழுத்துகள் (vowels)', pick: 10, items: UYIR.map((u) => ({ text: u.ch, roman: u.roman })) },
  {
    name: 'மெய்: க ச ட த ப ற',
    pick: 10,
    items: MEI.filter((m) => m.group === 'hard').map((m) => ({ text: m.ch, roman: m.roman })),
  },
  { name: 'மெய் எழுத்துகள் (consonants)', pick: 12, items: MEI.map((m) => ({ text: m.ch, roman: m.roman })) },
  {
    name: 'உயிர்மெய் (joined letters)',
    pick: 10,
    items: UYIRMEI_SET.map(([m, u]) => ({ text: join(m, u), roman: consonantRoot(m) + UYIR.find((x) => x.ch === u)!.roman, parts: [m, u] })),
  },
  {
    name: 'புள்ளி and words',
    pick: 8,
    items: [
      { text: 'க்', roman: 'k', parts: ['க', PULLI] },
      { text: 'ம்', roman: 'm', parts: ['ம', PULLI] },
      { text: 'அம்மா', roman: 'ammaa', meaning: 'mother' },
      { text: 'அப்பா', roman: 'appaa', meaning: 'father' },
      { text: 'பால்', roman: 'paal', meaning: 'milk' },
      { text: 'மரம்', roman: 'maram', meaning: 'tree' },
      { text: 'கண்', roman: 'kaṇ', meaning: 'eye' },
      { text: 'பூ', roman: 'poo', meaning: 'flower' },
      { text: 'மீன்', roman: 'meen', meaning: 'fish' },
      { text: 'நாய்', roman: 'naai', meaning: 'dog' },
      { text: 'பந்து', roman: 'pandhu', meaning: 'ball' },
      { text: 'யானை', roman: 'yaanai', meaning: 'elephant' },
    ],
  },
];
