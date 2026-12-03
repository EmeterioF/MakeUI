import { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { PressableScale } from '@/components/common/PressableScale';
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
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease ${label}`}
                    onPress={() => step(-1)}
                    style={styles.stepBtn}
                >
                    <Ionicons name="remove" size={18} color={colors.text} />
                </PressableScale>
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
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Increase ${label}`}
                    onPress={() => step(1)}
                    style={styles.stepBtn}
                >
                    <Ionicons name="add" size={18} color={colors.text} />
                </PressableScale>
            )}
            {value !== '' && (
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Reset ${label} to default`}
                    onPress={() => {
                        setDraft(null);
                        onChangeText('');
                    }}
                    style={styles.resetBtn}
                >
                    <Ionicons name="refresh-outline" size={18} color={colors.textSecondary} />
                </PressableScale>
            )}
        </View>
    );
}
