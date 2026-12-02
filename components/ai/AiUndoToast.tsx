import React, { useEffect, useRef } from 'react';
import { Text, Pressable, Animated, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useReducedMotion } from 'react-native-reanimated';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { colors, floating } from '@/constants/theme';

interface Props {
  visible: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 6000;

export function AiUndoToast({ visible, onUndo, onDismiss }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    // The layout landing is the commit moment, so it gets the one success haptic.
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    opacity.setValue(0);
    const fadeIn = Animated.timing(opacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    });
    const fadeOut = Animated.timing(opacity, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    });
    fadeIn.start();
    const id = setTimeout(() => {
      fadeOut.start(() => onDismiss());
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(id);
  }, [visible, opacity, onDismiss]);

  if (!visible) return null;

  // Rises 12px into place from just above the toolbar; reduced motion keeps the fade only.
  const translateY = opacity.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : 12, 0],
  });

  return (
    <Animated.View style={[styles.toast, { opacity, transform: [{ translateY }] }]}>
      <Text style={styles.text}>Layout applied</Text>
      <Pressable
        onPress={onUndo}
        style={({ pressed }) => [styles.undoBtn, pressed && styles.undoBtnPressed]}
        accessibilityRole="button"
        accessibilityLabel="Undo applied layout"
      >
        <Text style={styles.undoText}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8,
    left: 16,
    right: 16,
    backgroundColor: colors.text,
    borderRadius: 14,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 50,
    ...floating,
  },
  text: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: '500',
  },
  undoBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.bg,
  },
  undoBtnPressed: {
    transform: [{ scale: 0.97 }],
  },
  undoText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
});
