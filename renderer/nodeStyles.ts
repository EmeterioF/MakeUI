import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { getButtonLayoutStyle, type ComponentNode } from '@/editor/componentNodeTypes';

const base = StyleSheet.create({
    buttonLabel: {
        color: '#fff',
        fontSize: 14,
        textAlign: 'center',
    },
    imageFill: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholder: {
        flex: 1,
        backgroundColor: '#E0E0E0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imagePlaceholderIcon: {
        fontSize: 24,
    },
});

export function getNodeStyle(node: ComponentNode) {
    const { color, fontSize, fontWeight, textAlign, resizeMode, layoutMode: _layoutMode,
        horizontal: _horizontal, showsVerticalScrollIndicator: _verticalIndicator,
        showsHorizontalScrollIndicator: _horizontalIndicator, bounces: _bounces,
        nestedScrollEnabled: _nestedScroll, ...boxStyle } = node.style;
    const {
        flexDirection, justifyContent, alignItems, flexWrap, gap, rowGap, columnGap,
        padding, paddingTop, paddingRight, paddingBottom, paddingLeft, ...viewBoxStyle
    } = boxStyle;
    const text: TextStyle = { color, fontSize, fontWeight, textAlign };
    const flexLayout: ViewStyle = {
        flexDirection, justifyContent, alignItems, flexWrap, gap, rowGap, columnGap,
        padding, paddingTop, paddingRight, paddingBottom, paddingLeft,
    };

    return {
        box: boxStyle as ViewStyle,
        view: viewBoxStyle as ViewStyle,
        viewChildren: { flexGrow: 1, ...flexLayout } as ViewStyle,
        // Grow to the viewport so flex children (a View inside a ScrollView) fill the scroll area.
        scrollViewContent: { ...flexLayout, flexGrow: 1 },
        text,
        button: { ...boxStyle, ...getButtonLayoutStyle(boxStyle) } as ViewStyle,
        buttonLabel: [base.buttonLabel, { ...text, color: color ?? base.buttonLabel.color,
            fontSize: fontSize ?? base.buttonLabel.fontSize, textAlign: textAlign ?? base.buttonLabel.textAlign }],
        image: boxStyle as ViewStyle,
        imageResizeMode: resizeMode,
        imageFill: base.imageFill,
        imagePlaceholder: base.imagePlaceholder,
        imagePlaceholderIcon: base.imagePlaceholderIcon,
    };
}
