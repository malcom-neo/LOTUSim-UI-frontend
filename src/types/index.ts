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
 * ******************************   TYPES & UTILS   **********************************
 * ************************************************************************************
 *
 * This module contains TypeScript interfaces and utility functions used for:
 * - Vessel and position data (`GeoPoint`, `VesselPosition`, `Pose`, etc.)
 * - Utility functions such as `radToDeg` for angle conversion.
 *
 */

export interface GeoPoint {
  latitude: number;
  longitude: number;
  altitude: number;
}

/** A corner of an area, in degrees. */
export interface AreaPoint {
  lat: number;
  lon: number;
}

/** A labelled area of interest, as the backend stores it. */
export interface Area {
  areaId: number;
  /** Simulation instance the area belongs to. */
  instance: string;
  label: string;
  /** 0 (free) to 100 (fully occupied), or null when unknown. */
  occupancy: number | null;
  polygons: AreaPoint[][];
}

/** An area as the Maps page lists it, without its polygons. */
export interface AreaSummary extends Omit<Area, 'instance' | 'polygons'> {
  /** null for areas saved before areas had an instance: no instance uses them. */
  instance: string | null;
  /** UTC, as "YYYY-MM-DD HH:MM:SS". */
  createdAt: string;
  polygonCount: number;
}

export interface SensorSummary {
  name: string;
  type: string;
}

export interface PowerProviderStatus {
  name: string;
  type: string;
  soc: number;
  voltage: number;
}

export interface VesselPowerStatus {
  activeProvider: string;
  providers: PowerProviderStatus[];
}

export interface VesselPosition {
  vesselName: string;
  geoPoint?: GeoPoint;
  pose?: Pose;
  heading?: number;
  sensors?: SensorSummary[];
  power?: VesselPowerStatus | null;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Pose {
  position: Vector3;
  orientation: Quaternion;
}

export interface Time {
  sec: number;
  nanosec: number;
}

export interface KeyValue {
  key: string;
  value: string;
}

export const DiagnosticStatusLevel = {
  OK: 0,
  WARN: 1,
  ERROR: 2,
  STALE: 3,
} as const;

// diagnostic_msgs/DiagnosticStatus
export interface DiagnosticStatus {
  level: number;
  name: string;
  message: string;
  hardware_id: string;
  values: KeyValue[];
}

export function radToDeg(radians: number): number {
  return radians * (180 / Math.PI);
}

/**
 * LOTUSim based ROS 2 messages
 */

export interface MASCmd {
  cmdType: 0 | 1 | 2; // CREATE_CMD | DELETE_CMD | MOVE_CMD
  sdfString?: string;
  modelName?: string;
  vesselName?: string;
  entity?: number;
  vesselPosition?: Pose;
  geoPoint?: GeoPoint;
  heading?: number;
}

export interface MASCmdArray {
  cmd: MASCmd[];
}

export interface Thruster {
  name: string;
}

export interface PhysicsInterfaceParams {
  uri: string;
  thrusters: Thruster[];
}

export enum DomainType {
  Surface = 'SURFACE',
  Underwater = 'UNDERWATER',
  Aerial = 'AERIAL',
}

export interface PhysicsDomainConfig {
  domain: DomainType;
  interfaceType: string;
  interfaceParams: PhysicsInterfaceParams;
}

export interface PhysicsInterface {
  initDomain: DomainType;
  domains: PhysicsDomainConfig[];
}

export interface RenderInterface {
  enabled: boolean;
  rendererType: string;
  publishRender?: boolean;
}

export interface DiagnosticLog {
  stamp: Time;
  status: DiagnosticStatus;
}

export interface LogWebSocketMessage {
  type: 'log';
  log: DiagnosticLog;
}

export interface WaypointFollowerInterface {
  enabled: boolean;
  loop: boolean;
  linearAccelLimit: number;
  angularAccelLimit: number;
  angularVelLimit: number;
  mode: string;
  waypoints?: { lat: number; lng: number }[];
  line?: { direction: number; length: number };
  circle?: { radius: number };
}

/** Same defaults as LOTUSim's waypoint follower. */
export const DEFAULT_WAYPOINT_LIMITS = {
  linearAccelLimit: 0.5, // m/s²
  angularAccelLimit: 0.01, // rad/s²
  angularVelLimit: 0.05, // rad/s
} as const;

/**
 * The limits as LOTUSim's waypoint follower reads them. It ignores any other element name.
 * A limit that is not set is left out, so the follower uses its default.
 */
export const waypointLimitsXml = (
  limits: Partial<Record<keyof typeof DEFAULT_WAYPOINT_LIMITS, number>>
): string =>
  (
    [
      ['linear_accel_limit', limits.linearAccelLimit],
      ['angular_accel_limit', limits.angularAccelLimit],
      ['angular_velocities_limits', limits.angularVelLimit],
    ] as const
  )
    .filter(([, value]) => Number.isFinite(value))
    .map(([element, value]) => `<${element}>${value}</${element}>`)
    .join('');

export class Agent {
  name: string;
  model: string;
  position: GeoPoint;
  heading: number;
  physicsInterface?: PhysicsInterface;
  renderInterface?: RenderInterface;
  waypointInterface?: WaypointFollowerInterface;

