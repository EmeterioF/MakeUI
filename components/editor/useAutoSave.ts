import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useComponentNodeStore, type CanvasState } from '@/editor/componentNodeStore';

const DEBOUNCE_MS = 1500;

export function useAutoSave(saveCurrentFile: (draft: CanvasState) => Promise<number | null>) {
    useEffect(() => {
        const session = useComponentNodeStore.getState().fileSession;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let pendingDraft: CanvasState | undefined;

        function flush() {
            clearTimeout(timer);
            timer = undefined;
            if (pendingDraft) {
                void saveCurrentFile(pendingDraft);
                pendingDraft = undefined;
            }
        }

        const unsubscribe = useComponentNodeStore.subscribe((state, previous) => {
            if (state.fileSession !== session) return;
            if (
                state.componentTree === previous.componentTree &&
                state.canvasConfig === previous.canvasConfig &&
                state.currentFileName === previous.currentFileName
            ) return;

            pendingDraft = state;
            clearTimeout(timer);
            timer = setTimeout(flush, DEBOUNCE_MS);
        });

        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'inactive' || state === 'background') flush();
        });

        return () => {
            unsubscribe();
            subscription.remove();
            flush();
        };
    }, [saveCurrentFile]);
}
