// Bangla name, written as codes so it survives copy and paste: kaajkormo
export const BANGLA_NAME = 'কাজকর্ম';

// The Kaajkormo mark: one K whose lower leg is a gold tick, drawn as a single gesture
// (plan it, then tick it off), on a dark tile with a fine gold ring, like an app icon.
// The same drawing is used for the browser icon, the phone icons and the link preview picture.
export function Mark({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="11" fill="#121110" />
      <rect x="3.5" y="3.5" width="41" height="41" rx="8.5" stroke="var(--color-brass)" strokeOpacity="0.55" strokeWidth="0.8" />
      <path d="M17 12v24M17 27L30 13" stroke="var(--color-paper)" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M18.5 27.5L24.5 35L38 12.5" stroke="var(--color-brass)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// the logo: the tile at the height of the two text lines, the name in spaced capitals,
// and the Bangla name in gold with "personal planner" beside it
const SIZES = {
  sm: { mark: 'h-[38px] w-[38px]', gap: 'gap-3', name: 'text-[15px]', sub: 'mt-1.5 text-[9px]', bn: 'text-[11px]' },
  md: { mark: 'h-[52px] w-[52px]', gap: 'gap-4', name: 'text-[22px]', sub: 'mt-2 text-[10px]', bn: 'text-[13px]' },
  lg: { mark: 'h-[76px] w-[76px]', gap: 'gap-5', name: 'text-[32px]', sub: 'mt-3 text-xs', bn: 'text-base' },
};

export default function Logo({ size = 'md' }) {
  const s = SIZES[size] || SIZES.md;
  return (
    <div className={`flex items-center text-paper ${s.gap}`}>
      <Mark className={s.mark} />
      <div className="leading-none">
        <p className={`font-mono font-semibold uppercase tracking-[0.42em] text-paper ${s.name}`}>Kaajkormo</p>
        <p className={`flex items-baseline gap-2.5 font-mono uppercase tracking-[0.32em] text-muted ${s.sub}`}>
          <span className={`normal-case tracking-normal text-brass ${s.bn}`}>{BANGLA_NAME}</span>
          Personal planner
        </p>
      </div>
    </div>
  );
}
