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
 * The sidebar's list of live vessels: each shows its position, which flies the
 * map there when clicked, and expands to show its sensors and power.
 */

import React, { useState } from 'react';
import { Box, Collapse, Typography, LinearProgress } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { VesselPosition } from '../../types';

interface VesselListProps {
  vesselPositions: Map<string, VesselPosition>;
  onFlyTo: (coords: [number, number]) => void;
}

export const VesselList: React.FC<VesselListProps> = ({ vesselPositions, onFlyTo }) => {
  const [expandedVessel, setExpandedVessel] = useState<string | null>(null);

  const toggleVesselExpanded = (name: string) => {
    setExpandedVessel((prev) => (prev === name ? null : name));
  };

  return (
    <Box
      sx={{
        width: '100%',
        flexGrow: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
      }}
    >
      {vesselPositions.size === 0 ? (
        <Typography variant="caption" color="text.secondary">
          No vessels active
        </Typography>
      ) : (
        Array.from(vesselPositions.entries()).map(([name, vessel]) => {
          const lat = vessel.geoPoint?.latitude;
          const lng = vessel.geoPoint?.longitude;
          const hasCoords = lat !== undefined && lng !== undefined;
          const isExpanded = expandedVessel === name;

          const sensors = vessel.sensors ?? [];
          const powerProviders = (vessel.power?.providers ?? []).map((p) => ({
            name: p.name,
            type: p.type,
            soc: p.soc * 100, // convert 0–1 fraction to a 0–100 percentage for display
          }));

          return (
            <Box key={name} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  py: 0.5,
                  '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' },
                }}
                onClick={() => toggleVesselExpanded(name)}
              >
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  {name}
                </Typography>
                {isExpanded ? (
                  <ExpandLessIcon fontSize="small" />
                ) : (
                  <ExpandMoreIcon fontSize="small" />
                )}
              </Box>

              {hasCoords ? (
                <Typography
                  variant="caption"
                  color="primary"
                  sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                  onClick={() => onFlyTo([lat!, lng!])}
                >
                  {lat!.toFixed(5)}, {lng!.toFixed(5)}
                </Typography>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Position unavailable
                </Typography>
              )}

              <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                <Box
                  sx={{
                    mt: 1,
                    mb: 1,
                    pl: 1.5,
                    borderLeft: '2px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 600, display: 'block' }}>
                      Sensors
                    </Typography>
                    {sensors.length === 0 ? (
                      <Typography variant="caption" color="text.secondary">
                        No sensors onboard
                      </Typography>
                    ) : (
                      sensors.map((s) => (
                        <Typography key={s.name} variant="caption" sx={{ display: 'block' }}>
                          {s.name} ({s.type})
                        </Typography>
                      ))
                    )}
                  </Box>

                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 600, display: 'block' }}>
                      Power
                    </Typography>
                    {powerProviders.length === 0 ? (
                      <Typography variant="caption" color="text.secondary">
                        No power data available
                      </Typography>
                    ) : (
                      powerProviders.map((p) => (
                        <Box key={p.name} sx={{ mb: 0.5 }}>
                          <Typography variant="caption" sx={{ display: 'block' }}>
                            {p.name} ({p.type}) — {p.soc.toFixed(0)}%
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={p.soc}
                            sx={{ height: 4, borderRadius: 2 }}
                          />
                        </Box>
                      ))
                    )}
                  </Box>
                </Box>
              </Collapse>
            </Box>
          );
        })
      )}
    </Box>
  );
};
