import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import api from '../api/axios';

// The bell at the top right of every page.
// - It asks the server for news every 20 seconds, when the tab comes back into view, and right
//   after anything is saved (the axios helper sends a "kaajkormo:changed" event).
// - The red badge counts the notifications not read yet; opening the bell marks them read.
// - A new notification also pops up as a small card at the bottom right for a few seconds, and,
//   when desktop alerts are turned on, as a system notification while Kaajkormo is in another tab.
// Notifications arrive while Kaajkormo is open in a browser tab (it does not need to be the
// visible tab). With every tab closed, they are waiting in the bell the next time it opens.

const POLL_MS = 20000;
export const CHANGED = 'kaajkormo:changed';

const TYPE = {
  reminder: { label: 'Reminder', cls: 'bg-brass/15 text-brass' },
  task: { label: 'Task', cls: 'bg-sage/15 text-sage' },
  event: { label: 'Event', cls: 'bg-sky-400/15 text-sky-300' },
  goal: { label: 'Goal', cls: 'bg-violet-400/15 text-violet-300' },
  habit: { label: 'Habit', cls: 'bg-rose/10 text-rose' },
  focus: { label: 'Focus', cls: 'bg-amber-400/15 text-amber-300' },
};

// due-time alerts (made by the clock) get a sound; alerts about what you just did stay quiet
const isDue = (n) => /^(reminder|reminder-soon|task|task-overdue|task-tomorrow|event|event-soon|event-tomorrow|goal|goal-overdue|habit|habit-late):/.test(n.key || '');

