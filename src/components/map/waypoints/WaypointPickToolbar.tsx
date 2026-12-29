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
 * The controls shown at the right of the map while waypoints are picked: Add
 * Waypoint, the count so far, Done and Cancel.
 */

import React from 'react';
import { Box, Fab } from '@mui/material';
import AddLocationAltIcon from '@mui/icons-material/AddLocationAlt';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { MapPill } from '../shared';

interface WaypointPickToolbarProps {
  count: number;
  /** Whether the next click on the map places a waypoint. */
  isPlacing: boolean;
  onStartPlacing: () => void;
  onDone: () => void;
  onCancel: () => void;
}

export const WaypointPickToolbar: React.FC<WaypointPickToolbarProps> = ({
  count,
  isPlacing,
  onStartPlacing,
  onDone,
  onCancel,
}) => (
  <Box
    sx={{
      position: 'absolute',
      right: 16,
      top: '50%',
      transform: 'translateY(-50%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 1.5,
      zIndex: 1000,
    }}
  >
    <Fab
      variant="extended"
      color={isPlacing ? 'secondary' : 'primary'}
      onClick={onStartPlacing}
      disabled={isPlacing}
      sx={{ whiteSpace: 'nowrap' }}
    >
      <AddLocationAltIcon sx={{ mr: 1 }} />
      {isPlacing ? 'Click map…' : 'Add Waypoint'}
    </Fab>

    {count > 0 && (
      <MapPill translucent sx={{ padding: '4px 12px', fontSize: 12 }}>
        {count} {count === 1 ? 'waypoint' : 'waypoints'}
      </MapPill>
    )}

    <Fab
      variant="extended"
      color="success"
      size="small"
      onClick={onDone}
      sx={{ whiteSpace: 'nowrap' }}
    >
      <CheckIcon sx={{ mr: 0.5 }} />
      Done
    </Fab>

    <Fab variant="extended" size="small" onClick={onCancel} sx={{ whiteSpace: 'nowrap' }}>
      <CloseIcon sx={{ mr: 0.5 }} />
      Cancel
    </Fab>
  </Box>
);
