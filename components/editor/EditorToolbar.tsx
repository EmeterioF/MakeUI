import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '@/components/common/PressableScale';
import { Ionicons } from '@expo/vector-icons';
import { colors, floating } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type ToolbarItem = {
    label: string;
    icon: IconName;
    onPress: () => void;
    active?: boolean;
    disabled?: boolean;
    // Icon-only item; the label stays as the accessibility name.
    hideLabel?: boolean;
};

// Bottom height of the bar, so menus can sit just above it.
export const TOOLBAR_HEIGHT = 72;
export const TOOLBAR_BOTTOM = 16;

// Floating bar from the Figma prototype: icon over label, plus a narrow "more" tab.
export function EditorToolbar({ items, onMore }: { items: ToolbarItem[]; onMore: () => void }) {
    return (
        <View style={styles.bar} accessibilityRole="toolbar">
            {items.map((item) => (
                <PressableScale
                    key={item.label}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ disabled: !!item.disabled, selected: !!item.active }}
                    disabled={item.disabled}
                    onPress={item.onPress}
                    style={[
                        styles.item,
                        item.active && styles.itemActive,
                        item.disabled && styles.disabled,
                    ]}
                >
                    <Ionicons name={item.icon} size={22} color={colors.text} />
                    {!item.hideLabel && <Text style={styles.label} numberOfLines={1}>{item.label}</Text>}
                </PressableScale>
            ))}
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel="More options"
                onPress={onMore}
                style={styles.more}
            >
                <Ionicons name="ellipsis-vertical" size={20} color={colors.bg} />
            </PressableScale>
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: TOOLBAR_BOTTOM,
        height: TOOLBAR_HEIGHT,
        flexDirection: 'row',
        gap: 4,
        padding: 6,
        borderRadius: 18,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        ...floating,
    },
    item: {
        flex: 1,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
    },
    itemActive: {
        backgroundColor: colors.surface,
    },
    disabled: {
        opacity: 0.4,
    },
    label: {
        color: colors.text,
        fontSize: 12,
        fontWeight: '500',
    },
    more: {
        width: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.text,
    },
});
