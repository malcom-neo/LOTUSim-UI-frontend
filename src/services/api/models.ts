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
 * *******************************   MODELS APIs   ************************************
 * ************************************************************************************
 * These APIs handle all the assets (3D models, images) used for vessels.
 */

import axios from 'axios';
import { LotusimDefaults, SensorSummary } from '../../types';
import { httpUrl, request } from './client';

interface ModelsResponse {
  success: boolean;
  count: number;
  models: string[];
}

/** GET /models: names of the available vessel models. */
export const listModels = async (): Promise<string[]> => {
  const data = await request('fetch models', () => axios.get<ModelsResponse>(httpUrl('/models')));
  return data.models;
};

interface PowerSummary {
  name: string;
  type: string;
  details?: Record<string, string>;
}

export interface ModelInfo {
  sensors: SensorSummary[];
  powerProviders: PowerSummary[];
}

/** GET /model/:name/info: the sensors and power providers defined in the model's SDF. */
export const getModelInfo = async (name: string): Promise<ModelInfo> =>
  request(`fetch info of model '${name}'`, () =>
    axios.get<ModelInfo>(httpUrl(`/model/${encodeURIComponent(name)}/info`))
  );

/** GET /defaults: the sensor and power provider types, with their default values. */
export const getDefaults = async (): Promise<LotusimDefaults> =>
  request('fetch the sensor and power defaults', () =>
    axios.get<LotusimDefaults>(httpUrl('/defaults'))
  );

/** URL of a model's preview image. */
export const modelPreviewUrl = (modelName: string): string =>
  httpUrl(`/models/${modelName}/preview`);

/**
 * POST /model, then POST /upload
 * Creates the model's files, then uploads its STL mesh and preview image.
 */
export const createModel = async (
  requestBody: Record<string, unknown>,
  stlFile: File,
  image: File
): Promise<void> => {
  await request('create model files', () => axios.post(httpUrl('/model'), requestBody));

  const formData = new FormData();
  formData.append('stlFile', stlFile);
  formData.append('image', image);
  formData.append('modelName', requestBody.modelName as string);
  await request('upload model STL and image', () => axios.post(httpUrl('/upload'), formData));
};

/** DELETE /model/:name */
export const deleteModel = async (name: string): Promise<void> => {
  await request(`delete model '${name}'`, () =>
    axios.delete(httpUrl(`/model/${encodeURIComponent(name)}`))
  );
};
