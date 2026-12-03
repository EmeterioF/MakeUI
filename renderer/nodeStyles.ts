import { StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { ComponentNode } from '@/editor/componentNodeStore';
import { colors } from '@/constants/theme';

const base = StyleSheet.create({
    selected: {
        borderWidth: 2,
        borderColor: colors.text,
        borderStyle: 'dashed',
        // White ring just inside the black dashes: stays visible on dark components.
        outlineColor: '#FFFFFF',
        outlineWidth: 2,
        outlineOffset: -2,
        outlineStyle: 'solid',
    },
    dropTarget: {
        borderWidth: 2,
        borderColor: colors.text,
        // borderStyle: 'dashed', used for figma like appearance of a parent
        backgroundColor: colors.selected,
    },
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

export const getNodeStyle = (
    node: ComponentNode,
    isSelected: boolean,
    isDropTarget: boolean
) => {
    const selection = isSelected ? base.selected : null;
    const dropTarget = isDropTarget ? base.dropTarget : null;
    const nodeStyle = node.style as unknown as ViewStyle & TextStyle;
    const { color, fontSize, fontWeight, textAlign, resizeMode, ...boxStyle } = node.style;
    const {
        flexDirection,
        justifyContent,
        alignItems,
        flexWrap,
        gap,
        rowGap,
        columnGap,
        padding,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
        ...viewBoxStyle
    } = node.style as ViewStyle;

    const flexLayout = {
        flexDirection,
        justifyContent,
        alignItems,
        flexWrap,
        gap,
        rowGap,
        columnGap,
        padding,
        paddingTop,
        paddingRight,
        paddingBottom,
        paddingLeft,
    } as ViewStyle;

    return {
        view: [viewBoxStyle, selection, dropTarget] as ViewStyle[],
        viewChildren: { flex: 1, ...flexLayout } as ViewStyle,
        scrollView: [viewBoxStyle, dropTarget] as ViewStyle[],
        scrollViewContent: flexLayout,
        text: [nodeStyle, selection] as TextStyle[],
        button: [{ justifyContent: 'center', alignItems: 'stretch' }, boxStyle, selection] as ViewStyle[],
        buttonLabel: [base.buttonLabel, {
            color: color ?? base.buttonLabel.color,
            fontSize: fontSize ?? base.buttonLabel.fontSize,
            fontWeight,
            textAlign: textAlign ?? base.buttonLabel.textAlign,
        }] as TextStyle[],
        image: [boxStyle, selection] as ViewStyle[],
        imageResizeMode: resizeMode,
        imageFill: base.imageFill,
        imagePlaceholder: base.imagePlaceholder,
        imagePlaceholderIcon: base.imagePlaceholderIcon,
    };
};
