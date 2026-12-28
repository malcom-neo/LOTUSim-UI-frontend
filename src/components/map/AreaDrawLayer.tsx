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
 * The area being drawn, which can have several shapes. Every click on the map adds a corner.
 */

import React, { useEffect } from 'react';
import { CircleMarker, Polygon, Polyline, useMap, useMapEvent } from 'react-leaflet';
import type { LeafletMouseEvent } from 'leaflet';
import { LatLng } from './areaUtils';

interface AreaDrawLayerProps {
  shapes: LatLng[][];
  onAddCorner: (corner: LatLng) => void;
}

const DRAW_STYLE = { color: 'orange', weight: 2, dashArray: '6 4' };

const DrawnShape: React.FC<{ points: LatLng[] }> = ({ points }) => {
  const positions = points.map((p) => [p.lat, p.lng] as [number, number]);
  return (
    <>
      {positions.length === 2 && (
        <Polyline positions={positions} pathOptions={DRAW_STYLE} interactive={false} />
      )}
      {positions.length > 2 && (
        <Polygon positions={positions} pathOptions={DRAW_STYLE} interactive={false} />
      )}
      {positions.map((position, idx) => (
        <CircleMarker
          key={idx}
          center={position}
          radius={5}
          pathOptions={{ color: 'orange', fillColor: 'orange', fillOpacity: 0.9 }}
          interactive={false}
        />
      ))}
    </>
  );
};

export const AreaDrawLayer: React.FC<AreaDrawLayerProps> = ({ shapes, onAddCorner }) => {
  const map = useMap();

  // Two quick clicks are two corners here, not a zoom.
  useEffect(() => {
    map.doubleClickZoom.disable();
    return () => {
      map.doubleClickZoom.enable();
    };
  }, [map]);

  useMapEvent('click', (e: LeafletMouseEvent) =>
    onAddCorner({ lat: e.latlng.lat, lng: e.latlng.lng })
  );

  return (
    <>
      {shapes.map((points, idx) => (
        <DrawnShape key={idx} points={points} />
      ))}
    </>
  );
};
