import { describe, expect, it } from 'vitest'
import type { ComponentNode } from '@/editor/componentNodeTypes'
import {
  addNodeToCanvas,
  appendChildToView,
  collectDescendantIds,
  deleteTreeById,
  extractNodeById,
  findNode,
  findParentAndIndex,
  findParentId,
  generateId,
  updateTreeById,
} from '@/editor/componentNodeTreeUtils'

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

// root
//   a (View)
//     a1 (Text)
//     a2 (View)
//       a2x (Text)
//   b (Text)
const buildTree = () => [view('a', [text('a1'), view('a2', [text('a2x')])]), text('b')]

describe('findNode', () => {
  it('returns null for a null or empty id', () => {
    expect(findNode(buildTree(), null)).toBeNull()
    expect(findNode(buildTree(), '')).toBeNull()
  })

  it('finds nodes at the root level', () => {
    expect(findNode(buildTree(), 'a')?.id).toBe('a')
    expect(findNode(buildTree(), 'b')?.id).toBe('b')
  })

  it('finds nodes nested several levels deep', () => {
    expect(findNode(buildTree(), 'a2x')?.id).toBe('a2x')
  })

  it('returns null when the id does not exist', () => {
    expect(findNode(buildTree(), 'nope')).toBeNull()
  })
})

describe('findParentId / findParentAndIndex', () => {
  it('returns null for nodes at the root', () => {
    expect(findParentId(buildTree(), 'a')).toBeNull()
  })

  it('returns the direct parent id', () => {
    expect(findParentId(buildTree(), 'a2x')).toBe('a2')
    expect(findParentId(buildTree(), 'a1')).toBe('a')
  })

  it('returns null for unknown ids', () => {
    expect(findParentId(buildTree(), 'ghost')).toBeNull()
  })

  it('reports the sibling list and index', () => {
    const found = findParentAndIndex(buildTree(), 'a2x')
    expect(found).not.toBeNull()
    expect(found!.parentId).toBe('a2')
    expect(found!.index).toBe(0)
    expect(found!.siblings.map((n) => n.id)).toEqual(['a2x'])
  })
})

describe('addNodeToCanvas', () => {
  it('stamps layoutMode and a flex default on container nodes', () => {
    const result = addNodeToCanvas(view('v1'), 'flex')
    expect(result.style.layoutMode).toBe('flex')
    expect(result.style.flex).toBe(1)
  })

  it('respects an existing flex value', () => {
    const source = view('v1')
    source.style.flex = 2
    expect(addNodeToCanvas(source, 'flex').style.flex).toBe(2)
  })

  it('returns leaf nodes untouched (same reference)', () => {
    const leaf = text('t1')
    expect(addNodeToCanvas(leaf, 'flex')).toBe(leaf)
  })
})

describe('appendChildToView', () => {
  it('appends the child and applies container spacing defaults', () => {
    const [tree, changed] = appendChildToView(buildTree(), 'a2', text('new'))
    const parent = findNode(tree, 'a2')!
    expect(changed).toBe(true)
    expect(parent.children?.map((n) => n.id)).toEqual(['a2x', 'new'])
    expect(parent.style.padding).toBe(12)
    expect(parent.style.gap).toBe(8)
  })

  it('does not mutate the original tree', () => {
    const original = buildTree()
    appendChildToView(original, 'a', text('new'))
    expect(findNode(original, 'a')!.children).toHaveLength(2)
  })

  it('rejects leaf parents without changing the tree', () => {
    const original = buildTree()
    const [tree, changed] = appendChildToView(original, 'b', text('new'))
    expect(changed).toBe(false)
    expect(tree).toBe(original)
  })
})

describe('deleteTreeById', () => {
  it('removes a node and its whole subtree', () => {
    const [tree, changed] = deleteTreeById(buildTree(), 'a2')
    expect(changed).toBe(true)
    expect(findNode(tree, 'a2')).toBeNull()
    expect(findNode(tree, 'a2x')).toBeNull()
  })

  it('keeps the original array reference when nothing was deleted', () => {
    const original = buildTree()
    const [tree, changed] = deleteTreeById(original, 'missing')
    expect(changed).toBe(false)
    expect(tree).toBe(original)
  })

  it('handles deleting a root node', () => {
    const [tree, changed] = deleteTreeById(buildTree(), 'b')
    expect(changed).toBe(true)
    expect(tree.map((n) => n.id)).toEqual(['a'])
  })
})

describe('updateTreeById', () => {
  it('applies the updater to the target node only', () => {
    const [tree, changed] = updateTreeById(buildTree(), 'a1', (node) => ({ ...node, content: 'Hello' }))
    expect(changed).toBe(true)
    expect(findNode(tree, 'a1')?.content).toBe('Hello')
    expect(findNode(tree, 'b')?.content).toBe('Text')
  })

  it('reports no change when the id is missing', () => {
    const original = buildTree()
    const [tree, changed] = updateTreeById(original, 'ghost', (node) => node)
    expect(changed).toBe(false)
    expect(tree).toBe(original)
  })

  it('reports no change when the updater returns the same object', () => {
    const original = buildTree()
    const [tree, changed] = updateTreeById(original, 'a1', (node) => node)
    expect(changed).toBe(false)
    expect(tree).toBe(original)
  })
})

describe('collectDescendantIds', () => {
  it('includes the node itself and every descendant', () => {
    const ids = collectDescendantIds(findNode(buildTree(), 'a')!)
    expect([...ids].sort()).toEqual(['a', 'a1', 'a2', 'a2x'])
  })
})

describe('extractNodeById', () => {
  it('removes the node and returns it for re-insertion', () => {
    const [tree, extracted, changed] = extractNodeById(buildTree(), 'a2')
    expect(changed).toBe(true)
    expect(extracted?.id).toBe('a2')
    expect(findNode(tree, 'a2')).toBeNull()
  })

  it('returns null and the same tree for unknown ids', () => {
    const original = buildTree()
    const [tree, extracted, changed] = extractNodeById(original, 'ghost')
    expect(extracted).toBeNull()
    expect(changed).toBe(false)
    expect(tree).toBe(original)
  })
})

describe('generateId', () => {
  it('returns a 7 character alphanumeric id', () => {
    expect(generateId()).toMatch(/^[a-z0-9]{7}$/)
  })

  it('does not collide across a small batch', () => {
    const ids = new Set(Array.from({ length: 500 }, () => generateId()))
    expect(ids.size).toBe(500)
  })
})
