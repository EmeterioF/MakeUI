import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import ComponentRenderer from '@/renderer/componentRenderer';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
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
import { colors } from '@/constants/theme';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { useCanvasViewport } from '@/components/editor/useCanvasViewport';
import { ScreenPreviewModal } from '@/components/editor/ScreenPreviewModal';
import { CanvasViewport } from '@/renderer/canvasViewport';

export default function EditorScreen() {
    const componentTree = useComponentNodeStore((s) => s.componentTree);
    const canvasConfig = useComponentNodeStore((s) => s.canvasConfig);
    const fileSession = useComponentNodeStore((s) => s.fileSession);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const { aiLoading, aiError, showAiPreview, undoAvailable, undoApply, dismissUndo } = useAiSuggestionStore();
    const { visible: tutorialVisible, showTutorial, dismissTutorial } = useTutorial();

    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [previewOpen, setPreviewOpen] = useState(false);
    const viewport = useCanvasViewport(canvasSize.width, canvasSize.height, fileSession);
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
                <CanvasViewport.Provider value={viewport.context}>
                    <GestureDetector gesture={viewport.pinch}>
                        <View onLayout={measureCanvas} style={styles.canvas}>
                            <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => selectNode(null)} />
                            <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, canvasConfig.style, styles.zoomOrigin, viewport.animatedStyle]}>
                                {componentTree.map((node) => (
                                    <ComponentRenderer key={node.id} node={node} />
                                ))}
                            </Animated.View>
                            {viewport.context.zoom > 1 && (
                                <Pressable accessibilityRole="button" accessibilityLabel="Reset canvas zoom" onPress={viewport.reset} style={styles.zoomReset}>
                                    <Text style={styles.zoomLabel}>{Math.round(viewport.context.zoom * 100)}% · Reset</Text>
                                </Pressable>
                            )}
                        </View>
                    </GestureDetector>
                    <BottomSheet onOpenTutorial={showTutorial} onPreview={() => setPreviewOpen(true)} fileActions={fileActions} />
                </CanvasViewport.Provider>
                {previewOpen && <ScreenPreviewModal tree={componentTree} canvas={canvasConfig} onClose={() => setPreviewOpen(false)} />}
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
        overflow: 'hidden',
        // Stop just above the floating toolbar, the same offset the menus and toasts use.
        marginBottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
    },
    zoomOrigin: { transformOrigin: 'top left' },
    zoomReset: {
        position: 'absolute', top: 12, right: 12, minHeight: 44, paddingHorizontal: 12,
        justifyContent: 'center', backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 1, borderRadius: 10,
    },
    zoomLabel: { color: colors.text, fontWeight: '600' },
});
