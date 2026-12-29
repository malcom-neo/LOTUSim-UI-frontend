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
 * Shows the coordinates under the mouse at the bottom of the map.
 *
 * It keeps the coordinates in its own state, so moving the mouse re-renders only
 * this label, not the map and its markers.
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMapEvent } from 'react-leaflet';
import type L from 'leaflet';
import { LatLng, wrapLongitude, MapPill } from '../shared';

interface MouseCoordinatesProps {
  /**
   * Where the label is drawn. This component must be inside <MapContainer> to hear
   * the mouse, but the label belongs over the map, not among Leaflet's panes.
   */
  portalTarget: React.RefObject<HTMLDivElement | null>;
}

export const MouseCoordinates: React.FC<MouseCoordinatesProps> = ({ portalTarget }) => {
  const [coords, setCoords] = useState<LatLng | null>(null);

  useMapEvent('mousemove', (e: L.LeafletMouseEvent) => setCoords(e.latlng));
  useMapEvent('mouseout', () => setCoords(null));

  const target = portalTarget.current;
  if (!coords || !target) return null;

  return createPortal(
    <MapPill
      translucent
      sx={{
        position: 'absolute',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '5px 14px',
        fontSize: 12,
        fontFamily: 'monospace',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
      }}
    >
      {coords.lat.toFixed(6)}, {wrapLongitude(coords.lng).toFixed(6)}
    </MapPill>,
    target
  );
};
