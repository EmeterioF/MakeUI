import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { EASE_OUT } from '@/constants/motion';
import { colors } from '@/constants/theme';

// One down chevron that turns over (0° to 180°) instead of swapping glyphs.
export function AnimatedChevron({ expanded, size = 18 }: { expanded: boolean; size?: number }) {
    const turn = useSharedValue(expanded ? 180 : 0);

    useEffect(() => {
        turn.value = withTiming(expanded ? 180 : 0, { duration: 200, easing: EASE_OUT });
    }, [expanded, turn]);

    const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));

    return (
        <Animated.View style={style} accessibilityElementsHidden importantForAccessibility="no">
            <Ionicons name="chevron-down" size={size} color={colors.textSecondary} />
        </Animated.View>
    );
}
