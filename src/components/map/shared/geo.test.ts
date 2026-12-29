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
import { headingBetween, wrapLongitude } from './geo';

describe('headingBetween', () => {
  const start = { lat: 1, lng: 103 };

  it.each([
    ['north', { lat: 2, lng: 103 }, 0],
    ['east', { lat: 1, lng: 104 }, 90],
    ['south', { lat: 0, lng: 103 }, 180],
    ['west', { lat: 1, lng: 102 }, 270],
    ['north-east', { lat: 2, lng: 104 }, 45],
  ])('points %s', (_, end, heading) => {
    expect(headingBetween(start, end)).toBeCloseTo(heading);
  });

  it('is 0 for a click without a drag', () => {
    expect(headingBetween(start, { lat: 1.000001, lng: 103.000001 })).toBe(0);
  });
});

describe('wrapLongitude', () => {
  it.each([
    [103.7, 103.7],
    [0, 0],
    [190, -170],
    [-190, 170],
    [370, 10],
    [180, -180],
  ])('wraps %d to %d', (lng, wrapped) => {
    expect(wrapLongitude(lng)).toBeCloseTo(wrapped);
  });
});
