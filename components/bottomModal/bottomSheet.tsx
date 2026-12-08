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
import { ButtonDefault, ImageDefault, ScrollViewDefault, TextDefault, TextInputDefault, ViewDefault } from '@/editor/defaultNodes';
import BottomSheetContentCanvasSettings from '@/components/bottomModal/bottomSheetContentCanvasSettings';
import BottomSheetContentEditProperties from '@/components/bottomModal/bottomSheetContentEditProperties';
import { ResizeBar } from '@/components/editor/ResizeBar';
import { InputTypePicker } from '@/components/editor/InputTypePicker';
import { isChoiceInput } from '@/editor/componentNodeTypes';
import { findNode } from '@/editor/componentNodeTreeUtils';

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
    const selectedNodeType = useComponentNodeStore((s) => findNode(s.componentTree, s.selectedID)?.type);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const duplicateNode = useComponentNodeStore((s) => s.duplicateNode);
    const deleteNode = useComponentNodeStore((s) => s.deleteNode);
    const addNode = useComponentNodeStore((s) => s.addNode);
    const aiLoading = useAiSuggestionStore((s) => s.aiLoading);
    const canUndo = useComponentNodeStore((s) => s.past.length > 0);
    const canRedo = useComponentNodeStore((s) => s.future.length > 0);
    const undo = useComponentNodeStore((s) => s.undo);
    const redo = useComponentNodeStore((s) => s.redo);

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
        // A selected View/ScrollView stays selected so the new component is added inside it.
        const selectedIsContainer = selectedNodeType === 'View' || selectedNodeType === 'ScrollView';
        if (selectedID && !selectedIsContainer) selectNode(null);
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
        { label: 'Undo', icon: 'arrow-undo-outline' as const, onPress: undo, disabled: !canUndo, hideLabel: true },
        { label: 'Redo', icon: 'arrow-redo-outline' as const, onPress: redo, disabled: !canRedo, hideLabel: true },
        { label: 'Share', icon: 'share-social-outline' as const, onPress: () => { closeAll(); void fileActions.saveAndShare(); }, disabled: fileActions.isSaving },
        { label: 'Settings', icon: 'settings-outline' as const, onPress: () => showPanel('canvasSettings'), active: panel === 'canvasSettings' },
        { label: 'AI', icon: 'sparkles-outline' as const, onPress: () => { closeAll(); void useAiSuggestionStore.getState().fetchSuggestions(); }, disabled: aiLoading || fileActions.isSaving },
    ];

    if (resizeTarget !== null) {
        return <ResizeBar key={resizeTarget} id={resizeTarget} onDone={() => onResizeTargetChange(null)} />;
    }

    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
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
                    <EditorMorePanel fileActions={fileActions} onOpenTutorial={onOpenTutorial}
                        onPreview={() => { closeAll(); onPreview(); }} />
                </EditorPanel>
            )}

            {/* Rendered after the panels so the add menu stays on top of a selected component's properties. */}
            {addMenuOpen && <AddComponentMenu items={addMenuItems} onClose={() => setAddMenuOpen(false)} />}

            <EditorToolbar items={toolbarItems} onMore={() => showPanel('more')} />
        </View>
    );
}
