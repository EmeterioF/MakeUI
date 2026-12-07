import React, { memo, useContext, useEffect, useMemo, useState } from 'react';
import { GestureDetector } from 'react-native-gesture-handler';
import { Image, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type TextStyle, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { colors } from '@/constants/theme';
import { useColorPreviewStore, type ColorPreview } from '@/editor/colorPreviewStore';
import { useComponentNodeStore } from '@/editor/componentNodeStore';
import { getTextInputStyles, isChoiceInput, readScrollFlag, type ComponentNode } from '@/editor/componentNodeTypes';
import { FlexParentContext, GestureAncestorContext, ResizeTargetContext, useGestureAncestorRefs } from '@/renderer/gestureContext';
import { childMainAxis, innerFlexSpace, resolvePreferredSize } from '@/editor/flexSizing';
import { useResizeDraft } from '@/editor/resizeDraft';
import { getNodeStyle } from '@/renderer/nodeStyles';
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
    const parent = useContext(FlexParentContext);
    if (interactive) return <InteractiveNode node={node} />;
    const content = <NodeContent node={node} interactive={false} previewInputs={previewInputs} colorPreview={colorPreview} />;
    const resolved = { ...node, style: resolvePreferredSize(node.style, parent.mainAxis, parent) };
    return colorPreview && node.type !== 'TextInput'
        ? <PreviewBox node={resolved} preview={colorPreview}>{content}</PreviewBox>
        : <View style={getOuterStyle(resolved)}>{content}</View>;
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
    const parent = useContext(FlexParentContext);
    const { gesture, refs, animatedStyle, layoutRef, measure } = useGesture(node, resizeTarget === null);
    const ancestors = useGestureAncestorRefs();
    const childAncestors = useMemo(() => [...ancestors, ...refs], [ancestors, refs]);
    const draftSize = useResizeDraft((state) => isResizing && state.draft?.id === node.id ? state.draft.style : null);
    const colorPreview = useColorPreviewStore((state) => state.preview?.nodeId === node.id ? state.preview : null);
    const colorStyle = usePreviewColor(colorPreview, node.style);
    useEffect(() => {
        if (!isResizing) return;
        const frame = requestAnimationFrame(measure);
        return () => cancelAnimationFrame(frame);
    }, [isResizing, measure, parent]);
    // Drags and moves ask every node to measure again, since a moved or scrolled ancestor changes positions silently.
    const measureRequest = useComponentNodeStore((state) => state.measureRequest);
    useEffect(() => {
        const frame = requestAnimationFrame(measure);
        return () => cancelAnimationFrame(frame);
    }, [measureRequest, measure]);
    const resolved = resolvePreferredSize(draftSize ? { ...node.style, ...draftSize } : node.style, parent.mainAxis, parent);

    return (
        <GestureDetector gesture={gesture}>
            <Animated.View
                ref={layoutRef}
                collapsable={false}
                onLayout={measure}
                style={[getOuterStyle({ ...node, style: resolved }),
                    node.type !== 'TextInput' && colorStyle, animatedStyle]}
            >
                <GestureAncestorContext.Provider value={childAncestors}>
                    <NodeContent node={node} interactive previewInputs={false} colorPreview={colorPreview} />
                    {(selected || dropTarget) && (
                        <View pointerEvents="none" style={[styles.outline, dropTarget && styles.dropOutline]} />
                    )}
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
    const [containerSize, setContainerSize] = useState<{ width: number; height: number }>();
    const childLayout = useMemo(() => ({ mainAxis: childMainAxis(node), ...(containerSize && innerFlexSpace(containerSize, node.style)) }), [node, containerSize]);
    const measureContainer = ({ nativeEvent: { layout: { width, height } } }: LayoutChangeEvent) => {
        setContainerSize((previous) => previous?.width === width && previous.height === height ? previous : { width, height });
    };
    switch (node.type) {
        case 'View':
            return (
                <View style={s.viewChildren} onLayout={measureContainer}>
                    <FlexParentContext.Provider value={childLayout}>
                        {node.children?.map((child) => (
                            <ComponentRenderer key={child.id} node={child} interactive={interactive} previewInputs={previewInputs} />
                        ))}
                    </FlexParentContext.Provider>
                </View>
            );
        case 'ScrollView':
            return (
                <ScrollView
                    onLayout={measureContainer}
                    style={styles.scroll}
                    contentContainerStyle={s.scrollViewContent}
                    nestedScrollEnabled={readScrollFlag(node.style.nestedScrollEnabled)}
                    horizontal={readScrollFlag(node.style.horizontal)}
                    showsVerticalScrollIndicator={readScrollFlag(node.style.showsVerticalScrollIndicator)}
                    showsHorizontalScrollIndicator={readScrollFlag(node.style.showsHorizontalScrollIndicator)}
                    bounces={readScrollFlag(node.style.bounces)}
                >
                    <FlexParentContext.Provider value={childLayout}>
                        {node.children?.map((child) => (
                            <ComponentRenderer key={child.id} node={child} interactive={interactive} previewInputs={previewInputs} />
                        ))}
                    </FlexParentContext.Provider>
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
