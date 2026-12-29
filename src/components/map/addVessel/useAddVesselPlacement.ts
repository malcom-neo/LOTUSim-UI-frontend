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
 * Adding a vessel from the map: the user presses where it goes and drags towards
 * its heading, then the Add Vessel dialog opens with both filled in.
 */

import { useCallback, useState } from 'react';
import { LatLng } from '../shared';

export const useAddVesselPlacement = () => {
  // The last point pressed or right-clicked on the map.
  const [clickedLatLng, setClickedLatLng] = useState<LatLng | null>(null);
  const [isHeadingDragMode, setIsHeadingDragMode] = useState(false);
  const [initialHeading, setInitialHeading] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const startHeadingDrag = useCallback(() => setIsHeadingDragMode(true), []);

  const finishHeadingDrag = useCallback((heading: number) => {
    setInitialHeading(heading);
    setIsHeadingDragMode(false);
    setIsMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return {
    clickedLatLng,
    setClickedLatLng,
    isHeadingDragMode,
    initialHeading,
    isMenuOpen,
    startHeadingDrag,
    finishHeadingDrag,
    closeMenu,
  };
};
