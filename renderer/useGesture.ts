import { useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { type LayoutChangeEvent, type View } from 'react-native';
import { Gesture, type GestureType } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { ComponentNode } from '@/editor/componentNodeTypes';
import { CanvasViewport } from '@/renderer/canvasViewport';
import { useGestureAncestorRefs } from '@/renderer/gestureContext';

const LONG_PRESS_TIME = 200;

export function useGesture(node: ComponentNode) {
    const viewport = useContext(CanvasViewport);
    const { zoom, pinch } = viewport;
    const ancestors = useGestureAncestorRefs();
    const tapRef = useRef<GestureType>(undefined);
    const panRef = useRef<GestureType>(undefined);
    const refs = useMemo(() => [tapRef, panRef], []);
    const layoutRef = useRef<View>(null);
    const dimensions = useRef({ width: 0, height: 0 });
    const frameOffset = useRef({ x: 0, y: 0 });
    const dropTarget = useRef<string | null>(null);
    const cancelledByPinch = useRef(false);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);

    const measure = useCallback(() => {
        layoutRef.current?.measureInWindow((x, y, width, height) => {
            if (width <= 0 || height <= 0) return;
            const { width: layoutWidth, height: layoutHeight } = dimensions.current;
            useComponentNodeStore.getState().updateNodeLayout(node.id, {
                x, y, width: layoutWidth * zoom, height: layoutHeight * zoom,
            });
        });
    }, [node.id, zoom]);

    useEffect(() => {
        // A viewport transform can move a node without firing its layout event.
        const frame = requestAnimationFrame(measure);
        return () => cancelAnimationFrame(frame);
    }, [measure, viewport]);

    const reportLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
        dimensions.current = { width: layout.width, height: layout.height };
        measure();
    };

    const gesture = useMemo(() => {
        const tap = Gesture.Tap().withRef(tapRef).runOnJS(true).maxDuration(LONG_PRESS_TIME - 25)
            .blocksExternalGesture(...ancestors)
            .onTouchesDown((event, manager) => {
                if (event.numberOfTouches > 1) manager.fail();
            })
            .onEnd((_event, success) => {
                if (success) useComponentNodeStore.getState().selectNode(node.id);
            });

        const pan = Gesture.Pan().withRef(panRef).runOnJS(true).maxPointers(1)
            .activateAfterLongPress(LONG_PRESS_TIME).blocksExternalGesture(...ancestors)
            .onBegin(() => { cancelledByPinch.current = false; })
            .onTouchesDown((event) => {
                if (event.numberOfTouches > 1) cancelledByPinch.current = true;
            })
            .onStart((event) => {
                const bounds = useComponentNodeStore.getState().layoutBounds[node.id];
                frameOffset.current = bounds
                    ? { x: event.absoluteX - (bounds.x + event.x * zoom), y: event.absoluteY - (bounds.y + event.y * zoom) }
                    : { x: 0, y: 0 };
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            })
            .onUpdate((event) => {
                if (cancelledByPinch.current) return;
                translateX.set(event.translationX / zoom);
                translateY.set(event.translationY / zoom);
                dropTarget.current = useComponentNodeStore.getState().previewDropTarget(
                    node.id, event.absoluteX - frameOffset.current.x, event.absoluteY - frameOffset.current.y,
                );
            })
            .onEnd((event, success) => {
                if (!success || cancelledByPinch.current) return;
                const { dropNodeIntoParent, reorderNodeAtPoint } = useComponentNodeStore.getState();
                const target = dropTarget.current;
                const moved = target !== null && dropNodeIntoParent(node.id, target, event.translationX / zoom, event.translationY / zoom);
                if (moved || reorderNodeAtPoint(node.id, event.absoluteX - frameOffset.current.x, event.absoluteY - frameOffset.current.y)) {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
            })
            .onFinalize(() => {
                if (dropTarget.current !== null) useComponentNodeStore.getState().clearDropTarget();
                dropTarget.current = null;
                translateX.set(withSpring(0, { duration: 320, dampingRatio: 0.85 }));
                translateY.set(withSpring(0, { duration: 320, dampingRatio: 0.85 }));
            });

        if (pinch) {
            tap.simultaneousWithExternalGesture(pinch);
            pan.simultaneousWithExternalGesture(pinch);
        }
        return Gesture.Exclusive(pan, tap);
    }, [ancestors, node.id, pinch, translateX, translateY, zoom]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }],
    }));

    return { gesture, refs, animatedStyle, layoutRef, reportLayout, dimensions };
}
