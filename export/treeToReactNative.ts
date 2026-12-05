import { getInputBehavior, getTextInputStyles, readScrollFlag, type CanvasConfig, type ComponentNode, type ComponentStyle } from '@/editor/componentNodeTypes';

type RenderResult = {
    jsx: string;
    styleLines: string[];
};

type RenderContext = {
    counters: Record<string, number>;
    usesImagePlaceholder: boolean;
    usesTextInput: boolean;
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

const renderNode = (node: ComponentNode, context: RenderContext, depth = 2): RenderResult => {
    const styleName = styleNameFor(node.type, context);
    if (node.type === 'TextInput') {
        context.usesTextInput = true;
        return renderTextInput(node, styleName, indent(depth));
    }
    const entries = toStyleEntries(node.style, node.type);
    const styleLines = styleBlock(styleName, entries);
    const styleAttr = entries.length ? ` style={styles.${styleName}}` : '';
    const pad = indent(depth);
    const childPad = indent(depth + 1);

    if (node.type === 'View') {
        const children = (node.children ?? []).map((child) => renderNode(child, context, depth + 1));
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
        const children = (node.children ?? []).map((child) => renderNode(child, context, depth + 1));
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
    const context: RenderContext = { counters: {}, usesImagePlaceholder: false, usesTextInput: false };
    // Root children sit inside <View style={styles.root}>, so they start one level deeper.
    const rendered = componentTree.map((node) => renderNode(node, context, 3));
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
        `import { Image, Pressable, ScrollView, StyleSheet, Text, ${context.usesTextInput ? 'TextInput, ' : ''}View } from 'react-native';`,
        '',
        `export default function ${toComponentName(screenName)}() {`,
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
