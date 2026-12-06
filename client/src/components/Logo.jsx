// Bangla name, written as codes so it survives copy and paste: kaajkormo
export const BANGLA_NAME = 'কাজকর্ম';

// The Kaajkormo mark: a K that is also a clock. Its upright is the 12-to-6 line and its two
// arms are the hands, the long one in gold: your day, planned hour by hour. It sits on a dark
// tile like an app icon; the same drawing is the browser icon, the phone icons and the link
// preview picture. Its gold follows the accent colour picked in Settings (gold by default),
// so a user who picks blue gets a blue ring, hand and Bangla name. With `animated`, the hands sweep from twelve into place once, on arrival.
export function Mark({ className = 'h-12 w-12', animated = false }) {
  const hand = animated ? 'k-hand' : undefined;
  return (
    <svg viewBox="0 0 48 48" fill="none" className={`kk-mark shrink-0 ${className}`} aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="11" fill="var(--mark-tile, #121110)" stroke="var(--mark-edge, transparent)" strokeWidth="1" />
      <circle cx="24" cy="24" r="17.6" stroke="var(--color-brass)" strokeOpacity="0.7" strokeWidth="0.9" />
      <path d="M39.6 24h-3M8.4 24h3" stroke="var(--color-brass)" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M31.8 10.49l-.85 1.47M37.51 16.2l-1.47.85M37.51 31.8l-1.47-.85M31.8 37.51l-.85-1.47M16.2 37.51l.85-1.47M10.49 31.8l1.47-.85M10.49 16.2l1.47.85M16.2 10.49l.85 1.47"
        stroke="var(--color-brass)" strokeOpacity="0.6" strokeWidth="0.8" strokeLinecap="round"
      />
      <path d="M24 10.8v26.4" stroke="var(--mark-k, var(--color-paper))" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M24 24l8.8-9.8" stroke="var(--mark-k, var(--color-paper))" strokeWidth="4.2" strokeLinecap="round" className={hand} style={{ '--k-from': '-42deg' }} />
      <path d="M24 24l11.2 9.4" stroke="var(--color-brass)" strokeWidth="3.4" strokeLinecap="round" className={hand} style={{ '--k-from': '-130deg' }} />
      <circle cx="24" cy="24" r="2.5" fill="var(--mark-tile, #121110)" stroke="var(--color-brass)" strokeWidth="1.4" />
    </svg>
  );
}

// the logo: the clock tile at the height of the two text lines, the name in spaced capitals,
// and the Bangla name in gold with "personal planner" beside it
const SIZES = {
  // menu: the larger logo for the side and top menus, name and Bangla name only (fits 240px)
  menu: { mark: 'h-[46px] w-[46px]', gap: 'gap-3.5', name: 'text-[16px] tracking-[0.3em]', sub: 'mt-2', bn: 'text-[13px]', short: true },
  sm: { mark: 'h-[38px] w-[38px]', gap: 'gap-3', name: 'text-[15px]', sub: 'mt-1.5 gap-2 text-[8px] tracking-[0.2em]', bn: 'text-[10.5px]' },
  md: { mark: 'h-[52px] w-[52px]', gap: 'gap-4', name: 'text-[22px]', sub: 'mt-2 gap-2.5 text-[10px] tracking-[0.32em]', bn: 'text-[13px]' },
  lg: { mark: 'h-[76px] w-[76px]', gap: 'gap-5', name: 'text-[32px]', sub: 'mt-3 gap-2.5 text-xs tracking-[0.32em]', bn: 'text-base' },
};

export default function Logo({ size = 'md', animated = false }) {
  const s = SIZES[size] || SIZES.md;
  return (
    <div className={`flex items-center text-paper ${s.gap}`}>
      <Mark className={s.mark} animated={animated} />
      <div className="leading-none">
        <p className={`whitespace-nowrap font-mono font-semibold uppercase text-paper ${s.name.includes('tracking') ? '' : 'tracking-[0.42em]'} ${s.name}`}>Kaajkormo</p>
        <p className={`flex items-baseline whitespace-nowrap font-mono uppercase text-muted ${s.sub}`}>
          <span className={`normal-case tracking-normal text-brass ${s.bn}`}>{BANGLA_NAME}</span>
          {!s.short && 'Personal planner'}
        </p>
      </div>
    </div>
  );
}
