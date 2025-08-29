import { useEffect } from 'react';

/**
 * Generic hook that calls a handler on every keydown event. The handler
 * receives the KeyboardEvent. Useful for handling Esc, arrow keys, etc.
 *
 * @param {(event: KeyboardEvent) => void} handler Function to handle key presses
 */
export default function useKeyPress(handler) {
  useEffect(() => {
    function onKeyDown(event) {
      handler(event);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handler]);
}