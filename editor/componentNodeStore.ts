import { create } from 'zustand';
import { findDropIndex, findViewTargetAtPoint, insertionLine, pointInRect, type FlowDirection } from '@/editor/componentNodeDropUtils';
import {
    collectDescendantIds,
    deleteTreeById,
    extractNodeById,
    findNode,
    findParentId,
    findParentAndIndex,
    addNodeToCanvas,
    updateTreeById,
    generateId
} from '@/editor/componentNodeTreeUtils';
import { CanvasConfig, CanvasState, ComponentNode, HistorySnapshot, Rect, readScrollFlag } from '@/editor/componentNodeTypes';

export type {
    CanvasConfig,
    CanvasState,
    ComponentNode,
    ComponentStyle,
    ComponentType,
    LayoutMode,
    Rect,
} from '@/editor/componentNodeTypes';
export { findNode } from '@/editor/componentNodeTreeUtils';


const DEFAULT_FILE_NAME = 'Untitled Screen.tsx';

// Creates fresh canvas defaults for a new or reset editor session.
const createDefaultCanvasConfig = (): CanvasConfig => ({
    layoutMode: 'flex',
    style: {
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'stretch',
        flexWrap: 'nowrap',
        backgroundColor: '#ffffff',
    },
});

function cloneSubtree(node: ComponentNode): ComponentNode {
    return {
        ...node,
        id: generateId(),
        style: { ...node.style },
        children: node.children?.map(cloneSubtree),
    };
}

type DropPlan = {
    // The View the node would end up in; null is the root canvas.
    parentId: string | null;
    // True when the node stays in its current container and only changes order.
    sameParent: boolean;
    // Current position among its siblings (only meaningful when sameParent).
    index: number;
    // Position among the target container's children.
    toIndex: number;
    // Children of the target container, in layout order.
    siblings: ComponentNode[];
    direction: FlowDirection;
};

const containerDirection = (container: ComponentNode | null, canvasDirection: FlowDirection): FlowDirection =>
    container
        ? container.style.flexDirection ?? (readScrollFlag(container.style.horizontal) ? 'row' : 'column')
        : canvasDirection;

// The View under the finger, except that the padding ring of the node's current parent counts as outside it.
// A lone View stretches over the whole canvas, so without this there is no area left that means "sibling".
// shortcut: padding 0 leaves no outside zone, so an unpadded parent still cannot be left by dragging.
const resolveDropTarget = (
    tree: ComponentNode[],
    layoutBounds: Record<string, Rect>,
    pageX: number,
    pageY: number,
    moving: ComponentNode,
    currentParentId: string | null,
): string | null => {
    const targetId = findViewTargetAtPoint(tree, layoutBounds, pageX, pageY, collectDescendantIds(moving));
    if (currentParentId === null || targetId !== currentParentId) return targetId;
    const parent = findNode(tree, currentParentId);
    const bounds = layoutBounds[currentParentId];
    if (!parent || !bounds) return targetId;

    const { padding = 0, paddingLeft = padding, paddingRight = padding, paddingTop = padding, paddingBottom = padding } = parent.style;
    const insideContent = pageX >= bounds.x + paddingLeft && pageX <= bounds.x + bounds.width - paddingRight
        && pageY >= bounds.y + paddingTop && pageY <= bounds.y + bounds.height - paddingBottom;
    return insideContent ? targetId : findParentId(tree, currentParentId);
};

// One rule for every drop: the deepest View under the finger (or the root canvas when none), inside the canvas.
// The finger is compared against absolute window positions, the same space as the measured layoutBounds.
const dropPlanAtPoint = (
    state: Pick<CanvasState, 'componentTree' | 'canvasConfig' | 'layoutBounds' | 'canvasBounds'>,
    id: string,
    pageX: number,
    pageY: number,
): DropPlan | null => {
    const { componentTree, canvasConfig, layoutBounds, canvasBounds } = state;
    if (!canvasBounds || !pointInRect(pageX, pageY, canvasBounds)) return null;
    const moving = findNode(componentTree, id);
    if (!moving) return null;

    const currentParentId = findParentId(componentTree, id);
    const targetId = resolveDropTarget(componentTree, layoutBounds, pageX, pageY, moving, currentParentId);

    if (targetId === currentParentId) {
        const location = findParentAndIndex(componentTree, id);
        if (!location) return null;
        const direction = containerDirection(currentParentId === null ? null : findNode(componentTree, currentParentId), canvasConfig.style.flexDirection);
        const toIndex = findDropIndex(location.siblings, layoutBounds, id, pageX, pageY, direction);
        return { parentId: currentParentId, sameParent: true, index: location.index, toIndex, siblings: location.siblings, direction };
    }

    const container = targetId === null ? null : findNode(componentTree, targetId);
    const siblings = container ? container.children ?? [] : componentTree;
    const direction = containerDirection(container, canvasConfig.style.flexDirection);
    return { parentId: targetId, sameParent: false, index: -1, toIndex: findDropIndex(siblings, layoutBounds, id, pageX, pageY, direction), siblings, direction };
};

