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
 * Components that render nothing and connect the Leaflet map to React state:
 * they must be children of <MapContainer>, so they can reach the map.
 *
 * They are declared here, at module level, rather than inside <Map>: a component
 * declared during render is a new type on every render, so React would unmount and
 * remount it, and re-register its Leaflet listeners, each time the map re-renders.
 */

import React, { useEffect, useRef } from 'react';
import { useMap, useMapEvent } from 'react-leaflet';
import type L from 'leaflet';
import { LatLng, headingBetween } from '../shared';

/** Flies the map to the target whenever it changes. */
export const FlyToController: React.FC<{ target: [number, number] | null }> = ({ target }) => {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, 17);
  }, [target, map]);
  return null;
};

/** Reports the zoom level whenever it changes. */
export const ZoomTracker: React.FC<{ onZoom: (zoom: number) => void }> = ({ onZoom }) => {
  useMapEvent('zoom', (e) => onZoom((e.target as L.Map).getZoom()));
  return null;
};

/** Shows a crosshair over the map while the user places points on it. */
export const CursorController: React.FC<{ crosshair: boolean }> = ({ crosshair }) => {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    container.style.cursor = crosshair ? 'crosshair' : '';
    return () => {
      container.style.cursor = '';
    };
  }, [crosshair, map]);
  return null;
};

interface HeadingDragHandlerProps {
  /** While active, the map does not pan, and a drag sets the heading. */
  active: boolean;
  /** Every press on the map, active or not: where a vessel would be added. */
  onMouseDown: (latlng: LatLng) => void;
  /** The heading of the drag, once the user lets go. */
  onHeadingSet: (heading: number) => void;
}

/** Lets the user set a new vessel's heading by dragging from where it goes. */
export const HeadingDragHandler: React.FC<HeadingDragHandlerProps> = ({
  active,
  onMouseDown,
  onHeadingSet,
}) => {
  const map = useMap();
  const dragStartRef = useRef<LatLng | null>(null);

  useEffect(() => {
    if (active) map.dragging.disable();
    else map.dragging.enable();
    return () => {
      map.dragging.enable();
    };
  }, [active, map]);

  useMapEvent('mousedown', (e: L.LeafletMouseEvent) => {
    onMouseDown(e.latlng);
    if (active) dragStartRef.current = e.latlng;
  });

  useMapEvent('mouseup', (e: L.LeafletMouseEvent) => {
    if (!active || !dragStartRef.current) return;
    onHeadingSet(headingBetween(dragStartRef.current, e.latlng));
    dragStartRef.current = null;
  });

  return null;
};

interface ContextMenuHandlerProps {
  enabled: boolean;
  /** The element the menu position is measured from. */
  containerRef: React.RefObject<HTMLDivElement | null>;
  /** Where the user right-clicked: on the map, and in pixels within the container. */
  onOpen: (latlng: LatLng, position: { x: number; y: number }) => void;
}

/** Opens the map's context menu on right-click. */
export const ContextMenuHandler: React.FC<ContextMenuHandlerProps> = ({
  enabled,
  containerRef,
  onOpen,
}) => {
  useMapEvent('contextmenu', (e: L.LeafletMouseEvent) => {
    if (!enabled) return;
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    onOpen(e.latlng, {
      x: e.originalEvent.clientX - bounds.left,
      y: e.originalEvent.clientY - bounds.top,
    });
  });
  return null;
};
