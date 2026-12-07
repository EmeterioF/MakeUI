import { create } from 'zustand';
import { findDropIndex, findViewTargetAtPoint, insertionLine, pointInRect, type FlowDirection } from '@/editor/componentNodeDropUtils';
import {
    appendChildToView,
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
import { CanvasConfig, CanvasState, ComponentNode, Rect, readScrollFlag } from '@/editor/componentNodeTypes';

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

// Where a drag at this point would put the node among its siblings. Null when the point is outside the node's container.
const reorderTargetAtPoint = (
    state: Pick<CanvasState, 'componentTree' | 'canvasConfig' | 'layoutBounds'>,
    id: string,
    pageX: number,
    pageY: number,
) => {
    const { componentTree, canvasConfig, layoutBounds } = state;
    const location = findParentAndIndex(componentTree, id);
    if (!location) return null;
    const { parentId, index, siblings } = location;

    let direction: FlowDirection = canvasConfig.style.flexDirection;
    if (parentId !== null) {
        const parent = findNode(componentTree, parentId);
        const bounds = layoutBounds[parentId];
        if (!parent || !bounds || !pointInRect(pageX, pageY, bounds)) return null;
        direction = parent.style.flexDirection ?? (readScrollFlag(parent.style.horizontal) ? 'row' : 'column');
    }

    const toIndex = findDropIndex(siblings, layoutBounds, id, pageX, pageY, direction);
    return { parentId, index, siblings, direction, toIndex };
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

        // Exclude the dragged node and everything under it.
        // Without this, a node could be dropped into itself or one of its children,
        // which would create a cycle in the tree.
        const excludedIds = collectDescendantIds(movingNode);

        // Hit-test the finger against the latest measured rectangles and choose
        // the deepest matching View so nested containers win over outer wrappers.
        const targetId = findViewTargetAtPoint(componentTree, layoutBounds, pageX, pageY, excludedIds);
        if (get().hoveredParentID !== targetId) {
            set({ hoveredParentID: targetId });
        }
        return targetId;
    },

    // During drag: show where the node would land among its siblings. Hidden while the finger is over another
    // container, because a drop there moves the node into that container instead.
    previewReorder: (id, pageX, pageY) => {
        const state = get();
        const target = reorderTargetAtPoint(state, id, pageX, pageY);
        const reorderPreview = target && target.toIndex !== target.index
            && (state.hoveredParentID === null || state.hoveredParentID === target.parentId)
            ? insertionLine(target.siblings, state.layoutBounds, id, target.toIndex, target.direction)
            : null;
        if (reorderPreview || state.reorderPreview) set({ reorderPreview });
    },

    // Clear drag/drop highlight state.
    clearDropTarget: () => {
        const { hoveredParentID, reorderPreview } = get();
        if (hoveredParentID !== null || reorderPreview !== null) set({ hoveredParentID: null, reorderPreview: null });
    },

    // Finalize drag-drop reparenting:
    // 1) validate move
    // 2) remove node from old location
    // 3) normalize style for new parent layout
    // 4) append into new parent
    dropNodeIntoParent: (id, parentId, _dx, _dy) => {
        const { componentTree } = get();

        // 1) Resolve both sides of the move from the current tree snapshot.
        const movingNode = findNode(componentTree, id);
        const parentNodeCandidate = findNode(componentTree, parentId);
        if (!movingNode || !parentNodeCandidate || (parentNodeCandidate.type !== 'View' && parentNodeCandidate.type !== 'ScrollView')) return false;

        //------------ FALLBACKS

        // 2) Extra safety: never allow a node to become a child of its own subtree.
        if (findNode([movingNode], parentId)) return false;

        // 3) No-op if the node is already inside this parent.
        const currentParent = findParentId(componentTree, id);
        if (currentParent === parentId) return false;

        //-------------TREE REPARENTING HAPPENS HERE

        // 4) Remove the node from its old branch first so we can reinsert it cleanly.
        const [treeWithoutNode, extractedNode, changed] = extractNodeById(componentTree, id);
        if (!changed || !extractedNode) return false;

        // 5) Re-read the target parent from the updated tree after extraction.
        const parentAfter = findNode(treeWithoutNode, parentId);
        if (!parentAfter || (parentAfter.type !== 'View' && parentAfter.type !== 'ScrollView')) return false;

        // 6) Normalize style defaults for the new container's layout rules. it is to ensure that view always is flex
        const parentLayoutMode = parentAfter.style.layoutMode ?? 'flex';
        const adjustedNode = addNodeToCanvas(extractedNode, parentLayoutMode);

        // 7) Append and commit the new tree in one store update.
        const [nextTree, appended] = appendChildToView(treeWithoutNode, parentId, adjustedNode);
        if (!appended) return false;

        set({
            componentTree: nextTree,
            hoveredParentID: null,
            reorderPreview: null,
        });
        return true;
    },

    // Drop inside the node's own container: change its order among its siblings.
    // Nested containers only react while the finger is still inside them, so a drag that ends elsewhere does nothing.
    reorderNodeAtPoint: (id, pageX, pageY) => {
        const { componentTree } = get();
        const target = reorderTargetAtPoint(get(), id, pageX, pageY);
        if (!target || target.toIndex === target.index) return false;

        const reordered = [...target.siblings];
        const [moved] = reordered.splice(target.index, 1);
        reordered.splice(target.toIndex, 0, moved);

        set({
            componentTree: target.parentId === null
                ? reordered
                : updateTreeById(componentTree, target.parentId, (parent) => ({ ...parent, children: reordered }))[0],
            hoveredParentID: null,
            reorderPreview: null,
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
}));
