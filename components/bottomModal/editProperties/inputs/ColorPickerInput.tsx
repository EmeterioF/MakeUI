import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ColorPicker, { Panel1, Swatches } from 'reanimated-color-picker';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
import type { ComponentNode } from '@/editor/componentNodeTypes';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { useColorPreviewStore, type ColorField } from '@/editor/colorPreviewStore';
import ComponentRenderer from '@/renderer/componentRenderer';

type ColorPickerInputProps = {
    value: string;
    node: ComponentNode;
    field: ColorField;
    onChange: (color: string) => void;
};

export function ColorPickerInput({ value, node, field, onChange }: ColorPickerInputProps) {
    const [showPicker, setShowPicker] = useState(false);
    const initialColor = value || '#FFFFFF';
    const active = useRef(false);
    const chosen = useRef<string | null>(null);
    const draft = useColorPreviewStore((state) => showPicker && state.preview?.nodeId === node.id && state.preview.field === field
        ? state.preview.color : null);

    useEffect(() => () => {
        const preview = useColorPreviewStore.getState().preview;
        if (active.current && preview?.nodeId === node.id && preview.field === field) {
            useColorPreviewStore.setState({ preview: null });
        }
        active.current = false;
    }, [field, node.id]);

    const openPicker = () => {
        chosen.current = null;
        active.current = true;
        setShowPicker(true);
    };

    const closePicker = () => {
        active.current = false;
        setShowPicker(false);
        useColorPreviewStore.setState({ preview: null });
    };

    const previewColor = ({ hex }: { hex: string }) => {
        if (!active.current || chosen.current === hex) return;
        chosen.current = hex;
        useColorPreviewStore.setState({ preview: { nodeId: node.id, field, color: hex } });
    };

    return (
        <>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Pick a colour"
                onPress={openPicker}
                style={[styles.colorButton, { backgroundColor: value || '#FFFFFF' }]}
            >
                <Text style={styles.colorValue}>{value || 'Pick'}</Text>
            </PressableScale>

            <Modal visible={showPicker} transparent animationType="fade" onRequestClose={closePicker}>
                <GestureHandlerRootView style={{ flex: 1 }}>
                    <SafeAreaView style={styles.colorPickerOverlay} edges={['bottom', 'top']}>
                        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button"
                            accessibilityLabel="Dismiss color picker" onPress={closePicker} />
                        <View style={styles.colorPickerContainer} accessibilityViewIsModal>
                            <View style={styles.colorPickerHeader}>
                                <Text style={styles.colorPickerTitle}>Pick a colour</Text>
                                <PressableScale accessibilityRole="button" accessibilityLabel="Close colour picker"
                                    onPress={closePicker} style={styles.iconButton}>
                                    <Ionicons name="close" size={22} color={colors.text} />
                                </PressableScale>
                            </View>

                            {showPicker && <>
                                <ComponentColorSample node={draft ? { ...node, style: { ...node.style, [field]: draft } } : node} color={draft ?? initialColor} />
                                <ScrollView style={{ flexShrink: 1 }}>
                                    <ColorPicker value={initialColor} onChangeJS={previewColor} onCompleteJS={previewColor}>
                                        <Panel1 />
                                        <Swatches />
                                    </ColorPicker>
                                </ScrollView>
                            </>}

                            <View style={styles.colorPickerActions}>
                                <PressableScale accessibilityRole="button" style={styles.buttonSecondary} onPress={closePicker}>
                                    <Text style={styles.buttonText}>Cancel</Text>
                                </PressableScale>
                                <PressableScale accessibilityRole="button" style={styles.buttonPrimary} onPress={() => {
                                    if (chosen.current !== null) onChange(chosen.current);
                                    closePicker();
                                }}>
                                    <Text style={styles.buttonPrimaryText}>Apply</Text>
                                </PressableScale>
                            </View>
                        </View>
                    </SafeAreaView>
                </GestureHandlerRootView>
            </Modal>
        </>
    );
}

function ComponentColorSample({ node, color }: { node: ComponentNode; color: string }) {
    const bounds = useComponentNodeStore((state) => state.layoutBounds[node.id]);
    const [availableWidth, setAvailableWidth] = useState(0);
    const width = bounds?.width || 120;
    const height = bounds?.height || 44;
    const scale = Math.min(1, (availableWidth - 16) / width, 80 / height);

    return (
        <>
            <View accessibilityLabel="Component color preview" pointerEvents="none" style={sampleStyles.frame}
                onLayout={({ nativeEvent }) => setAvailableWidth(nativeEvent.layout.width)}>
                {scale > 0 && <View style={{ width: width * scale, height: height * scale }}>
                    <View style={{ position: 'absolute', width, height, transformOrigin: 'top left', transform: [{ scale }] }}>
                        <ComponentRenderer interactive={false} node={{ ...node, style: {
                            ...node.style, width, height, flex: undefined, flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'flex-start',
                            margin: 0, marginLeft: 0, marginRight: 0, marginTop: 0, marginBottom: 0,
                        } }} />
                    </View>
                </View>}
            </View>
            <View style={sampleStyles.colorRow}>
                <View style={[sampleStyles.swatch, { backgroundColor: color }]} />
                <Text style={sampleStyles.hex}>{color.toUpperCase()}</Text>
            </View>
        </>
    );
}

const sampleStyles = StyleSheet.create({
    frame: {
        minHeight: 64, padding: 8, borderRadius: 10, borderColor: colors.border, borderWidth: 1,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    },
    colorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 8 },
    swatch: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: colors.border },
    hex: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
