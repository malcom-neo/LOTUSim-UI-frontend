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
 * The agent being configured in the Add Vessel dialog: its draft, the values the
 * dialog's sections show, derived from the draft, and the changes they make to it.
 */

import { useEffect, useState } from 'react';
import {
  Agent,
  DomainType,
  GeoPoint,
  PhysicsInterface,
  RenderInterface,
  WaypointFollowerInterface,
  DEFAULT_WAYPOINT_LIMITS,
} from '../../../types';
import { getModelInfo } from '../../../services/api';
import {
  PhysicsMode,
  PhysicsModeConfig,
  PhysicsConfig,
  PhysicsModes,
  WaypointFollowerState,
} from './generateLotusParamXML';
import {
  AERIAL_ABOVE,
  UNDERWATER_BELOW,
  XDYN_DEFAULTS,
  XDYN_WEBSOCKET,
} from './VesselPhysicsSection';
import {
  DraftPowerProvider,
  draftToPowerEntries,
  entriesToPowerDraft,
  hasActiveProvider,
} from './powerUtils';
import { DraftSensor, draftToEntries, entriesToDraft } from './sensorUtils';

export type AgentDraft = {
  name: string;
  model: string;
  position: GeoPoint;
  heading: number;
  physicsInterface?: PhysicsInterface;
  renderInterface?: RenderInterface;
  waypointInterface?: WaypointFollowerInterface;
  sensors: DraftSensor[];
};

export type PositionField = keyof GeoPoint | 'heading';
/** The position fields as typed, so that a number in progress such as '-' is kept as is. */
export type PositionText = Record<PositionField, string>;
export const POSITION_FIELDS: PositionField[] = ['latitude', 'longitude', 'altitude', 'heading'];

const MAX_DECIMALS = 4;
const NUMBER_INPUT_RE = /^-?\d*\.?\d*$/;

const roundToMaxDecimals = (n: number) => Number(n.toFixed(MAX_DECIMALS));

const toNumber = (text: string) => {
  const n = parseFloat(text);
  return isNaN(n) ? 0 : n;
};

const domainFromAltitude = (altitude: number): DomainType =>
  altitude < UNDERWATER_BELOW
    ? DomainType.Underwater
    : altitude > AERIAL_ABOVE
      ? DomainType.Aerial
      : DomainType.Surface;

// initial domain selection logic: if only one domain is enabled, use that; if multiple are enabled,
// pick based on altitude; if none are enabled, default to Surface
const pickInitDomain = (enabled: DomainType[], altitude: number, current?: DomainType): DomainType => {
  if (enabled.length === 0) return current ?? DomainType.Surface;
  if (enabled.length === 1) return enabled[0];
  const expected = domainFromAltitude(altitude);
  if (enabled.includes(expected)) return expected;
  return current && enabled.includes(current) ? current : enabled[0];
};

/** The model's own equipment, keeping what was turned off, followed by what the user added. */
const withModelEquipment = <
  T extends { name: string; enabled?: boolean; fromModel?: boolean },
  M extends { name: string },
>(
  prev: T[],
  fromModel: M[]
) => {
  const wasOn = new Map(prev.filter((e) => e.fromModel).map((e) => [e.name, e.enabled !== false]));
  return [
    ...fromModel.map((m) => ({ ...m, fromModel: true, enabled: wasOn.get(m.name) ?? true })),
    ...prev.filter((e) => !e.fromModel),
  ];
};

interface UseAgentDraftOptions {
  initialAgent?: Agent;
  clickedLatLng: { lat: number; lng: number } | null;
  initialHeading: number;
}