export const useComponentNodeStore = create<CanvasState>((set, get) => ({
    // === Active file state ===
    // The editor can point at either a saved database row or a new unsaved file.
    fileSession: 0,
    currentFileId: null,
    currentFileName: DEFAULT_FILE_NAME,
    currentProjectId: null,
    // === Core editor state ===
    // The live tree that represents what user is building in the editor.
    componentTree: [],
    // Currently selected node id (for edit panel / focus).
    selectedID: null,
    // Temporary "drop preview" highlight while dragging over a valid parent.
    hoveredParentID: null,
    reorderPreview: null,
    past: [],
    future: [],
    // On-screen rectangle of the editing canvas. Drops outside it do nothing.
    canvasBounds: null,
    // Bumped to ask every node to measure itself again (nodes only re-measure on their own layout events).
    measureRequest: 0,
    // Measured screen rectangles per node, used to detect drag/drop targets.
    layoutBounds: {},
    // Canvas (root container) layout config.
    canvasConfig: createDefaultCanvasConfig(),

    // Keep the filename editable from the editor header.
    setCurrentFileName: (fileName) => {
        set({ currentFileName: fileName });
    },

    setCurrentProjectId: (projectId: number | null) => {
        set({ currentProjectId: projectId });
    },

    // Start with a clean canvas and no active database id.
    startNewFile: (projectId, fileName = DEFAULT_FILE_NAME) => {
        set((state) => ({
            fileSession: state.fileSession + 1,
            currentFileId: null,
            currentFileName: fileName,
            currentProjectId: projectId ?? null,
            componentTree: [],
            selectedID: null,
            hoveredParentID: null,
            layoutBounds: {},
            canvasConfig: createDefaultCanvasConfig(),
        }));
    },

    // Hydrate an existing saved file back into the editable editor state.
    loadFile: ({ id, projectId = null, fileName, componentTree, canvasConfig }) => {
        set((state) => ({
            fileSession: state.fileSession + 1,
            currentFileId: id,
            currentProjectId: projectId,
            currentFileName: fileName,
            componentTree,
            canvasConfig,
            selectedID: null,
            hoveredParentID: null,
            layoutBounds: {},
        }));
    },

    // After a save, attach the generated database id to this editor session.
    markFileSaved: (id, fileName) => {
        set({ currentFileId: id, currentFileName: fileName });
    },

    // Select a node by id. Empty/invalid ids are normalized to null.
    selectNode: (id) => {
        set({ selectedID: id && id.length > 0 ? id : null });
    },

    // Move selection to the parent of a node.
    // Useful when user taps selected node again and wants to "go up" one level.
    selectParentNode: (id) => {
        set({ selectedID: findParentId(get().componentTree, id) });
    },

    // Add a new node to the root canvas.
    // Nested insertion is handled separately by drag-drop reparenting.
    addNode: (node) => {
        const { componentTree, canvasConfig } = get();
        const baseNode: ComponentNode = { ...node, id: generateId() };
        const newNode = addNodeToCanvas(baseNode, canvasConfig.layoutMode);
        set({ componentTree: [...componentTree, newNode], selectedID: null });
    },

    duplicateNode: (id) => {
        set((state) => {
            const location = findParentAndIndex(state.componentTree, id);
            if (!location) return state;
            const { parentId, index, siblings } = location;
            const duplicate = cloneSubtree(siblings[index]);
            const nextSiblings = [...siblings.slice(0, index + 1), duplicate, ...siblings.slice(index + 1)];
            const componentTree = parentId === null
                ? nextSiblings
                : updateTreeById(state.componentTree, parentId, (parent) => ({
                    ...parent,
                    children: nextSiblings,
                }))[0];

            return { componentTree, selectedID: duplicate.id };
        });
    },

    moveNodeBy: (id, offset) => {
        set((state) => {
            const location = findParentAndIndex(state.componentTree, id);
            if (!location) return state;
            const { parentId, index, siblings } = location;
            const destination = index + offset;
            if (destination < 0 || destination >= siblings.length) return state;

            const reordered = [...siblings];
            [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
            return { componentTree: parentId === null
                ? reordered
                : updateTreeById(state.componentTree, parentId, (parent) => ({ ...parent, children: reordered }))[0] };
        });
    },

    moveNodeOutOfParent: (id) => {
        set((state) => {
            const parentId = findParentId(state.componentTree, id);
            if (parentId === null) return state;
            const [withoutNode, moved] = extractNodeById(state.componentTree, id);
            if (!moved) return state;
            const parent = findParentAndIndex(withoutNode, parentId);
            if (!parent) return state;

            const insertAt = parent.index + 1;
            const siblings = [...parent.siblings.slice(0, insertAt), moved, ...parent.siblings.slice(insertAt)];
            return {
                componentTree: parent.parentId === null ? siblings : updateTreeById(withoutNode, parent.parentId,
                    (container) => ({ ...container, children: siblings }))[0],
                hoveredParentID: null,
            };
        });
    },

    // Delete node by id (including its subtree), then clear selection if deleted node was selected.
    deleteNode: (id) => {
        // Step 1) Guard invalid calls.
        if (!id) return;
        set((state) => {
            // Step 2) Remove target node recursively from tree.
            const [nextTree] = deleteTreeById(state.componentTree, id);
            return {
                // Step 3) Commit next tree.
                componentTree: nextTree,
                // Step 4) If deleted node was selected, clear selection.
                selectedID: state.selectedID === id ? null : state.selectedID,
            };
        });
    },

    // Edit one node by id.
    editNode: (id, updates) => {
        set((state) => {
            // Step 1) Traverse tree and update only the target node.
            const [nextTree, changed] = updateTreeById(state.componentTree, id, (node) => {
                // Step 2)  after finding the node by id, update that node and return the updated component Tree
                const nextStyle = updates.style ? { ...node.style, ...updates.style } : node.style;
                return {
                    // Step 3) Merge root-level fields (content, x, y, etc.)
                    ...node,
                    ...updates,
                    // Step 4) Write merged style explicitly to avoid accidental style replacement.
                    style: nextStyle,
                };
            });

            // Step 5) If no node matched id, keep previous state reference (no rerender noise).
            if (!changed) return state;
            // Step 6) Commit updated tree only.
            return { componentTree: nextTree };
        });
    },

    // Persist measured layout bounds for hit-testing (drag target detection).
    // We round values and skip state update if nothing changed to avoid extra re-renders.
    updateNodeLayout: (id, rect) => {
        set((state) => {
            const prev = state.layoutBounds[id];
            const nextRect: Rect = {
                x: Math.round(rect.x),
                y: Math.round(rect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
            };
            if (
                prev &&
                prev.x === nextRect.x &&
                prev.y === nextRect.y &&
                prev.width === nextRect.width &&
                prev.height === nextRect.height
            ) {
                return state;
            }
            return {
                layoutBounds: {
                    ...state.layoutBounds,
                    [id]: nextRect,
                },
            };
        });
    },

    // During drag: find best View target under pointer and highlight it.
    // We exclude the moving node and its descendants to prevent invalid self-nesting.
    previewDropTarget: (id, pageX, pageY) => {
        const { componentTree, layoutBounds } = get();
        const movingNode = findNode(componentTree, id);
        if (!movingNode) return null;

        // Hit-test the finger against the latest measured rectangles and choose
        // the deepest matching View so nested containers win over outer wrappers.
        const targetId = resolveDropTarget(componentTree, layoutBounds, pageX, pageY, movingNode, findParentId(componentTree, id));
        if (get().hoveredParentID !== targetId) {
            set({ hoveredParentID: targetId });
        }
        return targetId;
    },

    // During drag: show where the node would land among its siblings. Hidden while the finger is over another
    // container, because a drop there moves the node into that container instead.
    previewReorder: (id, pageX, pageY) => {
        const state = get();
        const plan = dropPlanAtPoint(state, id, pageX, pageY);
        const reorderPreview = plan && (!plan.sameParent || plan.toIndex !== plan.index)
            ? insertionLine(plan.siblings, state.layoutBounds, id, plan.toIndex, plan.direction)
            : null;
        if (reorderPreview || state.reorderPreview) set({ reorderPreview });
    },

    setCanvasBounds: (rect) => {
        const prev = get().canvasBounds;
        if (!prev || prev.x !== rect.x || prev.y !== rect.y || prev.width !== rect.width || prev.height !== rect.height) {
            set({ canvasBounds: rect });
        }
    },

    requestMeasure: () => set((state) => ({ measureRequest: state.measureRequest + 1 })),

    // Clear drag/drop highlight state.
    clearDropTarget: () => {
        const { hoveredParentID, reorderPreview } = get();
        if (hoveredParentID !== null || reorderPreview !== null) set({ hoveredParentID: null, reorderPreview: null });
    },

    // Drop at the finger's position (see dropPlanAtPoint). A move into another View is inserted at the release slot;
    // a drop inside the current container only changes order. Nothing happens over the toolbar or outside the canvas.
    moveNodeToPoint: (id, pageX, pageY) => {
        const state = get();
        const plan = dropPlanAtPoint(state, id, pageX, pageY);
        if (!plan) return false;

        if (plan.sameParent) {
            if (plan.toIndex === plan.index) return false;
            const reordered = [...plan.siblings];
            const [moved] = reordered.splice(plan.index, 1);
            reordered.splice(plan.toIndex, 0, moved);
            set({
                componentTree: plan.parentId === null
                    ? reordered
                    : updateTreeById(state.componentTree, plan.parentId, (parent) => ({ ...parent, children: reordered }))[0],
                hoveredParentID: null,
                reorderPreview: null,
                measureRequest: state.measureRequest + 1,
            });
            return true;
        }

        // Take the node out first, then insert it into the target's children as they are without it.
        const [withoutNode, extracted] = extractNodeById(state.componentTree, id);
        if (!extracted) return false;
        const target = plan.parentId === null ? null : findNode(withoutNode, plan.parentId);
        if (plan.parentId !== null && (!target || (target.type !== 'View' && target.type !== 'ScrollView'))) return false;

        const adjusted = addNodeToCanvas(extracted, target?.style.layoutMode ?? 'flex');
        const children = target ? target.children ?? [] : withoutNode;
        const at = Math.min(plan.toIndex, children.length);
        const nextChildren = [...children.slice(0, at), adjusted, ...children.slice(at)];
        set({
            componentTree: plan.parentId === null
                ? nextChildren
                : updateTreeById(withoutNode, plan.parentId, (parent) => ({ ...parent, children: nextChildren }))[0],
            hoveredParentID: null,
            reorderPreview: null,
            measureRequest: state.measureRequest + 1,
        });
        return true;
    },

    // Update canvas settings.
    // Note: layoutMode is intentionally pinned to 'flex' in current editor version.
    updateCanvasConfig: (updates) => {
        set((state) => ({
            canvasConfig: {
                ...state.canvasConfig,
                ...updates,
                layoutMode: 'flex',
                style: {
                    ...state.canvasConfig.style,
                    ...(updates.style ?? {}),
                },
            },
        }));
    },

    replaceTree: (newTree: ComponentNode[]) => {
        set({ componentTree: newTree, selectedID: null });
    },

    undo: () => {
        const state = get();
        const step = state.past[state.past.length - 1];
        if (!step) return;
        lastChangeAt = 0;
        applyingHistory = true;
        try {
            set({
                ...restoreSnapshot(step, state),
                past: state.past.slice(0, -1),
                future: [snapshotOf(state), ...state.future],
            });
        } finally {
            applyingHistory = false;
        }
    },

    redo: () => {
        const state = get();
        const step = state.future[0];
        if (!step) return;
        lastChangeAt = 0;
        applyingHistory = true;
        try {
            set({
                ...restoreSnapshot(step, state),
                past: [...state.past, snapshotOf(state)],
                future: state.future.slice(1),
            });
        } finally {
            applyingHistory = false;
        }
    },
}));

const HISTORY_LIMIT = 50;
// Changes closer together than this count as one step, so typing a word or nudging a value is one undo.
const MERGE_WINDOW_MS = 600;
let lastChangeAt = 0;
// Set while undo/redo applies a snapshot, so the subscriber below does not record it as a new edit.
let applyingHistory = false;
let previous = useComponentNodeStore.getState();

const snapshotOf = (state: Pick<CanvasState, 'componentTree' | 'canvasConfig'>): HistorySnapshot => ({
    componentTree: state.componentTree,
    canvasConfig: state.canvasConfig,
});

// Puts a snapshot back and drops whatever no longer exists in it (selection, drop highlights).
function restoreSnapshot(step: HistorySnapshot, state: CanvasState): Partial<CanvasState> {
    return {
        componentTree: step.componentTree,
        canvasConfig: step.canvasConfig,
        selectedID: state.selectedID && findNode(step.componentTree, state.selectedID) ? state.selectedID : null,
        hoveredParentID: null,
        reorderPreview: null,
        measureRequest: state.measureRequest + 1,
    };
}

// Every change to the tree or canvas settings is one history step, so no edit path has to opt in.
// A new screen (fileSession changes) starts with an empty history.
useComponentNodeStore.subscribe((state) => {
    const before = previous;
    previous = state;
    if (applyingHistory) return;
    if (state.componentTree === before.componentTree && state.canvasConfig === before.canvasConfig) return;

    const now = Date.now();
    if (state.fileSession !== before.fileSession) {
        lastChangeAt = now;
        useComponentNodeStore.setState({ past: [], future: [] });
        return;
    }

    const merge = now - lastChangeAt < MERGE_WINDOW_MS;
    lastChangeAt = now;
    if (merge) return;
    useComponentNodeStore.setState({
        past: [...useComponentNodeStore.getState().past, snapshotOf(before)].slice(-HISTORY_LIMIT),
        future: [],
    });
});
