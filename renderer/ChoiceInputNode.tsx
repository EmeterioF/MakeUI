import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { getChoiceOptions, getTextInputStyles, type ComponentNode } from '@/editor/componentNodeTypes';

export function ChoiceInputNode({ node, editable }: { node: ComponentNode; editable: boolean }) {
    const [value, setValue] = useState<string | null>(null);
    const [checked, setChecked] = useState(false);
    const [checkedOptions, setCheckedOptions] = useState<string[]>([]);
    const kind = node.inputKind;
    const label = node.content || (kind === 'radio' ? 'Choose an option' : kind === 'switch' ? 'Switch' : 'Checkbox');
    const title = node.required ? `${label} *` : label;
    const disabled = !editable || !!node.disabled;
    const { color, fontSize, fontWeight, textAlign, ...box } = getTextInputStyles(node.style).field;
    const textStyle = { color, fontSize, fontWeight, textAlign, flexShrink: 1 };
    const choices = getChoiceOptions(node);

    return (
        <View pointerEvents={editable ? 'auto' : 'none'} accessibilityElementsHidden={!editable}
            importantForAccessibility={editable ? 'auto' : 'no-hide-descendants'} aria-hidden={!editable}
            style={[box, node.disabled && styles.disabled]}>
            {kind === 'switch' ? (
                <View style={styles.row}>
                    <Switch value={checked} onValueChange={setChecked} disabled={disabled} accessibilityLabel={title} />
                    <Text style={textStyle}>{title}</Text>
                </View>
            ) : (
                <View accessibilityRole={kind === 'radio' ? 'radiogroup' : undefined} accessibilityLabel={kind === 'radio' ? title : undefined}>
                    {kind === 'radio' && <Text style={textStyle}>{title}</Text>}
                    {choices.map(({ id, label }, index) => {
                        const choice = `${label.trim() || `Option ${index + 1}`}${kind === 'checkbox' && node.required ? ' *' : ''}`;
                        const selected = kind === 'radio' ? value === id : checkedOptions.includes(id);
                        return (
                            <Pressable key={id} style={styles.row} disabled={disabled}
                                accessibilityRole={kind === 'radio' ? 'radio' : 'checkbox'} accessibilityLabel={choice}
                                accessibilityState={{ checked: selected, disabled }}
                                aria-checked={selected}
                                onPress={() => {
                                    if (kind === 'radio') setValue(id);
                                    else setCheckedOptions((current) => current.includes(id)
                                        ? current.filter((selectedID) => selectedID !== id) : [...current, id]);
                                }}>
                                <View style={[styles.mark, kind === 'radio' && styles.radioMark, kind !== 'radio' && selected && styles.checked]}>
                                    {selected && (kind === 'radio' ? <View style={styles.radioDot} /> : <Text style={styles.check}>✓</Text>)}
                                </View>
                                <Text style={textStyle}>{choice}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    mark: { width: 20, height: 20, borderWidth: 1.5, borderColor: '#202020', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
    checked: { backgroundColor: '#202020' },
    check: { color: '#FFFFFF', fontSize: 14, lineHeight: 16 },
    radioMark: { borderRadius: 10 },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#202020' },
    disabled: { opacity: 0.5 },
});
