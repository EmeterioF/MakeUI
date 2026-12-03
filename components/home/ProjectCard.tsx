import { memo, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { listScreensByProjectId, type ComponentFileListItem, type ProjectListItem } from '@/data/componentFileRepository';
import { PressableScale } from '@/components/common/PressableScale';
import { ScreenPreview } from '@/components/home/ScreenPreview';
import { formatDate } from '@/components/home/formatDate';
import { colors } from '@/constants/theme';

type Props = {
    project: ProjectListItem;
    onOpen: (id: number) => void;
    onDelete: (id: number, name: string) => void;
};

// Home grid tile: a live preview of the project's first screen, with its name and counts beneath.
export const ProjectCard = memo(function ProjectCard({ project, onOpen, onDelete }: Props) {
    const [cover, setCover] = useState<ComponentFileListItem | null | undefined>();
    const [menuOpen, setMenuOpen] = useState(false);
    const afterDismiss = useRef<(() => void) | null>(null);
    const hasScreens = project.screen_count > 0;
    const screenCount = `${project.screen_count} screen${project.screen_count === 1 ? '' : 's'}`;

    useEffect(() => {
        if (project.screen_count === 0) return;
        let active = true;
        void listScreensByProjectId(project.id)
            .then((screens) => { if (active) setCover(screens[0] ?? null); })
            .catch(() => { if (active) setCover(null); });
        return () => { active = false; };
    }, [project.id, project.updated_at, project.screen_count]);

    const confirmDelete = () => {
        setMenuOpen(false);
        afterDismiss.current = () => onDelete(project.id, project.name);
        // iOS can't show the confirmation until the menu's modal has finished dismissing; Android can.
        if (Platform.OS !== 'ios') {
            afterDismiss.current();
            afterDismiss.current = null;
        }
    };

    function renderCover() {
        if (!hasScreens) {
            return (
                <View style={styles.empty}>
                    <View style={styles.phoneOutline} />
                    <Text style={styles.emptyText}>No screens yet</Text>
                </View>
            );
        }
        if (cover) return <ScreenPreview fileId={cover.id} version={cover.updated_at} />;
        if (cover === null) {
            return (
                <View style={styles.empty}>
                    <Text style={styles.emptyText}>Preview unavailable</Text>
                </View>
            );
        }
        return null;
    }

    return (
        <View style={styles.card}>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Open ${project.name}`}
                onPress={() => onOpen(project.id)}
                scaleTo={0.98}
            >
                <View style={styles.cover}>{renderCover()}</View>
                <View style={styles.caption}>
                    <Text style={styles.name} numberOfLines={2}>{project.name}</Text>
                    <Text style={styles.meta} numberOfLines={2}>
                        {screenCount} · Updated {formatDate(project.updated_at)}
                    </Text>
                </View>
            </PressableScale>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Actions for ${project.name}`}
                onPress={() => setMenuOpen(true)}
                style={styles.menu}
            >
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
            </PressableScale>

            <Modal
                transparent
                visible={menuOpen}
                animationType="fade"
                onRequestClose={() => setMenuOpen(false)}
                onDismiss={() => {
                    const action = afterDismiss.current;
                    afterDismiss.current = null;
                    action?.();
                }}
            >
                <View style={styles.overlay}>
                    <Pressable
                        style={StyleSheet.absoluteFill}
                        accessibilityLabel="Dismiss project actions"
                        onPress={() => setMenuOpen(false)}
                    />
                    <Animated.View entering={SlideInDown.duration(260)} style={styles.sheet} accessibilityViewIsModal>
                        <View style={styles.sheetHeader}>
                            <Text accessibilityRole="header" numberOfLines={2} style={styles.sheetTitle}>{project.name}</Text>
                            <PressableScale
                                accessibilityRole="button"
                                accessibilityLabel="Close project actions"
                                onPress={() => setMenuOpen(false)}
                                style={styles.close}
                            >
                                <Ionicons name="close" size={24} color={colors.text} />
                            </PressableScale>
                        </View>
                        <Pressable accessibilityRole="button" style={styles.sheetAction} onPress={confirmDelete}>
                            <Text style={[styles.sheetActionText, styles.danger]}>Delete project</Text>
                        </Pressable>
                    </Animated.View>
                </View>
            </Modal>
        </View>
    );
});

const styles = StyleSheet.create({
    card: { position: 'relative', minWidth: 0 },
    cover: {
        width: '100%', aspectRatio: 9 / 16, borderRadius: 8,
        overflow: 'hidden', backgroundColor: colors.surface,
    },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
    phoneOutline: { width: 22, height: 36, borderRadius: 5, borderWidth: 2, borderColor: colors.text },
    emptyText: { color: colors.textSecondary, fontSize: 12 },
    caption: { minHeight: 66, justifyContent: 'center', paddingVertical: 8, paddingRight: 44, gap: 4 },
    name: { color: colors.text, fontSize: 14, fontWeight: '600' },
    meta: { color: colors.textSecondary, fontSize: 11 },
    menu: {
        position: 'absolute', bottom: 11, right: 0, width: 44, height: 44,
        alignItems: 'center', justifyContent: 'center',
    },
    overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.scrim },
    sheet: {
        width: '100%', maxWidth: 480, paddingHorizontal: 16, paddingBottom: 24,
        backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18,
    },
    sheetHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8,
    },
    sheetTitle: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '600' },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    sheetAction: {
        minHeight: 52, borderTopWidth: 1, borderColor: colors.border, justifyContent: 'center',
    },
    sheetActionText: { color: colors.text, fontSize: 15, fontWeight: '600' },
    danger: { color: colors.danger },
});
