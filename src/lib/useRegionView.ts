import { useCallback, useRef, useState } from 'react';
import type { LayerId, ViewScope } from '../types/anatomy';
import { isSameLimb } from './limbViews';

export type LayerVisibility = Record<LayerId, boolean>;

const DEFAULT_VISIBLE: LayerVisibility = {
  bones: true,
  ligaments: true,
  cartilage: true,
  muscles: true,
  arteries: true,
  veins: true,
  nerves: true,
  lymphatics: true,
  organs: true,
};

const KNEE_SCOPES = new Set<ViewScope>(['left-knee', 'both-knees', 'right-knee']);

function isKneeScope(s: ViewScope): boolean {
  return KNEE_SCOPES.has(s);
}

/** Knee opens on bones, ligaments, cartilage & neurovascular structures with muscles off so the joint is clear. */
function defaultVisibleForScope(s: ViewScope): LayerVisibility {
  return isKneeScope(s) ? { ...DEFAULT_VISIBLE, muscles: false } : DEFAULT_VISIBLE;
}

/**
 * The region on show and its visible layers. They live together because Knee hides the muscles,
 * and every way out of Knee has to bring them back.
 */
export function useRegionView(initialScope: ViewScope, initialLayers?: LayerVisibility | null) {
  const [scope, setScope] = useState<ViewScope>(initialScope);
  const [visibleLayers, setVisibleLayers] = useState<LayerVisibility>(
    initialLayers ?? defaultVisibleForScope(initialScope)
  );
  /** The muscles setting to bring back after the Knee view hid them; null when it has not. */
  const musclesBeforeKneeRef = useRef<boolean | null>(isKneeScope(initialScope) ? true : null);

  /** Show another region, keeping the layers as they are apart from muscles the Knee view had hidden. */
  const moveToScope = useCallback(
    (next: ViewScope) => {
      setScope(next);
      const before = musclesBeforeKneeRef.current;
      if (before !== null && isKneeScope(scope) && !isKneeScope(next)) {
        musclesBeforeKneeRef.current = null;
        setVisibleLayers((prev) => ({ ...prev, muscles: prev.muscles || before }));
      }
    },
    [scope]
  );

  /** Open a region the user picked. Unlike moveToScope, Knee then starts with its own layers. */
  const openRegion = useCallback(
    (next: ViewScope) => {
      moveToScope(next);
      if (isKneeScope(next) && !isSameLimb(next, scope)) {
        musclesBeforeKneeRef.current = visibleLayers.muscles;
        setVisibleLayers(defaultVisibleForScope(next));
      }
    },
    [scope, visibleLayers.muscles, moveToScope]
  );

  const resetLayers = useCallback(() => {
    setVisibleLayers(defaultVisibleForScope(scope));
    musclesBeforeKneeRef.current = isKneeScope(scope) ? true : null;
  }, [scope]);

  // setScope stays private: changing region without moveToScope would leave the muscles hidden
  return { scope, visibleLayers, setVisibleLayers, moveToScope, openRegion, resetLayers };
}
