import { create } from 'zustand';
import type { SharedValue } from 'react-native-reanimated';
import type { ComponentStyle } from '@/editor/componentNodeTypes';

export type ColorField = keyof Pick<ComponentStyle, 'backgroundColor' | 'borderColor' | 'color'>;

export type ColorPreview = { nodeId: string; field: ColorField; color: SharedValue<string | null> };

export const useColorPreviewStore = create<{ preview: ColorPreview | null }>(() => ({ preview: null }));
