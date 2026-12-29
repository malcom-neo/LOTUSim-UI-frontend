/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

/**
 * The saved areas of the selected instance: loads them when the instance
 * changes, and saves newly drawn ones.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createArea, listAreas } from '../../services/api';
import { Area } from '../../types';

export const useInstanceAreas = (instance: string, showError: (message: string) => void) => {
  const [areas, setAreas] = useState<Area[]>([]);

  // Each instance has its own areas.
  useEffect(() => {
    if (!instance) return;
    let cancelled = false;
    listAreas(instance)
      .then((loaded) => {
        if (!cancelled) setAreas(loaded);
      })
      .catch((err) => {
        if (!cancelled) showError(err instanceof Error ? err.message : 'Failed to load areas');
      });
    return () => {
      cancelled = true;
    };
  }, [instance, showError]);

  // Hides the previous instance's areas at once when switching, and an area whose save
  // finishes after the switch.
  const instanceAreas = useMemo(
    () => areas.filter((area) => area.instance === instance),
    [areas, instance]
  );

  /** Saves a drawn area for the instance. Returns false if the backend refused it. */
  const saveArea = useCallback(
    async (area: Omit<Area, 'areaId' | 'instance'>): Promise<boolean> => {
      try {
        const saved = await createArea({ ...area, instance });
        setAreas((prev) => [saved, ...prev]);
        return true;
      } catch (err) {
        showError(err instanceof Error ? err.message : 'Failed to save area');
        return false;
      }
    },
    [instance, showError]
  );

  return { areas: instanceAreas, saveArea };
};
