import { useEffect, useMemo, useRef, useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

const INITIAL_VIEWPORT = { zoom: 1, x: 0, y: 0 };

export function useCanvasViewport(width: number, height: number, fileSession: number) {
    const [viewport, setViewport] = useState(INITIAL_VIEWPORT);
    const current = useSharedValue(INITIAL_VIEWPORT);
    const start = useRef({ ...INITIAL_VIEWPORT, focalX: 0, focalY: 0 });
    const pinching = useRef(false);

    useEffect(() => {
        current.set(INITIAL_VIEWPORT);
        setViewport(INITIAL_VIEWPORT);
    }, [current, fileSession, width]);

    const pinch = useMemo(() => Gesture.Pinch().runOnJS(true)
        .onStart(({ focalX, focalY }) => {
            pinching.current = true;
            start.current = { ...current.get(), focalX, focalY };
        })
        .onUpdate(({ scale, focalX, focalY }) => {
            const origin = start.current;
            const zoom = Math.min(3, Math.max(1, origin.zoom * scale));
            const ratio = zoom / origin.zoom;
            current.set({
                zoom,
                x: Math.min(0, Math.max(width * (1 - zoom), focalX - (origin.focalX - origin.x) * ratio)),
                y: Math.min(0, Math.max(height * (1 - zoom), focalY - (origin.focalY - origin.y) * ratio)),
            });
        })
        .onFinalize(() => {
            if (!pinching.current) return;
            pinching.current = false;
            setViewport(current.get());
        }), [current, height, width]);

    const animatedStyle = useAnimatedStyle(() => {
        const { zoom, x, y } = current.get();
        return { transform: [{ translateX: x }, { translateY: y }, { scale: zoom }] };
    });

    const reset = () => {
        current.set(INITIAL_VIEWPORT);
        setViewport(INITIAL_VIEWPORT);
    };

    const context = useMemo(() => ({ ...viewport, pinch }), [viewport, pinch]);
    return { context, pinch, animatedStyle, reset };
}
