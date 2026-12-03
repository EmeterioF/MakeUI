import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressableScale } from '@/components/common/PressableScale';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import ComponentRenderer from '@/renderer/componentRenderer';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import BottomSheet from '@/components/bottomModal/bottomSheet';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { AiPreviewOverlay } from '@/components/ai/AiPreviewOverlay';
import { AiLoadingIndicator } from '@/components/ai/AiLoadingIndicator';
import { useEditorFileActions } from '@/components/editor/useEditorFileActions';
import { useAutoSave } from '@/components/editor/useAutoSave';
import { AiErrorToast } from '@/components/ai/AiErrorToast';
import { AiUndoToast } from '@/components/ai/AiUndoToast';
import { useAiSuggestionStore } from '@/editor/aiSuggestionStore';
import TutorialOverlay from '@/components/tutorial/TutorialOverlay';
import { useTutorial } from '@/hooks/useTutorial';
import { preloadTutorialAssets } from '@/components/tutorial/preloadTutorialAssets';
import { colors, floating } from '@/constants/theme';

export default function EditorScreen() {
    const insets = useSafeAreaInsets();
    const componentTree = useComponentNodeStore((s) => s.componentTree);
    const canvasConfig = useComponentNodeStore((s) => s.canvasConfig);
    const { aiLoading, aiError, showAiPreview, undoAvailable, undoApply, dismissUndo } = useAiSuggestionStore();
    const { visible: tutorialVisible, showTutorial, dismissTutorial } = useTutorial();

    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const measureCanvas = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setCanvasSize((current) => current.width === width && current.height === height ? current : { width, height });
    };
    const dismissAiError = useCallback(() => useAiSuggestionStore.setState({ aiError: null }), []);

    const fileActions = useEditorFileActions();
    useAutoSave(fileActions.saveCurrentFile);

    useEffect(() => {
        // Warm the tutorial image cache while the user works in the editor
        // so the pictures appear instantly when the tutorial opens.
        preloadTutorialAssets();
    }, []);

    return (
        <GestureHandlerRootView style={styles.container}>
            <BottomSheetModalProvider>
                <View
                    onLayout={measureCanvas}
                    style={[styles.canvas, canvasConfig.style]}
                >
                    {componentTree.map((node) => (
                        <ComponentRenderer key={node.id} node={node} />
                    ))}
                </View>

                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Save and close"
                    disabled={fileActions.isSaving}
                    onPress={fileActions.saveAndGoHome}
                    style={[styles.closeButton, { top: insets.top + 12 }, fileActions.isSaving && styles.closeDisabled]}
                >
                    <Ionicons name="close" size={24} color={colors.text} />
                </PressableScale>

                <BottomSheet onOpenTutorial={showTutorial} fileActions={fileActions} />
                <AiPreviewOverlay canvasSize={canvasSize} />
                <AiLoadingIndicator visible={aiLoading && !showAiPreview} />
                <AiErrorToast message={showAiPreview ? null : aiError} onDismiss={dismissAiError} />
                <AiUndoToast visible={undoAvailable} onUndo={undoApply} onDismiss={dismissUndo} />
                <TutorialOverlay visible={tutorialVisible} onDismiss={dismissTutorial} />
            </BottomSheetModalProvider>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    canvas: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        marginBottom: '20%',
    },
    closeButton: {
        position: 'absolute',
        left: 12,
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg,
        zIndex: 20,
        ...floating,
    },
    closeDisabled: {
        opacity: 0.4,
    },
});
