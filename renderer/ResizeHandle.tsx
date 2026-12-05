import { useContext, useRef, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { colors } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { getFlexSizingContext, sizeModeStyle } from '@/editor/flexSizing';
import { CanvasViewport } from '@/renderer/canvasViewport';
import { useGestureAncestorRefs } from '@/renderer/gestureContext';

type Size = { width: number; height: number };

export function ResizeHandle({ id, dimensions }: { id: string; dimensions: RefObject<Size> }) {
    const { zoom, pinch } = useContext(CanvasViewport);
    const ancestors = useGestureAncestorRefs();
    const start = useRef(dimensions.current);
    const cancelled = useRef(false);
    const preview = useSharedValue<Size | null>(null);

    const resize = Gesture.Pan().runOnJS(true).minDistance(4).maxPointers(1)
        .blocksExternalGesture(...ancestors)
        .onBegin(() => { cancelled.current = false; })
        .onTouchesDown((event) => {
            if (event.numberOfTouches > 1) {
                cancelled.current = true;
                preview.set(null);
            }
        })
        .onStart(() => { start.current = dimensions.current; })
        .onUpdate(({ translationX, translationY }) => {
            if (cancelled.current) return;
            preview.set({
                width: Math.max(1, start.current.width + translationX / zoom),
                height: Math.max(1, start.current.height + translationY / zoom),
            });
        })
        .onEnd(({ translationX, translationY }, success) => {
            if (!success || cancelled.current) return;
            const widthChanged = Math.abs(translationX) >= 4;
            const heightChanged = Math.abs(translationY) >= 4;
            if (!widthChanged && !heightChanged) return;

            const state = useComponentNodeStore.getState();
            const context = getFlexSizingContext(state, id);
            state.editNode(id, { style: {
                ...(widthChanged && sizeModeStyle('width', 'fixed', context, start.current.width + translationX / zoom)),
                ...(heightChanged && sizeModeStyle('height', 'fixed', context, start.current.height + translationY / zoom)),
            } });
        })
        .onFinalize(() => preview.set(null));

    if (pinch) resize.simultaneousWithExternalGesture(pinch);

    const outline = useAnimatedStyle(() => {
        const size = preview.get();
        return size ? { ...size, opacity: 1 } : { opacity: 0 };
    });

    return (
        <>
            <Animated.View pointerEvents="none" style={[styles.preview, outline]} />
            <GestureDetector gesture={resize}>
                <View collapsable={false} style={[styles.touchArea, { width: 44 / zoom, height: 44 / zoom, padding: 4 / zoom }]}>
                    <View style={[styles.handle, { width: 12 / zoom, height: 12 / zoom }]} />
                </View>
            </GestureDetector>
        </>
    );
}

const styles = StyleSheet.create({
    touchArea: {
        position: 'absolute', right: 0, bottom: 0,
        justifyContent: 'flex-end', alignItems: 'flex-end',
    },
    handle: { borderWidth: 1, borderColor: colors.bg, backgroundColor: colors.text, borderRadius: 3 },
    preview: { position: 'absolute', top: 0, left: 0, borderWidth: 1, borderColor: colors.text },
});
