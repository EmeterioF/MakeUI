import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getComponentFileById, type ComponentFileRecord } from '@/data/componentFileRepository';
import ComponentRenderer from '@/renderer/componentRenderer';
import { FlexParentContext } from '@/renderer/gestureContext';
import { flexMainAxis, innerFlexSpace } from '@/editor/flexSizing';
import { colors } from '@/constants/theme';

const PREVIEW_WIDTH = 360;
const PREVIEW_HEIGHT = 640;

type Props = {
    fileId: number;
    // Changes when the saved screen does, so the miniature reloads after an edit.
    version: string;
};

// Scaled, non-interactive miniature of a saved screen.
export function ScreenPreview({ fileId, version }: Props) {
    const [record, setRecord] = useState<ComponentFileRecord | null | undefined>();
    const [previewWidth, setPreviewWidth] = useState(0);
    const scale = previewWidth / PREVIEW_WIDTH;

    useEffect(() => {
        let active = true;
        void getComponentFileById(fileId)
            .then((result) => { if (active) setRecord(result); })
            .catch(() => { if (active) setRecord(null); });
        return () => { active = false; };
    }, [fileId, version]);

    return (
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
                    <FlexParentContext.Provider value={{ mainAxis: flexMainAxis(record.canvas_config.style.flexDirection),
                        ...innerFlexSpace({ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT }, record.canvas_config.style) }}>
                        {record.component_tree.map((node) => (
                            <ComponentRenderer key={node.id} node={node} interactive={false} />
                        ))}
                    </FlexParentContext.Provider>
                </View>
            )}
            {record !== undefined && !record?.component_tree.length && (
                <View style={styles.previewMessage}>
                    <Text style={styles.previewMessageText}>{record ? 'Blank screen' : 'Preview unavailable'}</Text>
                </View>
            )}
            <View style={styles.previewOutline} />
        </View>
    );
}

const styles = StyleSheet.create({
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
});
