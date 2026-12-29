/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */

/** A point on the map, as Leaflet gives it. */
export interface LatLng {
  lat: number;
  lng: number;
}

/** Drags shorter than this, in degrees, give no direction. */
const MIN_DRAG_DEGREES = 0.00001;

/**
 * Compass heading in degrees from start to end: 0 is north, 90 east.
 * 0 when the two points nearly coincide.
 */
export const headingBetween = (start: LatLng, end: LatLng): number => {
  const dx = end.lng - start.lng;
  const dy = end.lat - start.lat;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist > MIN_DRAG_DEGREES ? (90 - (Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360 : 0;
};

/** The longitude brought into [-180, 180), as the map wraps around the world. */
export const wrapLongitude = (lng: number): number => (((lng % 360) + 540) % 360) - 180;
