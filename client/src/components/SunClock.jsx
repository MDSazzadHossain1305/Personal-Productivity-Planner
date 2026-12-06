// The Sun Clock: an analog clock (hour, minute and a smooth second hand) inside a 24-hour ring,
// with a glowing sun orbiting the ring at the real time of day, noon at the top and midnight at the
// bottom, its rays slowly turning. The half of the ring from 6:00 to 18:00 is lit gold for daytime.
import { useEffect, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

export default function SunClock({ size = 240, className = '', showTime = true }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const day = h + m / 60 + s / 3600;
  const sunAngle = (day / 24) * 360 + 180; // 0:00 at the bottom, 12:00 at the top
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = (m + s / 60) * 6;
  const secAngle = s * 6;
  const C = 120; // centre of the 240 box
  const ring = 104;
  // the daytime half of the ring: from 6:00 (left) over the top to 18:00 (right)
  const arc = `M ${C - ring} ${C} A ${ring} ${ring} 0 0 1 ${C + ring} ${C}`;
  return (
    <div className={`sun-clock ${className}`} style={{ width: size }} role="img" aria-label={`Sun clock, ${pad(h)}:${pad(m)}`}>
      <svg viewBox="0 0 240 240" width={size} height={size} className="block overflow-visible">
        <defs>
          <radialGradient id="sc-face" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f3ede1" />
          </radialGradient>
          <radialGradient id="sc-sun" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fff7dc" />
            <stop offset="45%" stopColor="#ffcf5a" />
            <stop offset="100%" stopColor="#e88a1a" />
          </radialGradient>
          <linearGradient id="sc-day" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f0a33a" />
            <stop offset="50%" stopColor="#ffd56a" />
            <stop offset="100%" stopColor="#f0a33a" />
          </linearGradient>
        </defs>
        {/* the 24-hour ring: night below, day lit above */}
        <circle cx={C} cy={C} r={ring} fill="none" stroke="rgba(40,32,20,0.12)" strokeWidth="10" />
        <path d={arc} fill="none" stroke="url(#sc-day)" strokeWidth="10" strokeLinecap="round" opacity="0.85" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = ((i / 24) * 360 + 180) * (Math.PI / 180);
          const major = i % 6 === 0;
          const r1 = ring + 9;
          const r2 = ring + (major ? 15 : 12);
          return (
            <line key={i} x1={C + Math.sin(a) * r1} y1={C - Math.cos(a) * r1} x2={C + Math.sin(a) * r2} y2={C - Math.cos(a) * r2}
              stroke={major ? 'rgba(40,32,20,0.55)' : 'rgba(40,32,20,0.25)'} strokeWidth={major ? 1.6 : 1} />
          );
        })}
        {[['12', 0, -1], ['18', 1, 0], ['00', 0, 1], ['06', -1, 0]].map(([t, x, y]) => (
          <text key={t} x={C + x * (ring + 27)} y={C + y * (ring + 27) + 4} textAnchor="middle" className="sc-label">{t}</text>
        ))}

        {/* the clock face */}
        <circle cx={C} cy={C} r="78" fill="url(#sc-face)" stroke="rgba(40,32,20,0.14)" />
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i * 6 * Math.PI) / 180;
          const hr = i % 5 === 0;
          return (
            <line key={i} x1={C + Math.sin(a) * (hr ? 64 : 69)} y1={C - Math.cos(a) * (hr ? 64 : 69)} x2={C + Math.sin(a) * 73} y2={C - Math.cos(a) * 73}
              stroke={hr ? 'rgba(30,24,14,0.7)' : 'rgba(30,24,14,0.25)'} strokeWidth={hr ? 2 : 0.8} strokeLinecap="round" />
          );
        })}
        {/* hands */}
        <g className="sc-hand" style={{ transform: `rotate(${hourAngle}deg)` }}>
          <line x1={C} y1={C + 8} x2={C} y2={C - 38} stroke="#1e1810" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g className="sc-hand" style={{ transform: `rotate(${minAngle}deg)` }}>
          <line x1={C} y1={C + 10} x2={C} y2={C - 58} stroke="#1e1810" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="sc-hand sc-sec" style={{ transform: `rotate(${secAngle}deg)` }}>
          <line x1={C} y1={C + 14} x2={C} y2={C - 66} stroke="#d98a1c" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx={C} cy={C - 66} r="2.6" fill="#d98a1c" />
        </g>
        <circle cx={C} cy={C} r="4.5" fill="#d98a1c" stroke="#fff" strokeWidth="1.5" />

        {/* the sun, orbiting the ring at the time of day, its rays turning */}
        <g style={{ transform: `rotate(${sunAngle}deg)`, transformOrigin: `${C}px ${C}px`, transition: 'transform 1s linear' }}>
          <g transform={`translate(${C} ${C - ring})`}>
            <circle r="26" fill="rgba(255,190,70,0.25)" className="sc-glow" />
            <g className="sc-rays">
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} d="M -2.4 -14 L 0 -23 L 2.4 -14 Z" fill="#ffb53a" transform={`rotate(${i * 30})`} />
              ))}
            </g>
            <circle r="11" fill="url(#sc-sun)" />
          </g>
        </g>
      </svg>
      {showTime && <p className="sc-time">{pad(h)}:{pad(m)}<span>:{pad(s)}</span></p>}
    </div>
  );
}
