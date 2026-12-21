// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { lazy, Suspense } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { SceneBoundary, SceneLoading } from './SceneStatus';

afterEach(() => vi.restoreAllMocks());

it('shows the loading message, then says so when the 3D view cannot be downloaded', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const Scene = lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module')));
  render(
    <>
      <p>Search and facts</p>
      <SceneBoundary>
        <Suspense fallback={<SceneLoading />}>
          <Scene />
        </Suspense>
      </SceneBoundary>
    </>
  );
  expect(screen.getByRole('status').textContent).toContain('Loading the 3D model');
  expect((await screen.findByRole('alert')).textContent).toContain('could not load');
  expect(screen.getByText('Search and facts')).toBeTruthy();
});
