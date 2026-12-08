import { type ComponentNode, type Rect, readScrollFlag } from '@/editor/componentNodeTypes';

export const pointInRect = (x: number, y: number, rect: Rect): boolean =>
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height;

export type FlowDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';

const SIBLING_EDGE_SIZE = 24;

// Reserve both flow edges for sibling drops while keeping the middle available for nesting.
const isSiblingEdge = (bounds: Rect, pageX: number, pageY: number, direction: FlowDirection) => {
    const horizontal = direction.startsWith('row');
    const offset = horizontal ? pageX - bounds.x : pageY - bounds.y;
    const size = horizontal ? bounds.width : bounds.height;
    const edgeSize = Math.min(SIBLING_EDGE_SIZE, size / 4);
    return offset < edgeSize || size - offset < edgeSize;
};

export const containerDirection = (container: ComponentNode): FlowDirection =>
    container.style.flexDirection ?? (readScrollFlag(container.style.horizontal) ? 'row' : 'column');

// Where the dragged node should sit among its siblings once the finger lets go:
// the number of other siblings whose centre lies before the finger along the layout direction.
// shortcut: compares one axis only, so wrapped rows are not handled; upgrade if flexWrap reordering is needed.
export const findDropIndex = (
    siblings: ComponentNode[],
    layoutBounds: Record<string, Rect>,
    movingId: string,
    pageX: number,
    pageY: number,
    direction: FlowDirection
): number => {
    const horizontal = direction.startsWith('row');
    const reversed = direction.endsWith('reverse');
    const pointer = horizontal ? pageX : pageY;

    let index = 0;
    for (const sibling of siblings) {
        const bounds = layoutBounds[sibling.id];
        if (sibling.id === movingId || !bounds) continue;
        const center = horizontal ? bounds.x + bounds.width / 2 : bounds.y + bounds.height / 2;
        if (reversed ? center > pointer : center < pointer) index += 1;
    }
    return index;
};

const LINE_THICKNESS = 3;

// The bar drawn where a dragged node would land: between the siblings on either side of toIndex.
// Siblings are the other nodes in their layout order, so toIndex counts into that list (as findDropIndex does).
export const insertionLine = (
    siblings: ComponentNode[],
    layoutBounds: Record<string, Rect>,
    movingId: string,
    toIndex: number,
    direction: FlowDirection
): Rect | null => {
    const horizontal = direction.startsWith('row');
    const others = siblings
        .filter((sibling) => sibling.id !== movingId && layoutBounds[sibling.id])
        .map((sibling) => layoutBounds[sibling.id]);
    if (others.length === 0) return null;

    const min = (rect: Rect) => (horizontal ? rect.x : rect.y);
    const max = (rect: Rect) => (horizontal ? rect.x + rect.width : rect.y + rect.height);
    const reversed = direction.endsWith('reverse');
    const start = reversed ? max : min;
    const end = reversed ? min : max;
    const prev = others[toIndex - 1];
    const next = others[toIndex];
    const at = prev && next ? (end(prev) + start(next)) / 2 : next ? start(next) : end(prev);
    const crossStart = Math.min(...others.map((rect) => (horizontal ? rect.y : rect.x)));
    const crossEnd = Math.max(...others.map((rect) => (horizontal ? rect.y + rect.height : rect.x + rect.width)));
    const half = LINE_THICKNESS / 2;

    return horizontal
        ? { x: at - half, y: crossStart, width: LINE_THICKNESS, height: crossEnd - crossStart }
        : { x: crossStart, y: at - half, width: crossEnd - crossStart, height: LINE_THICKNESS };
};

export const findViewTargetAtPoint = (
    nodes: ComponentNode[],
    layoutBounds: Record<string, Rect>,
    pageX: number,
    pageY: number,
    excludedIds: Set<string>,
    rootDirection: FlowDirection,
): string | null => {
    // We keep the "best" candidate instead of returning the first match because
    // several nested Views can overlap the same point.
    // Selection rule:
    // 1) prefer deeper nodes in the tree
    // 2) if depth ties, prefer the smaller area (usually the more specific container)
    let bestId: string | null = null;
    let bestDepth = -1;
    let bestArea = Number.POSITIVE_INFINITY;

    const walk = (list: ComponentNode[], depth: number, direction: FlowDirection) => {
        for (let i = list.length - 1; i >= 0; i -= 1) {
            const node = list[i];

            // Skip the dragged subtree entirely so we never suggest an impossible target.
            if (excludedIds.has(node.id)) continue;

            const bounds = layoutBounds[node.id];
            if ((node.type === 'View' || node.type === 'ScrollView') && bounds && pointInRect(pageX, pageY, bounds)) {
                if (list.length > 1 && isSiblingEdge(bounds, pageX, pageY, direction)) continue;
                const area = bounds.width * bounds.height;
                if (depth > bestDepth || (depth === bestDepth && area < bestArea)) {
                    bestId = node.id;
                    bestDepth = depth;
                    bestArea = area;
                }
            }

            if (node.children?.length) {
                walk(node.children, depth + 1, containerDirection(node));
            }
        }
    };

    walk(nodes, 0, rootDirection);
    return bestId;
};
