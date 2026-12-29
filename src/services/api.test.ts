/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import {
  listScenarios,
  createScenario,
  deleteScenario,
  getScenario,
  updateScenario,
  listModels,
  deleteModel,
  saveAddress,
  getAddress,
  saveInstance,
  getInstance,
  saveMapCenter,
  loadMapCenter,
  startScenario,
  sendMASCommand,
  listAreas,
  listAreaSummaries,
  createArea,
  renameArea,
  deleteArea,
} from './api';

vi.mock('axios');
const mockedAxios = vi.mocked(axios, true);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('address helpers', () => {
  it('returns defaults when nothing is saved', () => {
    expect(getAddress()).toEqual({ ip: 'localhost', port: 5000 });
  });

  it('saves and retrieves address', () => {
    saveAddress('192.168.1.1', 8080);
    expect(getAddress()).toEqual({ ip: '192.168.1.1', port: 8080 });
  });

  it('saves and retrieves instance', () => {
    saveInstance('my-instance');
    expect(getInstance()).toBe('my-instance');
  });

  it('sends requests to the saved address', async () => {
    saveAddress('192.168.1.1', 8080);
    mockedAxios.get = vi.fn().mockResolvedValue({ data: { scenarios: [] } });
    await listScenarios();
    expect(mockedAxios.get).toHaveBeenCalledWith('http://192.168.1.1:8080/scenarios');
  });
});

describe('map centre', () => {
  it('saves and loads the centre', () => {
    saveMapCenter([1.5, 103.5]);
    expect(loadMapCenter()).toEqual([1.5, 103.5]);
  });

  it('is null when nothing or something unreadable is saved', () => {
    expect(loadMapCenter()).toBeNull();
    localStorage.setItem('mapCenter', '{not json');
    expect(loadMapCenter()).toBeNull();
    localStorage.setItem('mapCenter', '["a", 1]');
    expect(loadMapCenter()).toBeNull();
  });
});

describe('errors', () => {
  it("reports the backend's message when it sent one", async () => {
    const error = Object.assign(new Error('Request failed with status code 400'), {
      response: { data: { message: 'Scenario not found' } },
    });
    // Only this error is an Axios one, so other tests keep the plain-Error path.
    mockedAxios.isAxiosError = vi.fn(
      (e: unknown) => e === error
    ) as unknown as typeof mockedAxios.isAxiosError;
    mockedAxios.post = vi.fn().mockRejectedValue(error);
    await expect(startScenario('alpha', 'missing')).rejects.toThrow(
      'Failed to start scenario: Scenario not found'
    );
  });

  it('rejects without a request when no instance is given', async () => {
    await expect(sendMASCommand('', { cmdType: 1, vesselName: 'v' })).rejects.toThrow(
      'Instance is required'
    );
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });
});

describe('startScenario', () => {
  it("remembers the scenario's reference position as the map centre", async () => {
    mockedAxios.post = vi.fn().mockResolvedValue({
      data: { success: true, message: 'ok', referencePosition: { latitude: 2, longitude: 104, altitude: 0 } },
    });
    await startScenario('alpha', 'harbour');
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/instance\/alpha\/start-scenario$/),
      { scenario_name: 'harbour' }
    );
    expect(loadMapCenter()).toEqual([2, 104]);
  });
});

describe('listScenarios', () => {
  it('returns scenario names on success', async () => {
    mockedAxios.get = vi.fn().mockResolvedValue({
      data: { success: true, count: 2, scenarios: ['alpha', 'beta'] },
    });
    const result = await listScenarios();
    expect(result).toEqual(['alpha', 'beta']);
  });

  it('throws on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(listScenarios()).rejects.toThrow('Failed to fetch scenarios');
  });
});

describe('createScenario', () => {
  it('posts payload and returns response', async () => {
    const mockResponse = { success: true, message: 'created', scenario_id: 'abc' };
    mockedAxios.post = vi.fn().mockResolvedValue({ data: mockResponse });

    const result = await createScenario({ name: 'test-scenario' });
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/scenario'),
      { name: 'test-scenario' }
    );
    expect(result).toEqual(mockResponse);
  });

  it('throws on error', async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(createScenario({ name: 'test-scenario' })).rejects.toThrow(
      'Failed to create scenario: Network error'
    );
  });
});

describe('deleteScenario', () => {
  it('resolves on successful deletion', async () => {
    mockedAxios.delete = vi.fn().mockResolvedValue({ status: 200, data: { success: true } });
    await expect(deleteScenario('my-scenario')).resolves.toBeUndefined();
    expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringContaining('/scenario/my-scenario'));
  });

  it('throws when the server refuses', async () => {
    mockedAxios.delete = vi.fn().mockResolvedValue({
      status: 200,
      data: { success: false, message: 'in use' },
    });
    await expect(deleteScenario('busy')).rejects.toThrow("Failed to delete scenario 'busy': in use");
  });

  it('throws on error', async () => {
    mockedAxios.delete = vi.fn().mockRejectedValue(new Error('Not found'));
    await expect(deleteScenario('missing')).rejects.toThrow(
      "Failed to delete scenario 'missing': Not found"
    );
  });
});

