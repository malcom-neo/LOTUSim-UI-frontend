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
 * The map's waypoint-picking mode, entered from the Add Vessel dialog: the user
 * places a vessel's waypoints on the map, then hands them back with Done.
 */

import { useState } from 'react';
import { LatLng } from '../shared';

type WaypointPick = {
  waypoints: LatLng[];
  loop: boolean;
  onDone: (wps: LatLng[]) => void;
};

/** @param onModeChange - Told when the mode starts (true) and ends (false). */
export const useWaypointPick = (onModeChange?: (active: boolean) => void) => {
  // null when not picking.
  const [pick, setPick] = useState<WaypointPick | null>(null);
  // Whether the next click on the map places a waypoint.
  const [isPlacing, setIsPlacing] = useState(false);

  const enter = (waypoints: LatLng[], loop: boolean, onDone: (wps: LatLng[]) => void) => {
    setPick({ waypoints, loop, onDone });
    setIsPlacing(false);
    onModeChange?.(true);
  };

  const place = (lat: number, lng: number) => {
    setPick((prev) => (prev ? { ...prev, waypoints: [...prev.waypoints, { lat, lng }] } : null));
    setIsPlacing(false);
  };

  const end = () => {
    setPick(null);
    setIsPlacing(false);
    onModeChange?.(false);
  };

  const done = () => {
    pick?.onDone(pick.waypoints);
    end();
  };

  return {
    pick,
    isPlacing,
    enter,
    startPlacing: () => setIsPlacing(true),
    place,
    done,
    cancel: end,
  };
};
