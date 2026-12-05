import { readScrollFlag, type CanvasState, type ComponentNode, type ComponentStyle, type Rect } from '@/editor/componentNodeTypes';
import { findNode, findParentAndIndex } from '@/editor/componentNodeTreeUtils';

export type Dimension = 'width' | 'height';
export type SizeMode = 'fit' | 'fill' | 'preferred' | 'fixed';

export const flexMainAxis = (direction?: ComponentStyle['flexDirection']): Dimension => direction?.startsWith('row') ? 'width' : 'height';

export function childMainAxis(node: ComponentNode): Dimension {
    return flexMainAxis(node.style.flexDirection ?? (readScrollFlag(node.style.horizontal) ? 'row' : 'column'));
}

export function getFlexSizingContext(state: CanvasState, id: string) {
    const location = findParentAndIndex(state.componentTree, id);
    const parent = findNode(state.componentTree, location?.parentId ?? null);
    return {
        mainAxis: parent ? childMainAxis(parent) : flexMainAxis(state.canvasConfig.style.flexDirection),
        stretch: (parent ? parent.style.alignItems ?? 'stretch' : state.canvasConfig.style.alignItems) === 'stretch',
        alignSelf: location?.siblings[location.index].style.alignSelf,
    };
}

type FlexSizingContext = ReturnType<typeof getFlexSizingContext>;

export function getSizeMode(style: ComponentStyle, axis: Dimension, context: FlexSizingContext): SizeMode {
    if (axis === 'width' ? style.preferredWidth : style.preferredHeight) return 'preferred';
    if (axis === context.mainAxis) {
        if ((style.flexGrow ?? style.flex ?? 0) > 0) return 'fill';
        if (style.flexBasis !== undefined && style.flexBasis !== 'auto') return 'fixed';
    }
    if (style[axis] !== undefined && style[axis] !== 'auto') return 'fixed';
    const align = style.alignSelf === 'auto' ? undefined : style.alignSelf;
    return axis !== context.mainAxis && (align ? align === 'stretch' : context.stretch) ? 'fill' : 'fit';
}

export function sizeModeStyle(axis: Dimension, mode: SizeMode, context: FlexSizingContext, size?: number): ComponentStyle {
    const dimension = {
        [axis]: mode === 'fixed' || mode === 'preferred' ? Math.max(1, Math.round(size ?? 1)) : undefined,
        [axis === 'width' ? 'preferredWidth' : 'preferredHeight']: mode === 'preferred' ? true : undefined,
    };
    if (axis === context.mainAxis) {
        return { ...dimension, flex: undefined, flexGrow: mode === 'fill' ? 1 : 0,
            flexBasis: mode === 'fill' ? 0 : 'auto', flexShrink: mode === 'fill' ? 1 : 0 };
    }
    if (mode === 'fixed' || mode === 'preferred') return dimension;
    const { alignSelf, stretch } = context;
    const isStretched = alignSelf && alignSelf !== 'auto' ? alignSelf === 'stretch' : stretch;
    return { ...dimension, alignSelf: mode === 'fill' ? 'stretch' : isStretched ? 'flex-start' : alignSelf };
}

export function resolvePreferredSize(style: ComponentStyle, mainAxis: Dimension, available?: { width?: number; height?: number }): ComponentStyle {
    const { preferredWidth, preferredHeight, ...resolved } = style;
    const limit = (space: number | undefined, margin: number, maximum?: number | '100%') => {
        if (space === undefined) return '100%';
        const capacity = Math.max(0, space - margin);
        return typeof maximum === 'number' ? Math.min(capacity, maximum) : capacity;
    };
    const capped = (size: number | string | undefined, maximum?: number | '100%') =>
        typeof size === 'number' && typeof maximum === 'number' ? Math.min(size, maximum) : size;
    const preferredMain = mainAxis === 'width' ? preferredWidth : preferredHeight;
    return {
        ...resolved,
        ...(preferredWidth && {
            width: capped(style.width, style.maxWidth),
            maxWidth: limit(available?.width, (style.marginLeft ?? style.margin ?? 0) + (style.marginRight ?? style.margin ?? 0), style.maxWidth),
        }),
        ...(preferredHeight && {
            height: capped(style.height, style.maxHeight),
            maxHeight: limit(available?.height, (style.marginTop ?? style.margin ?? 0) + (style.marginBottom ?? style.margin ?? 0), style.maxHeight),
        }),
        ...(preferredMain && { flex: undefined, flexBasis: 'auto', flexGrow: 0, flexShrink: 1 }),
    };
}

export function innerFlexSpace(size: { width: number; height: number }, style: ComponentStyle) {
    const padding = style.padding ?? 0;
    return {
        width: Math.max(0, size.width - (style.paddingLeft ?? padding) - (style.paddingRight ?? padding)),
        height: Math.max(0, size.height - (style.paddingTop ?? padding) - (style.paddingBottom ?? padding)),
    };
}

export function resizeHandlePosition(node: Rect, canvas: Rect, touchSize: number) {
    const clamp = (value: number, size: number) => Math.max(0, Math.min(value, size - touchSize));
    return {
        left: clamp(node.x + node.width - canvas.x - touchSize, canvas.width),
        top: clamp(node.y + node.height - canvas.y - touchSize, canvas.height),
    };
}
