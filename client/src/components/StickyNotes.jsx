import { useCallback, useEffect, useRef, useState } from 'react';
import api, { getError } from '../api/axios';

// Sticky notes, like Stickies on a Mac: a small window of coloured notes that floats over every page.
// - A tab on the edge of the screen opens it. Drag the tab up or down, or across to the other edge.
// - While it is open it stays on screen, on every page and after a reload, until it is hidden.
// - Drag the window by its title bar. Its buttons add a note, fold the window to its title bar, make it wider, or hide it.
// - Each note is text or a to-do list, has a colour, and can be deleted. Notes are saved as you type.
// Where the tab and window are, and whether the window is open, is kept in this browser.

const COLORS = {
  yellow: { bg: '#F6D65B', edge: '#E4BE2F' },
  orange: { bg: '#F7B06A', edge: '#E69445' },
  green: { bg: '#B5DC82', edge: '#93C55A' },
  blue: { bg: '#9ACDF7', edge: '#6FB2EC' },
  pink: { bg: '#F5AECB', edge: '#E888B0' },
  purple: { bg: '#CDB2F2', edge: '#AE8CE6' },
};
const COLOR_NAMES = Object.keys(COLORS);
const INK = '#221D10';
// the computer's own font, as Stickies on a Mac (and the same idea on Windows and phones)
const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const KEY = 'kaajkormo.stickies';
const NARROW = 320;
const WIDE = 460;
const TAB_H = 64;

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const store = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode: positions are simply not remembered */
  }
};
const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

