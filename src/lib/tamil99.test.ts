import { describe, expect, it } from 'vitest';
import { MEI, TAMIL99, TAMIL99_SHIFT, TAMIL_LEVELS, UYIR, compose, keysFor } from './tamil99';

const k = (s: string) => s.split(' ');

describe('Tamil 99 layout', () => {
  it('puts every letter on its Tamil 99 key', () => {
    // vowels under the left hand
    expect([TAMIL99.KeyA, TAMIL99.KeyQ, TAMIL99.KeyS, TAMIL99.KeyW, TAMIL99.KeyD, TAMIL99.KeyE, TAMIL99.KeyG, TAMIL99.KeyT, TAMIL99.KeyR, TAMIL99.KeyC, TAMIL99.KeyX, TAMIL99.KeyZ].join(''))
      .toBe('அஆஇஈஉஊஎஏஐஒஓஔ');
    // consonants under the right hand (and the far keys)
    const consonantKeys = ['KeyH', 'KeyB', 'BracketLeft', 'BracketRight', 'KeyO', 'KeyP', 'KeyL', 'Semicolon', 'KeyJ', 'KeyK', 'Quote', 'KeyM', 'KeyN', 'KeyV', 'Slash', 'KeyY', 'KeyU', 'KeyI'];
    expect(consonantKeys.map((id) => TAMIL99[id]).join('')).toBe('கஙசஞடணதநபமயரலவழளறன');
    expect(TAMIL99.KeyF).toBe('்');
    expect(TAMIL99_SHIFT.KeyF).toBe('ஃ');
    expect([TAMIL99_SHIFT.KeyQ, TAMIL99_SHIFT.KeyW, TAMIL99_SHIFT.KeyE, TAMIL99_SHIFT.KeyR].join('')).toBe('ஸஷஜஹ');
  });
  it('has 12 vowels and 18 consonants, each on exactly one key', () => {
    expect(UYIR).toHaveLength(12);
    expect(MEI).toHaveLength(18);
    const all = Object.values(TAMIL99);
    expect(new Set(all).size).toBe(all.length);
    [...UYIR.map((u) => u.ch), ...MEI.map((m) => m.ch)].forEach((ch) => expect(all).toContain(ch));
  });
});

describe('Tamil 99 typing rules', () => {
  it('joins a consonant and a vowel into one letter', () => {
    expect(compose(k('KeyH KeyQ'))).toBe('கா');
    expect(compose(k('KeyH KeyS'))).toBe('கி');
    expect(compose(k('KeyH KeyW'))).toBe('கீ');
    expect(compose(k('KeyH KeyD'))).toBe('கு');
    expect(compose(k('KeyH KeyE'))).toBe('கூ');
    expect(compose(k('KeyH KeyG'))).toBe('கெ');
    expect(compose(k('KeyH KeyT'))).toBe('கே');
    expect(compose(k('KeyH KeyR'))).toBe('கை');
    expect(compose(k('KeyH KeyC'))).toBe('கொ');
    expect(compose(k('KeyH KeyX'))).toBe('கோ');
    expect(compose(k('KeyH KeyZ'))).toBe('கௌ');
  });
  it('adds a pulli with F, and by itself for doubled and soft-hard pairs', () => {
    expect(compose(k('KeyH KeyF'))).toBe('க்');
    expect(compose(k('KeyH KeyH'))).toBe('க்க');
    expect(compose(k('KeyH KeyH KeyH'))).toBe('க்கக');
    expect(compose(k('KeyH KeyH KeyH KeyH'))).toBe('க்கக்க');
    expect(compose(k('KeyB KeyH'))).toBe('ங்க');
    expect(compose(k('Semicolon KeyL KeyL'))).toBe('ந்தத');
    expect(compose(k('Semicolon KeyL KeyL KeyL'))).toBe('ந்தத்த');
    expect(compose(k('KeyK KeyJ'))).toBe('ம்ப');
    expect(compose(k('KeyI KeyU'))).toBe('ன்ற');
  });
  it('uses அ to keep letters apart', () => {
    expect(compose(k('KeyH KeyA KeyS'))).toBe('கஇ');
    expect(compose(k('KeyH KeyA KeyH'))).toBe('கக');
    expect(compose(k('KeyH KeyA KeyH KeyH'))).toBe('கக்க');
    expect(compose(k('Semicolon KeyA KeyL'))).toBe('நத');
    expect(compose(k('KeyQ KeyS'))).toBe('ஆஇ');
    expect(compose(k('KeyJ KeyQ KeyS'))).toBe('பாஇ');
  });
  it('finds the keys for every lesson item, and those keys type it back', () => {
    expect(keysFor('அம்மா')).toEqual(k('KeyA KeyK KeyK KeyQ'));
    expect(keysFor('பால்')).toEqual(k('KeyJ KeyQ KeyN KeyF'));
    expect(keysFor('பந்து')).toEqual(k('KeyJ Semicolon KeyL KeyD'));
    for (const lvl of TAMIL_LEVELS) for (const it of lvl.items) expect(compose(keysFor(it.text))).toBe(it.text);
  });
});
