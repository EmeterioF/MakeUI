import { beforeEach, describe, expect, it } from 'vitest'
import type { ComponentNode } from '@/editor/componentNodeTypes'
import { useComponentNodeStore } from '@/editor/componentNodeStore'
import { getFlexSizingContext, getSizeMode, resizeHandlePosition, resolvePreferredSize, sizeModeStyle } from '@/editor/flexSizing'

const store = useComponentNodeStore

const initial = store.getState()

const view = (id: string, children: ComponentNode[] = []): ComponentNode => ({
  id,
  type: 'View',
  x: 0,
  y: 0,
  style: {},
  children,
})

const text = (id: string): ComponentNode => ({
  id,
  type: 'Text',
  x: 0,
  y: 0,
  style: {},
  content: 'Text',
})

beforeEach(() => {
  store.setState(initial, true)
})

describe('canvas lifecycle', () => {
  it('starts with an empty tree and default canvas config', () => {
    expect(store.getState().componentTree).toEqual([])
    expect(store.getState().canvasConfig.layoutMode).toBe('flex')
    expect(store.getState().currentFileId).toBeNull()
  })

  it('loadFile hydrates a saved file and clears selection', () => {
    store.getState().selectNode('a')
    store.getState().loadFile({
      id: 7,
      projectId: 42,
      fileName: 'Home.tsx',
      componentTree: [view('a')],
      canvasConfig: {
        layoutMode: 'flex',
        style: {
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
          backgroundColor: '#000',
        },
      },
    })
    const state = store.getState()
    expect(state.currentFileId).toBe(7)
    expect(state.currentProjectId).toBe(42)
    expect(state.currentFileName).toBe('Home.tsx')
    expect(state.selectedID).toBeNull()
    expect(state.componentTree).toHaveLength(1)
  })

  it('startNewFile resets the editor but keeps the project id', () => {
    store.getState().loadFile({
      id: 3,
      fileName: 'X.tsx',
      componentTree: [view('a')],
      canvasConfig: initial.canvasConfig,
    })
    store.getState().startNewFile(42)
    const state = store.getState()
    expect(state.componentTree).toEqual([])
    expect(state.currentFileId).toBeNull()
    expect(state.currentProjectId).toBe(42)
  })
})

describe('addNode', () => {
  it('assigns an id and appends the node without opening its properties', () => {
    store.setState({ componentTree: [text('existing')], selectedID: 'existing' })
    store.getState().addNode({ type: 'View', x: 0, y: 0, style: {}, children: [] })
    const state = store.getState()
    expect(state.componentTree).toHaveLength(2)
    expect(state.componentTree[1].id).toMatch(/^[a-z0-9]{7}$/)
    expect(state.selectedID).toBeNull()
  })

  it('applies container defaults for View nodes', () => {
    store.getState().addNode({ type: 'View', x: 0, y: 0, style: {}, children: [] })
    expect(store.getState().componentTree[0].style.flex).toBe(1)
  })

  it('does not share a style reference with the template', () => {
    const template = { type: 'View' as const, x: 0, y: 0, style: {}, children: [] }
    store.getState().addNode(template)
    store.getState().addNode(template)
    expect(store.getState().componentTree[0].style).not.toBe(store.getState().componentTree[1].style)
  })
})

