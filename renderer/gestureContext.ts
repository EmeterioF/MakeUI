import { createContext, useContext } from 'react';
import { RefObject } from 'react';
import { GestureType } from 'react-native-gesture-handler';
import type { Dimension } from '@/editor/flexSizing';

export type GestureRef = RefObject<GestureType | undefined>;

export const GestureAncestorContext = createContext<GestureRef[]>([]);
export const ResizeTargetContext = createContext<string | null>(null);
export const FlexParentContext = createContext<{ mainAxis: Dimension; width?: number; height?: number }>({ mainAxis: 'height' });

export const useGestureAncestorRefs = () => useContext(GestureAncestorContext);
