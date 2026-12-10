import { Check, Pencil, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Art } from './Art';
import { Modal } from './ui';
import { actions, MAX_PROFILES, PROFILE_COLORS, useBook, type Profile, type ProfileColor } from '../lib/store';
import { sfx, speak } from '../lib/audio';

export const AVATARS = ['cat', 'dog', 'fish', 'elephant', 'zebra', 'rocket', 'star', 'sun'];
const COLOR_NAMES: Record<ProfileColor, string> = { sky: 'Blue', mint: 'Green', sun: 'Yellow', pink: 'Pink', grape: 'Purple', orange: 'Orange', coral: 'Red', lime: 'Lime' };

/** A child's picture on their colour. */
export function Avatar({ i, color = 'sky', size = 44 }: { i: number; color?: ProfileColor; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `var(--${color}-soft)`, border: `2px solid var(--${color})` }}>
      <Art name={AVATARS[i % AVATARS.length]} size={size * 0.72} />
    </span>
  );
}

export const displayName = (p: Profile, n?: number) => p.name || (n !== undefined ? `Player ${n + 1}` : 'Little typist');

/** Name, picture and colour. Used to add a child and to change one. */
export function ProfileForm({ initial, submit, onDone, onCancel }: { initial: Profile; submit: string; onDone: (p: Profile) => void; onCancel?: () => void }) {
  const [p, setP] = useState(initial);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onDone({ ...p, name: p.name.trim() }); }}>
      <fieldset>
        <legend className="font-bold">Picture</legend>
        <div className="mt-2 grid grid-cols-4 gap-3" role="radiogroup" aria-label="Pictures">
          {AVATARS.map((a, i) => (
            <button key={a} type="button" role="radio" aria-checked={p.avatar === i} aria-label={a} onClick={() => { setP({ ...p, avatar: i }); sfx.pop(); }}
              className="grid place-items-center rounded-full p-1" style={{ outline: p.avatar === i ? '4px solid var(--primary)' : 'none', outlineOffset: 2 }}>
              <Avatar i={i} color={p.color} size={60} />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="font-bold">Colour</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Colours">
          {PROFILE_COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={p.color === c} aria-label={COLOR_NAMES[c]} onClick={() => setP({ ...p, color: c })}
              className="grid h-11 w-11 place-items-center rounded-full" style={{ background: `var(--${c})`, outline: p.color === c ? '3px solid var(--ink)' : 'none', outlineOffset: 2 }}>
              {p.color === c && <Check size={20} color="#1d1a38" aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 block font-bold" htmlFor="kid-name">Name (optional)</label>
      <input id="kid-name" value={p.name} maxLength={16} onChange={(e) => setP({ ...p, name: e.target.value })} autoComplete="off"
        className="mt-2 h-12 w-full rounded-xl px-4 text-[17px]" style={{ border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--ink)' }} />
      <p className="mt-2 text-[14px]" style={{ color: 'var(--muted)' }}>Saved only on this device. A grown-up can type it.</p>
      <div className={`mt-5 grid gap-3 ${onCancel ? 'grid-cols-2' : ''}`}>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Back</button>}
        <button type="submit" className="btn btn-primary">{submit}</button>
      </div>
    </form>
  );
}

/**
 * "Who is playing?": every child on this device as a big button. Tap one to play as them.
 * Children can change their own picture and add a new player; removing one is for grown-ups (Parent Dashboard).
 */
export function WhoIsPlaying({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profiles = useBook((b) => b.profiles);
  const activeId = useBook((b) => b.active);
  const [mode, setMode] = useState<'pick' | 'edit' | 'add'>('pick');
  const current = profiles.find((p) => p.id === activeId) ?? profiles[0];
  const close = () => { setMode('pick'); onClose(); };
  const pick = (id: string) => {
    actions.switchProfile(id);
    sfx.pop();
    const p = profiles.find((x) => x.id === id);
    if (p?.profile.name) speak(`Hi ${p.profile.name}!`);
    close();
  };
  const freeColor = PROFILE_COLORS.find((c) => !profiles.some((p) => p.profile.color === c)) ?? 'sky';
  return (
    <Modal open={open} onClose={close} label={mode === 'add' ? 'Add a player' : mode === 'edit' ? 'Change your picture' : 'Who is playing?'}>
      {mode === 'pick' && (
        <>
          <h2 className="text-[22px]">Who is playing?</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profiles.map((p, n) => (
              <li key={p.id}>
                <button type="button" onClick={() => pick(p.id)} aria-current={p.id === activeId ? 'true' : undefined}
                  className="toy flex min-h-[132px] w-full flex-col items-center justify-center gap-2 p-3 text-center"
                  style={p.id === activeId ? { borderColor: 'var(--primary)', boxShadow: 'inset 0 0 0 1px var(--primary)' } : undefined}
                  aria-label={`${displayName(p.profile, n)}${p.id === activeId ? ', playing now' : ''}`} data-autofocus={p.id === activeId ? true : undefined}>
                  <Avatar i={p.profile.avatar} color={p.profile.color} size={64} />
                  <span className="max-w-full truncate text-[16px] font-bold">{displayName(p.profile, n)}</span>
                  {p.id === activeId && <span className="sticker">Playing</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="button" className="btn" onClick={() => setMode('edit')}><Pencil size={18} aria-hidden /> Change my picture</button>
            <button type="button" className="btn" disabled={profiles.length >= MAX_PROFILES} onClick={() => setMode('add')}><UserPlus size={18} aria-hidden /> Add a player</button>
          </div>
          {profiles.length >= MAX_PROFILES && <p className="mt-2 text-[14px] muted">This device has {MAX_PROFILES} players, the most it can hold.</p>}
        </>
      )}
      {mode === 'edit' && (
        <>
          <h2 className="text-[22px]">Change your picture</h2>
          <div className="mt-4">
            <ProfileForm initial={current.profile} submit="Done" onCancel={() => setMode('pick')} onDone={(p) => { actions.profile(p); close(); }} />
          </div>
        </>
      )}
      {mode === 'add' && (
        <>
          <h2 className="text-[22px]">Add a player</h2>
          <p className="mt-1 muted">Each player has their own stars, coins, badges, robot and settings.</p>
          <div className="mt-4">
            <ProfileForm initial={{ name: '', avatar: profiles.length % AVATARS.length, color: freeColor }} submit="Add and play" onCancel={() => setMode('pick')}
              onDone={(p) => { actions.addProfile(p); sfx.unlock(); speak(p.name ? `Welcome, ${p.name}!` : 'Welcome!'); close(); }} />
          </div>
        </>
      )}
    </Modal>
  );
}
