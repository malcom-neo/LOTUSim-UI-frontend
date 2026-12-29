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
 * ************************************************************************************
 * ******************************   Simulation runtime APIs   *************************
 * ************************************************************************************
 * These APIs interact with a running simulation instance: its vessels and the
 * scenario it runs.
 */

import axios from 'axios';
import { GeoPoint, MASCmd, VesselPosition } from '../../types';
import { httpUrl, instancePath, request } from './client';
import { saveMapCenter } from './settings';

/**
 * GET /instance/:instance/vessels
 * Fetches all vessels and their positions for a given instance.
 */
export const getVessels = async (instance: string): Promise<VesselPosition[]> => {
  const url = httpUrl(instancePath(instance, '/vessels'));
  return request(`fetch the vessels of instance '${instance}'`, () =>
    axios.get<VesselPosition[]>(url)
  );
};

/**
 * GET /instance/:instance/vessel?name=
 * Fetches the position of a specific vessel by name within an instance.
 */
export const getVesselPosition = async (
  instance: string,
  vesselName: string
): Promise<VesselPosition> => {
  const url = httpUrl(instancePath(instance, '/vessel'));
  return request(`fetch the position of vessel '${vesselName}'`, () =>
    axios.get<VesselPosition>(url, { params: { name: vesselName } })
  );
};

/**
 * POST /instance/:instance/vessel
 * Sends a single MAS command to a vessel within an instance.
 */
export const sendMASCommand = async (instance: string, cmd: MASCmd): Promise<void> => {
  const url = httpUrl(instancePath(instance, '/vessel'));
  await request('send command', () => axios.post(url, cmd));
};

/**
 * POST /instance/:instance/vessels
 * Sends multiple MAS commands to vessels within an instance.
 */
export const sendMASCommandArray = async (instance: string, cmds: MASCmd[]): Promise<void> => {
  const url = httpUrl(instancePath(instance, '/vessels'));
  await request('send commands', () => axios.post(url, { cmd: cmds }));
};

/**
 * DELETE /instance/:instance/vessels
 * Deletes all vessels in a given instance.
 */
export const deleteAllVessels = async (instance: string): Promise<void> => {
  const url = httpUrl(instancePath(instance, '/vessels'));
  await request(`delete the vessels of instance '${instance}'`, () => axios.delete(url));
};

/**
 * POST /instance/:instance/start-scenario
 * Launches a scenario on a given instance, and remembers its reference position
 * as where the map opens.
 */
export const startScenario = async (instance: string, scenarioName: string): Promise<void> => {
  const url = httpUrl(instancePath(instance, '/start-scenario'));
  const data = await request('start scenario', () =>
    axios.post<{ success: boolean; message: string; referencePosition?: GeoPoint }>(url, {
      scenario_name: scenarioName,
    })
  );
  const ref = data.referencePosition;
  if (ref) saveMapCenter([ref.latitude, ref.longitude]);
};

/**
 * POST /instance/:instance/stop-scenario
 * Stops the currently running scenario on a given instance.
 */
export const stopScenario = async (instance: string): Promise<void> => {
  const url = httpUrl(instancePath(instance, '/stop-scenario'));
  await request('stop scenario', () => axios.post(url));
};
