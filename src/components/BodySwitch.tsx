import React from 'react';
import { IS_FEMALE } from '../data/body';

const Sign = ({ sex }: { sex: 'female' | 'male' }) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {sex === 'female' ? <path d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm0 0v7M9 19h6" /> : <path d="M10 20a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM14.300 9.700 21 3M16 3h5v5" />}
  </svg>
);

interface BodySwitchProps {
  /** Off in the quiz, where the two bodies have different questions. */
  disabled: boolean;
  onSwitch: () => void;
  /** Phones show icons only. */
  icons?: boolean;
  className?: string;
}

/** Female or male model. */
export const BodySwitch: React.FC<BodySwitchProps> = ({ disabled, onSwitch, icons, className = '' }) => (
  <div
    role="group"
    aria-label="Body"
    title={disabled ? 'Leave the quiz to change body' : undefined}
    className={`grid grid-cols-2 gap-0.5 rounded-md border border-atlas-border bg-atlas-panel ${icons ? 'p-px' : 'p-0.5'} ${className}`}
  >
    {(['female', 'male'] as const).map((sex) => {
      const active = (sex === 'female') === IS_FEMALE;
      return (
        <button
          key={sex}
          type="button"
          onClick={() => !active && onSwitch()}
          disabled={disabled && !active}
          aria-pressed={active}
          aria-label={sex === 'female' ? 'Female' : 'Male'}
          className={`flex items-center justify-center rounded text-xs font-medium capitalize transition-colors disabled:opacity-40 ${
            icons ? 'h-8 min-w-[34px]' : 'px-2 py-1.5'
          } ${active ? 'bg-atlas-ink text-atlas-panel' : 'text-atlas-muted hover:text-atlas-ink'}`}
        >
          {icons ? <Sign sex={sex} /> : sex}
        </button>
      );
    })}
  </div>
);