export function timeAgo(when) {
  const s = Math.max(0, Math.round((Date.now() - new Date(when).getTime()) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

// a short two-note chime made in the browser (no sound file needed)
function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [[880, 0], [1320, 0.16]].forEach(([freq, at]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.4);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    /* sound is optional */
  }
}

const canDesktop = () => typeof window !== 'undefined' && 'Notification' in window;

function desktopAlert(n) {
  if (!canDesktop() || window.Notification.permission !== 'granted') return;
  try {
    const note = new window.Notification(n.title, { body: n.message, tag: n.id, icon: '/favicon.svg' });
    note.onclick = () => { window.focus(); note.close(); };
  } catch {
    /* some phones only allow alerts from a service worker */
  }
}

const BellIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
  </svg>
);

// Tip: the hover label of the layout, passed in so it wraps only the bell button
export default function NotificationBell({ Tip = ({ children }) => children, compact = false }) {
  const [list, setList] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [permission, setPermission] = useState(canDesktop() ? window.Notification.permission : 'unsupported');
  const seen = useRef(null); // ids already shown; null until the first answer
  const box = useRef(null);
  const busy = useRef(false);

  const dropToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const { data } = await api.get('/notifications');
      const items = data.notifications || [];
      setList(items);
      setUnread(data.unread ?? items.filter((n) => !n.read).length);

      if (seen.current === null) {
        // first answer after the page opened: the badge shows them, no pop-ups
        seen.current = new Set(items.map((n) => n.id));
      } else {
        const fresh = items.filter((n) => !seen.current.has(n.id) && !n.read);
        fresh.forEach((n) => seen.current.add(n.id));
        if (fresh.length) {
          const shown = fresh.slice(0, 3);
          setToasts((t) => [...shown, ...t].slice(0, 4));
          shown.forEach((n) => setTimeout(() => dropToast(n.id), isDue(n) ? 12000 : 6000));
          if (fresh.some(isDue)) chime();
          if (document.hidden) fresh.slice(0, 3).forEach(desktopAlert);
        }
      }
    } catch {
      /* offline or the server is waking up: try again on the next round */
    } finally {
      busy.current = false;
    }
  }, []);

  // poll, and check at once when the tab comes back or something was saved
  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    let soon;
    const onChanged = () => { clearTimeout(soon); soon = setTimeout(load, 250); };
    const onVisible = () => { if (!document.hidden) load(); };
    window.addEventListener(CHANGED, onChanged);
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      clearTimeout(soon);
      window.removeEventListener(CHANGED, onChanged);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // close on a click outside or on Escape
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (box.current && !box.current.contains(e.target)) closeMenu(); };
    const onKey = (e) => { if (e.key === 'Escape') closeMenu(); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // opening the bell counts as reading: the badge clears at once, and the gold dots stay
  // on the new ones until the menu closes, so you can still see which ones they were
  const openMenu = async () => {
    setOpen(true);
    if (!unread) return;
    setUnread(0);
    try { await api.post('/notifications/read'); } catch { /* next poll corrects it */ }
  };
  const closeMenu = () => {
    setOpen(false);
    setList((l) => l.map((n) => ({ ...n, read: true })));
  };
  const toggle = () => (open ? closeMenu() : openMenu());

  const remove = async (n) => {
    setList((l) => l.filter((x) => x.id !== n.id));
    if (!n.read) setUnread((u) => Math.max(0, u - 1));
    try { await api.delete(`/notifications/${n.id}`); } catch { load(); }
  };

  const clearAll = async () => {
    setList([]);
    setUnread(0);
    try { await api.delete('/notifications'); } catch { load(); }
  };

  const askDesktop = async () => {
    if (!canDesktop()) return;
    const result = await window.Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') desktopAlert({ id: 'welcome', title: 'Desktop alerts are on', message: 'Kaajkormo will alert you here while it is open in a tab.' });
  };

  const size = compact ? 'h-[36px] w-[36px]' : 'h-[40px] w-[40px]';

  return (
    <div className="relative" ref={box}>
      <Tip label="Notifications" side="bottom">
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          className={`relative flex ${size} items-center justify-center rounded-full border transition-colors ${open ? 'border-brass text-brass' : 'border-line text-muted hover:border-paper hover:text-paper'}`}
        >
          <BellIcon />
          {unread > 0 && (
            <span className="absolute -right-[4px] -top-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose px-[5px] font-mono text-[10px] font-bold leading-none text-night ring-2 ring-night">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      </Tip>

      {open && (
        <div role="dialog" aria-label="Notifications" className="fixed inset-x-3 top-[64px] z-50 rounded-md border border-line bg-surface shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[380px]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="whitespace-nowrap text-sm font-semibold text-paper">
              Notifications {list.some((n) => !n.read) && <span className="ml-1 font-mono text-xs text-muted">{list.filter((n) => !n.read).length} new</span>}
            </p>
            <div className="flex shrink-0 gap-3 whitespace-nowrap text-xs">
              {list.length > 0 && <button type="button" onClick={clearAll} className="text-muted hover:text-rose">Clear all</button>}
            </div>
          </div>

          {permission === 'default' && (
            <button type="button" onClick={askDesktop} className="flex w-full items-center justify-between gap-3 border-b border-line bg-brass/10 px-4 py-2 text-left text-xs text-brass hover:bg-brass/20">
              <span>Get desktop alerts while Kaajkormo is in another tab</span>
              <span className="font-semibold">Turn on</span>
            </button>
          )}

          {list.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm text-muted">You are all caught up.</p>
              <p className="mt-1 text-xs text-faint">New tasks, events, goals, habits, reminders and focus sessions show up here.</p>
            </div>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto py-1">
              {list.slice(0, 30).map((n) => (
                <li key={n.id} className={`group flex gap-3 px-4 py-3 hover:bg-raised ${n.read ? '' : 'bg-brass/[0.04]'}`}>
                  <span className={`mt-[6px] h-[8px] w-[8px] shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-brass'}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-[6px] py-[1px] text-[10px] font-semibold uppercase tracking-wide ${TYPE[n.type]?.cls || ''}`}>{TYPE[n.type]?.label || n.type}</span>
                      <span className="font-mono text-[10px] text-faint">{timeAgo(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 break-words text-sm font-medium text-paper">{n.title}</p>
                    {n.message && <p className="text-xs text-muted">{n.message}</p>}
                  </div>
                  <button type="button" onClick={() => remove(n)} aria-label="Delete notification" className="h-6 w-6 shrink-0 text-lg leading-none text-faint opacity-60 hover:text-rose group-hover:opacity-100">&times;</button>
                </li>
              ))}
            </ul>
          )}

          <Link to="/reminders" onClick={closeMenu} className="block border-t border-line px-4 py-3 text-center text-xs font-semibold text-brass hover:bg-raised">
            View all in Reminders
          </Link>
        </div>
      )}

      {toasts.length > 0 && createPortal(
        <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
          {toasts.map((n) => (
            <div key={n.id} className="toast-in pointer-events-auto flex gap-3 rounded-md border border-line border-l-4 border-l-brass bg-surface p-3 shadow-2xl">
              <div className="min-w-0 flex-1">
                <span className={`px-[6px] py-[1px] text-[10px] font-semibold uppercase tracking-wide ${TYPE[n.type]?.cls || ''}`}>{TYPE[n.type]?.label || n.type}</span>
                <p className="mt-1 text-sm font-medium text-paper">{n.title}</p>
                {n.message && <p className="text-xs text-muted">{n.message}</p>}
              </div>
              <button type="button" onClick={() => dropToast(n.id)} aria-label="Close" className="h-6 w-6 shrink-0 text-lg leading-none text-faint hover:text-paper">&times;</button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
