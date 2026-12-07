import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type View } from 'react-native';
import { Gesture, type GestureType } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useCanvasView } from '@/editor/canvasView';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { ComponentNode } from '@/editor/componentNodeTypes';
import { useGestureAncestorRefs } from '@/renderer/gestureContext';

const LONG_PRESS_TIME = 200;

export function useGesture(node: ComponentNode, moveEnabled: boolean) {
    const ancestors = useGestureAncestorRefs();
    const tapRef = useRef<GestureType>(undefined);
    const panRef = useRef<GestureType>(undefined);
    const refs = useMemo(() => [tapRef, panRef], []);
    const layoutRef = useRef<View>(null);
    const frameOffset = useRef({ x: 0, y: 0 });
    const zoom = useRef(1);
    const dropTarget = useRef<string | null>(null);
    const cancelled = useRef(false);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);

    const measure = useCallback(() => {
        layoutRef.current?.measureInWindow((x, y, width, height) => {
            if (width <= 0 || height <= 0) return;
            useComponentNodeStore.getState().updateNodeLayout(node.id, { x, y, width, height });
        });
    }, [node.id]);

    // Zooming moves the node on screen without a layout event, so measure again once the zoom settles.
    useEffect(() => useCanvasView.subscribe(() => { requestAnimationFrame(measure); }), [measure]);

    const gesture = useMemo(() => {
        const tap = Gesture.Tap().withRef(tapRef).runOnJS(true).maxDuration(LONG_PRESS_TIME - 25)
            .blocksExternalGesture(...ancestors)
            .onTouchesDown((event, manager) => {
                if (event.numberOfTouches > 1) manager.fail();
            })
            .onEnd((_event, success) => {
                if (success) useComponentNodeStore.getState().selectNode(node.id);
            });

        const pan = Gesture.Pan().withRef(panRef).enabled(moveEnabled).runOnJS(true).maxPointers(1)
            .activateAfterLongPress(LONG_PRESS_TIME).blocksExternalGesture(...ancestors)
            .onBegin(() => { cancelled.current = false; })
            .onTouchesDown((event) => {
                if (event.numberOfTouches > 1) cancelled.current = true;
            })
            .onStart((event) => {
                // event.x is in the node's unscaled space, so it is multiplied by the zoom to land on screen.
                zoom.current = useCanvasView.getState().zoom;
                const bounds = useComponentNodeStore.getState().layoutBounds[node.id];
                frameOffset.current = bounds
                    ? { x: event.absoluteX - (bounds.x + event.x * zoom.current), y: event.absoluteY - (bounds.y + event.y * zoom.current) }
                    : { x: 0, y: 0 };
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            })
            .onUpdate((event) => {
                if (cancelled.current) return;
                translateX.set(event.translationX / zoom.current);
                translateY.set(event.translationY / zoom.current);
                dropTarget.current = useComponentNodeStore.getState().previewDropTarget(
                    node.id, event.absoluteX - frameOffset.current.x, event.absoluteY - frameOffset.current.y,
                );
            })
            .onEnd((event, success) => {
                if (!success || cancelled.current) return;
                const { dropNodeIntoParent, reorderNodeAtPoint } = useComponentNodeStore.getState();
                const target = dropTarget.current;
                const moved = target !== null && dropNodeIntoParent(node.id, target, event.translationX, event.translationY);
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

        return Gesture.Exclusive(pan, tap);
    }, [ancestors, moveEnabled, node.id, translateX, translateY]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }],
    }));

    return { gesture, refs, animatedStyle, layoutRef, measure };
}
