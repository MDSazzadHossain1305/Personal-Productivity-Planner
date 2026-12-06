// Small, useful things for the public pages: a rotating productivity tip, and today's date with
// the time ticking. They replace descriptive filler with something you can act on.
import { useEffect, useState } from 'react';

export const TIPS = [
  'Plan tomorrow tonight: pick your top three tasks before you sleep.',
  'Do the hardest task first, while your focus is fresh.',
  'Work in 25-minute focus blocks, then rest for 5.',
  'Break a big goal into milestones you can finish this week.',
  'If it takes under two minutes, do it now.',
  'Group small errands together and clear them in one go.',
  'Put every deadline in the calendar the moment you hear it.',
  'Keep a habit streak going: never miss twice in a row.',
  'Review your week on Friday and move what is left.',
  'Turn off notifications during a focus session.',
];

// one tip at a time, changing every few seconds with a soft blur
export function TipTicker({ className = '', every = 5000 }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * TIPS.length));
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const id = setInterval(() => {
      setShown(false);
      setTimeout(() => {
        setI((n) => (n + 1) % TIPS.length);
        setShown(true);
      }, 450);
    }, every);
    return () => clearInterval(id);
  }, [every]);
  return (
    <p className={`tip-ticker ${className}`} aria-live="polite">
      <span className="tip-label">Tip</span>
      <span className={`tip-text ${shown ? 'in' : ''}`}>{TIPS[i]}</span>
    </p>
  );
}

// today's date, and the time ticking
export function LiveToday({ className = '' }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className={`flex items-baseline gap-4 ${className}`}>
      <span className="font-grunge text-48 leading-none tabular-nums text-paper">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
      <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
    </div>
  );
}
