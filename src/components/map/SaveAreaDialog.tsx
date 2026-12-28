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
 * Asks for the label and the optional occupancy of the drawn shapes, then saves them.
 * The parent closes it once saved; it stays open when saving fails, so nothing is lost.
 */

import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';

interface SaveAreaDialogProps {
  open: boolean;
  /** Goes back to the drawing. */
  onClose: () => void;
  /** Resolves to true once the area is saved. */
  onSave: (label: string, occupancy: number | null) => Promise<boolean>;
}

const isValidOccupancy = (value: string): boolean =>
  value === '' || (/^\d+$/.test(value) && Number(value) <= 100);

export const SaveAreaDialog: React.FC<SaveAreaDialogProps> = ({ open, onClose, onSave }) => {
  const [label, setLabel] = useState('');
  const [occupancy, setOccupancy] = useState('');
  const [saving, setSaving] = useState(false);

  const occupancyValid = isValidOccupancy(occupancy.trim());
  const canSave = label.trim() !== '' && occupancyValid && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const value = occupancy.trim();
      await onSave(label.trim(), value === '' ? null : Number(value));
    } finally {
      setSaving(false);
    }
  };

  const saveOnEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>Save Area</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          required
          margin="dense"
          label="Label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={saveOnEnter}
        />
        <TextField
          fullWidth
          margin="dense"
          label="Occupancy"
          value={occupancy}
          onChange={(e) => setOccupancy(e.target.value)}
          onKeyDown={saveOnEnter}
          error={!occupancyValid}
          helperText="Whole number from 0 (free) to 100 (fully occupied). Leave empty if unknown."
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Back
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={!canSave}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
