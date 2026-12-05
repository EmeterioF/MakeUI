import React, { memo, useContext, useEffect, useMemo, useState } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';
import { Image, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { colors } from '@/constants/theme';
import { useColorPreviewStore, type ColorPreview } from '@/editor/colorPreviewStore';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { getTextInputStyles, isChoiceInput, readScrollFlag, type ComponentNode, type ComponentStyle } from '@/editor/componentNodeTypes';
import { GestureAncestorContext, ResizeTargetContext, useGestureAncestorRefs } from '@/renderer/gestureContext';
import { getNodeStyle } from '@/renderer/nodeStyles';
import { ResizeHandle } from '@/renderer/ResizeHandle';
import { TextInputNode } from '@/renderer/TextInputNode';
import { ChoiceInputNode } from '@/renderer/ChoiceInputNode';
import { useGesture } from '@/renderer/useGesture';
import { usePreviewColor } from '@/renderer/usePreviewColor';

type Props = {
    node: ComponentNode;
    interactive?: boolean;
    previewInputs?: boolean;
    colorPreview?: ColorPreview | null;
};

function ComponentRendererBase({ node, interactive = true, previewInputs = false, colorPreview = null }: Props) {
    if (interactive) return <InteractiveNode node={node} />;
    const content = <NodeContent node={node} interactive={false} previewInputs={previewInputs} colorPreview={colorPreview} />;
    return colorPreview && node.type !== 'TextInput'
        ? <PreviewBox node={node} preview={colorPreview}>{content}</PreviewBox>
        : <View style={getOuterStyle(node)}>{content}</View>;
}

const ComponentRenderer = memo(ComponentRendererBase);
export default ComponentRenderer;

function PreviewBox({ node, preview, children }: { node: ComponentNode; preview: ColorPreview; children: React.ReactNode }) {
    const colorStyle = usePreviewColor(preview, node.style);
    return <Animated.View style={[getOuterStyle(node), colorStyle]}>{children}</Animated.View>;
}

function InteractiveNode({ node }: { node: ComponentNode }) {
    const selected = useComponentNodeStore((state) => state.selectedID === node.id);
    const dropTarget = useComponentNodeStore((state) => state.hoveredParentID === node.id);
    const resizeTarget = useContext(ResizeTargetContext);
    const isResizing = resizeTarget === node.id;
    const { gesture, refs, animatedStyle, layoutRef, reportLayout, dimensions } = useGesture(node, resizeTarget === null);
    const ancestors = useGestureAncestorRefs();
    const childAncestors = useMemo(() => [...ancestors, ...refs], [ancestors, refs]);
    const [draftSize, setDraftSize] = useState<ComponentStyle | null>(null);
    const colorPreview = useColorPreviewStore((state) => state.preview?.nodeId === node.id ? state.preview : null);
    const colorStyle = usePreviewColor(colorPreview, node.style);
    useEffect(() => {
        if (!isResizing) setDraftSize(null);
    }, [isResizing]);

    return (
        <GestureDetector gesture={gesture}>
            <Animated.View
                ref={layoutRef}
                collapsable={false}
                onLayout={reportLayout}
                style={[getOuterStyle(isResizing && draftSize ? { ...node, style: { ...node.style, ...draftSize } } : node),
                    node.type !== 'TextInput' && colorStyle, animatedStyle]}
            >
                <GestureAncestorContext.Provider value={childAncestors}>
                    <NodeContent node={node} interactive previewInputs={false} colorPreview={colorPreview} />
                    {(selected || dropTarget) && (
                        <View pointerEvents="none" style={[styles.outline, dropTarget && styles.dropOutline]} />
                    )}
                    {isResizing && <ResizeHandle id={node.id} dimensions={dimensions} onResize={setDraftSize} />}
                </GestureAncestorContext.Provider>
            </Animated.View>
        </GestureDetector>
    );
}

function getOuterStyle(node: ComponentNode) {
    const s = getNodeStyle(node);
    switch (node.type) {
        case 'View':
        case 'ScrollView':
            return s.view;
        case 'Image':
            return s.image;
        case 'Button':
            return s.button;
        case 'Text':
            return s.box;
        case 'TextInput':
            return getTextInputStyles(node.style).box as ViewStyle;
    }
}

function NodeContent({ node, interactive, previewInputs, colorPreview }: Required<Props>) {
    const s = getNodeStyle(node);
    switch (node.type) {
        case 'View':
            return (
                <View style={s.viewChildren}>
                    {node.children?.map((child) => (
                        <ComponentRenderer key={child.id} node={child} interactive={interactive} previewInputs={previewInputs} />
                    ))}
                </View>
            );
        case 'ScrollView':
            return (
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={s.scrollViewContent}
                    nestedScrollEnabled={readScrollFlag(node.style.nestedScrollEnabled)}
                    horizontal={readScrollFlag(node.style.horizontal)}
                    showsVerticalScrollIndicator={readScrollFlag(node.style.showsVerticalScrollIndicator)}
                    showsHorizontalScrollIndicator={readScrollFlag(node.style.showsHorizontalScrollIndicator)}
                    bounces={readScrollFlag(node.style.bounces)}
                >
                    {node.children?.map((child) => (
                        <ComponentRenderer key={child.id} node={child} interactive={interactive} previewInputs={previewInputs} />
                    ))}
                </ScrollView>
            );
        case 'Text':
            return <NodeLabel style={s.text} preview={colorPreview}>{node.content}</NodeLabel>;
        case 'Button':
            return <NodeLabel style={StyleSheet.flatten(s.buttonLabel) as TextStyle} preview={colorPreview}>{node.content}</NodeLabel>;
        case 'Image':
            return node.content ? (
                <Image source={{ uri: node.content }} style={s.imageFill} resizeMode={s.imageResizeMode} />
            ) : (
                <View style={s.imagePlaceholder}>
                    <Text style={s.imagePlaceholderIcon}>IMG</Text>
                </View>
            );
        case 'TextInput':
            if (isChoiceInput(node.inputKind)) return <ChoiceInputNode key={node.inputKind} node={node} editable={previewInputs} preview={colorPreview} />;
            return <TextInputNode node={node} editable={previewInputs} preview={colorPreview} />;
    }
}

function NodeLabel({ style, preview, children }: { style: TextStyle; preview: ColorPreview | null; children?: string }) {
    const colorStyle = usePreviewColor(preview, { color: typeof style.color === 'string' ? style.color : undefined }, 'text');
    return <Animated.Text style={[style, colorStyle]}>{children}</Animated.Text>;
}

const styles = StyleSheet.create({
    outline: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: colors.text,
        outlineColor: '#FFFFFF',
        outlineWidth: 1,
    },
    dropOutline: {
        borderStyle: 'solid',
        backgroundColor: 'rgba(130, 150, 255, 0.14)',
    },
    scroll: { flexGrow: 1, flexShrink: 1 },
});
