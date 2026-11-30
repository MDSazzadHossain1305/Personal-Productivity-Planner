import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo, { BANGLA_NAME } from './Logo';
import { FrameBottom } from './Grunge';

// The menu, grouped by what the pages are for. Each page has a small line icon (24 x 24 drawing).
// How it is shown is chosen in Settings > Appearance:
//   menuPosition  side | top
//   topMenuStyle  bar (slim bar) | buttons (big 3D buttons)        - when the menu is on top
//   menuLabels    both | names | icons
//   accent        gold | green | blue | rose | purple              - see ACCENTS
//   textSize      normal | large | xlarge                          - see TEXT_SIZES
const sections = [
  {
    title: 'Planning',
    links: [
      { to: '/', label: 'Today', end: true, icon: 'M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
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
      { to: '/reminders', label: 'Reminders', icon: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0' },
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

// Settings and Profile are in the account menu (the initials) when the menu is on top
const topSections = sections.filter((section) => section.title !== 'Account');
const accountLinks = sections.find((section) => section.title === 'Account').links;

// the accent colour: the highlight of the current page, buttons and links
export const ACCENTS = {
  gold: ['oklch(84% 0.13 92)', 'oklch(90% 0.1 95)'],
  green: ['oklch(80% 0.14 150)', 'oklch(88% 0.1 150)'],
  blue: ['oklch(76% 0.12 245)', 'oklch(86% 0.08 245)'],
  rose: ['oklch(75% 0.14 20)', 'oklch(85% 0.09 20)'],
  purple: ['oklch(75% 0.13 300)', 'oklch(85% 0.08 300)'],
};
// the text size: everything in the app is measured in rem, so this scales the whole page
export const TEXT_SIZES = { normal: '100%', large: '112.5%', xlarge: '125%' };

// puts the chosen accent colour and text size on the page, and takes them off again on log out
function useAppearance(settings) {
  const accent = ACCENTS[settings?.accent] || ACCENTS.gold;
  const size = TEXT_SIZES[settings?.textSize] || TEXT_SIZES.normal;
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-brass', accent[0]);
    root.style.setProperty('--color-brass-soft', accent[1]);
    root.style.fontSize = size;
    return () => {
      root.style.removeProperty('--color-brass');
      root.style.removeProperty('--color-brass-soft');
      root.style.fontSize = '';
    };
  }, [accent, size]);
}

// The 3D look of the menu buttons. It lives here, in the same file as the menu, and is added
// to the page with a <style> tag, so the menu and its look can never get out of step.
const keyStyles = `
.key {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.85rem;
  border: 1px solid #5f594e;
  border-radius: 10px;
  color: #1b1916;
  /* the top face: bright at the top, darker at the bottom, like light from above */
  background: linear-gradient(180deg, #fbf8f2 0%, #ece6da 45%, #d8d0c0 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.95), /* shine along the top edge */
    inset 0 -3px 0 rgba(0, 0, 0, 0.12), /* lower edge of the face */
    0 7px 0 0 #8d8474, /* the thick side of the button */
    0 7px 0 1px #3a352d, /* outline of the side */
    0 11px 12px rgba(0, 0, 0, 0.55), /* close shadow */
    0 22px 30px rgba(0, 0, 0, 0.45); /* far, soft shadow */
  transform: translateY(0);
  transition: transform 90ms ease, box-shadow 90ms ease;
}
/* hover: the button rises and the shadow spreads */
.key:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.95),
    inset 0 -3px 0 rgba(0, 0, 0, 0.12),
    0 9px 0 0 #8d8474,
    0 9px 0 1px #3a352d,
    0 15px 16px rgba(0, 0, 0, 0.55),
    0 28px 38px rgba(0, 0, 0, 0.45);
}
/* while clicking: pushed all the way down */
.key:active {
  transform: translateY(6px);
  box-shadow:
    inset 0 3px 6px rgba(0, 0, 0, 0.25),
    0 1px 0 0 #8d8474,
    0 1px 0 1px #3a352d,
    0 3px 5px rgba(0, 0, 0, 0.6);
}
/* the current page: stays pressed down, with a gold face */
.key[aria-current='page'],
.key[aria-current='page']:hover {
  transform: translateY(6px);
  /* the face takes the accent colour chosen in Settings (gold unless changed) */
  background: linear-gradient(
    180deg,
    color-mix(in oklch, var(--color-brass) 60%, white) 0%,
    var(--color-brass) 50%,
    color-mix(in oklch, var(--color-brass) 82%, black) 100%
  );
  box-shadow:
    inset 0 3px 6px rgba(0, 0, 0, 0.3), /* the face looks sunk in */
    inset 0 -1px 0 rgba(255, 255, 255, 0.5),
    0 1px 0 0 color-mix(in oklch, var(--color-brass) 55%, black),
    0 1px 0 1px #3a352d,
    0 3px 5px rgba(0, 0, 0, 0.6);
}
/* the icon sits in a round, engraved badge */
.key-num {
  display: flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: #f4efe6;
  background: linear-gradient(180deg, #2c2925 0%, #131210 100%);
  box-shadow:
    inset 0 2px 3px rgba(0, 0, 0, 0.7),
    0 1px 0 rgba(255, 255, 255, 0.9);
}
.key-label {
  flex: 1;
  font-family: var(--font-grunge, "Road Rage", Impact, sans-serif);
  font-size: 1.5rem;
  line-height: 1;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  /* pressed-in letters: a thin white line under them */
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.75);
}
/* Menu labels = Icons only: a square key with just the icon */
.key.key-icon {
  justify-content: center;
  padding: 0.5rem;
}
/* Menu labels = Names only: no icon badge */
.key.key-text {
  padding-left: 1rem;
}
/* the top menu's big buttons: a tile, icon above the name, all the same size */
.key.key-tile {
  flex-direction: column;
  justify-content: center;
  gap: 0.3rem;
  width: 5.25rem;
  height: 4.4rem;
  padding: 0.4rem 0.2rem;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.95),
    inset 0 -2px 0 rgba(0, 0, 0, 0.12),
    0 5px 0 0 #8d8474,
    0 5px 0 1px #3a352d,
    0 8px 9px rgba(0, 0, 0, 0.55);
}
.key.key-tile.key-icon,
.key.key-tile.key-text {
  height: 3.2rem;
}
.key.key-tile:hover {
  transform: translateY(-1px);
}
.key.key-tile:active,
.key.key-tile[aria-current='page'],
.key.key-tile[aria-current='page']:hover {
  transform: translateY(4px);
}
.key-tile .key-num {
  width: 1.75rem;
  height: 1.75rem;
}
.key-tile .key-label {
  flex: none;
  max-width: 100%;
  font-size: 0.875rem;
  letter-spacing: 0.01em;
  text-align: center;
  white-space: nowrap;
}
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

// one 3D key: hover lifts it, clicking pushes it down, and the current page stays pressed in.
// NavLink adds aria-current="page" to the current page by itself; keyStyles uses that.
// labels: both | names | icons. tile: the square button of the top menu.
function NavItem({ link, onPick, labels = 'both', tile = false }) {
  const cls = ['key', tile && 'key-tile', labels === 'icons' && 'key-icon', labels === 'names' && 'key-text'].filter(Boolean).join(' ');
  return (
    <Tip label={link.label} side={tile ? 'bottom' : 'right'}>
      <NavLink to={link.to} end={link.end} onClick={onPick} className={cls}>
        {labels !== 'names' && <span className="key-num"><Icon d={link.icon} /></span>}
        <span className={labels === 'icons' ? 'sr-only' : 'key-label tip-name'}>{link.label}</span>
      </NavLink>
    </Tip>
  );
}

// the group name with a thin line after it (only the line when the menu shows icons only)
function GroupTitle({ title, compact }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      {!compact && <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{title}</span>}
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
    </div>
  );
}

// ---------- side menu ----------
function NavList({ onPick, labels = 'both' }) {
  return (
    <div className="flex flex-col gap-5">
      {sections.map((section) => (
        <div key={section.title} role="group" aria-label={section.title}>
          <GroupTitle title={section.title} compact={labels === 'icons'} />
          <ul className="flex flex-col gap-4 pb-2 pr-1">
            {section.links.map((link) => (
              <li key={link.to}>
                <NavItem link={link} onPick={onPick} labels={labels} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// ---------- top menu, style "Big buttons": one straight row of same-size 3D buttons ----------
// When the window is too narrow, the row scrolls sideways instead of wrapping.
function ButtonRow({ labels }) {
  return (
    <div className="overflow-x-auto">
      <div className="mx-auto flex w-max gap-6 px-1 pb-3 pt-1">
        {topSections.map((section) => (
          <div key={section.title} role="group" aria-label={section.title}>
            <GroupTitle title={section.title} compact={labels === 'icons'} />
            <ul className="flex gap-2.5">
              {section.links.map((link) => (
                <li key={link.to}>
                  <NavItem link={link} labels={labels} tile />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- top menu, style "Slim bar" ----------
// Its sizes are in pixels, not rem, so it keeps one line even with Text size = Large or Extra large.
// one page in the bar; the current page is white with a line in the accent colour under it.
// The bar always stays on one line: below 1280 px it shows icons (the name shows on hover),
// and Icons and names shows both only from 1536 px, where there is room for them.
function TopLink({ link, labels }) {
  const showIcon = labels === 'icons' ? '' : 'xl:hidden';
  const showName = labels === 'icons' ? 'sr-only' : 'hidden xl:inline';
  return (
    <Tip label={link.label} side="bottom">
    <NavLink
      to={link.to}
      end={link.end}
      className="group relative flex h-[64px] items-center gap-[8px] px-[10px] font-mono text-[12px] font-semibold uppercase tracking-wider text-muted transition-colors hover:text-paper aria-[current=page]:text-paper xl:px-[12px]"
    >
      {labels === 'both' ? (
        <>
          {/* icon below 1280 px, name from 1280 px, both from 1536 px */}
          <span className="xl:hidden 2xl:inline"><Icon d={link.icon} /></span>
          <span className="tip-name hidden xl:inline">{link.label}</span>
        </>
      ) : (
        <>
          <span className={showIcon}><Icon d={link.icon} /></span>
          <span className={`tip-name ${showName}`}>{link.label}</span>
        </>
      )}
      <span className="absolute inset-x-[8px] bottom-0 h-[3px] rounded-t bg-brass opacity-0 transition-opacity group-aria-[current=page]:opacity-100" aria-hidden="true" />
    </NavLink>
    </Tip>
  );
}

function SlimBar({ labels }) {
  return (
    <ul className="flex items-center">
      {topSections.map((section, i) => (
        <li key={section.title} className="flex items-center">
          {i > 0 && <span className="mx-[8px] h-[16px] w-px bg-line" aria-hidden="true" />}
          <ul className="flex items-center" aria-label={section.title}>
            {section.links.map((link) => (
              <li key={link.to}>
                <TopLink link={link} labels={labels} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// the name, small, for the top menu; a click goes to Today
function Brand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-[10px]" aria-label="Kaajkormo, Today">
      <img src="/ui/symbol-white.svg" alt="" className="h-[20px] w-auto" />
      <span className="leading-none">
        <span className="block font-grunge text-[32px] uppercase tracking-wide text-paper">Kaajkormo</span>
        <span className="block font-sans text-[10px] text-muted">{BANGLA_NAME} / planner</span>
      </span>
    </Link>
  );
}

// the round button with the user's initials, and the small menu it opens.
// up: the menu opens upwards (at the bottom of the narrow side menu).
function AccountMenu({ user, onLogout, up = false, compact = false }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const initials = (user?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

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
        className={`flex items-center gap-[8px] rounded-full border border-line p-[4px] text-muted transition-colors hover:border-paper hover:text-paper ${compact ? '' : 'pr-[12px]'}`}
      >
        <span className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-brass font-mono text-[12px] font-bold text-night">{initials}</span>
        {!compact && (
          <svg viewBox="0 0 24 24" className={`h-[16px] w-[16px] transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        )}
      </button>
      {open && (
        <div role="menu" className={`absolute z-50 w-64 border border-line bg-surface p-2 shadow-2xl ${up ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2'}`}>
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="truncate text-sm font-semibold text-paper">{user?.name}</p>
            <p className="truncate font-mono text-xs text-muted">{user?.email || user?.phone}</p>
          </div>
          <div className="py-1">
            {accountLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2 text-sm text-muted hover:bg-raised hover:text-paper aria-[current=page]:text-brass"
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

// the signed-in user, on a card with the template's barcode (wide side menu)
function MemberCard({ user, onLogout }) {
  return (
    <div className="border-2 border-dashed border-line p-3">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Signed in as</p>
      <p className="mt-1 truncate font-grunge text-24 uppercase leading-none text-paper">{user?.name}</p>
      <p className="truncate font-mono text-xs text-muted">{user?.email || user?.phone}</p>
      <img src="/ui/barcode.svg" alt="" className="mt-2 h-6 w-auto opacity-80" />
      <button onClick={onLogout} className="btn-ghost mt-3 w-full">Log out</button>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const settings = user?.settings || {};
  useAppearance(settings);
  // these apply to wide screens; a phone always uses the Menu button
  const menuOnTop = settings.menuPosition === 'top';
  const topStyle = settings.topMenuStyle === 'buttons' ? 'buttons' : 'bar';
  const labels = ['names', 'icons'].includes(settings.menuLabels) ? settings.menuLabels : 'both';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  let desktopMenu;
  if (menuOnTop && topStyle === 'bar') {
    desktopMenu = (
      <header className="sticky top-0 z-40 hidden border-b border-line bg-night/95 backdrop-blur md:block">
        <div className="flex h-[64px] items-center gap-[24px] px-[24px] lg:px-[40px]">
          <Brand />
          <nav className="flex min-w-0 flex-1 justify-center" aria-label="Main">
            <SlimBar labels={labels} />
          </nav>
          <AccountMenu user={user} onLogout={handleLogout} />
        </div>
      </header>
    );
  } else if (menuOnTop) {
    desktopMenu = (
      <header className="hidden border-b-2 border-paper bg-night/80 px-6 pb-2 pt-4 md:block lg:px-10">
        <div className="flex items-center justify-between gap-6 border-b border-line pb-4">
          <Brand />
          <AccountMenu user={user} onLogout={handleLogout} />
        </div>
        <nav className="mt-4" aria-label="Main">
          <ButtonRow labels={labels} />
        </nav>
      </header>
    );
  } else {
    const narrow = labels === 'icons';
    desktopMenu = (
      <aside className={`hidden shrink-0 flex-col border-r-2 border-paper bg-night/70 md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto ${narrow ? 'p-4 md:w-28' : 'p-6 md:w-72'}`}>
        {narrow ? (
          <Link to="/" className="flex justify-center" aria-label="Kaajkormo, Today">
            <img src="/ui/symbol-white.svg" alt="" className="h-7 w-auto" />
          </Link>
        ) : (
          <Logo />
        )}
        <nav className="mt-8" aria-label="Main">
          <NavList labels={labels} />
        </nav>
        <div className="mt-auto pt-6">
          {narrow ? (
            <div className="flex justify-center"><AccountMenu user={user} onLogout={handleLogout} up compact /></div>
          ) : (
            <MemberCard user={user} onLogout={handleLogout} />
          )}
        </div>
      </aside>
    );
  }

  return (
    <div className={`flex min-h-screen flex-col ${menuOnTop ? '' : 'md:flex-row'}`}>
      <style>{keyStyles}</style>
      {desktopMenu}

      {/* phone: top bar + full screen menu, as in the template */}
      <header className="flex items-center justify-between border-b-2 border-paper bg-night/80 px-4 py-3 md:hidden">
        <Logo />
        <button onClick={() => setMenuOpen(true)} aria-label="Open navigation" className="btn-ghost !px-3 !text-xl">Menu</button>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-night p-6 md:hidden">
          <div className="flex justify-end">
            <button onClick={() => setMenuOpen(false)} aria-label="Close navigation" className="btn-ghost !px-3 !text-xl">Close</button>
          </div>
          <nav className="mx-auto mt-6 max-w-sm" aria-label="Main">
            <NavList onPick={() => setMenuOpen(false)} />
          </nav>
          <div className="mx-auto mt-8 max-w-sm">
            <MemberCard user={user} onLogout={handleLogout} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 p-4 md:p-10">
          <Outlet />
        </main>
        <footer className="px-4 pb-6 md:px-10">
          <FrameBottom />
          <p className="mt-2 text-center text-xs text-muted">
            Kaajkormo &copy; {new Date().getFullYear()} / SE331 Group 04
          </p>
        </footer>
      </div>
    </div>
  );
}
