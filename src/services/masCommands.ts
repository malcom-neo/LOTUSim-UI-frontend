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
 * Builders of the MAS commands sent to a running instance (see sendMASCommand).
 */

import { Agent, MASCmd } from '../types';

const CREATE_CMD = 0;
const DELETE_CMD = 1;

/** Command that spawns the agent's vessel where the agent is. */
export const spawnVesselCmd = (agent: Agent): MASCmd => ({
  cmdType: CREATE_CMD,
  sdfString: agent.generateLotusParamXML(),
  modelName: agent.model,
  vesselName: agent.name,
  entity: 0, // Placeholder. Not used
  vesselPosition: {
    // Placeholder. Not used
    position: { x: 0, y: 0, z: 0 },
    orientation: { x: 0, y: 0, z: 0, w: 1 },
  },
  geoPoint: {
    latitude: agent.position.latitude ?? 0,
    longitude: agent.position.longitude ?? 0,
    altitude: agent.position.altitude ?? 0,
  },
  heading: agent.heading ?? 0,
});

/** Command that removes the named vessel. */
export const deleteVesselCmd = (vesselName: string): MASCmd => ({
  cmdType: DELETE_CMD,
  vesselName,
});
