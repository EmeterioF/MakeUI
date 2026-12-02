import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getComponentFileById, type ComponentFileListItem as SavedScreen, type ComponentFileRecord } from '@/data/componentFileRepository';
import ComponentRenderer from '@/renderer/componentRenderer';
import { colors } from '@/constants/theme';

type Props = {
    file: SavedScreen;
    onOpen: (id: number) => void;
    onMenu: (file: SavedScreen) => void;
};

const PREVIEW_WIDTH = 360;
const PREVIEW_HEIGHT = 640;

function formatDate(value: string) {
    const date = new Date(value.replace(' ', 'T'));
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const ComponentFileListItem = memo(function ComponentFileListItem({ file, onOpen, onMenu }: Props) {
    const [record, setRecord] = useState<ComponentFileRecord | null | undefined>();
    const [previewWidth, setPreviewWidth] = useState(0);
    const name = file.file_name.replace(/\.tsx$/i, '') || file.file_name;
    const scale = previewWidth / PREVIEW_WIDTH;

    useEffect(() => {
        let active = true;
        void getComponentFileById(file.id)
            .then((result) => { if (active) setRecord(result); })
            .catch(() => { if (active) setRecord(null); });
        return () => { active = false; };
    }, [file]);

    return (
        <View style={styles.card}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${name}`}
                onPress={() => onOpen(file.id)}
                style={({ pressed }) => pressed && styles.pressed}
            >
                <View
                    style={styles.preview}
                    onLayout={({ nativeEvent }) => setPreviewWidth(nativeEvent.layout.width)}
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    aria-hidden
                >
                    {scale > 0 && record && (
                        <View style={[
                            styles.canvas, record.canvas_config.style,
                            { width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, transform: [{ scale }] },
                        ]}>
                            {record.component_tree.map((node) => (
                                <ComponentRenderer key={node.id} node={node} interactive={false} />
                            ))}
                        </View>
                    )}
                    {record !== undefined && !record?.component_tree.length && (
                        <View style={styles.previewMessage}>
                            <Text style={styles.previewMessageText}>{record ? 'Blank screen' : 'Preview unavailable'}</Text>
                        </View>
                    )}
                    <View style={styles.previewOutline} />
                </View>
                <View style={styles.caption}>
                    <Text style={styles.name} numberOfLines={2}>{name}</Text>
                    <Text style={styles.date} numberOfLines={1}>Updated {formatDate(file.updated_at)}</Text>
                </View>
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Actions for ${name}`}
                onPress={() => onMenu(file)}
                style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
            >
                <Text style={styles.menuIcon}>···</Text>
            </Pressable>
        </View>
    );
});

const styles = StyleSheet.create({
    card: { position: 'relative', minWidth: 0 },
    pressed: { transform: [{ scale: 0.98 }] },
    preview: {
        width: '100%', aspectRatio: 9 / 16, backgroundColor: '#FFFFFF',
        borderRadius: 8, overflow: 'hidden',
    },
    previewOutline: {
        ...StyleSheet.absoluteFillObject, borderRadius: 8, borderWidth: 1, borderColor: colors.border,
    },
    canvas: { position: 'absolute', top: 0, left: 0, transformOrigin: 'top left' },
    previewMessage: {
        ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 8,
    },
    previewMessageText: { fontSize: 12, textAlign: 'center', color: colors.textSecondary },
    caption: { minHeight: 66, justifyContent: 'center', paddingVertical: 8, paddingRight: 44, gap: 4 },
    name: { color: colors.text, fontSize: 14, fontWeight: '600' },
    date: { color: colors.textSecondary, fontSize: 11 },
    menu: {
        position: 'absolute', bottom: 11, right: 0, width: 44, height: 44,
        alignItems: 'center', justifyContent: 'center',
    },
    menuIcon: { color: colors.textSecondary, fontSize: 23, lineHeight: 24, fontWeight: '600' },
});
