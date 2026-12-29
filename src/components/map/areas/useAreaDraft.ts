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
 * The map's area-drawing mode: the shapes being drawn, the last one in progress,
 * and the dialog that saves them as an area.
 */

import { useState } from 'react';
import { Area } from '../../../types';
import { LatLng } from '../shared';
import { addCorner, toAreaPolygons, undoCorner } from './areaUtils';

/** Resolves to true once saved. */
export type SaveArea = (area: Omit<Area, 'areaId' | 'instance'>) => Promise<boolean>;

export const useAreaDraft = (onSaveArea?: SaveArea) => {
  // null when not drawing.
  const [shapes, setShapes] = useState<LatLng[][] | null>(null);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const polygons = shapes && toAreaPolygons(shapes);

  const start = () => setShapes([[]]);

  const stop = () => {
    setShapes(null);
    setIsSaveOpen(false);
  };

  const save = async (label: string, occupancy: number | null): Promise<boolean> => {
    if (!onSaveArea || !polygons) return false;
    const saved = await onSaveArea({ label, occupancy, polygons });
    if (saved) stop();
    return saved;
  };

  return {
    shapes,
    isDrawing: shapes !== null,
    /** The shapes as polygons to save; null while one cannot be saved. */
    polygons,
    isSaveOpen,
    openSave: () => setIsSaveOpen(true),
    closeSave: () => setIsSaveOpen(false),
    start,
    stop,
    save,
    addCorner: (corner: LatLng) => setShapes((prev) => prev && addCorner(prev, corner)),
    undo: () => setShapes((prev) => prev && undoCorner(prev)),
    addShape: () => setShapes((prev) => prev && [...prev, []]),
  };
};
