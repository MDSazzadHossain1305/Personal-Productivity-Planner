import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import Cursor from './Cursor';
import { TimeHole } from './Cosmos';
import { usePublicLook } from '../lib/look';

// Log in and Register: the gold black hole fills the whole page behind a glass sign-in box.
// It is alive: it leans toward the pointer, time spins faster while you type, focusing a field
// draws the camera a little closer, and pressing the button pulls you in toward the horizon.
export default function AuthLayout({ title, subtitle, children }) {
  usePublicLook();
  const progress = useRef(0);
  const speed = useRef(1);
  const target = useRef({ speed: 1, dive: 0 });
  const calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    let raf = 0;
    const ease = () => {
      const t = target.current;
      t.speed = 1 + (t.speed - 1) * 0.985; // the burst from typing fades away
      speed.current += (t.speed - speed.current) * 0.08;
      progress.current += (t.dive - progress.current) * 0.05;
      raf = requestAnimationFrame(ease);
    };
    raf = requestAnimationFrame(ease);
    return () => cancelAnimationFrame(raf);
  }, []);

  const typed = () => {
    target.current.speed = Math.min(7, target.current.speed + 0.9);
  };
  const focus = (e) => {
    if (e.target.matches('input, textarea')) target.current.dive = Math.max(target.current.dive, 0.07);
  };
  const blur = () => {
    target.current.dive = 0;
  };
  const submit = () => {
    target.current.dive = 0.42;
    target.current.speed = 9;
    setTimeout(() => {
      target.current.dive = 0; // still here (for example, a wrong password): float back out
    }, 2600);
  };

  return (
    <div className="auth-page relative min-h-screen overflow-hidden" onInputCapture={typed} onFocusCapture={focus} onBlurCapture={blur} onSubmitCapture={submit}>
      <Cursor />
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <TimeHole progress={progress} speed={speed} at={{ x: 0.5, y: 0.5, r: 0.2 }} count={calm ? 900 : 2600} />
      </div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.55)_100%)]" aria-hidden="true" />

      <div className="page-enter relative z-10 mx-auto flex min-h-screen w-full max-w-[460px] flex-col justify-center px-5 py-10">
        <Link to="/welcome" aria-label="Kaajkormo home" className="mx-auto mb-6 inline-block"><Logo animated /></Link>
        <section className="auth-card rounded-[28px] border border-paper/12 bg-black/50 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_40px_120px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl md:p-8">
          <h1 className="title-anim heading text-48 md:text-64">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
        <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[0.35em] text-muted/80">Type to speed up time</p>
      </div>
    </div>
  );
}