describe('component actions', () => {
  it('moves a nested subtree after its parent, one level at a time', () => {
    const moving = view('moving', [text('inside')])
    const tree = [view('outer', [view('parent', [moving, text('stays')]), text('next')]), text('last')]
    store.setState({ componentTree: tree, selectedID: 'moving' })

    store.getState().moveNodeOutOfParent('moving')
    const outer = store.getState().componentTree[0]
    expect(outer.children?.map(({ id }) => id)).toEqual(['parent', 'moving', 'next'])
    expect(outer.children?.[0].children?.map(({ id }) => id)).toEqual(['stays'])
    expect(outer.children?.[1]).toBe(moving)

    store.getState().moveNodeOutOfParent('moving')
    const state = store.getState()
    expect(state.componentTree.map(({ id }) => id)).toEqual(['outer', 'moving', 'last'])
    expect(state.selectedID).toBe('moving')
    store.getState().moveNodeOutOfParent('moving')
    expect(store.getState()).toBe(state)
  })

  it('moves the selected node among its siblings without changing its parent or selection', () => {
    store.setState({ componentTree: [view('parent', [text('a'), text('b')]), text('outside')], selectedID: 'b' })
    store.getState().moveNodeBy('b', -1)
    const state = store.getState()
    expect(state.componentTree[0].children?.map(({ id }) => id)).toEqual(['b', 'a'])
    expect(state.selectedID).toBe('b')
    store.getState().moveNodeBy('b', -1)
    expect(store.getState()).toBe(state)
  })

  it('resizes a filled item in a row without changing its cross-axis sizing', () => {
    const filled = { ...view('filled'), style: { flex: 1, alignSelf: 'stretch' as const } }
    store.setState({ componentTree: [{ ...view('row', [filled]), style: { flexDirection: 'row-reverse' } }] })
    const context = getFlexSizingContext(store.getState(), filled.id)
    const fixed = { ...filled.style, ...sizeModeStyle('width', 'fixed', context, 155) }
    expect(getSizeMode(fixed, 'width', context)).toBe('fixed')
    expect(getSizeMode(fixed, 'height', context)).toBe('fill')
    expect(fixed).toMatchObject({ width: 155, flex: undefined, flexBasis: 'auto', flexGrow: 0, alignSelf: 'stretch' })
  })

  it('keeps the preferred width while the parent changes size and direction', () => {
    const context = getFlexSizingContext(store.getState(), 'button')
    const preferred = { marginLeft: 8, ...sizeModeStyle('width', 'preferred', context, 280) }
    expect(getSizeMode(preferred, 'width', context)).toBe('preferred')
    expect(resolvePreferredSize(preferred, 'height', { width: 188 })).toMatchObject({ width: 280, maxWidth: 180 })
    expect(resolvePreferredSize(preferred, 'width', { width: 408 })).toMatchObject({ width: 280, maxWidth: 400, flexShrink: 1 })
    const fixed = { ...preferred, ...sizeModeStyle('width', 'fixed', context, 280) }
    expect(resolvePreferredSize(fixed, 'height', { width: 188 })).not.toHaveProperty('maxWidth')
  })

  it('keeps the resize hit area inside the canvas when a nested node overflows', () => {
    const canvas = { x: 4, y: 32, width: 360, height: 600 }
    expect(resizeHandlePosition({ x: 190, y: 430, width: 280, height: 260 }, canvas, 44)).toEqual({ left: 316, top: 556 })
  })
})

describe('selection', () => {
  it('normalizes empty ids to null', () => {
    store.getState().selectNode('')
    expect(store.getState().selectedID).toBeNull()
  })

  it('selectParentNode walks up one level', () => {
    store.setState({ componentTree: [view('a', [text('a1')])] })
    store.getState().selectParentNode('a1')
    expect(store.getState().selectedID).toBe('a')
  })

  it('selectParentNode clears selection for a root node', () => {
    store.setState({ componentTree: [view('a')], selectedID: 'a' })
    store.getState().selectParentNode('a')
    expect(store.getState().selectedID).toBeNull()
  })
})

describe('duplicateNode', () => {
  it('inserts and selects a copy immediately after the original root node', () => {
    const original = text('first')
    const next = text('next')
    store.setState({ componentTree: [original, next] })

    store.getState().duplicateNode(original.id)

    const { componentTree, selectedID } = store.getState()
    const copy = componentTree[1]
    expect(componentTree[0]).toBe(original)
    expect(componentTree[2]).toBe(next)
    expect(selectedID).toBe(copy.id)
    expect(copy.id).not.toBe(original.id)
    expect(copy.content).toBe(original.content)
  })

  it('keeps a copied subtree under the same parent and assigns independent IDs and styles', () => {
    const label = { ...text('label'), style: { fontSize: 22 } }
    const original = view('group', [label])
    const sibling = text('sibling')
    store.setState({ componentTree: [view('parent', [original, sibling])] })

    store.getState().duplicateNode(original.id)

    const [parent] = store.getState().componentTree
    const [unchanged, copy, following] = parent.children!
    const [copyLabel] = copy.children!
    expect(unchanged).toBe(original)
    expect(following).toBe(sibling)
    expect(new Set([original.id, label.id, copy.id, copyLabel.id]).size).toBe(4)
    expect(copyLabel.style).toEqual(label.style)
    expect(copyLabel.style).not.toBe(label.style)

    store.getState().editNode(copyLabel.id, { style: { fontSize: 18 } })
    expect(store.getState().componentTree[0].children![0].children![0].style.fontSize).toBe(22)
  })
})

describe('deleteNode', () => {
  it('removes the subtree and clears the selection when it was selected', () => {
    store.setState({ componentTree: [view('a', [text('a1')])], selectedID: 'a' })
    store.getState().deleteNode('a')
    expect(store.getState().componentTree).toEqual([])
    expect(store.getState().selectedID).toBeNull()
  })

  it('keeps an unrelated selection', () => {
    store.setState({ componentTree: [view('a'), text('b')], selectedID: 'b' })
    store.getState().deleteNode('a')
    expect(store.getState().selectedID).toBe('b')
  })

  it('ignores null ids', () => {
    const before = store.getState().componentTree
    store.getState().deleteNode(null)
    expect(store.getState().componentTree).toBe(before)
  })
})

