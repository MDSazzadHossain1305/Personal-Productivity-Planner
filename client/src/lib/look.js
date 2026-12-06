import { useEffect } from 'react';

// Pages outside the planner (the landing page, sign-in pages, 404) have no Settings of their own:
// they use the signed-in user's font style, or Space (Geist), the default.
export function usePublicLook(font) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.font = font || 'space';
    return () => {
      delete root.dataset.font;
    };
  }, [font]);
}
