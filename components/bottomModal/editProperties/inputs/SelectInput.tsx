import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { colors } from '@/constants/theme';
import { quickExit } from '@/constants/motion';
import { AnimatedChevron } from '@/components/common/AnimatedChevron';
import { PressableScale } from '@/components/common/PressableScale';

type SelectInputProps = {
    label: string;
    value: string;
    options: string[];
    optionLabels?: Record<string, string>;
    defaultValue?: string;
    onChange: (value: string) => void;
};

function formatOption(value: string) {
    const label = value.replace(/^flex-/, '').replaceAll('-', ' ');
    if (label === 'nowrap') return 'No wrap';
    return label.charAt(0).toUpperCase() + label.slice(1);
}

export function SelectInput({ label, value, options, optionLabels, defaultValue, onChange }: SelectInputProps) {
    const [expanded, setExpanded] = useState(false);
    const selectedValue = value || defaultValue;
    const optionLabel = (option: string) => optionLabels?.[option] ?? formatOption(option);
    const selectedLabel = selectedValue ? optionLabel(selectedValue) : 'Default';

    return (
        <View>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ expanded }}
                accessibilityValue={{ text: selectedLabel }}
                onPress={() => setExpanded((prev) => !prev)}
                style={styles.selectButton}
            >
                <Text style={styles.selectButtonText}>{selectedLabel}</Text>
                <AnimatedChevron expanded={expanded} size={16} />
            </PressableScale>

            {expanded && (
                <Animated.View entering={FadeIn.duration(150)} exiting={quickExit} style={styles.selectDropdown}>
                    {options.map((option) => {
                        const selected = selectedValue === option;
                        return (
                            <Pressable
                                key={option}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                onPress={() => {
                                    onChange(option);
                                    setExpanded(false);
                                }}
                                style={({ pressed }) => [styles.selectOption, selected && styles.selectOptionActive, pressed && styles.propertyPressed]}
                            >
                                <Text style={[styles.selectOptionText, selected && styles.selectOptionTextActive]}>
                                    {optionLabel(option)}
                                </Text>
                                {selected && <Ionicons name="checkmark" size={18} color={colors.text} />}
                            </Pressable>
                        );
                    })}
                </Animated.View>
            )}
        </View>
    );
}
