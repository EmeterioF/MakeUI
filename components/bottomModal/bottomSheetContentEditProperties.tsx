import { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, type ScrollView } from 'react-native';
import { BottomSheetScrollView, useBottomSheet } from '@gorhom/bottom-sheet';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import { getPropertiesForComponent, getQuickProperties, searchProperties, type PropertyField, type PropertyGroup } from '@/components/bottomModal/editProperties';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { colors } from '@/constants/theme';
import { usePropertyEditor } from '@/components/bottomModal/editProperties/usePropertyEditor';
import { PropertyFieldInput } from '@/components/bottomModal/editProperties/PropertyFieldInput';
import type { ComponentType } from '@/editor/componentNodeTypes';

type Props = {
    onBack: () => void;
    onDelete: () => void;
    onDuplicate: () => void;
};

const COMPONENT_LABELS: Record<ComponentType, string> = {
    View: 'View', Text: 'Text', Button: 'Button', Image: 'Image', ScrollView: 'Scroll view',
};

export default function BottomSheetContentEditProperties(props: Props) {
    const editor = usePropertyEditor();
    if (!editor.selectedNode) return <View style={styles.scrollContent} />;

    return <PropertiesSheet key={editor.selectedNode.id} type={editor.selectedNode.type} editor={editor} {...props} />;
}

