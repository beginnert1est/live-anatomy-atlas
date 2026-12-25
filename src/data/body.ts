import type { LayerId } from '../types/anatomy';

/** Which body the page shows. The male is the default; changing body reloads the page with its own files. */
export const IS_FEMALE =
  typeof window !== 'undefined' &&
  import.meta.env.MODE !== 'test' &&
  new URLSearchParams(window.location.search).get('body') === 'female';

const KEY = 'atlas-body-switch';
/** What a link does not carry, kept across the reload. */
interface Carried {
  opacity?: Record<LayerId, number>;
  hidden?: string[];
  /** Undo steps: the parts each one hid. */
  history?: string[][];
}

export function carryAcross(state: Carried): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing can refuse storage: only see-through and hidden parts are lost
  }
}

function takeCarried(): Carried {
  try {
    const saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return saved ? (JSON.parse(saved) as Carried) : {};
  } catch {
    return {};
  }
}

export const CARRIED: Carried = typeof window === 'undefined' ? {} : takeCarried();
