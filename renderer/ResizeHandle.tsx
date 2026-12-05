import { useCallback, useMemo, useRef, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { colors } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { ComponentStyle } from '@/editor/componentNodeTypes';
import { getFlexSizingContext, sizeModeStyle } from '@/editor/flexSizing';
import { useGestureAncestorRefs } from '@/renderer/gestureContext';

type Size = { width: number; height: number };
const RESIZE_THRESHOLD = 4;

export function ResizeHandle({ id, dimensions, onResize }: {
    id: string;
    dimensions: RefObject<Size>;
    onResize: (draft: ComponentStyle | null) => void;
}) {
    const ancestors = useGestureAncestorRefs();
    const start = useRef<Size | null>(null);
    const context = useRef<ReturnType<typeof getFlexSizingContext> | null>(null);

    const getDraft = useCallback((dx: number, dy: number): ComponentStyle | null => {
        if (!start.current || !context.current) return null;
        const widthChanged = Math.abs(dx) >= RESIZE_THRESHOLD;
        const heightChanged = Math.abs(dy) >= RESIZE_THRESHOLD;
        if (!widthChanged && !heightChanged) return null;
        return {
            ...(widthChanged && sizeModeStyle('width', 'fixed', context.current, start.current.width + dx)),
            ...(heightChanged && sizeModeStyle('height', 'fixed', context.current, start.current.height + dy)),
        };
    }, []);

    const resize = useMemo(() => Gesture.Pan().runOnJS(true).minDistance(RESIZE_THRESHOLD).maxPointers(1)
        .blocksExternalGesture(...ancestors)
        .onStart(() => {
            start.current = dimensions.current;
            context.current = getFlexSizingContext(useComponentNodeStore.getState(), id);
        })
        .onTouchesDown((event) => {
            if (event.numberOfTouches > 1) {
                start.current = null;
                onResize(null);
            }
        })
        .onUpdate(({ translationX, translationY }) => onResize(getDraft(translationX, translationY)))
        .onEnd(({ translationX, translationY }, success) => {
            const style = success && getDraft(translationX, translationY);
            if (style) useComponentNodeStore.getState().editNode(id, { style });
        })
        .onFinalize(() => {
            start.current = null;
            onResize(null);
        }), [ancestors, dimensions, getDraft, id, onResize]);

    return (
        <GestureDetector gesture={resize}>
            <View collapsable={false} style={styles.touchArea}>
                <View style={styles.handle} />
            </View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    touchArea: {
        position: 'absolute', right: 0, bottom: 0,
        width: 44, height: 44, padding: 4,
        justifyContent: 'flex-end', alignItems: 'flex-end',
    },
    handle: {
        width: 14, height: 14, borderWidth: 1, borderColor: colors.bg,
        backgroundColor: colors.text, borderRadius: 4,
    },
});
