import { Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { ColorPreview } from '@/editor/colorPreviewStore';
import { getInputBehavior, getTextInputStyles, type ComponentNode } from '@/editor/componentNodeTypes';
import { usePreviewColor } from '@/renderer/usePreviewColor';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export function TextInputNode({ node, editable, preview }: { node: ComponentNode; editable: boolean; preview: ColorPreview | null }) {
    const { field } = getTextInputStyles(node.style);
    const label = node.content ? `${node.content}${node.required ? ' *' : ''}` : undefined;
    const colorStyle = usePreviewColor(preview, field, 'field');

    return (
        <View pointerEvents={editable ? 'auto' : 'none'} style={{ flexGrow: 1, gap: 4 }}>
            {label && <Text>{label}</Text>}
            <AnimatedTextInput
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
                style={[field, colorStyle, node.inputKind === 'multiline' && { minHeight: 88, textAlignVertical: 'top' }, node.disabled && { opacity: 0.5 }]}
            />
        </View>
    );
}
