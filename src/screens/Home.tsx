import { Award, Check, CheckCircle2, Flame, Gift, Play, Settings, ShieldCheck, Star } from 'lucide-react';
import { useState } from 'react';
import { Art } from '../components/Art';
import { Bot, Chest, CoinPill, Confetti, Modal, ProgressBar, StarPill } from '../components/ui';
import { ACTIVITIES, PATH, routeFor } from '../lib/activities';
import { DAILY_REWARD, dailyFor, levelFromStars } from '../lib/rewards';
import { actions, nextLesson, useStore } from '../lib/store';
import { go } from '../lib/router';
import { sfx, speak } from '../lib/audio';
import { useMedia } from '../lib/useMedia';
import { SECTION_OF, sectionOfMetric, secVars } from '../lib/sections';
import { ACTIVITY_PIC, HubArt } from '../components/HubArt';
import { PicTile } from './Hubs';

export const AVATARS = ['cat', 'dog', 'fish', 'elephant', 'zebra', 'rocket', 'star', 'sun'];

export function Avatar({ i, size = 44 }: { i: number; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
      <Art name={AVATARS[i % 8]} size={size * 0.74} />
    </span>
  );
}

function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = useStore((s) => s.profile);
  const [name, setName] = useState(p.name);
  return (
    <Modal open={open} onClose={onClose} label="Choose your picture">
      <h2 className="text-[22px]">Who is playing?</h2>
      <p className="mt-1" style={{ color: 'var(--muted)' }}>Pick a picture. A grown-up can type a name too.</p>
      <div className="mt-4 grid grid-cols-4 gap-3" role="radiogroup" aria-label="Pictures">
        {AVATARS.map((a, i) => (
          <button key={a} type="button" role="radio" aria-checked={p.avatar === i} aria-label={a} onClick={() => { actions.profile({ avatar: i }); sfx.pop(); }}
            className="grid place-items-center rounded-full p-1" style={{ outline: p.avatar === i ? '4px solid var(--primary)' : 'none', outlineOffset: 2 }}>
            <Avatar i={i} size={64} />
          </button>
        ))}
      </div>
      <label className="mt-5 block font-bold" htmlFor="kid-name">Name (optional)</label>
      <input id="kid-name" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} autoComplete="off"
        className="mt-2 h-12 w-full rounded-xl px-4 text-[17px]" style={{ border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--ink)' }} />
      <p className="mt-2 text-[14px]" style={{ color: 'var(--muted)' }}>Saved only on this device.</p>
      <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => { actions.profile({ name: name.trim() }); onClose(); }}>Done</button>
    </Modal>
  );
}

const METRIC_PIC: Record<string, string> = { learn: 'find', games: 'games', words: 'island', practice: 'practice', rewards: 'rewards', progress: 'progress', streak: 'progress' };

function Daily() {
  const daily = useStore((s) => s.daily);
  const defs = dailyFor(daily.date);
  const [chest, setChest] = useState(false);
  const [fire, setFire] = useState(0);
  const claim = (i: number) => {
    if (actions.claimDaily(i)) {
      setChest(true);
      sfx.chest();
      setFire(Date.now());
      speak(`You opened a treasure chest! ${DAILY_REWARD.coins} coins and ${DAILY_REWARD.stars} stars!`);
      actions.chestOpened();
    }
  };
  return (
    <section className="panel p-5" aria-labelledby="daily-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="daily-h" className="text-[18px]">Today's challenges</h2>
        <span className="text-[14px] muted">New every day</span>
      </div>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {defs.map((d, i) => {
          const p = daily.progress[i] ?? 0;
          const done = p >= d.goal;
          const claimed = daily.claimed[i];
          return (
            <li key={d.metric} className="toy sec-tile flex flex-col gap-3 p-4" style={secVars(done ? 'words' : sectionOfMetric(d.metric))}>
              <span className="flex items-center gap-3">
                <HubArt name={done ? 'rewards' : METRIC_PIC[sectionOfMetric(d.metric)]} size={44} />
                <span className="text-[15px] font-bold">{d.label}</span>
              </span>
              <ProgressBar pct={(p / d.goal) * 100} label={`${d.label}: ${p} of ${d.goal}`} />
              {claimed ? (
                <span className="flex items-center gap-2 font-bold" style={{ color: 'var(--good)' }}><Check size={20} aria-hidden /> Treasure opened</span>
              ) : done ? (
                <button type="button" className="btn btn-sun btn-sm" onClick={() => claim(i)}><Gift size={20} aria-hidden /> Open treasure</button>
              ) : (
                <span className="tnum text-[15px] font-bold" style={{ color: 'var(--muted)' }}>{p} of {d.goal}</span>
              )}
            </li>
          );
        })}
      </ul>
      <Confetti fire={fire} />
      <Modal open={chest} onClose={() => setChest(false)} label="Treasure chest">
        <div className="flex flex-col items-center gap-3 text-center">
          <Chest open size={150} />
          <h2 className="text-[22px]">Treasure!</h2>
          <p className="text-[17px]">+{DAILY_REWARD.coins} coins and +{DAILY_REWARD.stars} stars</p>
          <button type="button" className="btn btn-primary mt-2 w-full" onClick={() => setChest(false)}>Yay!</button>
        </div>
      </Modal>
    </section>
  );
}

