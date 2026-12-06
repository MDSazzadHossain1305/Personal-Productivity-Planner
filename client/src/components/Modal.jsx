import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// A pop-up window. It closes only with its x or the form's Cancel button: a click beside it used to
// close it and lose everything typed in it, so now the window gives a small nudge instead.
export default function Modal({ open, title, onClose, children }) {
  const [nudge, setNudge] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!open) return null;

  const nudgeIt = () => {
    setNudge(false);
    clearTimeout(timer.current);
    // start the nudge again on every click
    requestAnimationFrame(() => setNudge(true));
    timer.current = setTimeout(() => setNudge(false), 400);
  };

  // straight into <body>, so nothing on the page can move it off the middle of the screen
  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onMouseDown={(e) => e.target === e.currentTarget && nudgeIt()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-panel max-h-[90vh] w-full max-w-lg overflow-y-auto border-2 border-paper bg-base-200 p-6 ${nudge ? 'nudge' : ''}`}
      >
        <div className="mb-5 flex items-center justify-between border-b-2 border-paper pb-3">
          <h2 className="heading text-40">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" title="Close" className="cursor-pointer font-mono text-3xl leading-none text-muted hover:text-paper">
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
