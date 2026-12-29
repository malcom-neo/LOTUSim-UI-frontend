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
 * The controls shown at the top of the map while an area is drawn: a hint about
 * the shape in progress, and Undo, Add shape, Finish and Cancel.
 */

import React from 'react';
import { Box, Fab } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import UndoIcon from '@mui/icons-material/Undo';
import { LatLng, MapPill } from '../shared';
import { isCompleteShape, toAreaPolygon } from './areaUtils';

interface AreaDrawToolbarProps {
  /** The shapes drawn so far, the last one in progress. */
  shapes: LatLng[][];
  /** Whether the shapes can be saved as they are. */
  canFinish: boolean;
  onUndo: () => void;
  onAddShape: () => void;
  onFinish: () => void;
  onCancel: () => void;
}

export const AreaDrawToolbar: React.FC<AreaDrawToolbarProps> = ({
  shapes,
  canFinish,
  onUndo,
  onAddShape,
  onFinish,
  onCancel,
}) => {
  const currentShape = shapes[shapes.length - 1] ?? [];

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        zIndex: 1000,
      }}
    >
      <MapPill sx={{ fontSize: 14 }}>
        {toAreaPolygon(currentShape)
          ? `Shape ${shapes.length}: click on the map to add corners (${currentShape.length})`
          : 'An area cannot cross 180° longitude. Undo the last corner.'}
      </MapPill>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Fab
          variant="extended"
          size="small"
          onClick={onUndo}
          disabled={shapes.length === 1 && currentShape.length === 0}
        >
          <UndoIcon sx={{ mr: 0.5 }} />
          Undo
        </Fab>
        <Fab
          variant="extended"
          size="small"
          color="primary"
          onClick={onAddShape}
          disabled={!isCompleteShape(currentShape)}
          sx={{ whiteSpace: 'nowrap' }}
        >
          <AddIcon sx={{ mr: 0.5 }} />
          Add shape
        </Fab>
        <Fab variant="extended" size="small" color="success" onClick={onFinish} disabled={!canFinish}>
          <CheckIcon sx={{ mr: 0.5 }} />
          Finish
        </Fab>
        <Fab variant="extended" size="small" onClick={onCancel}>
          <CloseIcon sx={{ mr: 0.5 }} />
          Cancel
        </Fab>
      </Box>
    </Box>
  );
};
