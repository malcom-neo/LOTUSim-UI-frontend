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
 * Saved areas: one coloured polygon each, with its label in the middle.
 */

import React from 'react';
import { Polygon, Tooltip } from 'react-leaflet';
import { Area } from '../../../types';
import { getAreaColor, getAreaFillColor, getAreaLabelSize } from './areaUtils';

// Memoized: the map re-renders on every mouse move.
export const AreaLayer: React.FC<{ areas: Area[]; zoomLevel: number }> = React.memo(
  ({ areas, zoomLevel }) => (
    <>
      {areas.flatMap((area) =>
        area.polygons.map((polygon, idx) => (
          <Polygon
            key={`${area.areaId}-${idx}`}
            positions={polygon.map((p) => [p.lat, p.lon] as [number, number])}
            pathOptions={{
              color: getAreaColor(area.occupancy),
              fillColor: getAreaFillColor(area.occupancy),
              weight: 2,
              fillOpacity: 0.2,
            }}
          >
            <Tooltip permanent direction="center" className="area-label">
              <span style={{ fontSize: getAreaLabelSize(zoomLevel) }}>{area.label}</span>
            </Tooltip>
          </Polygon>
        ))
      )}
    </>
  )
);
