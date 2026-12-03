import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { listScreensByProjectId, type ComponentFileListItem, type ProjectListItem } from '@/data/componentFileRepository';
import { PressableScale } from '@/components/common/PressableScale';
import { ActionPopup, type MenuAnchor } from '@/components/home/ActionPopup';
import { ScreenPreview } from '@/components/home/ScreenPreview';
import { formatDate } from '@/components/home/formatDate';
import { colors } from '@/constants/theme';

type Props = {
    project: ProjectListItem;
    onOpen: (id: number) => void;
    onShare: (id: number) => void;
    onDelete: (id: number, name: string) => void;
};

// Home grid tile: a live preview of the project's first screen, with its name and counts beneath.
export const ProjectCard = memo(function ProjectCard({ project, onOpen, onShare, onDelete }: Props) {
    const [cover, setCover] = useState<ComponentFileListItem | null | undefined>();
    const [menu, setMenu] = useState<MenuAnchor | null>(null);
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
                onPress={(event) => setMenu({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })}
                style={styles.menu}
            >
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
            </PressableScale>

            <ActionPopup
                anchor={menu}
                name={project.name}
                shareDisabled={!hasScreens}
                onClose={() => setMenu(null)}
                onShare={() => onShare(project.id)}
                onDelete={() => onDelete(project.id, project.name)}
            />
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
});
