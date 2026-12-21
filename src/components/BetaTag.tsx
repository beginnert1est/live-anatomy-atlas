import React from 'react';

/** Marks the CT view as new. Takes the button's own colour when that button is on. */
export const BetaTag: React.FC<{ isOn?: boolean }> = ({ isOn = false }) => (
  <span
    className={`beta-tag ml-1 rounded-sm border px-1 text-[10px] leading-none font-medium ${isOn ? 'border-white/60' : 'border-atlas-ochre text-atlas-ochreLink'}`}
  >
    Beta
  </span>
);
