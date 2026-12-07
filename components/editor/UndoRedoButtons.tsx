import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';

// Undo and redo for the screen being edited, in the top bar above the canvas. History is per screen.
export function UndoRedoButtons() {
    const canUndo = useComponentNodeStore((state) => state.past.length > 0);
    const canRedo = useComponentNodeStore((state) => state.future.length > 0);
    const undo = useComponentNodeStore((state) => state.undo);
    const redo = useComponentNodeStore((state) => state.redo);

    return (
        <View style={styles.row}>
            <PressableScale accessibilityRole="button" accessibilityLabel="Undo" accessibilityState={{ disabled: !canUndo }}
                disabled={!canUndo} onPress={undo} style={[styles.button, !canUndo && styles.disabled]}>
                <Ionicons name="arrow-undo-outline" size={22} color={colors.text} />
            </PressableScale>
            <PressableScale accessibilityRole="button" accessibilityLabel="Redo" accessibilityState={{ disabled: !canRedo }}
                disabled={!canRedo} onPress={redo} style={[styles.button, !canRedo && styles.disabled]}>
                <Ionicons name="arrow-redo-outline" size={22} color={colors.text} />
            </PressableScale>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 4,
        height: 48,
    },
    // 48 dp is the Android minimum touch target.
    button: {
        width: 48, height: 48,
        alignItems: 'center', justifyContent: 'center',
    },
    disabled: { opacity: 0.38 },
});
