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
 * Live data of the selected instance, received over the WebSocket: vessel
 * positions, the trail each vessel leaves, and diagnostic logs.
 *
 * Switching instance clears everything and reconnects.
 */

import { useCallback, useEffect, useState } from 'react';
import { saveInstance } from '../../services/api';
import { WebSocketClient } from '../../services/websocketClient';
import { DiagnosticLog, LogWebSocketMessage, VesselPosition } from '../../types';

const MAX_TRAIL_POINTS = 50;
const MAX_LOGS_PER_LEVEL = 100;

const without = <V>(map: Map<string, V>, key: string): Map<string, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};

export const useInstanceTelemetry = (instance: string) => {
  const [vesselPositions, setVesselPositions] = useState<Map<string, VesselPosition>>(new Map());
  const [trails, setTrails] = useState<Map<string, [number, number][]>>(new Map());
  const [logs, setLogs] = useState<Record<number, DiagnosticLog[]>>({});

  const updateVesselPositions = useCallback((newData: VesselPosition[]) => {
    setVesselPositions(new Map(newData.map((v) => [v.vesselName, v])));

    setTrails((prev) => {
      const next = new Map(prev);
      newData.forEach((v) => {
        if (v.geoPoint?.latitude == null || v.geoPoint?.longitude == null) return;
        const point: [number, number] = [v.geoPoint.latitude, v.geoPoint.longitude];
        const existing = next.get(v.vesselName) ?? [];
        next.set(v.vesselName, [...existing, point].slice(-MAX_TRAIL_POINTS));
      });
      return next;
    });
  }, []);

  const addLog = useCallback((logMessage: LogWebSocketMessage) => {
    const log = logMessage.log;
    const level = log.status.level;
    setLogs((prev) => ({
      ...prev,
      [level]: [...(prev[level] ?? []), log].slice(-MAX_LOGS_PER_LEVEL),
    }));
  }, []);

  // The WebSocket stays open while the instance is selected.
  useEffect(() => {
    if (!instance) return;
    saveInstance(instance); // before connection, so client uses the right instance
    setVesselPositions(new Map());
    setTrails(new Map());
    setLogs({});
    const wsClient = new WebSocketClient(updateVesselPositions, addLog);
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [instance, updateVesselPositions, addLog]);

  /** Forgets every vessel and trail, as after the simulation was cleared. */
  const clearVessels = useCallback(() => {
    setVesselPositions(new Map());
    setTrails(new Map());
  }, []);

  /** Forgets one vessel and its trail, as after it was deleted. */
  const removeVessel = useCallback((vesselName: string) => {
    setTrails((prev) => without(prev, vesselName));
    setVesselPositions((prev) => without(prev, vesselName));
  }, []);

  const clearLogs = useCallback(() => setLogs({}), []);

  return { vesselPositions, trails, logs, clearVessels, removeVessel, clearLogs };
};
