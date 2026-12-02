import { Pressable, StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';

export type SegmentedOption<T extends string> = {
    label: string;
    value: T;
};

type SegmentedControlProps<T extends string> = {
    title: string;
    value: T;
    options: SegmentedOption<T>[];
    onChange: (next: T) => void;
    rowStyle?: StyleProp<ViewStyle>;
    labelStyle?: StyleProp<TextStyle>;
    containerStyle?: StyleProp<ViewStyle>;
    itemStyle?: StyleProp<ViewStyle>;
    activeItemStyle?: StyleProp<ViewStyle>;
    textStyle?: StyleProp<TextStyle>;
    activeTextStyle?: StyleProp<TextStyle>;
};

export function SegmentedControl<T extends string>({
    title,
    value,
    options,
    onChange,
    rowStyle,
    labelStyle,
    containerStyle,
    itemStyle,
    activeItemStyle,
    textStyle,
    activeTextStyle,
}: SegmentedControlProps<T>) {
    return (
        <View style={rowStyle}>
            <Text style={labelStyle}>{title}</Text>
            <View style={containerStyle} accessibilityRole="radiogroup">
                {options.map((option) => {
                    const selected = value === option.value;
                    return (
                        <Pressable
                            key={option.value}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            onPress={() => onChange(option.value)}
                            style={[itemStyle, selected && activeItemStyle]}
                        >
                            <Text style={[textStyle, selected && activeTextStyle]}>{option.label}</Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
