import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Switch, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import type { PropertyField, PropertyFieldType } from '@/components/bottomModal/editProperties';
import { NumericInput } from '@/components/bottomModal/editProperties/inputs/NumericInput';
import { ColorPickerInput } from '@/components/bottomModal/editProperties/inputs/ColorPickerInput';
import { SelectInput } from '@/components/bottomModal/editProperties/inputs/SelectInput';
import { ImagePickerInput } from '@/components/bottomModal/editProperties/inputs/ImagePickerInput';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { colors } from '@/constants/theme';
import { PressableScale } from '@/components/common/PressableScale';
import { AnimatedChevron } from '@/components/common/AnimatedChevron';
import { InputTypePicker } from '@/components/editor/InputTypePicker';
import { INPUT_TYPE_LABELS, type ComponentNode, type InputKind } from '@/editor/componentNodeTypes';
import type { ColorField } from '@/editor/colorPreviewStore';

type PropertyFieldInputProps = {
    item: PropertyField;
    compact?: boolean;
    node: ComponentNode;
    value: string;
    onChange: (key: string, value: string, type: PropertyFieldType) => void;
    onStep: (key: string, delta: number) => void;
};

export function PropertyFieldInput({ item, node, compact = false, value, onChange, onStep }: PropertyFieldInputProps) {
    if (item.key === 'inputKind') {
        return <InputTypeField value={value as InputKind || 'text'} onChange={(kind) => onChange(item.key, kind, item.type)} />;
    }

    if (item.type === 'number') {
        return (
            <NumericInput
                label={item.label}
                placeholder={measurePlaceholder(item)}
                showStepper={!compact}
                value={value}
                onChangeText={(text) => onChange(item.key, text, item.type)}
                onStep={(delta) => onStep(item.key, delta)}
            />
        );
    }

    if (item.type === 'color') {
        return <ColorPickerInput node={node} field={item.key as ColorField} value={value}
            onChange={(color) => onChange(item.key, color, item.type)} />;
    }

    if (item.type === 'toggle') {
        return (
            <Switch
                accessibilityLabel={item.label}
                trackColor={{ false: 'rgba(0,0,0,0.2)', true: colors.text }}
                thumbColor={colors.bg}
                ios_backgroundColor="rgba(0,0,0,0.2)"
                value={value === '' ? item.defaultOn ?? false : value === 'true'}
                onValueChange={(enabled) => onChange(item.key, String(enabled), item.type)}
            />
        );
    }

    if (item.type === 'select' && item.optionIcons) {
        return <IconChoiceInput label={item.label} value={value} options={item.options ?? []} icons={item.optionIcons}
            optionLabels={item.optionLabels} onChange={(next) => onChange(item.key, next, item.type)} />;
    }

    if (item.type === 'select') {
        return (
            <SelectInput
                label={item.label}
                value={value}
                options={item.options ?? []}
                optionLabels={item.optionLabels}
                defaultValue={item.defaultValue}
                onChange={(nextValue) => onChange(item.key, nextValue, item.type)}
            />
        );
    }

    if (item.type === 'imagePicker') {
        return (
            <ImagePickerInput
                value={value}
                onChange={(uri: string) => onChange('content', uri, 'text')}
            />
        );
    }

    // Shares the row with the label; without flex the long text would take the label's width.
    return (
        <View style={{ flex: 1, minWidth: 0 }}>
            <PropertyTextInput
                accessibilityLabel={item.label}
                value={value}
                onChangeText={(text) => onChange(item.key, text, item.type)}
                style={styles.input}
                placeholder={item.hint ?? 'Enter text'}
                placeholderTextColor={colors.textSecondary}
            />
        </View>
    );
}

// Every option as an icon button. Tapping the selected one again returns to the default.
function IconChoiceInput({ label, value, options, icons, optionLabels, onChange }: {
    label: string;
    value: string;
    options: string[];
    icons: Record<string, ComponentProps<typeof MaterialCommunityIcons>['name']>;
    optionLabels?: Record<string, string>;
    onChange: (value: string) => void;
}) {
    return (
        <View style={styles.iconChoiceRow} accessibilityRole="radiogroup">
            {options.map((option) => {
                const selected = value === option;
                return (
                    <PressableScale key={option} accessibilityRole="radio" accessibilityLabel={`${label}: ${optionLabels?.[option] ?? option}`}
                        accessibilityState={{ checked: selected }} onPress={() => onChange(selected ? '' : option)}
                        style={[styles.iconChoice, selected && styles.iconChoiceActive]}>
                        <MaterialCommunityIcons name={icons[option]} size={18} color={selected ? colors.bg : colors.text} />
                    </PressableScale>
                );
            })}
        </View>
    );
}

// Keys that are ratios rather than lengths, so they get no unit.
const UNITLESS_KEYS = new Set(['flex', 'flexGrow', 'flexShrink']);

// Names the unit before the user types, e.g. "Auto px" or "0 px". Values are always pixels.
function measurePlaceholder(item: PropertyField) {
    if (UNITLESS_KEYS.has(item.key)) return item.hint;
    return `${item.hint ?? '0'} px`;
}

function InputTypeField({ value, onChange }: { value: InputKind; onChange: (kind: InputKind) => void }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <PressableScale accessibilityRole="button" accessibilityLabel="Input type" accessibilityState={{ expanded: open }}
                accessibilityValue={{ text: INPUT_TYPE_LABELS[value] }} style={styles.selectButton} onPress={() => setOpen(true)}>
                <Text style={styles.selectButtonText}>{INPUT_TYPE_LABELS[value]}</Text>
                <AnimatedChevron expanded={open} size={16} />
            </PressableScale>
            {open && <InputTypePicker value={value} onClose={() => setOpen(false)} onSelect={(kind) => { onChange(kind); setOpen(false); }} />}
        </>
    );
}
