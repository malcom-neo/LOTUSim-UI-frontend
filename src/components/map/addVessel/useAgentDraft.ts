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

import { useState } from 'react';
import {
  Agent,
  DomainType,
  GeoPoint,
  VesselPosition,
  PhysicsInterface,
  RenderInterface,
  WaypointFollowerInterface,
  DEFAULT_WAYPOINT_LIMITS,
} from '../../../types';
import {
  PhysicsMode,
  PhysicsModeConfig,
  PhysicsConfig,
  PhysicsModes,
  WaypointFollowerState,
} from './generateLotusParamXML';

export type AgentDraft = {
  name: string;
  model: string;
  position: GeoPoint;
  heading: number;
  physicsInterface?: PhysicsInterface;
  renderInterface?: RenderInterface;
  waypointInterface?: WaypointFollowerInterface;
};

interface UseAgentDraftOptions {
  initialAgent?: Agent;
  clickedLatLng: { lat: number; lng: number } | null;
  initialHeading: number;
}

export const useAgentDraft = ({ initialAgent, clickedLatLng, initialHeading }: UseAgentDraftOptions) => {
  const [draft, setDraft] = useState<AgentDraft>(() => ({
    name: initialAgent?.name ?? '',
    model: initialAgent?.model ?? '',
    position: initialAgent?.position ?? {
      latitude: clickedLatLng?.lat ?? 0,
      longitude: clickedLatLng?.lng ?? 0,
      altitude: 0,
    },
    heading: initialAgent?.heading ?? initialHeading,
    physicsInterface: initialAgent?.physicsInterface,
    renderInterface: initialAgent?.renderInterface,
    waypointInterface: initialAgent?.waypointInterface && {
      ...DEFAULT_WAYPOINT_LIMITS,
      ...initialAgent.waypointInterface,
    },
  }));

  // Derived values for child components — computed from draft, not stored as state
  const vesselPosition: VesselPosition = {
    vesselName: draft.name,
    geoPoint: draft.position,
    heading: draft.heading,
  };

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

  const toDomainType = (mode: PhysicsMode) =>
    DomainType[mode.charAt(0).toUpperCase() + mode.slice(1) as keyof typeof DomainType];

  /** Takes the field's text as typed: a number in progress such as '-' is kept as is. */
  const setPositionField = (field: keyof GeoPoint | 'heading', input: string) => {
    const partial = input === '' || input === '-' || input === '.' || input === '-.';
    const num = parseFloat(input);
    if (field === 'heading') {
      if (partial) setDraft((prev) => ({ ...prev, heading: input as unknown as number }));
      else if (!isNaN(num)) setDraft((prev) => ({ ...prev, heading: num }));
    } else {
      if (partial)
        setDraft((prev) => ({ ...prev, position: { ...prev.position, [field]: input } }));
      else if (!isNaN(num))
        setDraft((prev) => ({ ...prev, position: { ...prev.position, [field]: num } }));
    }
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
      const currentInit = prev.physicsInterface?.initDomain;
      const initDomain =
        !enabled && currentInit === domainType
          ? domains[0]?.domain ?? DomainType.Surface
          : currentInit ?? domainType;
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
      domains[idx] =
        field === 'interfaceType'
          ? { ...existing, interfaceType: value as string }
          : { ...existing, interfaceParams: { ...existing.interfaceParams, [field]: value } };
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

  const setModel = (model: string) => setDraft((prev) => ({ ...prev, model }));

  const setName = (name: string) => setDraft((prev) => ({ ...prev, name }));

  const handleRenderToggle = (checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      renderInterface: checked
        ? { enabled: true, rendererType: prev.renderInterface?.rendererType ?? '', publishRender: prev.renderInterface?.publishRender ?? false }
        : prev.renderInterface ? { ...prev.renderInterface, enabled: false } : undefined,
    }));

  const setRendererType = (rendererType: string) =>
    setDraft((prev) => ({ ...prev, renderInterface: { ...prev.renderInterface!, rendererType } }));

  const setPublishRender = (publishRender: boolean) =>
    setDraft((prev) => ({ ...prev, renderInterface: { ...prev.renderInterface!, publishRender } }));

  const patchWaypoint = (patch: Partial<WaypointFollowerState>) =>
    setDraft((prev) => ({ ...prev, waypointInterface: { ...prev.waypointInterface!, ...patch } }));

  return {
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
  };
};
