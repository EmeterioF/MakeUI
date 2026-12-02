import React, { useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { cleanFileName } from '@/services/componentFileService';
import { colors } from '@/constants/theme';

interface Props {
  busy: boolean;
  onClose: () => void;
  onApplyWithBackup: (backupFileName: string) => Promise<void>;
  onApplyWithoutBackup: () => void;
}

/**
 * AiBackupSheet
 *
 * Bottom sheet shown when Apply is tapped in the AI preview. It slides up
 * over the preview instead of covering it with a centered dialog, so the
 * design stays visible while choosing whether to keep a copy of the
 * original.
 */
export function AiBackupSheet({
  busy,
  onClose,
  onApplyWithBackup,
  onApplyWithoutBackup,
}: Props) {
  const { height } = useWindowDimensions();
  const currentFileName = useComponentNodeStore((s) => s.currentFileName);
  const defaultName = `${currentFileName.replace(/\.tsx$/i, '')} (Original).tsx`;

  const [backupName, setBackupName] = React.useState(defaultName);
  const [error, setError] = React.useState<string | null>(null);

  const translateY = useRef(new Animated.Value(height)).current;
  const submitting = useRef(false);

  useEffect(() => {
    const animation = Animated.timing(translateY, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [translateY]);

  const close = () => {
    if (submitting.current) return;
    Animated.timing(translateY, {
      toValue: height,
      duration: 180,
      // Exits ease out too: the sheet should leave as decisively as it arrived.
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const handleApplyWithBackup = async () => {
    if (submitting.current || !backupName.trim()) return;
    const cleaned = cleanFileName(backupName);
    if (cleaned.toLowerCase() === cleanFileName(currentFileName).toLowerCase()) {
      setError('Choose a different name for the copy.');
      return;
    }

    submitting.current = true;
    setError(null);
    try {
      await onApplyWithBackup(cleaned);
    } catch {
      setError('Could not save the copy. Try again.');
    } finally {
      submitting.current = false;
    }
  };

  return (
    <KeyboardAvoidingView style={StyleSheet.absoluteFill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable
        style={styles.backdrop}
        onPress={close}
        disabled={busy}
        accessibilityLabel="Dismiss backup options"
      />
      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]} accessibilityViewIsModal>
        <View style={styles.grabber} />

        <Text accessibilityRole="header" style={styles.title}>Keep a copy of the original?</Text>
        <Text style={styles.body}>
          Applying replaces your current layout.
        </Text>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Backup file name</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Backup file name"
            editable={!busy}
            value={backupName}
            onChangeText={(text) => {
              setBackupName(text);
              setError(null);
            }}
            placeholder={defaultName}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
          />
          {error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
        </View>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
            (busy || !backupName.trim()) && styles.disabled,
          ]}
          disabled={busy || !backupName.trim()}
          onPress={handleApplyWithBackup}
        >
          <Text style={styles.primaryText}>{busy ? 'Saving copy…' : 'Save copy & apply'}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          disabled={busy}
          onPress={() => { if (!submitting.current) onApplyWithoutBackup(); }}
        >
          <Text style={styles.secondaryText}>Apply without a copy</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          disabled={busy}
          onPress={close}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrim,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  body: {
    marginTop: 6,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  field: {
    marginTop: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.danger,
  },
  primaryBtn: {
    marginTop: 18,
    minHeight: 48,
    paddingVertical: 15,
    borderRadius: 12,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.bg,
  },
  secondaryBtn: {
    marginTop: 10,
    minHeight: 48,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  cancelBtn: {
    marginTop: 6,
    minHeight: 44,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.4,
  },
});
