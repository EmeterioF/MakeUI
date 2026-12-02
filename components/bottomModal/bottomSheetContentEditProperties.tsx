import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { componentIcon, propertyIcon, sectionIcon } from '@/components/bottomModal/editProperties/propertyIcons';
import { PropertyTextInput } from '@/components/bottomModal/editProperties/inputs/PropertyTextInput';
import { getPropertiesForComponent, getQuickProperties, searchProperties, type PropertyField, type PropertyGroup } from '@/components/bottomModal/editProperties';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { colors } from '@/constants/theme';
import { quickExit } from '@/constants/motion';
import { AnimatedChevron } from '@/components/common/AnimatedChevron';
import { usePropertyEditor } from '@/components/bottomModal/editProperties/usePropertyEditor';
import { PropertyFieldInput } from '@/components/bottomModal/editProperties/PropertyFieldInput';
import type { ComponentType } from '@/editor/componentNodeTypes';

type Props = {
    onBack: () => void;
    onDelete: () => void;
    onDuplicate: () => void;
    // Lets the panel grow while all properties are shown.
    onExpandChange?: (expanded: boolean) => void;
};

const COMPONENT_LABELS: Record<ComponentType, string> = {
    View: 'View', Text: 'Text', Button: 'Button', Image: 'Image', ScrollView: 'Scroll view',
};

export default function BottomSheetContentEditProperties(props: Props) {
    const editor = usePropertyEditor();
    if (!editor.selectedNode) return <View style={styles.scrollContent} />;

    return <PropertiesSheet key={editor.selectedNode.id} type={editor.selectedNode.type} editor={editor} {...props} />;
}

function PropertiesSheet({ type, editor, onBack, onDelete, onDuplicate, onExpandChange }: Props & {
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
    const activeSection = sections.find((section) => section.header === activeTab) ?? sections[0];
    const isSearching = showAll && query.trim().length > 0;
    const results = isSearching ? searchProperties(sections, query) : [];

    const changeQuery = (text: string) => {
        setQuery(text);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };

    const toggleDetails = () => {
        setShowAll(!showAll);
        if (showAll) setQuery('');
        onExpandChange?.(!showAll);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };

    const renderField = (field: PropertyField) => (
        <View key={field.key} style={[styles.propertyRow, !showAll && styles.quickPropertyRow]}>
            <View style={styles.propertyLabelGroup}>
                <View style={styles.rowIconSlot} accessibilityElementsHidden importantForAccessibility="no">
                    {propertyIcon(field.key) && <Ionicons name={propertyIcon(field.key)!} size={18} color={colors.text} />}
                </View>
                <View style={styles.propertyLabelText}>
                    <Text style={styles.propertyLabel}>{field.label}</Text>
                    {showAll && field.description && <Text style={styles.propertyDescription}>{field.description}</Text>}
                </View>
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
                        <AnimatedChevron expanded={expanded} />
                    </Pressable>
                ) : showHeading ? (
                    <Text accessibilityRole="header" style={styles.groupHeading}>{group.title}</Text>
                ) : null}
                {expanded && (group.collapsed ? (
                    // Only collapsible groups fade open: plain sections appear with the panel and should not animate every time it opens.
                    <Animated.View entering={FadeIn.duration(160)} exiting={quickExit}>
                        {group.fields.map(renderField)}
                    </Animated.View>
                ) : group.fields.map(renderField))}
            </View>
        );
    }

    return (
        <View style={styles.scroll}>
        <View style={styles.actionContainer}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={onBack}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
                <Ionicons name="chevron-back" size={24} color={colors.text} />
            </Pressable>
            <View style={styles.titleGroup}>
                <Ionicons name={componentIcon(type)} size={20} color={colors.text} />
                <Text accessibilityRole="header" numberOfLines={1} style={styles.panelTitle}>{COMPONENT_LABELS[type]} properties</Text>
            </View>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Duplicate selected component"
                onPress={onDuplicate}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
                <Ionicons name="copy-outline" size={22} color={colors.text} />
            </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete selected component"
                onPress={onDelete}
                style={({ pressed }) => [styles.iconButton, styles.iconButtonDanger, pressed && styles.pressed]}
            >
                <Ionicons name="trash-outline" size={22} color={colors.danger} />
            </Pressable>
        </View>
        <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            // Only the tabs bar (second child) stays pinned; the switch and search scroll away.
            stickyHeaderIndices={showAll && !isSearching ? [1] : []}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
        >
                <View style={styles.propertySearch}>
                    <View accessibilityRole="tablist" style={styles.modeSwitch}>
                        <Pressable
                            accessibilityRole="tab"
                            accessibilityState={{ selected: !showAll }}
                            onPress={() => { if (showAll) toggleDetails(); }}
                            style={({ pressed }) => [styles.modeSegment, !showAll && styles.modeSegmentActive, pressed && styles.pressed]}
                        >
                            <Ionicons name="flash-outline" size={16} color={!showAll ? colors.bg : colors.textSecondary} />
                            <Text style={[styles.modeText, !showAll && styles.modeTextActive]}>Essentials</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="tab"
                            accessibilityState={{ selected: showAll }}
                            onPress={() => { if (!showAll) toggleDetails(); }}
                            style={({ pressed }) => [styles.modeSegment, showAll && styles.modeSegmentActive, pressed && styles.pressed]}
                        >
                            <Ionicons name="options-outline" size={16} color={showAll ? colors.bg : colors.textSecondary} />
                            <Text style={[styles.modeText, showAll && styles.modeTextActive]}>All properties</Text>
                        </Pressable>
                    </View>
                    {showAll && (
                        <View style={styles.searchBox}>
                            <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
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
                                    <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                                </Pressable>
                            )}
                        </View>
                    )}
                </View>

            <View style={styles.navBar}>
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
                                style={({ pressed }) => [styles.tabButton, activeTab === section.header && styles.tabButtonActive, pressed && styles.pressed]}
                            >
                                <Ionicons
                                    name={sectionIcon(section.header, type)}
                                    size={16}
                                    color={activeTab === section.header ? colors.bg : colors.textSecondary}
                                />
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
        </ScrollView>
        </View>
    );
}