export const useAgentDraft = ({ initialAgent, clickedLatLng, initialHeading }: UseAgentDraftOptions) => {
  const initialPosition: GeoPoint = initialAgent?.position ?? {
    latitude: clickedLatLng ? roundToMaxDecimals(clickedLatLng.lat) : 0,
    longitude: clickedLatLng ? roundToMaxDecimals(clickedLatLng.lng) : 0,
    altitude: 0,
  };
  const initialHeadingValue = initialAgent?.heading ?? initialHeading;

  const [powerProviders, setPowerProviders] = useState<DraftPowerProvider[]>(() =>
    entriesToPowerDraft(initialAgent?.powerProviders)
  );

  const [draft, setDraft] = useState<AgentDraft>(() => ({
    name: initialAgent?.name ?? '',
    model: initialAgent?.model ?? '',
    position: initialPosition,
    heading: initialHeadingValue,
    physicsInterface: initialAgent?.physicsInterface,
    renderInterface: initialAgent?.renderInterface,
    waypointInterface: initialAgent?.waypointInterface && {
      ...DEFAULT_WAYPOINT_LIMITS,
      ...initialAgent.waypointInterface,
    },
    sensors: entriesToDraft(initialAgent?.sensors ?? []),
  }));

  const [positionText, setPositionText] = useState<PositionText>(() => ({
    latitude: String(initialPosition.latitude ?? 0),
    longitude: String(initialPosition.longitude ?? 0),
    altitude: String(initialPosition.altitude ?? 0),
    heading: String(roundToMaxDecimals(initialHeadingValue ?? 0)),
  }));

  useEffect(() => {
    if (!draft.model) return;
    let cancelled = false;
    getModelInfo(draft.model)
      .then((info) => {
        if (cancelled) return;
        setDraft((prev) => ({ ...prev, sensors: withModelEquipment(prev.sensors, info.sensors) }));
        setPowerProviders((prev) => withModelEquipment(prev, info.powerProviders));
      })
      .catch((err) => console.error('Error fetching the model info:', err));
    return () => {
      cancelled = true;
    };
  }, [draft.model]);

  // Derived values for child components — computed from draft, not stored as state
  const physicsModes: PhysicsModes = {
    aerial: draft.physicsInterface?.domains.some((d) => d.domain === DomainType.Aerial) ?? false,
    surface: draft.physicsInterface?.domains.some((d) => d.domain === DomainType.Surface) ?? false,
    underwater: draft.physicsInterface?.domains.some((d) => d.domain === DomainType.Underwater) ?? false,
  };

  const physicsConfig: PhysicsConfig = {
    aerial: { interfaceType: '', uri: '', thrusters: [] },
    surface: { interfaceType: '', uri: '', thrusters: [] },
    underwater: { interfaceType: '', uri: '', thrusters: [] },
  };
  for (const dc of draft.physicsInterface?.domains ?? []) {
    const key = dc.domain.toLowerCase() as PhysicsMode;
    physicsConfig[key] = {
      interfaceType: dc.interfaceType,
      uri: dc.interfaceParams.uri,
      thrusters: dc.interfaceParams.thrusters,
    };
  }

  const initState = (() => {
    const d = draft.physicsInterface?.initDomain;
    return d ? d.charAt(0) + d.slice(1).toLowerCase() : '';
  })();

  const initStateOptions = (Object.entries(physicsModes) as [PhysicsMode, boolean][])
    .filter(([, enabled]) => enabled)
    .map(([mode]) => mode.charAt(0).toUpperCase() + mode.slice(1));

  // error when the chosen initial state doesn't match the vessel altitude
  const altitudeValue = toNumber(positionText.altitude);
  const initStateMismatch =
    !!draft.physicsInterface &&
    draft.physicsInterface.domains.length > 0 &&
    draft.physicsInterface.initDomain !== domainFromAltitude(altitudeValue);
  const initStateError = initStateMismatch
    ? `Initial state doesn't match the altitude (${altitudeValue})`
    : undefined;

  const toDomainType = (mode: PhysicsMode) =>
    DomainType[mode.charAt(0).toUpperCase() + mode.slice(1) as keyof typeof DomainType];

  /** Takes the field's text as typed; anything that cannot become a number is refused. */
  const setPositionField = (field: PositionField, input: string) => {
    if (!NUMBER_INPUT_RE.test(input)) return;
    const decimals = input.split('.')[1]?.length ?? 0;
    const value = decimals > MAX_DECIMALS ? String(roundToMaxDecimals(parseFloat(input))) : input;
    setPositionText((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhysicsToggle = (checked: boolean) => {
    setDraft((prev) => ({
      ...prev,
      physicsInterface: checked
        ? prev.physicsInterface ?? { initDomain: DomainType.Surface, domains: [] }
        : undefined,
      ...(checked && { waypointInterface: undefined }),
    }));
  };

  const handleWaypointToggle = (enabled: boolean) => {
    setDraft((prev) => ({
      ...prev,
      waypointInterface: enabled
        ? prev.waypointInterface ?? {
            enabled: true,
            loop: true,
            ...DEFAULT_WAYPOINT_LIMITS,
            mode: '',
          }
        : undefined,
      ...(enabled && { physicsInterface: undefined }),
    }));
  };

  const handleModeChange = (mode: PhysicsMode, enabled: boolean) => {
    setDraft((prev) => {
      const domainType = toDomainType(mode);
      const existing = prev.physicsInterface?.domains ?? [];
      const domains = enabled
        ? existing.some((d) => d.domain === domainType)
          ? existing
          : [...existing, { domain: domainType, interfaceType: '', interfaceParams: { uri: '', thrusters: [] } }]
        : existing.filter((d) => d.domain !== domainType);
      const initDomain = pickInitDomain(
        domains.map((d) => d.domain),
        altitudeValue,
        prev.physicsInterface?.initDomain
      );
      return { ...prev, physicsInterface: { initDomain, domains } };
    });
  };

  const handlePhysicsConfigChange = (
    mode: PhysicsMode,
    field: keyof PhysicsModeConfig,
    value: string | { name: string }[]
  ) => {
    setDraft((prev) => {
      const domainType = toDomainType(mode);
      const domains = [...(prev.physicsInterface?.domains ?? [])];
      const idx = domains.findIndex((d) => d.domain === domainType);
      if (idx < 0) return prev;
      const existing = domains[idx];
      if (field === 'interfaceType') {
        const interfaceType = value as string;
        const defaults = interfaceType === XDYN_WEBSOCKET ? XDYN_DEFAULTS[mode] : undefined;
        const params = existing.interfaceParams;
        domains[idx] = {
          ...existing,
          interfaceType,
          interfaceParams: defaults // only if not filled
            ? {
                ...params,
                uri: params.uri || defaults.uri,
                thrusters: params.thrusters.every((t) => !t.name.trim())
                  ? defaults.thrusters
                  : params.thrusters,
              }
            : params,
        };
      } else {
        domains[idx] = { ...existing, interfaceParams: { ...existing.interfaceParams, [field]: value } };
      }
      return { ...prev, physicsInterface: { ...prev.physicsInterface!, domains } };
    });
  };

  const handleInitStateChange = (value: string) => {
    setDraft((prev) => {
      if (!prev.physicsInterface) return prev;
      const initDomain = value
        ? DomainType[value as keyof typeof DomainType]
        : prev.physicsInterface.initDomain;
      return { ...prev, physicsInterface: { ...prev.physicsInterface, initDomain } };
    });
  };

  /**
   * Also names the vessel and its renderer after the model, unless the user typed their own.
   * Returns whether the vessel's name follows the model.
   */
  const setModel = (model: string): boolean => {
    const nameIsAuto = draft.name.trim() === '' || draft.name === draft.model;
    setDraft((prev) => {
      const rendererIsAuto =
        !!prev.renderInterface &&
        (prev.renderInterface.rendererType === '' || prev.renderInterface.rendererType === prev.model);
      return {
        ...prev,
        model,
        ...(nameIsAuto && { name: model }),
        ...(rendererIsAuto && { renderInterface: { ...prev.renderInterface!, rendererType: model } }),
      };
    });
    return nameIsAuto;
  };

  const setName = (name: string) => setDraft((prev) => ({ ...prev, name }));

  const setSensors = (sensors: DraftSensor[]) => setDraft((prev) => ({ ...prev, sensors }));

  const handleRenderToggle = (checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      renderInterface: checked
        ? { enabled: true, rendererType: prev.renderInterface?.rendererType || prev.model, publishRender: prev.renderInterface?.publishRender ?? true }
        : prev.renderInterface ? { ...prev.renderInterface, enabled: false } : undefined,
    }));

  const setRendererType = (rendererType: string) =>
    setDraft((prev) => ({ ...prev, renderInterface: { ...prev.renderInterface!, rendererType } }));

  const setPublishRender = (publishRender: boolean) =>
    setDraft((prev) => ({ ...prev, renderInterface: { ...prev.renderInterface!, publishRender } }));

  const patchWaypoint = (patch: Partial<WaypointFollowerState>) =>
    setDraft((prev) => ({ ...prev, waypointInterface: { ...prev.waypointInterface!, ...patch } }));

  /** The configured agent. */
  const toAgent = (): Agent => {
    const sensors = draftToEntries(draft.sensors, hasActiveProvider(powerProviders));
    const powerEntries = draftToPowerEntries(powerProviders);
    return new Agent({
      ...draft,
      position: {
        ...draft.position,
        latitude: toNumber(positionText.latitude),
        longitude: toNumber(positionText.longitude),
        altitude: altitudeValue,
      },
      heading: toNumber(positionText.heading),
      sensors: sensors.length ? sensors : undefined,
      powerProviders: powerEntries.length ? powerEntries : undefined,
    });
  };

  return {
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
  };
};