describe('editNode', () => {
  it('merges style updates instead of replacing the style object', () => {
    store.setState({ componentTree: [{ ...view('a'), style: { padding: 4, gap: 2 } }] })
    store.getState().editNode('a', { style: { padding: 16 } })
    expect(store.getState().componentTree[0].style).toEqual({ padding: 16, gap: 2 })
  })

  it('merges root level fields like content', () => {
    store.setState({ componentTree: [text('t')] })
    store.getState().editNode('t', { content: 'Updated' })
    expect(store.getState().componentTree[0].content).toBe('Updated')
  })

  it('returns the previous state reference when the id is missing', () => {
    store.setState({ componentTree: [text('t')] })
    const before = store.getState()
    store.getState().editNode('ghost', { content: 'x' })
    expect(store.getState()).toBe(before)
  })
})

describe('updateNodeLayout', () => {
  it('rounds measured rectangles', () => {
    store.getState().updateNodeLayout('a', { x: 1.4, y: 2.6, width: 10.2, height: 20.9 })
    expect(store.getState().layoutBounds.a).toEqual({ x: 1, y: 3, width: 10, height: 21 })
  })

  it('skips the update when the rectangle is unchanged', () => {
    store.getState().updateNodeLayout('a', { x: 1, y: 2, width: 3, height: 4 })
    const before = store.getState()
    store.getState().updateNodeLayout('a', { x: 1.2, y: 2.1, width: 3, height: 4 })
    expect(store.getState()).toBe(before)
  })
})

describe('drag and drop', () => {
  const tree = [view('outer', [view('inner'), text('label')])]

  it('previewDropTarget highlights the view under the pointer', () => {
    store.setState({
      componentTree: tree,
      layoutBounds: { outer: { x: 0, y: 0, width: 300, height: 300 }, inner: { x: 0, y: 0, width: 100, height: 100 } },
    })
    const target = store.getState().previewDropTarget('label', 10, 10)
    expect(target).toBe('inner')
    expect(store.getState().hoveredParentID).toBe('inner')
  })

  it('previewDropTarget never targets the dragged subtree', () => {
    store.setState({
      componentTree: tree,
      layoutBounds: { outer: { x: 0, y: 0, width: 300, height: 300 }, inner: { x: 0, y: 0, width: 300, height: 300 } },
    })
    expect(store.getState().previewDropTarget('inner', 10, 10)).toBe('outer')
  })

  it('clearDropTarget only updates when a target is set', () => {
    store.setState({ hoveredParentID: null })
    const before = store.getState()
    store.getState().clearDropTarget()
    expect(store.getState()).toBe(before)
  })

  it('dropNodeIntoParent reparents a node', () => {
    store.setState({ componentTree: tree })
    const moved = store.getState().dropNodeIntoParent('label', 'inner', 0, 0)
    expect(moved).toBe(true)
    const inner = store.getState().componentTree[0].children![0]
    expect(inner.children?.map((n) => n.id)).toEqual(['label'])
  })

  it('refuses to drop a node into its own descendant', () => {
    store.setState({ componentTree: tree })
    expect(store.getState().dropNodeIntoParent('inner', 'inner', 0, 0)).toBe(false)
  })

  it('refuses a no-op move into the current parent', () => {
    store.setState({ componentTree: tree })
    expect(store.getState().dropNodeIntoParent('inner', 'outer', 0, 0)).toBe(false)
  })

  it('refuses to drop into a non-container node', () => {
    store.setState({ componentTree: [view('outer', [text('label')]), text('target')] })
    expect(store.getState().dropNodeIntoParent('label', 'target', 0, 0)).toBe(false)
  })

  it('refuses unknown ids', () => {
    store.setState({ componentTree: tree })
    expect(store.getState().dropNodeIntoParent('ghost', 'outer', 0, 0)).toBe(false)
    expect(store.getState().dropNodeIntoParent('label', 'ghost', 0, 0)).toBe(false)
  })

  it('clears the hover highlight after a successful drop', () => {
    store.setState({ componentTree: tree, hoveredParentID: 'inner' })
    store.getState().dropNodeIntoParent('label', 'inner', 0, 0)
    expect(store.getState().hoveredParentID).toBeNull()
  })
})

