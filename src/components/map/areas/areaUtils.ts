/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import { AreaPoint } from '../../../types';
import { LatLng } from '../shared';


/** An area needs at least this many different corners. */
export const MIN_AREA_CORNERS = 3;

export const countDistinctCorners = (points: LatLng[]): number =>
  new Set(points.map((p) => `${p.lat},${p.lng}`)).size;

/**
 * Converts map clicks to the polygon the backend takes, with longitudes in [-180, 180].
 *
 * Leaflet keeps counting past 180° when the map is panned around the world, so all corners
 * are shifted by the same number of turns. Returns null if the polygon then still crosses
 * ±180° longitude, which the backend does not support.
 */
export const toAreaPolygon = (points: LatLng[]): AreaPoint[] | null => {
  if (points.length === 0) return [];
  const shift = Math.floor((points[0].lng + 180) / 360) * 360;
  const polygon = points.map((p) => ({ lat: p.lat, lon: p.lng - shift }));
  return polygon.every((p) => p.lon >= -180 && p.lon <= 180) ? polygon : null;
};

/** True if the shape can be saved: enough corners, and not across ±180° longitude. */
export const isCompleteShape = (points: LatLng[]): boolean =>
  countDistinctCorners(points) >= MIN_AREA_CORNERS && toAreaPolygon(points) !== null;

// An area can have several shapes under one label. While drawing, they are kept as a list
// whose last entry is the shape in progress; the ones before it are complete.

export const addCorner = (shapes: LatLng[][], corner: LatLng): LatLng[][] => [
  ...shapes.slice(0, -1),
  [...shapes[shapes.length - 1], corner],
];

/** Removes the last corner, going back to the previous shape when the last one is empty. */
export const undoCorner = (shapes: LatLng[][]): LatLng[][] => {
  const last = shapes[shapes.length - 1];
  if (last.length > 0) return [...shapes.slice(0, -1), last.slice(0, -1)];
  return shapes.length > 1 ? shapes.slice(0, -1) : shapes;
};

/** The polygons to save, or null while a shape is unfinished or nothing is drawn. */
export const toAreaPolygons = (shapes: LatLng[][]): AreaPoint[][] | null => {
  const drawn = shapes.filter((points) => points.length > 0);
  if (drawn.length === 0 || !drawn.every(isCompleteShape)) return null;
  return drawn.map((points) => toAreaPolygon(points)!);
};

/** Green (0, free) to red (100, fully occupied); blue when the occupancy is unknown. */
export const getAreaColor = (occupancy: number | null): string =>
  occupancy === null ? 'hsl(210, 80%, 45%)' : `hsl(${120 - occupancy * 1.2}, 80%, 40%)`;

/** Fill of an area: its outline colour, but grey once it is fully occupied. */
export const getAreaFillColor = (occupancy: number | null): string =>
  occupancy !== null && occupancy >= 100 ? 'hsl(0, 0%, 50%)' : getAreaColor(occupancy);

/**
 * Font size of an area's label, in pixels: 14 at the default zoom (14), 2 less for each level
 * zoomed out. Returns 0, which hides the label, once it would be too small to read.
 */
export const getAreaLabelSize = (zoomLevel: number): number => {
  const size = Math.min(18, 14 + (zoomLevel - 14) * 2);
  return size < 6 ? 0 : size;
};
