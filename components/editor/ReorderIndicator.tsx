import { StyleSheet, View } from 'react-native';
import { colors } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import type { Rect } from '@/editor/componentNodeTypes';

// Bar showing where the dragged component will land among its siblings. Store rectangles are on screen,
// so the canvas origin is taken off to place it inside the viewport.
export function ReorderIndicator({ canvas }: { canvas: Rect }) {
    const line = useComponentNodeStore((state) => state.reorderPreview);
    if (!line) return null;
    const horizontal = line.width >= line.height;
    const x = line.x - canvas.x;
    const y = line.y - canvas.y;
    return (
        <View pointerEvents="none" style={[styles.line, {
            left: horizontal ? x : Math.max(0, Math.min(x, canvas.width - line.width)),
            top: horizontal ? Math.max(0, Math.min(y, canvas.height - line.height)) : y,
            width: line.width, height: line.height,
        }]} />
    );
}

const styles = StyleSheet.create({
    line: {
        position: 'absolute', zIndex: 11,
        backgroundColor: colors.text,
        borderRadius: 2,
        borderWidth: 1,
        borderColor: colors.bg,
    },
});