  constructor(data: {
    name: string;
    model: string;
    position: GeoPoint;
    heading: number;
    physicsInterface?: PhysicsInterface;
    renderInterface?: RenderInterface;
    waypointInterface?: WaypointFollowerInterface;
  }) {
    this.name = data.name;
    this.model = data.model;
    this.position = data.position;
    this.heading = data.heading;
    this.physicsInterface = data.physicsInterface;
    this.renderInterface = data.renderInterface;
    this.waypointInterface = data.waypointInterface;
  }

  static from(data: {
    name: string;
    model: string;
    position: GeoPoint;
    heading: number;
    physicsInterface?: PhysicsInterface;
    renderInterface?: RenderInterface;
    waypointInterface?: WaypointFollowerInterface;
  }): Agent {
    return new Agent(data);
  }

  generateLotusParamXML(): string {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

    let renderPart = '';
    if (this.renderInterface?.enabled) {
      renderPart = `
      <render_interface>
        <publish_render>${this.renderInterface.publishRender ?? false}</publish_render>
        <renderer_type_name>${esc(this.renderInterface.rendererType)}</renderer_type_name>
      </render_interface>`;
    }

    let physicsPart = '';
    const domains = this.physicsInterface?.domains ?? [];
    if (this.physicsInterface && domains.length > 0) {
      const parts = domains.map((dc) => {
        const mode = dc.domain.toLowerCase();
        const thrusters = (dc.interfaceParams?.thrusters ?? [])
          .map((t, i) => `        <thrusters${i + 1}>${esc(t.name)}</thrusters${i + 1}>`)
          .join('\n');
        return `
        <${mode}>
          <InterfaceType>${esc(dc.interfaceType)}</InterfaceType>
          <uri>${esc(dc.interfaceParams?.uri ?? '')}</uri>
          <thrusters>
    ${thrusters}
          </thrusters>
        </${mode}>`;
      }).join('');
      const initState = this.physicsInterface.initDomain
        ? this.physicsInterface.initDomain.charAt(0) + this.physicsInterface.initDomain.slice(1).toLowerCase()
        : '';
      physicsPart = `
      <physics_engine_interface>${parts}
        <init_state>${esc(initState)}</init_state>
      </physics_engine_interface>`;
    }

    let waypointPart = '';
    const wf = this.waypointInterface;
    if (wf?.enabled) {
      const limits = `
      <loop>${wf.loop}</loop>
      ${waypointLimitsXml(wf)}
    `;
      let follower = '';
      if (wf.mode === 'waypoints' && (wf.waypoints?.length ?? 0) > 0) {
        const wps = wf.waypoints!.map((wp) => `<waypoint>${wp.lat} ${wp.lng}</waypoint>`).join('');
        follower = `<follower>${limits}<waypoints>${wps}</waypoints></follower>`;
      } else if (wf.mode === 'line' && wf.line) {
        follower = `<follower>${limits}<line><direction>${wf.line.direction}</direction><length>${wf.line.length}</length></line></follower>`;
      } else if (wf.mode === 'circle' && wf.circle) {
        follower = `<follower>${limits}<circle><radius>${wf.circle.radius}</radius></circle></follower>`;
      }
      waypointPart = `
      <waypoint_follower>
        ${follower}
      </waypoint_follower>`;
    }

    return `<lotus_param>${renderPart}${physicsPart}${waypointPart}</lotus_param>`
      .replace(/[\n\r\t]/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();
  }
}

// Main scenario structure
export interface Scenario {
  filename?: string;
  name: string;
  description?: string;
  version?: string;
  author?: string;
  tags?: string[];
  agents: Map<string, Agent>;
  timeOfDay: string;
  date: string;
  referencePosition: GeoPoint;
}
