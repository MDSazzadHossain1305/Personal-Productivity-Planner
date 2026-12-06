// Cinematic entrances (Settings > Appearance > Animations: Full).
//  1. Page changes: every time a page opens, a full-screen transition plays with the page's name.
//     Six styles take turns, so it is never the same twice in a row:
//     iris (a circle from where you clicked), blinds, warp (hyperspace), tiles, curtain and pendulum
//     (a gold pendulum with the K clock as its weight swings across, then swings back).
//  2. Logging in: a jump through hyperspace, the gold black hole forms with the K clock inside it,
//     "Welcome back", and then the hole opens up into the planner. Once per login.
//  3. Opening the website: a counter loads from 000 to 100 with the K clock, then the screen splits
//     open onto the landing page. Once per visit.
// Click anywhere or press Esc to skip the login and opening animations. Nothing plays for Calm or
// for reduced motion.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mark } from './Logo';
import { BlurWords, SunBurst, TimeHole } from './Cosmos';

const NAMES = {
  '/': 'Dashboard', '/tasks': 'Tasks', '/calendar': 'Calendar', '/notes': 'Notes', '/focus': 'Focus',
  '/goals': 'Goals', '/habits': 'Habits', '/reminders': 'Reminders', '/analytics': 'Analytics',
  '/achievements': 'Awards', '/settings': 'Settings', '/profile': 'Profile',
  '/welcome': 'Kaajkormo', '/login': 'Log in', '/register': 'Register',
};
const ORDER = Object.keys(NAMES);
const PUBLIC = ['/welcome', '/login', '/register'];
const nameFor = (path) => NAMES[path] || 'Lost in time';
const indexFor = (path) => String(Math.max(0, ORDER.indexOf(path)) + 1).padStart(2, '0');
const inPlanner = (path) => !PUBLIC.includes(path) && path !== '/stickies' && path in NAMES;

const VARIANTS = ['iris', 'blinds', 'warp', 'tiles', 'curtain', 'pendulum'];
// by day: ivory, cream and gold, with two styles of its own: sunrise and paper
const VARIANTS_DAY = ['sunrise', 'iris', 'paper', 'blinds', 'pendulum', 'tiles', 'curtain'];
const isDay = () => document.documentElement.dataset.mode === 'day';
// how long each style takes to cover the screen, and to uncover it again (ms)
const COVER = { iris: 520, blinds: 560, warp: 560, tiles: 560, curtain: 520, pendulum: 820, sunrise: 680, paper: 580 };
const REVEAL = { iris: 800, blinds: 700, warp: 700, tiles: 700, curtain: 700, pendulum: 940, sunrise: 900, paper: 760 };
const HOLD = 260; // the page name stays on screen for a moment

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const once = (key) => {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
};
const seenKey = (key) => {
  try {
    return Boolean(sessionStorage.getItem(key));
  } catch {
    return true;
  }
};

/* ---------------- hyperspace: star streaks rushing out of the centre ---------------- */
function Warp({ ramp = 520, intro = false, day = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const cx = w / 2;
    const cy = h * (intro ? 0.42 : 0.5);
    const far = Math.hypot(w, h) / 2;
    const stars = Array.from({ length: intro ? 700 : 450 }, () => ({
      a: Math.random() * Math.PI * 2,
      d: Math.random() * far,
      v: 0.3 + Math.random() * 0.9,
      gold: Math.random() < 0.35,
    }));
    const start = performance.now();
    let raf = 0;
    const frame = (t) => {
      const e = t - start;
      // speed: intro rises for 1.1 s, then slows as the hole forms; page warps rise through the cover
      const k = intro ? (e < 1100 ? (e / 1100) ** 2 : Math.max(0.05, 1 - (e - 1100) / 700)) : Math.min(1, e / ramp) ** 1.6;
      const speed = 40 + k * (intro ? 2600 : 2200);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = day ? 'rgba(252,247,236,0.5)' : 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, w, h);
      ctx.lineCap = 'round';
      for (const s of stars) {
        s.d += s.v * speed * 0.016;
        if (s.d > far) {
          s.d = Math.random() * 30;
          s.a = Math.random() * Math.PI * 2;
        }
        const len = 2 + k * s.v * (intro ? 140 : 120) * (s.d / far + 0.2);
        const x1 = cx + Math.cos(s.a) * s.d;
        const y1 = cy + Math.sin(s.a) * s.d;
        const x0 = cx + Math.cos(s.a) * Math.max(0, s.d - len);
        const y0 = cy + Math.sin(s.a) * Math.max(0, s.d - len);
        ctx.strokeStyle = day
          ? s.gold ? `rgba(222,150,40,${0.5 + k * 0.5})` : `rgba(250,196,80,${0.45 + k * 0.55})`
          : s.gold ? `rgba(240,196,110,${0.5 + k * 0.5})` : `rgba(255,255,255,${0.45 + k * 0.55})`;
        ctx.lineWidth = 0.6 + (s.d / far) * 1.8;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ramp, intro, day]);
  return <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}

