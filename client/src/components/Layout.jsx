import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import StickyNotes from './StickyNotes';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import Logo, { Mark } from './Logo';
import NotificationBell from './NotificationBell';
import Cursor from './Cursor';
import Motion from './Motion';

// The menu, grouped by what the pages are for. Each page has a small line icon (24 x 24 drawing).
// How it is shown is chosen in Settings > Appearance:
//   menuPosition  side | top
//   menuLabels    both | names | icons
//   accent        gold | green | blue | rose | purple              - see ACCENTS
//   textSize      normal | large | xlarge                          - see TEXT_SIZES
// Settings and Profile are always at the top right of the page (the account button),
// so the menu itself holds only the pages people use every day.
const sections = [
  {
    title: 'Planning',
    links: [
      { to: '/', label: 'Dashboard', end: true, icon: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z' },
      { to: '/tasks', label: 'Tasks', icon: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11' },
      { to: '/calendar', label: 'Calendar', icon: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' },
      { to: '/notes', label: 'Notes', icon: 'M6 3h9l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v6h6M8 13h8M8 17h5' },
    ],
  },
  {
    title: 'Growth',
    links: [
      { to: '/focus', label: 'Focus', icon: 'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z' },
      { to: '/goals', label: 'Goals', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' },
      { to: '/habits', label: 'Habits', icon: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3' },
      { to: '/reminders', label: 'Reminders', icon: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M5 3 2 6M22 6l-3-3M6.4 18.7 4 21M17.6 18.7 20 21' },
    ],
  },
  {
    title: 'Insights',
    links: [
      { to: '/analytics', label: 'Analytics', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
      { to: '/achievements', label: 'Awards', icon: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.2 13.9 7 22l5-3 5 3-1.2-8.1' },
    ],
  },
  {
    title: 'Account',
    links: [
      { to: '/settings', label: 'Settings', icon: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6' },
      { to: '/profile', label: 'Profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0' },
    ],
  },
];

const menuSections = sections.filter((section) => section.title !== 'Account');
const accountLinks = sections.find((section) => section.title === 'Account').links;
const settingsLink = accountLinks.find((link) => link.to === '/settings');

// the accent colour: the highlight of the current page, buttons and links
export const ACCENTS = {
  gold: ['oklch(84% 0.13 92)', 'oklch(90% 0.1 95)'],
  green: ['oklch(80% 0.14 150)', 'oklch(88% 0.1 150)'],
  blue: ['oklch(76% 0.12 245)', 'oklch(86% 0.08 245)'],
  rose: ['oklch(75% 0.14 20)', 'oklch(85% 0.09 20)'],
  purple: ['oklch(75% 0.13 300)', 'oklch(85% 0.08 300)'],
};
// the same accents a little deeper, so they read well on the light pages of day mode
export const ACCENTS_DAY = {
  gold: ['oklch(68% 0.125 72)', 'oklch(77% 0.11 78)'], // bronze gold
  green: ['oklch(54% 0.13 150)', 'oklch(62% 0.12 150)'],
  blue: ['oklch(54% 0.14 250)', 'oklch(62% 0.12 250)'],
  rose: ['oklch(57% 0.17 20)', 'oklch(65% 0.14 20)'],
  purple: ['oklch(54% 0.16 300)', 'oklch(62% 0.13 300)'],
};
// font styles (Settings > Appearance); their fonts are set in index.css
export const FONTS = ['space', 'grunge', 'classic', 'elegant', 'modern'];
// the text size: everything in the app is measured in rem, so this scales the whole page
export const TEXT_SIZES = { normal: '100%', large: '112.5%', xlarge: '125%' };
function useAppearance(settings) {
  const mode = settings?.mode === 'day' ? 'day' : 'night';
  const accent = (mode === 'day' ? ACCENTS_DAY : ACCENTS)[settings?.accent] || (mode === 'day' ? ACCENTS_DAY : ACCENTS).gold;
  const size = TEXT_SIZES[settings?.textSize] || TEXT_SIZES.normal;
  const font = FONTS.includes(settings?.font) ? settings.font : 'space';
  const motion = settings?.motion === 'calm' ? 'calm' : 'full';
  const dayMenu = settings?.dayChrome === 'light' ? 'light' : 'dark';
  const night = ACCENTS[settings?.accent] || ACCENTS.gold; // the menu stays dark by day, so it keeps the bright accent
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-brass', accent[0]);
    root.style.setProperty('--color-brass-soft', accent[1]);
    root.style.fontSize = size;
    root.dataset.mode = mode;
    root.dataset.font = font;
    root.dataset.motion = motion;
    root.dataset.chrome = dayMenu;
    root.style.setProperty('--accent-night', night[0]);
    root.style.setProperty('--accent-night-soft', night[1]);
    return () => {
      root.style.removeProperty('--color-brass');
      root.style.removeProperty('--color-brass-soft');
      root.style.fontSize = '';
      delete root.dataset.mode;
      delete root.dataset.font;
      delete root.dataset.motion;
      delete root.dataset.chrome;
      root.style.removeProperty('--accent-night');
      root.style.removeProperty('--accent-night-soft');
    };
  }, [accent, size, mode, font, night, motion, dayMenu]);
}

// the name labels beside icons (see Tip). Added with a <style> tag, so they stay with the menu.
const menuStyles = `
/* a notification card sliding in at the bottom right */
@keyframes toast-in {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}
.toast-in { animation: toast-in 0.2s ease-out; }
/* the name label that appears next to an icon (see Tip) */
@keyframes tip-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.tip {
  position: fixed;
  z-index: 60;
  pointer-events: none;
  padding: 6px 10px;
  border: 1px solid var(--color-line);
  border-radius: 6px;
  background: var(--color-surface);
  color: var(--color-paper);
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
  animation: tip-in 120ms ease-out;
}
/* the small arrow that points at the icon */
.tip::before {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
}
.tip-right::before {
  left: -5px;
  top: calc(50% - 4px);
  border-top: 0;
  border-right: 0;
  transform: rotate(45deg);
}
.tip-bottom::before {
  top: -5px;
  left: calc(50% - 4px);
  border-right: 0;
  border-bottom: 0;
  transform: rotate(45deg);
}
@media (prefers-reduced-motion: reduce) {
  .tip { animation: none; }
}
`;

function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// The name of a page, shown in a small label beside its icon while the pointer is on it
// (or while it has keyboard focus). It shows only when the name is not already on screen.
// It is drawn on top of the page (a portal), so a scrolling menu cannot cut it off.
function Tip({ label, side = 'right', children }) {
  const [pos, setPos] = useState(null);
  const timer = useRef(null);

  const show = (e) => {
    const el = e.currentTarget;
    // the name is visible already (a wide menu): no label needed
    const name = el.querySelector('.tip-name');
    if (name && name.offsetWidth > 1) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = el.getBoundingClientRect();
      setPos(side === 'right'
        ? { left: r.right + 12, top: r.top + r.height / 2, transform: 'translateY(-50%)' }
        : { left: r.left + r.width / 2, top: r.bottom + 10, transform: 'translateX(-50%)' });
    }, 150);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setPos(null);
  };

  // hide it when the page or the menu scrolls, and when the link is left by a click
  useEffect(() => {
    if (!pos) return undefined;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [pos]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span className="block" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={hide}>
      {children}
      {pos && createPortal(<span role="tooltip" className={`tip tip-${side}`} style={pos}>{label}</span>, document.body)}
    </span>
  );
}

// ---------- side menu ----------
// one page: a slim row with its icon and name. The current page gets a soft background,
// its icon in the accent colour and an accent bar on its left edge.
function SideLink({ link, labels = 'both', onPick }) {
  const iconOnly = labels === 'icons';
  return (
    <Tip label={link.label} side="right">
      <NavLink
        to={link.to}
        end={link.end}
        onClick={onPick}
        className={`group relative flex h-10 items-center gap-3 rounded-md font-mono text-[13px] font-semibold uppercase tracking-wider text-muted transition-colors hover:bg-raised hover:text-paper aria-[current=page]:bg-raised aria-[current=page]:text-paper ${iconOnly ? 'w-10 justify-center' : 'px-3'}`}
      >
        <span className="absolute -left-px top-2 bottom-2 w-[3px] rounded-r bg-brass opacity-0 group-aria-[current=page]:opacity-100" aria-hidden="true" />
        {labels !== 'names' && <span className="text-faint transition-colors group-hover:text-paper group-aria-[current=page]:text-brass"><Icon d={link.icon} /></span>}
        <span className={iconOnly ? 'sr-only' : 'tip-name truncate'}>{link.label}</span>
      </NavLink>
    </Tip>
  );
}

function SideNav({ labels = 'both', onPick, list = menuSections }) {
  const iconOnly = labels === 'icons';
  return (
    <div className="flex flex-col gap-6">
      {list.map((section) => (
        <div key={section.title} role="group" aria-label={section.title}>
          {iconOnly ? (
            <span className="mx-auto mb-2 block h-px w-6 bg-line" aria-hidden="true" />
          ) : (
            <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">{section.title}</p>
          )}
          <ul className={`flex flex-col gap-1 ${iconOnly ? 'items-center' : ''}`}>
            {section.links.map((link) => (
              <li key={link.to} className={iconOnly ? '' : 'w-full'}>
                <SideLink link={link} labels={labels} onPick={onPick} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// ---------- top menu: the slim bar ----------
// Its sizes are in pixels, not rem, so Text size does not change it.
// one page in the bar; the current page is white with a line in the accent colour under it.
// mode: both (icon and name) | names | icons (the name shows in a label on hover, see Tip)
function TopLink({ link, mode }) {
  return (
    <Tip label={link.label} side="bottom">
      <NavLink
        to={link.to}
        end={link.end}
        className="group relative flex h-[64px] items-center gap-[8px] px-[11px] font-mono text-[12px] font-semibold uppercase tracking-wider text-muted transition-colors hover:text-paper aria-[current=page]:text-paper"
      >
        {mode !== 'names' && (
          <span className="text-faint transition-colors group-hover:text-paper group-aria-[current=page]:text-brass"><Icon d={link.icon} /></span>
        )}
        <span className={mode === 'icons' ? 'sr-only' : 'tip-name whitespace-nowrap'}>{link.label}</span>
        <span className="absolute inset-x-[8px] bottom-0 h-[3px] rounded-t bg-brass opacity-0 transition-opacity group-aria-[current=page]:opacity-100" aria-hidden="true" />
      </NavLink>
    </Tip>
  );
}

// The bar always stays on one line. It shows what Menu labels asks for when there is room,
// and otherwise steps down: icons and names, then names only, then icons only.
// On a very narrow window, where even the icons do not fit, the row scrolls sideways.
// It measures the room again whenever the window changes size.
function SlimBar({ labels }) {
  const order = labels === 'icons' ? ['icons'] : labels === 'names' ? ['names', 'icons'] : ['both', 'names', 'icons'];
  const orderKey = order.join();
  const [step, setStep] = useState(0);
  const [, setMeasure] = useState(0); // a change makes the bar draw (and measure) again
  const list = useRef(null);

  // a new choice in Settings: start again from the first option
  useLayoutEffect(() => setStep(0), [orderKey]);

  // after each drawing: if the row is wider than its space, try the next, smaller option
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    if (ul.scrollWidth > ul.parentElement.clientWidth + 1 && step < order.length - 1) setStep(step + 1);
  });

  // when the window size changes, measure again from the first option
  useEffect(() => {
    const box = list.current?.parentElement;
    if (!box || typeof ResizeObserver === 'undefined') return undefined;
    let width = box.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(box.clientWidth - width) > 1) {
        setStep(0);
        setMeasure((n) => n + 1);
      }
      width = box.clientWidth;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const mode = order[Math.min(step, order.length - 1)];
  return (
    <ul ref={list} className="mx-auto flex shrink-0 items-center">
      {menuSections.map((section, i) => (
        <li key={section.title} className="flex items-center">
          {i > 0 && <span className="mx-[8px] h-[16px] w-px bg-line" aria-hidden="true" />}
          <ul className="flex items-center" aria-label={section.title}>
            {section.links.map((link) => (
              <li key={link.to}>
                <TopLink link={link} mode={mode} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// the name, small, for the top menu; a click goes to the Dashboard
function Brand() {
  return (
    <Link to="/" className="flex shrink-0 items-center" aria-label="Kaajkormo, Dashboard">
      <Logo size="menu" />
    </Link>
  );
}

// day or night in one click: a sun by night (go to day), a moon by day (go to night). Saved to the account.
function DayNightButton() {
  const { user, setUser } = useAuth();
  const day = user?.settings?.mode === 'day';
  const toggle = async () => {
    const mode = day ? 'night' : 'day';
    setUser((u) => ({ ...u, settings: { ...u.settings, mode } }));
    try {
      await api.put('/settings', { mode });
    } catch {
      setUser((u) => ({ ...u, settings: { ...u.settings, mode: day ? 'day' : 'night' } })); // not saved: put it back
    }
  };
  const label = day ? 'Night mode' : 'Day mode';
  return (
    <Tip label={label} side="bottom">
      <button type="button" onClick={toggle} aria-label={`Switch to ${label.toLowerCase()}`}
        className="flex h-[40px] w-[40px] items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-brass hover:text-brass">
        <Icon d={day ? 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z' : 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4'} />
      </button>
    </Tip>
  );
}

// the settings shortcut beside the account button
function SettingsButton() {
  return (
    <Tip label="Settings" side="bottom">
      <NavLink
        to={settingsLink.to}
        aria-label="Settings"
        className="flex h-[40px] w-[40px] items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-paper hover:text-paper aria-[current=page]:border-brass aria-[current=page]:text-brass"
      >
        <Icon d={settingsLink.icon} />
      </NavLink>
    </Tip>
  );
}

// the top right corner of every page: notifications, day / night, settings, then the account button
// showName: the name beside the initials (left out in the top bar, where the pages need the room)
function AccountCorner({ user, onLogout, showName = true, bellHidden = false }) {
  return (
    <div className="flex shrink-0 items-center gap-[10px]">
      {!bellHidden && <NotificationBell Tip={Tip} />}
      <DayNightButton />
      <SettingsButton />
      <AccountMenu user={user} onLogout={onLogout} showName={showName} />
    </div>
  );
}

// the user's picture, or their initials in a gold circle when they have not added one
function Avatar({ user, size = 32 }) {
  const initials = (user?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const box = { width: size, height: size };
  return user?.avatar
    ? <img src={user.avatar} alt="" style={box} className="shrink-0 rounded-full object-cover ring-1 ring-brass/70" />
    : <span style={{ ...box, fontSize: Math.round(size * 0.37) }} className="flex shrink-0 items-center justify-center rounded-full bg-brass font-mono font-bold text-night">{initials}</span>;
}

// the account button at the top right: the user's picture (or initials) and name. It opens a small menu
// with Profile, Settings and Log out.
function AccountMenu({ user, onLogout, showName = true }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  // close it on a click outside it or on the Escape key
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-[10px] rounded-full border border-line p-[4px] pr-[12px] text-muted transition-colors hover:border-paper hover:text-paper"
      >
        <Avatar user={user} />
        {showName && <span className="hidden max-w-[160px] truncate text-[13px] font-semibold text-paper lg:inline">{user?.name}</span>}
        <svg viewBox="0 0 24 24" className={`h-[16px] w-[16px] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-md border border-line bg-surface p-2 shadow-2xl">
          <div className="flex items-center gap-3 border-b border-line px-3 pb-3 pt-2">
            <Avatar user={user} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-paper">{user?.name}</p>
              <p className="truncate font-mono text-xs text-muted">{user?.email || user?.phone}</p>
            </div>
          </div>
          <div className="py-1">
            {[...accountLinks].reverse().map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded px-3 py-2 text-sm text-muted hover:bg-raised hover:text-paper aria-[current=page]:text-brass"
              >
                <Icon d={link.icon} />
                {link.label}
              </NavLink>
            ))}
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="flex w-full items-center gap-3 border-t border-line px-3 pb-2 pt-3 text-left text-sm text-rose hover:text-paper"
          >
            <Icon d="M15 3h4a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

// true on a phone-sized screen (below Tailwind's md, 768px): only one notification bell is
// mounted at a time, so alerts never pop up twice
function useIsPhone() {
  const query = '(max-width: 767px)';
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return phone;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isPhone = useIsPhone();

  const settings = user?.settings || {};
  useAppearance(settings);
  // these apply to wide screens; a phone always uses the Menu button
  const menuOnTop = settings.menuPosition === 'top';
  const labels = ['names', 'icons'].includes(settings.menuLabels) ? settings.menuLabels : 'both';
  const iconOnly = labels === 'icons';

  const handleLogout = async () => {
    if (user?.isGuest && !window.confirm('Log out of the guest session? Everything you added will be deleted.')) return;
    await logout();
    navigate('/login');
  };

  return (
    <div className={`flex min-h-screen flex-col ${menuOnTop ? '' : 'md:flex-row'}`}>
      <style>{menuStyles}</style>
      {/* a thin gold line along the top of the screen each time another page opens */}
      <div key={`line-${pathname}`} className="route-line" aria-hidden="true" />

      {menuOnTop ? (
        /* desktop: one slim bar at the top */
        <header className="chrome gold-hairline sticky top-0 z-40 hidden border-b border-line bg-night/95 backdrop-blur md:block">
          <div className="flex h-[64px] items-center gap-[16px] px-[24px] lg:px-[32px]">
            <Brand />
            <nav className="flex min-w-0 flex-1 overflow-x-auto" aria-label="Main">
              <SlimBar labels={labels} />
            </nav>
            <AccountCorner user={user} onLogout={handleLogout} showName={false} bellHidden={isPhone} />
          </div>
        </header>
      ) : (
        /* desktop: slim side menu */
        <aside className={`chrome hidden shrink-0 flex-col border-r border-line bg-night/70 md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto md:overflow-x-hidden ${iconOnly ? 'w-[72px] items-center px-[12px] py-5' : 'w-[240px] px-[16px] py-5'}`}>
          {iconOnly ? (
            <Link to="/" className="flex h-[40px] items-center justify-center" aria-label="Kaajkormo, Dashboard">
              <Mark className="h-11 w-11" />
            </Link>
          ) : (
            <div className="flex items-center px-1"><Brand /></div>
          )}
          <nav className="mt-8 w-full" aria-label="Main">
            <SideNav labels={labels} />
          </nav>
        </aside>
      )}

      {/* phone: top bar + full screen menu, as in the template */}
      <header className="chrome flex items-center justify-between gap-3 border-b-2 border-paper bg-night/80 px-4 py-3 md:hidden">
        <Link to="/" className="min-w-0" aria-label="Kaajkormo, Dashboard"><Logo size="menu" /></Link>
        <div className="flex shrink-0 items-center gap-2">
          {isPhone && <NotificationBell compact />}
          <button onClick={() => setMenuOpen(true)} aria-label="Open navigation" className="btn-ghost !px-3 !text-xl">Menu</button>
        </div>
      </header>
      {menuOpen && (
        <div className="chrome fixed inset-0 z-50 overflow-y-auto bg-night p-6 md:hidden">
          <div className="flex justify-end">
            <button onClick={() => setMenuOpen(false)} aria-label="Close navigation" className="btn-ghost !px-3 !text-xl">Close</button>
          </div>
          <nav className="mx-auto mt-6 max-w-sm" aria-label="Main">
            <SideNav list={sections} onPick={() => setMenuOpen(false)} />
          </nav>
          <div className="mx-auto mt-8 max-w-sm border-t border-line pt-4">
            <div className="flex items-center gap-3">
              <Avatar user={user} size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-paper">{user?.name}</p>
                <p className="truncate font-mono text-xs text-muted">{user?.email || user?.phone}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="btn-ghost mt-3 w-full">Log out</button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!menuOnTop && (
          /* desktop with the side menu: settings and account at the top right */
          <div className="chrome gold-hairline sticky top-0 z-30 hidden h-[64px] items-center justify-end border-b border-line bg-night/95 px-[24px] backdrop-blur md:flex lg:px-[40px]">
            <AccountCorner user={user} onLogout={handleLogout} bellHidden={isPhone} />
          </div>
        )}
        {user?.isGuest && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-brass/40 bg-brass/10 px-4 py-2 text-center font-mono text-xs text-paper">
            <span><span className="font-semibold uppercase tracking-wider text-brass">Guest mode</span> &middot; nothing you add is kept: it is all deleted when you log out.</span>
            <Link to="/register" className="font-semibold text-brass underline underline-offset-4 hover:text-brass-soft">Create a free account</Link>
          </div>
        )}
        <main className="flex-1 p-4 md:p-6 xl:p-10">
          {/* a new key on each page plays the entrance again (see .page-enter in index.css) */}
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
        <footer className="px-4 pb-6 md:px-10">
          <p className="border-t border-line pt-4 text-center text-xs text-muted">
            Kaajkormo &copy; {new Date().getFullYear()} / SE331 Group 04
          </p>
        </footer>
      </div>

      {/* sticky notes float over every page; the tab sits on the edge of the screen */}
      <StickyNotes />
      {/* the trailing ring cursor and magnetic buttons (Settings > Appearance > Animations) */}
      {settings?.motion !== 'calm' && <Cursor />}
      {settings?.motion !== 'calm' && <Motion />}
    </div>
  );
}
