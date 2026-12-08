import { describe, expect, it } from 'vitest'
import type { ComponentNode, Rect } from '@/editor/componentNodeTypes'
import { findDropIndex, findViewTargetAtPoint, insertionLine } from '@/editor/componentNodeDropUtils'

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
    expect(findViewTargetAtPoint(tree, bounds, 10, 10, none, 'column')).toBe('outer')
  })

  it('returns null when the point misses every view', () => {
    const tree = [view('outer')]
    const bounds = { outer: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 500, 500, none, 'column')).toBeNull()
  })

  it('prefers the deeper nested view', () => {
    const tree = [view('outer', [view('inner')])]
    const bounds = { outer: rect(0, 0, 300, 300), inner: rect(0, 0, 300, 300) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, none, 'column')).toBe('inner')
  })

  it('breaks a depth tie by choosing the smaller area', () => {
    const tree = [view('big'), view('small')]
    const bounds = { big: rect(0, 0, 300, 300), small: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, none, 'column')).toBe('small')
  })

  it('skips excluded ids and their subtree', () => {
    const tree = [view('outer', [view('dragged')])]
    const bounds = { outer: rect(0, 0, 300, 300), dragged: rect(0, 0, 300, 300) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, new Set(['dragged']), 'column')).toBe('outer')
  })

  it('ignores non-container nodes', () => {
    const tree = [view('outer', [text('label')])]
    const bounds = { outer: rect(0, 0, 100, 100), label: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 10, 10, none, 'column')).toBe('outer')
  })

  it('ignores nodes with no measured bounds yet', () => {
    const tree = [view('a'), view('b')]
    const bounds = { a: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 50, 50, none, 'column')).toBe('a')
  })

  it('treats the rect edges as inside', () => {
    const tree = [view('a')]
    const bounds = { a: rect(0, 0, 100, 100) }
    expect(findViewTargetAtPoint(tree, bounds, 100, 100, none, 'column')).toBe('a')
  })

  it('leaves the center of a small container open for nesting', () => {
    const tree = [view('a'), view('b')]
    const bounds = { a: rect(0, 0, 16, 16), b: rect(16, 0, 16, 16) }
    expect(findViewTargetAtPoint(tree, bounds, 8, 8, none, 'row')).toBe('a')
    expect(findViewTargetAtPoint(tree, bounds, 15, 8, none, 'row')).toBeNull()
  })
})

describe('findDropIndex', () => {
  // Three 100px tall items stacked in a column, centres at y = 50, 150, 250.
  const items = [text('a'), text('b'), text('c')]
  const column = { a: rect(0, 0, 300, 100), b: rect(0, 100, 300, 100), c: rect(0, 200, 300, 100) }
  // The same three side by side, centres at x = 50, 150, 250.
  const row = { a: rect(0, 0, 100, 100), b: rect(100, 0, 100, 100), c: rect(200, 0, 100, 100) }

  it('puts the node first when the finger is above every other item', () => {
    expect(findDropIndex(items, column, 'c', 10, 10, 'column')).toBe(0)
  })

  it('puts the node between items when the finger is past one centre', () => {
    expect(findDropIndex(items, column, 'c', 10, 120, 'column')).toBe(1)
  })

  it('puts the node last when the finger is below every other item', () => {
    expect(findDropIndex(items, column, 'a', 10, 290, 'column')).toBe(2)
  })

  it('keeps the node in place when the finger is over its own slot', () => {
    expect(findDropIndex(items, column, 'b', 10, 150, 'column')).toBe(1)
  })

  it('reads the horizontal axis for a row', () => {
    expect(findDropIndex(items, row, 'a', 290, 10, 'row')).toBe(2)
    expect(findDropIndex(items, row, 'c', 10, 290, 'row')).toBe(0)
  })

  it('counts from the other end for reversed directions', () => {
    expect(findDropIndex(items, column, 'c', 10, 10, 'column-reverse')).toBe(2)
  })

  it('ignores siblings that have not been measured yet', () => {
    expect(findDropIndex(items, { a: column.a }, 'c', 10, 290, 'column')).toBe(1)
  })

  it('draws the first insertion line at the leading edge of a reversed row', () => {
    const reversed = { a: row.c, b: row.b, c: row.a }
    expect(insertionLine(items, reversed, 'c', 0, 'row-reverse')).toEqual(rect(298.5, 0, 3, 100))
  })
})
