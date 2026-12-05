import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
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
import { INPUT_TYPE_LABELS, type InputKind } from '@/editor/componentNodeTypes';

type PropertyFieldInputProps = {
    item: PropertyField;
    compact?: boolean;
    value: string;
    onChange: (key: string, value: string, type: PropertyFieldType) => void;
    onStep: (key: string, delta: number) => void;
};

export function PropertyFieldInput({ item, compact = false, value, onChange, onStep }: PropertyFieldInputProps) {
    if (item.key === 'inputKind') {
        return <InputTypeField value={value as InputKind || 'text'} onChange={(kind) => onChange(item.key, kind, item.type)} />;
    }

    if (item.type === 'number') {
        return (
            <NumericInput
                label={item.label}
                placeholder={item.hint}
                showStepper={!compact}
                value={value}
                onChangeText={(text) => onChange(item.key, text, item.type)}
                onStep={(delta) => onStep(item.key, delta)}
            />
        );
    }

    if (item.type === 'color') {
        return <ColorPickerInput value={value} onChange={(color) => onChange(item.key, color, item.type)} />;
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

    return (
        <View>
            <PropertyTextInput
                accessibilityLabel={item.label}
                value={value}
                onChangeText={(text) => onChange(item.key, text, item.type)}
                style={[styles.input, item.key === 'optionsText' && { minHeight: 88, textAlignVertical: 'top', paddingVertical: 8 }]}
                multiline={item.key === 'optionsText'}
                submitBehavior={item.key === 'optionsText' ? 'newline' : undefined}
                placeholder={item.hint ?? 'Enter text'}
                placeholderTextColor={colors.textSecondary}
            />
        </View>
    );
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
