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
        <TimeHole progress={progress} speed={speed} at={{ x: 0.5, y: 0.5, r: 0.27 }} count={calm ? 1200 : 3600} />
      </div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_45%,rgba(0,0,0,0.35)_100%)]" aria-hidden="true" />

      {/* one large glass panel over the whole page; the black hole behind it fills the screen and shows through */}
      <div className="page-enter relative z-10 flex min-h-screen items-center justify-center p-3 md:p-8">
        <section className="auth-card grid w-full max-w-6xl overflow-hidden rounded-[32px] border border-paper/12 bg-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_50px_140px_-40px_rgba(0,0,0,0.7)] lg:min-h-[min(780px,90vh)] lg:grid-cols-[1.15fr_1fr]">
          <div className="relative flex flex-col justify-between gap-10 border-b border-paper/10 bg-transparent p-7 [text-shadow:0_2px_18px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.8)] md:p-12 lg:border-b-0 lg:border-r">
            <Link to="/welcome" aria-label="Kaajkormo home" className="inline-block self-start"><Logo animated /></Link>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-brass">Personal productivity planner</p>
              <h1 className="title-anim heading mt-4 text-64 md:text-96 lg:text-[7rem]">{title}</h1>
              <p className="mt-4 max-w-md text-muted">{subtitle}</p>
            </div>
            <ul className="hidden grid-cols-2 gap-x-6 gap-y-3 font-mono text-[12px] text-paper/85 sm:grid">
              {['Tasks, calendar and notes', 'Focus timer with music', 'Goals and habits', 'Reminders and analytics'].map((f) => (
                <li key={f} className="flex items-center gap-2.5"><span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />{f}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-center bg-black/30 p-7 backdrop-blur-[6px] md:p-12">
            {children}
            <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.35em] text-muted/80">Type to speed up time</p>
          </div>
        </section>
      </div>
    </div>
  );
}
