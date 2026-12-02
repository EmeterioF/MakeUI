import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT, type IconName } from '@/components/editor/EditorToolbar';

export type AddMenuItem = { label: string; icon: IconName; onPress: () => void };

// Compact list above the toolbar (Figma "Add-menu"), so adding keeps the canvas visible.
export function AddComponentMenu({ items, onClose }: { items: AddMenuItem[]; onClose: () => void }) {
    return (
        <>
            <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close add menu" onPress={onClose} />
            <View style={styles.menu} accessibilityRole="menu">
                {items.map((item, index) => (
                    <Pressable
                        key={item.label}
                        accessibilityRole="menuitem"
                        accessibilityLabel={`Add ${item.label}`}
                        onPress={item.onPress}
                        style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.rowPressed]}
                    >
                        <Ionicons name={item.icon} size={20} color={colors.text} />
                        <Text style={styles.rowText}>{item.label}</Text>
                    </Pressable>
                ))}
            </View>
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
    },
    row: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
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
