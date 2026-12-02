import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import ColorPicker, { Panel1, Swatches } from 'reanimated-color-picker';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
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
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pick a colour"
                onPress={openPicker}
                style={({ pressed }) => [styles.colorButton, { backgroundColor: value || '#FFFFFF' }, pressed && styles.pressed]}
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
                            <Text style={styles.colorPickerTitle}>Pick a colour</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Close colour picker"
                                onPress={() => setShowPicker(false)}
                                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
                            >
                                <Ionicons name="close" size={22} color={colors.text} />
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

                        <View style={styles.colorPickerActions}>
                            <Pressable
                                accessibilityRole="button"
                                style={({ pressed }) => [styles.buttonSecondary, pressed && styles.pressed]}
                                onPress={() => setShowPicker(false)}
                            >
                                <Text style={styles.buttonText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                style={({ pressed }) => [styles.buttonPrimary, pressed && styles.pressed]}
                                onPress={() => {
                                    onChange(draftColor.current);
                                    setShowPicker(false);
                                }}
                            >
                                <Text style={styles.buttonPrimaryText}>Apply</Text>
                            </Pressable>
                        </View>
                    </View>
                </GestureHandlerRootView>
            </Modal>
        </>
    );
}
