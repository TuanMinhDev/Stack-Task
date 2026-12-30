import { useSyncExternalStore } from 'react';

const MIN_KEYBOARD = 120;

function measure(): number {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale > 1.01) return 0;
  const hidden = Math.round(window.innerHeight - viewport.height);
  return hidden > MIN_KEYBOARD ? hidden : 0;
}

function subscribe(onChange: () => void): () => void {
  const update = () => {
    if (measure() > 0) window.scrollTo(0, 0);
    onChange();
  };
  window.visualViewport?.addEventListener('resize', update);
  return () => window.visualViewport?.removeEventListener('resize', update);
}

export const useKeyboardInset = (): number => useSyncExternalStore(subscribe, measure, () => 0);
