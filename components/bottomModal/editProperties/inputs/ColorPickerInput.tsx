import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ColorPicker, { Panel1, Swatches } from 'reanimated-color-picker';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';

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
            <Pressable
                onPress={openPicker}
                style={[styles.colorButton, { backgroundColor: value || '#FFFFFF', borderColor: value ? '#333' : '#ddd' }]}
            >
                <Text style={styles.colorValue}>{value || 'Pick'}</Text>
            </Pressable>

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
                            <Text style={styles.colorPickerTitle}>Pick a Color</Text>
                            <Pressable onPress={() => setShowPicker(false)}>
                                <Text style={styles.colorPickerClose}>X</Text>
                            </Pressable>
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

                        <View style={[styles.stepContainer, { justifyContent: 'flex-end', marginTop: 12 }]}>
                            <Pressable style={styles.buttonSecondary} onPress={() => setShowPicker(false)}>
                                <Text style={styles.buttonText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={styles.buttonDanger}
                                onPress={() => {
                                    onChange(draftColor.current);
                                    setShowPicker(false);
                                }}
                            >
                                <Text style={styles.buttonText}>Apply</Text>
                            </Pressable>
                        </View>
                    </View>
                </GestureHandlerRootView>
            </Modal>
        </>
    );
}
