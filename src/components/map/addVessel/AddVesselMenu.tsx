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
import { Agent, LotusimDefaults } from '../../../types';
import { getDefaults, listModels } from '../../../services/api';
import { POSITION_FIELDS, PositionField, PositionText, useAgentDraft } from './useAgentDraft';
import { VesselRenderingSection } from './VesselRenderingSection';
import { VesselPhysicsSection } from './VesselPhysicsSection';
import { VesselWaypointSection } from './VesselWaypointSection';
import { VesselPowerSection } from './VesselPowerSection';
import { getPowerError, hasActiveProvider } from './powerUtils';
import { VesselSensorsSection } from './VesselSensorsSection';
import { getSensorsError } from './sensorUtils';

const NAME_TAKEN_MESSAGE = 'Vessel name already taken, choose something else';
const normalizeName = (name: string) => name.trim().toLowerCase();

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
    <Select label={label} value={value} onChange={onChange}>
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
  position: PositionText;
  onChange: (e: React.ChangeEvent<HTMLInputElement>, field: PositionField) => void;
}) => (
  <Grid container spacing={2}>
    {POSITION_FIELDS.map((field) => (
      <Grid key={field} size={{ xs: 6, sm: 3 }}>
        <InputField
          label={field.charAt(0).toUpperCase() + field.slice(1)}
          value={position[field] ?? 0}
          onChange={(e) => onChange(e, field)}
        />
      </Grid>
    ))}
  </Grid>
);

interface AddVesselMenuProps {
  open: boolean;
  onClose: () => void;
  onAddVessel: (agent: Agent) => void;
  clickedLatLng: { lat: number; lng: number } | null;
  initialHeading?: number;
  initialAgent?: Agent;
  existingNames?: string[];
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
  existingNames = [],
  onEnterWaypointPickMode,
}) => {
  const [formErrors, setFormErrors] = useState<{ model?: string; vesselName?: string }>({});
  const [modelList, setModelList] = useState<string[]>([]);
  const [defaults, setDefaults] = useState<LotusimDefaults | null>(null);
  const {
    draft,
    positionText,
    powerProviders,
    physicsModes,
    physicsConfig,
    initState,
    initStateOptions,
    initStateError,
    setModel,
    setName,
    setSensors,
    setPowerProviders,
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
    toAgent,
  } = useAgentDraft({ initialAgent, clickedLatLng, initialHeading });

  const powerOn = hasActiveProvider(powerProviders);
  const powerError = getPowerError(powerProviders, defaults?.powerProviders ?? []);
  const sensorsError = getSensorsError(draft.sensors);

  useEffect(() => {
    listModels()
      .then(setModelList)
      .catch((err) => console.error('Error fetching models:', err));
  }, []);

  useEffect(() => {
    getDefaults()
      .then(setDefaults)
      .catch((err) => console.error('Error fetching the defaults:', err));
  }, []);

  // check name not taken
  const takenNames = new Set(
    existingNames.filter((n) => n !== initialAgent?.name).map(normalizeName)
  );
  const nameTaken = draft.name.trim() !== '' && takenNames.has(normalizeName(draft.name));
  const nameError = formErrors.vesselName ?? (nameTaken ? NAME_TAKEN_MESSAGE : undefined);

  const handleModelChange = (model: string) => {
    const nameChanged = setModel(model);
    setFormErrors((prev) => ({
      ...prev,
      ...(model && { model: undefined }),
      ...(nameChanged && model && { vesselName: undefined }),
    }));
  };

  const handleAddVessel = () => {
    const errors: { model?: string; vesselName?: string } = {};
    if (!draft.model) errors.model = 'Model is required';
    if (!draft.name.trim()) errors.vesselName = 'Vessel name is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    if (initStateError || sensorsError || powerError) return;
    onAddVessel(toAgent());
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xl"
      fullWidth
      keepMounted
      sx={{ '& .MuiDialog-paper': { height: 'calc(100% - 64px)' } }}>
      <DialogContent sx={{ overflowX: 'hidden', overflowY: 'auto' }}>
        <Grid container spacing={4}>
          {/* Column 1: Vessel Info */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography variant="h6" fontWeight="bold" mb={1}>
              Vessel Info
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <SelectField
                  label="Model"
                  value={draft.model}
                  onChange={(e) => handleModelChange(e.target.value)}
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
                  error={!!nameError}
                  helperText={nameError}
                />
              </Grid>
            </Grid>
          </Grid>
          {/* Column 2: Position (wider) */}
          <Grid size={{ xs: 12, md: 7 }}>
            <Typography variant="h6" fontWeight="bold" mb={1}>
              Position
            </Typography>
            <PositionFields position={positionText} onChange={(e, field) => setPositionField(field, e.target.value)} />
          </Grid>
        </Grid>

        <Typography variant="h6" fontWeight="bold" mt={1} mb={1}>
          Lotusim Plugin Params
        </Typography>
        <FormGroup row sx={{ flexWrap: 'nowrap', gap: 2, alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1.5, minWidth: 0 }}>
            <VesselRenderingSection
              enabled={!!draft.renderInterface?.enabled}
              onToggle={handleRenderToggle}
              rendererType={draft.renderInterface?.rendererType ?? ''}
              onRendererTypeChange={setRendererType}
              publishRender={draft.renderInterface?.publishRender ?? false}
              onPublishRenderChange={setPublishRender}
            />
          </Box>
          <Box sx={{ flex: 2, minWidth: 0 }}>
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
              initStateError={initStateError}
            />
          </Box>
          <Box sx={{ flex: 2, minWidth: 0 }}>
            <VesselWaypointSection
              state={draft.waypointInterface}
              onChange={patchWaypoint}
              onToggle={handleWaypointToggle}
              onEnterPickMode={onEnterWaypointPickMode}
            />
          </Box>
        </FormGroup>

        {defaults ? (<>
          <Typography variant="h6" fontWeight="bold" mt={1} mb={1}>
            Vessel Power Providers
          </Typography>
          <VesselPowerSection
            providers={powerProviders}
            onChange={setPowerProviders}
            types={defaults.powerProviders}
          />
          <Typography variant="h6" fontWeight="bold" mt={1} mb={1}>
            Vessel Sensors
          </Typography>
          <VesselSensorsSection
            sensors={draft.sensors}
            onChange={setSensors}
            catalog={defaults.sensors}
            sensorPower={defaults.sensorPower}
            powerEnabled={powerOn}
          />
        </>) : (
          <Typography color="error">Could not load the sensor and power defaults.</Typography>
        )}

        <Box display="flex" gap={2} mt={4}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleAddVessel}
            disabled={nameTaken || !!initStateError || !!sensorsError || !!powerError}
            sx={{ flex: 1 }}
          >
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
