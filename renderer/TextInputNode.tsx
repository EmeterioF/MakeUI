import { Text, TextInput, View } from 'react-native';
import { getInputBehavior, getTextInputStyles, type ComponentNode } from '@/editor/componentNodeTypes';

export function TextInputNode({ node, editable }: { node: ComponentNode; editable: boolean }) {
    const { field } = getTextInputStyles(node.style);
    const label = node.content ? `${node.content}${node.required ? ' *' : ''}` : undefined;

    return (
        <View pointerEvents={editable ? 'auto' : 'none'} style={{ flexGrow: 1, gap: 4 }}>
            {label && <Text>{label}</Text>}
            <TextInput
                {...getInputBehavior(node.inputKind)}
                accessibilityLabel={node.content || node.placeholder || 'Text input'}
                accessibilityHint={node.required ? 'Required' : undefined}
                accessibilityState={{ disabled: !!node.disabled }}
                accessibilityElementsHidden={!editable}
                importantForAccessibility={editable ? 'auto' : 'no-hide-descendants'}
                aria-hidden={!editable}
                placeholder={node.placeholder}
                placeholderTextColor="#6B7280"
                underlineColorAndroid="transparent"
                editable={editable && !node.disabled}
                style={[field, node.inputKind === 'multiline' && { minHeight: 88, textAlignVertical: 'top' }, node.disabled && { opacity: 0.5 }]}
            />
        </View>
    );
}
