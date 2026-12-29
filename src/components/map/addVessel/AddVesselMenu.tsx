/*
 * Copyright (c) 2025 Naval Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * https://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Button,
  TextField,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  FormHelperText,
  Box,
  Typography,
  FormGroup,
  SelectChangeEvent,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { Agent, GeoPoint, VesselPosition } from '../../../types';
import { listModels } from '../../../services/api';
import { useAgentDraft } from './useAgentDraft';
import { VesselRenderingSection } from './VesselRenderingSection';
import { VesselPhysicsSection } from './VesselPhysicsSection';
import { VesselWaypointSection } from './VesselWaypointSection';

const InputField = ({
  label,
  value,
  onChange,
  error,
  helperText,
}: {
  label: string;
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: boolean;
  helperText?: string;
}) => (
  <TextField
    label={label}
    variant="outlined"
    value={value}
    onChange={onChange}
    fullWidth
    sx={{ mb: 2 }}
    error={error}
    helperText={helperText}
  />
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
  error,
  helperText,
}: {
  label: string;
  value: string;
  onChange: (e: SelectChangeEvent<string>) => void;
  options: string[];
  error?: boolean;
  helperText?: string;
}) => (
  <FormControl fullWidth sx={{ mb: 2 }} error={error}>
    <InputLabel>{label}</InputLabel>
    <Select value={value} onChange={onChange}>
      <MenuItem value="">
        <em>None</em>
      </MenuItem>
      {options.map((option, index) => (
        <MenuItem key={index} value={option}>
          {option}
        </MenuItem>
      ))}
    </Select>
    {helperText && <FormHelperText>{helperText}</FormHelperText>}
  </FormControl>
);

const PositionFields = ({
  position,
  onChange,
}: {
  position: VesselPosition;
  onChange: (e: React.ChangeEvent<HTMLInputElement>, field: keyof GeoPoint | 'heading') => void;
}) => (
  <Grid container spacing={2}>
    {(['latitude', 'longitude', 'altitude'] as Array<keyof GeoPoint>).map((field) => (
      <Grid key={field} size={{ xs: 12, md: 6 }}>
        <InputField
          label={field.charAt(0).toUpperCase() + field.slice(1)}
          value={position.geoPoint?.[field] ?? 0}
          onChange={(e) => onChange(e, field)}
        />
      </Grid>
    ))}
    <Grid size={{ xs: 12, md: 6 }}>
      <InputField
        label="Heading"
        value={position.heading ?? 0}
        onChange={(e) => onChange(e, 'heading')}
      />
    </Grid>
  </Grid>
);

interface AddVesselMenuProps {
  open: boolean;
  onClose: () => void;
  onAddVessel: (agent: Agent) => void;
  clickedLatLng: { lat: number; lng: number } | null;
  initialHeading?: number;
  initialAgent?: Agent;
  onEnterWaypointPickMode?: (
    initialWaypoints: { lat: number; lng: number }[],
    loop: boolean,
    onDone: (wps: { lat: number; lng: number }[]) => void
  ) => void;
}

export const AddVesselMenu: React.FC<AddVesselMenuProps> = ({
  open,
  onClose,
  onAddVessel,
  clickedLatLng,
  initialHeading = 0,
  initialAgent,
  onEnterWaypointPickMode,
}) => {
  const [formErrors, setFormErrors] = useState<{ model?: string; vesselName?: string }>({});
  const [modelList, setModelList] = useState<string[]>([]);
  const {
    draft,
    vesselPosition,
    physicsModes,
    physicsConfig,
    initState,
    initStateOptions,
    setModel,
    setName,
    setPositionField,
    handleRenderToggle,
    setRendererType,
    setPublishRender,
    handlePhysicsToggle,
    handleModeChange,
    handlePhysicsConfigChange,
    handleInitStateChange,
    handleWaypointToggle,
    patchWaypoint,
  } = useAgentDraft({ initialAgent, clickedLatLng, initialHeading });

  useEffect(() => {
    listModels()
      .then(setModelList)
      .catch((err) => console.error('Error fetching models:', err));
  }, []);

  const handleAddVessel = () => {
    const errors: { model?: string; vesselName?: string } = {};
    if (!draft.model) errors.model = 'Model is required';
    if (!draft.name.trim()) errors.vesselName = 'Vessel name is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    onAddVessel(new Agent(draft));
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth keepMounted>
      <DialogContent sx={{ overflowX: 'hidden', overflowY: 'auto' }}>
        <Typography variant="h6" fontWeight="bold" mb={1}>
          Vessel Info
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <SelectField
              label="Model"
              value={draft.model}
              onChange={(e) => {
                setModel(e.target.value);
                if (e.target.value) setFormErrors((prev) => ({ ...prev, model: undefined }));
              }}
              options={modelList}
              error={!!formErrors.model}
              helperText={formErrors.model}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <InputField
              label="Vessel Name"
              value={draft.name}
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim())
                  setFormErrors((prev) => ({ ...prev, vesselName: undefined }));
              }}
              error={!!formErrors.vesselName}
              helperText={formErrors.vesselName}
            />
          </Grid>
        </Grid>

        <Typography variant="h6" fontWeight="bold" mt={2} mb={1}>
          Position
        </Typography>
        <PositionFields
          position={vesselPosition}
          onChange={(e, field) => setPositionField(field, e.target.value)}
        />

        <Typography variant="h6" fontWeight="bold" mt={3} mb={1}>
          Lotusim Plugin Params
        </Typography>
        <FormGroup>
          <VesselRenderingSection
            enabled={!!draft.renderInterface?.enabled}
            onToggle={handleRenderToggle}
            rendererType={draft.renderInterface?.rendererType ?? ''}
            onRendererTypeChange={setRendererType}
            publishRender={draft.renderInterface?.publishRender ?? false}
            onPublishRenderChange={setPublishRender}
          />
          <VesselPhysicsSection
            enabled={!!draft.physicsInterface}
            onToggle={handlePhysicsToggle}
            modes={physicsModes}
            onModeChange={handleModeChange}
            config={physicsConfig}
            onConfigChange={handlePhysicsConfigChange}
            initState={initState}
            onInitStateChange={handleInitStateChange}
            initStateOptions={initStateOptions}
          />
          <VesselWaypointSection
            state={draft.waypointInterface}
            onChange={patchWaypoint}
            onToggle={handleWaypointToggle}
            onEnterPickMode={onEnterWaypointPickMode}
          />
        </FormGroup>

        <Box display="flex" gap={2} mt={4}>
          <Button variant="contained" color="primary" onClick={handleAddVessel} sx={{ flex: 1 }}>
            {initialAgent ? 'Save Changes' : 'Add Vessel'}
          </Button>
          <Button variant="outlined" color="secondary" onClick={onClose} sx={{ flex: 1 }}>
            Cancel
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
