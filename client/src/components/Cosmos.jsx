// Moving pictures for the landing page and the 404 page, all drawn live on a canvas or in SVG:
// a gold black hole with a clock dial that you fall into as you scroll, a turning globe of tiles,
// words that rise out of a blur, a paragraph that lights up as you read it, and an eye that
// follows the pointer. Everything stops when it is off screen, and stays still for reduced motion.
import { useEffect, useRef } from 'react';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
// 0 before a, 1 after b, a smooth curve in between
export const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// runs draw(dt, time) every frame while the element is on screen and the tab is visible
function useFrames(ref, draw, { still = false } = {}) {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    let last = 0;
    let visible = true;
    const loop = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      drawRef.current(dt, t / 1000);
      raf = visible && !document.hidden && !still ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', wake);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', wake);
    };
  }, [ref, still]);
}

// keeps a canvas sharp at its on-screen size; returns the current size in CSS pixels
function useCanvasSize(ref, maxDpr = 1.75) {
  const size = useRef({ w: 1, h: 1, dpr: 1 });
  useEffect(() => {
    const c = ref.current;
    if (!c) return undefined;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = c.clientWidth || 1;
      const h = c.clientHeight || 1;
      size.current = { w, h, dpr };
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [ref, maxDpr]);
  return size;
}

// the pointer position over the whole window, from -1 to 1 on each axis, eased
function usePointer() {
  const p = useRef({ x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999 });
  useEffect(() => {
    const move = (e) => {
      p.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      p.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
      p.current.px = e.clientX;
      p.current.py = e.clientY;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return p;
}

/* ---------------------------------------------------------------------------------------------
   The time hole: a black hole whose disk is gold light, with a clock dial turning around it.
   progress (a ref, 0 to 1) zooms the camera in until everything is black: falling in.
   onHud(distance, dilation) reports the numbers for the corner read-out.
   --------------------------------------------------------------------------------------------- */
const DISK_COLOURS = [
  [255, 246, 224], [255, 228, 168], [244, 196, 104], [226, 164, 66], [196, 128, 44], [150, 92, 30],
];
// at = { x, y, r }: where to put it (fractions of the width and height; r is the hole's size as a
// fraction of the height), for banners. count = how many particles.
// speed (a ref): how fast time runs, 1 = normal (the sign-in page speeds it up while you type)
export function TimeHole({ progress, onHud, className = '', at = null, count: wanted = 0, speed = null }) {
  const canvas = useRef(null);
  const size = useCanvasSize(canvas);
  const pointer = usePointer();
  const still = reducedMotion();
  const world = useRef(null);

  if (!world.current) {
    const small = typeof window !== 'undefined' && window.innerWidth < 700;
    const count = wanted || (small ? 1400 : 2800);
    const parts = [];
    for (let i = 0; i < count; i += 1) {
      const u = Math.random();
      const r = 1.55 + 3.1 * u ** 1.7; // in shadow radii; most of the light is near the inside
      parts.push({
        r,
        a: Math.random() * Math.PI * 2,
        w: 0.9 / r ** 1.5, // closer turns faster, like real orbits
        bin: Math.min(DISK_COLOURS.length - 1, Math.floor(((r - 1.55) / 3.1) * DISK_COLOURS.length + Math.random() * 1.4)),
        len: 0.6 + Math.random() * 1.6,
      });
    }
    const stars = [];
    for (let i = 0; i < (small ? 160 : 340); i += 1) {
      stars.push({ x: Math.random(), y: Math.random(), s: Math.random() ** 3 * 1.6 + 0.3, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 2 });
    }
    world.current = { parts, stars, time: 0, hudAt: 0 };
  }

  useFrames(canvas, (dt) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { w, h, dpr } = size.current;
    const W = world.current;
    const p = progress?.current || 0;
    const pt = pointer.current;
    pt.x += (pt.tx - pt.x) * 0.04;
    pt.y += (pt.ty - pt.y) * 0.04;

    // time runs faster the deeper you fall (time dilation)
    const dist = 24 * (1 - p) ** 1.6 + 1.04; // in Schwarzschild radii
    const dilation = (1 / Math.sqrt(1 - 1 / dist)) * (speed?.current || 1);
    W.time += dt * dilation;
    if (onHud && W.time - W.hudAt > 0.1) {
      W.hudAt = W.time;
      onHud(dist, dilation);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(10, 9, 8)';
    ctx.fillRect(0, 0, w, h);

    const wide = w > 900;
    const zoom = 1 + p ** 2.2 * 22;
    const cx = at ? w * at.x + pt.x * 10 : (wide ? w * 0.66 : w * 0.5) * (1 - smooth(0, 0.6, p)) + (w / 2) * smooth(0, 0.6, p) + pt.x * 14;
    const cy = at ? h * at.y + pt.y * 6 : h * (wide ? 0.45 : 0.34) * (1 - smooth(0, 0.6, p)) + (h / 2) * smooth(0, 0.6, p) + pt.y * 10;
    let R = Math.min(w, h) * (wide ? 0.165 : 0.15) * zoom;
    if (at) R = h * at.r * zoom;
    const tilt = 0.2 + pt.y * 0.05 + p * 0.08; // how flat the disk looks
    const spin = -0.14 + pt.x * 0.06; // how the disk leans

    // stars, pushed outward around the hole as if their light were bent; they streak as you fall
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (const s of W.stars) {
      let x = s.x * w - cx;
      let y = s.y * h - cy;
      const d2 = x * x + y * y + 1;
      const push = 1 + (R * R * 1.4) / d2;
      x *= push;
      y *= push;
      const tw = 0.55 + 0.45 * Math.sin(W.time * s.sp + s.ph);
      ctx.globalAlpha = tw * (1 - smooth(0.7, 0.95, p));
      if (p > 0.08) {
        const k = 1 + p * 0.25;
        ctx.lineWidth = s.s;
        ctx.beginPath();
        ctx.moveTo(cx + x, cy + y);
        ctx.lineTo(cx + x * k, cy + y * k);
        ctx.stroke();
      } else ctx.fillRect(cx + x, cy + y, s.s, s.s);
    }
    ctx.globalAlpha = 1;

    // the disk's particles: positions this frame
    const cosS = Math.cos(spin);
    const sinS = Math.sin(spin);
    const parts = W.parts;
    for (const q of parts) q.a += q.w * dt * dilation * 0.9;
    const place = (r, a) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * tilt;
      return [cx + (x * cosS - y * sinS) * R, cy + (x * sinS + y * cosS) * R];
    };

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const pass = (pick, project, alpha, width) => {
      for (let b = 0; b < DISK_COLOURS.length; b += 1) {
        const [r0, g0, b0] = DISK_COLOURS[b];
        ctx.strokeStyle = `rgba(${r0},${g0},${b0},${alpha * (1 - b * 0.09)})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (const q of parts) {
          if (q.bin !== b || !pick(q)) continue;
          const [x1, y1] = project(q.r, q.a);
          const [x2, y2] = project(q.r, q.a - q.len * 0.03 * (2 / q.r));
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }
    };
    const back = (q) => Math.sin(q.a) < 0;
    const front = (q) => Math.sin(q.a) >= 0;
    const lw = Math.max(0.8, Math.min(2.2, R / 90));

    // 1. the far half of the disk
    pass(back, place, 0.55, lw);
    // 2. the far half seen again, bent up over the top of the hole (the famous halo)
    pass(back, (r, a) => {
      const L = R * (1.1 + (r - 1.55) * 0.3);
      return [cx + Math.cos(a) * L * cosS, cy - Math.abs(Math.sin(a)) * L + Math.cos(a) * L * sinS];
    }, 0.5, lw * 0.9);
    // 3. a thin image under the hole
    pass(front, (r, a) => {
      const L = R * (1.04 + (r - 1.55) * 0.1);
      return [cx + Math.cos(a) * L * cosS, cy + Math.abs(Math.sin(a)) * L * 0.95 + Math.cos(a) * L * sinS];
    }, 0.22, lw * 0.7);

    // 4. the shadow itself, with a soft edge, and the bright photon ring around it
    ctx.globalCompositeOperation = 'source-over';
    const sh = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.06);
    sh.addColorStop(0, 'rgb(0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 226, 160, ${0.55 + 0.15 * Math.sin(W.time * 3)})`;
    ctx.lineWidth = Math.max(1, R / 120);
    ctx.shadowColor = 'rgba(255, 200, 110, 0.9)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.02, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 5. the near half of the disk, in front of the shadow
    pass(front, place, 0.62, lw);

    // 6. the clock dial: sixty ticks on the disk's plane, turning with the real seconds
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    for (let i = 0; i < 60; i += 1) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const hour = i % 5 === 0;
      const r1 = 5.0;
      const r2 = hour ? 5.45 : 5.2;
      const [x1, y1] = place(r1, a);
      const [x2, y2] = place(r2, a);
      const lit = Math.abs(((sec - i + 60) % 60)) < 1;
      ctx.strokeStyle = lit ? 'rgba(255,240,200,0.95)' : `rgba(226,170,80,${hour ? 0.5 : 0.22})`;
      ctx.lineWidth = hour ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    // the second hand, sweeping round the dial
    {
      const a = (sec / 60) * Math.PI * 2 - Math.PI / 2;
      const [x1, y1] = place(1.6, a);
      const [x2, y2] = place(5.6, a);
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, 'rgba(255,220,150,0)');
      g.addColorStop(1, 'rgba(255,220,150,0.5)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // 7. the observer's light, which follows the pointer
    if (pt.px > -999) {
      const gl = ctx.createRadialGradient(pt.px, pt.py, 0, pt.px, pt.py, 220);
      gl.addColorStop(0, 'rgba(255, 210, 140, 0.07)');
      gl.addColorStop(1, 'rgba(255, 210, 140, 0)');
      ctx.fillStyle = gl;
      ctx.fillRect(pt.px - 220, pt.py - 220, 440, 440);
    }

    // 8. past the horizon everything goes dark
    ctx.globalCompositeOperation = 'source-over';
    const dark = smooth(0.6, 0.92, p);
    if (dark > 0) {
      ctx.fillStyle = `rgba(10, 9, 8, ${dark})`;
      ctx.fillRect(0, 0, w, h);
    }
  }, { still: false });

  // with reduced motion the picture is drawn, but the particles barely move
  useEffect(() => {
    if (!still || !world.current) return;
    world.current.parts.forEach((q) => {
      q.w *= 0.05;
    });
  }, [still]);

  return <canvas ref={canvas} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}

/* ---------------------------------------------------------------------------------------------
   A globe of small tiles that turns slowly and leans toward the pointer.
   --------------------------------------------------------------------------------------------- */
export function TileGlobe({ className = '' }) {
  const canvas = useRef(null);
  const size = useCanvasSize(canvas);
  const pointer = usePointer();
  const st = useRef(null);
  if (!st.current) {
    const pts = [];
    const n = 420;
    for (let i = 0; i < n; i += 1) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = i * Math.PI * (3 - Math.sqrt(5)); // golden angle: an even spread
      pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
    }
    st.current = { pts, rot: 0 };
  }
  useFrames(canvas, (dt) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { w, h, dpr } = size.current;
    const pt = pointer.current;
    pt.x += (pt.tx - pt.x) * 0.05;
    pt.y += (pt.ty - pt.y) * 0.05;
    const S = st.current;
    S.rot += dt * (reducedMotion() ? 0.02 : 0.25);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const R = Math.min(w, h) * 0.42;
    const cx = w / 2;
    const cy = h / 2;
    const ay = S.rot + pt.x * 0.6;
    const ax = -0.35 + pt.y * 0.4;
    const [cY, sY, cX, sX] = [Math.cos(ay), Math.sin(ay), Math.cos(ax), Math.sin(ax)];
    const turn = ([x, y, z]) => {
      const x1 = x * cY + z * sY;
      const z1 = -x * sY + z * cY;
      return [x1, y * cX - z1 * sX, y * sX + z1 * cX];
    };
    // the rings: equator and two meridians
    ctx.lineWidth = 1;
    for (const ring of [0, 1, 2]) {
      ctx.beginPath();
      for (let i = 0; i <= 96; i += 1) {
        const a = (i / 96) * Math.PI * 2;
        const v = ring === 0 ? [Math.cos(a), 0, Math.sin(a)] : ring === 1 ? [Math.cos(a), Math.sin(a), 0] : [0, Math.sin(a), Math.cos(a)];
        const [x, y] = turn(v.map((q) => q * 1.12));
        if (i) ctx.lineTo(cx + x * R, cy + y * R);
        else ctx.moveTo(cx + x * R, cy + y * R);
      }
      ctx.strokeStyle = 'rgba(226,170,80,0.22)';
      ctx.stroke();
    }
    const list = S.pts.map(turn).sort((a, b) => a[2] - b[2]);
    for (const [x, y, z] of list) {
      const near = (z + 1) / 2; // 0 at the back, 1 at the front
      const s = 4 + near * 11;
      const shade = Math.round(70 + near * 185);
      ctx.fillStyle = z > 0 ? `rgb(${shade}, ${Math.round(shade * 0.82)}, ${Math.round(shade * 0.55)})` : `rgba(226,170,80,${0.08 + near * 0.2})`;
      ctx.fillRect(cx + x * R - s / 2, cy + y * R - s / 2, s, s);
      if (z > 0) {
        ctx.strokeStyle = 'rgba(10,9,8,0.55)';
        ctx.strokeRect(cx + x * R - s / 2, cy + y * R - s / 2, s, s);
      }
    }
  });
  return <canvas ref={canvas} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}

/* ---------------------------------------------------------------------------------------------
   Words that rise out of a blur, one after another, when they first come into view.
   --------------------------------------------------------------------------------------------- */
export function BlurWords({ text, delay = 0, step = 80, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.dataset.in = '';
        io.disconnect();
      }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref} className={`blur-words ${className}`} aria-label={text}>
      {text.split(' ').map((word, i) => (
        <span key={i} aria-hidden="true" style={{ transitionDelay: `${delay + i * step}ms` }}>
          {word}
          {i < text.split(' ').length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------
   A paragraph whose words light up one by one as it scrolls through the screen.
   --------------------------------------------------------------------------------------------- */
export function ScrollLit({ text, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const words = [...el.children];
    if (reducedMotion()) {
      words.forEach((s) => s.classList.add('lit'));
      return undefined;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(p * words.length);
      words.forEach((s, i) => s.classList.toggle('lit', i < n));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [text]);
  return (
    <p ref={ref} className={`scroll-lit ${className}`}>
      {text.split(' ').map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </p>
  );
}

/* ---------------------------------------------------------------------------------------------
   An eye that watches the pointer and blinks now and then (the 404 page).
   --------------------------------------------------------------------------------------------- */
export function WatchingEye({ className = '' }) {
  const svg = useRef(null);
  const iris = useRef(null);
  const lid = useRef(null);
  useEffect(() => {
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const move = (e) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 400);
      tx = (dx / d) * 90 * k;
      ty = (dy / d) * 34 * k;
    };
    const tick = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      iris.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      raf = requestAnimationFrame(tick);
    };
    let blink = 0;
    const blinkSoon = () => {
      blink = setTimeout(() => {
        lid.current?.classList.add('eye-blink');
        setTimeout(() => lid.current?.classList.remove('eye-blink'), 260);
        blinkSoon();
      }, 2500 + Math.random() * 3500);
    };
    window.addEventListener('pointermove', move, { passive: true });
    if (!reducedMotion()) {
      raf = requestAnimationFrame(tick);
      blinkSoon();
    }
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
      clearTimeout(blink);
    };
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 600 260" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="eye-white" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#3a332b" />
          <stop offset="70%" stopColor="#17130f" />
          <stop offset="100%" stopColor="#0a0908" />
        </radialGradient>
        <radialGradient id="eye-iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff1c9" />
          <stop offset="35%" stopColor="#e2a84a" />
          <stop offset="80%" stopColor="#7a4d18" />
          <stop offset="100%" stopColor="#2a1a08" />
        </radialGradient>
        <clipPath id="eye-shape">
          <path d="M20 130 Q300 -40 580 130 Q300 300 20 130 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#eye-shape)">
        <rect width="600" height="260" fill="url(#eye-white)" />
        <g ref={iris}>
          <circle cx="300" cy="130" r="74" fill="url(#eye-iris)" />
          {Array.from({ length: 48 }, (_, i) => {
            const a = (i / 48) * Math.PI * 2;
            return <line key={i} x1={300 + Math.cos(a) * 30} y1={130 + Math.sin(a) * 30} x2={300 + Math.cos(a) * 72} y2={130 + Math.sin(a) * 72} stroke="rgba(40,24,6,0.35)" strokeWidth="1.2" />;
          })}
          <circle cx="300" cy="130" r="28" fill="#050403" />
          <circle cx="314" cy="116" r="8" fill="rgba(255,250,235,0.9)" />
          <circle cx="288" cy="146" r="3" fill="rgba(255,250,235,0.5)" />
        </g>
        <rect ref={lid} className="eye-lid" width="600" height="260" fill="#0a0908" />
      </g>
      <path d="M20 130 Q300 -40 580 130 Q300 300 20 130 Z" fill="none" stroke="rgba(226,170,80,0.7)" strokeWidth="2" />
    </svg>
  );
}

/* ---------------------------------------------------------------------------------------------
   The sun: the daytime twin of the black hole. A blazing yellow sun with flickering flares,
   circled by the same tilted disk of streaking gold particles, leaning toward the pointer.
   at = { x, y, r }: where to put it (fractions of the width and height; r is the sun's size as a
   fraction of the height). Drawn for light backgrounds.
   --------------------------------------------------------------------------------------------- */
const SUN_COLOURS = [
  [255, 236, 150], [255, 214, 90], [250, 188, 60], [240, 160, 40], [226, 132, 28], [205, 108, 22],
];
export function SunBurst({ at = { x: 0.5, y: 0.5, r: 0.2 }, count: wanted = 1600, className = '' }) {
  const canvas = useRef(null);
  const size = useCanvasSize(canvas);
  const pointer = usePointer();
  const world = useRef(null);
  if (!world.current) {
    const parts = [];
    for (let i = 0; i < wanted; i += 1) {
      const r = 1.45 + 3.0 * Math.random() ** 1.6;
      parts.push({
        r,
        a: Math.random() * Math.PI * 2,
        w: 0.8 / r ** 1.5,
        bin: Math.min(SUN_COLOURS.length - 1, Math.floor(((r - 1.45) / 3.0) * SUN_COLOURS.length + Math.random() * 1.4)),
        len: 0.6 + Math.random() * 1.6,
      });
    }
    const flares = Array.from({ length: 46 }, (_, i) => ({ a: (i / 46) * Math.PI * 2 + Math.random() * 0.1, sp: 0.6 + Math.random() * 1.6, ph: Math.random() * 6.28, l: 0.25 + Math.random() * 0.5 }));
    world.current = { parts, flares, time: 0 };
  }
  useFrames(canvas, (dt) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { w, h, dpr } = size.current;
    const W = world.current;
    const pt = pointer.current;
    pt.x += (pt.tx - pt.x) * 0.04;
    pt.y += (pt.ty - pt.y) * 0.04;
    W.time += dt * (reducedMotion() ? 0.05 : 1);
    const t = W.time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cx = w * at.x + pt.x * 10;
    const cy = h * at.y + pt.y * 6;
    const R = h * at.r;
    const tilt = 0.22 + pt.y * 0.05;
    const spin = -0.14 + pt.x * 0.06;
    const cosS = Math.cos(spin);
    const sinS = Math.sin(spin);
    for (const q of W.parts) q.a += q.w * dt * (reducedMotion() ? 0.05 : 1);
    const place = (r, a) => {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * tilt;
      return [cx + (x * cosS - y * sinS) * R, cy + (x * sinS + y * cosS) * R];
    };
    const pass = (pick, alpha) => {
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(0.9, Math.min(2.2, R / 70));
      for (let b = 0; b < SUN_COLOURS.length; b += 1) {
        const [r0, g0, b0] = SUN_COLOURS[b];
        ctx.strokeStyle = `rgba(${r0},${g0},${b0},${alpha})`;
        ctx.beginPath();
        for (const q of W.parts) {
          if (q.bin !== b || !pick(q)) continue;
          const [x1, y1] = place(q.r, q.a);
          const [x2, y2] = place(q.r, q.a - q.len * 0.03 * (2 / q.r));
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }
    };

    // a wide warm glow
    const glow = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 4.2);
    glow.addColorStop(0, 'rgba(255, 200, 80, 0.45)');
    glow.addColorStop(0.4, 'rgba(255, 210, 120, 0.14)');
    glow.addColorStop(1, 'rgba(255, 220, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - R * 4.2, cy - R * 4.2, R * 8.4, R * 8.4);

    // the far half of the disk
    pass((q) => Math.sin(q.a) < 0, 0.75);

    // flares licking out of the surface
    ctx.lineCap = 'round';
    for (const f of W.flares) {
      const a = f.a + t * 0.04;
      const l = R * (1.05 + f.l * (0.6 + 0.4 * Math.sin(t * f.sp + f.ph)));
      const g = ctx.createLinearGradient(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * l, cy + Math.sin(a) * l);
      g.addColorStop(0, 'rgba(255, 170, 40, 0.75)');
      g.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1.5, R / 26);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95);
      ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
      ctx.stroke();
    }

    // the sun itself, with a bright rim and drifting hot spots
    ctx.save();
    ctx.shadowColor = 'rgba(255, 160, 30, 0.9)';
    ctx.shadowBlur = R * 0.6;
    const disk = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.05, cx, cy, R);
    disk.addColorStop(0, '#fffdf2');
    disk.addColorStop(0.3, '#fff1a8');
    disk.addColorStop(0.72, '#ffc93c');
    disk.addColorStop(1, '#f39a1e');
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 7; i += 1) {
      const a = t * (0.12 + i * 0.02) + i * 0.9;
      const d = R * (0.25 + (i % 3) * 0.2);
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.9;
      const s = ctx.createRadialGradient(x, y, 0, x, y, R * 0.35);
      s.addColorStop(0, `rgba(255, 255, 240, ${0.35 + 0.15 * Math.sin(t * 2 + i)})`);
      s.addColorStop(1, 'rgba(255, 255, 240, 0)');
      ctx.fillStyle = s;
      ctx.fillRect(x - R * 0.35, y - R * 0.35, R * 0.7, R * 0.7);
    }
    ctx.restore();

    // the near half of the disk, in front of the sun
    pass((q) => Math.sin(q.a) >= 0, 0.9);
  });
  return <canvas ref={canvas} className={`block h-full w-full ${className}`} aria-hidden="true" />;
}

/* ---------------------------------------------------------------------------------------------
   Focus aura: the background of the focus timer card. Soft light drifting behind the timer,
   fine rings rippling out from the timer ring (once a second while it runs), dust orbiting it,
   and a faint sweep that follows the progress. Gold for focus, green for a break.
   centerRef: the timer ring, whose middle the rings come from.
   --------------------------------------------------------------------------------------------- */
const hexish = (css, fallback) => css || fallback;
export function FocusAura({ centerRef, running = false, rest = false, progress = 0, className = '' }) {
  const canvas = useRef(null);
  const size = useCanvasSize(canvas);
  const st = useRef(null);
  const live = useRef({ running, rest, progress });
  live.current = { running, rest, progress };
  if (!st.current) {
    st.current = {
      rings: [],
      next: 0,
      dust: Array.from({ length: 46 }, () => ({ r: 150 + Math.random() * 190, a: Math.random() * Math.PI * 2, v: (0.04 + Math.random() * 0.12) * (Math.random() < 0.5 ? 1 : -1), s: 0.8 + Math.random() * 1.8, ph: Math.random() * 6.28 })),
      blobs: Array.from({ length: 3 }, (_, i) => ({ ph: i * 2.1, sp: 0.05 + i * 0.02 })),
      lastSec: -1,
    };
  }
  useFrames(canvas, (dt, time) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { w, h, dpr } = size.current;
    const S = st.current;
    const L = live.current;
    const calm = reducedMotion();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const box = c.getBoundingClientRect();
    const ring = centerRef?.current?.getBoundingClientRect();
    const cx = ring ? ring.left + ring.width / 2 - box.left : w / 2;
    const cy = ring ? ring.top + ring.height / 2 - box.top : h * 0.4;
    const root = getComputedStyle(document.documentElement);
    const tone = L.rest ? hexish(root.getPropertyValue('--color-sage').trim(), '#7c9') : hexish(root.getPropertyValue('--color-brass').trim(), '#d9a443');
    const day = document.documentElement.dataset.mode === 'day';
    const mix = (a) => `color-mix(in oklab, ${tone} ${Math.round(a * 100)}%, transparent)`;

    // drifting light
    for (const [i, b] of S.blobs.entries()) {
      const x = cx + Math.cos(time * b.sp + b.ph) * w * 0.28;
      const y = cy + Math.sin(time * b.sp * 1.3 + b.ph) * h * 0.22;
      const r = Math.max(w, h) * (0.32 + i * 0.06);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, mix(day ? 0.16 : 0.12));
      g.addColorStop(1, mix(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // a ring every second while running, every 2.4 seconds while idle
    if (!calm) {
      const sec = Math.floor(Date.now() / 1000);
      if (L.running ? sec !== S.lastSec : time > S.next) {
        S.lastSec = sec;
        S.next = time + 2.4;
        S.rings.push({ r: 132, a: L.running ? 0.55 : 0.32 });
      }
    }
    ctx.lineWidth = 1;
    S.rings = S.rings.filter((q) => {
      q.r += dt * (L.running ? 90 : 55);
      q.a -= dt * (L.running ? 0.22 : 0.12);
      if (q.a <= 0) return false;
      ctx.strokeStyle = mix(q.a);
      ctx.beginPath();
      ctx.arc(cx, cy, q.r, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });

    // orbiting dust
    ctx.fillStyle = tone;
    for (const d of S.dust) {
      d.a += d.v * dt * (L.running ? 2.2 : 1) * (calm ? 0.1 : 1);
      ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.5 + d.ph));
      ctx.fillRect(cx + Math.cos(d.a) * d.r, cy + Math.sin(d.a) * d.r * 0.92, d.s, d.s);
    }
    ctx.globalAlpha = 1;

    // a faint sweep following the progress
    if (L.running && L.progress > 0) {
      const end = -Math.PI / 2 + L.progress * Math.PI * 2;
      const g = ctx.createConicGradient ? ctx.createConicGradient(end - 0.9, cx, cy) : null;
      if (g) {
        g.addColorStop(0, mix(0));
        g.addColorStop(0.143, mix(day ? 0.22 : 0.18));
        g.addColorStop(0.144, mix(0));
        g.addColorStop(1, mix(0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(w, h), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  return <canvas ref={canvas} className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${className}`} aria-hidden="true" />;
}

/* ---------------------------------------------------------------------------------------------
   Silk lines: a few fine gold lines flowing slowly like silk, for the background of a card.
   --------------------------------------------------------------------------------------------- */
export function SilkLines({ lines = 7, className = '' }) {
  const canvas = useRef(null);
  const size = useCanvasSize(canvas);
  useFrames(canvas, (dt, time) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const { w, h, dpr } = size.current;
    const t = reducedMotion() ? 0 : time;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const tone = getComputedStyle(document.documentElement).getPropertyValue('--color-brass').trim() || '#d9a443';
    const day = document.documentElement.dataset.mode === 'day';
    for (let i = 0; i < lines; i += 1) {
      const k = i / (lines - 1);
      ctx.strokeStyle = `color-mix(in oklab, ${tone} ${Math.round((day ? 30 : 24) * (0.4 + 0.6 * Math.sin(k * Math.PI)))}%, transparent)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = h * (0.15 + k * 0.75)
          + Math.sin(x / w * Math.PI * 2 + t * 0.35 + i * 0.6) * h * 0.06
          + Math.sin(x / w * Math.PI * 5 - t * 0.22 + i) * h * 0.025;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  return <canvas ref={canvas} className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${className}`} aria-hidden="true" />;
}
