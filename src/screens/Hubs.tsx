import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { ACTIVITIES, GAME_IDS, LEARN_IDS, type ActivityId } from '../lib/activities';
import { SECTION_OF, secVars, type Section } from '../lib/sections';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { Bot, Stars, TopBar } from '../components/ui';
import { ACTIVITY_PIC, HubArt } from '../components/HubArt';

/** A hub tile: picture first, so children who can't read yet still know what it is. */
export function PicTile({ title, sub, pic, to, section, extra, label }: { title: string; sub?: string; pic: string; to: string; section: Section; extra?: ReactNode; label?: string }) {
  return (
    <button type="button" onClick={() => go(to)} style={secVars(section)} aria-label={label ?? title}
      className="panel sec-tile flex min-h-[112px] items-center gap-4 p-3 pr-4 text-left transition-colors hover:border-[var(--sec-base)]">
      <HubArt name={pic} size={76} />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold leading-snug">{title}</span>
        {sub && <span className="block text-[13px] muted">{sub}</span>}
        {extra}
      </span>
      <ChevronRight size={18} className="sec-ink shrink-0" aria-hidden />
    </button>
  );
}

export function ActivityCard({ id }: { id: ActivityId; n?: number }) {
  const meta = ACTIVITIES[id];
  const a = useStore((s) => s.activities[id]);
  const totalStars = Object.values(a.rating).reduce((x, y) => x + y, 0);
  const stars = Math.min(3, Math.round(totalStars / meta.levels.length));
  return (
    <PicTile title={meta.name} pic={ACTIVITY_PIC[id]} to={meta.route} section={SECTION_OF[id]}
      label={`${meta.name}. Level ${a.level} of ${meta.levels.length}. ${stars} of 3 stars.`}
      extra={
        <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] muted">
          Level {a.level} of {meta.levels.length}
          <Stars n={stars} size={15} />
        </span>
      } />
  );
}

/** Coloured hub header with the section's picture. */
export function HubHeader({ section, pic, title, line }: { section: Section; pic: string; title: string; line: string }) {
  return (
    <div className="panel sec-tile flex items-center gap-4 p-4" style={secVars(section)}>
      <HubArt name={pic} size={64} />
      <div className="min-w-0">
        <p className="eyebrow" style={{ color: 'var(--sec-ink)' }}>{title}</p>
        <p className="mt-1">{line}</p>
      </div>
    </div>
  );
}

export function LearnHub() {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-12 sm:px-6">
      <TopBar title="Learn the Keyboard" parent="/" />
      <Bot text="Pick a way to learn. Start with the lesson map, or meet your keyboard if you are new!" mood="happy" />
      <HubHeader section="learn" pic="keyboard" title="Learn the keyboard" line="Ways to learn where every key lives." />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <PicTile title="Lesson map" sub="Short typing lessons, unit by unit" pic="path" to="/path" section="learn" />
        {LEARN_IDS.map((id) => <ActivityCard key={id} id={id} />)}
      </div>
    </div>
  );
}

export function GamesHub() {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-12 sm:px-6">
      <TopBar title="Typing Games" parent="/" />
      <Bot text="Five games! Each one gets faster as you get better." mood="happy" />
      <HubHeader section="games" pic="games" title="Typing games" line="Five games that speed up as you get better." />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_IDS.map((id) => <ActivityCard key={id} id={id} />)}
        <PicTile title="Word adventure" sub="Sail between six islands of words" pic="island" to="/words" section="words" />
      </div>
    </div>
  );
}
