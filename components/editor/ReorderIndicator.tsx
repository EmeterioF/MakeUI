import { StyleSheet, View } from 'react-native';
import { colors } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { Rect } from '@/editor/componentNodeTypes';

// Bar showing where the dragged component will land among its siblings. Store rectangles are on screen,
// so the canvas origin is taken off to place it inside the viewport.
export function ReorderIndicator({ canvas }: { canvas: Rect }) {
    const line = useComponentNodeStore((state) => state.reorderPreview);
    if (!line) return null;
    return (
        <View pointerEvents="none" style={[styles.line, {
            left: line.x - canvas.x, top: line.y - canvas.y, width: line.width, height: line.height,
        }]} />
    );
}

const styles = StyleSheet.create({
    line: {
        position: 'absolute', zIndex: 11,
        backgroundColor: colors.text,
        borderRadius: 2,
    },
});
