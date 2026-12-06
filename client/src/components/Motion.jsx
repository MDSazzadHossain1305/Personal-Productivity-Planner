// Motion for every page of the planner (Settings > Appearance > Animations: Full).
// One component, mounted once in the layout, that watches the page and adds:
//  - a quiet sky behind everything: twinkling stars by night, drifting gold dust by day, a soft
//    light that follows the pointer and, now and then, a shooting star;
//  - cards and panels that rise out of a blur as they scroll into view, one after another;
//  - big numbers that count up from zero when they appear;
//  - a gold spotlight inside the card under the pointer, and a slight 3D tilt on the Dashboard tiles;
//  - a ripple from the point where a button is pressed;
//  - a burst of gold sparks when something is ticked off (a checkbox, or a button marked data-burst).
// Nothing runs for reduced motion, and the sky pauses when the tab is hidden.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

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
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 900);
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
      if (!pending) pending = requestAnimationFrame(scan);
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

    // ---- ripple from the press point; sparks when something is ticked off ----
    const down = (e) => {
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

  return reduced() ? null : <Sky />;
}
