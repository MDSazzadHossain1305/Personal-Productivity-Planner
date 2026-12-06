// Motion for every page of the planner (Settings > Appearance > Animations: Full).
// One component, mounted once in the layout, that watches the page and adds:
//  - a quiet sky behind everything: twinkling stars by night, drifting gold dust by day, a soft
//    light that follows the pointer and, now and then, a shooting star;
//  - cards and panels that rise out of a blur as they scroll into view, one after another;
//  - big numbers that count up from zero when they appear;
//  - a gold spotlight inside the card under the pointer, and a slight 3D tilt on the Dashboard tiles;
//  - a ripple from the point where a button is pressed;
//  - a burst of gold sparks when something is ticked off (a checkbox, or a button marked data-burst).
//  - by day: the sun crossing the sky at the real time of day, its rays turning;
//  - a gold comet that trails the pointer; a scroll bar with a glowing head along the top;
//  - page titles that decode out of scrambled letters, and menu names that scramble on hover;
//  - a double-click sends a gold "time ripple" out across the screen;
//  - pop-ups that fly out of the button that opened them;
//  - "Done!" floating up with the sparks; fireworks for a great day (and on the score ring);
//  - focus mode: while the timer runs, everything but the timer dims and a comet orbits the ring;
//  - after two idle minutes, a screensaver: the Sun Clock by day, the black hole by night.
// Nothing runs for reduced motion, and the sky pauses when the tab is hidden.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import SunClock from './SunClock';
import { TimeHole } from './Cosmos';

// what rises into view: cards and panels, headings, and the items of grids, lists and tables
const REVEAL = 'main :is(.card, .panel, .reveal-me, h2, [class*="grid-cols"] > *, ul > li, ol > li, tbody > tr)';
const NUMBER = /^\s*\d{1,6}\s*$/;
const TILT = 'main .panel:has(> a:first-child), main .tilt';
const BUTTON = '.btn-primary, .btn-ghost, .btn-danger, .btn';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// counts the number in a text node up from 0 to its value; stops if the page changes it meanwhile
function countUp(node) {
  const end = node.nodeValue;
  const target = Number(end.trim());
  if (!target || target < 2) return;
  const pad = end.match(/^\s*/)[0];
  const tail = end.match(/\s*$/)[0];
  const start = performance.now();
  const ms = Math.min(1400, 500 + target * 12);
  let written = end;
  const step = (t) => {
    if (node.nodeValue !== written) return; // React changed it: leave it alone
    const k = Math.min(1, (t - start) / ms);
    const eased = 1 - (1 - k) ** 3;
    written = k >= 1 ? end : `${pad}${Math.round(target * eased)}${tail}`;
    node.nodeValue = written;
    if (k < 1) requestAnimationFrame(step);
  };
  written = `${pad}0${tail}`;
  node.nodeValue = written;
  requestAnimationFrame(step);
}
function numbersIn(el) {
  const out = [];
  el.querySelectorAll('.heading:not(h1), .count-up').forEach((h) => {
    h.childNodes.forEach((n) => {
      if (n.nodeType === 3 && NUMBER.test(n.nodeValue)) out.push(n);
    });
  });
  return out;
}

// which corner animation suits a box: from the page it links to, its heading, or the page it is on
const FX_ROUTE = { '/': 'orbit', '/tasks': 'check', '/calendar': 'calendar', '/notes': 'note', '/focus': 'focus', '/goals': 'goal', '/habits': 'habit', '/reminders': 'bell', '/analytics': 'chart', '/achievements': 'star', '/settings': 'gear', '/profile': 'user' };
const FX_WORDS = [
  [/music/i, 'wave'], [/alarm|remind/i, 'bell'], [/session|focus|timer/i, 'focus'], [/score|dashboard|welcome/i, 'orbit'],
  [/task/i, 'check'], [/calendar|event|schedule/i, 'calendar'], [/note/i, 'note'], [/goal|milestone/i, 'goal'],
  [/habit/i, 'habit'], [/analytic|chart|report|compare/i, 'chart'], [/award|achievement|streak|badge/i, 'star'],
  [/appearance|setting|general|notification|danger/i, 'gear'], [/profile|account|picture|password/i, 'user'],
];
function fxFor(el) {
  const link = el.querySelector(':scope > a[href], :scope > header a[href]');
  if (link) {
    const path = new URL(link.href, window.location.href).pathname;
    if (FX_ROUTE[path] && path !== '/') return FX_ROUTE[path];
  }
  const head = el.querySelector('h2, h3, header')?.textContent || '';
  for (const [re, fx] of FX_WORDS) if (re.test(head)) return fx;
  return FX_ROUTE[window.location.pathname] || 'spark';
}

