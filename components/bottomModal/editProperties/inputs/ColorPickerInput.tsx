import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import ColorPicker, { Panel1, Swatches } from 'reanimated-color-picker';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';

type ColorPickerInputProps = {
    value: string;
    onChange: (color: string) => void;
};

export function ColorPickerInput({ value, onChange }: ColorPickerInputProps) {
    const [showPicker, setShowPicker] = useState(false);
    const initialColor = value || '#FFFFFF';
    const draftColor = useRef(initialColor);

    const openPicker = () => {
        draftColor.current = initialColor;
        setShowPicker(true);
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

            <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
                <GestureHandlerRootView style={styles.colorPickerOverlay}>
                    <Pressable
                        style={StyleSheet.absoluteFill}
                        accessibilityRole="button"
                        accessibilityLabel="Dismiss color picker"
                        onPress={() => setShowPicker(false)}
                    />
                    <View style={styles.colorPickerContainer} accessibilityViewIsModal>
                        <View style={styles.colorPickerHeader}>
                            <Text style={styles.colorPickerTitle}>Pick a colour</Text>
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityLabel="Close colour picker"
                                onPress={() => setShowPicker(false)}
                                style={styles.iconButton}
                            >
                                <Ionicons name="close" size={22} color={colors.text} />
                            </PressableScale>
                        </View>

                        {showPicker && (
                            <ColorPicker
                                value={initialColor}
                                onChangeJS={({ hex }) => { draftColor.current = hex; }}
                            >
                                <Panel1 />
                                <Swatches />
                            </ColorPicker>
                        )}

                        <View style={styles.colorPickerActions}>
                            <PressableScale
                                accessibilityRole="button"
                                style={styles.buttonSecondary}
                                onPress={() => setShowPicker(false)}
                            >
                                <Text style={styles.buttonText}>Cancel</Text>
                            </PressableScale>
                            <PressableScale
                                accessibilityRole="button"
                                style={styles.buttonPrimary}
                                onPress={() => {
                                    onChange(draftColor.current);
                                    setShowPicker(false);
                                }}
                            >
                                <Text style={styles.buttonPrimaryText}>Apply</Text>
                            </PressableScale>
                        </View>
                    </View>
                </GestureHandlerRootView>
            </Modal>
        </>
    );
}
