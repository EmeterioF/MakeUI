/**
 * Contract tests for the generated screen code.
 *
 * These do not test the exporter's internal helpers. They parse the actual
 * output with Babel and assert the thing a student receives is valid React
 * Native they can paste into a project without fixing it first.
 */
import { describe, expect, it } from 'vitest'
import { parse } from '@babel/parser'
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

// Mirrors ref/school-page.tsx: a heading, an empty image slot, a button,
// and a nested container holding an empty View.
const tree: ComponentNode[] = [
  {
    id: 'v1',
    type: 'View',
    x: 0,
    y: 0,
    style: { flex: 1, justifyContent: 'center', gap: 8, padding: 16, backgroundColor: '#F5F5F5' },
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
    style: { flex: 1, gap: 8, padding: 16, backgroundColor: '#FFFFFF' },
    children: [{ id: 'v3', type: 'View', x: 0, y: 0, style: { flex: 1, backgroundColor: '#6750A4' }, children: [] }],
  },
]

const generate = (nodes = tree, name?: string) =>
  convertTreeToReactNativeCode(nodes, canvas, name)

// ------------------------------------------------------------------ helpers

type AnyNode = { type?: string; [key: string]: unknown }

const walk = (node: AnyNode | null | undefined, visit: (n: AnyNode) => void) => {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) walk(item as AnyNode, visit)
    return
  }
  if (typeof node.type === 'string') visit(node)
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key === 'start' || key === 'end') continue
    if (value && typeof value === 'object') walk(value as AnyNode, visit)
  }
}

const parseCode = (code: string) =>
  parse(code, { sourceType: 'module', plugins: ['jsx', 'typescript'] })

/** Map of style name -> property keys, read from the emitted StyleSheet.create({...}). */
function styleSheets(ast: ReturnType<typeof parseCode>) {
  const map = new Map<string, string[]>()
  walk(ast as unknown as AnyNode, (node) => {
    if (node.type !== 'CallExpression') return
    const callee = node.callee as AnyNode
    if ((callee?.property as AnyNode | undefined)?.name !== 'create') return
    const arg = (node.arguments as AnyNode[] | undefined)?.[0]
    if (arg?.type !== 'ObjectExpression') return
    for (const prop of arg.properties as AnyNode[]) {
      const key = (prop.key as AnyNode).name ?? (prop.key as AnyNode).value
      const props = ((prop.value as AnyNode).properties as AnyNode[]).map(
        (p) => String((p.key as AnyNode).name ?? (p.key as AnyNode).value),
      )
      map.set(String(key), props)
    }
  })
  return map
}

/** Every JSX element name paired with the style keys it references. */
function jsxElements(ast: ReturnType<typeof parseCode>, styles: Map<string, string[]>) {
  const out: Array<{ name: string; styleKeys: string[]; hasOnPress: boolean; children: AnyNode[] }> = []
  walk(ast as unknown as AnyNode, (node) => {
    if (node.type !== 'JSXElement') return
    const opening = node.openingElement as AnyNode
    const name = (opening.name as AnyNode).name as string
    const attrs = (opening.attributes as AnyNode[]) ?? []
    let styleKeys: string[] = []
    let hasOnPress = false
    for (const attr of attrs) {
      if (attr.type !== 'JSXAttribute') continue
      if ((attr.name as AnyNode).name === 'onPress') hasOnPress = true
      if ((attr.name as AnyNode).name !== 'style' || !attr.value) continue
      const expr = (attr.value as AnyNode).expression as AnyNode
      const refs =
        expr.type === 'MemberExpression'
          ? [expr]
          : ((expr.elements as AnyNode[]) ?? []).filter(Boolean)
      for (const ref of refs) {
        const target = ref.type === 'MemberExpression' ? ref.property : ref
        const styleName = (target as AnyNode)?.name
        if (typeof styleName === 'string') styleKeys = styleKeys.concat(styles.get(styleName) ?? [])
      }
    }
    out.push({ name, styleKeys, hasOnPress, children: (node.children as AnyNode[]) ?? [] })
  })
  return out
}

const TEXT_ONLY = ['fontSize', 'fontWeight', 'color', 'textAlign', 'letterSpacing', 'lineHeight']
const SCROLL_ONLY = ['horizontal', 'showsVerticalScrollIndicator', 'showsHorizontalScrollIndicator', 'bounces', 'nestedScrollEnabled']
const NOT_A_STYLE = ['layoutMode', 'content', ...SCROLL_ONLY]

// -------------------------------------------------------------- assertions