// a burst of sparks and a ring, centred on (x, y)
export function burst(x, y) {
  if (reduced()) return;
  const box = document.createElement('div');
  box.className = 'spark-burst';
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  const ring = document.createElement('span');
  ring.className = 'spark-ring';
  box.appendChild(ring);
  for (let i = 0; i < 16; i += 1) {
    const s = document.createElement('span');
    const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const d = 38 + Math.random() * 46;
    s.className = 'spark';
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    s.style.animationDelay = `${Math.random() * 60}ms`;
    if (i % 3 === 0) s.classList.add('alt');
    box.appendChild(s);
  }
  const word = document.createElement('span');
  word.className = 'spark-word';
  word.textContent = 'Done!';
  box.appendChild(word);
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1200);
}

// fireworks over the whole screen: gold and white bursts with gravity, about three seconds
export function fireworks() {
  if (reduced()) return;
  const c = document.createElement('canvas');
  c.className = 'fireworks';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  c.width = w * dpr;
  c.height = h * dpr;
  const colours = ['255,214,120', '255,246,220', '240,170,70', '255,190,90', '200,230,255'];
  const parts = [];
  const rockets = Array.from({ length: 7 }, (_, i) => ({ x: w * (0.15 + Math.random() * 0.7), y: h, ty: h * (0.15 + Math.random() * 0.35), at: i * 280, up: true }));
  const start = performance.now();
  let raf = 0;
  const frame = (t) => {
    const e = t - start;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const r of rockets) {
      if (e < r.at || !r.up) continue;
      r.y -= 14;
      ctx.fillStyle = 'rgba(255,230,170,0.9)';
      ctx.fillRect(r.x, r.y, 2, 8);
      if (r.y <= r.ty) {
        r.up = false;
        const col = colours[Math.floor(Math.random() * colours.length)];
        for (let i = 0; i < 90; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const v = 1.5 + Math.random() * 4.5;
          parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col });
        }
      }
    }
    for (const q of parts) {
      q.vy += 0.06;
      q.vx *= 0.985;
      q.vy *= 0.985;
      q.x += q.vx;
      q.y += q.vy;
      q.life -= 0.012;
      if (q.life <= 0) continue;
      ctx.fillStyle = `rgba(${q.col},${q.life})`;
      ctx.fillRect(q.x, q.y, 2.2, 2.2);
    }
    if (e < 3600) raf = requestAnimationFrame(frame);
    else c.remove();
  };
  raf = requestAnimationFrame(frame);
  setTimeout(() => {
    cancelAnimationFrame(raf);
    c.remove();
  }, 4200);
}

