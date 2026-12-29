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
 * *********************************   AREA APIs   ************************************
 * ************************************************************************************
 *
 * Labelled areas of interest drawn on the map. Each belongs to one simulation instance.
 */

import axios from 'axios';
import { Area, AreaSummary } from '../../types';
import { httpUrl, request } from './client';

interface AreasResponse<T> {
  success: boolean;
  count: number;
  areas: T[];
}

/**
 * GET /areas
 * Returns the saved areas of every instance, without their polygons, newest first.
 */
export const listAreaSummaries = async (): Promise<AreaSummary[]> => {
  const data = await request('load areas', () =>
    axios.get<AreasResponse<AreaSummary>>(httpUrl('/areas'))
  );
  return data.areas;
};

/**
 * GET /areas?instance=<name>&polygons=true
 * Returns the instance's saved areas with their polygons, newest first.
 */
export const listAreas = async (instance: string): Promise<Area[]> => {
  const data = await request('load areas', () =>
    axios.get<AreasResponse<Area>>(httpUrl('/areas'), {
      params: { instance, polygons: 'true' },
    })
  );
  return data.areas;
};

/**
 * POST /areas
 * Saves an area and returns it with the id the backend gave it.
 */
export const createArea = async (area: Omit<Area, 'areaId'>): Promise<Area> => {
  const data = await request('save area', () =>
    axios.post<{ success: boolean; areaId: number }>(httpUrl('/areas'), area)
  );
  return { ...area, areaId: data.areaId };
};

/**
 * PATCH /areas/:id
 * Changes the area's label.
 */
export const renameArea = async (areaId: number, label: string): Promise<void> => {
  await request('rename area', () => axios.patch(httpUrl(`/areas/${areaId}`), { label }));
};

/**
 * DELETE /areas/:id
 * Deletes the area and its polygons.
 */
export const deleteArea = async (areaId: number): Promise<void> => {
  await request('delete area', () => axios.delete(httpUrl(`/areas/${areaId}`)));
};
