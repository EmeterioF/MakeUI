import { create } from 'zustand';
import { ComponentNode, CanvasConfig } from './componentNodeTypes';
import { useComponentNodeStore } from './componentNodeStore';
import { generateLayoutSuggestions } from '@/services/aiLayoutService';
import { createComponentFile } from '@/data/componentFileRepository';
import { convertTreeToReactNativeCode } from '@/export/treeToReactNative';

export interface AiSuggestion {
  componentTree: ComponentNode[];
  improvements: string[];
  label: string;
}

interface AiSuggestionState {
  aiSuggestions: AiSuggestion[] | null;
  aiOriginalTree: ComponentNode[] | null;
  aiOriginalCanvasConfig: CanvasConfig | null;
  /** The page on screen: 0 is the original, 1+ is an option. */
  selectedIndex: number;
  /** The option the user picked (1+), or 0 for none. Stays set while the original is shown. */
  chosenIndex: number;
  aiLoading: boolean;
  aiError: string | null;
  showAiPreview: boolean;
  /** True right after an apply, while a one-level undo is still available. */
  undoAvailable: boolean;

  fetchSuggestions: () => Promise<void>;
  selectSuggestion: (index: number) => void;
  applySuggestions: () => void;
  applyWithBackup: (backupFileName: string) => Promise<void>;
  discardSuggestions: () => void;
  togglePreview: () => void;
  /** Restores the tree from before the last apply. Session-only, single level. */
  undoApply: () => void;
  dismissUndo: () => void;
}

export const useAiSuggestionStore = create<AiSuggestionState>((set, get) => {
  let requestId = 0;

  return {
    aiSuggestions: null,
    aiOriginalTree: null,
    aiOriginalCanvasConfig: null,
    selectedIndex: 0,
    chosenIndex: 0,
    aiLoading: false,
    aiError: null,
    showAiPreview: false,
    undoAvailable: false,

    fetchSuggestions: async () => {
      if (get().aiLoading) return;
      const { componentTree, canvasConfig, fileSession } = useComponentNodeStore.getState();
      if (componentTree.length === 0) {
        set({ aiError: 'Add a component before generating layout options.' });
        return;
      }

      const request = ++requestId;
      set({ aiLoading: true, aiError: null, undoAvailable: false });

      try {
        const result = await generateLayoutSuggestions(componentTree, canvasConfig);
        if (request !== requestId) return;
        if (useComponentNodeStore.getState().fileSession !== fileSession) {
          set({ aiLoading: false });
          return;
        }

        set({
          aiSuggestions: result.suggestions,
          aiOriginalTree: componentTree,
          aiOriginalCanvasConfig: canvasConfig,
          selectedIndex: 0,
          chosenIndex: 0,
          showAiPreview: true,
          aiLoading: false,
        });
      } catch (error) {
        if (request !== requestId) return;
        const sameFile = useComponentNodeStore.getState().fileSession === fileSession;
        set({
          aiError: sameFile ? (error instanceof Error ? error.message : 'Could not generate layout options.') : null,
          aiLoading: false,
        });
      }
    },

    selectSuggestion: (index: number) => {
      // Viewing the original keeps the chosen option, so the user can flip back and forth to compare.
      set(index > 0 ? { selectedIndex: index, chosenIndex: index } : { selectedIndex: index });
    },

    applySuggestions: () => {
      const { aiSuggestions, chosenIndex } = get();
      if (!aiSuggestions || chosenIndex < 1 || !aiSuggestions[chosenIndex - 1]) return;

      useComponentNodeStore.getState().replaceTree(aiSuggestions[chosenIndex - 1].componentTree);

      set({
        aiSuggestions: null,
        // Keep aiOriginalTree so the apply can be undone below.
        selectedIndex: 0,
        chosenIndex: 0,
        showAiPreview: false,
        aiError: null,
        undoAvailable: true,
      });
    },

    applyWithBackup: async (backupFileName: string) => {
      const { aiSuggestions, chosenIndex, aiOriginalTree, aiOriginalCanvasConfig } = get();
      if (!aiSuggestions || chosenIndex < 1 || !aiSuggestions[chosenIndex - 1] || !aiOriginalTree || !aiOriginalCanvasConfig) return;

      const { currentProjectId, fileSession } = useComponentNodeStore.getState();
      const selectedSuggestion = aiSuggestions[chosenIndex - 1];

      // Create backup file with original tree and canvas config
      const code = convertTreeToReactNativeCode(aiOriginalTree, aiOriginalCanvasConfig);
      await createComponentFile(
        backupFileName,
        code,
        aiOriginalTree,
        aiOriginalCanvasConfig,
        currentProjectId ?? undefined
      );
      if (useComponentNodeStore.getState().fileSession !== fileSession) return;

      // Apply the AI suggestion to current editor
      useComponentNodeStore.getState().replaceTree(selectedSuggestion.componentTree);

      set({
        aiSuggestions: null,
        // Keep aiOriginalTree so the apply can be undone below.
        selectedIndex: 0,
        chosenIndex: 0,
        showAiPreview: false,
        aiError: null,
        undoAvailable: true,
      });
    },

    undoApply: () => {
      const { aiOriginalTree } = get();
      if (!aiOriginalTree) return;

      useComponentNodeStore.getState().replaceTree(aiOriginalTree);

      set({
        aiOriginalTree: null,
        undoAvailable: false,
      });
    },

    dismissUndo: () => {
      set({ undoAvailable: false, aiOriginalTree: null, aiOriginalCanvasConfig: null });
    },

    discardSuggestions: () => {
      requestId += 1;
      set({
        aiLoading: false,
        aiSuggestions: null,
        aiOriginalTree: null,
        aiOriginalCanvasConfig: null,
        selectedIndex: 0,
        chosenIndex: 0,
        showAiPreview: false,
        aiError: null,
      });
    },

    togglePreview: () => {
      set((state) => ({ showAiPreview: !state.showAiPreview }));
    },
  };
});