// letters that decode from random symbols into the real word, in a text node owned by React
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=?';
function scramble(node, ms = 650) {
  if (!node || node.__scrambling) return;
  const end = node.nodeValue;
  if (!end || !end.trim() || end.length > 40) return;
  node.__scrambling = true;
  const start = performance.now();
  let written = end;
  const step = (t) => {
    if (node.nodeValue !== written) {
      node.__scrambling = false;
      return;
    }
    const k = Math.min(1, (t - start) / ms);
    const shown = Math.floor(k * end.length);
    written = k >= 1 ? end : end.split('').map((c, i) => (i < shown || c === ' ' ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
    node.nodeValue = written;
    if (k < 1) requestAnimationFrame(step);
    else node.__scrambling = false;
  };
  requestAnimationFrame(step);
}
const firstText = (el) => [...(el?.childNodes || [])].find((n) => n.nodeType === 3 && n.nodeValue.trim());

// a gold comet that follows the pointer, drawn above everything
function Comet() {
  const canvas = useRef(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    const c = canvas.current;
    const ctx = c.getContext('2d');
    let dpr = 1;
    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
    };
    fit();
    window.addEventListener('resize', fit);
    const pts = [];
    const move = (e) => pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    window.addEventListener('pointermove', move, { passive: true });
    let raf = 0;
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      while (pts.length && t - pts[0].t > 320) pts.shift();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      if (pts.length < 2) return;
      const gold = getComputedStyle(document.documentElement).getPropertyValue('--color-brass').trim() || '#e0b050';
      ctx.lineCap = 'round';
      for (let i = 1; i < pts.length; i += 1) {
        const k = i / pts.length;
        ctx.strokeStyle = gold;
        ctx.globalAlpha = k * 0.55;
        ctx.lineWidth = k * 4;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return createPortal(<canvas ref={canvas} className="comet-trail" aria-hidden="true" />, document.body);
}

// after two minutes without a touch of the mouse or keyboard: a calm screensaver
function Screensaver() {
  const [on, setOn] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setOn(false);
      clearTimeout(timer);
      timer = setTimeout(() => {
        // not over a running focus timer or an open pop-up
        if (document.querySelector('.focus-live, .modal-panel') || document.hidden) return wake();
        setOn(true);
      }, 120000);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, wake));
    };
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [on]);
  if (!on) return null;
  const day = document.documentElement.dataset.mode === 'day';
  return createPortal(
    <div className={`saver ${day ? 'saver-day' : ''}`} aria-hidden="true">
      {day ? (
        <SunClock size={Math.min(window.innerHeight * 0.46, 380)} particles={1400} />
      ) : (
        <>
          <div className="absolute inset-0"><TimeHole at={{ x: 0.5, y: 0.42, r: 0.12 }} count={1800} /></div>
          <p className="saver-time">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
        </>
      )}
      <p className="saver-date">{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <p className="saver-hint">Move the mouse to come back</p>
    </div>,
    document.body,
  );
}

