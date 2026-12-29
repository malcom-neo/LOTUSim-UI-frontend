/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import { describe, it, expect } from 'vitest';
import {
  addCorner,
  countDistinctCorners,
  getAreaColor,
  getAreaFillColor,
  getAreaLabelSize,
  toAreaPolygon,
  toAreaPolygons,
  undoCorner,
} from './areaUtils';

describe('toAreaPolygon', () => {
  it('renames lng to lon', () => {
    expect(toAreaPolygon([{ lat: 1, lng: 103 }])).toEqual([{ lat: 1, lon: 103 }]);
  });

  it.each([360, -360, 720])('brings a map panned by %d° back into range', (turn) => {
    const polygon = toAreaPolygon([
      { lat: 1, lng: 103 + turn },
      { lat: 2, lng: 104 + turn },
    ]);
    expect(polygon).toEqual([
      { lat: 1, lon: 103 },
      { lat: 2, lon: 104 },
    ]);
  });

  it('returns null when the polygon crosses 180° longitude', () => {
    const polygon = toAreaPolygon([
      { lat: 1, lng: 179 },
      { lat: 2, lng: 181 },
    ]);
    expect(polygon).toBeNull();
  });
});

describe('countDistinctCorners', () => {
  it('counts a repeated corner once', () => {
    const corner = { lat: 1, lng: 103 };
    expect(countDistinctCorners([corner, { ...corner }, { lat: 2, lng: 103 }])).toBe(2);
  });
});

describe('getAreaLabelSize', () => {
  it.each([
    [21, 18],
    [14, 14],
    [12, 10],
    [10, 6],
    [9, 0],
  ])('at zoom %d is %d px', (zoom, size) => {
    expect(getAreaLabelSize(zoom)).toBe(size);
  });
});

describe('drawing several shapes', () => {
  const a = { lat: 1, lng: 103 };
  const b = { lat: 1, lng: 104 };
  const c = { lat: 2, lng: 104 };
  const triangle = [a, b, c];
  const saved = triangle.map((p) => ({ lat: p.lat, lon: p.lng }));

  it('adds corners to the last shape', () => {
    expect(addCorner([triangle, [a]], b)).toEqual([triangle, [a, b]]);
  });

  it('undoes corners, then goes back to the previous shape', () => {
    expect(undoCorner([triangle, [a]])).toEqual([triangle, []]);
    expect(undoCorner([triangle, []])).toEqual([triangle]);
    expect(undoCorner([[]])).toEqual([[]]);
  });

  it('saves every shape, without an empty last one', () => {
    expect(toAreaPolygons([triangle, triangle])).toEqual([saved, saved]);
    expect(toAreaPolygons([triangle, []])).toEqual([saved]);
  });

  it('saves nothing while a shape is unfinished', () => {
    expect(toAreaPolygons([[]])).toBeNull();
    expect(toAreaPolygons([triangle, [a, b]])).toBeNull();
  });
});

describe('getAreaFillColor', () => {
  it('is grey once the area is fully occupied', () => {
    expect(getAreaFillColor(100)).toBe('hsl(0, 0%, 50%)');
  });

  it.each([0, 50, 99, null])('matches the outline at %s', (occupancy) => {
    expect(getAreaFillColor(occupancy)).toBe(getAreaColor(occupancy));
  });
});
