import { create } from 'zustand';
import type { ComponentStyle } from '@/editor/componentNodeTypes';

export type ColorField = keyof Pick<ComponentStyle, 'backgroundColor' | 'borderColor' | 'color'>;

type ColorPreview = { nodeId: string; field: ColorField; color: string };

export const useColorPreviewStore = create<{ preview: ColorPreview | null }>(() => ({ preview: null }));
