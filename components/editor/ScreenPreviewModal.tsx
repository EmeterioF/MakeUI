import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { PressableScale } from '@/components/common/PressableScale';
import type { CanvasConfig, ComponentNode } from '@/editor/componentNodeTypes';
import ComponentRenderer from '@/renderer/componentRenderer';
import { FlexParentContext } from '@/renderer/gestureContext';
import { flexMainAxis, innerFlexSpace } from '@/editor/flexSizing';

export function ScreenPreviewModal({ tree, canvas, onClose }: {
    tree: ComponentNode[];
    canvas: CanvasConfig;
    onClose: () => void;
}) {
    const [size, setSize] = useState<{ width: number; height: number }>();
    return (
        <Modal animationType="fade" onRequestClose={onClose}>
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <Text accessibilityRole="header" style={styles.title}>Screen preview</Text>
                    <PressableScale accessibilityRole="button" onPress={onClose} style={styles.done}>
                        <Text style={styles.doneLabel}>Done</Text>
                    </PressableScale>
                </View>
                <View style={[styles.canvas, canvas.style]} onLayout={({ nativeEvent: { layout: { width, height } } }) => setSize({ width, height })}>
                    <FlexParentContext.Provider value={{ mainAxis: flexMainAxis(canvas.style.flexDirection), ...(size && innerFlexSpace(size, canvas.style)) }}>
                        {tree.map((node) => <ComponentRenderer key={node.id} node={node} interactive={false} previewInputs />)}
                    </FlexParentContext.Provider>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    header: {
        minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    title: { color: colors.text, fontSize: 16, fontWeight: '600' },
    done: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
    doneLabel: { color: colors.text, fontWeight: '600' },
    canvas: { flex: 1, overflow: 'hidden' },
});
