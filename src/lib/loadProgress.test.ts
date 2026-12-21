import { describe, expect, it, vi } from 'vitest';
import { percentLoaded, trackDownloads } from './loadProgress';

const file = (url: string, bytes: number, isReady = false) => ({ url, bytes, isReady });

describe('percentLoaded', () => {
  it('counts bytes, not files, and takes a ready file as whole', () => {
    const files = [file('a', 900), file('b', 100, true)];
    expect(percentLoaded(files, new Map())).toBe(10);
    expect(percentLoaded(files, new Map([['a', 450]]))).toBe(55);
  });

  it('reaches 100 only when every file is ready', () => {
    expect(percentLoaded([file('a', 100)], new Map([['a', 100]]))).toBe(99);
    expect(percentLoaded([file('a', 100, true)], new Map())).toBe(100);
    expect(percentLoaded([], new Map())).toBe(100);
  });
});

it('wraps a loader once and still passes progress on', () => {
  const load = vi.fn();
  const loader = { load };
  trackDownloads(loader);
  const wrapped = loader.load;
  trackDownloads(loader);
  expect(loader.load).toBe(wrapped);
  const onProgress = vi.fn();
  loader.load('a.glb', () => {}, onProgress, () => {});
  load.mock.calls[0][2]({ loaded: 5 });
  expect(onProgress).toHaveBeenCalledWith({ loaded: 5 });
});
