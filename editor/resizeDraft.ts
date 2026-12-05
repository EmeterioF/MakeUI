import { create } from 'zustand';
import type { ComponentStyle } from '@/editor/componentNodeTypes';

export const useResizeDraft = create<{ draft: { id: string; style: ComponentStyle } | null }>(() => ({ draft: null }));
