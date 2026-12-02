import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { colors, floating } from '@/constants/theme';

export function AiLoadingIndicator({ visible }: { visible: boolean }) {
    if (!visible) return null;

    return (
        <Modal transparent animationType="fade" onRequestClose={() => {}}>
            <View style={styles.overlay}>
                <View style={styles.message} accessibilityLiveRegion="polite">
                    <ActivityIndicator color={colors.text} />
                    <Text style={styles.text}>Generating layout options…</Text>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20,
        backgroundColor: colors.scrim,
    },
    message: {
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18,
        borderRadius: 14, backgroundColor: colors.bg, ...floating,
    },
    text: { color: colors.text, fontSize: 15 },
});
