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
 * Settings kept in the browser's local storage: the server address, the active
 * instance, and where the map was last centred.
 *
 * Local storage is the only copy: every read goes to it, so a change made
 * anywhere is seen everywhere.
 */

const DEFAULT_IP = 'localhost';
const DEFAULT_PORT = 5000;

export const saveAddress = (ip: string, port: number) => {
  localStorage.setItem('ip', ip);
  localStorage.setItem('port', port.toString());
};

export const getAddress = (): { ip: string; port: number } => {
  const ip = localStorage.getItem('ip') || DEFAULT_IP;
  const port = parseInt(localStorage.getItem('port') || DEFAULT_PORT.toString(), 10);
  return { ip, port };
};

export const saveInstance = (instance: string) => {
  localStorage.setItem('instance', instance);
};

export const getInstance = (): string => {
  return localStorage.getItem('instance') || '';
};

/** Remembers where the map should open, as [latitude, longitude]. */
export const saveMapCenter = (center: [number, number]) => {
  localStorage.setItem('mapCenter', JSON.stringify(center));
};

/** The saved map centre, or null when none is saved or it cannot be read. */
export const loadMapCenter = (): [number, number] | null => {
  const saved = localStorage.getItem('mapCenter');
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) &&
      parsed.length === 2 &&
      parsed.every((v) => typeof v === 'number')
      ? (parsed as [number, number])
      : null;
  } catch {
    return null;
  }
};