describe('previewReorder', () => {
  const stacked = {
    a: { x: 0, y: 0, width: 300, height: 100 },
    b: { x: 0, y: 100, width: 300, height: 100 },
    c: { x: 0, y: 200, width: 300, height: 100 },
  }

  it('draws the bar above the first sibling when dragged to the top', () => {
    store.setState({ componentTree: [text('a'), text('b'), text('c')], layoutBounds: stacked })
    store.getState().previewReorder('c', 10, 10)
    expect(store.getState().reorderPreview).toEqual({ x: 0, y: -1.5, width: 300, height: 3 })
  })

  it('draws the bar between the two siblings it would sit between', () => {
    store.setState({ componentTree: [text('a'), text('b'), text('c')], layoutBounds: stacked })
    store.getState().previewReorder('a', 10, 160)
    expect(store.getState().reorderPreview).toEqual({ x: 0, y: 198.5, width: 300, height: 3 })
  })

  it('hides the bar when the node stays in its own slot', () => {
    store.setState({ componentTree: [text('a'), text('b'), text('c')], layoutBounds: stacked, reorderPreview: null })
    store.getState().previewReorder('b', 10, 150)
    expect(store.getState().reorderPreview).toBeNull()
  })

  it('hides the bar while the finger is over another container', () => {
    store.setState({ componentTree: [text('a'), text('b'), text('c')], layoutBounds: stacked, hoveredParentID: 'other' })
    store.getState().previewReorder('c', 10, 10)
    expect(store.getState().reorderPreview).toBeNull()
  })
})

describe('reorderNodeAtPoint', () => {
  const stacked = {
    a: { x: 0, y: 0, width: 300, height: 100 },
    b: { x: 0, y: 100, width: 300, height: 100 },
    c: { x: 0, y: 200, width: 300, height: 100 },
  }

  it('moves a root node to the position under the finger', () => {
    store.setState({ componentTree: [text('a'), text('b'), text('c')], layoutBounds: stacked })
    expect(store.getState().reorderNodeAtPoint('c', 10, 10)).toBe(true)
    expect(store.getState().componentTree.map((n) => n.id)).toEqual(['c', 'a', 'b'])
    expect(store.getState().selectedID).toBeNull()
  })

  it('does nothing when the node stays in its own slot', () => {
    const tree = [text('a'), text('b'), text('c')]
    store.setState({ componentTree: tree, layoutBounds: stacked })
    expect(store.getState().reorderNodeAtPoint('b', 10, 150)).toBe(false)
    expect(store.getState().componentTree).toBe(tree)
  })

  it('reorders the children of a nested view using its own direction', () => {
    const bounds = {
      box: { x: 0, y: 0, width: 300, height: 100 },
      a: { x: 0, y: 0, width: 100, height: 100 },
      b: { x: 100, y: 0, width: 100, height: 100 },
      c: { x: 200, y: 0, width: 100, height: 100 },
    }
    const box = { ...view('box', [text('a'), text('b'), text('c')]), style: { flexDirection: 'row' as const } }
    store.setState({ componentTree: [box], layoutBounds: bounds })
    expect(store.getState().reorderNodeAtPoint('a', 290, 50)).toBe(true)
    expect(store.getState().componentTree[0].children?.map((n) => n.id)).toEqual(['b', 'c', 'a'])
  })

  it('ignores a drop outside the nested view that holds the node', () => {
    const tree = [view('box', [text('a'), text('b')])]
    store.setState({
      componentTree: tree,
      layoutBounds: { box: { x: 0, y: 0, width: 100, height: 100 }, a: { x: 0, y: 0, width: 100, height: 50 }, b: { x: 0, y: 50, width: 100, height: 50 } },
    })
    expect(store.getState().reorderNodeAtPoint('a', 500, 500)).toBe(false)
    expect(store.getState().componentTree).toBe(tree)
  })

  it('refuses unknown ids', () => {
    store.setState({ componentTree: [text('a')], layoutBounds: stacked })
    expect(store.getState().reorderNodeAtPoint('ghost', 10, 10)).toBe(false)
  })
})

describe('updateCanvasConfig', () => {
  it('merges style and pins layoutMode to flex', () => {
    store.getState().updateCanvasConfig({ layoutMode: 'flex', style: { backgroundColor: '#000' } })
    const config = store.getState().canvasConfig
    expect(config.style.backgroundColor).toBe('#000')
    expect(config.style.flexDirection).toBe('column')
    expect(config.layoutMode).toBe('flex')
  })
})

describe('replaceTree', () => {
  it('swaps the tree and clears selection', () => {
    store.setState({ componentTree: [view('a')], selectedID: 'a' })
    store.getState().replaceTree([text('b')])
    expect(store.getState().componentTree.map((n) => n.id)).toEqual(['b'])
    expect(store.getState().selectedID).toBeNull()
  })
})
