import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { ReorderIndicator } from '@/components/editor/ReorderIndicator';
import { UndoRedoButtons } from '@/components/editor/UndoRedoButtons';
import { FlexParentContext, ResizeTargetContext } from '@/renderer/gestureContext';
import { ResizeHandle } from '@/renderer/ResizeHandle';
import { flexMainAxis, innerFlexSpace } from '@/editor/flexSizing';

export default function EditorScreen() {
    const componentTree = useComponentNodeStore((s) => s.componentTree);
    const canvasConfig = useComponentNodeStore((s) => s.canvasConfig);
    const selectedID = useComponentNodeStore((s) => s.selectedID);
    const selectNode = useComponentNodeStore((s) => s.selectNode);
    const { aiLoading, aiError, showAiPreview, undoAvailable, undoApply, dismissUndo } = useAiSuggestionStore();
    const { visible: tutorialVisible, showTutorial, dismissTutorial } = useTutorial();

    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const canvasBounds = useComponentNodeStore((s) => s.canvasBounds);
    const setCanvasBounds = useComponentNodeStore((s) => s.setCanvasBounds);
    const canvasRef = useRef<View>(null);
    const rootLayout = useMemo(() => ({ mainAxis: flexMainAxis(canvasConfig.style.flexDirection),
        ...(canvasSize.width > 0 && innerFlexSpace(canvasSize, canvasConfig.style)) }), [canvasConfig, canvasSize]);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [resizeTarget, setResizeTarget] = useState<string | null>(null);
    const activeResizeTarget = resizeTarget === selectedID ? resizeTarget : null;
    const measureCanvas = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setCanvasSize((current) => current.width === width && current.height === height ? current : { width, height });
        canvasRef.current?.measureInWindow((x, y, width, height) => setCanvasBounds({ x, y, width, height }));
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
                {/* Own row above the canvas, so the buttons never cover or block the work area. */}
                <SafeAreaView edges={['top']} style={styles.topBar}>
                    <UndoRedoButtons />
                </SafeAreaView>
                <ResizeTargetContext.Provider value={activeResizeTarget}>
                    <View ref={canvasRef} collapsable={false} onLayout={measureCanvas} style={styles.canvas}>
                        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => selectNode(null)} />
                        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, canvasConfig.style]}>
                            <FlexParentContext.Provider value={rootLayout}>
                                {componentTree.map((node) => <ComponentRenderer key={node.id} node={node} />)}
                            </FlexParentContext.Provider>
                        </View>
                        {activeResizeTarget && canvasBounds && <ResizeHandle key={activeResizeTarget} id={activeResizeTarget} canvas={canvasBounds} />}
                        {canvasBounds && <ReorderIndicator canvas={canvasBounds} />}
                    </View>
                </ResizeTargetContext.Provider>
                <BottomSheet onOpenTutorial={showTutorial} onPreview={() => setPreviewOpen(true)} fileActions={fileActions}
                    resizeTarget={activeResizeTarget} onResizeTargetChange={setResizeTarget} />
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
    topBar: {
        backgroundColor: colors.bg,
    },
    canvas: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        // Stop just above the floating toolbar, the same offset the menus and toasts use.
        marginBottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
    },
});
