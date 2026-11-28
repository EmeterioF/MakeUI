/**
 * Prints the code MakeUI would export for a sample draft.
 *
 *   npm run test:preview
 *
 * Useful when you want to review the output without opening the app, and it
 * keeps the "student experience" visible while the exporter changes.
 */
import type { CanvasConfig, ComponentNode } from '@/editor/componentNodeTypes'
import { convertTreeToReactNativeCode } from '@/export/treeToReactNative'

const canvas: CanvasConfig = {
  layoutMode: 'flex',
  style: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    flexWrap: 'nowrap',
    backgroundColor: '#ffffff',
  },
}

const tree: ComponentNode[] = [
  {
    id: 'v1',
    type: 'View',
    x: 0,
    y: 0,
    style: { flex: 1, justifyContent: 'center', gap: 8, padding: 16, borderWidth: 1, borderColor: '#8D8D8D', backgroundColor: '#F5F5F5' },
    children: [
      { id: 't1', type: 'Text', x: 0, y: 0, style: { fontSize: 16, color: '#000' }, content: 'Text' },
      { id: 'i1', type: 'Image', x: 0, y: 0, style: { width: 160, height: 120, resizeMode: 'cover' }, content: '' },
      {
        id: 'b1',
        type: 'Button',
        x: 0,
        y: 0,
        style: { height: 48, paddingLeft: 16, paddingRight: 16, borderRadius: 12, backgroundColor: '#6750A4', color: '#fff', fontSize: 14 },
        content: 'Button',
      },
    ],
  },
  {
    id: 'v2',
    type: 'View',
    x: 0,
    y: 0,
    style: { flex: 1, gap: 8, padding: 16, borderWidth: 1, borderColor: '#8D8D8D', backgroundColor: '#FFFFFF' },
    children: [{ id: 'v3', type: 'View', x: 0, y: 0, style: { flex: 1, gap: 8, padding: 16, backgroundColor: '#6750A4' }, children: [] }],
  },
]

console.log(convertTreeToReactNativeCode(tree, canvas, 'school-page.tsx'))
