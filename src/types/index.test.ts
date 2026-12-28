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
import { Agent, radToDeg, waypointLimitsXml } from './index';

describe('radToDeg', () => {
  it('converts 0 radians to 0 degrees', () => {
    expect(radToDeg(0)).toBe(0);
  });

  it('converts π to 180 degrees', () => {
    expect(radToDeg(Math.PI)).toBeCloseTo(180);
  });

  it('converts 2π to 360 degrees', () => {
    expect(radToDeg(2 * Math.PI)).toBeCloseTo(360);
  });

  it('converts π/2 to 90 degrees', () => {
    expect(radToDeg(Math.PI / 2)).toBeCloseTo(90);
  });

  it('converts negative radians', () => {
    expect(radToDeg(-Math.PI)).toBeCloseTo(-180);
  });
});

describe('waypointLimitsXml', () => {
  it('uses the element names the waypoint follower reads', () => {
    expect(
      waypointLimitsXml({ linearAccelLimit: 0.8, angularAccelLimit: 0.05, angularVelLimit: 0 })
    ).toBe(
      '<linear_accel_limit>0.8</linear_accel_limit>' +
        '<angular_accel_limit>0.05</angular_accel_limit>' +
        '<angular_velocities_limits>0</angular_velocities_limits>'
    );
  });

  it('leaves out limits that are not set', () => {
    expect(waypointLimitsXml({ linearAccelLimit: NaN })).toBe('');
  });

  it('is part of the follower of a spawned vessel', () => {
    const xml = new Agent({
      name: 'v1',
      model: 'lrauv',
      position: { latitude: 0, longitude: 0, altitude: 0 },
      heading: 0,
      waypointInterface: {
        enabled: true,
        loop: true,
        linearAccelLimit: 0.8,
        angularAccelLimit: 0.05,
        angularVelLimit: 0.1,
        mode: 'circle',
        circle: { radius: 9 },
      },
    }).generateLotusParamXML();
    expect(xml).toContain(
      '<follower><loop>true</loop><linear_accel_limit>0.8</linear_accel_limit>'
    );
  });
});