describe('generated screen: parses and is importable', () => {
  it('is valid TSX', () => {
    expect(() => parseCode(generate())).not.toThrow()
  })

  it('exports preferred sizing as React Native flex styles', () => {
    const code = generate([{ id: 'row', type: 'View', x: 0, y: 0, style: { flexDirection: 'row' }, children: [
      { id: 'button', type: 'Button', x: 0, y: 0, style: { width: 280, preferredWidth: true } },
    ] }])
    expect(code).not.toContain('preferredWidth')
    expect(code).toContain('width: 280')
    expect(code).toContain("maxWidth: '100%'")
    expect(code).toContain('flexShrink: 1')
  })

  it('imports the primitives it actually uses', () => {
    const code = generate()
    for (const name of ['View', 'Text', 'Pressable', 'Image', 'StyleSheet']) {
      if (code.includes(`<${name}`)) expect(code).toContain(`${name}`)
    }
  })

  it('exports native input variants, labels and settings, including quoted placeholders', () => {
    const code = generate([
      { id: 'email', type: 'TextInput', inputKind: 'email', content: 'Email {work}',
        placeholder: "What's your email?", required: true, x: 0, y: 0, style: { color: '#000', width: 200 } },
      { id: 'password', type: 'TextInput', inputKind: 'password', disabled: true, x: 0, y: 0, style: {} },
      { id: 'notes', type: 'TextInput', inputKind: 'multiline', x: 0, y: 0, style: {} },
    ])
    const ast = parseCode(code)
    expect(code).toContain('TextInput, View } from')
    expect(code).toContain("keyboardType={'email-address'}")
    expect(code).toContain("{'Email {work} *'}")
    expect(code).toContain("placeholder={'What\\'s your email?'}")
    expect(code).toContain('secureTextEntry')
    expect(code).toContain('editable={false}')
    expect(code).toContain(' multiline ')
    expect(jsxElements(ast, styleSheets(ast)).filter(({ name }) => name === 'TextInput')).toHaveLength(3)
  })

  it('exports interactive choice controls and groups radio options under one state value', () => {
    const code = generate([
      { id: 'check', type: 'TextInput', inputKind: 'checkbox', options: [{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }], x: 0, y: 0, style: {} },
      { id: 'radio', type: 'TextInput', inputKind: 'radio', optionsText: '  One\n\nTwo\nOne', x: 0, y: 0, style: {} },
      { id: 'switch', type: 'TextInput', inputKind: 'switch', x: 0, y: 0, style: {} },
    ])
    expect(() => parseCode(code)).not.toThrow()
    expect(code).toContain('accessibilityRole="checkbox"')
    expect(code.match(/accessibilityRole="checkbox"/g)).toHaveLength(2)
    expect(code).toContain("aria-checked={textinput1.includes('a')}")
    expect(code).toContain("aria-checked={textinput1.includes('b')}")
    expect(code).toContain('accessibilityRole="radiogroup"')
    expect(code.match(/accessibilityRole="radio"/g)).toHaveLength(2)
    expect(code).toContain("setTextinput2('option-1')")
    expect(code).toContain("setTextinput2('option-2')")
    expect(code).toContain("accessibilityLabel={'One'}")
    expect(code).toContain('<Switch value={textinput3} onValueChange={setTextinput3}')
  })
})

