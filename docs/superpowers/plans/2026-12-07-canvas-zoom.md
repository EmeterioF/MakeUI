# Canvas zoom: show the whole phone screen, pinch to zoom, keep editing

## Context

The editor canvas (`app/editor.tsx`) fills whatever space sits above the floating toolbar, and the root layout is built for that area. So users never see their screen the way it looks after export: the real phone screen is taller than the canvas, and nothing can be zoomed out. The user wants to zoom out so the finished screen is easier to see as a whole.

Decisions made with the user:
- **What zooming out shows:** the full phone screen. The layout is built at the real window size and drawn scaled down to fit.
- **Editing while zoomed:** tap, long-press drag, and resize keep working at any zoom.
- **Control:** two-finger pinch on the canvas (moving the fingers also pans), plus a small button that returns to the "whole screen" view.

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Phone-sized frame inside the canvas, scaled with a transform driven by React state; pinch through RNGH with `runOnJS(true)`. Measured bounds stay in screen coordinates; nodes re-measure when the zoom settles.** | Drop and reorder logic stays the same. Only drag translation, resize, and the drag frame offset need a `/ zoom` fix. Re-renders one small component per pinch frame (children are memoized). | **Picked** |
| B. `ScrollView` `maximumZoomScale` | Works only on iOS. Android ignores it. | Rejected |
| C. Store `layoutBounds` in design coordinates (`measureLayout` relative to the frame) | Avoids measuring under a transform, but every pointer-vs-bounds check in `componentNodeDropUtils`/store and its tests has to change. Also brings back the Android status-bar offset that `frameOffset` fixes today. | Rejected (bigger diff) |

Why the transform comes from React state and not Reanimated shared values: the codebase already runs every gesture with `runOnJS(true)` and plain state. On the New Architecture, `measureInWindow` reads the shadow tree, and a transform committed through React is guaranteed to be there. A Reanimated-only transform might not be. Shortcut noted in code: `shortcut: pinch re-renders ZoomableCanvas each frame, move transform to shared values if pinch stutters on low-end devices`.

## Behavior

- The frame is `useWindowDimensions()` in size: white, 1px `colors.border` outline, on a `colors.surface` backdrop (stays black and white, per the mono rule).
- Default view = **fit**: `zoom = min(viewportW/frameW, viewportH/frameH, 1)`, centered. The editor recomputes it when the viewport size changes.
- Pinch zoom is clamped to `[0.25, 2]`. The point under the fingers stays under the fingers. When the scaled frame is smaller than the viewport on an axis it is centered on that axis; otherwise it is clamped so no empty gap shows.
- Button at the top-right of the canvas: a `PressableScale` pill showing `NN%`, `floating` shadow, black text on white. Tapping it returns to the fit view. `accessibilityRole="button"`, label "Fit whole screen, zoom NN%".
- Tapping the empty grey backdrop does nothing. Tapping empty frame space still deselects (the existing `Pressable` moves inside the frame).

## Changes

### 1. `editor/canvasView.ts` (new): store + pure math
- `export const useCanvasView = create<{ zoom: number; x: number; y: number }>(() => ({ zoom: 1, x: 0, y: 0 }))`. Same pattern as `editor/resizeDraft.ts`. Gestures read `getState().zoom`, and nodes subscribe to know when to re-measure.
- `fitView(viewport, frame)` → `{ zoom, x, y }` centered.
- `pinchView(start, startFocal, focal, scale, viewport, frame)`: `zoom = clamp(start.zoom * scale, 0.25, 2)`, `x = focal.x - (startFocal.x - start.x) * zoom / start.zoom` (same for y), then `clampAxis`.
- `clampAxis(offset, viewportLen, scaledLen)`: centered if `scaledLen <= viewportLen`, else `clamp(offset, viewportLen - scaledLen, 0)`.

