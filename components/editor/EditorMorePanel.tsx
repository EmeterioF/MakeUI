import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { cleanFileName } from '@/services/componentFileService';
import type { useEditorFileActions } from '@/components/editor/useEditorFileActions';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';

type Props = {
    fileActions: ReturnType<typeof useEditorFileActions>;
    onOpenTutorial: () => void;
    onPreview: () => void;
};

// File name, save status, and the actions that used to sit in the drawer footer, plus Preview.
export function EditorMorePanel({ fileActions, onOpenTutorial, onPreview }: Props) {
    const currentFileName = useComponentNodeStore((s) => s.currentFileName);
    const setCurrentFileName = useComponentNodeStore((s) => s.setCurrentFileName);
    const { saveStatus, isSaving, saveAndGoHome } = fileActions;

    return (
        <View style={styles.container}>
            <View style={styles.fileRow}>
                <Text style={styles.sectionLabel}>SCREEN FILE</Text>
                <TextInput
                    value={currentFileName}
                    onChangeText={setCurrentFileName}
                    onEndEditing={({ nativeEvent: { text } }) => setCurrentFileName(cleanFileName(text))}
                    accessibilityLabel="Screen file name"
                    returnKeyType="done"
                    placeholder="File name"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.fileNameInput}
                />
                <Text accessibilityLiveRegion="polite" style={[styles.saveStatus, saveStatus === 'Save failed' && styles.saveError]}>
                    {saveStatus}
                </Text>
            </View>

            <View style={styles.actions}>
                <PressableScale
                    accessibilityRole="button"
                    style={[styles.action, isSaving && styles.disabled]}
                    onPress={saveAndGoHome}
                    disabled={isSaving}
                >
                    <Ionicons name="arrow-back" size={20} color={colors.text} />
                    <Text style={styles.actionText}>Back</Text>
                </PressableScale>
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Open tutorial"
                    style={styles.action}
                    onPress={onOpenTutorial}
                >
                    <Ionicons name="help-circle-outline" size={22} color={colors.text} />
                    <Text style={styles.actionText}>Tutorial</Text>
                </PressableScale>
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Preview screen"
                    style={styles.action}
                    onPress={onPreview}
                >
                    <Ionicons name="play-outline" size={20} color={colors.text} />
                    <Text style={styles.actionText}>Preview</Text>
                </PressableScale>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        gap: 14,
    },
    fileRow: {
        gap: 6,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.8,
        color: colors.textSecondary,
    },
    fileNameInput: {
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.border,
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
        backgroundColor: colors.surface,
    },
    saveStatus: {
        color: colors.textSecondary,
        fontSize: 12,
    },
    saveError: {
        color: colors.danger,
    },
    actions: {
        flexDirection: 'row',
        gap: 8,
    },
    action: {
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    actionText: {
        color: colors.text,
        fontSize: 13,
        fontWeight: '600',
    },
    disabled: {
        opacity: 0.6,
    },
});
