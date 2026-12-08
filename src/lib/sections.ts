import type { CSSProperties } from 'react';
import type { ActivityId } from './activities';

/** Colour identity per area of the app. Each maps to --sec-<name>, -soft and -ink tokens in index.css. */
export type Section = 'learn' | 'games' | 'words' | 'practice' | 'rewards' | 'progress' | 'streak';

export const SECTION_OF: Record<ActivityId, Section> = {
  explore: 'learn', find: 'learn', alphabet: 'learn', numbers: 'learn', memory: 'learn',
  falling: 'games', bubbles: 'games', catcher: 'games', builder: 'games', treasure: 'games',
  words: 'words', practice: 'practice',
};

/** Style that sets --sec-base / --sec-soft / --sec-ink (and --sec for progress bars) for a subtree. */
export const secVars = (s: Section): CSSProperties =>
  ({ '--sec-base': `var(--sec-${s})`, '--sec-soft': `var(--sec-${s}-soft)`, '--sec-ink': `var(--sec-${s}-ink)`, '--sec': `var(--sec-${s})` }) as CSSProperties;

/** Daily challenge metric → the area it belongs to. */
export function sectionOfMetric(metric: string): Section {
  if (metric === 'stars') return 'rewards';
  if (metric === 'words') return 'words';
  if (metric === 'play:practice' || metric === 'play:path') return 'practice';
  if (/^play:(falling|bubbles|catcher|builder|treasure)$/.test(metric)) return 'games';
  return 'learn';
}
