export type ComponentType = 'View' | 'Text' | 'Button' | 'Image' | 'ScrollView' | 'TextInput';
export type LayoutMode = 'flex';
export const INPUT_TYPE_LABELS = {
    text: 'Text', email: 'Email', number: 'Number', password: 'Password', multiline: 'Multiline',
    checkbox: 'Checkbox', radio: 'Radio group', switch: 'Switch',
} as const;
export type InputKind = keyof typeof INPUT_TYPE_LABELS;
const DEFAULT_RADIO_OPTIONS = 'Option 1\nOption 2';
export type ChoiceOption = { id: string; label: string };

export function isChoiceInput(kind?: InputKind): kind is 'checkbox' | 'radio' | 'switch' {
    return kind === 'checkbox' || kind === 'radio' || kind === 'switch';
}

export function getChoiceOptions(node: Pick<ComponentNode, 'inputKind' | 'content' | 'options' | 'optionsText'>): ChoiceOption[] {
    if (node.options?.length) return node.options;
    const labels = node.inputKind === 'radio'
        ? [...new Set((node.optionsText ?? DEFAULT_RADIO_OPTIONS).split(/\r?\n/).map((option) => option.trim()).filter(Boolean))]
        : [node.content || 'Checkbox'];
    return (labels.length ? labels : ['Option 1']).map((label, index) => ({ id: `option-${index + 1}`, label }));
}

export function getInputBehavior(kind?: InputKind) {
    return {
        keyboardType: kind === 'email' ? 'email-address' as const : kind === 'number' ? 'numeric' as const : undefined,
        secureTextEntry: kind === 'password',
        multiline: kind === 'multiline',
        autoCapitalize: kind === 'email' || kind === 'password' ? 'none' as const : undefined,
    };
}

export interface ComponentStyle {
    width?: number | string;
    height?: number | string;
    minWidth?: number;
    minHeight?: number;
    maxWidth?: number | '100%';
    maxHeight?: number | '100%';
    preferredWidth?: boolean;
    preferredHeight?: boolean;
    flex?: number;
    flexGrow?: number;
    flexShrink?: number;
    flexBasis?: number | string;
    flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
    justifyContent?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
    alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
    alignSelf?: 'auto' | 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
    flexWrap?: 'wrap' | 'nowrap';
    gap?: number;
    rowGap?: number;
    columnGap?: number;
    margin?: number;
    marginTop?: number;
    marginRight?: number;
    marginBottom?: number;
    marginLeft?: number;
    padding?: number;
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    borderRadius?: number;
    borderWidth?: number;
    borderColor?: string;
    backgroundColor?: string;
    resizeMode?: 'center' | 'contain' | 'stretch' | 'repeat' | 'cover';
    fontSize?: number;
    fontWeight?: 'normal' | 'bold' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    color?: string;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    layoutMode?: LayoutMode;
    horizontal?: boolean;
    showsVerticalScrollIndicator?: boolean;
    showsHorizontalScrollIndicator?: boolean;
    bounces?: boolean;
    nestedScrollEnabled?: boolean;
}

// Older project files saved some scroll switches as strings.
export function readScrollFlag(value: unknown): boolean | undefined {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return undefined;
}

export interface ComponentNode {
    id: string;
    type: ComponentType;
    x: number;
    y: number;
    style: ComponentStyle;
    content?: string;
    inputKind?: InputKind;
    placeholder?: string;
    options?: ChoiceOption[];
    optionsText?: string;
    required?: boolean;
    disabled?: boolean;
    children?: ComponentNode[];
}

export function getTextInputStyles(style: ComponentStyle) {
    const {
        color, fontSize, fontWeight, textAlign, padding, paddingTop, paddingRight, paddingBottom,
        paddingLeft, borderWidth, borderColor, borderRadius, backgroundColor, ...box
    } = style;
    return {
        box,
        field: { color, fontSize, fontWeight, textAlign, padding, paddingTop, paddingRight, paddingBottom,
            paddingLeft, borderWidth, borderColor, borderRadius, backgroundColor, flexGrow: 1, minHeight: 44 },
    };
}

export type Rect = { x: number; y: number; width: number; height: number };

export interface CanvasConfig {
    layoutMode: LayoutMode;
    style: {
        flexDirection: 'row' | 'column';
        justifyContent: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
        alignItems: 'flex-start' | 'center' | 'flex-end' | 'stretch';
        flexWrap: 'nowrap' | 'wrap';
        gap?: number;
        padding?: number;
        backgroundColor: string;
    };
}

export type HistorySnapshot = { componentTree: ComponentNode[]; canvasConfig: CanvasConfig };

export interface CanvasState {
    fileSession: number;
    currentFileId: number | null;
    currentFileName: string;
    currentProjectId: number | null;
    componentTree: ComponentNode[];
    selectedID: string | null;
    hoveredParentID: string | null;
    // On-screen bar showing where a dragged node will land among its siblings; null when no reorder would happen.
    reorderPreview: Rect | null;
    // Undo/redo history for the open screen. Each entry is the tree and canvas settings before or after a step.
    past: HistorySnapshot[];
    future: HistorySnapshot[];
    canvasBounds: Rect | null;
    measureRequest: number;
    // Absolute on-screen rectangles keyed by node id.
    // Drag preview uses these measurements to decide which View is under the finger.
    layoutBounds: Record<string, Rect>;
    canvasConfig: CanvasConfig;

    setCurrentFileName: (fileName: string) => void;
    setCurrentProjectId: (projectId: number | null) => void;
    startNewFile: (projectId?: number, fileName?: string) => void;
    loadFile: (file: {
        id: number;
        projectId?: number | null;
        fileName: string;
        componentTree: ComponentNode[];
        canvasConfig: CanvasConfig;
    }) => void;
    markFileSaved: (id: number, fileName: string) => void;
    selectNode: (id: string | null) => void;
    selectParentNode: (id: string) => void;
    addNode: (node: Omit<ComponentNode, 'id'>) => void;
    duplicateNode: (id: string) => void;
    moveNodeBy: (id: string, offset: -1 | 1) => void;
    moveNodeOutOfParent: (id: string) => void;
    deleteNode: (id: string | null) => void;
    editNode: (id: string, updates: Partial<Omit<ComponentNode, 'id'>>) => void;
    updateNodeLayout: (id: string, rect: Rect) => void;
    // Returns the best candidate parent under the pointer during a drag.
    previewDropTarget: (id: string, pageX: number, pageY: number) => string | null;
    // Shows where the node would land among its siblings at this point, or hides the bar.
    previewReorder: (id: string, pageX: number, pageY: number) => void;
    clearDropTarget: () => void;
    // Places the node where the finger was released: inside a View, on the canvas, or in its order among siblings.
    moveNodeToPoint: (id: string, pageX: number, pageY: number) => boolean;
    setCanvasBounds: (rect: Rect) => void;
    requestMeasure: () => void;
    undo: () => void;
    redo: () => void;
    updateCanvasConfig: (updates: { layoutMode?: LayoutMode; style?: Partial<CanvasConfig['style']> }) => void;
    replaceTree: (newTree: ComponentNode[]) => void;
}
