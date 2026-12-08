import { getButtonLayoutStyle, getChoiceOptions, getInputBehavior, getTextInputStyles, isChoiceInput, readScrollFlag, type CanvasConfig, type ComponentNode, type ComponentStyle } from '@/editor/componentNodeTypes';
import { childMainAxis, flexMainAxis, resolvePreferredSize, type Dimension } from '@/editor/flexSizing';

type RenderResult = {
    jsx: string;
    styleLines: string[];
};

type RenderContext = {
    counters: Record<string, number>;
    usesImagePlaceholder: boolean;
    usesTextInput: boolean;
    usesSwitch: boolean;
    usesChoice: boolean;
    stateLines: string[];
};

const INDENT = '    ';

const indent = (depth: number): string => INDENT.repeat(depth);

// Paths come from the picker as file:// URIs; the student has to move the file
// into their project assets and point at it, so we emit a placeholder + TODO.
const IMAGE_URI_PLACEHOLDER = 'YOUR_IMAGE_URL';

// These are component props in React Native, not style properties. Emitting
// them inside StyleSheet.create produces styles React Native silently ignores.
const SCROLL_VIEW_PROPS = [
    'horizontal',
    'showsVerticalScrollIndicator',
    'showsHorizontalScrollIndicator',
    'bounces',
    'nestedScrollEnabled',
] as const;

const NON_STYLE_KEYS = new Set(['layoutMode', ...SCROLL_VIEW_PROPS]);

// Text-only properties. A View/Pressable/ScrollView that receives them reads
// fine to a beginner but never renders the way the canvas looked.
const TEXT_ONLY_KEYS = new Set(['fontSize', 'fontWeight', 'color', 'textAlign']);

const invalidStyleKeys = (type: ComponentNode['type']): Set<string> => {
    if (type === 'Image') return NON_STYLE_KEYS;
    if (type === 'Text' || type === 'TextInput') return NON_STYLE_KEYS;
    return new Set([...NON_STYLE_KEYS, ...TEXT_ONLY_KEYS, 'resizeMode']);
};

const escapeString = (value: string): string =>
    value
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r?\n/g, '\\n');

const toStyleValue = (value: string | number): string =>
    typeof value === 'number' ? String(value) : `'${escapeString(value)}'`;

// JSX text cannot contain a bare `<` or `{}`. Without this, a label like
// "Total: {amount}" either fails to compile or becomes a live expression.
const toJsxText = (value: string): string =>
    /[<>{}\n]/.test(value) ? `{${toStyleValue(value)}}` : value;

const toStyleEntries = (style: ComponentStyle, type: ComponentNode['type']): string[] => {
    const invalid = invalidStyleKeys(type);
    return Object.entries(style)
        .filter(([key, value]) => value !== undefined && !invalid.has(key))
        .map(([key, value]) => `        ${key}: ${toStyleValue(value as string | number)},`);
};

const styleNameFor = (type: ComponentNode['type'], context: RenderContext): string => {
    const prefix = type === 'ScrollView' ? 'scroll' : type.toLowerCase();
    context.counters[prefix] = (context.counters[prefix] ?? 0) + 1;
    return `${prefix}${context.counters[prefix]}`;
};

const styleBlock = (styleName: string, entries: string[]): string[] =>
    entries.length ? [`    ${styleName}: {`, ...entries, '    },'] : [];

const scrollViewProps = (style: ComponentStyle): string =>
    SCROLL_VIEW_PROPS.map((key) => {
        const value = readScrollFlag(style[key]);
        return value === undefined ? '' : ` ${key}={${value}}`;
    }).join('');

