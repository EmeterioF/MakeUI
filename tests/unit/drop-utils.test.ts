import { describe, expect, it } from 'vitest'
import type { ComponentNode, Rect } from '@/editor/componentNodeTypes'
import { findViewTargetAtPoint } from '@/editor/componentNodeDropUtils'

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

const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height })

const none = new Set<string>()

describe('findViewTargetAtPoint', () => {
  it('returns the only view under the point', () => {
    const tree = [view('outer')]
    const bounds = { outer: rect(0, 0, 300, 300) }
    expect(findViewTargetAtPoint(tree, bounds, 10, 10, none)).toBe('outer')
  })

  it('returns null when the point misses every view', () => {
    const tree = [view('outer')]
    const bounds = { outer: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 500, 500, none)).toBeNull()
  })

  it('prefers the deeper nested view', () => {
    const tree = [view('outer', [view('inner')])]
    const bounds = { outer: rect(0, 0, 300, 300), inner: rect(0, 0, 300, 300) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, none)).toBe('inner')
  })

  it('breaks a depth tie by choosing the smaller area', () => {
    const tree = [view('big'), view('small')]
    const bounds = { big: rect(0, 0, 300, 300), small: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 20, 20, none)).toBe('small')
  })

  it('skips excluded ids and their subtree', () => {
    const tree = [view('outer', [view('dragged')])]
    const bounds = { outer: rect(0, 0, 300, 300), dragged: rect(0, 0, 300, 300) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, new Set(['dragged']))).toBe('outer')
  })

  it('ignores non-container nodes', () => {
    const tree = [view('outer', [text('label')])]
    const bounds = { outer: rect(0, 0, 100, 100), label: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 10, 10, none)).toBe('outer')
  })

  it('ignores nodes with no measured bounds yet', () => {
    const tree = [view('a'), view('b')]
    const bounds = { a: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 10, 10, none)).toBe('a')
  })

  it('treats the rect edges as inside', () => {
    const tree = [view('a')]
    const bounds = { a: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 100, 100, none)).toBe('a')
  })
})
