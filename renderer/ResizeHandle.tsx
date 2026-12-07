import { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { colors } from '@/constants/theme';
import { useCanvasView } from '@/editor/canvasView';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { ComponentStyle, Rect } from '@/editor/componentNodeTypes';
import { getFlexSizingContext, resizeHandlePosition, sizeModeStyle } from '@/editor/flexSizing';
import { useResizeDraft } from '@/editor/resizeDraft';

type Size = { width: number; height: number };
const RESIZE_THRESHOLD = 4;
const TOUCH_SIZE = 44;

export function ResizeHandle({ id, canvas }: { id: string; canvas: Rect }) {
    const bounds = useComponentNodeStore((state) => state.layoutBounds[id]);
    const start = useRef<Size | null>(null);
    const context = useRef<ReturnType<typeof getFlexSizingContext> | null>(null);
    const onResize = useCallback((style: ComponentStyle | null) => {
        useResizeDraft.setState({ draft: style ? { id, style } : null });
    }, [id]);
    useEffect(() => () => onResize(null), [onResize]);

    const getDraft = useCallback((dx: number, dy: number): ComponentStyle | null => {
        if (!start.current || !context.current) return null;
        const widthChanged = Math.abs(dx) >= RESIZE_THRESHOLD;
        const heightChanged = Math.abs(dy) >= RESIZE_THRESHOLD;
        if (!widthChanged && !heightChanged) return null;
        return {
            ...(widthChanged && sizeModeStyle('width', 'preferred', context.current, start.current.width + dx)),
            ...(heightChanged && sizeModeStyle('height', 'preferred', context.current, start.current.height + dy)),
        };
    }, []);

    const resize = useMemo(() => Gesture.Pan().runOnJS(true).minDistance(RESIZE_THRESHOLD).maxPointers(1)
        .onStart(() => {
            const state = useComponentNodeStore.getState();
            const bounds = state.layoutBounds[id];
            // Screen points back to the design's own units, so the size and finger distance match the zoom.
            const zoom = useCanvasView.getState().zoom;
            start.current = bounds ? { width: bounds.width / zoom, height: bounds.height / zoom } : null;
            context.current = getFlexSizingContext(state, id);
        })
        .onTouchesDown((event) => {
            if (event.numberOfTouches > 1) {
                start.current = null;
                onResize(null);
            }
        })
        .onUpdate(({ translationX, translationY }) => {
            const zoom = useCanvasView.getState().zoom;
            onResize(getDraft(translationX / zoom, translationY / zoom));
        })
        .onEnd(({ translationX, translationY }, success) => {
            const zoom = useCanvasView.getState().zoom;
            const style = success && getDraft(translationX / zoom, translationY / zoom);
            if (style) useComponentNodeStore.getState().editNode(id, { style });
        })
        .onFinalize(() => {
            start.current = null;
            onResize(null);
        }), [getDraft, id, onResize]);

    if (!bounds) return null;
    return (
        <GestureDetector gesture={resize}>
            <View collapsable={false} style={[styles.touchArea, resizeHandlePosition(bounds, canvas, TOUCH_SIZE)]}>
                <View style={styles.handle} />
            </View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    touchArea: {
        position: 'absolute', zIndex: 10,
        width: TOUCH_SIZE, height: TOUCH_SIZE, padding: 4,
        justifyContent: 'flex-end', alignItems: 'flex-end',
    },
    handle: {
        width: 14, height: 14, borderWidth: 1, borderColor: colors.bg,
        backgroundColor: colors.text, borderRadius: 4,
    },
});