function renderTextInput(node: ComponentNode, styleName: string, pad: string): RenderResult {
    const { box, field } = getTextInputStyles(node.style);
    const fieldName = `${styleName}Field`;
    const boxLines = [...toStyleEntries(box, 'View'), '        gap: 4,'];
    const fieldLines = toStyleEntries({ ...field, minHeight: node.inputKind === 'multiline' ? 88 : 44 }, 'TextInput');
    if (node.inputKind === 'multiline') fieldLines.push("        textAlignVertical: 'top',");
    if (node.disabled) fieldLines.push('        opacity: 0.5,');
    const label = node.content ? `<Text>{${toStyleValue(`${node.content}${node.required ? ' *' : ''}`)}}</Text>` : '';
    const stringProp = (name: string, value: string) => ` ${name}={${toStyleValue(value)}}`;
    const props = [
        stringProp('accessibilityLabel', node.content || node.placeholder || 'Text input'),
        node.required ? stringProp('accessibilityHint', 'Required') : '',
        node.placeholder ? stringProp('placeholder', node.placeholder) : '',
        stringProp('placeholderTextColor', '#6B7280'),
        stringProp('underlineColorAndroid', 'transparent'),
        ...Object.entries(getInputBehavior(node.inputKind)).flatMap(([name, value]) => {
            if (typeof value === 'string') return [stringProp(name, value)];
            return value === true ? [` ${name}`] : [];
        }),
        node.disabled ? ' editable={false} accessibilityState={{ disabled: true }}' : '',
    ].join('');
    return {
        jsx: [
            `${pad}<View style={styles.${styleName}}>`,
            ...(label ? [`${pad}${INDENT}${label}`] : []),
            `${pad}${INDENT}<TextInput${props} style={styles.${fieldName}} />`,
            `${pad}</View>`,
        ].join('\n'),
        styleLines: [...styleBlock(styleName, boxLines), ...styleBlock(fieldName, fieldLines)],
    };
}

function renderChoiceInput(node: ComponentNode, kind: 'checkbox' | 'radio' | 'switch', name: string, pad: string, context: RenderContext): RenderResult {
    const { box, field } = getTextInputStyles(node.style);
    const { color, fontSize, fontWeight, textAlign, ...frame } = field;
    const title = `${node.content || (kind === 'radio' ? 'Choose an option' : kind === 'switch' ? 'Switch' : 'Checkbox')}${node.required ? ' *' : ''}`;
    const child = `${pad}${INDENT}`;
    const row = `${child}${INDENT}`;
    const content = `${row}${INDENT}`;
    const text = (label: string) => `<Text style={styles.${name}Label}>{${toStyleValue(label)}}</Text>`;
    const setter = `set${name[0].toUpperCase()}${name.slice(1)}`;
    const disabled = node.disabled ? ' disabled' : '';
    const checkedState = node.disabled ? ', disabled: true' : '';
    const boxEntries = toStyleEntries(box, 'View');

    context.usesChoice = true;
    if (kind === 'switch') context.usesSwitch = true;
    const initialState = { radio: '<string | null>(null)', checkbox: '<string[]>([])', switch: '(false)' };
    context.stateLines.push(`    const [${name}, ${setter}] = React.useState${initialState[kind]};`);

    const rows = kind === 'switch' ? [
        `${row}<View style={styles.choiceRow}>`,
        `${content}<Switch value={${name}} onValueChange={${setter}} accessibilityLabel={${toStyleValue(title)}}${disabled} />`,
        `${content}${text(title)}`,
        `${row}</View>`,
    ] : getChoiceOptions(node).flatMap(({ id, label }, index) => {
        const option = toStyleValue(id);
        const displayLabel = `${label.trim() || `Option ${index + 1}`}${kind === 'checkbox' && node.required ? ' *' : ''}`;
        const selected = kind === 'radio' ? `${name} === ${option}` : `${name}.includes(${option})`;
        const onPress = kind === 'radio' ? `${setter}(${option})`
            : `${setter}((checked) => checked.includes(${option}) ? checked.filter((id) => id !== ${option}) : [...checked, ${option}])`;
        const markStyle = kind === 'radio' ? 'styles.radioMark' : `${selected} && styles.choiceChecked`;
        const indicator = kind === 'radio' ? '<View style={styles.radioDot} />' : '<Text style={styles.choiceCheck}>✓</Text>';
        return [
            `${row}<Pressable style={styles.choiceRow} accessibilityRole="${kind}" accessibilityLabel={${toStyleValue(displayLabel)}}`,
            `${content}accessibilityState={{ checked: ${selected}${checkedState} }} aria-checked={${selected}}${disabled} onPress={() => ${onPress}}>`,
            `${content}<View style={[styles.choiceMark, ${markStyle}]}>{${selected} && ${indicator}}</View>`,
            `${content}${text(displayLabel)}`,
            `${row}</Pressable>`,
        ];
    });
    return {
        jsx: [
            `${pad}<View${boxEntries.length ? ` style={styles.${name}}` : ''}>`,
            `${child}<View style={styles.${name}Frame}${kind === 'radio' ? ` accessibilityRole="radiogroup" accessibilityLabel={${toStyleValue(title)}}` : ''}>`,
            ...(kind === 'radio' ? [`${row}${text(title)}`] : []),
            ...rows,
            `${child}</View>`,
            `${pad}</View>`,
        ].join('\n'),
        styleLines: [
            ...styleBlock(name, boxEntries),
            ...styleBlock(`${name}Frame`, [...toStyleEntries(frame, 'View'), ...(node.disabled ? ['        opacity: 0.5,'] : [])]),
            ...styleBlock(`${name}Label`, toStyleEntries({ color, fontSize, fontWeight, textAlign, flexShrink: 1 }, 'Text')),
        ],
    };
}

