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
 * *****************************   DATABASE DASHBOARD   *******************************
 * ************************************************************************************
 *
 * The "Maps" tab: lists the areas stored in the backend's database, one table per
 * simulation instance, whether or not the instance is running.
 *
 * Features:
 * - Changes an area's label.
 * - Deletes an area, after confirmation.
 */

import * as React from 'react';
import {
  Alert,
  Box,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

import Header from '../common/Header';
import { deleteArea, listAreaSummaries, renameArea } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { AreaSummary } from '../../types';
import { RenameAreaDialog } from './RenameAreaDialog';

/** Areas per instance: instances by name, then the areas that have none. */
const groupByInstance = (areas: AreaSummary[]): [string | null, AreaSummary[]][] => {
  const groups = new Map<string | null, AreaSummary[]>();
  for (const area of areas) groups.set(area.instance, [...(groups.get(area.instance) ?? []), area]);
  return [...groups].sort(([a], [b]) => {
    if (a === null) return 1;
    if (b === null) return -1;
    return a.localeCompare(b);
  });
};

/** The backend sends UTC without a zone marker; shows it in local time. */
const formatCreatedAt = (createdAt: string): string =>
  new Date(`${createdAt.replace(' ', 'T')}Z`).toLocaleString();

const errorText = (err: unknown): string => (err instanceof Error ? err.message : 'Unknown error');

export const DatabaseDashboard: React.FC = () => {
  const [areas, setAreas] = React.useState<AreaSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const { showError } = useToast();
  const [renaming, setRenaming] = React.useState<AreaSummary | null>(null);

  React.useEffect(() => {
    listAreaSummaries()
      .then(setAreas)
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleRename = async (area: AreaSummary, label: string) => {
    try {
      await renameArea(area.areaId, label);
      setAreas((prev) => prev.map((a) => (a.areaId === area.areaId ? { ...a, label } : a)));
      setRenaming(null);
    } catch (err) {
      showError(errorText(err));
    }
  };

  const handleDelete = async (area: AreaSummary) => {
    const owner = area.instance === null ? '' : ` of instance "${area.instance}"`;
    if (!window.confirm(`Delete area "${area.label}" (id ${area.areaId})${owner}?`)) return;
    try {
      await deleteArea(area.areaId);
      setAreas((prev) => prev.filter((a) => a.areaId !== area.areaId));
    } catch (err) {
      showError(errorText(err));
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <Header title="Lotusim" />

      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
            <CircularProgress />
          </Box>
        ) : areas.length === 0 ? (
          !error && (
            <Typography variant="h6" sx={{ color: 'white', textAlign: 'center', mt: 10 }}>
              No areas saved yet. With a simulation running, right-click the Home map and choose
              Draw Area to add one.
            </Typography>
          )
        ) : (
          groupByInstance(areas).map(([instance, instanceAreas]) => {
            const title = instance === null ? 'No instance' : `Instance: ${instance}`;
            return (
              <Box key={title} component="section" aria-label={title} sx={{ mb: 4 }}>
                <Typography variant="h6" sx={{ color: 'white', mb: 1 }}>
                  {title}
                </Typography>
                {instance === null && (
                  <Typography variant="body2" sx={{ color: 'white', mb: 1 }}>
                    Saved before areas belonged to an instance, so no map shows them.
                  </Typography>
                )}
                <TableContainer component={Paper}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>ID</TableCell>
                        <TableCell>Label</TableCell>
                        <TableCell>Occupancy</TableCell>
                        <TableCell>Shapes</TableCell>
                        <TableCell>Saved</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {instanceAreas.map((area) => (
                        <TableRow key={area.areaId} hover>
                          <TableCell>{area.areaId}</TableCell>
                          <TableCell>{area.label}</TableCell>
                          <TableCell>{area.occupancy ?? 'Unknown'}</TableCell>
                          <TableCell>{area.polygonCount}</TableCell>
                          <TableCell>{formatCreatedAt(area.createdAt)}</TableCell>
                          <TableCell align="right">
                            <Tooltip title="Change label">
                              <IconButton size="small" onClick={() => setRenaming(area)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete area">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDelete(area)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            );
          })
        )}
      </Box>

      {renaming && (
        <RenameAreaDialog
          key={renaming.areaId}
          currentLabel={renaming.label}
          onClose={() => setRenaming(null)}
          onRename={(label) => handleRename(renaming, label)}
        />
      )}
    </Box>
  );
};
