import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAiSuggestionStore, type AiSuggestion } from '@/editor/aiSuggestionStore';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import ComponentRenderer from '@/renderer/componentRenderer';
import { FlexParentContext } from '@/renderer/gestureContext';
import { flexMainAxis, innerFlexSpace } from '@/editor/flexSizing';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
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
        aiOriginalTree, aiOriginalCanvasConfig, aiLoading, aiError, selectedIndex, chosenIndex,
        selectSuggestion, applySuggestions, applyWithBackup, discardSuggestions, fetchSuggestions,
    } = useAiSuggestionStore();
    const canvasConfig = useComponentNodeStore((state) => state.canvasConfig);
    const [stage, setStage] = useState<Size>({ width: 0, height: 0 });
    const [panel, setPanel] = useState<Panel | null>(null);
    const [savingCopy, setSavingCopy] = useState(false);
    const pager = useRef<ScrollView>(null);

    // The chosen option, which stays set while the user looks at the original for comparison.
    const selectedOption = suggestions[chosenIndex - 1];
    const viewingOption = selectedOption !== undefined && selectedIndex === chosenIndex;
    const previewStyle = (aiOriginalCanvasConfig ?? canvasConfig).style;
    const previewLayout = { mainAxis: flexMainAxis(previewStyle.flexDirection), ...innerFlexSpace(canvasSize, previewStyle) };
    const trees = [aiOriginalTree ?? [], ...suggestions.map(({ componentTree }) => componentTree)];
    const optionPickerLabel = selectedOption
        ? `Option ${chosenIndex} of ${suggestions.length}`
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
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityLabel={aiLoading ? 'Generating new options' : 'Regenerate options'}
                                accessibilityState={{ disabled: aiLoading, busy: aiLoading }}
                                disabled={aiLoading}
                                style={styles.iconButton}
                                onPress={() => { void fetchSuggestions(); }}
                            >
                                {aiLoading
                                    ? <ActivityIndicator color={colors.text} />
                                    : <Ionicons name="refresh" size={22} color={colors.text} />}
                            </PressableScale>
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityLabel="Close preview"
                                style={styles.iconButton}
                                onPress={close}
                            >
                                <Ionicons name="close" size={24} color={colors.text} />
                            </PressableScale>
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
                                style={[styles.comparisonButton, viewingOption && styles.currentVersion]}
                            >
                                <Text style={[styles.controlLabel, viewingOption && styles.currentVersionLabel]}>{optionPickerLabel}</Text>
                                <Ionicons name="chevron-down" size={16} color={viewingOption ? colors.bg : colors.text} />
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
                                                        <FlexParentContext.Provider value={previewLayout}>
                                                            {tree.map((node) => <ComponentRenderer key={node.id} node={node} interactive={false} />)}
                                                        </FlexParentContext.Provider>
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
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityState={{ disabled: !selectedOption || aiLoading }}
                                disabled={!selectedOption || aiLoading}
                                onPress={() => setPanel('backup')}
                                style={[styles.apply, (!selectedOption || aiLoading) && styles.applyDimmed]}
                            >
                                <Text style={styles.applyText}>Apply</Text>
                            </PressableScale>
                        </View>
                    </View>

                    {(panel === 'options' || (panel === 'changes' && selectedOption)) && (
                        <Animated.View entering={FadeIn.duration(150)} style={styles.notesOverlay}>
                            <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={`Dismiss ${sheetTitle.toLowerCase()}`} onPress={close} />
                            <Animated.View entering={SlideInDown.duration(240)} style={styles.notesSheet} accessibilityViewIsModal>
                                <View style={styles.notesHeader}>
                                    <Text accessibilityRole="header" style={styles.notesTitle}>{sheetTitle}</Text>
                                    <PressableScale
                                        accessibilityRole="button"
                                        accessibilityLabel={panel === 'options' ? 'Close option picker' : 'Close change notes'}
                                        style={styles.iconButton}
                                        onPress={close}
                                    >
                                        <Ionicons name="close" size={24} color={colors.text} />
                                    </PressableScale>
                                </View>
                                {panel === 'options' ? (
                                    <ScrollView accessibilityRole="radiogroup" style={styles.notesScroll}>
                                        {suggestions.map((option, index) => {
                                            const label = `Option ${index + 1}`;
                                            const detail = option.label?.trim();
                                            const checked = chosenIndex === index + 1;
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
                                                    {checked && <Ionicons name="checkmark" size={18} color={colors.text} />}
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
                            </Animated.View>
                        </Animated.View>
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
    surface: { flex: 1, backgroundColor: colors.bg },
    header: {
        minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12,
        borderBottomWidth: 1, borderColor: colors.border,
    },
    title: { flex: 1, color: colors.text, fontSize: 18, fontWeight: '600' },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    comparisonControls: {
        flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 8,
        borderBottomWidth: 1, borderColor: colors.border,
    },
    comparisonButton: {
        flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 8, paddingVertical: 6, gap: 6,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    },
    currentVersion: { backgroundColor: colors.text, borderColor: colors.text },
    controlLabel: { flexShrink: 1, color: colors.text, fontSize: 14, fontWeight: '500' },
    currentVersionLabel: { color: colors.bg, fontWeight: '600' },
    workspace: { flex: 1, backgroundColor: colors.surface, padding: 12 },
    stage: { flex: 1, minHeight: 0 },
    page: { alignItems: 'center', justifyContent: 'center' },
    frame: { overflow: 'hidden', outlineColor: colors.border, outlineWidth: 1, outlineStyle: 'solid' },
    canvas: { position: 'absolute', top: 0, left: 0, transformOrigin: 'top left' },
    error: {
        position: 'absolute', left: 16, right: 16, bottom: 16, padding: 12, borderRadius: 10,
        color: colors.danger, backgroundColor: colors.dangerFill, fontSize: 14,
    },
    footer: {
        minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.border,
    },
    notesButton: { minHeight: 44, justifyContent: 'center' },
    notesButtonText: { color: colors.text, fontSize: 14, fontWeight: '500' },
    apply: {
        marginLeft: 'auto', minHeight: 44, minWidth: 92, paddingHorizontal: 20, borderRadius: 10,
        alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text,
    },
    applyDimmed: { opacity: 0.4 },
    applyText: { color: colors.bg, fontSize: 14, fontWeight: '600' },
    notesOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: colors.scrim },
    notesSheet: {
        width: '100%', maxWidth: 520, maxHeight: '55%', alignSelf: 'center', backgroundColor: colors.bg,
        borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingBottom: 20,
    },
    notesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
    notesTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
    notesScroll: { flexGrow: 0, flexShrink: 1 },
    notesList: { gap: 8 },
    optionRow: {
        minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    },
    selectedOptionRow: { backgroundColor: colors.selected },
    optionDetails: { flex: 1, minWidth: 0, gap: 2 },
    optionLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
    optionDetail: { color: colors.textSecondary, fontSize: 13 },
    note: { color: colors.text, fontSize: 14, lineHeight: 21 },
});