/* ---------------- the page-change overlay, in one of six styles ---------------- */
function PageCurtain({ t }) {
  const { variant, phase, title, num, x, y } = t;
  const label = (
    <div className="pt-title">
      <span className="pt-kicker">Kaajkormo &middot; {num}</span>
      <span className="pt-name">{title}</span>
      <span className="pt-line" />
    </div>
  );
  const style = { '--x': `${x}px`, '--y': `${y}px` };
  return (
    <div className={`pt pt-${variant} is-${phase} ${t.day ? 'pt-day' : ''}`} style={style} aria-hidden="true">
      {variant === 'iris' && (
        <>
          <div className="pt-fill">{label}</div>
          <div className="pt-ring" />
        </>
      )}
      {variant === 'blinds' && (
        <>
          <div className="pt-slats">
            {Array.from({ length: 9 }, (_, i) => <span key={i} style={{ '--i': i }} />)}
          </div>
          {label}
        </>
      )}
      {variant === 'warp' && (
        <div className="pt-fill">
          <Warp ramp={COVER.warp} />
          <div className="pt-flash" />
          {label}
        </div>
      )}
      {variant === 'tiles' && (
        <>
          <div className="pt-grid">
            {t.tiles.map((d, i) => <span key={i} style={{ '--d': `${d}ms`, '--o': `${t.out[i]}ms` }} />)}
          </div>
          {label}
        </>
      )}
      {variant === 'curtain' && <div className="pt-panel">{label}</div>}
      {variant === 'sunrise' && (
        <>
          <div className="pt-fill" />
          <div className="pt-sunorb"><span className="pt-sunrays" /></div>
          {label}
        </>
      )}
      {variant === 'paper' && (
        <div className="pt-sheet">
          <span className="pt-sheet-lines" />
          {label}
        </div>
      )}
      {variant === 'pendulum' && (
        <>
          <div className="pt-pfill">{label}</div>
          <div className="pt-rod">
            <span className="pt-bob"><Mark className="h-full w-full" animated /></span>
          </div>
          <span className="pt-pivot" />
        </>
      )}
    </div>
  );
}

/* ---------------- the login intro ---------------- */
function LoginIntro({ user, onDone }) {
  const [opening, setOpening] = useState(false);
  const [day] = useState(isDay);
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone;
  const words = (user?.name || '').trim().split(/\s+/);
  const first = /^(md|mohammad|mst)\.?$/i.test(words[0]) && words[1] ? words[1] : words[0];
  const fresh = user?.createdAt && Date.now() - new Date(user.createdAt).getTime() < 3 * 60 * 1000;
  const hello = user?.isGuest ? 'Welcome, guest' : fresh ? `Welcome aboard, ${first || 'friend'}` : `Welcome back, ${first || 'friend'}`;
  const when = new Date().toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    const open = () => {
      if (done.current) return;
      done.current = true;
      setOpening(true);
      setTimeout(() => finish.current(), 1000);
    };
    const timer = setTimeout(open, 3300);
    const skip = (e) => {
      if (e.type === 'keydown' && e.key !== 'Escape' && e.key !== 'Enter') return;
      clearTimeout(timer);
      open();
    };
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, []);

  return (
    <div className={`intro ${opening ? 'opening' : ''} ${day ? 'intro-day' : ''}`} role="status" aria-label={hello}>
      <div className="intro-sheet">
        <div className="intro-warp"><Warp intro day={day} /></div>
        <div className="intro-hole">
          {day ? <SunBurst at={{ x: 0.5, y: 0.42, r: 0.105 }} count={1600} /> : <TimeHole at={{ x: 0.5, y: 0.42, r: 0.105 }} count={1600} />}
        </div>
        <div className="intro-mark"><Mark className="h-full w-full" animated /></div>
        <div className="intro-text">
          <p className="intro-kicker">Signed in &middot; {when}</p>
          <h2 className="intro-hello"><BlurWords text={hello} delay={1500} step={110} /></h2>
          <p className="intro-sub">Your planner is ready.</p>
        </div>
        <p className="intro-skip">Click or press Esc to skip</p>
      </div>
      <div className="intro-ring" />
    </div>
  );
}

