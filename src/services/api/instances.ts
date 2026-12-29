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
 * ******************************   INSTANCES APIs   **********************************
 * ************************************************************************************
 * An Instance is defined as a running process of lotusim
 *
 * This is yet to be implemented but the idea is that there is multiple instance running for RL training
 */

import axios from 'axios';
import { httpUrl, request } from './client';

interface GetInstancesResponse {
  success: boolean;
  instances: string[];
}

/** GET /instances: names of the instances. */
export const listInstances = async (): Promise<string[]> => {
  const data = await request('fetch instances', () =>
    axios.get<GetInstancesResponse>(httpUrl('/instances'))
  );
  return data.instances ?? [];
};

/** POST /instances */
export const createInstance = async (requestBody: Record<string, unknown>): Promise<void> => {
  await request('create instance', () => axios.post(httpUrl('/instances'), requestBody));
};

/** DELETE /instances/:name */
export const deleteInstance = async (name: string): Promise<void> => {
  await request(`delete instance '${name}'`, () => axios.delete(httpUrl(`/instances/${name}`)));
};
