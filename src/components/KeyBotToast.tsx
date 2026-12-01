import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { KeyBot, type Mood } from './KeyBot';
import { canSpeak, onSpeaking, speak, stopSpeaking } from '../lib/audio';
import { useStore } from '../lib/store';

/**
 * KeyBot speaks through one popup at the bottom of the screen instead of a card in the page.
 * Screens call botSay() (via <Bot>); a new message replaces the current one. It closes when the voice
 * finishes, or after a reading-time delay when voice is off.
 *
 * Activity screens render a <BotDock/> between the main content and the keyboard: the popup docks
 * there, so it never covers the target or the keys. Elsewhere it sits in the bottom-left corner.
 */
interface Msg { id: number; text: string; say: string; mood: Mood }
let current: Msg | null = null;
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function botSay(text: string, say?: string, mood: Mood = 'happy') {
  if (!text) return;
  current = { id: ++seq, text, say: say ?? text, mood };
  emit();
}
export function botClose() {
  current = null;
  emit();
}
const useMsg = () => useSyncExternalStore((cb) => (subs.add(cb), () => void subs.delete(cb)), () => current, () => current);

let dockEl: HTMLElement | null = null;
const dockSubs = new Set<() => void>();
const useDock = () => useSyncExternalStore((cb) => (dockSubs.add(cb), () => void dockSubs.delete(cb)), () => dockEl, () => dockEl);
const setDock = (el: HTMLElement | null) => {
  if (dockEl === el) return;
  dockEl = el;
  dockSubs.forEach((f) => f());
};

/** Reserved strip above the on-screen keyboard where KeyBot's popup appears on activity screens. */
export function BotDock() {
  return <div ref={(el) => setDock(el)} data-bot-dock className="relative my-2 h-[64px] sm:h-[68px]" />;
}

export const readingMs = (text: string) => Math.max(3000, 2500 + 60 * text.length);

export function KeyBotToast() {
  const msg = useMsg();
  const dock = useDock();
  const voice = useStore((s) => s.settings.voice);
  const [spoke, setSpoke] = useState(false);
  const timer = useRef<number | null>(null);

  // speak each new message, then close when the voice ends (or after the reading time)
  useEffect(() => {
    if (!msg) return;
    const clear = () => timer.current !== null && window.clearTimeout(timer.current);
    clear();
    setSpoke(false);
    const willSpeak = voice && canSpeak();
    if (willSpeak) speak(msg.say);
    // fallback: close after reading time if speech never starts or never ends (voice off, no voices)
    timer.current = window.setTimeout(() => {
      if (current?.id === msg.id) botClose();
    }, willSpeak ? readingMs(msg.text) * 3 : readingMs(msg.text));
    const startGuard = willSpeak
      ? window.setTimeout(() => {
          setSpoke((s) => {
            if (!s) {
              clear();
              timer.current = window.setTimeout(() => current?.id === msg.id && botClose(), readingMs(msg.text) - 1500);
            }
            return s;
          });
        }, 1500)
      : 0;
    return () => {
      clear();
      if (startGuard) window.clearTimeout(startGuard);
    };
  }, [msg, voice]);
  useEffect(
    () =>
      onSpeaking((on) => {
        if (on) setSpoke(true);
        else if (current) {
          const id = current.id;
          // a short pause after the voice ends, then close
          window.setTimeout(() => current?.id === id && botClose(), 700);
        }
      }),
    [],
  );
  void spoke;

  const replay = () => {
    if (!msg) return;
    botSay(msg.text, msg.say, msg.mood);
  };

  const docked = !!dock && document.body.contains(dock);
  const bubble = (
    <AnimatePresence>
      {msg && (
        <motion.div
          key={msg.id}
          className={docked ? 'absolute inset-0 flex items-end' : 'pointer-events-none fixed bottom-3 left-3 right-3 z-[65] flex items-end sm:left-5 sm:right-auto sm:max-w-[520px]'}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        >
          <div className="pointer-events-auto flex max-w-full items-end gap-2">
            <button type="button" onClick={replay} className="shrink-0 rounded-full" aria-label="Hear KeyBot again" title="Hear it again">
              <KeyBot mood={msg.mood} size={46} still />
            </button>
            <div className="panel panel-lift mb-1 flex min-w-0 items-start gap-1 rounded-2xl rounded-bl-md py-2 pl-3 pr-1">
              <p className="min-w-0 py-1 text-[15px] leading-snug sm:text-[16px]">{msg.text}</p>
              <button type="button" onClick={() => { stopSpeaking(); botClose(); }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full muted hover:bg-[var(--surface-2)]" aria-label="Close KeyBot's message">
                <X size={16} aria-hidden />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return (
    <>
      {/* screen readers hear every message, even after the popup closes */}
      <p className="sr-only" aria-live="polite">{msg?.text ?? ''}</p>
      {docked ? createPortal(bubble, dock!) : bubble}
    </>
  );
}
