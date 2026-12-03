import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ComponentFileListItem as SavedScreen } from '@/data/componentFileRepository';
import { PressableScale } from '@/components/common/PressableScale';
import type { MenuAnchor } from '@/components/home/ActionPopup';
import { ScreenPreview } from '@/components/home/ScreenPreview';
import { formatDate } from '@/components/home/formatDate';
import { colors } from '@/constants/theme';

type Props = {
    file: SavedScreen;
    onOpen: (id: number) => void;
    onMenu: (file: SavedScreen, anchor: MenuAnchor) => void;
};

export const ComponentFileListItem = memo(function ComponentFileListItem({ file, onOpen, onMenu }: Props) {
    const name = file.file_name.replace(/\.tsx$/i, '') || file.file_name;

    return (
        <View style={styles.card}>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Open ${name}`}
                onPress={() => onOpen(file.id)}
                scaleTo={0.98}
            >
                <ScreenPreview fileId={file.id} version={file.updated_at} />
                <View style={styles.caption}>
                    <Text style={styles.name} numberOfLines={2}>{name}</Text>
                    <Text style={styles.date} numberOfLines={1}>Updated {formatDate(file.updated_at)}</Text>
                </View>
            </PressableScale>
            <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Actions for ${name}`}
                onPress={(event) => onMenu(file, { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })}
                style={styles.menu}
            >
                <Text style={styles.menuIcon}>···</Text>
            </PressableScale>
        </View>
    );
});

const styles = StyleSheet.create({
    card: { position: 'relative', minWidth: 0 },
    caption: { minHeight: 66, justifyContent: 'center', paddingVertical: 8, paddingRight: 44, gap: 4 },
    name: { color: colors.text, fontSize: 14, fontWeight: '600' },
    date: { color: colors.textSecondary, fontSize: 11 },
    menu: {
        position: 'absolute', bottom: 11, right: 0, width: 44, height: 44,
        alignItems: 'center', justifyContent: 'center',
    },
    menuIcon: { color: colors.textSecondary, fontSize: 23, lineHeight: 24, fontWeight: '600' },
});
