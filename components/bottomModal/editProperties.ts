import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import { isChoiceInput, type ComponentType, type InputKind } from '@/editor/componentNodeTypes';

type OptionIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type PropertyFieldType = 'number' | 'color' | 'select' | 'toggle' | 'text' | 'imagePicker' | 'choiceOptions';

export type PropertyField = {
    label: string;
    key: string;
    type: PropertyFieldType;
    options?: string[];
    optionLabels?: Record<string, string>;
    // Shows the options as an icon row, so every option is visible at once.
    optionIcons?: Record<string, OptionIcon>;
    defaultValue?: string;
    searchTerms?: string;
    hint?: string;
    description?: string;
    defaultOn?: boolean;
};

export type PropertyGroup = {
    title: string;
    fields: PropertyField[];
    collapsed?: boolean;
};

export type PropertySection = {
    header: string;
    groups: PropertyGroup[];
};

const SIZE: PropertyGroup = {
    title: 'Size',
    fields: [
        { label: 'Width', key: 'width', type: 'number', hint: 'Auto' },
        { label: 'Height', key: 'height', type: 'number', hint: 'Auto' },
    ],
};

const SIZING_MODE: PropertyGroup = {
    title: 'Sizing mode',
    fields: ['width', 'height'].map((axis) => ({
        label: `${axis === 'width' ? 'Width' : 'Height'} mode`, key: `${axis}Mode`, type: 'select',
        options: ['fit', 'fill', 'preferred', 'fixed'], searchTerms: 'fit content fill available space responsive preferred fixed size',
    })),
};

const ALIGN_ITEMS = ['flex-start', 'center', 'flex-end', 'stretch', 'baseline'];

const ARRANGE_CHILDREN: PropertyGroup = {
    title: 'Arrange children',
    fields: [
        {
            label: 'Stack direction', key: 'flexDirection', type: 'select',
            options: ['column', 'row', 'column-reverse', 'row-reverse'],
            optionLabels: {
                column: 'Vertical', row: 'Horizontal',
                'column-reverse': 'Vertical reversed', 'row-reverse': 'Horizontal reversed',
            },
            defaultValue: 'column',
        },
        { label: 'Distribute children', description: 'Along the selected direction', key: 'justifyContent', type: 'select', options: ['flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly'], searchTerms: 'justify main axis alignment' },
        {
            label: 'Align children', description: 'Across the selected direction', key: 'alignItems', type: 'select', options: ALIGN_ITEMS, searchTerms: 'cross axis alignment',
            optionLabels: { 'flex-start': 'Start', center: 'Center', 'flex-end': 'End', stretch: 'Stretch', baseline: 'Baseline' },
            optionIcons: {
                'flex-start': 'format-align-left', center: 'format-align-center', 'flex-end': 'format-align-right',
                stretch: 'format-align-justify', baseline: 'format-text',
            },
        },
        { label: 'Gap between items', key: 'gap', type: 'number', hint: '0', searchTerms: 'space between children' },
    ],
};

const SPACING: PropertyGroup = {
    title: 'Spacing',
    fields: [
        { label: 'Padding', description: 'Space inside the component', key: 'padding', type: 'number', searchTerms: 'space inside' },
        { label: 'Margin', description: 'Space outside the component', key: 'margin', type: 'number', searchTerms: 'position space outside' },
    ],
};

const SIZE_LIMITS: PropertyGroup = {
    title: 'Size limits',
    collapsed: true,
    fields: [
        { label: 'Min width', key: 'minWidth', type: 'number', searchTerms: 'minimum width' },
        { label: 'Min height', key: 'minHeight', type: 'number', searchTerms: 'minimum height' },
        { label: 'Max width', key: 'maxWidth', type: 'number', searchTerms: 'maximum width' },
        { label: 'Max height', key: 'maxHeight', type: 'number', searchTerms: 'maximum height' },
    ],
};

const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const SPACING_BY_SIDE: PropertyGroup = {
    title: 'Spacing by side',
    collapsed: true,
    fields: ['padding', 'margin'].flatMap((kind) =>
        SIDES.map((side): PropertyField => ({
            label: `${kind === 'padding' ? 'Padding' : 'Margin'} ${side.toLowerCase()}`,
            key: `${kind}${side}`,
            type: 'number',
        }))
    ),
};

const FLEX_SIZING: PropertyGroup = {
    title: 'Flex sizing and alignment',
    collapsed: true,
    fields: [
        { label: 'Flex', key: 'flex', type: 'number', searchTerms: 'fill available space' },
        { label: 'Flex grow', key: 'flexGrow', type: 'number' },
        { label: 'Flex shrink', key: 'flexShrink', type: 'number' },
        { label: 'Flex basis', key: 'flexBasis', type: 'text', hint: 'e.g. 50%' },
        { label: 'Align self', key: 'alignSelf', type: 'select', options: ['auto', ...ALIGN_ITEMS] },
    ],
};

const WRAP_AND_GAPS: PropertyGroup = {
    title: 'Wrapping and individual gaps',
    collapsed: true,
    fields: [
        { label: 'Wrap children', key: 'flexWrap', type: 'select', options: ['nowrap', 'wrap'] },
        { label: 'Row gap', key: 'rowGap', type: 'number' },
        { label: 'Column gap', key: 'columnGap', type: 'number' },
    ],
};

const BORDER: PropertySection = {
    header: 'Border',
    groups: [{
        title: 'Border',
        fields: [
            { label: 'Corner radius', key: 'borderRadius', type: 'number', searchTerms: 'rounded corners' },
            { label: 'Border width', key: 'borderWidth', type: 'number' },
            { label: 'Border color', key: 'borderColor', type: 'color' },
        ],
    }],
};

