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
 * ***********************************   MAP   ****************************************
 * ************************************************************************************
 *
 * A React Leaflet-based map component for the Lotusim simulation dashboard.
 * Provides visualization of vessel positions, contextual interactions, and
 * integration with the Add Vessel workflow.
 *
 * Features:
 * - Renders an interactive map with OpenStreetMap and satellite tile layers.
 * - Displays vessels as markers (`VesselMarkerComponent`).
 * - Supports right-click context menu to add new vessels.
 * - Integrates `AddVesselMenu` dialog for vessel configuration.
 * - Shows saved areas, and lets the user draw and save new ones.
 *
 */

import { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { MapContainer, TileLayer, LayersControl, Polyline } from 'react-leaflet';
import { VesselPosition, Agent, Area } from '../../types';
import { AddVesselMenu, useAddVesselPlacement } from './addVessel';
import {
  AreaDrawLayer,
  AreaDrawToolbar,
  AreaLayer,
  SaveArea,
  SaveAreaDialog,
  useAreaDraft,
} from './areas';
import {
  ContextMenuHandler,
  CursorController,
  FlyToController,
  HeadingDragHandler,
  MapContextMenu,
  MouseCoordinates,
  ZoomTracker,
} from './controls';
import { LatLng, MapHint } from './shared';
import { VesselMarkerComponent, getVesselTrailColor } from './vessels';
import { WaypointMapLayer, WaypointPickToolbar, useWaypointPick } from './waypoints';
import 'leaflet/dist/leaflet.css';
import '../../App.css';

const { BaseLayer } = LayersControl;

interface MapProps {
  center?: [number, number];
  zoom?: number;
  VesselPosition: Map<string, VesselPosition>;
  /** Without it, the map does not offer to add vessels. */
  addVesselFn?: (agent: Agent) => void;
  removeVesselFn?: (vesselName: string) => void;
  flyTo?: [number, number] | null;
  onWaypointPickModeChange?: (active: boolean) => void;
  trails?: Map<string, [number, number][]>;
  areas?: Area[];
  /** Resolves to true once saved. Without it, the map does not offer to draw areas. */
  onSaveArea?: SaveArea;
}

export interface MapHandle {
  enterWaypointPickMode: (
    wps: LatLng[],
    loop: boolean,
    onDone: (wps: LatLng[]) => void
  ) => void;
}

export const Map = forwardRef<MapHandle, MapProps>(({
  center = [1.2421, 103.7198],
  zoom = 15,
  VesselPosition,
  addVesselFn,
  removeVesselFn,
  flyTo,
  onWaypointPickModeChange,
  trails,
  areas,
  onSaveArea,
}, ref) => {
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [contextMenuPosition, setContextMenuPosition] = useState<{ x: number; y: number } | null>(
    null
  );
  const mapRef = useRef<HTMLDivElement | null>(null);

  const vesselPlacement = useAddVesselPlacement();
  const waypointPick = useWaypointPick(onWaypointPickModeChange);
  const areaDraft = useAreaDraft(onSaveArea);

  useImperativeHandle(ref, () => ({ enterWaypointPickMode: waypointPick.enter }));

  const closeContextMenu = () => setContextMenuPosition(null);

  const openContextMenu = (latlng: LatLng, position: { x: number; y: number }) => {
    vesselPlacement.setClickedLatLng(latlng);
    setContextMenuPosition(position);
  };

  const openAddVesselMenu = () => {
    vesselPlacement.startHeadingDrag();
    closeContextMenu();
  };

  const startDrawingArea = () => {
    areaDraft.start();
    closeContextMenu();
  };

  const closeAddVesselMenu = () => {
    vesselPlacement.closeMenu();
    closeContextMenu();
  };

  const addVessel = (agent: Agent) => {
    addVesselFn?.(agent);
    closeAddVesselMenu();
  };

  // Not while another mode uses clicks, nor when the menu would only offer Cancel.
  const contextMenuEnabled =
    !waypointPick.pick && !areaDraft.isDrawing && !!(addVesselFn || onSaveArea);

  return (
    <div
      ref={mapRef}
      style={{
        position: 'relative',
        height: '100%',
        cursor:
          vesselPlacement.isHeadingDragMode || waypointPick.isPlacing ? 'crosshair' : undefined,
      }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        maxZoom={21} // ← raised from 18
        worldCopyJump={true}
        style={{ height: '100%', width: '100%' }}
      >
        <LayersControl position="bottomright">
          <BaseLayer checked name="OpenStreetMap">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
              maxNativeZoom={19}
              maxZoom={21}
            />
          </BaseLayer>
          <BaseLayer name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='&copy; <a href="https://www.esri.com/en-us/arcgis/about-arcgis/overview">Esri</a>'
              maxNativeZoom={18}
              maxZoom={21}
            />
          </BaseLayer>
        </LayersControl>

        <ZoomTracker onZoom={setCurrentZoom} />
        <FlyToController target={flyTo ?? null} />
        <CursorController crosshair={waypointPick.isPlacing || areaDraft.isDrawing} />
        <HeadingDragHandler
          active={vesselPlacement.isHeadingDragMode}
          onMouseDown={vesselPlacement.setClickedLatLng}
          onHeadingSet={vesselPlacement.finishHeadingDrag}
        />
        <ContextMenuHandler
          enabled={contextMenuEnabled}
          containerRef={mapRef}
          onOpen={openContextMenu}
        />
        <MouseCoordinates portalTarget={mapRef} />

        {areas && <AreaLayer areas={areas} zoomLevel={currentZoom} />}
        {areaDraft.shapes && (
          <AreaDrawLayer shapes={areaDraft.shapes} onAddCorner={areaDraft.addCorner} />
        )}
        {waypointPick.pick && (
          <WaypointMapLayer
            waypoints={waypointPick.pick.waypoints}
            loop={waypointPick.pick.loop}
            color="red"
            isPlacing={waypointPick.isPlacing}
            onPlace={waypointPick.place}
          />
        )}

        {Array.from(VesselPosition.entries()).map(([name, vessel]) => (
          <VesselMarkerComponent
            key={name}
            vessel={vessel}
            zoomLevel={currentZoom}
            onRemove={removeVesselFn}
          />
        ))}

        {trails && Array.from(trails.entries()).map(([name, points]) =>
          points.length > 1 ? (
            <Polyline
              key={`trail-${name}`}
              positions={points}
              pathOptions={{
                color: getVesselTrailColor(name),
                weight: 2,
                dashArray: '4 6',
              }}
            />
          ) : null
        )}

        {contextMenuPosition && (
          <MapContextMenu
            position={contextMenuPosition}
            onAdd={addVesselFn ? openAddVesselMenu : undefined}
            onDrawArea={onSaveArea ? startDrawingArea : undefined}
            onClose={closeContextMenu}
          />
        )}

        {vesselPlacement.isMenuOpen && (
          <AddVesselMenu
            open={vesselPlacement.isMenuOpen && !waypointPick.pick}
            onClose={closeAddVesselMenu}
            onAddVessel={addVessel}
            clickedLatLng={vesselPlacement.clickedLatLng}
            initialHeading={vesselPlacement.initialHeading}
            existingNames={Array.from(VesselPosition.keys())}
            onEnterWaypointPickMode={waypointPick.enter}
          />
        )}
      </MapContainer>

      {vesselPlacement.isHeadingDragMode && <MapHint>Click and drag to set vessel heading</MapHint>}

      {waypointPick.isPlacing && <MapHint>Click on the map to place waypoint</MapHint>}

      {areaDraft.shapes && (
        <AreaDrawToolbar
          shapes={areaDraft.shapes}
          canFinish={!!areaDraft.polygons}
          onUndo={areaDraft.undo}
          onAddShape={areaDraft.addShape}
          onFinish={areaDraft.openSave}
          onCancel={areaDraft.stop}
        />
      )}

      {areaDraft.isDrawing && (
        <SaveAreaDialog
          open={areaDraft.isSaveOpen}
          onClose={areaDraft.closeSave}
          onSave={areaDraft.save}
        />
      )}

      {waypointPick.pick && (
        <WaypointPickToolbar
          count={waypointPick.pick.waypoints.length}
          isPlacing={waypointPick.isPlacing}
          onStartPlacing={waypointPick.startPlacing}
          onDone={waypointPick.done}
          onCancel={waypointPick.cancel}
        />
      )}
    </div>
  );
});
