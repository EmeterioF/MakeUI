import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

export function AiLoadingIndicator({ visible }: { visible: boolean }) {
    if (!visible) return null;

    return (
        <Modal transparent animationType="fade" onRequestClose={() => {}}>
            <View style={styles.overlay}>
                <View style={styles.message} accessibilityLiveRegion="polite">
                    <ActivityIndicator color="#111827" />
                    <Text style={styles.text}>Generating layout options…</Text>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20,
        backgroundColor: 'rgba(0,0,0,0.32)',
    },
    message: {
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18,
        borderRadius: 12, backgroundColor: '#FFFFFF',
    },
    text: { color: '#111827', fontSize: 15 },
});