// the sky behind the planner
function Sky() {
  const canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return undefined;
    const ctx = c.getContext('2d');
    let w = 0;
    let h = 0;
    let dpr = 1;
    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    };
    fit();
    window.addEventListener('resize', fit);
    const dots = Array.from({ length: Math.round(Math.min(230, (window.innerWidth * window.innerHeight) / 7000)) }, () => ({
      z: 0.2 + Math.random() * 0.8, // depth: near stars are bigger and drift more as you scroll
      x: Math.random(),
      y: Math.random(),
      s: Math.random() ** 2.2 * 2.2 + 0.5,
      vx: (Math.random() - 0.5) * 0.004,
      vy: -0.002 - Math.random() * 0.006,
      ph: Math.random() * 6.28,
      sp: 0.6 + Math.random() * 1.8,
    }));
    const pointer = { x: -999, y: -999, tx: -999, ty: -999 };
    const move = (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      if (pointer.x < -900) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
    };
    window.addEventListener('pointermove', move, { passive: true });
    // the day sky: clouds, flocks of birds, butterflies, dandelion seeds, a paper plane, a hot-air
    // balloon and sparkles of light. Soft and slow, so it never pulls the eye from the work.
    const rnd = (a, b) => a + Math.random() * (b - a);
    const scene = {
      clouds: Array.from({ length: 5 }, (_, i) => ({ x: rnd(-0.1, 1), y: rnd(0.06, 0.5), s: rnd(0.7, 1.4), v: rnd(6, 13), puffs: Array.from({ length: 5 }, (_, j) => ({ dx: (j - 2) * 26 + rnd(-6, 6), dy: rnd(-12, 6), r: rnd(22, 36) })), k: i })),
      flocks: [],
      nextFlock: performance.now() + 1500,
      flies: Array.from({ length: 3 }, (_, i) => ({ cx: rnd(0.15, 0.85), cy: rnd(0.55, 0.9), ph: rnd(0, 6.28), sp: rnd(0.15, 0.3), hue: i })),
      seeds: Array.from({ length: 14 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(6, 16), sw: rnd(0, 6.28), s: rnd(0.7, 1.2) })),
      plane: null,
      nextPlane: performance.now() + 9000,
      balloon: { x: rnd(0.1, 0.4), y: rnd(0.18, 0.3), v: 4.5 },
      sparks: Array.from({ length: 18 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(6, 18), ph: rnd(0, 6.28), sp: rnd(0.4, 1.1) })),
    };
    const drawDay = (t, dt) => {
      const sec = t / 1000;
      // sparkles of light
      for (const b of scene.sparks) {
        const a = 0.06 + 0.06 * Math.sin(sec * b.sp + b.ph);
        const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r);
        g.addColorStop(0, `rgba(255, 214, 130, ${a})`);
        g.addColorStop(1, 'rgba(255, 214, 130, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x * w - b.r, b.y * h - b.r, b.r * 2, b.r * 2);
      }
      // clouds drifting right
      for (const c of scene.clouds) {
        c.x += (c.v * dt) / w;
        if (c.x > 1.15) {
          c.x = -0.15;
          c.y = rnd(0.06, 0.5);
        }
        const cx = c.x * w;
        const cy = c.y * h;
        for (const p of c.puffs) {
          const r = p.r * c.s;
          const g = ctx.createRadialGradient(cx + p.dx * c.s, cy + p.dy * c.s, 0, cx + p.dx * c.s, cy + p.dy * c.s, r);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
          g.addColorStop(0.6, 'rgba(255, 255, 255, 0.45)');
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx + p.dx * c.s, cy + p.dy * c.s, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // the hot-air balloon, drifting and bobbing
      {
        const bl = scene.balloon;
        bl.x += (bl.v * dt) / w;
        if (bl.x > 1.08) bl.x = -0.08;
        const x = bl.x * w;
        const y = bl.y * h + Math.sin(sec * 0.6) * 8;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = 0.8;
        const env = ctx.createLinearGradient(-18, 0, 18, 0);
        env.addColorStop(0, '#e9a23b');
        env.addColorStop(0.35, '#fff1cf');
        env.addColorStop(0.5, '#e9a23b');
        env.addColorStop(0.65, '#fff1cf');
        env.addColorStop(1, '#d48a24');
        ctx.fillStyle = env;
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.bezierCurveTo(-26, 4, -22, -28, 0, -28);
        ctx.bezierCurveTo(22, -28, 26, 4, 0, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120, 80, 20, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-5, 22);
        ctx.lineTo(-4, 32);
        ctx.moveTo(5, 22);
        ctx.lineTo(4, 32);
        ctx.stroke();
        ctx.fillStyle = '#8a5a1c';
        ctx.fillRect(-5, 32, 10, 7);
        ctx.restore();
      }
      // flocks of birds in a V, wings beating
      if (t > scene.nextFlock) {
        const n = Math.floor(rnd(3, 7));
        const y0 = rnd(0.1, 0.4) * h;
        const dir = Math.random() < 0.7 ? 1 : -1;
        scene.flocks.push({ x: dir > 0 ? -60 : w + 60, y: y0, dir, v: rnd(55, 85), birds: Array.from({ length: n }, (_, i) => ({ dx: -Math.ceil(i / 2) * 22, dy: (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 12, ph: rnd(0, 6.28), s: rnd(0.8, 1.15) })) });
        scene.nextFlock = t + rnd(7000, 14000);
      }
      ctx.strokeStyle = 'rgba(52, 40, 26, 0.55)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      scene.flocks = scene.flocks.filter((f) => {
        f.x += f.dir * f.v * dt;
        for (const b of f.birds) {
          const bx = f.x + b.dx * f.dir;
          const by = f.y + b.dy + Math.sin(sec * 1.4 + b.ph) * 3;
          const flap = Math.sin(sec * 9 + b.ph) * 5 * b.s;
          const span = 9 * b.s;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx - span, by - flap);
          ctx.quadraticCurveTo(bx - span / 2, by - 3 - flap / 2, bx, by);
          ctx.quadraticCurveTo(bx + span / 2, by - 3 - flap / 2, bx + span, by - flap);
          ctx.stroke();
        }
        return f.dir > 0 ? f.x < w + 200 : f.x > -200;
      });
      // butterflies fluttering in loops
      for (const f of scene.flies) {
        const x = (f.cx + Math.sin(sec * f.sp + f.ph) * 0.08 + Math.sin(sec * f.sp * 2.3) * 0.03) * w;
        const y = (f.cy + Math.cos(sec * f.sp * 1.3 + f.ph) * 0.06) * h;
        const flap = Math.abs(Math.sin(sec * 11 + f.ph));
        const col = ['rgba(236, 150, 40, 0.75)', 'rgba(250, 200, 70, 0.8)', 'rgba(222, 120, 60, 0.7)'][f.hue];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(sec * f.sp + f.ph) * 0.4);
        ctx.fillStyle = col;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(side * 4 * (0.3 + flap * 0.7), -2, 4.5 * (0.3 + flap * 0.7), 6, side * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(side * 3 * (0.3 + flap * 0.7), 4, 3 * (0.3 + flap * 0.7), 4, -side * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(60, 40, 20, 0.8)';
        ctx.fillRect(-0.6, -5, 1.2, 10);
        ctx.restore();
      }
      // dandelion seeds floating up on the breeze
      ctx.lineWidth = 0.7;
      for (const d of scene.seeds) {
        d.y -= (d.v * dt) / h;
        d.x += (Math.sin(sec * 0.8 + d.sw) * 6 * dt + 4 * dt) / w;
        if (d.y < -0.05) {
          d.y = 1.05;
          d.x = Math.random();
        }
        if (d.x > 1.05) d.x = -0.05;
        const x = d.x * w;
        const y = d.y * h;
        ctx.strokeStyle = 'rgba(120, 100, 70, 0.45)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 9 * d.s);
        for (let i = 0; i < 7; i += 1) {
          const a = -Math.PI / 2 + (i - 3) * 0.38;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * 6 * d.s, y + Math.sin(a) * 6 * d.s);
        }
        ctx.stroke();
      }
      // a paper plane gliding past now and then, with a dotted trail
      if (!scene.plane && t > scene.nextPlane) scene.plane = { k: 0, y: rnd(0.25, 0.6) * h, amp: rnd(30, 60) };
      if (scene.plane) {
        const pl = scene.plane;
        pl.k += dt / 9;
        const px = -40 + pl.k * (w + 80);
        const py = pl.y + Math.sin(pl.k * Math.PI * 2) * pl.amp;
        ctx.fillStyle = 'rgba(120, 100, 70, 0.35)';
        for (let i = 1; i < 14; i += 1) {
          const kk = pl.k - i * 0.012;
          if (kk < 0) break;
          ctx.fillRect(-40 + kk * (w + 80), pl.y + Math.sin(kk * Math.PI * 2) * pl.amp, 1.6, 1.6);
        }
        const ang = Math.atan2(Math.cos(pl.k * Math.PI * 2) * pl.amp * Math.PI * 2, w + 80);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = 'rgba(90, 70, 40, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -8);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-5, 0);
        ctx.stroke();
        ctx.restore();
        if (pl.k > 1) {
          scene.plane = null;
          scene.nextPlane = t + rnd(16000, 28000);
        }
      }
    };
    let meteor = null;
    let nextMeteor = performance.now() + 2500;
    let raf = 0;
    let last = 0;
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 33) return; // about 30 frames a second is plenty for a background
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const day = document.documentElement.dataset.mode === 'day';
      const brass = getComputedStyle(document.documentElement).getPropertyValue('--color-brass').trim() || 'gold';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // the pointer's light
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      if (pointer.x > -900) {
        const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 320);
        g.addColorStop(0, day ? 'rgba(190, 140, 50, 0.07)' : 'rgba(255, 210, 140, 0.05)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(pointer.x - 320, pointer.y - 320, 640, 640);
      }
      // by day: the sun, crossing the sky with the real time (6:00 on the left, 18:00 on the right)
      if (day) {
        const d = new Date();
        const hr = d.getHours() + d.getMinutes() / 60;
        const up = hr >= 6 && hr <= 18;
        const k = (hr - 6) / 12;
        // in daylight hours it rides its arc; otherwise it waits in the top right corner
        const sx = up ? w * (0.08 + 0.84 * k) : w * 0.88;
        const sy = up ? h * 0.62 - Math.sin(Math.PI * k) * h * 0.5 : h * 0.24;
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 340);
        glow.addColorStop(0, 'rgba(255, 196, 90, 0.30)');
        glow.addColorStop(0.35, 'rgba(255, 210, 130, 0.10)');
        glow.addColorStop(1, 'rgba(255, 220, 150, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(sx - 340, sy - 340, 680, 680);
        // slowly turning rays
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t / 12000);
        for (let i = 0; i < 16; i += 1) {
          ctx.rotate((Math.PI * 2) / 16);
          const rg = ctx.createLinearGradient(0, 40, 0, 260);
          rg.addColorStop(0, 'rgba(255, 190, 80, 0.14)');
          rg.addColorStop(1, 'rgba(255, 190, 80, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(-7, 40);
          ctx.lineTo(0, 260);
          ctx.lineTo(7, 40);
          ctx.fill();
        }
        ctx.restore();
        const core = ctx.createRadialGradient(sx - 8, sy - 8, 2, sx, sy, 34);
        core.addColorStop(0, 'rgba(255, 250, 230, 0.95)');
        core.addColorStop(0.5, 'rgba(255, 205, 100, 0.85)');
        core.addColorStop(1, 'rgba(240, 150, 40, 0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      if (day) drawDay(t, dt);
      // stars or dust
      ctx.fillStyle = day ? brass : '#fff';
      const scroll = window.scrollY;
      for (const d of dots) {
        d.x = (d.x + d.vx * dt + 1) % 1;
        d.y = (d.y + d.vy * dt + 1) % 1;
        const tw = 0.5 + 0.5 * Math.sin((t / 1000) * d.sp + d.ph);
        const y = (((d.y * h - scroll * 0.06 * d.z) % h) + h) % h;
        const size = d.s * (0.6 + d.z * 0.6);
        ctx.globalAlpha = day ? 0.2 + tw * 0.3 : (0.25 + tw * 0.7) * (0.5 + d.z * 0.5);
        ctx.fillRect(d.x * w, y, size, size);
        // the brightest stars flash a small cross now and then
        if (!day && d.z > 0.85 && tw > 0.97) {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(d.x * w - 3, y + size / 2 - 0.5, 6 + size, 1);
          ctx.fillRect(d.x * w + size / 2 - 0.5, y - 3, 1, 6 + size);
        }
      }
      ctx.globalAlpha = 1;
      // a shooting star every so often
      if (!meteor && t > nextMeteor && !day) {
        meteor = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.3, life: 0 };
      }
      if (meteor) {
        meteor.life += dt;
        const k = meteor.life / 0.9;
        const x = meteor.x - k * 420;
        const y = meteor.y + k * 180;
        const g = ctx.createLinearGradient(x, y, x + 120, y - 52);
        g.addColorStop(0, `rgba(255, 236, 190, ${0.8 * (1 - k)})`);
        g.addColorStop(1, 'rgba(255, 236, 190, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 120, y - 52);
        ctx.stroke();
        if (k >= 1) {
          meteor = null;
          nextMeteor = t + 4000 + Math.random() * 7000;
        }
      }
    };
    const vis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', vis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
  return createPortal(<canvas ref={canvas} className="app-sky" aria-hidden="true" />, document.body);
}