// pointer dragging that tells a click from a drag (moved more than 4 pixels)
function dragger(onMove, onEnd) {
  return (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return;
      moved = true;
      onMove(ev, start);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      onEnd(ev, moved);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
}

function Svg({ d, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const ICON = {
  palette: 'M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1.4 3.4A1.6 1.6 0 0 1 12 21zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  text: 'M4 6h16M4 12h16M4 18h10',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  sticky: 'M5 3h14a1 1 0 0 1 1 1v10l-6 6H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 20v-5a1 1 0 0 1 1-1h5',
  plus: 'M12 5v14M5 12h14',
  fold: 'M6 15l6-6 6 6',
  unfold: 'M6 9l6 6 6-6',
  wider: 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4',
  narrower: 'M3 12h7M21 12h-7M7 8l4 4-4 4M17 8l-4 4 4 4',
  hide: 'M6 6l12 12M18 6 6 18',
};

// the Sticky notes mark: S and N on a small note with a folded corner, in the accent colour
function SnMark({ className = 'h-6 w-6' }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center border border-brass/70 ${className}`} aria-hidden="true">
      <span className="font-mono text-[9px] font-semibold leading-none tracking-[0.08em] text-brass">SN</span>
      <span className="absolute -right-px -top-px h-2 w-2 bg-brass" style={{ clipPath: 'polygon(0 0, 100% 100%, 100% 0)' }} />
    </span>
  );
}

// ---------- one note ----------
function Sticky({ note, onChange, onDelete }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const c = COLORS[note.color] || COLORS.yellow;
  const itemRefs = useRef([]);
  const focusItem = useRef(null);

  useEffect(() => {
    if (focusItem.current !== null) {
      itemRefs.current[focusItem.current]?.focus();
      focusItem.current = null;
    }
  });

  const setItems = (items) => onChange({ items });
  const items = note.items || [];

  const onItemKey = (e, i) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (items.length >= 50) return;
      const next = [...items];
      next.splice(i + 1, 0, { text: '', done: false });
      focusItem.current = i + 1;
      setItems(next);
    } else if (e.key === 'Backspace' && items[i].text === '' && items.length > 1) {
      e.preventDefault();
      focusItem.current = Math.max(0, i - 1);
      setItems(items.filter((_, j) => j !== i));
    }
  };

  const toggleKind = () => {
    if (note.kind === 'text') {
      const lines = note.text.split('\n').map((t) => t.trim()).filter(Boolean);
      onChange({ kind: 'list', items: (lines.length ? lines : ['']).slice(0, 50).map((t) => ({ text: t, done: false })) });
    } else {
      onChange({ kind: 'text', text: items.map((i) => i.text).filter(Boolean).join('\n') });
    }
  };

  return (
    <article className="relative flex rounded-[10px] shadow-[0_1px_0_rgba(0,0,0,0.15)]" style={{ background: c.bg, color: INK }}>
      <div className="min-w-0 flex-1 py-3 pl-3.5 pr-1">
        {note.kind === 'list' ? (
          <ul className="space-y-1">
            {items.map((it, i) => (
              <li key={i} className="flex items-start gap-2">
                <button type="button" onClick={() => setItems(items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
                  aria-label={it.done ? 'Mark as not done' : 'Mark as done'} aria-pressed={it.done}
                  className="mt-[3px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-2"
                  style={{ borderColor: INK, background: it.done ? INK : 'transparent' }}>
                  {it.done && <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true"><path d="M2.5 6.5l2.2 2.2L9.5 3.5" fill="none" stroke={c.bg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </button>
                <input ref={(el) => (itemRefs.current[i] = el)} value={it.text} maxLength={300} placeholder="To do"
                  onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                  onKeyDown={(e) => onItemKey(e, i)}
                  className={`min-w-0 flex-1 border-b bg-transparent text-[15px] leading-6 outline-none placeholder:text-black/35 ${it.done ? 'line-through opacity-55' : ''}`}
                  style={{ borderColor: 'rgba(0,0,0,0.12)' }} />
              </li>
            ))}
            <li>
              <button type="button" disabled={items.length >= 50} onClick={() => { focusItem.current = items.length; setItems([...items, { text: '', done: false }]); }}
                className="mt-1 text-xs font-semibold opacity-60 hover:opacity-100 disabled:opacity-30">+ Add item</button>
            </li>
          </ul>
        ) : (
          <textarea value={note.text} maxLength={5000} placeholder="Write something..."
            onChange={(e) => onChange({ text: e.target.value })}
            className="block min-h-[96px] w-full resize-y bg-transparent text-[15px] leading-6 outline-none placeholder:text-black/35"
            style={{ fieldSizing: 'content', maxHeight: 360 }} />
        )}
      </div>

      {/* the tools down the right side, as on a Mac sticky */}
      <div className="flex shrink-0 flex-col items-center gap-1 py-2.5 pr-2">
        <button type="button" title="Colour" aria-label="Change colour" onClick={() => setPaletteOpen((v) => !v)} className="rounded p-1 opacity-70 hover:bg-black/10 hover:opacity-100"><Svg d={ICON.palette} /></button>
        <button type="button" title={note.kind === 'list' ? 'Turn into text' : 'Turn into a to-do list'} aria-label={note.kind === 'list' ? 'Turn into text' : 'Turn into a to-do list'} onClick={toggleKind} className="rounded p-1 opacity-70 hover:bg-black/10 hover:opacity-100"><Svg d={note.kind === 'list' ? ICON.text : ICON.list} /></button>
        <button type="button" title="Delete note" aria-label="Delete note" onClick={() => setConfirming(true)} className="rounded p-1 opacity-70 hover:bg-black/10 hover:opacity-100"><Svg d={ICON.trash} /></button>
      </div>

      {paletteOpen && (
        <div className="absolute right-10 top-2 z-10 flex gap-1.5 rounded-lg bg-white/95 p-2 shadow-lg" role="menu">
          {COLOR_NAMES.map((name) => (
            <button key={name} type="button" title={name} aria-label={`Make it ${name}`} role="menuitem"
              onClick={() => { onChange({ color: name }); setPaletteOpen(false); }}
              className="h-6 w-6 rounded-full border-2" style={{ background: COLORS[name].bg, borderColor: name === note.color ? INK : COLORS[name].edge }} />
          ))}
        </div>
      )}

      {confirming && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[10px] bg-black/70 p-3 text-center text-sm text-white">
          <p>Delete this note?</p>
          <div className="flex gap-2">
            <button type="button" onClick={onDelete} className="rounded-md bg-[#E5534B] px-3 py-1 font-semibold">Delete</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-md bg-white/20 px-3 py-1">Keep</button>
          </div>
        </div>
      )}
    </article>
  );
}

// ---------- the window and the edge tab ----------
export default function StickyNotes() {
  const [ui, setUi] = useState(() => ({ open: false, folded: false, wide: false, side: 'right', tabY: 0.45, x: null, y: 96, ...load() }));
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  const timers = useRef({});
  const pending = useRef({});

  useEffect(() => store({ ...ui, dragging: false }), [ui]);
  useEffect(() => {
    const onResize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // load the notes the first time the window is opened
  useEffect(() => {
    if (!ui.open || notes) return;
    api.get('/stickies').then((res) => setNotes(res.data.stickies)).catch((err) => setError(getError(err)));
  }, [ui.open, notes]);

  // save changes a moment after typing stops, one request per note
  const flush = useCallback((id) => {
    const body = pending.current[id];
    delete pending.current[id];
    if (!body) return;
    setSaving(true);
    api.patch(`/stickies/${id}`, body)
      .catch((err) => setError(getError(err)))
      .finally(() => setSaving(Object.keys(pending.current).length > 0));
  }, []);
  // save anything waiting when the page is left
  useEffect(() => () => Object.keys(pending.current).forEach(flush), [flush]);

  const change = (id, patch) => {
    setNotes((list) => list.map((n) => (n.id === id ? { ...n, ...patch } : n)));
    pending.current[id] = { ...pending.current[id], ...patch };
    clearTimeout(timers.current[id]);
    // colour and kind are saved straight away, typing after a short pause
    const typing = 'text' in patch || 'items' in patch;
    timers.current[id] = setTimeout(() => flush(id), typing ? 600 : 0);
    setSaving(true);
  };

  const add = async (kind) => {
    setMenuOpen(false);
    setError('');
    try {
      const color = COLOR_NAMES[(notes?.length || 0) % COLOR_NAMES.length];
      const res = await api.post('/stickies', { kind, color });
      setNotes((list) => [...(list || []), res.data.sticky]);
      setUi((u) => ({ ...u, folded: false }));
    } catch (err) {
      setError(getError(err));
    }
  };

  const remove = async (id) => {
    clearTimeout(timers.current[id]);
    delete pending.current[id];
    const before = notes;
    setNotes((list) => list.filter((n) => n.id !== id));
    try {
      await api.delete(`/stickies/${id}`);
    } catch (err) {
      setNotes(before);
      setError(getError(err));
    }
  };

  // ---- positions ----
  const phone = view.w < 640;
  const width = phone ? view.w - 16 : ui.wide ? WIDE : NARROW;
  const left = phone ? 8 : clamp(ui.x ?? (ui.side === 'left' ? 56 : view.w - width - 56), 8, view.w - width - 8);
  const top = clamp(ui.y, 8, view.h - 52);
  const tabTop = clamp(ui.tabY * view.h - TAB_H / 2, 8, view.h - TAB_H - 8);

  // moving the tab never moves the window: the window keeps the place it has now
  const dragTab = dragger(
    (ev) => setUi((u) => ({ ...u, x: u.x ?? left, tabY: clamp(ev.clientY / window.innerHeight, 0, 1), side: ev.clientX < window.innerWidth / 2 ? 'left' : 'right', dragging: true })),
    (ev, moved) => setUi((u) => ({ ...u, dragging: false, ...(moved ? {} : { open: !u.open, folded: false }) }))
  );
  const winStart = useRef(null);
  const dragWindow = (e) => {
    if (phone || e.target.closest('button')) return;
    winStart.current = { left, top };
    moveWindow(e);
  };
  const moveWindow = dragger(
    (ev, start) => setUi((u) => ({ ...u, x: winStart.current.left + ev.clientX - start.x, y: winStart.current.top + ev.clientY - start.y })),
    () => {}
  );

  const count = notes?.length;
  const onLeft = ui.side === 'left';

  return (
    <>
      {/* the tab on the edge of the screen (on a phone the open window covers the width, so the tab waits until it is hidden) */}
      {!(phone && ui.open) && (
        <button type="button" onPointerDown={dragTab}
          aria-label={ui.open ? 'Hide sticky notes' : 'Open sticky notes'} aria-expanded={ui.open}
          className={`group fixed z-[46] flex w-9 touch-none select-none flex-col items-center justify-center gap-1 border border-black/20 shadow-lg ${ui.dragging ? 'cursor-grabbing' : 'cursor-grab'} ${onLeft ? 'left-0 rounded-r-xl border-l-0' : 'right-0 rounded-l-xl border-r-0'}`}
          style={{ top: tabTop, height: TAB_H, background: COLORS.yellow.bg, color: INK }}>
          <Svg d={ICON.sticky} className="h-5 w-5" />
          <span className="flex gap-[3px]" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="h-[3px] w-[3px] rounded-full bg-black/40" />)}</span>
          {/* the name, shown when the tab is pointed at */}
          {!ui.dragging && (
            <span aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap border border-brass/60 bg-night px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-paper opacity-0 transition-all duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${onLeft ? 'left-full ml-2 -translate-x-1 group-hover:translate-x-0' : 'right-full mr-2 translate-x-1 group-hover:translate-x-0'}`}>
              Sticky notes
            </span>
          )}
        </button>
      )}

      {ui.open && (
        <section role="dialog" aria-label="Sticky notes"
          className="fixed z-[45] flex flex-col overflow-hidden border border-brass/50 bg-[#1C1A18] shadow-[0_18px_50px_rgba(0,0,0,0.7)]"
          style={{ left, top, width, maxHeight: view.h - top - 8, fontFamily: SYSTEM_FONT }}>
          {/* title bar: drag it to move the window */}
          <header onPointerDown={dragWindow} className={`flex h-10 shrink-0 touch-none select-none items-center gap-2 border-b border-white/10 bg-night px-3 ${phone ? '' : 'cursor-grab active:cursor-grabbing'}`}>
            <SnMark />
            <p className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-paper">
              Sticky notes{saving ? <span className="font-normal normal-case tracking-normal text-white/40"> · saving</span> : ''}
            </p>
            <div className="relative flex items-center">
              <button type="button" onClick={() => setMenuOpen((v) => !v)} title="New note" aria-label="New note" aria-haspopup="menu" aria-expanded={menuOpen}
                className="flex h-7 w-7 items-center justify-center text-white/70 hover:bg-white/10 hover:text-brass"><Svg d={ICON.plus} /></button>
              <button type="button" onClick={() => setUi((u) => ({ ...u, folded: !u.folded }))} title={ui.folded ? 'Unfold' : 'Fold'} aria-label={ui.folded ? 'Unfold sticky notes' : 'Fold sticky notes'}
                className="flex h-7 w-7 items-center justify-center text-white/70 hover:bg-white/10 hover:text-brass"><Svg d={ui.folded ? ICON.unfold : ICON.fold} /></button>
              {!phone && (
                <button type="button" onClick={() => setUi((u) => ({ ...u, wide: !u.wide }))} title={ui.wide ? 'Narrower' : 'Wider'} aria-label={ui.wide ? 'Make narrower' : 'Make wider'}
                  className="flex h-7 w-7 items-center justify-center text-white/70 hover:bg-white/10 hover:text-brass"><Svg d={ui.wide ? ICON.narrower : ICON.wider} /></button>
              )}
              <button type="button" onClick={() => setUi((u) => ({ ...u, open: false }))} title="Hide" aria-label="Hide sticky notes"
                className="flex h-7 w-7 items-center justify-center text-white/70 hover:bg-white/10 hover:text-brass"><Svg d={ICON.hide} /></button>
              {menuOpen && (
                <div role="menu" className="absolute right-0 top-8 z-20 w-44 overflow-hidden rounded-lg border border-white/15 bg-[#2A2724] py-1 text-[13px] text-white shadow-xl">
                  <button type="button" role="menuitem" onClick={() => add('text')} className="block w-full px-3 py-1.5 text-left hover:bg-[#0A84FF] hover:text-white">New note</button>
                  <button type="button" role="menuitem" onClick={() => add('list')} className="block w-full px-3 py-1.5 text-left hover:bg-[#0A84FF] hover:text-white">New to-do list</button>
                  <div className="my-1 border-t border-white/10" />
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setUi((u) => ({ ...u, open: false })); }} className="block w-full px-3 py-1.5 text-left hover:bg-[#0A84FF] hover:text-white">Hide</button>
                </div>
              )}
            </div>
          </header>

          {!ui.folded && (
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2" onPointerDown={() => menuOpen && setMenuOpen(false)}>
              {error && <p className="rounded-md bg-[#E5534B] px-3 py-2 text-xs text-white">{error}</p>}
              {notes === null && !error && <p className="px-2 py-6 text-center text-sm text-white/50">Loading...</p>}
              {notes?.length === 0 && (
                <div className="px-3 py-6 text-center text-sm text-white/70">
                  <p>No sticky notes yet.</p>
                  <div className="mt-3 flex justify-center gap-2">
                    <button type="button" onClick={() => add('text')} className="rounded-md px-3 py-1.5 font-semibold hover:brightness-95" style={{ background: COLORS.yellow.bg, color: INK }}>New note</button>
                    <button type="button" onClick={() => add('list')} className="rounded-md border border-white/30 px-3 py-1.5 text-white hover:bg-white/10">New to-do list</button>
                  </div>
                </div>
              )}
              {notes?.map((n) => <Sticky key={n.id} note={n} onChange={(patch) => change(n.id, patch)} onDelete={() => remove(n.id)} />)}
            </div>
          )}
          {ui.folded && count > 0 && <p className="px-3 py-1.5 text-xs text-white/50">{count} {count === 1 ? 'note' : 'notes'}</p>}
        </section>
      )}
    </>
  );
}