const renderNode = (sourceNode: ComponentNode, context: RenderContext, depth: number, parentAxis: Dimension): RenderResult => {
    const node = { ...sourceNode, style: resolvePreferredSize(sourceNode.style, parentAxis) };
    const styleName = styleNameFor(node.type, context);
    if (node.type === 'TextInput') {
        if (isChoiceInput(node.inputKind)) return renderChoiceInput(node, node.inputKind, styleName, indent(depth), context);
        context.usesTextInput = true;
        return renderTextInput(node, styleName, indent(depth));
    }
    const style = node.type === 'Button' ? { ...node.style, ...getButtonLayoutStyle(node.style) } : node.style;
    const entries = toStyleEntries(style, node.type);
    const styleLines = styleBlock(styleName, entries);
    const styleAttr = entries.length ? ` style={styles.${styleName}}` : '';
    const pad = indent(depth);
    const childPad = indent(depth + 1);

    if (node.type === 'View') {
        const children = (node.children ?? []).map((child) => renderNode(child, context, depth + 1, childMainAxis(node)));
        const childrenJsx = children.map((child) => child.jsx).join('\n');
        return {
            jsx: childrenJsx
                ? `${pad}<View${styleAttr}>\n${childrenJsx}\n${pad}</View>`
                : `${pad}<View${styleAttr} />`,
            styleLines: [...styleLines, ...children.flatMap((child) => child.styleLines)],
        };
    }

    if (node.type === 'Text') {
        return {
            jsx: `${pad}<Text${styleAttr}>${toJsxText(node.content ?? 'Text')}</Text>`,
            styleLines,
        };
    }

    if (node.type === 'Button') {
        const labelStyleName = `${styleName}Label`;
        return {
            jsx:
                `${pad}<Pressable${styleAttr} onPress={() => { /* TODO: handle the press */ }}>\n` +
                `${childPad}<Text style={styles.${labelStyleName}}>${toJsxText(node.content ?? 'Button')}</Text>\n` +
                `${pad}</Pressable>`,
            styleLines: [
                ...styleLines,
                `    ${labelStyleName}: {`,
                `        color: ${toStyleValue(node.style.color ?? '#FFFFFF')},`,
                `        fontSize: ${toStyleValue(node.style.fontSize ?? 14)},`,
                `        fontWeight: ${toStyleValue(node.style.fontWeight ?? '600')},`,
                `        textAlign: ${toStyleValue(node.style.textAlign ?? 'center')},`,
                '    },',
            ],
        };
    }

    if (node.type === 'ScrollView') {
        const children = (node.children ?? []).map((child) => renderNode(child, context, depth + 1, childMainAxis(node)));
        const childrenJsx = children.map((child) => child.jsx).join('\n');
        const props = scrollViewProps(node.style);
        return {
            jsx: childrenJsx
                ? `${pad}<ScrollView${styleAttr}${props}>\n${childrenJsx}\n${pad}</ScrollView>`
                : `${pad}<ScrollView${styleAttr}${props} />`,
            styleLines: [...styleLines, ...children.flatMap((child) => child.styleLines)],
        };
    }

    const source = node.content?.trim();
    if (!source) {
        context.usesImagePlaceholder = true;
        // Rendered as a plain View, so Image-only keys (resizeMode) must not leak.
        const placeholderEntries = toStyleEntries(node.style, 'View');
        const placeholderAttr = placeholderEntries.length
            ? ` style={[styles.${styleName}, styles.imagePlaceholder]}`
            : ' style={styles.imagePlaceholder}';
        return {
            jsx:
                `${pad}{/* TODO: swap this placeholder for a real image */}\n` +
                `${pad}{/* <Image source={require('./assets/your-image.png')} style={styles.${styleName}} /> */}\n` +
                `${pad}<View${placeholderAttr}>\n` +
                `${childPad}<Text style={styles.imagePlaceholderText}>Image</Text>\n` +
                `${pad}</View>`,
            styleLines: styleBlock(styleName, placeholderEntries),
        };
    }

    if (source.startsWith('file://')) {
        return {
            jsx:
                `${pad}{/* TODO: move the image into your project and set its source */}\n` +
                `${pad}<Image source={{ uri: '${IMAGE_URI_PLACEHOLDER}' }}${styleAttr} />`,
            styleLines,
        };
    }

    return {
        jsx: `${pad}<Image source={{ uri: '${escapeString(source)}' }}${styleAttr} />`,
        styleLines,
    };
};

