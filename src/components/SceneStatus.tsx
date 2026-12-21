import React from 'react';
import { Loader2 } from 'lucide-react';

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="w-full h-full atlas-canvas-bg flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-atlas-muted">
    {children}
  </div>
);

/** Stands in for the 3D view while its code downloads. */
export const SceneLoading: React.FC = () => (
  <Frame>
    <span role="status" className="flex items-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-atlas-ochre" />
      Loading the 3D model
    </span>
  </Frame>
);

/** Keeps the rest of the page working when the 3D view cannot load or stops with an error. */
export class SceneBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Frame>
        <p role="alert">The 3D model could not load. Check your connection, then reload the page.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md border border-atlas-border bg-atlas-panel px-3 py-1.5 font-medium text-atlas-ink"
        >
          Reload
        </button>
      </Frame>
    );
  }
}
