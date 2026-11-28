import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import { useComponentNodeStore, type CanvasState } from '@/editor/componentNodeStore';
import { useProjectStore } from '@/editor/projectStore';
import { cleanFileName, saveComponentFile, shareComponentFileById } from '@/services/componentFileService';

type Draft = Pick<CanvasState, 'fileSession' | 'currentFileId' | 'currentFileName' | 'currentProjectId' | 'componentTree' | 'canvasConfig'>;
type SaveState = { draft: Draft; id: number | null };

function matchesDraft(left: Draft, right: Draft) {
    return left.fileSession === right.fileSession
        && left.currentProjectId === right.currentProjectId
        && left.componentTree === right.componentTree
        && left.canvasConfig === right.canvasConfig
        && cleanFileName(left.currentFileName) === cleanFileName(right.currentFileName);
}

export function useEditorFileActions() {
    const draft = useComponentNodeStore(useShallow((state) => ({
        fileSession: state.fileSession,
        currentFileId: state.currentFileId,
        currentFileName: state.currentFileName,
        currentProjectId: state.currentProjectId,
        componentTree: state.componentTree,
        canvasConfig: state.canvasConfig,
    })));

    const [initialDraft] = useState(draft);
    const [lastSave, setLastSave] = useState<SaveState | null>(
        () => draft.currentFileId === null ? null : { draft, id: draft.currentFileId }
    );
    const lastSuccessfulSave = useRef(lastSave);
    const pendingSave = useRef<Promise<number | null> | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const saveCurrentFile = useCallback((draft: Draft = useComponentNodeStore.getState()) => {
        setIsSaving(true);
        const next = (pendingSave.current ?? Promise.resolve()).then(async () => {
            const previous = lastSuccessfulSave.current;
            if (previous && matchesDraft(previous.draft, draft)) return previous.id;

            try {
                // Use the ID from a preceding autosave if this draft was queued before that save finished.
                const saved = await saveComponentFile({
                    id: previous?.draft.fileSession === draft.fileSession ? previous.id : draft.currentFileId,
                    fileName: draft.currentFileName,
                    componentTree: draft.componentTree,
                    canvasConfig: draft.canvasConfig,
                    projectId: draft.currentProjectId ?? undefined,
                });
                const current = useComponentNodeStore.getState();
                if (current.fileSession === draft.fileSession && current.currentFileId !== saved.id) {
                    current.markFileSaved(saved.id, current.currentFileName);
                }
                const result = { draft, id: saved.id };
                lastSuccessfulSave.current = result;
                setLastSave(result);

                const { loadProjects, selectProject, selectedProjectId } = useProjectStore.getState();
                await Promise.all([
                    loadProjects(),
                    draft.currentProjectId !== null && draft.currentProjectId === selectedProjectId
                        ? selectProject(draft.currentProjectId)
                        : Promise.resolve(),
                ]);
                return saved.id;
            } catch (error) {
                setLastSave({ draft, id: null });
                Alert.alert('Save failed', error instanceof Error ? error.message : 'Unable to save this file.');
                return null;
            }
        }).finally(() => {
            if (pendingSave.current === next) {
                pendingSave.current = null;
                setIsSaving(false);
            }
        });
        pendingSave.current = next;
        return next;
    }, []);

    const saveAndGoHome = useCallback(async () => {
        if (await saveCurrentFile() !== null) router.replace('/');
    }, [saveCurrentFile]);

    const saveAndShare = useCallback(async () => {
        const id = await saveCurrentFile();
        if (id === null) return;

        try {
            await shareComponentFileById(id);
        } catch (error) {
            Alert.alert('Share failed', error instanceof Error ? error.message : 'Unable to share this file.');
        }
    }, [saveCurrentFile]);

    let saveStatus = 'Unsaved changes';
    if (isSaving) saveStatus = 'Saving…';
    else if (lastSave && matchesDraft(lastSave.draft, draft)) saveStatus = lastSave.id === null ? 'Save failed' : 'Saved';
    else if (!lastSave && matchesDraft(initialDraft, draft)) saveStatus = 'Autosave on';

    return { isSaving, saveStatus, saveCurrentFile, saveAndGoHome, saveAndShare };
}
