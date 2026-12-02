import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, floating } from '@/constants/theme';
import { menuEnter, quickExit } from '@/constants/motion';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT, type IconName } from '@/components/editor/EditorToolbar';

export type AddMenuItem = { label: string; icon: IconName; onPress: () => void };

// Compact list above the toolbar (Figma "Add-menu"). It grows out of the Add button,
// so adding keeps the canvas visible.
export function AddComponentMenu({ items, onClose }: { items: AddMenuItem[]; onClose: () => void }) {
    return (
        <>
            <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close add menu" onPress={onClose} />
            <Animated.View
                entering={menuEnter}
                exiting={quickExit}
                accessibilityRole="menu"
                style={[styles.menu, floating]}
            >
                {items.map((item, index) => (
                    <Pressable
                        key={item.label}
                        accessibilityRole="menuitem"
                        accessibilityLabel={`Add ${item.label}`}
                        onPress={item.onPress}
                        style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.rowPressed]}
                    >
                        <View style={styles.iconTile}>
                            <Ionicons name={item.icon} size={18} color={colors.text} />
                        </View>
                        <Text style={styles.rowText}>{item.label}</Text>
                    </Pressable>
                ))}
            </Animated.View>
        </>
    );
}

const styles = StyleSheet.create({
    menu: {
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
        paddingVertical: 4,
        borderRadius: 16,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        transformOrigin: 'bottom left',
    },
    row: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 12,
    },
    iconTile: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
    },
    divider: {
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    rowPressed: {
        backgroundColor: colors.selected,
    },
    rowText: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
});