describe('getScenario', () => {
  it('returns a scenario with agents as a Map', async () => {
    mockedAxios.get = vi.fn().mockResolvedValue({
      data: {
        data: {
          name: 'test',
          timeOfDay: '12:00',
          date: '2024-01-01',
          referencePosition: { latitude: 1.0, longitude: 103.0, altitude: 0 },
          agents: {
            vessel_1: { name: 'vessel_1', model: 'usv', position: { latitude: 1.0, longitude: 103.0, altitude: 0 }, heading: 0 },
          },
        },
      },
    });

    const result = await getScenario('test');
    expect(result).not.toBeNull();
    expect(result!.agents).toBeInstanceOf(Map);
    expect(result!.agents.get('vessel_1')?.model).toBe('usv');
  });

  it('handles missing agents gracefully', async () => {
    mockedAxios.get = vi.fn().mockResolvedValue({
      data: { data: { name: 'empty', timeOfDay: '', date: '', referencePosition: null } },
    });
    const result = await getScenario('empty');
    expect(result!.agents).toBeInstanceOf(Map);
    expect(result!.agents.size).toBe(0);
  });

  it('throws on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Not found'));
    await expect(getScenario('missing')).rejects.toThrow(
      "Failed to fetch scenario 'missing': Not found"
    );
  });
});

describe('updateScenario', () => {
  it('sends PUT and returns response', async () => {
    const mockResponse = { success: true, message: 'updated' };
    mockedAxios.put = vi.fn().mockResolvedValue({ data: mockResponse });

    const result = await updateScenario('my-scenario', { name: 'my-scenario' });
    expect(mockedAxios.put).toHaveBeenCalledWith(
      expect.stringContaining('/scenario/my-scenario'),
      { name: 'my-scenario' }
    );
    expect(result).toEqual(mockResponse);
  });
});

describe('listModels', () => {
  it('returns model names on success', async () => {
    mockedAxios.get = vi.fn().mockResolvedValue({
      data: { success: true, count: 1, models: ['usv_model'] },
    });
    const result = await listModels();
    expect(result).toEqual(['usv_model']);
  });

  it('throws on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(listModels()).rejects.toThrow('Failed to fetch models: Network error');
  });
});

// The backend serves DELETE /model/:name; ?name= answered 404.
describe('deleteModel', () => {
  it('sends the name in the path, encoded', async () => {
    mockedAxios.delete.mockResolvedValueOnce({ status: 200, data: { success: true } });
    await expect(deleteModel('my ship')).resolves.toBeUndefined();
    expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringMatching(/\/model\/my%20ship$/));
  });
});

it('deleteModel throws on error', async () => {
  mockedAxios.delete = vi.fn().mockRejectedValue(new Error('Not found'));
  await expect(deleteModel('missing')).rejects.toThrow("Failed to delete model 'missing': Not found");
});

it('encodes slashes so the name stays a single path segment', async () => {
  mockedAxios.delete = vi.fn().mockResolvedValue({ status: 200, data: {} });
  await deleteModel('a/b');
  expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringMatching(/\/model\/a%2Fb$/));
});

describe('listAreas', () => {
  it("asks for the instance's areas with their polygons", async () => {
    const areas = [
      { areaId: 1, instance: 'alpha', label: 'Harbour', occupancy: null, polygons: [] },
    ];
    mockedAxios.get = vi.fn().mockResolvedValue({ data: { success: true, count: 1, areas } });
    expect(await listAreas('alpha')).toEqual(areas);
    expect(mockedAxios.get).toHaveBeenCalledWith(expect.stringContaining('/areas'), {
      params: { instance: 'alpha', polygons: 'true' },
    });
  });

  it('throws on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(listAreas('alpha')).rejects.toThrow('Failed to load areas: Network error');
  });
});

describe('createArea', () => {
  const area = {
    instance: 'alpha',
    label: 'Harbour',
    occupancy: 80,
    polygons: [
      [
        { lat: 1, lon: 103 },
        { lat: 1, lon: 104 },
        { lat: 2, lon: 104 },
      ],
    ],
  };

  it('posts the area and returns it with its id', async () => {
    mockedAxios.post = vi.fn().mockResolvedValue({ data: { success: true, areaId: 7 } });
    expect(await createArea(area)).toEqual({ ...area, areaId: 7 });
    expect(mockedAxios.post).toHaveBeenCalledWith(expect.stringContaining('/areas'), area);
  });

  it('throws on error', async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(createArea(area)).rejects.toThrow('Failed to save area: Network error');
  });
});

it('listAreaSummaries returns the areas of every instance', async () => {
  const areas = [{ areaId: 1, instance: null, label: 'Harbour' }];
  mockedAxios.get = vi.fn().mockResolvedValue({ data: { success: true, count: 1, areas } });
  expect(await listAreaSummaries()).toEqual(areas);
  expect(mockedAxios.get).toHaveBeenCalledWith(expect.stringMatching(/\/areas$/));
});

describe('renameArea', () => {
  it('sends the new label', async () => {
    mockedAxios.patch = vi.fn().mockResolvedValue({ data: { success: true } });
    await renameArea(7, 'Dock');
    expect(mockedAxios.patch).toHaveBeenCalledWith(expect.stringMatching(/\/areas\/7$/), {
      label: 'Dock',
    });
  });

  it('throws on error', async () => {
    mockedAxios.patch = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(renameArea(7, 'Dock')).rejects.toThrow('Failed to rename area: Network error');
  });
});

describe('deleteArea', () => {
  it('deletes by id', async () => {
    mockedAxios.delete = vi.fn().mockResolvedValue({ data: { success: true } });
    await deleteArea(7);
    expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringMatching(/\/areas\/7$/));
  });

  it('throws on error', async () => {
    mockedAxios.delete = vi.fn().mockRejectedValue(new Error('Network error'));
    await expect(deleteArea(7)).rejects.toThrow('Failed to delete area: Network error');
  });
});
