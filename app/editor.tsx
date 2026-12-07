import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import { colors } from '@/constants/theme';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { ScreenPreviewModal } from '@/components/editor/ScreenPreviewModal';
import { ZoomableCanvas } from '@/components/editor/ZoomableCanvas';
import { FlexParentContext, ResizeTargetContext } from '@/renderer/gestureContext';
import { ResizeHandle } from '@/renderer/ResizeHandle';
import { flexMainAxis, innerFlexSpace } from '@/editor/flexSizing';
import type { Rect } from '@/editor/componentNodeTypes';

export default function EditorScreen() {
    const componentTree = useComponentNodeStore((s) => s.componentTree);
    const canvasConfig = useComponentNodeStore((s) => s.canvasConfig);
    const selectedID = useComponentNodeStore((s) => s.selectedID);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const { aiLoading, aiError, showAiPreview, undoAvailable, undoApply, dismissUndo } = useAiSuggestionStore();
    const { visible: tutorialVisible, showTutorial, dismissTutorial } = useTutorial();

    // The screen is laid out at the full window size and zoomed out to fit, like the exported screen.
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const screen = useMemo(() => ({ width: screenWidth, height: screenHeight }), [screenWidth, screenHeight]);
    const [canvasBounds, setCanvasBounds] = useState<Rect>();
    const rootLayout = useMemo(() => ({ mainAxis: flexMainAxis(canvasConfig.style.flexDirection),
        ...innerFlexSpace(screen, canvasConfig.style) }), [canvasConfig, screen]);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [resizeTarget, setResizeTarget] = useState<string | null>(null);
    const activeResizeTarget = resizeTarget === selectedID ? resizeTarget : null;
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
                <ResizeTargetContext.Provider value={activeResizeTarget}>
                    <ZoomableCanvas frame={screen} onMeasure={setCanvasBounds} style={styles.canvas}
                        overlay={activeResizeTarget && canvasBounds ? <ResizeHandle key={activeResizeTarget} id={activeResizeTarget} canvas={canvasBounds} /> : null}>
                        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => selectNode(null)} />
                        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, canvasConfig.style]}>
                            <FlexParentContext.Provider value={rootLayout}>
                                {componentTree.map((node) => <ComponentRenderer key={node.id} node={node} />)}
                            </FlexParentContext.Provider>
                        </View>
                    </ZoomableCanvas>
                </ResizeTargetContext.Provider>
                <BottomSheet onOpenTutorial={showTutorial} onPreview={() => setPreviewOpen(true)} fileActions={fileActions}
                    resizeTarget={activeResizeTarget} onResizeTargetChange={setResizeTarget} />
                {previewOpen && <ScreenPreviewModal tree={componentTree} canvas={canvasConfig} onClose={() => setPreviewOpen(false)} />}
                <AiPreviewOverlay canvasSize={screen} />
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
        // Stop just above the floating toolbar, the same offset the menus and toasts use.
        marginBottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
    },
});
