import { createContext, useContext } from 'react';
import { RefObject } from 'react';
import { GestureType } from 'react-native-gesture-handler';
import type { Dimension } from '@/editor/flexSizing';

export type GestureRef = RefObject<GestureType | undefined>;

export const GestureAncestorContext = createContext<GestureRef[]>([]);
export const ResizeTargetContext = createContext<string | null>(null);
// The canvas pinch gesture. Scroll views inside the canvas run alongside it so a pinch starting on them still zooms.
export const CanvasPinchContext = createContext<GestureRef | null>(null);
export const FlexParentContext = createContext<{ mainAxis: Dimension; width?: number; height?: number }>({ mainAxis: 'height' });

export const useGestureAncestorRefs = () => useContext(GestureAncestorContext);