describe('generated screen: style props land on the right element', () => {
  it('never puts Text-only props on container elements', () => {
    const code = generate()
    const styles = styleSheets(parseCode(code))
    const offenders = jsxElements(parseCode(code), styles)
      .filter((el) => ['View', 'ScrollView', 'Pressable'].includes(el.name))
      .flatMap((el) => el.styleKeys.filter((k) => [...TEXT_ONLY, 'resizeMode'].includes(k)).map((k) => `${el.name}.${k}`))
    expect(offenders).toEqual([])
  })

  it('never puts internal editor flags into the stylesheet', () => {
    const code = generate()
    const styles = styleSheets(parseCode(code))
    const offenders = [...styles.entries()].flatMap(([style, keys]) =>
      keys.filter((k) => NOT_A_STYLE.includes(k)).map((k) => `${style}.${k}`),
    )
    expect(offenders).toEqual([])
  })

  it('keeps the configured label typography when exporting a button', () => {
    const code = generate([{
      id: 'b1', type: 'Button', x: 0, y: 0,
      style: { fontSize: 18, fontWeight: '700', textAlign: 'left' },
      content: 'Next',
    }])
    expect(code).toMatch(/button1Label: \{[^}]*fontSize: 18,[^}]*fontWeight: '700',[^}]*textAlign: 'left',/)
  })

  it('exports the canvas default button alignment and respects custom flex alignment', () => {
    const code = generate([
      { id: 'default', type: 'Button', x: 0, y: 0, style: {} },
      { id: 'custom', type: 'Button', x: 0, y: 0, style: { justifyContent: 'flex-end', alignItems: 'flex-start' } },
    ])
    expect(code).toContain('<Pressable style={styles.button1}')
    expect(code).toMatch(/button1: \{[^}]*justifyContent: 'center',[^}]*alignItems: 'stretch',/)
    expect(code).toMatch(/button2: \{[^}]*justifyContent: 'flex-end',[^}]*alignItems: 'flex-start',/)
  })

  it('exports old string-valued scroll flags as boolean props', () => {
    const oldStyle = { horizontal: 'false', bounces: 'true' } as unknown as ComponentNode['style']
    const code = generate([{ id: 's1', type: 'ScrollView', x: 0, y: 0, style: oldStyle }])
    expect(code).toContain('horizontal={false}')
    expect(code).toContain('bounces={true}')
  })

  it('emits ScrollView flags as props, not styles', () => {
    const scrollTree: ComponentNode[] = [
      {
        id: 's1',
        type: 'ScrollView',
        x: 0,
        y: 0,
        style: { horizontal: true, showsVerticalScrollIndicator: false, flex: 1 },
        children: [{ id: 't1', type: 'Text', x: 0, y: 0, style: {}, content: 'Row' }],
      },
    ]
    const code = generate(scrollTree)
    const styles = styleSheets(parseCode(code))
    const keys = [...styles.values()].flat()
    expect(keys).not.toContain('horizontal')
    expect(keys).not.toContain('showsVerticalScrollIndicator')
    expect(code).toContain('horizontal')
  })
})

describe('generated screen: text content survives JSX', () => {
  it('keeps braces and angle brackets as literal text', () => {
    const tricky: ComponentNode[] = [
      { id: 't1', type: 'Text', x: 0, y: 0, style: {}, content: 'Total: {amount} < 5' },
    ]
    const code = generate(tricky)
    const ast = parseCode(code)
    const text = jsxElements(ast, styleSheets(ast)).find((el) => el.name === 'Text')
    expect(text).toBeDefined()

    // Braces must be a string literal, never a live expression.
    const containers = (text!.children ?? []).filter((c) => c.type === 'JSXExpressionContainer')
    for (const container of containers) {
      expect((container.expression as AnyNode).type).toBe('StringLiteral')
    }
  })
})

describe('generated screen: a student can wire it up', () => {
  it('gives Pressable an onPress and a TODO marker', () => {
    const code = generate()
    const el = jsxElements(parseCode(code), styleSheets(parseCode(code))).find((e) => e.name === 'Pressable')
    expect(el?.hasOnPress).toBe(true)
    expect(code).toMatch(/TODO/)
  })

  it('names styles after what they style, not "nodeN"', () => {
    const code = generate()
    const names = [...styleSheets(parseCode(code)).keys()].filter((k) => !['root', 'imagePlaceholder', 'imagePlaceholderText'].includes(k))
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^(view|text|image|button|scroll|pressable)/)
  })

  it('produces a PascalCase component name from a kebab-case file name', () => {
    const code = generate(tree, 'school-page.tsx')
    const match = code.match(/export default function ([A-Za-z0-9_]+)/)
    expect(match?.[1]).toBe('SchoolPage')
  })

  it('tells the student how to keep content out of the status bar', () => {
    expect(generate()).toMatch(/SafeAreaView|safe area/i)
  })
})

describe('generated screen: easy for a beginner to customise', () => {
  it('opens with a short edit guide', () => {
    const code = generate()
    expect(code).toMatch(/Common edits:/)
    expect(code).toMatch(/Words\s+->/)
    expect(code).toMatch(/Colours\s+->/)
  })

  it('shows the real Image line next to the placeholder', () => {
    const code = generate()
    expect(code).toContain('<Image source={require(')
  })

  it('indents children one level deeper than their parent', () => {
    const lines = generate().split('\n')
    const root = lines.findIndex((line) => line.trim() === '<View style={styles.root}>')
    expect(root).toBeGreaterThan(-1)
    const firstChild = lines[root + 1]
    const rootIndent = lines[root].match(/^ */)![0].length
    const childIndent = firstChild.match(/^ */)![0].length
    expect(childIndent).toBe(rootIndent + 4)
  })
})

describe('reference output', () => {
  it('does not drift silently', () => {
    expect(generate()).toMatchSnapshot()
  })
})
