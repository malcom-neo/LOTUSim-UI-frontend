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
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SaveAreaDialog } from './SaveAreaDialog';

const onClose = vi.fn();
const onSave = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  onSave.mockResolvedValue(true);
  render(<SaveAreaDialog open onClose={onClose} onSave={onSave} />);
});

const saveButton = () => screen.getByRole('button', { name: 'Save' });

describe('SaveAreaDialog', () => {
  it('needs a label', async () => {
    expect(saveButton()).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Label/), '  ');
    expect(saveButton()).toBeDisabled();
  });

  it('saves the trimmed label, with a null occupancy when it is empty', async () => {
    await userEvent.type(screen.getByLabelText(/Label/), ' Harbour ');
    await userEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith('Harbour', null);
  });

  it('saves the occupancy as a number', async () => {
    await userEvent.type(screen.getByLabelText(/Label/), 'Harbour');
    await userEvent.type(screen.getByLabelText(/Occupancy/), '80');
    await userEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith('Harbour', 80);
  });

  it.each(['101', '-1', '5.5', 'abc'])('refuses the occupancy %s', async (value) => {
    await userEvent.type(screen.getByLabelText(/Label/), 'Harbour');
    await userEvent.type(screen.getByLabelText(/Occupancy/), value);
    expect(saveButton()).toBeDisabled();
  });

  it('keeps what was typed when saving fails', async () => {
    onSave.mockResolvedValue(false);
    await userEvent.type(screen.getByLabelText(/Label/), 'Harbour');
    await userEvent.click(saveButton());
    expect(screen.getByLabelText(/Label/)).toHaveValue('Harbour');
    expect(saveButton()).toBeEnabled();
  });
});