const BACKGROUND: PropertySection = {
    header: 'Background',
    groups: [{ title: 'Background', fields: [{ label: 'Background color', key: 'backgroundColor', type: 'color', searchTerms: 'fill' }] }],
};

const TEXT_APPEARANCE: PropertyField[] = [
    { label: 'Font size', key: 'fontSize', type: 'number' },
    { label: 'Font weight', key: 'fontWeight', type: 'select', options: ['300', '400', '500', '600', '700', '800', '900'], searchTerms: 'bold light' },
    { label: 'Text color', key: 'color', type: 'color' },
    { label: 'Text alignment', key: 'textAlign', type: 'select', options: ['left', 'center', 'right', 'justify'] },
];

const COMPONENT_PROPERTIES: Partial<Record<ComponentType, PropertySection>> = {
    TextInput: {
        header: 'Input',
        groups: [{
            title: 'Input',
            fields: [
                { label: 'Input type', key: 'inputKind', type: 'select' },
                { label: 'Label', key: 'content', type: 'text', hint: 'Field label' },
                { label: 'Placeholder', key: 'placeholder', type: 'text', hint: 'Example input' },
                { label: 'Options', key: 'options', type: 'choiceOptions' },
                { label: 'Required', key: 'required', type: 'toggle' },
                { label: 'Disabled', key: 'disabled', type: 'toggle' },
                ...TEXT_APPEARANCE,
            ],
        }],
    },
    Text: {
        header: 'Text',
        groups: [{
            title: 'Text',
            fields: [{ label: 'Content', key: 'content', type: 'text', hint: 'Enter text' }, ...TEXT_APPEARANCE],
        }],
    },
    Button: {
        header: 'Label',
        groups: [{
            title: 'Label',
            fields: [{ label: 'Button text', key: 'content', type: 'text', hint: 'Enter a label' }, ...TEXT_APPEARANCE],
        }],
    },
    Image: {
        header: 'Image',
        groups: [{
            title: 'Image',
            fields: [
                { label: 'Pick image', key: 'content', type: 'imagePicker', searchTerms: 'photo source upload' },
                { label: 'Image fit', key: 'resizeMode', type: 'select', options: ['cover', 'contain', 'stretch', 'center', 'repeat'], searchTerms: 'resize crop' },
            ],
        }],
    },
    ScrollView: {
        header: 'Scrolling',
        groups: [{
            title: 'Scrolling',
            fields: [
                { label: 'Scroll horizontally', key: 'horizontal', type: 'toggle', searchTerms: 'direction horizontal vertical' },
                { label: 'Vertical scroll indicator', key: 'showsVerticalScrollIndicator', type: 'toggle', defaultOn: true, searchTerms: 'show scrollbar' },
                { label: 'Horizontal scroll indicator', key: 'showsHorizontalScrollIndicator', type: 'toggle', defaultOn: true, searchTerms: 'show scrollbar' },
                { label: 'Bounce at edges', description: 'On iOS', key: 'bounces', type: 'toggle', defaultOn: true, searchTerms: 'bounce overscroll ios' },
            ],
        }],
    },
};

export function getPropertiesForComponent(type: ComponentType, inputKind?: InputKind): PropertySection[] {
    const componentSection = COMPONENT_PROPERTIES[type];
    const isContainer = type === 'View' || type === 'ScrollView';
    const layout: PropertySection = {
        header: 'Layout',
        groups: [
            SIZE,
            SIZING_MODE,
            ...(isContainer ? [ARRANGE_CHILDREN] : []),
            SPACING,
            SIZE_LIMITS,
            SPACING_BY_SIDE,
            FLEX_SIZING,
            ...(isContainer ? [WRAP_AND_GAPS] : []),
        ],
    };

    const sections = [...(componentSection ? [componentSection] : []), layout, BORDER, BACKGROUND];
    if (type !== 'TextInput') return sections;
    return sections.map((section) => section.header === 'Input' ? {
        ...section,
        groups: section.groups.map((group) => ({ ...group, fields: group.fields.filter(({ key }) => {
            if (key === 'options') return inputKind === 'radio' || inputKind === 'checkbox';
            if (key === 'content' && inputKind === 'checkbox') return false;
            return key !== 'placeholder' || !isChoiceInput(inputKind);
        }) })),
    } : section);
}

const QUICK_PROPERTY_KEYS: Record<ComponentType, string[]> = {
    View: ['width', 'height', 'backgroundColor', 'borderRadius', 'flexDirection', 'gap'],
    Text: ['content', 'fontSize', 'color'],
    Button: ['content', 'fontSize', 'color', 'backgroundColor'],
    Image: ['content', 'width', 'height', 'resizeMode'],
    ScrollView: ['horizontal', 'gap'],
    TextInput: ['inputKind', 'content', 'placeholder', 'options', 'required', 'disabled'],
};

export function getQuickProperties(type: ComponentType, inputKind?: InputKind) {
    const fields = getPropertiesForComponent(type, inputKind).flatMap(({ groups }) => groups.flatMap((group) => group.fields));
    return QUICK_PROPERTY_KEYS[type].flatMap((key) => fields.filter((field) => field.key === key));
}

export function searchProperties(sections: PropertySection[], query: string) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    return sections.flatMap(({ header, groups }) => {
        const fields = groups.flatMap(({ title, fields }) =>
            fields.filter(({ label, key, searchTerms }) => {
                const searchable = `${header} ${title} ${label} ${key} ${searchTerms ?? ''}`.toLowerCase();
                return words.every((word) => searchable.includes(word));
            })
        );
        return fields.length ? [{ header, fields }] : [];
    });
}
