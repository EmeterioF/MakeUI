import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentFileListItem as SavedScreen } from '@/data/componentFileRepository';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';
import { ActionPopup, type MenuAnchor } from './ActionPopup';
import { ComponentFileListItem } from './ComponentFileListItem';

type Props = {
    name: string;
    screens: SavedScreen[];
    loading: boolean;
    onBack: () => void;
    onCreate: () => void;
    onExport: () => Promise<void>;
    onOpen: (id: number) => void;
    onShare: (id: number) => Promise<void>;
    onDelete: (id: number) => void;
};

const galleryWidth = 720;

export function ProjectScreens({ name, screens, loading, onBack, onCreate, onExport, onOpen, onShare, onDelete }: Props) {
    const [menu, setMenu] = useState<(MenuAnchor & { file: SavedScreen }) | null>(null);
    const openMenu = useCallback((file: SavedScreen, anchor: MenuAnchor) => setMenu({ file, ...anchor }), []);
    const [exporting, setExporting] = useState(false);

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
                    <View style={styles.titleRow}>
                        <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>{name}</Text>
                        <PressableScale
                            accessibilityRole="button"
                            onPress={onCreate}
                            style={styles.create}
                        >
                            <Ionicons name="add" size={18} color={colors.bg} />
                            <Text style={styles.createLabel}>New screen</Text>
                        </PressableScale>
                    </View>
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
    title: { flex: 1, minWidth: 0, color: colors.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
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
