import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAiSuggestionStore, type AiSuggestion } from '@/editor/aiSuggestionStore';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import ComponentRenderer from '@/renderer/componentRenderer';
import { AiBackupSheet } from './AiBackupSheet';

type Size = { width: number; height: number };
type Panel = 'options' | 'changes' | 'backup';

export function AiPreviewOverlay({ canvasSize }: { canvasSize: Size }) {
    const visible = useAiSuggestionStore((state) => state.showAiPreview);
    const suggestions = useAiSuggestionStore((state) => state.aiSuggestions);
    if (!visible || suggestions === null) return null;

    return <LayoutComparison canvasSize={canvasSize} suggestions={suggestions} />;
}

function LayoutComparison({ canvasSize, suggestions }: {
    canvasSize: Size;
    suggestions: AiSuggestion[];
}) {
    const {
        aiOriginalTree, aiOriginalCanvasConfig, aiLoading, aiError, selectedIndex,
        selectSuggestion, applySuggestions, applyWithBackup, discardSuggestions, fetchSuggestions,
    } = useAiSuggestionStore();
    const canvasConfig = useComponentNodeStore((state) => state.canvasConfig);
    const [stage, setStage] = useState<Size>({ width: 0, height: 0 });
    const [panel, setPanel] = useState<Panel | null>(null);
    const [savingCopy, setSavingCopy] = useState(false);
    const pager = useRef<ScrollView>(null);

    const selectedOption = suggestions[selectedIndex - 1];
    const previewStyle = (aiOriginalCanvasConfig ?? canvasConfig).style;
    const trees = [aiOriginalTree ?? [], ...suggestions.map(({ componentTree }) => componentTree)];
    const optionPickerLabel = selectedOption
        ? `Option ${selectedIndex} of ${suggestions.length}`
        : 'Choose an option';
    const sheetTitle = panel === 'options' ? 'Choose an option' : 'What changed';
    const scale = canvasSize.width && canvasSize.height
        ? Math.min(stage.width / canvasSize.width, stage.height / canvasSize.height, 1)
        : 0;

    useEffect(() => {
        if (stage.width === 0) return;
        const index = useAiSuggestionStore.getState().selectedIndex;
        pager.current?.scrollTo({ x: index * stage.width, animated: false });
    }, [stage.width, stage.height, suggestions]);

    const showPage = (index: number) => {
        selectSuggestion(index);
        pager.current?.scrollTo({ x: index * stage.width, animated: false });
    };

    const measureStage = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setStage((current) => current.width === width && current.height === height ? current : { width, height });
    };

    const close = () => {
        if (savingCopy) return;
        if (panel) setPanel(null);
        else discardSuggestions();
    };

    const saveCopyAndApply = async (name: string) => {
        setSavingCopy(true);
        try {
            await applyWithBackup(name);
        } finally {
            setSavingCopy(false);
        }
    };

    return (
        <Modal animationType="fade" onRequestClose={close}>
            <SafeAreaView style={styles.surface}>
                <View style={styles.surface}>
                    <View
                        style={styles.surface}
                        pointerEvents={panel ? 'none' : 'auto'}
                        accessibilityElementsHidden={panel !== null}
                        importantForAccessibility={panel ? 'no-hide-descendants' : 'auto'}
                    >
                        <View style={styles.header}>
                            <Text accessibilityRole="header" style={styles.title}>Compare layouts</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={aiLoading ? 'Generating new options' : 'Regenerate options'}
                                accessibilityState={{ disabled: aiLoading, busy: aiLoading }}
                                disabled={aiLoading}
                                style={styles.iconButton}
                                onPress={() => { void fetchSuggestions(); }}
                            >
                                {aiLoading ? <ActivityIndicator color="#374151" /> : <Text style={styles.icon}>↻</Text>}
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel="Close preview" style={styles.iconButton} onPress={close}>
                                <Text style={styles.icon}>×</Text>
                            </Pressable>
                        </View>

                        <View style={styles.comparisonControls}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ selected: selectedIndex === 0, disabled: aiLoading }}
                                aria-pressed={selectedIndex === 0}
                                disabled={aiLoading}
                                onPress={() => showPage(0)}
                                style={[styles.comparisonButton, selectedIndex === 0 && styles.currentVersion]}
                            >
                                <Text style={[styles.controlLabel, selectedIndex === 0 && styles.currentVersionLabel]}>Original</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={selectedOption ? `${optionPickerLabel}. Choose an option` : optionPickerLabel}
                                accessibilityState={{ expanded: panel === 'options', disabled: aiLoading || !suggestions.length }}
                                disabled={aiLoading || !suggestions.length}
                                onPress={() => setPanel('options')}
                                style={[styles.comparisonButton, selectedOption && styles.currentVersion]}
                            >
                                <Text style={[styles.controlLabel, selectedOption && styles.currentVersionLabel]}>{optionPickerLabel}</Text>
                                <Text aria-hidden style={[styles.controlLabel, selectedOption && styles.currentVersionLabel]}>▾</Text>
                            </Pressable>
                        </View>

                        <View style={styles.workspace}>
                            <View style={styles.stage} onLayout={measureStage}>
                                {scale > 0 && (
                                    <ScrollView
                                        ref={pager}
                                        horizontal
                                        pagingEnabled
                                        bounces={false}
                                        scrollEnabled={!aiLoading}
                                        showsHorizontalScrollIndicator={false}
                                        onMomentumScrollEnd={({ nativeEvent: { contentOffset } }) => {
                                            const index = Math.round(contentOffset.x / stage.width);
                                            const page = Math.max(0, Math.min(index, trees.length - 1));
                                            if (page !== selectedIndex) selectSuggestion(page);
                                        }}
                                    >
                                        {trees.map((tree, index) => (
                                            <View
                                                key={index}
                                                accessibilityElementsHidden={selectedIndex !== index}
                                                importantForAccessibility={selectedIndex === index ? 'auto' : 'no-hide-descendants'}
                                                style={[styles.page, { width: stage.width, height: stage.height }]}
                                            >
                                                <View style={[
                                                    styles.frame,
                                                    { width: canvasSize.width * scale, height: canvasSize.height * scale },
                                                ]}>
                                                    <View style={[
                                                        styles.canvas, previewStyle,
                                                        {
                                                            width: canvasSize.width,
                                                            height: canvasSize.height,
                                                            transform: [{ scale }],
                                                        },
                                                    ]}>
                                                        {tree.map((node) => <ComponentRenderer key={node.id} node={node} interactive={false} />)}
                                                    </View>
                                                </View>
                                            </View>
                                        ))}
                                    </ScrollView>
                                )}
                            </View>
                            {aiError && <Text accessibilityRole="alert" style={styles.error}>{aiError}</Text>}
                        </View>

                        <View style={styles.footer}>
                            {selectedOption?.improvements.length ? (
                                <Pressable accessibilityRole="button" style={styles.notesButton} onPress={() => setPanel('changes')}>
                                    <Text style={styles.notesButtonText}>What changed</Text>
                                </Pressable>
                            ) : null}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ disabled: !selectedOption || aiLoading }}
                                disabled={!selectedOption || aiLoading}
                                onPress={() => setPanel('backup')}
                                style={({ pressed }) => [
                                    styles.apply,
                                    (!selectedOption || aiLoading || pressed) && styles.applyDimmed,
                                ]}
                            >
                                <Text style={styles.applyText}>Apply</Text>
                            </Pressable>
                        </View>
                    </View>

                    {(panel === 'options' || (panel === 'changes' && selectedOption)) && (
                        <View style={styles.notesOverlay}>
                            <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={`Dismiss ${sheetTitle.toLowerCase()}`} onPress={close} />
                            <View style={styles.notesSheet} accessibilityViewIsModal>
                                <View style={styles.notesHeader}>
                                    <Text accessibilityRole="header" style={styles.notesTitle}>{sheetTitle}</Text>
                                    <Pressable accessibilityRole="button" accessibilityLabel={panel === 'options' ? 'Close option picker' : 'Close change notes'} style={styles.iconButton} onPress={close}>
                                        <Text style={styles.icon}>×</Text>
                                    </Pressable>
                                </View>
                                {panel === 'options' ? (
                                    <ScrollView accessibilityRole="radiogroup" style={styles.notesScroll}>
                                        {suggestions.map((option, index) => {
                                            const label = `Option ${index + 1}`;
                                            const detail = option.label?.trim();
                                            const checked = selectedIndex === index + 1;
                                            return (
                                                <Pressable
                                                    key={label}
                                                    accessibilityRole="radio"
                                                    accessibilityLabel={detail && detail.toLowerCase() !== label.toLowerCase() ? `${label}, ${detail}` : label}
                                                    aria-checked={checked}
                                                    accessibilityState={{ checked }}
                                                    onPress={() => {
                                                        showPage(index + 1);
                                                        setPanel(null);
                                                    }}
                                                    style={({ pressed }) => [styles.optionRow, (checked || pressed) && styles.selectedOptionRow]}
                                                >
                                                    <View style={styles.optionDetails}>
                                                        <Text style={styles.optionLabel}>{label}</Text>
                                                        {detail && detail.toLowerCase() !== label.toLowerCase() && (
                                                            <Text style={styles.optionDetail} numberOfLines={2}>{detail}</Text>
                                                        )}
                                                    </View>
                                                    {checked && <Text aria-hidden style={styles.optionLabel}>✓</Text>}
                                                </Pressable>
                                            );
                                        })}
                                    </ScrollView>
                                ) : (
                                    <ScrollView style={styles.notesScroll} contentContainerStyle={styles.notesList}>
                                        {selectedOption?.improvements.map((note, index) => (
                                            <Text key={index} style={styles.note}>• {note}</Text>
                                        ))}
                                    </ScrollView>
                                )}
                            </View>
                        </View>
                    )}
                    {panel === 'backup' && (
                        <AiBackupSheet
                            busy={savingCopy}
                            onClose={close}
                            onApplyWithBackup={saveCopyAndApply}
                            onApplyWithoutBackup={applySuggestions}
                        />
                    )}
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    surface: { flex: 1, backgroundColor: '#FFFFFF' },
    header: {
        minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12,
        borderBottomWidth: 1, borderColor: '#E5E7EB',
    },
    title: { flex: 1, color: '#111827', fontSize: 18, fontWeight: '600' },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    icon: { color: '#374151', fontSize: 23 },
    comparisonControls: {
        flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 8,
        borderBottomWidth: 1, borderColor: '#E5E7EB',
    },
    comparisonButton: {
        flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 8, paddingVertical: 6, gap: 6,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8,
    },
    currentVersion: { backgroundColor: '#111827', borderColor: '#111827' },
    controlLabel: { flexShrink: 1, color: '#374151', fontSize: 14, fontWeight: '500' },
    currentVersionLabel: { color: '#FFFFFF', fontWeight: '600' },
    workspace: { flex: 1, backgroundColor: '#F9FAFB', padding: 12 },
    stage: { flex: 1, minHeight: 0 },
    page: { alignItems: 'center', justifyContent: 'center' },
    frame: { overflow: 'hidden', outlineColor: '#E5E7EB', outlineWidth: 1, outlineStyle: 'solid' },
    canvas: { position: 'absolute', top: 0, left: 0, transformOrigin: 'top left' },
    error: {
        position: 'absolute', left: 16, right: 16, bottom: 16, padding: 12, borderRadius: 8,
        color: '#991B1B', backgroundColor: '#FEF2F2', fontSize: 14,
    },
    footer: {
        minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderColor: '#E5E7EB',
    },
    notesButton: { minHeight: 44, justifyContent: 'center' },
    notesButtonText: { color: '#374151', fontSize: 14, fontWeight: '500' },
    apply: {
        marginLeft: 'auto', minHeight: 44, minWidth: 92, paddingHorizontal: 20, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center', backgroundColor: '#111827',
    },
    applyDimmed: { opacity: 0.55 },
    applyText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
    notesOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.28)' },
    notesSheet: {
        width: '100%', maxWidth: 520, maxHeight: '55%', alignSelf: 'center', backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingHorizontal: 16, paddingBottom: 20,
    },
    notesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
    notesTitle: { color: '#111827', fontSize: 16, fontWeight: '600' },
    notesScroll: { flexGrow: 0, flexShrink: 1 },
    notesList: { gap: 8 },
    optionRow: {
        minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    },
    selectedOptionRow: { backgroundColor: '#F3F4F6' },
    optionDetails: { flex: 1, minWidth: 0, gap: 2 },
    optionLabel: { color: '#111827', fontSize: 15, fontWeight: '600' },
    optionDetail: { color: '#4B5563', fontSize: 13 },
    note: { color: '#374151', fontSize: 14, lineHeight: 21 },
});
