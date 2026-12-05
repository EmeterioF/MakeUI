import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { useAiSuggestionStore } from '@/editor/aiSuggestionStore';
import type { useEditorFileActions } from '@/components/editor/useEditorFileActions';
import { EditorToolbar, TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { EditorPanel } from '@/components/editor/EditorPanel';
import { EditorMorePanel } from '@/components/editor/EditorMorePanel';
import { AddComponentMenu } from '@/components/editor/AddComponentMenu';
import { componentIcon } from '@/components/bottomModal/editProperties/propertyIcons';
import { ButtonDefault, ImageDefault, ScrollViewDefault, TextDefault, TextInputDefault, ViewDefault } from '@/editor/defaultNodes';
import BottomSheetContentCanvasSettings from '@/components/bottomModal/bottomSheetContentCanvasSettings';
import BottomSheetContentEditProperties from '@/components/bottomModal/bottomSheetContentEditProperties';
import { PressableScale } from '@/components/common/PressableScale';
import { colors, floating } from '@/constants/theme';
import { InputTypePicker } from '@/components/editor/InputTypePicker';
import { isChoiceInput } from '@/editor/componentNodeTypes';

type Panel = 'canvasSettings' | 'more' | null;

// Editor chrome: floating toolbar plus on-demand floating panels. No drawers.
// The properties panel shows whenever a component is selected.
export default function BottomSheet({ onOpenTutorial, onPreview, fileActions, resizeTarget, onResizeTargetChange }: {
    onOpenTutorial: () => void;
    onPreview: () => void;
    fileActions: ReturnType<typeof useEditorFileActions>;
    resizeTarget: string | null;
    onResizeTargetChange: (id: string | null) => void;
}) {
    const [panel, setPanel] = useState<Panel>(null);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [choosingInput, setChoosingInput] = useState(false);
    const [propertiesExpanded, setPropertiesExpanded] = useState(false);

    const selectedID = useComponentNodeStore((s) => s.selectedID);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const duplicateNode = useComponentNodeStore((s) => s.duplicateNode);
    const deleteNode = useComponentNodeStore((s) => s.deleteNode);
    const addNode = useComponentNodeStore((s) => s.addNode);
    const aiLoading = useAiSuggestionStore((s) => s.aiLoading);

    // Selecting a component hands the space to its properties panel.
    useEffect(() => {
        setPropertiesExpanded(false);
        onResizeTargetChange(null);
        if (selectedID) {
            setPanel(null);
            setAddMenuOpen(false);
        }
    }, [selectedID, onResizeTargetChange]);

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
        { label: 'Input', icon: componentIcon('TextInput'), onPress: () => { setAddMenuOpen(false); setChoosingInput(true); } },
        { label: 'Button', icon: componentIcon('Button'), onPress: addAndClose(ButtonDefault) },
        { label: 'Image', icon: componentIcon('Image'), onPress: addAndClose(ImageDefault) },
        { label: 'Scroll view', icon: componentIcon('ScrollView'), onPress: addAndClose(ScrollViewDefault) },
    ];

    const toolbarItems = [
        { label: 'Add', icon: 'add' as const, onPress: toggleAddMenu, active: addMenuOpen },
        { label: 'Preview', icon: 'play-outline' as const, onPress: () => { closeAll(); onPreview(); } },
        { label: 'Share', icon: 'share-social-outline' as const, onPress: () => { closeAll(); void fileActions.saveAndShare(); }, disabled: fileActions.isSaving },
        { label: 'Settings', icon: 'settings-outline' as const, onPress: () => showPanel('canvasSettings'), active: panel === 'canvasSettings' },
        { label: 'AI', icon: 'sparkles-outline' as const, onPress: () => { closeAll(); void useAiSuggestionStore.getState().fetchSuggestions(); }, disabled: aiLoading || fileActions.isSaving },
    ];

    if (resizeTarget !== null) {
        return (
            <View style={[styles.resizeBar, floating]}>
                <Text style={styles.resizeHint}>Drag the corner handle to resize</Text>
                <PressableScale accessibilityRole="button" onPress={() => onResizeTargetChange(null)} style={styles.done}>
                    <Text style={styles.doneLabel}>Done</Text>
                </PressableScale>
            </View>
        );
    }

    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {addMenuOpen && <AddComponentMenu items={addMenuItems} onClose={() => setAddMenuOpen(false)} />}
            {choosingInput && <InputTypePicker onClose={() => setChoosingInput(false)} onSelect={(inputKind) => {
                setChoosingInput(false);
                addAndClose({
                    ...TextInputDefault, inputKind,
                    options: inputKind === 'radio' || inputKind === 'checkbox' ? [{ id: 'option-1', label: 'Option 1' }] : undefined,
                    content: inputKind === 'radio' ? 'Choose an option' : TextInputDefault.content,
                    style: isChoiceInput(inputKind)
                        ? { ...TextInputDefault.style, borderWidth: 0, padding: 0, minHeight: 44 }
                        : TextInputDefault.style,
                })();
            }} />}

            {selectedID && (
                <EditorPanel heightPct={propertiesExpanded ? 62 : 46}>
                    <BottomSheetContentEditProperties
                        onBack={() => selectNode(null)}
                        onDelete={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            deleteNode(selectedID);
                        }}
                        onDuplicate={() => duplicateNode(selectedID)}
                        onResize={() => { setPropertiesExpanded(false); onResizeTargetChange(selectedID); }}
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

const styles = StyleSheet.create({
    resizeBar: {
        position: 'absolute', left: 12, right: 12, bottom: TOOLBAR_BOTTOM, minHeight: TOOLBAR_HEIGHT,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg,
    },
    resizeHint: { flex: 1, fontSize: 14, color: colors.textSecondary },
    done: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: colors.text, borderRadius: 10 },
    doneLabel: { color: colors.bg, fontWeight: '600' },
});
