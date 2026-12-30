import { useEffect, useRef } from 'react';

export function useScrollLock(isLocked: boolean): void {
  const lock = useRef(isLocked);
  useEffect(() => {
    lock.current = isLocked;
  }, [isLocked]);
  useEffect(() => {
    const hold = (event: TouchEvent) => {
      if (lock.current && event.cancelable) event.preventDefault();
    };
    document.addEventListener('touchmove', hold, { passive: false });
    return () => document.removeEventListener('touchmove', hold);
  }, []);
}
