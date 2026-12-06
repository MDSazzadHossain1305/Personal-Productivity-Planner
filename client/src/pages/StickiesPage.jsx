import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Board, NewMenu, SnMark, useStickies } from '../components/StickyNotes';

// /stickies: only the sticky notes, for use outside the website: in a small window of its own
// (the Pop out button opens it where a window on top of other apps is not possible), as a bookmark,
// or on a phone's home screen. Changes made in another window show up when this one is used again.
export default function StickiesPage() {
  const st = useStickies(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const { reload, idle } = st;

  useEffect(() => {
    document.title = 'Sticky notes - Kaajkormo';
    const refresh = () => idle() && reload();
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.title = 'Kaajkormo';
    };
  }, [reload, idle]);

  return (
    <div className="flex h-screen flex-col bg-[#1C1A18]" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-brass/40 bg-night px-3">
        <SnMark />
        <h1 className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-paper">
          Sticky notes{st.saving ? <span className="font-normal normal-case tracking-normal text-white/40"> · saving</span> : ''}
        </h1>
        <NewMenu st={st} open={menuOpen} setOpen={setMenuOpen} />
        <Link to="/" title="Open Kaajkormo" className="px-2 font-mono text-[11px] uppercase tracking-wider text-white/60 hover:text-brass">Kaajkormo</Link>
      </header>
      <main className="mx-auto w-full max-w-3xl min-h-0 flex-1 space-y-2 overflow-y-auto p-2" onPointerDown={() => menuOpen && setMenuOpen(false)}>
        <Board st={st} />
      </main>
    </div>
  );
}
