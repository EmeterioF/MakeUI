import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ColorPicker, { Panel1, Swatches } from 'reanimated-color-picker';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
import type { ComponentNode } from '@/editor/componentNodeTypes';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { useColorPreviewStore, type ColorField, type ColorPreview } from '@/editor/colorPreviewStore';
import ComponentRenderer from '@/renderer/componentRenderer';

type ColorPickerInputProps = {
    value: string;
    node: ComponentNode;
    field: ColorField;
    onChange: (color: string) => void;
};

export function ColorPickerInput({ value, node, field, onChange }: ColorPickerInputProps) {
    const [showPicker, setShowPicker] = useState(false);
    // The picker only parses hex; rgba or empty values start from white.
    const initialColor = /^#/.test(value) ? value : '#FFFFFF';
    const [hexLabel, setHexLabel] = useState(initialColor);
    const { height } = useWindowDimensions();
    const active = useRef(false);
    const color = useSharedValue<string | null>(null);
    const preview = useMemo(() => ({ nodeId: node.id, field, color }), [node.id, field, color]);
    const swatchStyle = useAnimatedStyle(() => ({ backgroundColor: color.get() ?? initialColor }));

    useEffect(() => () => {
        if (useColorPreviewStore.getState().preview === preview) {
            useColorPreviewStore.setState({ preview: null });
        }
        active.current = false;
    }, [preview]);

    const openPicker = () => {
        color.set(null);
        setHexLabel(initialColor);
        active.current = true;
        useColorPreviewStore.setState({ preview });
        setShowPicker(true);
    };

    const closePicker = () => {
        active.current = false;
        setShowPicker(false);
        if (useColorPreviewStore.getState().preview === preview) useColorPreviewStore.setState({ preview: null });
    };

    const previewColor = ({ hex }: { hex: string }) => {
        'worklet';
        color.set(hex);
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
                                <ComponentColorSample node={node} preview={preview} />
                                <View style={sampleStyles.colorRow}>
                                    <Animated.View style={[sampleStyles.swatch, swatchStyle]} />
                                    <Text style={sampleStyles.hex}>{hexLabel.toUpperCase()}</Text>
                                </View>
                                <ColorPicker style={{ flexShrink: 1 }} value={initialColor} onChange={previewColor} onComplete={previewColor}
                                    onCompleteJS={({ hex }) => { if (active.current) setHexLabel(hex); }}>
                                    <Panel1 style={{ height: Math.min(200, Math.max(72, height * 0.24)) }} />
                                    <ScrollView style={{ flexShrink: 1 }}>
                                        <Swatches />
                                    </ScrollView>
                                </ColorPicker>
                            </>}

                            <PressableScale accessibilityRole="button" style={[styles.buttonSecondary, { marginBottom: 8 }]}
                                onPress={() => { onChange('rgba(0, 0, 0, 0)'); closePicker(); }}>
                                <Text style={styles.buttonText}>No background</Text>
                            </PressableScale>
                            <View style={styles.colorPickerActions}>
                                <PressableScale accessibilityRole="button" style={styles.buttonSecondary} onPress={closePicker}>
                                    <Text style={styles.buttonText}>Cancel</Text>
                                </PressableScale>
                                <PressableScale accessibilityRole="button" style={styles.buttonPrimary} onPress={() => {
                                    const picked = color.get();
                                    if (picked !== null) onChange(picked);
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

const ComponentColorSample = memo(function ComponentColorSample({ node, preview }: { node: ComponentNode; preview: ColorPreview }) {
    const bounds = useComponentNodeStore((state) => state.layoutBounds[node.id]);
    const [availableWidth, setAvailableWidth] = useState(0);
    const width = bounds?.width || 120;
    const height = bounds?.height || 44;
    const scale = Math.min(1, (availableWidth - 16) / width, 80 / height);
    const sizedNode = { ...node, style: {
        ...node.style, width, height, flex: undefined, flexGrow: 0, flexShrink: 0, flexBasis: 'auto',
        preferredWidth: undefined, preferredHeight: undefined,
        alignSelf: 'flex-start' as const, margin: 0, marginLeft: 0, marginRight: 0, marginTop: 0, marginBottom: 0,
    } };

    return (
        <View accessibilityLabel="Component color preview" pointerEvents="none" style={sampleStyles.frame}
            onLayout={({ nativeEvent }) => setAvailableWidth(nativeEvent.layout.width)}>
            {scale > 0 && <View style={{ width: width * scale, height: height * scale }}>
                <View style={{ position: 'absolute', width, height, transformOrigin: 'top left', transform: [{ scale }] }}>
                    <ComponentRenderer interactive={false} colorPreview={preview} node={sizedNode} />
                </View>
            </View>}
        </View>
    );
});

const sampleStyles = StyleSheet.create({
    frame: {
        minHeight: 64, padding: 8, borderRadius: 10, borderColor: colors.border, borderWidth: 1,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    },
    colorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 8 },
    swatch: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: colors.border },
    hex: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
