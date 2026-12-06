// A custom cursor: a small dot and a ring that trails it. Over links and buttons the ring opens
// up, on a press it squeezes, and over a text field it steps aside. Main buttons are "magnetic":
// they lean a few pixels toward the pointer. Only for a mouse or trackpad, never on touch screens,
// and not when the device asks for reduced motion.
// hideNative: hide the system arrow too (the landing page); in the planner the arrow stays.
import { useEffect, useRef } from 'react';

const HOVER = 'a, button, [role="button"], select, summary, label[for], input[type="checkbox"], input[type="range"], .card, .panel';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';
const MAGNET = '.btn-primary, .btn-ghost, .magnetic';

export default function Cursor({ hideNative = false }) {
  const dot = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || calm) return undefined;
    const root = document.documentElement;
    root.classList.add('has-cursor');
    if (hideNative) root.classList.add('cursor-none');

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let magnet = null;

    const setMagnet = (el, e) => {
      if (magnet && magnet !== el) {
        magnet.style.translate = '';
        magnet = null;
      }
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 7).toFixed(1)}px`;
      magnet = el;
    };

    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      dot.current?.classList.add('on');
      ring.current?.classList.add('on');
      const t = e.target instanceof Element ? e.target : null;
      const text = t?.closest(TEXT);
      const hover = !text && t?.closest(HOVER);
      ring.current?.classList.toggle('hover', Boolean(hover));
      ring.current?.classList.toggle('text', Boolean(text));
      dot.current?.classList.toggle('text', Boolean(text));
      setMagnet(t?.closest(MAGNET), e);
    };
    const down = () => ring.current?.classList.add('down');
    const up = () => ring.current?.classList.remove('down');
    const leave = () => {
      dot.current?.classList.remove('on');
      ring.current?.classList.remove('on');
      setMagnet(null);
    };
    const tick = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
      if (magnet) magnet.style.translate = '';
      root.classList.remove('has-cursor', 'cursor-none');
    };
  }, [hideNative]);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true" />
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
