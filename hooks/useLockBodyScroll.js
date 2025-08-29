import { useLayoutEffect } from 'react';

/**
 * Hook to lock the document body's scroll when `lock` is true. Restores the
 * previous overflow style on cleanup.
 *
 * @param {boolean} lock Whether to lock body scroll
 */
export default function useLockBodyScroll(lock) {
  useLayoutEffect(() => {
    const originalOverflow = document.body.style.overflow;
    if (lock) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [lock]);
}