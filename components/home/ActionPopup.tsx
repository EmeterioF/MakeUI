import { useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, floating } from '@/constants/theme';
import { menuEnter, quickExit } from '@/constants/motion';

// Screen position of the tap on a ··· button, so the popup opens next to it.
export type MenuAnchor = { x: number; y: number };

type Props = {
    anchor: MenuAnchor | null; // null keeps the popup closed
    name: string; // for the screen reader labels
    onClose: () => void;
    onShare: () => void;
    onDelete: () => void;
    shareDisabled?: boolean;
};

const WIDTH = 176;
const HEIGHT = 105; // two 48dp rows, one divider, 4dp padding top and bottom
const GAP = 24; // from the tap to the popup edge, about the radius of the ··· button
const MARGIN = 12;

// Small Share / Delete menu that pops out of a card's ··· button.
export function ActionPopup({ anchor, name, onClose, onShare, onDelete, shareDisabled }: Props) {
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const afterDismiss = useRef<(() => void) | null>(null);

    const choose = (action: () => void) => {
        onClose();
        if (Platform.OS === 'ios') {
            // The system share sheet or alert needs this modal to finish dismissing first.
            afterDismiss.current = action;
        } else {
            action();
        }
    };

    // Right edge sits just past the tap; opens downwards unless that would run off the screen.
    const left = anchor ? Math.min(Math.max(MARGIN, anchor.x + GAP - WIDTH), windowWidth - WIDTH - MARGIN) : 0;
    const opensUp = anchor ? anchor.y + GAP + HEIGHT > windowHeight - MARGIN : false;
    const top = anchor ? (opensUp ? anchor.y - GAP - HEIGHT : anchor.y + GAP) : 0;

    return (
        <Modal
            transparent
            statusBarTranslucent
            visible={anchor !== null}
            animationType="none"
            onRequestClose={onClose}
            onDismiss={() => {
                const action = afterDismiss.current;
                afterDismiss.current = null;
                action?.();
            }}
        >
            <View style={styles.overlay}>
                <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Dismiss actions" onPress={onClose} />
                {anchor && (
                    <Animated.View
                        entering={menuEnter}
                        exiting={quickExit}
                        accessibilityRole="menu"
                        accessibilityViewIsModal
                        style={[styles.popup, floating, { left, top, transformOrigin: opensUp ? 'bottom right' : 'top right' }]}
                    >
                        <Pressable
                            accessibilityRole="menuitem"
                            accessibilityLabel={`Share ${name}`}
                            accessibilityState={{ disabled: !!shareDisabled }}
                            disabled={shareDisabled}
                            style={({ pressed }) => [styles.row, shareDisabled && styles.disabled, pressed && styles.rowPressed]}
                            onPress={() => choose(onShare)}
                        >
                            <Ionicons name="share-social-outline" size={20} color={colors.text} />
                            <Text style={styles.text}>Share</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="menuitem"
                            accessibilityLabel={`Delete ${name}`}
                            style={({ pressed }) => [styles.row, styles.divider, pressed && styles.rowPressed]}
                            onPress={() => choose(onDelete)}
                        >
                            <Ionicons name="trash-outline" size={20} color={colors.danger} />
                            <Text style={[styles.text, styles.delete]}>Delete</Text>
                        </Pressable>
                    </Animated.View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1 },
    popup: {
        position: 'absolute', width: WIDTH, paddingVertical: 4, borderRadius: 16,
        backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border,
    },
    row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
    divider: { borderTopWidth: 1, borderTopColor: colors.border },
    rowPressed: { backgroundColor: colors.selected },
    disabled: { opacity: 0.4 },
    text: { color: colors.text, fontSize: 15, fontWeight: '500' },
    delete: { color: colors.danger },
});
