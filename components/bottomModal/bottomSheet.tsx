import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { BottomSheetModalComponent } from '@/components/bottomModal/bottomSheetModalComponent';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { useAiSuggestionStore } from '@/editor/aiSuggestionStore';
import type { useEditorFileActions } from '@/components/editor/useEditorFileActions';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { AddComponentMenu } from '@/components/editor/AddComponentMenu';
import { ButtonDefault, ImageDefault, ScrollViewDefault, TextDefault, ViewDefault } from '@/editor/defaultNodes';
import BottomSheetContentAddComponent from '@/components/bottomModal/bottomSheetContentAddComponent';
import BottomSheetContentCanvasSettings from '@/components/bottomModal/bottomSheetContentCanvasSettings';
import BottomSheetContentEditProperties from '@/components/bottomModal/bottomSheetContentEditProperties';

type SheetView = 'add' | 'canvasSettings' | 'edit';

// Indexes into DEFAULT_SNAP_POINTS: 4 = 25%, 6 = 35%. Drawers stay short so the
// canvas stays visible; users can still drag them up to a taller snap point.
const SNAP_INDEX: Record<SheetView, number> = { add: 4, canvasSettings: 4, edit: 6 };

export default function BottomSheet({ onOpenTutorial, fileActions }: {
    onOpenTutorial: () => void;
    fileActions: ReturnType<typeof useEditorFileActions>;
}) {
    const sheetRef = useRef<BottomSheetModal>(null);
    // The sheet starts closed so the canvas is visible; the toolbar opens it.
    const [contentView, setContentView] = useState<SheetView>('add');
    // View to open once a selection that is being cleared has finished clearing.
    const pendingViewRef = useRef<SheetView | null>(null);

    const selectedID = useComponentNodeStore((s) => s.selectedID);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const duplicateNode = useComponentNodeStore((s) => s.duplicateNode);
    const deleteNode = useComponentNodeStore((s) => s.deleteNode);
    const addNode = useComponentNodeStore((s) => s.addNode);
    const aiLoading = useAiSuggestionStore((s) => s.aiLoading);
    const [addMenuOpen, setAddMenuOpen] = useState(false);

    const openView = useCallback((target: SheetView) => {
        setContentView(target);
        sheetRef.current?.present();
        sheetRef.current?.snapToIndex(SNAP_INDEX[target]);
    }, []);

    useEffect(() => {
        if (selectedID) {
            openView('edit');
            return;
        }
        const pending = pendingViewRef.current;
        pendingViewRef.current = null;
        if (pending) {
            openView(pending);
        } else if (contentView === 'edit') {
            sheetRef.current?.dismiss();
        }
        // Only react to selection changes; openView is stable.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedID]);

    const showView = (target: SheetView) => {
        if (selectedID) {
            pendingViewRef.current = target;
            selectNode(null);
        } else {
            openView(target);
        }
    };

    const handleBack = () => selectNode(null);
    const handleDuplicate = () => {
        if (selectedID) duplicateNode(selectedID);
    };
    const handleDelete = () => deleteNode(selectedID);
    const handleOpenCanvasSettings = () => showView('canvasSettings');
    const handleCanvasSettingsBack = () => showView('add');

    const toggleAddMenu = () => {
        if (!addMenuOpen) sheetRef.current?.dismiss();
        setAddMenuOpen((open) => !open);
    };
    const closeAddMenu = () => setAddMenuOpen(false);
    const addAndClose = (node: typeof ViewDefault) => () => {
        addNode(node);
        closeAddMenu();
    };

    const addMenuItems = [
        { label: 'View', icon: 'grid-outline' as const, onPress: addAndClose(ViewDefault) },
        { label: 'Text', icon: 'text-outline' as const, onPress: addAndClose(TextDefault) },
        { label: 'Button', icon: 'navigate-outline' as const, onPress: addAndClose(ButtonDefault) },
        { label: 'Image', icon: 'image-outline' as const, onPress: addAndClose(ImageDefault) },
        { label: 'ScrollView', icon: 'swap-vertical-outline' as const, onPress: addAndClose(ScrollViewDefault) },
    ];

    const toolbarItems = [
        { label: 'Add', icon: 'add' as const, onPress: toggleAddMenu, active: addMenuOpen },
        { label: 'Share', icon: 'share-social-outline' as const, onPress: () => { closeAddMenu(); void fileActions.saveAndShare(); }, disabled: fileActions.isSaving },
        { label: 'Settings', icon: 'settings-outline' as const, onPress: () => { closeAddMenu(); handleOpenCanvasSettings(); } },
        { label: 'AI', icon: 'sparkles-outline' as const, onPress: () => { closeAddMenu(); void useAiSuggestionStore.getState().fetchSuggestions(); }, disabled: aiLoading || fileActions.isSaving },
    ];

    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {addMenuOpen && <AddComponentMenu items={addMenuItems} onClose={closeAddMenu} />}
            <EditorToolbar items={toolbarItems} onMore={() => { closeAddMenu(); showView('add'); }} />
            <BottomSheetModalComponent ref={sheetRef} index={SNAP_INDEX[contentView]}>
                {contentView === 'edit' && (
                    <BottomSheetContentEditProperties
                        onBack={handleBack}
                        onDelete={handleDelete}
                        onDuplicate={handleDuplicate}
                    />
                )}
                {contentView === 'canvasSettings' && (
                    <BottomSheetContentCanvasSettings onBack={handleCanvasSettingsBack} />
                )}
                {contentView === 'add' && (
                    <BottomSheetContentAddComponent
                        fileActions={fileActions}
                        onOpenCanvasSettings={handleOpenCanvasSettings}
                        onOpenTutorial={onOpenTutorial}
                    />
                )}
            </BottomSheetModalComponent>
        </View>
    );
}
