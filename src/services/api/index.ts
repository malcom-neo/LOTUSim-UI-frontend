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
 * *******************************   REST API CLIENT   ********************************
 * ************************************************************************************
 *
 * TypeScript wrappers around the backend REST APIs, one module per domain.
 *
 * - All HTTP calls made to the server go through `request()` in ./client.
 * - Every function resolves with the data, or throws an Error whose message
 *   reads "Failed to <action>: <reason>"; none signals failure by returning
 *   null, false or an empty list.
 * - Local storage holds the server address and active instance (./settings).
 */

export * from './settings';
export { httpUrl, wsUrl } from './client';
export * from './scenarios';
export * from './models';
export * from './instances';
export * from './simulation';
export * from './areas';
