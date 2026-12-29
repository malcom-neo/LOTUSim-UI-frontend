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
 * *******************************   SCENARIO APIs   **********************************
 * ************************************************************************************
 *
 * A Scenario is defined as a group of vessels, weather, and environment settings.
 *
 * - Scenarios are saved as YAML files on the server.
 * - They can be loaded through mascmd when scenario is launched.
 * - Environment settings to be implemented.
 */

import axios from 'axios';
import { Agent, GeoPoint, Scenario } from '../../types';
import { httpUrl, instancePath, request } from './client';

interface GetScenarioResponse {
  success: boolean;
  count: number;
  scenarios: string[];
}

export interface CreateScenarioRequest {
  name: string;
  description?: string;
  version?: string;
  author?: string;
  tags?: string[];
  timeOfDay?: string;
  date?: string;
  referencePosition?: GeoPoint;
  agents?: {
    [agentName: string]: Agent;
  };
}

interface RunningScenarioResponse {
  success: boolean;
  running: boolean;
  scenario_name: string | null;
}

export interface ScenarioResponse {
  success: boolean;
  message: string;
  scenario_id?: string;
  file_path?: string;
  data?: Record<string, unknown>;
}

/** GET /scenarios: names of the saved scenarios. */
export const listScenarios = async (): Promise<string[]> => {
  const data = await request('fetch scenarios', () =>
    axios.get<GetScenarioResponse>(httpUrl('/scenarios'))
  );
  return data.scenarios;
};

/**
 * GET /instance/:instance/running-scenario
 * Name of the scenario running on the instance, or null when none is.
 */
export const getRunningScenario = async (instance: string): Promise<string | null> => {
  const url = httpUrl(instancePath(instance, '/running-scenario'));
  const data = await request(`fetch the running scenario of instance '${instance}'`, () =>
    axios.get<RunningScenarioResponse>(url)
  );
  return data.running ? data.scenario_name : null;
};

/**
 * POST /scenario
 * Creates a new scenario YAML file.
 * Returns the created scenario's ID and file path.
 */
export const createScenario = (scenario: CreateScenarioRequest): Promise<ScenarioResponse> =>
  request('create scenario', () => axios.post<ScenarioResponse>(httpUrl('/scenario'), scenario));

/**
 * DELETE /scenario/:name
 * Deletes a scenario file by name.
 * The name can be provided with or without the .yaml/.yml extension.
 */
export const deleteScenario = async (name: string): Promise<void> => {
  const data = await request(`delete scenario '${name}'`, () =>
    axios.delete<ScenarioResponse>(httpUrl(`/scenario/${name}`))
  );
  if (!data.success) {
    throw new Error(`Failed to delete scenario '${name}': ${data.message || 'refused by the server'}`);
  }
};

/** GET /scenario/:file_name: the scenario, with its agents as a Map. */
export const getScenario = async (filename: string): Promise<Scenario> => {
  const body = await request(`fetch scenario '${filename}'`, () =>
    axios.get<{
      data: { agents?: Record<string, Agent> } & Omit<Scenario, 'agents'>;
    }>(httpUrl(`/scenario/${filename}`))
  );
  const data = body.data;
  return {
    ...data,
    filename,
    agents: new Map<string, Agent>(Object.entries(data.agents || {})),
  };
};

/**
 * PUT /scenario/:file_name
 * Updates an existing scenario file.
 * The file must already exist; use createScenario() to create new ones.
 * The file_name can be provided with or without the .yaml/.yml extension.
 */
export const updateScenario = (
  fileName: string,
  scenario: CreateScenarioRequest
): Promise<ScenarioResponse> =>
  request(`update scenario '${fileName}'`, () =>
    axios.put<ScenarioResponse>(httpUrl(`/scenario/${fileName}`), scenario)
  );
