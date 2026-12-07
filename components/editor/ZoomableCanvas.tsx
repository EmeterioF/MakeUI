import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { PressableScale } from '@/components/common/PressableScale';
import { colors, floating } from '@/constants/theme';
import { fitView, pinchView, useCanvasView, type CanvasView } from '@/editor/canvasView';
import type { Rect } from '@/editor/componentNodeTypes';

type Size = { width: number; height: number };

// Draws the phone-sized screen scaled into the viewport. Drag and resize read the zoom from useCanvasView.
export function ZoomableCanvas({ frame, onMeasure, style, overlay, children }: {
    frame: Size;
    onMeasure: (rect: Rect) => void;
    style: ViewStyle;
    overlay?: ReactNode;
    children: ReactNode;
}) {
    const viewportRef = useRef<View>(null);
    const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
    const [view, setView] = useState<CanvasView>({ zoom: 1, x: 0, y: 0 });
    // Gesture callbacks read the latest view from here, so the pinch handler does not need to be rebuilt on every frame.
    const viewRef = useRef<CanvasView>(view);
    const show = useCallback((next: CanvasView) => {
        viewRef.current = next;
        setView(next);
    }, []);

    const { width: vw, height: vh } = viewport;
    const { width: fw, height: fh } = frame;

    const fit = useCallback(() => {
        if (!vw || !vh) return;
        const next = fitView({ width: vw, height: vh }, { width: fw, height: fh });
        show(next);
        useCanvasView.setState(next);
    }, [vw, vh, fw, fh, show]);

    // Start at the whole screen, and fit again when the viewport or screen size changes.
    useEffect(() => fit(), [fit]);

    // shortcut: pinch re-renders ZoomableCanvas each frame, move the transform to shared values if pinch stutters on low-end devices
    const pinch = useMemo(() => {
        let start: { view: CanvasView; focal: { x: number; y: number } } | null = null;
        return Gesture.Pinch().runOnJS(true)
            .onStart((event) => {
                start = { view: viewRef.current, focal: { x: event.focalX, y: event.focalY } };
            })
            .onUpdate((event) => {
                if (!start) return;
                show(pinchView(start.view, start.focal, { x: event.focalX, y: event.focalY }, event.scale,
                    { width: vw, height: vh }, { width: fw, height: fh }));
            })
            .onFinalize(() => {
                start = null;
                useCanvasView.setState(viewRef.current);
            });
    }, [vw, vh, fw, fh, show]);

    const measure = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setViewport((current) => current.width === width && current.height === height ? current : { width, height });
        viewportRef.current?.measureInWindow((x, y, w, h) => onMeasure({ x, y, width: w, height: h }));
    };

    const percent = Math.round(view.zoom * 100);

    return (
        <GestureDetector gesture={pinch}>
            <View ref={viewportRef} collapsable={false} onLayout={measure} style={[styles.viewport, style]}>
                <View style={[styles.frame, {
                    width: fw, height: fh,
                    transform: [{ translateX: view.x }, { translateY: view.y }, { scale: view.zoom }],
                }]}>
                    {children}
                    <View pointerEvents="none" style={styles.outline} />
                </View>
                {overlay}
                <PressableScale accessibilityRole="button" accessibilityLabel={`Fit whole screen, zoom ${percent}%`}
                    onPress={fit} style={styles.zoomButton}>
                    <Text style={styles.zoomLabel}>{percent}%</Text>
                </PressableScale>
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
    zoomButton: {
        position: 'absolute',
        top: 8,
        right: 8,
        minWidth: 44,
        minHeight: 44,
        paddingHorizontal: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 22,
        backgroundColor: colors.bg,
        ...floating,
    },
    zoomLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