/* ---------------- the opening of the website ---------------- */
function SiteIntro({ onDone }) {
  const [n, setN] = useState(0);
  const [split, setSplit] = useState(false);
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone;
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (t) => {
      const k = Math.min(1, (t - start) / 1600);
      setN(Math.round((1 - (1 - k) ** 2.4) * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const open = () => {
      if (done.current) return;
      done.current = true;
      setN(100);
      setSplit(true);
      setTimeout(() => finish.current(), 1000);
    };
    const timer = setTimeout(open, 1900);
    const skip = (e) => {
      if (e.type === 'keydown' && e.key !== 'Escape' && e.key !== 'Enter') return;
      clearTimeout(timer);
      open();
    };
    window.addEventListener('keydown', skip);
    window.addEventListener('pointerdown', skip);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, []);
  const word = 'KAAJKORMO'.split('');
  return (
    <div className={`site-intro ${split ? 'split' : ''}`} role="status" aria-label="Loading Kaajkormo">
      <div className="si-half si-top" />
      <div className="si-half si-bottom" />
      <div className="si-content">
        <div className="si-mark"><Mark className="h-full w-full" animated /></div>
        <p className="si-word">{word.map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</p>
        <p className="si-kicker">Personal productivity planner</p>
        <p className="si-count">{String(n).padStart(3, '0')}</p>
        <div className="si-bar"><span style={{ transform: `scaleX(${n / 100})` }} /></div>
      </div>
    </div>
  );
}

export default function Transitions() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const off = user?.settings?.motion === 'calm' || reduced();
  const [t, setT] = useState(null); // the page change playing now
  const [intro, setIntro] = useState(null); // 'login' | 'site' | null
  const tRef = useRef(null);
  tRef.current = t;
  const last = useRef(location.pathname);
  const timers = useRef([]);
  const turn = useRef(Math.floor(Math.random() * VARIANTS.length));
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const who = user ? user.id || user._id || user.email || 'me' : null;
  const introDue = (path) => !off && user && inPlanner(path) && !seenKey(`kk-intro-${who}`);
  const wasIn = useRef(who);
  useEffect(() => {
    if (wasIn.current && !who) {
      try {
        sessionStorage.removeItem(`kk-intro-${wasIn.current}`);
      } catch {
        /* storage blocked */
      }
    }
    wasIn.current = who;
  }, [who]);

  const make = (path, phase, x = window.innerWidth / 2, y = window.innerHeight / 2) => {
    const day = isDay();
    const list = day ? VARIANTS_DAY : VARIANTS;
    turn.current = (turn.current + 1 + Math.floor(Math.random() * 2)) % list.length;
    const variant = list[turn.current];
    return {
      variant, phase, x, y, day, title: nameFor(path), num: indexFor(path),
      tiles: Array.from({ length: 40 }, () => Math.round(Math.random() * 240)),
      out: Array.from({ length: 40 }, () => Math.round(Math.random() * 260)),
    };
  };
  const reveal = (cur) => {
    setT({ ...cur, phase: 'reveal' });
    if (cur.variant === 'warp') {
      document.documentElement.classList.add('pt-warp-in');
      later(() => document.documentElement.classList.remove('pt-warp-in'), 800);
    }
    later(() => setT(null), REVEAL[cur.variant] + 320);
  };

  // clicks on links inside the site: cover the screen first, then change the page
  useEffect(() => {
    if (off) return undefined;
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname || url.pathname === '/stickies') return;
      e.preventDefault();
      if (tRef.current || intro) return;
      const cur = make(url.pathname, 'cover', e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2);
      setT(cur);
      later(() => {
        setT({ ...cur, phase: 'covered' });
        navigate(url.pathname + url.search + url.hash);
      }, COVER[cur.variant]);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [off, intro, navigate]);

  // the page has changed: uncover it (or, for a change made by the app itself, cover and uncover)
  useEffect(() => {
    const path = location.pathname;
    if (path === last.current) return;
    last.current = path;
    window.scrollTo(0, 0);
    if (off || path === '/stickies' || introDue(path)) {
      setT(null);
      return;
    }
    const cur = tRef.current;
    if (cur) later(() => reveal(tRef.current || cur), HOLD);
    else {
      const fresh = make(path, 'covered');
      setT(fresh);
      later(() => reveal(fresh), HOLD + 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // the login intro, once per login; the opening of the website, once per visit
  useEffect(() => {
    if (off || intro) return;
    const path = location.pathname;
    if (introDue(path) && once(`kk-intro-${who}`)) setIntro('login');
    else if (path === '/welcome' && once('kk-site-intro')) setIntro('site');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, location.pathname, off]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <>
      {t && !intro && <PageCurtain t={t} />}
      {intro === 'login' && <LoginIntro user={user} onDone={() => setIntro(null)} />}
      {intro === 'site' && <SiteIntro onDone={() => setIntro(null)} />}
    </>,
    document.body,
  );
}
