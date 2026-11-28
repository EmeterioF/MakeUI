import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { cleanFileName } from '@/services/componentFileService';

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface Props {
  visible: boolean;
  onClose: () => void;
  onApplyWithBackup: (backupFileName: string) => void;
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
  visible,
  onClose,
  onApplyWithBackup,
  onApplyWithoutBackup,
}: Props) {
  const currentFileName = useComponentNodeStore((s) => s.currentFileName);
  const defaultName = `${currentFileName.replace(/\.tsx$/, '')} (Original).tsx`;

  const [backupName, setBackupName] = React.useState(defaultName);
  const [error, setError] = React.useState<string | null>(null);

  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, translateY]);

  const close = () => {
    Animated.timing(translateY, {
      toValue: SCREEN_HEIGHT,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const handleApplyWithBackup = () => {
    const cleaned = cleanFileName(backupName);
    if (cleaned === currentFileName) {
      setError('Backup name cannot be the same as the current file name.');
      return;
    }
    setError(null);
    onApplyWithBackup(cleaned);
  };

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={styles.backdrop}
        onPress={close}
        accessibilityLabel="Dismiss backup options"
      />
      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
        <View style={styles.grabber} />

        <Text style={styles.title}>Save original design?</Text>
        <Text style={styles.body}>
          Applying replaces your current design. Keep a copy of the original first?
        </Text>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Backup file name</Text>
          <TextInput
            style={styles.input}
            value={backupName}
            onChangeText={(text) => {
              setBackupName(text);
              setError(null);
            }}
            placeholder={defaultName}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
          />
          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          onPress={handleApplyWithBackup}
        >
          <Text style={styles.primaryText}>Save copy & Apply</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          onPress={onApplyWithoutBackup}
        >
          <Text style={styles.secondaryText}>Apply without backup</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
          onPress={close}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </Animated.View>
    </View>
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
    backgroundColor: '#007AFF',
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
