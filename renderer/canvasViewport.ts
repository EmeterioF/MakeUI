import { createContext } from 'react';
import type { GestureType } from 'react-native-gesture-handler';

export const CanvasViewport = createContext<{
    zoom: number;
    x: number;
    y: number;
    pinch?: GestureType;
}>({ zoom: 1, x: 0, y: 0 });
