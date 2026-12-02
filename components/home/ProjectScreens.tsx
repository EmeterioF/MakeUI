import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentFileListItem as SavedScreen } from '@/data/componentFileRepository';
import { colors } from '@/constants/theme';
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
    const [menu, setMenu] = useState<SavedScreen | null>(null);
    const [exporting, setExporting] = useState(false);
    const afterDismiss = useRef<(() => void) | null>(null);

    const exportProject = async () => {
        setExporting(true);
        try {
            await onExport();
        } finally {
            setExporting(false);
        }
    };

    const canExport = !loading && screens.length > 0 && !exporting;

    const chooseScreenAction = (action: (id: number) => void) => {
        if (!menu) return;
        const id = menu.id;
        setMenu(null);
        if (Platform.OS === 'ios') {
            // The system share sheet or alert needs the menu's modal to finish dismissing first.
            afterDismiss.current = () => action(id);
        } else {
            action(id);
        }
    };

    return (
        <View style={styles.surface}>
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <View style={styles.nav}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Back to projects"
                            onPress={onBack}
                            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
                        >
                            <Ionicons name="chevron-back" size={20} color={colors.text} />
                            <Text style={styles.navText}>Projects</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Export project"
                            disabled={!canExport}
                            onPress={exportProject}
                            style={({ pressed }) => [styles.navButton, (!canExport || pressed) && styles.pressed]}
                        >
                            {exporting ? <ActivityIndicator color={colors.text} /> : <Text style={styles.exportLabel}>Export</Text>}
                        </Pressable>
                    </View>
                    <View style={styles.titleRow}>
                        <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>{name}</Text>
                        <Pressable
                            accessibilityRole="button"
                            onPress={onCreate}
                            style={({ pressed }) => [styles.create, pressed && styles.pressed]}
                        >
                            <Ionicons name="add" size={18} color={colors.bg} />
                            <Text style={styles.createLabel}>New screen</Text>
                        </Pressable>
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
                        <ComponentFileListItem file={item} onOpen={onOpen} onMenu={setMenu} />
                    </View>
                )}
            />

            <Modal
                transparent
                visible={menu !== null}
                animationType="fade"
                onRequestClose={() => setMenu(null)}
                onDismiss={() => {
                    const action = afterDismiss.current;
                    afterDismiss.current = null;
                    action?.();
                }}
            >
                <View style={styles.overlay}>
                    <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Dismiss screen actions" onPress={() => setMenu(null)} />
                    <Animated.View entering={SlideInDown.duration(260)} style={styles.actionSheet} accessibilityViewIsModal>
                        <View style={styles.actionHeader}>
                            <Text accessibilityRole="header" style={styles.actionTitle} numberOfLines={2}>{menu?.file_name.replace(/\.tsx$/i, '')}</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Close screen actions"
                                onPress={() => setMenu(null)}
                                style={styles.close}
                            >
                                <Ionicons name="close" size={24} color={colors.text} />
                            </Pressable>
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            style={styles.menuAction}
                            onPress={() => chooseScreenAction((id) => { void onShare(id); })}
                        >
                            <Text style={styles.menuActionText}>Share code</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            style={styles.menuAction}
                            onPress={() => chooseScreenAction(onDelete)}
                        >
                            <Text style={[styles.menuActionText, styles.delete]}>Delete screen</Text>
                        </Pressable>
                    </Animated.View>
                </View>
            </Modal>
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
    pressed: { transform: [{ scale: 0.97 }] },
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
    overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.scrim },
    actionSheet: {
        width: '100%', maxWidth: 480, paddingHorizontal: 16, paddingBottom: 24,
        backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18,
    },
    actionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
    actionTitle: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '600' },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    menuAction: {
        minHeight: 52, borderTopWidth: 1, borderColor: colors.border,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    menuActionText: { color: colors.text, fontSize: 15, fontWeight: '600' },
    delete: { color: colors.danger },
});
