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
 * Shared plumbing for the REST API modules: server URLs and error handling.
 *
 * Every API function follows one rule: it resolves with the data on success and
 * throws an Error whose message reads "Failed to <action>: <reason>" otherwise.
 * The reason is the backend's own message when it sent one.
 */

import axios from 'axios';
import { getAddress } from './settings';

/** Full HTTP URL of a backend path, such as '/scenarios', for the saved address. */
export const httpUrl = (path: string): string => {
  const { ip, port } = getAddress();
  return `http://${ip}:${port}${path}`;
};

/** WebSocket URL of the backend, for the saved address. */
export const wsUrl = (): string => {
  const { ip, port } = getAddress();
  return `ws://${ip}:${port}`;
};

/** Path of an endpoint of a running instance, such as '/instance/alpha/vessels'. */
export const instancePath = (instance: string, path: string): string => {
  if (!instance) throw new Error('Instance is required');
  return `/instance/${instance}${path}`;
};

/** The backend's message when it sent one, else the error's own message. */
const errorDetail = (error: unknown): string => {
  const responseMessage =
    axios.isAxiosError(error) && (error.response?.data as { message?: string } | undefined)?.message;
  return responseMessage || (error instanceof Error ? error.message : 'Unknown error');
};

/**
 * Sends a request and returns the response body.
 *
 * @param action - What the request does, for the error message: "fetch scenarios".
 * @param send - Makes the request, such as `() => axios.get(httpUrl('/scenarios'))`.
 * @throws Error "Failed to <action>: <reason>" when the request fails.
 */
export const request = async <T>(action: string, send: () => Promise<{ data: T }>): Promise<T> => {
  try {
    const { data } = await send();
    return data;
  } catch (error) {
    console.error(`Failed to ${action}:`, error);
    throw new Error(`Failed to ${action}: ${errorDetail(error)}`, { cause: error });
  }
};