// "school-page.tsx" -> "SchoolPage", "Untitled Screen" -> "UntitledScreen".
// Exported components must be PascalCase or JSX treats them as host tags.
const toComponentName = (name: string): string => {
    const pascal = name
        .replace(/\.(tsx?|jsx?)$/i, '')
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join('');

    if (!pascal) return 'GeneratedScreen';
    return /^[a-zA-Z]/.test(pascal) ? pascal : `Screen${pascal}`;
};

export const convertTreeToReactNativeCode = (
    componentTree: ComponentNode[],
    canvasConfig: CanvasConfig,
    screenName: string = 'GeneratedScreen',
): string => {
    const context: RenderContext = { counters: {}, usesImagePlaceholder: false, usesTextInput: false, usesSwitch: false, usesChoice: false, stateLines: [] };
    // Root children sit inside <View style={styles.root}>, so they start one level deeper.
    const rendered = componentTree.map((node) => renderNode(node, context, 3, flexMainAxis(canvasConfig.style.flexDirection)));
    const treeJsx = rendered.map((node) => node.jsx).join('\n');
    const nodeStyleLines = rendered.flatMap((node) => node.styleLines);

    const rootStyles = [
        '    root: {',
        '        flex: 1,',
        `        flexDirection: ${toStyleValue(canvasConfig.style.flexDirection)},`,
        `        justifyContent: ${toStyleValue(canvasConfig.style.justifyContent)},`,
        `        alignItems: ${toStyleValue(canvasConfig.style.alignItems)},`,
        `        flexWrap: ${toStyleValue(canvasConfig.style.flexWrap)},`,
        `        backgroundColor: ${toStyleValue(canvasConfig.style.backgroundColor)},`,
        ...(canvasConfig.style.gap !== undefined ? [`        gap: ${canvasConfig.style.gap},`] : []),
        ...(canvasConfig.style.padding !== undefined ? [`        padding: ${canvasConfig.style.padding},`] : []),
        '    },',
        ...(context.usesChoice ? [
            "    choiceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },",
            "    choiceMark: { width: 20, height: 20, borderWidth: 1.5, borderColor: '#202020', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },",
            "    choiceChecked: { backgroundColor: '#202020' },",
            "    choiceCheck: { color: '#FFFFFF', fontSize: 14, lineHeight: 16 },",
            '    radioMark: { borderRadius: 10 },',
            "    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#202020' },",
        ] : []),
        ...(context.usesImagePlaceholder
            ? [
                  '    imagePlaceholder: {',
                  '        justifyContent: \'center\',',
                  '        alignItems: \'center\',',
                  '        borderWidth: 1,',
                  '        borderStyle: \'dashed\',',
                  '        borderColor: \'#9CA3AF\',',
                  '        backgroundColor: \'#F3F4F6\',',
                  '    },',
                  '    imagePlaceholderText: {',
                  '        color: \'#6B7280\',',
                  '        fontSize: 12,',
                  '        fontWeight: \'600\',',
                  '    },',
              ]
            : []),
    ];

    return [
        '// Generated by MakeUI. This is a normal React Native file — edit anything.',
        '//',
        '// Common edits:',
        '//   1. Words    -> change the text inside the <Text> tags',
        '//   2. Colours  -> every colour lives in the styles block at the bottom',
        '//   3. Image    -> replace the dashed placeholder with the <Image> line above it',
        '//   4. Button   -> replace the TODO inside onPress',
        '//',
        '// Render this inside <SafeAreaView> from react-native-safe-area-context',
        '// (or add paddingTop) so the content clears the status bar.',
        'import React from \'react\';',
        `import { Image, Pressable, ScrollView, StyleSheet, ${context.usesSwitch ? 'Switch, ' : ''}Text, ${context.usesTextInput ? 'TextInput, ' : ''}View } from 'react-native';`,
        '',
        `export default function ${toComponentName(screenName)}() {`,
        ...context.stateLines,
        '    return (',
        '        <View style={styles.root}>',
        treeJsx || '            {/* Empty canvas */}',
        '        </View>',
        '    );',
        '}',
        '',
        'const styles = StyleSheet.create({',
        ...rootStyles,
        ...nodeStyleLines,
        '});',
        '',
    ].join('\n');
};