function PropertiesSheet({ type, editor, onBack, onDelete, onDuplicate }: Props & {
    type: ComponentType;
    editor: ReturnType<typeof usePropertyEditor>;
}) {
    const sections = useMemo(() => getPropertiesForComponent(type), [type]);
    const quickProperties = useMemo(() => getQuickProperties(type), [type]);
    const [showAll, setShowAll] = useState(false);
    const [activeTab, setActiveTab] = useState(sections[0].header);
    const [query, setQuery] = useState('');
    const [openGroups, setOpenGroups] = useState<string[]>([]);
    const scroll = useRef<ScrollView>(null);
    const previousSnapIndex = useRef(0);
    const { animatedIndex, expand, snapToIndex } = useBottomSheet();
    const activeSection = sections.find((section) => section.header === activeTab) ?? sections[0];
    const isSearching = showAll && query.trim().length > 0;
    const results = isSearching ? searchProperties(sections, query) : [];

    const changeQuery = (text: string) => {
        setQuery(text);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };

    const toggleDetails = () => {
        setShowAll(!showAll);
        if (showAll) {
            setQuery('');
            snapToIndex(previousSnapIndex.current);
        } else {
            previousSnapIndex.current = Math.max(0, Math.round(animatedIndex.get()));
            expand();
        }
        scroll.current?.scrollTo({ y: 0, animated: false });
    };

    const renderField = (field: PropertyField) => (
        <View key={field.key} style={[styles.propertyRow, !showAll && styles.quickPropertyRow]}>
            <View style={styles.propertyLabelGroup}>
                <Text style={styles.propertyLabel}>{field.label}</Text>
                {showAll && field.description && <Text style={styles.propertyDescription}>{field.description}</Text>}
            </View>
            <PropertyFieldInput
                item={field}
                compact={!showAll}
                value={editor.getValue(field.key)}
                onChange={editor.handleChange}
                onStep={editor.stepValue}
            />
        </View>
    );

    function renderGroup(group: PropertyGroup, showHeading: boolean) {
        const expanded = !group.collapsed || openGroups.includes(group.title);
        const configured = group.collapsed && !expanded
            ? group.fields.map((field) => ({ label: field.label, value: editor.getValue(field.key) }))
                .filter(({ value }) => value !== '')
            : [];
        const first = configured[0];
        const summary = first && `${first.label}: ${first.value}${configured.length > 1 ? ` · +${configured.length - 1} more` : ''}`;

        return (
            <View key={group.title}>
                {group.collapsed ? (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={summary ? `${group.title}. ${summary}` : group.title}
                        aria-expanded={expanded}
                        accessibilityState={{ expanded }}
                        onPress={() => setOpenGroups((open) => expanded
                            ? open.filter((title) => title !== group.title)
                            : [...open, group.title])}
                        style={({ pressed }) => [styles.groupToggle, pressed && styles.propertyPressed]}
                    >
                        <View style={styles.groupDetails}>
                            <Text style={styles.groupTitle}>{group.title}</Text>
                            {summary && <Text style={styles.groupSummary} numberOfLines={1}>{summary}</Text>}
                        </View>
                        <Text style={styles.groupChevron} accessibilityElementsHidden importantForAccessibility="no">
                            {expanded ? '▴' : '▾'}
                        </Text>
                    </Pressable>
                ) : showHeading ? (
                    <Text accessibilityRole="header" style={styles.groupHeading}>{group.title}</Text>
                ) : null}
                {expanded && group.fields.map(renderField)}
            </View>
        );
    }

    return (
        <BottomSheetScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            stickyHeaderIndices={showAll ? [1] : []}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
        >
            <View style={styles.actionContainer}>
                <Pressable accessibilityRole="button" onPress={onBack} style={styles.buttonSecondary}>
                    <Text style={styles.buttonText}>← BACK</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={onDuplicate} style={styles.buttonSecondary}>
                    <Text style={styles.buttonText}>Duplicate</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Delete selected component" onPress={onDelete} style={styles.buttonDanger}>
                    <Text style={styles.buttonTextDanger}>Delete</Text>
                </Pressable>
            </View>

            <View style={styles.propertyNavigation}>
                <View style={styles.propertySearch}>
                    <View style={styles.propertyHeadingRow}>
                        <Text accessibilityRole="header" style={styles.propertyHeading}>{COMPONENT_LABELS[type]} properties</Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ expanded: showAll }}
                            onPress={toggleDetails}
                            style={styles.propertyModeButton}
                        >
                            <Text style={styles.propertyModeText}>{showAll ? 'Show fewer' : 'More properties'}</Text>
                        </Pressable>
                    </View>
                    {showAll && (
                        <View style={styles.searchBox}>
                            <PropertyTextInput
                                accessibilityLabel="Find a property"
                                placeholder="Find a property"
                                placeholderTextColor={colors.textSecondary}
                                autoCapitalize="none"
                                autoCorrect={false}
                                returnKeyType="search"
                                value={query}
                                onChangeText={changeQuery}
                                style={styles.searchInput}
                            />
                            {query.length > 0 && (
                                <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => changeQuery('')} style={styles.clearSearch}>
                                    <Text style={styles.clearSearchText}>×</Text>
                                </Pressable>
                            )}
                        </View>
                    )}
                </View>

                {showAll && !isSearching && (
                    <View accessibilityRole="tablist" style={styles.headerTabs}>
                        {sections.map((section) => (
                            <Pressable
                                key={section.header}
                                accessibilityRole="tab"
                                aria-selected={activeTab === section.header}
                                accessibilityState={{ selected: activeTab === section.header }}
                                onPress={() => {
                                    setActiveTab(section.header);
                                    scroll.current?.scrollTo({ y: 0, animated: false });
                                }}
                                style={[styles.tabButton, activeTab === section.header && styles.tabButtonActive]}
                            >
                                <Text style={[styles.tabText, activeTab === section.header && styles.tabTextActive]}>
                                    {section.header}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>

            {!showAll ? (
                <View>{quickProperties.map(renderField)}</View>
            ) : isSearching ? (
                results.length > 0 ? results.map(({ header, fields }) => (
                    <View key={header}>
                        <Text accessibilityRole="header" style={styles.groupHeading}>{header}</Text>
                        {fields.map(renderField)}
                    </View>
                )) : (
                    <Text accessibilityLiveRegion="polite" style={styles.emptyProperties}>
                        No matching properties. Try a name like width, padding, or color.
                    </Text>
                )
            ) : activeSection.groups.map((group) => renderGroup(group, activeSection.groups.length > 1))}
        </BottomSheetScrollView>
    );
}
