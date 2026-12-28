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
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../../context/ToastContext';
import { DatabaseDashboard } from './DatabaseDashboard';
import { deleteArea, listAreaSummaries, renameArea } from '../../services/api';

vi.mock('../../services/api', () => ({
  listAreaSummaries: vi.fn(),
  renameArea: vi.fn(),
  deleteArea: vi.fn(),
}));

const area = (areaId: number, instance: string | null, label: string) => ({
  areaId,
  instance,
  label,
  occupancy: null,
  createdAt: '2026-12-21 10:42:07',
  polygonCount: 1,
});

const row = (label: string) => screen.getByText(label).closest('tr') as HTMLElement;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.mocked(listAreaSummaries).mockResolvedValue([
    area(3, 'bravo', 'Harbour'),
    area(2, 'alpha', 'Reef'),
    area(1, null, 'Dock'),
  ]);
  vi.mocked(renameArea).mockResolvedValue(undefined);
  vi.mocked(deleteArea).mockResolvedValue(undefined);
  render(
    <MemoryRouter>
      <ToastProvider>
        <DatabaseDashboard />
      </ToastProvider>
    </MemoryRouter>
  );
  await screen.findByText('Harbour');
});

describe('DatabaseDashboard', () => {
  it('lists the areas under their instance, those without one last', () => {
    const sections = screen.getAllByRole('region');
    expect(sections.map((s) => s.getAttribute('aria-label'))).toEqual([
      'Instance: alpha',
      'Instance: bravo',
      'No instance',
    ]);
    expect(within(sections[1]).getByText('Harbour')).toBeInTheDocument();
    expect(within(sections[1]).queryByText('Reef')).not.toBeInTheDocument();
  });

  it('changes a label', async () => {
    await userEvent.click(within(row('Harbour')).getByRole('button', { name: 'Change label' }));
    const input = screen.getByLabelText(/Label/, { selector: 'input' });
    await userEvent.clear(input);
    await userEvent.type(input, ' Port ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(renameArea).toHaveBeenCalledWith(3, 'Port');
    expect(await screen.findByText('Port')).toBeInTheDocument();
  });

  it('deletes an area after confirmation', async () => {
    await userEvent.click(within(row('Reef')).getByRole('button', { name: 'Delete area' }));
    expect(deleteArea).toHaveBeenCalledWith(2);
    await waitFor(() => expect(screen.queryByText('Reef')).not.toBeInTheDocument());
  });

  it('keeps the area when the confirmation is refused', async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    await userEvent.click(within(row('Reef')).getByRole('button', { name: 'Delete area' }));
    expect(deleteArea).not.toHaveBeenCalled();
  });

  it('keeps the area and shows the error when deleting fails', async () => {
    vi.mocked(deleteArea).mockRejectedValue(new Error('Failed to delete area: Network error'));
    await userEvent.click(within(row('Reef')).getByRole('button', { name: 'Delete area' }));
    expect(await screen.findByText('Failed to delete area: Network error')).toBeInTheDocument();
    expect(screen.getByText('Reef')).toBeInTheDocument();
  });
});
