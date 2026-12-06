// The Sun Clock: the clock face is the live sun itself (SunBurst: a blazing disk with flickering
// flares, circled by a tilted disk of streaking gold particles). Around it, a ring of minute marks
// and the hours 12, 3, 6 and 9; over it, the hour and minute hands in dark bronze and a smooth
// sweeping second hand.
import { useEffect, useState } from 'react';
import { SunBurst } from './Cosmos';

const pad = (n) => String(n).padStart(2, '0');

export default function SunClock({ size = 240, className = '', showTime = true, particles = 700 }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = (m + s / 60) * 6;
  const secAngle = s * 6;
  const C = 120;
  const spread = 2.4; // the sun's canvas is this much wider than the clock, so its disk can swirl out
  return (
    <div className={`sun-clock ${className}`} style={{ width: size }} role="img" aria-label={`Sun clock, ${pad(h)}:${pad(m)}`}>
      <div className="relative" style={{ width: size, height: size }}>
        {/* the live sun is the clock face */}
        <div className="sc-sun pointer-events-none absolute" style={{ width: size * spread, height: size * spread, left: -size * (spread - 1) / 2, top: -size * (spread - 1) / 2 }}>
          <SunBurst at={{ x: 0.5, y: 0.5, r: 0.34 / spread }} count={particles} />
        </div>
        <svg viewBox="0 0 240 240" width={size} height={size} className="relative block overflow-visible">
          {/* minute marks and hours, just outside the sun */}
          {Array.from({ length: 60 }, (_, i) => {
            const a = (i * 6 * Math.PI) / 180;
            const hr = i % 5 === 0;
            const r1 = hr ? 100 : 104;
            return (
              <line key={i} x1={C + Math.sin(a) * r1} y1={C - Math.cos(a) * r1} x2={C + Math.sin(a) * 110} y2={C - Math.cos(a) * 110}
                stroke={hr ? 'rgba(80,46,8,0.75)' : 'rgba(80,46,8,0.3)'} strokeWidth={hr ? 2.2 : 1} strokeLinecap="round" />
            );
          })}
          {[['12', 0, -1], ['3', 1, 0], ['6', 0, 1], ['9', -1, 0]].map(([t, x, y]) => (
            <text key={t} x={C + x * 124} y={C + y * 124 + 4} textAnchor="middle" className="sc-label">{t}</text>
          ))}
          {/* hands, outlined in light so they read on the bright sun */}
          <g className="sc-hand" style={{ transform: `rotate(${hourAngle}deg)` }}>
            <line x1={C} y1={C + 10} x2={C} y2={C - 46} stroke="rgba(255,250,235,0.9)" strokeWidth="9" strokeLinecap="round" />
            <line x1={C} y1={C + 10} x2={C} y2={C - 46} stroke="#3a2306" strokeWidth="5.5" strokeLinecap="round" />
          </g>
          <g className="sc-hand" style={{ transform: `rotate(${minAngle}deg)` }}>
            <line x1={C} y1={C + 12} x2={C} y2={C - 70} stroke="rgba(255,250,235,0.9)" strokeWidth="6.5" strokeLinecap="round" />
            <line x1={C} y1={C + 12} x2={C} y2={C - 70} stroke="#3a2306" strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <g className="sc-hand sc-sec" style={{ transform: `rotate(${secAngle}deg)` }}>
            <line x1={C} y1={C + 16} x2={C} y2={C - 82} stroke="#b4410c" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx={C} cy={C - 82} r="3" fill="#b4410c" />
          </g>
          <circle cx={C} cy={C} r="5.5" fill="#3a2306" stroke="#fff6dc" strokeWidth="2" />
        </svg>
      </div>
      {showTime && <p className="sc-time">{pad(h)}:{pad(m)}<span>:{pad(s)}</span></p>}
    </div>
  );
}
