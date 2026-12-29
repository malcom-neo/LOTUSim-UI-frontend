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
 * The dark rounded labels shown over the map: hints, counts, coordinates.
 */

import React from 'react';
import { Box, SxProps, Theme } from '@mui/material';

interface MapPillProps {
  children: React.ReactNode;
  /** Lets more of the map show through. */
  translucent?: boolean;
  sx?: SxProps<Theme>;
}

/** A label over the map. It lets clicks through to the map. */
export const MapPill: React.FC<MapPillProps> = ({ children, translucent = false, sx = [] }) => (
  <Box
    sx={[
      {
        background: `rgba(15, 23, 42, ${translucent ? 0.75 : 0.85})`,
        color: '#e2e8f0',
        padding: '6px 16px',
        borderRadius: '20px',
        fontSize: 13,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {children}
  </Box>
);

/** An instruction centred at the top of the map. */
export const MapHint: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MapPill
    sx={{
      position: 'absolute',
      top: 16,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 1000,
    }}
  >
    {children}
  </MapPill>
);
