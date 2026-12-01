import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';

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
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ expanded }}
                accessibilityValue={{ text: selectedLabel }}
                onPress={() => setExpanded((prev) => !prev)}
                style={styles.selectButton}
            >
                <Text style={styles.selectButtonText}>{selectedLabel}</Text>
                <Text style={{ fontSize: 12 }}>v</Text>
            </Pressable>

            {expanded && (
                <View style={styles.selectDropdown}>
                    {options.map((option) => (
                        <Pressable
                            key={option}
                            accessibilityRole="button"
                            accessibilityState={{ selected: selectedValue === option }}
                            onPress={() => {
                                onChange(option);
                                setExpanded(false);
                            }}
                            style={[styles.selectOption, selectedValue === option && styles.selectOptionActive]}
                        >
                            <Text style={[styles.selectOptionText, selectedValue === option && styles.selectOptionTextActive]}>
                                {optionLabel(option)}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
}
