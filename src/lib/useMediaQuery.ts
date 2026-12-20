import { useCallback, useSyncExternalStore } from 'react';

/** Whether the window matches a CSS media query, kept up to date as it is resized or turned. */
export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    useCallback(
      (onChange) => {
        const list = window.matchMedia(query);
        list.addEventListener('change', onChange);
        return () => list.removeEventListener('change', onChange);
      },
      [query]
    ),
    () => window.matchMedia(query).matches
  );
