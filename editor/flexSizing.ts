import { readScrollFlag, type CanvasState, type ComponentStyle } from '@/editor/componentNodeTypes';
import { findNode, findParentAndIndex } from '@/editor/componentNodeTreeUtils';

export type Dimension = 'width' | 'height';
export type SizeMode = 'fit' | 'fill' | 'fixed';

export function getFlexSizingContext(state: CanvasState, id: string) {
    const location = findParentAndIndex(state.componentTree, id);
    const parent = findNode(state.componentTree, location?.parentId ?? null);
    const direction = parent
        ? parent.style.flexDirection ?? (readScrollFlag(parent.style.horizontal) ? 'row' : 'column')
        : state.canvasConfig.style.flexDirection;
    return {
        mainAxis: direction.startsWith('row') ? 'width' as const : 'height' as const,
        stretch: (parent ? parent.style.alignItems ?? 'stretch' : state.canvasConfig.style.alignItems) === 'stretch',
        alignSelf: location?.siblings[location.index].style.alignSelf,
    };
}

type FlexSizingContext = ReturnType<typeof getFlexSizingContext>;

export function getSizeMode(style: ComponentStyle, axis: Dimension, context: FlexSizingContext): SizeMode {
    if (axis === context.mainAxis) {
        if ((style.flexGrow ?? style.flex ?? 0) > 0) return 'fill';
        if (style.flexBasis !== undefined && style.flexBasis !== 'auto') return 'fixed';
    }
    if (style[axis] !== undefined && style[axis] !== 'auto') return 'fixed';
    const align = style.alignSelf === 'auto' ? undefined : style.alignSelf;
    return axis !== context.mainAxis && (align ? align === 'stretch' : context.stretch) ? 'fill' : 'fit';
}

export function sizeModeStyle(axis: Dimension, mode: SizeMode, context: FlexSizingContext, size?: number): ComponentStyle {
    const dimension = { [axis]: mode === 'fixed' ? Math.max(1, Math.round(size ?? 1)) : undefined };
    if (axis === context.mainAxis) {
        return { ...dimension, flex: mode === 'fill' ? undefined : 0, flexGrow: mode === 'fill' ? 1 : undefined,
            flexBasis: mode === 'fill' ? 0 : undefined, flexShrink: mode === 'fill' ? 1 : undefined };
    }
    if (mode === 'fixed') return dimension;
    const { alignSelf, stretch } = context;
    const isStretched = alignSelf && alignSelf !== 'auto' ? alignSelf === 'stretch' : stretch;
    return { ...dimension, alignSelf: mode === 'fill' ? 'stretch' : isStretched ? 'flex-start' : alignSelf };
}
