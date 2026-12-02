import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { colors } from '@/constants/theme';

type NumericInputProps = {
    label: string;
    placeholder?: string;
    showStepper: boolean;
    value: string;
    onChangeText: (text: string) => void;
    onStep: (delta: number) => void;
};

export function NumericInput({ label, placeholder, showStepper, value, onChangeText, onStep }: NumericInputProps) {
    const [draft, setDraft] = useState<string | null>(null);
    const step = (delta: number) => {
        setDraft(null);
        onStep(delta);
    };

    return (
        <View style={styles.stepContainer}>
            {showStepper && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease ${label}`}
                    onPress={() => step(-1)}
                    style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
                >
                    <Ionicons name="remove" size={18} color={colors.text} />
                </Pressable>
            )}
            <PropertyTextInput
                accessibilityLabel={label}
                placeholder={placeholder}
                placeholderTextColor={colors.textSecondary}
                value={draft ?? value}
                onBlur={() => setDraft(null)}
                onChangeText={(text) => {
                    setDraft(text);
                    onChangeText(text);
                }}
                style={showStepper ? styles.inputSmall : styles.quickNumber}
                keyboardType="numeric"
            />
            {showStepper && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Increase ${label}`}
                    onPress={() => step(1)}
                    style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
                >
                    <Ionicons name="add" size={18} color={colors.text} />
                </Pressable>
            )}
            {value !== '' && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Reset ${label} to default`}
                    onPress={() => {
                        setDraft(null);
                        onChangeText('');
                    }}
                    style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
                >
                    <Ionicons name="refresh-outline" size={18} color={colors.textSecondary} />
                </Pressable>
            )}
        </View>
    );
}