### 2. `components/editor/ZoomableCanvas.tsx` (new)
- Props: `frame: {width,height}`, `onMeasure(rect)` (the viewport's `measureInWindow`, used today for `canvasBounds`), `overlay` (the resize handle, drawn unscaled above the frame), `children`.
- Owns the viewport `onLayout` (moved out of `editor.tsx` `measureCanvas`), `view` state, and the fit-on-viewport-change logic.
- `GestureDetector` with `Gesture.Pinch().runOnJS(true)`: `onStart` stores the start view and focal point. `onUpdate` → `setView(pinchView(...))`. `onEnd`/`onFinalize` → `useCanvasView.setState(view)`. The reset button calls `setView(fit)` and publishes it the same way.
- Frame: `position: 'absolute'`, `width/height = frame`, `transformOrigin: 'top left'` (pattern from `ColorPickerInput.tsx:135`), `transform: [{translateX: x}, {translateY: y}, {scale: zoom}]`.
- Viewport style takes over the existing `styles.canvas` (flex 1, overflow hidden, toolbar `marginBottom`) with a `colors.surface` background.

### 3. `app/editor.tsx`
- Replace the `canvasSize` state with `const frame = useWindowDimensions()`. `rootLayout` uses `innerFlexSpace(frame, …)`.
- Render `<ZoomableCanvas frame={frame} onMeasure={setCanvasBounds} overlay={resize handle}>` around the existing deselect `Pressable` + root `View` + tree.
- `<AiPreviewOverlay canvasSize={frame} />`, so AI previews also show the full screen.

### 4. `renderer/useGesture.ts` (drag)
- In `onStart`, keep `zoom = useCanvasView.getState().zoom` in a ref. Fix the offset to `bounds.x + event.x * zoom` (and the same for y), because `event.x` is in the node's unscaled local space.
- `onUpdate`: `translateX.set(event.translationX / zoom)` (same for y), so the dragged node follows the finger.
- Re-measure when the view settles: `useEffect(() => useCanvasView.subscribe(() => requestAnimationFrame(measure)), [measure])`.

### 5. `renderer/ResizeHandle.tsx`
- `onStart`: `start = bounds / zoom` (screen px → design px). `onUpdate`/`onEnd`: `getDraft(translationX / zoom, translationY / zoom)`.
- No change to its position math. `resizeHandlePosition` already works in screen coordinates, and the handle sits outside the scaled frame, so it stays a 44px touch target at any zoom.

No changes: `componentNodeDropUtils.ts`, store drop/reorder logic, export, saved data format.

### 6. `tests/unit/canvas-view.test.ts` (new)
`fitView` centers and caps at 1. `pinchView` keeps the focal point fixed, clamps zoom to `[0.25, 2]`, centers a small frame, and clamps a large frame's edges.

## Risks to know

- **Layout change for existing screens:** the root area grows from "space above the toolbar" to the full window, so components set to fill will get taller. That now matches export, but saved screens will look different the first time they open.
- `measureInWindow` must return **scaled** rects under the frame transform (expected on the New Architecture, `newArchEnabled: true`, RN 0.81). Step 1 of verification checks this first. If it fails, fall back to approach C for bounds.
- While pinching, the selection outline moves with the frame, but the resize handle updates only after the fingers lift.

## Build order

0. Branch `feat/canvas-zoom` from the current HEAD. Save this plan to `docs/superpowers/plans/2026-12-07-canvas-zoom.md`.
1. Write `canvasView.ts` and its test first, then run `npm run test:unit`.
2. Build `ZoomableCanvas` + `editor.tsx` wiring. **Spike check:** at about 50% zoom, log a node's `layoutBounds` and confirm width/height are about half the unscaled values.
3. Fix drag (`useGesture`) and resize (`ResizeHandle`).
4. Verify (below), then commit in 2–3 small commits (math+test, canvas, gesture fixes).

## Verification

- `npx tsc --noEmit`, `npm run lint`, `npm run test` all pass (118+ tests plus the new ones).
- On emulator-5554 via Expo Go:
  1. The editor opens on the whole phone screen, centered, and the button shows e.g. `85%`.
  2. Pinch out to about 40% and back in to 200%. The content stays under the fingers and can't be pushed off-screen.
  3. At about 50%: tap selects. Long-press drag follows the finger, drops into a View, and reorders siblings. The resize handle sits on the node's corner and resizing tracks the finger 1:1.
  4. Tap the `%` button → back to fit. Selection and resize still line up.
  5. AI preview and Screen preview still render correctly.