export default function Motion() {
  useEffect(() => {
    if (reduced()) return undefined;
    const root = document.documentElement;
    root.classList.add('has-motion');

    // ---- reveal on scroll, and numbers that count up ----
    const seen = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          io.unobserve(el);
          el.classList.add('rv-in');
          numbersIn(el).forEach(countUp);
          const done = () => el.classList.remove('rv', 'rv-in');
          setTimeout(done, 1300 + (parseInt(el.style.getPropertyValue('--rv-delay'), 10) || 0));
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    );
    let batch = 0;
    let pending = 0;
    const scan = () => {
      pending = 0;
      const fresh = [...document.querySelectorAll(REVEAL)].filter((el) => !seen.has(el) && !el.closest('.modal-panel, .dash-hero'));
      // a corner animation for every box big enough to hold one (lists stay clean)
      document.querySelectorAll('main :is(.card, .panel):not([data-fx]):not(.divide-y)').forEach((box) => {
        if (box.offsetHeight >= 110 && box.offsetWidth >= 220) box.dataset.fx = fxFor(box);
      });
      fresh.forEach((el) => {
        seen.add(el);
        if (el.parentElement?.closest('.rv')) return; // its box is already rising: move with it
        el.style.setProperty('--rv-delay', `${Math.min(batch, 12) * 55}ms`);
        batch += 1;
        el.classList.add('rv');
        io.observe(el);
      });
      setTimeout(() => {
        batch = 0;
      }, 120);
    };
    const mo = new MutationObserver(() => {
      if (!pending) pending = requestAnimationFrame(() => {
        scan();
        titleScan();
      });
    });
    const main = document.querySelector('main') || document.body;
    mo.observe(main, { childList: true, subtree: true });
    scan();

    // ---- spotlight inside cards, tilt on Dashboard tiles ----
    let lit = null;
    let tilted = null;
    const move = (e) => {
      const t = e.target instanceof Element ? e.target : null;
      const card = t?.closest('.card, .panel');
      if (lit && lit !== card) lit.classList.remove('spot');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
        card.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
        card.classList.add('spot');
      }
      lit = card;
      const tile = t?.closest(TILT);
      if (tilted && tilted !== tile) tilted.style.transform = '';
      if (tile) {
        const r = tile.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
        tile.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      }
      tilted = tile;
    };

    // ---- a scroll bar along the top with a glowing head ----
    const bar = document.createElement('div');
    bar.className = 'scroll-comet';
    document.body.appendChild(bar);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const k = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${k})`;
      bar.classList.toggle('on', max > 40 && k > 0.002);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ---- page titles decode, menu names scramble on hover ----
    let titled = null;
    const titleScan = () => {
      const h1 = document.querySelector('main h1');
      if (h1 && h1 !== titled) {
        titled = h1;
        setTimeout(() => scramble(firstText(h1), 700), 120);
      }
    };
    const over = (e) => {
      const t = e.target instanceof Element ? e.target : null;
      const name = t?.closest('.chrome a .tip-name, main h1');
      if (name && !name.contains(e.relatedTarget)) scramble(firstText(name), 420);
    };
    document.addEventListener('pointerover', over);
    titleScan();

    // ---- a double-click sends a time ripple across the screen ----
    const dbl = (e) => {
      if (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable], select')) return;
      const box = document.createElement('div');
      box.className = 'time-ripple';
      box.style.left = `${e.clientX}px`;
      box.style.top = `${e.clientY}px`;
      for (let i = 0; i < 3; i += 1) {
        const r = document.createElement('span');
        r.style.animationDelay = `${i * 140}ms`;
        box.appendChild(r);
      }
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 1400);
    };
    document.addEventListener('dblclick', dbl);

    // ---- ripple from the press point; sparks when something is ticked off ----
    const down = (e) => {
      // pop-ups fly out of the button that opened them
      root.style.setProperty('--from-x', `${e.clientX - window.innerWidth / 2}px`);
      root.style.setProperty('--from-y', `${e.clientY - window.innerHeight / 2}px`);
      const b = e.target instanceof Element ? e.target.closest(BUTTON) : null;
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      const s = document.createElement('span');
      s.className = 'press-ripple';
      const size = Math.max(r.width, r.height) * 2.2;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.left = `${e.clientX - r.left - size / 2}px`;
      s.style.top = `${e.clientY - r.top - size / 2}px`;
      b.appendChild(s);
      setTimeout(() => s.remove(), 650);
    };
    const changed = (e) => {
      const t = e.target;
      if (t instanceof HTMLInputElement && t.type === 'checkbox' && t.checked && !t.closest('[role="switch"], .no-burst')) {
        const r = t.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
    };
    const clicked = (e) => {
      const b = e.target instanceof Element ? e.target.closest('[data-burst]') : null;
      if (b && !b.disabled) burst(e.clientX || b.getBoundingClientRect().left + 20, e.clientY || b.getBoundingClientRect().top + 10);
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerdown', down);
    document.addEventListener('change', changed);
    document.addEventListener('click', clicked);

    return () => {
      window.removeEventListener('scroll', onScroll);
      bar.remove();
      document.removeEventListener('pointerover', over);
      document.removeEventListener('dblclick', dbl);
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(pending);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('change', changed);
      document.removeEventListener('click', clicked);
      document.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv', 'rv-in'));
      if (lit) lit.classList.remove('spot');
      if (tilted) tilted.style.transform = '';
      root.classList.remove('has-motion');
    };
  }, []);

  return reduced() ? null : (
    <>
      <Sky />
      <Comet />
      <Screensaver />
    </>
  );
}
