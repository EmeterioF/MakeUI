import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { EASE_OUT } from '@/constants/motion';

type Props = Omit<PressableProps, 'style'> & {
    style?: StyleProp<ViewStyle>;
    // How far the control shrinks while pressed: 0.97 for buttons, 0.98 for large cards.
    scaleTo?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Press feedback that eases in on press-in and back on press-out, instead of snapping like a style function.
export function PressableScale({ style, scaleTo = 0.97, onPressIn, onPressOut, ...rest }: Props) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    return (
        <AnimatedPressable
            {...rest}
            onPressIn={(event) => {
                scale.value = withTiming(scaleTo, { duration: 100, easing: EASE_OUT });
                onPressIn?.(event);
            }}
            onPressOut={(event) => {
                scale.value = withTiming(1, { duration: 160, easing: EASE_OUT });
                onPressOut?.(event);
            }}
            style={[style, animatedStyle]}
        />
    );
}
