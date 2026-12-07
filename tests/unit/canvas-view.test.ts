import { describe, expect, it } from 'vitest'
import { MAX_ZOOM, MIN_ZOOM, fitView, pinchView } from '@/editor/canvasView'

const phone = { width: 400, height: 800 }

describe('fitView', () => {
  it('shows the whole frame at 100% when it fits the viewport', () => {
    expect(fitView({ width: 400, height: 800 }, phone)).toEqual({ zoom: 1, x: 0, y: 0 })
  })

  it('scales down to the limiting axis and centers the rest', () => {
    expect(fitView({ width: 400, height: 600 }, phone)).toEqual({ zoom: 0.75, x: 50, y: 0 })
  })

  it('never zooms above 100% when the viewport is larger', () => {
    expect(fitView({ width: 1000, height: 1000 }, phone)).toEqual({ zoom: 1, x: 300, y: 100 })
  })
})

describe('pinchView', () => {
  it('keeps the design point under the fingers fixed while zooming', () => {
    const start = { zoom: 1, x: 0, y: 0 }
    const view = pinchView(start, { x: 100, y: 100 }, { x: 100, y: 100 }, 2, { width: 400, height: 800 }, phone)
    expect(view.zoom).toBe(2)
    // Design point 100 that sat under the focal point before the zoom must still sit under it after.
    expect(view.x + 100 * view.zoom).toBe(100)
    expect(view.y + 100 * view.zoom).toBe(100)
  })

  it('clamps zoom to the allowed range', () => {
    const start = { zoom: 1, x: 0, y: 0 }
    const viewport = { width: 400, height: 800 }
    expect(pinchView(start, { x: 0, y: 0 }, { x: 0, y: 0 }, 100, viewport, phone).zoom).toBe(MAX_ZOOM)
    expect(pinchView(start, { x: 0, y: 0 }, { x: 0, y: 0 }, 0.001, viewport, phone).zoom).toBe(MIN_ZOOM)
  })

  it('centers a frame that is smaller than the viewport', () => {
    const start = { zoom: 1, x: 0, y: 0 }
    expect(pinchView(start, { x: 0, y: 0 }, { x: 0, y: 0 }, 0.5, { width: 400, height: 800 }, phone))
      .toEqual({ zoom: 0.5, x: 100, y: 200 })
  })

  it('does not pan past the left edge of a frame larger than the viewport', () => {
    const start = { zoom: 1, x: 0, y: 0 }
    const view = pinchView(start, { x: 0, y: 0 }, { x: 50, y: 0 }, 1, { width: 300, height: 600 }, phone)
    expect(view.x).toBe(0)
  })
})
