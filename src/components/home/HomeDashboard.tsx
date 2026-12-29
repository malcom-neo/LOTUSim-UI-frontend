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
 * ******************************   HOME DASHBOARD   **********************************
 * ************************************************************************************
 *
 * This module contains the main dashboard component of the Lotusim application.
 *
 * Features:
 * - Displays the top `Header` and side navigation `SideBar`.
 * - Renders the interactive `Map` with vessel positions.
 * - Fetches available scenarios and instances from the backend.
 * - Manages WebSocket connection to receive real-time `VesselPosition`.
 * - Supports spawning vessels on selected instances.
 * - Shows the selected instance's saved areas on the map, and saves newly drawn ones.
 *
 */

import Header from '../common/Header';
import { Map as MapComponent } from '../map/Map';
import React, { useState } from 'react';
import { Box } from '@mui/material';
import SideBar from './Sidebar';
import {
  listScenarios,
  listInstances,
  sendMASCommand,
  getRunningScenario,
  loadMapCenter,
} from '../../services/api';
import { deleteVesselCmd, spawnVesselCmd } from '../../services/masCommands';
import { useToast } from '../../context/ToastContext';
import { Agent } from '../../types';
import { LogPanel } from './LogPanel';
import { useInstanceTelemetry } from './useInstanceTelemetry';
import { useInstanceAreas } from './useInstanceAreas';

/**
 * HomeDashboard Component
 *
 * The main dashboard view for Lotusim.
 *
 * Responsibilities:
 * - Show the world map
 * - Fetches scenarios and instances from the backend APIs, select scenario and instance.
 * - Launch scenario in selected instance.
 * - Show the selected instance's live vessels and logs (useInstanceTelemetry).
 * - Allows for spawning vessels on the map.
 */

// Default map center in singapore port, until a scenario is launched.
const DEFAULT_CENTER: [number, number] = [1.2421, 103.7198];
const DEFAULT_ZOOM = 14;

export const HomeDashboard: React.FC = () => {
  const [mapCenter] = useState<[number, number]>(() => loadMapCenter() ?? DEFAULT_CENTER);

  const [scenarios, setScenarios] = useState<string[]>([]);
  const [instances, setInstances] = useState<string[]>([]);
  const [selectedInstance, setSelectedInstance] = useState<string>('');
  const [selectedScenario, setSelectedScenario] = useState<string>('');
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
  const { showError } = useToast();

  const { vesselPositions, trails, logs, clearVessels, removeVessel, clearLogs } =
    useInstanceTelemetry(selectedInstance);
  const { areas, saveArea } = useInstanceAreas(selectedInstance, showError);

  /**
   * Fetches scenarios and instances from the backend API.
   */
  const fetchData = React.useCallback(async () => {
    try {
      const [scenarios, instances] = await Promise.all([listScenarios(), listInstances()]);
      setInstances(instances);
      setScenarios(scenarios);
    } catch (_err) {
      console.error('Error getting instance or scenario');
    }
  }, []);

  // load scenarios and instances once on mount
  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  React.useEffect(() => {
    if (instances.length === 0) {
      if (selectedInstance) setSelectedInstance('');
    } else if (!instances.includes(selectedInstance)) {
      setSelectedInstance(instances[0]);
    }
  }, [instances, selectedInstance]);

  React.useEffect(() => {
    if (!selectedInstance) {
      setSelectedScenario('');
      return;
    }
    let cancelled = false;
    getRunningScenario(selectedInstance)
      .then((running: string | null) => { if (!cancelled) setSelectedScenario(running ?? ''); })
      .catch(() => { if (!cancelled) setSelectedScenario(''); });
    return () => { cancelled = true; };
  }, [selectedInstance]);

  React.useEffect(() => {
    const saved = loadMapCenter();
    if (saved) setFlyTo(saved);
  }, []);

  /** Clears vessels, trails and the selected scenario after "Clear Simulation". */
  const handleSimulationCleared = () => {
    clearVessels();
    setSelectedScenario('');
  };

  /** Spawns the agent's vessel on the selected instance. */
  const spawnVessel = async (agent: Agent): Promise<void> => {
    if (!selectedInstance) {
      showError('No instance selected.');
      return;
    }
    try {
      await sendMASCommand(selectedInstance, spawnVesselCmd(agent));
    } catch (err) {
      showError(err instanceof Error ? err.message : `Failed to spawn vessel: ${agent.name}`);
    }
  };

  const deleteVessel = async (vesselName: string): Promise<void> => {
    if (!selectedInstance) {
      showError('No instance selected.');
      return;
    }
    try {
      await sendMASCommand(selectedInstance, deleteVesselCmd(vesselName));
      removeVessel(vesselName);
    } catch (err) {
      showError(err instanceof Error ? err.message : `Failed to delete vessel: ${vesselName}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Header title="Lotusim" />

      <div style={{ display: 'flex', flexGrow: 1, height: 'calc(100vh - 64px)' }}>
        <SideBar
          scenarios={scenarios}
          instances={instances}
          selectedInstance={selectedInstance}
          setSelectedInstance={setSelectedInstance}
          selectedScenario={selectedScenario}
          setSelectedScenario={setSelectedScenario}
          vesselPositions={vesselPositions}
          onFlyTo={setFlyTo}
          onClear={handleSimulationCleared}
        />

        <Box sx={{ flexGrow: 1 }}>
          <MapComponent
            center={mapCenter}
            zoom={DEFAULT_ZOOM}
            VesselPosition={vesselPositions}
            trails={trails}
            addVesselFn={selectedInstance ? spawnVessel : undefined}
            removeVesselFn={deleteVessel}
            flyTo={flyTo}
            areas={areas}
            onSaveArea={selectedInstance ? saveArea : undefined}
          />
        </Box>
        <LogPanel logs={logs} onClear={clearLogs} />
      </div>
    </div>
  );
};
