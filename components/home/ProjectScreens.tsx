import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentFileListItem as SavedScreen } from '@/data/componentFileRepository';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
import { ActionPopup, type MenuAnchor } from './ActionPopup';
import { ComponentFileListItem } from './ComponentFileListItem';
import { CreateNameModal } from './CreateNameModal';

type Props = {
    name: string;
    screens: SavedScreen[];
    loading: boolean;
    onBack: () => void;
    onRename: (name: string) => Promise<void>;
    onCreate: (name: string) => void;
    onExport: () => Promise<void>;
    onOpen: (id: number) => void;
    onShare: (id: number) => Promise<void>;
    onDelete: (id: number) => void;
};

const galleryWidth = 720;

export function ProjectScreens({ name, screens, loading, onBack, onRename, onCreate, onExport, onOpen, onShare, onDelete }: Props) {
    const [menu, setMenu] = useState<(MenuAnchor & { file: SavedScreen }) | null>(null);
    const openMenu = useCallback((file: SavedScreen, anchor: MenuAnchor) => setMenu({ file, ...anchor }), []);
    const [exporting, setExporting] = useState(false);
    const [draftName, setDraftName] = useState<string | null>(null);
    const [savingName, setSavingName] = useState(false);
    const [renameFailed, setRenameFailed] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);

    const nextName = draftName?.trim();
    const saveName = async () => {
        if (!nextName || savingName) return;
        if (nextName === name) {
            setDraftName(null);
            return;
        }

        setSavingName(true);
        setRenameFailed(false);
        try {
            await onRename(nextName);
            setDraftName(null);
        } catch {
            setRenameFailed(true);
        } finally {
            setSavingName(false);
        }
    };

    const exportProject = async () => {
        setExporting(true);
        try {
            await onExport();
        } finally {
            setExporting(false);
        }
    };

    const canExport = !loading && screens.length > 0 && !exporting;

    return (
        <View style={styles.surface}>
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <View style={styles.nav}>
                        <PressableScale
                            accessibilityRole="button"
                            accessibilityLabel="Back to projects"
                            onPress={onBack}
                            style={styles.navButton}
                        >
                            <Ionicons name="chevron-back" size={20} color={colors.text} />
                            <Text style={styles.navText}>Projects</Text>
                        </PressableScale>
                        <PressableScale
                            accessibilityRole="button"
                            accessibilityLabel="Export project"
                            disabled={!canExport}
                            onPress={exportProject}
                            style={[styles.navButton, !canExport && styles.disabled]}
                        >
                            {exporting ? <ActivityIndicator color={colors.text} /> : <Text style={styles.exportLabel}>Export</Text>}
                        </PressableScale>
                    </View>
                    {draftName === null ? (
                        <View style={styles.titleRow}>
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityLabel={`Rename project ${name}`}
                                onPress={() => {
                                    setRenameFailed(false);
                                    setDraftName(name);
                                }}
                                style={styles.renameTrigger}
                            >
                                <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>{name}</Text>
                                <Ionicons name="pencil-outline" size={16} color={colors.textSecondary} />
                            </PressableScale>
                            <PressableScale accessibilityRole="button" onPress={() => setShowCreateModal(true)} style={styles.create}>
                                <Ionicons name="add" size={18} color={colors.bg} />
                                <Text style={styles.createLabel}>New screen</Text>
                            </PressableScale>
                        </View>
                    ) : (
                        <>
                            <View style={styles.titleRow}>
                                <TextInput
                                    accessibilityLabel="Project name"
                                    autoFocus
                                    selectTextOnFocus
                                    editable={!savingName}
                                    value={draftName}
                                    onChangeText={setDraftName}
                                    onSubmitEditing={saveName}
                                    returnKeyType="done"
                                    submitBehavior="submit"
                                    underlineColorAndroid="transparent"
                                    style={styles.nameInput}
                                />
                                <PressableScale
                                    accessibilityRole="button"
                                    accessibilityLabel="Cancel rename"
                                    disabled={savingName}
                                    onPress={() => setDraftName(null)}
                                    style={styles.cancelRename}
                                >
                                    <Ionicons name="close" size={22} color={colors.textSecondary} />
                                </PressableScale>
                                <PressableScale
                                    accessibilityRole="button"
                                    accessibilityLabel="Save project name"
                                    disabled={!nextName || savingName}
                                    onPress={saveName}
                                    style={[styles.create, (!nextName || savingName) && styles.disabled]}
                                >
                                    <Text style={styles.createLabel}>{savingName ? 'Saving…' : 'Save'}</Text>
                                </PressableScale>
                            </View>
                            {renameFailed && (
                                <Text accessibilityRole="alert" style={styles.renameError}>
                                    Couldn’t save the project name. Try again.
                                </Text>
                            )}
                        </>
                    )}
                </View>
            </View>

            <FlatList
                data={screens}
                numColumns={2}
                showsVerticalScrollIndicator={Platform.OS !== 'web'}
                initialNumToRender={4}
                keyExtractor={(screen) => String(screen.id)}
                style={styles.list}
                contentContainerStyle={styles.gallery}
                ListEmptyComponent={(
                    <View style={styles.empty}>
                        {loading
                            ? <ActivityIndicator accessibilityLabel="Loading screens" color={colors.text} />
                            : (
                                <View style={styles.emptyCopy}>
                                    <Text style={styles.emptyTitle}>No screens yet.</Text>
                                    <Text style={styles.emptyHint}>Tap New screen to start one.</Text>
                                </View>
                            )}
                    </View>
                )}
                renderItem={({ item }) => (
                    <View style={styles.gridItem}>
                        <ComponentFileListItem file={item} onOpen={onOpen} onMenu={openMenu} />
                    </View>
                )}
            />

            <ActionPopup
                anchor={menu}
                name={menu?.file.file_name.replace(/\.tsx$/i, '') ?? ''}
                onClose={() => setMenu(null)}
                onShare={() => { if (menu) void onShare(menu.file.id); }}
                onDelete={() => { if (menu) onDelete(menu.file.id); }}
            />
            {showCreateModal && (
                <CreateNameModal
                    title="New screen"
                    fieldLabel="Screen name"
                    onClose={() => setShowCreateModal(false)}
                    onCreate={onCreate}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    surface: { flex: 1, backgroundColor: colors.bg },
    header: { backgroundColor: colors.bg, borderBottomWidth: 1, borderColor: colors.border },
    headerContent: { width: '100%', maxWidth: galleryWidth, alignSelf: 'center', paddingHorizontal: 16 },
    nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    navButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingRight: 4 },
    navText: { color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
    exportLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
    titleRow: {
        minHeight: 56, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        gap: 12, paddingBottom: 12,
    },
    renameTrigger: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flexShrink: 1, color: colors.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
    nameInput: {
        flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 10,
        borderWidth: 1, borderColor: colors.border, borderRadius: 10, color: colors.text, fontSize: 16,
    },
    cancelRename: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    renameError: { color: colors.danger, fontSize: 13, marginBottom: 12 },
    create: {
        minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center',
        borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.text,
    },
    createLabel: { color: colors.bg, fontSize: 13, fontWeight: '600' },
    disabled: { opacity: 0.4 },
    list: { flex: 1 },
    gallery: {
        width: '100%', maxWidth: galleryWidth, alignSelf: 'center',
        paddingHorizontal: 10, paddingTop: 16, paddingBottom: 24,
    },
    gridItem: { width: '50%', paddingHorizontal: 6, paddingBottom: 8 },
    empty: { minHeight: 120, justifyContent: 'center', alignItems: 'center', padding: 16 },
    emptyCopy: { alignItems: 'center', gap: 4 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
    emptyHint: { color: colors.textSecondary, fontSize: 13 },
});
