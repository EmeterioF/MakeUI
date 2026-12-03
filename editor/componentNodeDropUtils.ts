import { ComponentNode, Rect } from '@/editor/componentNodeTypes';

export const pointInRect = (x: number, y: number, rect: Rect): boolean =>
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height;

export type FlowDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';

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

export const findViewTargetAtPoint = (
    nodes: ComponentNode[],
    layoutBounds: Record<string, Rect>,
    pageX: number,
    pageY: number,
    excludedIds: Set<string>
): string | null => {
    // We keep the "best" candidate instead of returning the first match because
    // several nested Views can overlap the same point.
    // Selection rule:
    // 1) prefer deeper nodes in the tree
    // 2) if depth ties, prefer the smaller area (usually the more specific container)
    let bestId: string | null = null;
    let bestDepth = -1;
    let bestArea = Number.POSITIVE_INFINITY;

    const walk = (list: ComponentNode[], depth: number) => {
        for (let i = list.length - 1; i >= 0; i -= 1) {
            const node = list[i];

            // Skip the dragged subtree entirely so we never suggest an impossible target.
            if (excludedIds.has(node.id)) continue;

            const bounds = layoutBounds[node.id];
            if ((node.type === 'View' || node.type === 'ScrollView') && bounds && pointInRect(pageX, pageY, bounds)) {
                const area = bounds.width * bounds.height;
                if (depth > bestDepth || (depth === bestDepth && area < bestArea)) {
                    bestId = node.id;
                    bestDepth = depth;
                    bestArea = area;
                }
            }

            if (node.children?.length) {
                walk(node.children, depth + 1);
            }
        }
    };

    walk(nodes, 0);
    return bestId;
};
