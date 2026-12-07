import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale } from '@/components/common/PressableScale';
import { colors, floating } from '@/constants/theme';
import { EASE_OUT } from '@/constants/motion';
import { fitView, pinchView, useCanvasView, type CanvasView } from '@/editor/canvasView';
import type { Rect } from '@/editor/componentNodeTypes';
import { CanvasPinchContext } from '@/renderer/gestureContext';

type Size = { width: number; height: number };

const FADE_IN = { duration: 120, easing: EASE_OUT };
const FADE_OUT = { duration: 250, easing: EASE_OUT };
const HOLD_MS = 800;

// Draws the phone-sized screen scaled into the viewport. Drag and resize read the zoom from useCanvasView.
export function ZoomableCanvas({ frame, onMeasure, style, overlay, children }: {
    frame: Size;
    onMeasure: (rect: Rect) => void;
    style: ViewStyle;
    overlay?: ReactNode;
    children: ReactNode;
}) {
    const viewportRef = useRef<View>(null);
    const pinchRef = useRef<GestureType>(undefined);
    const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
    const [view, setView] = useState<CanvasView>({ zoom: 1, x: 0, y: 0 });
    // Gesture callbacks read the latest view from here, so the pinch handler does not need to be rebuilt on every frame.
    const viewRef = useRef<CanvasView>(view);
    const badgeOpacity = useSharedValue(0);
    const show = useCallback((next: CanvasView) => {
        viewRef.current = next;
        setView(next);
    }, []);

    const { width: vw, height: vh } = viewport;
    const { width: fw, height: fh } = frame;

    const applyFit = useCallback(() => {
        if (!vw || !vh) return;
        const next = fitView({ width: vw, height: vh }, { width: fw, height: fh });
        show(next);
        useCanvasView.setState(next);
    }, [vw, vh, fw, fh, show]);

    // Start at the whole screen, and fit again when the viewport or screen size changes. No badge flash here.
    useEffect(() => applyFit(), [applyFit]);

    const reset = useCallback(() => {
        applyFit();
        badgeOpacity.set(withSequence(withTiming(1, FADE_IN), withDelay(HOLD_MS, withTiming(0, FADE_OUT))));
    }, [applyFit, badgeOpacity]);

    // shortcut: pinch re-renders ZoomableCanvas each frame, move the transform to shared values if pinch stutters on low-end devices
    const pinch = useMemo(() => {
        let start: { view: CanvasView; focal: { x: number; y: number } } | null = null;
        return Gesture.Pinch().withRef(pinchRef).runOnJS(true)
            .onStart((event) => {
                start = { view: viewRef.current, focal: { x: event.focalX, y: event.focalY } };
                badgeOpacity.set(withTiming(1, FADE_IN));
            })
            .onUpdate((event) => {
                if (!start) return;
                show(pinchView(start.view, start.focal, { x: event.focalX, y: event.focalY }, event.scale,
                    { width: vw, height: vh }, { width: fw, height: fh }));
            })
            .onFinalize(() => {
                start = null;
                useCanvasView.setState(viewRef.current);
                badgeOpacity.set(withDelay(HOLD_MS, withTiming(0, FADE_OUT)));
            });
    }, [vw, vh, fw, fh, show, badgeOpacity]);

    const measure = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setViewport((current) => current.width === width && current.height === height ? current : { width, height });
        viewportRef.current?.measureInWindow((x, y, w, h) => onMeasure({ x, y, width: w, height: h }));
    };

    // 100% is the fitted view, so the screen opens at 100% and pinching in or out moves away from it.
    const fitZoom = vw && vh ? fitView({ width: vw, height: vh }, { width: fw, height: fh }).zoom : 1;
    const percent = Math.round((view.zoom / fitZoom) * 100);
    const badgeStyle = useAnimatedStyle(() => ({ opacity: badgeOpacity.get() }));

    return (
        <GestureDetector gesture={pinch}>
            <View ref={viewportRef} collapsable={false} onLayout={measure} style={[styles.viewport, style]}>
                <View style={[styles.frame, {
                    width: fw, height: fh,
                    transform: [{ translateX: view.x }, { translateY: view.y }, { scale: view.zoom }],
                }]}>
                    <CanvasPinchContext.Provider value={pinchRef}>
                        {children}
                    </CanvasPinchContext.Provider>
                    <View pointerEvents="none" style={styles.outline} />
                </View>
                {overlay}
                <Animated.View pointerEvents="none" style={[styles.badgeRow, badgeStyle]}>
                    <View style={styles.badge}>
                        <Text style={styles.badgeLabel}>{percent}%</Text>
                    </View>
                </Animated.View>
                {percent !== 100 && (
                    <PressableScale accessibilityRole="button" accessibilityLabel="Reset zoom to 100%"
                        onPress={reset} style={styles.resetButton}>
                        <Ionicons name="scan-outline" size={20} color={colors.text} />
                    </PressableScale>
                )}
            </View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    viewport: {
        flex: 1,
        overflow: 'hidden',
        backgroundColor: colors.surface,
    },
    frame: {
        position: 'absolute',
        left: 0,
        top: 0,
        backgroundColor: colors.bg,
        transformOrigin: 'top left',
    },
    outline: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 1,
        borderColor: colors.border,
    },
    badgeRow: {
        position: 'absolute',
        top: 12,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: colors.bg,
        ...floating,
    },
    badgeLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
    resetButton: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 22,
        backgroundColor: colors.bg,
        ...floating,
    },
});
