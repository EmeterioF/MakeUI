import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { colors } from '@/constants/theme';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';

// Floating card above the toolbar, same visual language as the toolbar.
// Replaces the old bottom-sheet drawers. Lifts above the keyboard while typing.
export function EditorPanel({ children, heightPct }: { children: ReactNode; heightPct: number }) {
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
        const show = Keyboard.addListener(showEvent, (event) => setKeyboardHeight(event.endCoordinates.height));
        const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    const bottom = keyboardHeight > 0 ? keyboardHeight + 8 : TOOLBAR_BOTTOM + TOOLBAR_HEIGHT + 8;

    return (
        <View style={[styles.panel, { bottom, height: `${heightPct}%` }]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    panel: {
        position: 'absolute',
        left: 12,
        right: 12,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
    },
});
