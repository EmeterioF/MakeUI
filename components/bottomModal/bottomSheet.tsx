import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { useAiSuggestionStore } from '@/editor/aiSuggestionStore';
import type { useEditorFileActions } from '@/components/editor/useEditorFileActions';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { EditorPanel } from '@/components/editor/EditorPanel';
import { EditorMorePanel } from '@/components/editor/EditorMorePanel';
import { AddComponentMenu } from '@/components/editor/AddComponentMenu';
import { componentIcon } from '@/components/bottomModal/editProperties/propertyIcons';
import { ButtonDefault, ImageDefault, ScrollViewDefault, TextDefault, ViewDefault } from '@/editor/defaultNodes';
import BottomSheetContentCanvasSettings from '@/components/bottomModal/bottomSheetContentCanvasSettings';
import BottomSheetContentEditProperties from '@/components/bottomModal/bottomSheetContentEditProperties';

type Panel = 'canvasSettings' | 'more' | null;

// Editor chrome: floating toolbar plus on-demand floating panels. No drawers.
// The properties panel shows whenever a component is selected.
export default function BottomSheet({ onOpenTutorial, fileActions }: {
    onOpenTutorial: () => void;
    fileActions: ReturnType<typeof useEditorFileActions>;
}) {
    const [panel, setPanel] = useState<Panel>(null);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [propertiesExpanded, setPropertiesExpanded] = useState(false);

    const selectedID = useComponentNodeStore((s) => s.selectedID);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const duplicateNode = useComponentNodeStore((s) => s.duplicateNode);
    const deleteNode = useComponentNodeStore((s) => s.deleteNode);
    const addNode = useComponentNodeStore((s) => s.addNode);
    const aiLoading = useAiSuggestionStore((s) => s.aiLoading);

    // Selecting a component hands the space to its properties panel.
    useEffect(() => {
        if (selectedID) {
            setPanel(null);
            setAddMenuOpen(false);
        } else {
            setPropertiesExpanded(false);
        }
    }, [selectedID]);

    const closeAll = () => {
        setPanel(null);
        setAddMenuOpen(false);
    };

    const showPanel = (target: Exclude<Panel, null>) => {
        if (selectedID) selectNode(null);
        setAddMenuOpen(false);
        setPanel((current) => (current === target ? null : target));
    };

    const toggleAddMenu = () => {
        if (selectedID) selectNode(null);
        setPanel(null);
        setAddMenuOpen((open) => !open);
    };

    const addAndClose = (node: typeof ViewDefault) => () => {
        addNode(node);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setAddMenuOpen(false);
    };

    const addMenuItems = [
        { label: 'View', icon: componentIcon('View'), onPress: addAndClose(ViewDefault) },
        { label: 'Text', icon: componentIcon('Text'), onPress: addAndClose(TextDefault) },
        { label: 'Button', icon: componentIcon('Button'), onPress: addAndClose(ButtonDefault) },
        { label: 'Image', icon: componentIcon('Image'), onPress: addAndClose(ImageDefault) },
        { label: 'ScrollView', icon: componentIcon('ScrollView'), onPress: addAndClose(ScrollViewDefault) },
    ];

    const toolbarItems = [
        { label: 'Add', icon: 'add' as const, onPress: toggleAddMenu, active: addMenuOpen },
        { label: 'Share', icon: 'share-social-outline' as const, onPress: () => { closeAll(); void fileActions.saveAndShare(); }, disabled: fileActions.isSaving },
        { label: 'Settings', icon: 'settings-outline' as const, onPress: () => showPanel('canvasSettings'), active: panel === 'canvasSettings' },
        { label: 'AI', icon: 'sparkles-outline' as const, onPress: () => { closeAll(); void useAiSuggestionStore.getState().fetchSuggestions(); }, disabled: aiLoading || fileActions.isSaving },
    ];

    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {addMenuOpen && <AddComponentMenu items={addMenuItems} onClose={() => setAddMenuOpen(false)} />}

            {selectedID && (
                <EditorPanel heightPct={propertiesExpanded ? 62 : 46}>
                    <BottomSheetContentEditProperties
                        onBack={() => selectNode(null)}
                        onDelete={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            deleteNode(selectedID);
                        }}
                        onDuplicate={() => duplicateNode(selectedID)}
                        onExpandChange={setPropertiesExpanded}
                    />
                </EditorPanel>
            )}

            {!selectedID && panel === 'canvasSettings' && (
                <EditorPanel heightPct={34}>
                    <BottomSheetContentCanvasSettings onBack={() => setPanel(null)} />
                </EditorPanel>
            )}

            {!selectedID && panel === 'more' && (
                <EditorPanel heightPct={30}>
                    <EditorMorePanel fileActions={fileActions} onOpenTutorial={onOpenTutorial} />
                </EditorPanel>
            )}

            <EditorToolbar items={toolbarItems} onMore={() => showPanel('more')} />
        </View>
    );
}
