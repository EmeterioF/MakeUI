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
      duration: 200,
      easing: Easing.in(Easing.cubic),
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
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
          />
          {error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
        </View>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryBtn, (pressed || busy || !backupName.trim()) && styles.pressed]}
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
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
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
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },
  body: {
    marginTop: 6,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  field: {
    marginTop: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111',
    backgroundColor: '#FAFAFA',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#E53E3E',
  },
  primaryBtn: {
    marginTop: 18,
    paddingVertical: 15,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryBtn: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  cancelBtn: {
    marginTop: 6,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  pressed: {
    opacity: 0.75,
  },
});
