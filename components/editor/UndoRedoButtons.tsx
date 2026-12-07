import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale } from '@/components/common/PressableScale';
import { colors, floating } from '@/constants/theme';
import { useComponentNodeStore } from '@/editor/componentNodeStore';

// Undo and redo for the screen being edited. The history is per screen and resets when another screen opens.
export function UndoRedoButtons() {
    const canUndo = useComponentNodeStore((state) => state.past.length > 0);
    const canRedo = useComponentNodeStore((state) => state.future.length > 0);
    const undo = useComponentNodeStore((state) => state.undo);
    const redo = useComponentNodeStore((state) => state.redo);

    return (
        <View style={styles.pill}>
            <PressableScale accessibilityRole="button" accessibilityLabel="Undo" accessibilityState={{ disabled: !canUndo }}
                disabled={!canUndo} onPress={undo} style={[styles.button, !canUndo && styles.disabled]}>
                <Ionicons name="arrow-undo-outline" size={20} color={colors.text} />
            </PressableScale>
            <PressableScale accessibilityRole="button" accessibilityLabel="Redo" accessibilityState={{ disabled: !canRedo }}
                disabled={!canRedo} onPress={redo} style={[styles.button, !canRedo && styles.disabled]}>
                <Ionicons name="arrow-redo-outline" size={20} color={colors.text} />
            </PressableScale>
        </View>
    );
}

const styles = StyleSheet.create({
    pill: {
        position: 'absolute', zIndex: 12,
        top: 8, right: 8,
        flexDirection: 'row',
        padding: 4,
        borderRadius: 22,
        backgroundColor: colors.bg,
        ...floating,
    },
    button: {
        width: 40, height: 40,
        borderRadius: 20,
        alignItems: 'center', justifyContent: 'center',
    },
    disabled: { opacity: 0.35 },
});
