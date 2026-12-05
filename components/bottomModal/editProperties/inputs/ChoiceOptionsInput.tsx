import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '@/components/common/PressableScale';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import { colors } from '@/constants/theme';
import type { ChoiceOption } from '@/editor/componentNodeTypes';
import { generateId } from '@/editor/componentNodeTreeUtils';

export function ChoiceOptionsInput({ options, onChange }: { options: ChoiceOption[]; onChange: (options: ChoiceOption[]) => void }) {
    const addOption = () => {
        const labels = new Set(options.map(({ label }) => label));
        let number = options.length + 1;
        while (labels.has(`Option ${number}`)) number += 1;
        onChange([...options, { id: generateId(), label: `Option ${number}` }]);
    };

    return (
        <View style={styles.container}>
            <View style={[styles.row, styles.header]}>
                <Text accessibilityRole="header" style={styles.heading}>Options</Text>
                <PressableScale accessibilityRole="button" accessibilityLabel="Add option" onPress={addOption} style={styles.add}>
                    <Ionicons name="add" color={colors.text} size={18} />
                    <Text style={styles.heading}>Add option</Text>
                </PressableScale>
            </View>
            {options.map((option, index) => (
                <View key={option.id} style={styles.row}>
                    <PropertyTextInput accessibilityLabel={`Option ${index + 1} label`}
                        value={option.label} placeholder={`Option ${index + 1}`} placeholderTextColor={colors.textSecondary}
                        onChangeText={(label) => onChange(options.map((entry) => entry.id === option.id ? { ...entry, label } : entry))}
                        style={styles.input} />
                    {options.length > 1 && (
                        <PressableScale accessibilityRole="button" accessibilityLabel={`Remove option ${index + 1}`}
                            onPress={() => onChange(options.filter(({ id }) => id !== option.id))} style={styles.iconButton}>
                            <Ionicons name="remove-circle-outline" color={colors.danger} size={20} />
                        </PressableScale>
                    )}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { padding: 16, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
    heading: { fontSize: 14, fontWeight: '600', color: colors.text },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    header: { justifyContent: 'space-between' },
    input: {
        flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, borderRadius: 10,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text,
    },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    add: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 },
});
