import { create } from 'zustand';

export type CanvasView = { zoom: number; x: number; y: number };
type Size = { width: number; height: number };

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Centers the frame when it is smaller than the viewport, otherwise keeps its edges off the viewport.
const clampAxis = (offset: number, viewportLength: number, scaledLength: number) =>
    scaledLength <= viewportLength ? (viewportLength - scaledLength) / 2 : clamp(offset, viewportLength - scaledLength, 0);

// Published for gestures outside the canvas (drag and resize) that need the current zoom.
export const useCanvasView = create<CanvasView>(() => ({ zoom: 1, x: 0, y: 0 }));

export function fitView(viewport: Size, frame: Size): CanvasView {
    const zoom = Math.min(viewport.width / frame.width, viewport.height / frame.height, 1);
    return {
        zoom,
        x: clampAxis(0, viewport.width, frame.width * zoom),
        y: clampAxis(0, viewport.height, frame.height * zoom),
    };
}

// Keeps the design point under the starting focal point under the current focal point.
export function pinchView(
    start: CanvasView,
    startFocal: { x: number; y: number },
    focal: { x: number; y: number },
    scale: number,
    viewport: Size,
    frame: Size,
): CanvasView {
    const zoom = clamp(start.zoom * scale, MIN_ZOOM, MAX_ZOOM);
    const x = focal.x - ((startFocal.x - start.x) / start.zoom) * zoom;
    const y = focal.y - ((startFocal.y - start.y) / start.zoom) * zoom;
    return {
        zoom,
        x: clampAxis(x, viewport.width, frame.width * zoom),
        y: clampAxis(y, viewport.height, frame.height * zoom),
    };
}
