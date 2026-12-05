import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { ComponentType } from '@/editor/componentNodeTypes';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// One outline icon per property so rows can be scanned by shape, not just by label.
const PROPERTY_ICONS: Record<string, IconName> = {
    width: 'swap-horizontal-outline',
    height: 'swap-vertical-outline',
    widthMode: 'swap-horizontal-outline',
    heightMode: 'swap-vertical-outline',
    minWidth: 'resize-outline',
    maxWidth: 'resize-outline',
    minHeight: 'resize-outline',
    maxHeight: 'resize-outline',
    flexDirection: 'git-compare-outline',
    justifyContent: 'options-outline',
    alignItems: 'list-outline',
    alignSelf: 'list-outline',
    gap: 'ellipsis-horizontal',
    rowGap: 'ellipsis-horizontal',
    columnGap: 'ellipsis-horizontal',
    flexWrap: 'return-down-forward-outline',
    padding: 'contract-outline',
    margin: 'expand-outline',
    borderRadius: 'scan-outline',
    borderWidth: 'square-outline',
    borderColor: 'color-palette-outline',
    backgroundColor: 'color-fill-outline',
    content: 'create-outline',
    inputKind: 'keypad-outline',
    placeholder: 'chatbox-ellipses-outline',
    required: 'alert-circle-outline',
    disabled: 'ban-outline',
    fontSize: 'text-outline',
    fontWeight: 'reader-outline',
    color: 'color-palette-outline',
    textAlign: 'reorder-three-outline',
    resizeMode: 'resize-outline',
    horizontal: 'swap-horizontal-outline',
    showsVerticalScrollIndicator: 'eye-outline',
    showsHorizontalScrollIndicator: 'eye-outline',
    bounces: 'sync-outline',
};

export const propertyIcon = (key: string): IconName | undefined => PROPERTY_ICONS[key];

// Same icons as the toolbar's Add menu, so a component looks the same everywhere.
const COMPONENT_ICONS: Record<ComponentType, IconName> = {
    View: 'grid-outline',
    Text: 'text-outline',
    Button: 'hand-left-outline',
    Image: 'image-outline',
    ScrollView: 'reorder-four-outline',
    TextInput: 'create-outline',
};

export const componentIcon = (type: ComponentType): IconName => COMPONENT_ICONS[type];

const SECTION_ICONS: Record<string, IconName> = {
    Layout: 'layers-outline',
    Border: 'square-outline',
    Background: 'color-fill-outline',
};

export const sectionIcon = (header: string, type: ComponentType): IconName =>
    SECTION_ICONS[header] ?? COMPONENT_ICONS[type];
