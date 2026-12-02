import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SegmentedControl } from '@/components/bottomModal/common/SegmentedControl';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { colors } from '@/constants/theme';

type Props = {
    onBack: () => void;
};

export default function BottomSheetContentCanvasSettings({ onBack }: Props) {
    const canvasConfig = useComponentNodeStore((s) => s.canvasConfig);
    const updateCanvasConfig = useComponentNodeStore((s) => s.updateCanvasConfig);

    return (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
            <View style={styles.headerRow}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                    onPress={onBack}
                >
                    <Ionicons name="chevron-back" size={24} color={colors.text} />
                </Pressable>
                <Text accessibilityRole="header" style={styles.title}>Canvas Settings</Text>
            </View>
            <View style={styles.canvasSection}>
                <SegmentedControl
                    title="Direction"
                    value={canvasConfig.style.flexDirection}
                    options={[
                        { label: 'Row', value: 'row' },
                        { label: 'Column', value: 'column' },
                    ]}
                    onChange={(flexDirection) => updateCanvasConfig({ style: { flexDirection } })}
                    rowStyle={styles.settingRow}
                    labelStyle={styles.settingLabel}
                    containerStyle={styles.segmentedContainer}
                    itemStyle={styles.segmentedItem}
                    activeItemStyle={styles.segmentedItemActive}
                    textStyle={styles.segmentedText}
                    activeTextStyle={styles.segmentedTextActive}
                />

                <SegmentedControl
                    title="Wrap"
                    value={canvasConfig.style.flexWrap}
                    options={[
                        { label: 'No Wrap', value: 'nowrap' },
                        { label: 'Wrap', value: 'wrap' },
                    ]}
                    onChange={(flexWrap) => updateCanvasConfig({ style: { flexWrap } })}
                    rowStyle={styles.settingRow}
                    labelStyle={styles.settingLabel}
                    containerStyle={styles.segmentedContainer}
                    itemStyle={styles.segmentedItem}
                    activeItemStyle={styles.segmentedItemActive}
                    textStyle={styles.segmentedText}
                    activeTextStyle={styles.segmentedTextActive}
                />

                <SegmentedControl
                    title="Align"
                    value={canvasConfig.style.alignItems}
                    options={[
                        { label: 'Start', value: 'flex-start' },
                        { label: 'Center', value: 'center' },
                        { label: 'End', value: 'flex-end' },
                        { label: 'Stretch', value: 'stretch' },
                    ]}
                    onChange={(alignItems) => updateCanvasConfig({ style: { alignItems } })}
                    rowStyle={styles.settingRow}
                    labelStyle={styles.settingLabel}
                    containerStyle={styles.segmentedContainer}
                    itemStyle={styles.segmentedItem}
                    activeItemStyle={styles.segmentedItemActive}
                    textStyle={styles.segmentedText}
                    activeTextStyle={styles.segmentedTextActive}
                />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    scroll: {
        flex: 1,
    },
    container: {
        width: '100%',
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 24,
        gap: 14,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    backBtn: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        flex: 1,
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    canvasSection: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        padding: 14,
        gap: 12,
        backgroundColor: colors.bg,
    },
    settingRow: {
        gap: 6,
    },
    settingLabel: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.6,
        color: colors.textSecondary,
    },
    segmentedContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    segmentedItem: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    segmentedItemActive: {
        backgroundColor: colors.text,
        borderColor: colors.text,
    },
    segmentedText: {
        color: colors.text,
        fontSize: 12,
        fontWeight: '600',
    },
    segmentedTextActive: {
        color: colors.bg,
        fontWeight: '700',
    },
    pressed: {
        transform: [{ scale: 0.97 }],
    },
});
