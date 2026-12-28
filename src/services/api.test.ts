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

  it('returns null on error', async () => {
    mockedAxios.post = vi.fn().mockRejectedValue(new Error('Network error'));
    const result = await createScenario({ name: 'test-scenario' });
    expect(result).toBeNull();
  });
});

describe('deleteScenario', () => {
  it('returns true on successful deletion', async () => {
    mockedAxios.delete = vi.fn().mockResolvedValue({ status: 200, data: { success: true } });
    const result = await deleteScenario('my-scenario');
    expect(result).toBe(true);
    expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringContaining('/scenario/my-scenario'));
  });

  it('returns false on error', async () => {
    mockedAxios.delete = vi.fn().mockRejectedValue(new Error('Not found'));
    const result = await deleteScenario('missing');
    expect(result).toBe(false);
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

  it('returns null on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Not found'));
    const result = await getScenario('missing');
    expect(result).toBeNull();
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

  it('returns empty array on error', async () => {
    mockedAxios.get = vi.fn().mockRejectedValue(new Error('Network error'));
    const result = await listModels();
    expect(result).toEqual([]);
  });
});

// The backend serves DELETE /model/:name; ?name= answered 404.
describe('deleteModel', () => {
  it('sends the name in the path, encoded', async () => {
    mockedAxios.delete.mockResolvedValueOnce({ status: 200, data: { success: true } });
    expect(await deleteModel('my ship')).toBe(true);
    expect(mockedAxios.delete).toHaveBeenCalledWith(expect.stringMatching(/\/model\/my%20ship$/));
  });
});

it('returns false on error', async () => {
  mockedAxios.delete = vi.fn().mockRejectedValue(new Error('Not found'));
  expect(await deleteModel('missing')).toBe(false);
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
