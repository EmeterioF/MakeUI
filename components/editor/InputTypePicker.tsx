import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { INPUT_TYPE_LABELS, isChoiceInput, type InputKind } from '@/editor/componentNodeTypes';

const TYPES = Object.keys(INPUT_TYPE_LABELS) as InputKind[];

export function InputTypePicker({ value, onSelect, onClose }: {
    value?: InputKind;
    onSelect: (kind: InputKind) => void;
    onClose: () => void;
}) {
    return (
        <Modal transparent onRequestClose={onClose} animationType="fade">
            <SafeAreaView style={styles.overlay}>
                <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
                <View accessibilityViewIsModal style={styles.dialog}>
                    <View style={styles.header}>
                        <Text accessibilityRole="header" style={styles.title}>Input type</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Close input types" onPress={onClose} style={styles.close}>
                            <Ionicons name="close-outline" size={24} color={colors.text} />
                        </Pressable>
                    </View>
                    <ScrollView style={styles.list}>
                        {[true, false].map((choice) => (
                            <View key={String(choice)}>
                                <Text accessibilityRole="header" style={styles.group}>{choice ? 'Choice controls' : 'Text fields'}</Text>
                                {TYPES.filter((kind) => isChoiceInput(kind) === choice).map((kind) => (
                                    <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: kind === value }}
                                        onPress={() => onSelect(kind)} style={({ pressed }) => [styles.option, (pressed || kind === value) && styles.active]}>
                                        <Text style={styles.label}>{INPUT_TYPE_LABELS[kind]}</Text>
                                        {kind === value && <Ionicons name="checkmark" size={20} color={colors.text} />}
                                    </Pressable>
                                ))}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.scrim },
    dialog: { width: '90%', maxWidth: 400, maxHeight: '88%', borderRadius: 18, backgroundColor: colors.bg, padding: 12 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 10, marginBottom: 2 },
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    list: { flexShrink: 1 },
    group: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 6 },
    option: {
        minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderRadius: 8, paddingHorizontal: 10,
    },
    active: { backgroundColor: colors.surface },
    label: { fontSize: 15, color: colors.text },
});
