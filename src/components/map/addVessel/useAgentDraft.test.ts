/*
 * Copyright (c) 2026 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getModelInfo } from '../../../services/api';
import { DEFAULT_WAYPOINT_LIMITS, DomainType } from '../../../types';
import { useAgentDraft } from './useAgentDraft';

vi.mock('../../../services/api', () => ({ getModelInfo: vi.fn() }));

const render = () =>
  renderHook(() =>
    useAgentDraft({ clickedLatLng: { lat: 1.23456, lng: 103.7 }, initialHeading: 90 })
  );

beforeEach(() => {
  vi.mocked(getModelInfo).mockResolvedValue({
    sensors: [{ name: 'imu', type: 'imu' }],
    powerProviders: [{ name: 'battery', type: 'simple_battery' }],
  });
});

describe('useAgentDraft', () => {
  it("loads the chosen model's equipment and writes only what is turned off", async () => {
    const { result } = render();
    act(() => void result.current.setModel('lrauv'));
    await waitFor(() => expect(result.current.draft.sensors).toHaveLength(1));
    expect(result.current.powerProviders).toMatchObject([{ name: 'battery', fromModel: true }]);
    expect(result.current.toAgent().sensors).toBeUndefined();

    act(() => result.current.setSensors([{ ...result.current.draft.sensors[0], enabled: false }]));
    expect(result.current.toAgent().sensors).toEqual([
      { name: 'imu', type: 'imu', enabled: false },
    ]);
  });

  it('names the vessel after the model until the user types a name', async () => {
    const { result } = render();
    act(() => void result.current.setModel('lrauv'));
    expect(result.current.draft.name).toBe('lrauv');
    act(() => result.current.setName('mine'));
    act(() => void result.current.setModel('frigate'));
    expect(result.current.draft.name).toBe('mine');
    await waitFor(() => expect(result.current.draft.sensors).toHaveLength(1));
  });

  it('keeps the position as typed and refuses text that is not a number', () => {
    const { result } = render();
    expect(result.current.positionText.latitude).toBe('1.2346');
    act(() => result.current.setPositionField('altitude', '-'));
    act(() => result.current.setPositionField('altitude', 'x'));
    expect(result.current.positionText.altitude).toBe('-');
    act(() => result.current.setPositionField('altitude', '-12.5'));
    expect(result.current.toAgent().position.altitude).toBe(-12.5);
    expect(result.current.toAgent().heading).toBe(90);
  });

  it('reports an initial domain that does not match the altitude', () => {
    const { result } = render();
    act(() => result.current.setPositionField('altitude', '-50'));
    act(() => result.current.handlePhysicsToggle(true));
    act(() => result.current.handleModeChange('surface', true));
    expect(result.current.initStateError).toBeDefined();
    act(() => result.current.handleModeChange('underwater', true));
    expect(result.current.draft.physicsInterface?.initDomain).toBe(DomainType.Underwater);
    expect(result.current.initStateError).toBeUndefined();
  });

  it("starts the waypoint follower with LOTUSim's own limits", () => {
    const { result } = render();
    act(() => result.current.handleWaypointToggle(true));
    expect(result.current.draft.waypointInterface).toMatchObject(DEFAULT_WAYPOINT_LIMITS);
  });
});
