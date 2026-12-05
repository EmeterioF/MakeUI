import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PressableScale } from '@/components/common/PressableScale';
import { menuEnter } from '@/constants/motion';
import { colors } from '@/constants/theme';

type Props = {
    title: string;
    fieldLabel: string;
    onClose: () => void;
    onCreate: (name: string) => void | Promise<void>;
};

export function CreateNameModal({ title, fieldLabel, onClose, onCreate }: Props) {
    const [name, setName] = useState('');
    const [creating, setCreating] = useState(false);

    const close = () => {
        if (!creating) onClose();
    };

    const create = async () => {
        const trimmedName = name.trim();
        if (!trimmedName || creating) return;
        setCreating(true);
        try {
            await onCreate(trimmedName);
            onClose();
        } finally {
            setCreating(false);
        }
    };

    return (
        <Modal transparent visible onRequestClose={close} animationType="fade">
            <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.backdrop} onPress={close} />
                <Animated.View entering={menuEnter} style={styles.dialog} accessibilityViewIsModal>
                    <Text style={styles.title}>{title}</Text>
                    <TextInput
                        accessibilityLabel={fieldLabel}
                        style={styles.input}
                        placeholder={fieldLabel}
                        placeholderTextColor={colors.textSecondary}
                        value={name}
                        onChangeText={setName}
                        onSubmitEditing={create}
                        editable={!creating}
                        autoFocus
                    />
                    <View style={styles.actions}>
                        <PressableScale
                            accessibilityRole="button"
                            disabled={creating}
                            style={[styles.button, styles.cancelButton]}
                            onPress={close}
                        >
                            <Text style={styles.cancelText}>Cancel</Text>
                        </PressableScale>
                        <PressableScale
                            accessibilityRole="button"
                            disabled={creating}
                            style={[styles.button, styles.createButton]}
                            onPress={create}
                        >
                            <Text style={styles.createText}>Create</Text>
                        </PressableScale>
                    </View>
                </Animated.View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.scrim },
    dialog: {
        width: '85%', maxWidth: 400, padding: 24, gap: 20,
        backgroundColor: colors.surface, borderRadius: 18,
    },
    title: { color: colors.text, fontSize: 20, fontWeight: '700' },
    input: {
        height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 10,
        paddingHorizontal: 14, fontSize: 16, color: colors.text, backgroundColor: colors.bg,
    },
    actions: { flexDirection: 'row', gap: 10 },
    button: {
        flex: 1, minWidth: 0, minHeight: 48,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
        alignItems: 'center', justifyContent: 'center',
    },
    cancelButton: { backgroundColor: colors.bg },
    cancelText: { color: colors.textSecondary, fontSize: 14, fontWeight: '600', textAlign: 'center' },
    createButton: { backgroundColor: colors.text },
    createText: { color: colors.bg, fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
