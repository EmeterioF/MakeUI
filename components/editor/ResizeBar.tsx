import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { PressableScale } from '@/components/common/PressableScale';
import { TOOLBAR_BOTTOM, TOOLBAR_HEIGHT } from '@/components/editor/EditorToolbar';
import { colors, floating } from '@/constants/theme';
import { findNode, useComponentNodeStore } from '@/editor/componentNodeStore';
import { getFlexSizingContext, sizeModeStyle, type Dimension } from '@/editor/flexSizing';

export function ResizeBar({ id, onDone }: { id: string; onDone: () => void }) {
    const style = useComponentNodeStore((state) => findNode(state.componentTree, id)?.style);
    const bounds = useComponentNodeStore((state) => state.layoutBounds[id]);

    const setSize = (axis: Dimension, size: number) => {
        const state = useComponentNodeStore.getState();
        state.editNode(id, { style: sizeModeStyle(axis, 'preferred', getFlexSizingContext(state, id), size) });
    };

    const fit = () => {
        const state = useComponentNodeStore.getState();
        const context = getFlexSizingContext(state, id);
        state.editNode(id, { style: { ...sizeModeStyle('width', 'fit', context), ...sizeModeStyle('height', 'fit', context) } });
    };

    return (
        <View accessibilityRole="toolbar" accessibilityLabel="Resize component" style={[styles.bar, floating]}>
            <SizeField label="Width" value={style?.width} measured={bounds?.width} onChange={(size) => setSize('width', size)} />
            <SizeField label="Height" value={style?.height} measured={bounds?.height} onChange={(size) => setSize('height', size)} />
            <PressableScale accessibilityRole="button" accessibilityLabel="Fit to content" onPress={fit} style={styles.fit}>
                <Text style={styles.fitLabel}>Fit</Text>
            </PressableScale>
            <PressableScale accessibilityRole="button" onPress={onDone} style={styles.done}>
                <Text style={styles.doneLabel}>Done</Text>
            </PressableScale>
        </View>
    );
}

function SizeField({ label, value, measured, onChange }: {
    label: string;
    value?: string | number;
    measured?: number;
    onChange: (size: number) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <View style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <TextInput accessibilityLabel={label} selectTextOnFocus keyboardType="number-pad" returnKeyType="done"
                value={draft ?? (value === undefined || value === 'auto' ? '' : String(value))}
                placeholder={measured === undefined ? 'Auto' : String(measured)} placeholderTextColor={colors.textSecondary}
                onChangeText={(next) => {
                    setDraft(next);
                    if (/^\d+$/.test(next) && Number.isSafeInteger(Number(next)) && Number(next) > 0) onChange(Number(next));
                }} onBlur={() => setDraft(null)} style={styles.input} />
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        position: 'absolute', left: 12, right: 12, bottom: TOOLBAR_BOTTOM, height: TOOLBAR_HEIGHT,
        flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10,
        borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg,
    },
    field: { flex: 1, minWidth: 0 },
    fieldLabel: { fontSize: 11, color: colors.textSecondary, paddingLeft: 5 },
    input: { minHeight: 40, paddingHorizontal: 5, borderRadius: 9, borderWidth: 1, borderColor: colors.border, color: colors.text, textAlign: 'center' },
    fit: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 9, backgroundColor: colors.surface },
    fitLabel: { color: colors.text, fontWeight: '600' },
    done: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: colors.text, borderRadius: 9 },
    doneLabel: { color: colors.bg, fontWeight: '600' },
});
