import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { colors, floating } from '@/constants/theme';

interface Props {
  message: string | null;
  onDismiss: () => void;
}

export function AiErrorToast({ message, onDismiss }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (message) {
      opacity.setValue(0);
      const animation = Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(3000),
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      ]);
      animation.start(({ finished }) => { if (finished) onDismiss(); });
      return () => animation.stop();
    }
  }, [message, onDismiss, opacity]);

  if (!message) return null;

  const translateY = opacity.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : 12, 0],
  });

  return (
    <Animated.View style={[styles.toast, { opacity, transform: [{ translateY }] }]}>
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
    left: 16,
    right: 16,
    backgroundColor: colors.danger,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    zIndex: 50,
    ...floating,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
