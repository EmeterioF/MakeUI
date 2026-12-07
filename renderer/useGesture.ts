import { useCallback, useMemo, useRef } from 'react';
import { type View } from 'react-native';
import { Gesture, type GestureType, type PanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { ComponentNode } from '@/editor/componentNodeTypes';
import { useGestureAncestorRefs } from '@/renderer/gestureContext';
import { MOVE_HANDLE_INSET } from '@/renderer/MoveHandle';

const LONG_PRESS_TIME = 200;

export function useGesture(node: ComponentNode, moveEnabled: boolean) {
    const ancestors = useGestureAncestorRefs();
    const tapRef = useRef<GestureType>(undefined);
    const panRef = useRef<GestureType>(undefined);
    const refs = useMemo(() => [tapRef, panRef], []);
    const layoutRef = useRef<View>(null);
    const frameOffset = useRef({ x: 0, y: 0 });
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

    const gestures = useMemo(() => {
        const tap = Gesture.Tap().withRef(tapRef).runOnJS(true).maxDuration(LONG_PRESS_TIME - 25)
            .blocksExternalGesture(...ancestors)
            .onTouchesDown((event, manager) => {
                if (event.numberOfTouches > 1) manager.fail();
            })
            .onEnd((_event, success) => {
                if (success) useComponentNodeStore.getState().selectNode(node.id);
            });

        // Moving a node. `grab` is where the finger landed relative to the node's own origin (the grip sits outside it).
        const move = (pan: PanGesture, grab: { x: number; y: number }) => pan
            .runOnJS(true)
            .maxPointers(1)
            .onBegin(() => { cancelled.current = false; })
            .onTouchesDown((event) => {
                if (event.numberOfTouches > 1) cancelled.current = true;
            })
            .onStart((event) => {
                const bounds = useComponentNodeStore.getState().layoutBounds[node.id];
                frameOffset.current = bounds
                    ? { x: event.absoluteX - (bounds.x + event.x + grab.x), y: event.absoluteY - (bounds.y + event.y + grab.y) }
                    : { x: 0, y: 0 };
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            })
            .onUpdate((event) => {
                if (cancelled.current) return;
                translateX.set(event.translationX);
                translateY.set(event.translationY);
                const pageX = event.absoluteX - frameOffset.current.x;
                const pageY = event.absoluteY - frameOffset.current.y;
                const store = useComponentNodeStore.getState();
                dropTarget.current = store.previewDropTarget(node.id, pageX, pageY);
                store.previewReorder(node.id, pageX, pageY);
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
                useComponentNodeStore.getState().clearDropTarget();
                dropTarget.current = null;
                translateX.set(withSpring(0, { duration: 320, dampingRatio: 0.85 }));
                translateY.set(withSpring(0, { duration: 320, dampingRatio: 0.85 }));
            });

        // Holding the node body for a moment starts a move.
        const body = move(
            Gesture.Pan().withRef(panRef).enabled(moveEnabled).activateAfterLongPress(LONG_PRESS_TIME).blocksExternalGesture(...ancestors),
            { x: 0, y: 0 },
        );
        // The grip starts a move straight away, and it is a child of the node, so it also blocks the node's own tap and pan.
        const grip = move(
            Gesture.Pan().enabled(moveEnabled).blocksExternalGesture(...ancestors, ...refs),
            { x: -MOVE_HANDLE_INSET, y: -MOVE_HANDLE_INSET },
        );

        return { gesture: Gesture.Exclusive(body, tap), grip };
    }, [ancestors, moveEnabled, node.id, refs, translateX, translateY]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }],
    }));

    return { gesture: gestures.gesture, gripGesture: gestures.grip, refs, animatedStyle, layoutRef, measure };
}
