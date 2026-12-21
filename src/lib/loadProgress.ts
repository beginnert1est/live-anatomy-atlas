import { useSyncExternalStore } from 'react';

/** Bytes received so far, by the address of the file. */
const received = new Map<string, number>();
const listeners = new Set<() => void>();
let version = 0;
let isQueued = false;

function report(url: string, bytes: number) {
  received.set(url, bytes);
  if (isQueued) return;
  isQueued = true;
  // Several files report many times a second: redraw at most five times
  setTimeout(() => {
    isQueued = false;
    version += 1;
    listeners.forEach((listener) => listener());
  }, 200);
}

interface ModelLoader {
  load(url: string, onLoad: unknown, onProgress?: (e: ProgressEvent) => void, onError?: unknown): unknown;
}

const tracked = new WeakSet<object>();

/** Makes a model loader report its downloads. Loaders are reused, so each is changed only once. */
export function trackDownloads(loader: object) {
  if (tracked.has(loader)) return;
  tracked.add(loader);
  const target = loader as ModelLoader;
  const load = target.load.bind(loader);
  target.load = (url, onLoad, onProgress, onError) =>
    load(
      url,
      onLoad,
      (e) => {
        report(url, e.loaded);
        onProgress?.(e);
      },
      onError
    );
}

export interface NeededFile {
  url: string;
  bytes: number;
  isReady: boolean;
}

/** Share of the needed bytes that has arrived. Stays below 100 until every file is also unpacked. */
export function percentLoaded(files: NeededFile[], bytesReceived: ReadonlyMap<string, number>): number {
  if (files.every((f) => f.isReady)) return 100;
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  const here = files.reduce(
    (sum, f) => sum + (f.isReady ? f.bytes : Math.min(f.bytes, bytesReceived.get(f.url) ?? 0)),
    0
  );
  return Math.min(99, Math.floor((here / total) * 100));
}

export function usePercentLoaded(files: NeededFile[]): number {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version
  );
  return percentLoaded(files, received);
}