export function Home() {
  const s = useStore((st) => st);
  const lv = levelFromStars(s.stars);
  const next = nextLesson(s);
  const pct = Math.round((s.lessons.length / PATH.length) * 100);
  const [profile, setProfile] = useState(false);
  const small = useMedia('(max-width: 640px)');
  const hello = s.profile.name ? `Hi ${s.profile.name}! I'm KeyBot.` : "Hi! I'm KeyBot, your keyboard buddy.";
  const line = next ? `${hello} Tap Start learning when you are ready!` : `${hello} You finished every lesson! Play any game you like.`;

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-12 sm:px-6">
      <header className="flex flex-wrap items-center gap-3 py-4">
        <button type="button" onClick={() => setProfile(true)} className="flex min-h-[44px] items-center gap-3 rounded-full pr-2" aria-label="Change your picture and name">
          <Avatar i={s.profile.avatar} />
          <span className="text-left">
            <span className="block text-[16px] font-bold leading-tight">{s.profile.name || 'Little typist'}</span>
            <span className="block text-[13px] muted">Level {lv.level}</span>
          </span>
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <StarPill n={s.stars} />
          <CoinPill n={s.coins} />
          <span className="chip tnum" aria-label={`${s.streak.count} day streak`}>
            <Flame size={16} stroke="var(--orange)" strokeWidth={2} aria-hidden /> {s.streak.count}
          </span>
          <button type="button" className="btn btn-icon btn-ghost" onClick={() => go('/settings')} aria-label="Settings: sound and display">
            <Settings size={20} aria-hidden />
          </button>
        </div>
      </header>

      <h1 className="mt-2 text-[26px] sm:text-[30px]">{s.profile.name ? `Hi ${s.profile.name}` : 'Kids Keyboard Adventure'}</h1>
      <p className="mt-1 muted">Learn the keyboard with KeyBot, one small step at a time.</p>

      <Bot text={line} mood="wave" />
      <section className="panel sec-tile mt-5 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5" style={secVars(next ? SECTION_OF[next.activity] : 'words')} aria-label="Next lesson">
        <HubArt name={next ? ACTIVITY_PIC[next.activity] : 'path'} size={small ? 72 : 88} />
        <div className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-3">
            <span className="eyebrow" style={{ color: 'var(--sec-ink)' }}>{next ? `Next lesson · ${PATH.indexOf(next) + 1} of ${PATH.length}` : 'All lessons done'}</span>
            <span className="text-[14px] font-bold tnum muted">{pct}% done</span>
          </span>
          <span className="mt-1 block text-[20px] font-bold leading-snug">{next ? next.title : 'You finished the path'}</span>
          <span className="block text-[14px] muted">{next ? ACTIVITIES[next.activity].name : 'Replay any lesson from the path.'}</span>
          <div className="mt-3"><ProgressBar pct={pct} label="Lessons completed" /></div>
        </div>
        <span className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
          <button type="button" className="btn btn-primary" onClick={() => go(next ? routeFor(next.activity, next.level) : '/path')} aria-label={next ? `Start learning: lesson ${PATH.indexOf(next) + 1}, ${next.title}` : 'See all lessons'}>
            <Play size={18} fill="currentColor" aria-hidden /> Start learning
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('/path')}>All lessons</button>
        </span>
      </section>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ['Level', String(lv.level), 'practice', Award],
          ['Stars', String(s.stars), 'rewards', Star],
          ['Lessons done', `${s.lessons.length} / ${PATH.length}`, 'words', CheckCircle2],
          ['Day streak', String(s.streak.count), 'streak', Flame],
        ] as const).map(([k, v, sec, I]) => (
          <div key={k} className="panel sec-tile flex items-center gap-3 px-4 py-3" style={secVars(sec)}>
            <span className="sec-art" style={{ width: 40, height: 40, color: 'var(--sec-ink)' }} aria-hidden><I size={22} strokeWidth={2.2} /></span>
            <span>
              <dt className="text-[13px] muted">{k}</dt>
              <dd className="m-0 text-[22px] font-bold tnum leading-tight" style={{ color: 'var(--sec-ink)' }}>{v}</dd>
            </span>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 text-[18px]">Places to play</h2>
      <section className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Places to play">
        <PicTile title="Learn the keyboard" sub="Meet, find and remember keys" to="/learn" pic="keyboard" section="learn" />
        <PicTile title="Typing games" sub="Five games to play" to="/games" pic="games" section="games" />
        <PicTile title="Word adventure" sub="Build words, island by island" to="/words" pic="island" section="words" />
        <PicTile title="Typing challenge" sub="Letters, words, sentences" to="/practice" pic="practice" section="practice" />
        <PicTile title="My rewards" sub="Badges, trophies, robot shop" to="/rewards" pic="rewards" section="rewards" />
        <PicTile title="My progress" sub="See how you are growing" to="/progress" pic="progress" section="progress" />
      </section>

      <div className="mt-8"><Daily /></div>

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[14px] muted">
          <ShieldCheck size={16} aria-hidden /> No sign-up, no ads, no tracking. Progress stays on this device.
        </p>
        <button type="button" className="btn btn-sm" onClick={() => go('/parents')}>For grown-ups</button>
      </footer>
      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </div>
  );
}
