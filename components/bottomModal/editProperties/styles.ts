import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';

// Touch targets stay at 44 or above; press feedback is a small scale plus fade.
const TARGET = 44;

export const editPropsStyles = StyleSheet.create({
    componentActions: {
        flexDirection: 'row', gap: 4, paddingHorizontal: 10, paddingBottom: 5,
    },
    componentAction: {
        flex: 1, minHeight: 44, paddingHorizontal: 3, gap: 3,
        alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.surface,
    },
    componentActionLabel: { fontSize: 11, fontWeight: '600' },
    componentActionDisabled: { opacity: 0.4 },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 24,
    },
    // Panel header: back, title, duplicate, delete
    actionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        gap: 4,
        backgroundColor: colors.bg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    iconButton: {
        width: TARGET,
        height: TARGET,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconButtonDanger: {
        backgroundColor: colors.dangerFill,
    },
    titleGroup: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    panelTitle: {
        flexShrink: 1,
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
    },

    // Shared buttons (colour picker dialog)
    buttonSecondary: {
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        minHeight: TARGET,
        paddingHorizontal: 18,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonPrimary: {
        backgroundColor: colors.text,
        minHeight: TARGET,
        paddingHorizontal: 18,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
    },
    buttonPrimaryText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.bg,
    },

    // Essentials / All switch, search, tabs
    propertySearch: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
        gap: 10,
    },
    modeSwitch: {
        flexDirection: 'row',
        padding: 3,
        borderRadius: 12,
        backgroundColor: colors.surface,
    },
    modeSegment: {
        flex: 1,
        minHeight: 38,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 10,
    },
    modeSegmentActive: {
        backgroundColor: colors.text,
    },
    modeText: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
    modeTextActive: {
        color: colors.bg,
    },
    searchBox: {
        minHeight: TARGET,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        backgroundColor: colors.surface,
    },
    searchInput: {
        flex: 1,
        minWidth: 0,
        paddingVertical: 8,
        fontSize: 15,
        color: colors.text,
    },
    clearSearch: {
        minHeight: TARGET,
        minWidth: TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Pinned bar under the switch and search; holds the tabs while All is shown.
    navBar: {
        backgroundColor: colors.bg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerTabs: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        paddingTop: 2,
        paddingBottom: 10,
        gap: 8,
    },
    tabButton: {
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        borderRadius: 999,
        backgroundColor: colors.surface,
    },
    tabButtonActive: {
        backgroundColor: colors.text,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '500',
        color: colors.textSecondary,
    },
    tabTextActive: {
        color: colors.bg,
    },

    // Groups
    groupHeading: {
        color: colors.textSecondary,
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 0.4,
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 6,
        backgroundColor: colors.bg,
    },
    groupToggle: {
        minHeight: 52,
        paddingVertical: 10,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderBottomWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bg,
    },
    propertyPressed: {
        backgroundColor: colors.selected,
    },
    groupDetails: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    groupTitle: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
    },
    groupSummary: {
        color: colors.textSecondary,
        fontSize: 12,
    },
    emptyProperties: {
        padding: 16,
        color: colors.textSecondary,
        fontSize: 14,
    },

    // Property rows
    propertyRow: {
        minHeight: 56,
        flexDirection: 'row',
        // Top-aligned so the label stays beside its control when a select expands.
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: 'transparent',
    },
    quickPropertyRow: {
        minHeight: 60,
    },
    propertyLabelGroup: {
        flex: 1,
        minWidth: 0,
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    rowIconSlot: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
    },
    propertyLabelText: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    propertyLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.text,
    },
    propertyDescription: {
        fontSize: 12,
        color: colors.textSecondary,
    },

    // Inputs
    input: {
        minWidth: 120,
        minHeight: 40,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        fontSize: 14,
        color: colors.text,
        backgroundColor: colors.surface,
        textAlign: 'right',
    },
    quickNumber: {
        minWidth: 96,
        minHeight: 44,
        paddingHorizontal: 12,
        textAlign: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        fontSize: 14,
        color: colors.text,
    },
    inputSmall: {
        width: 64,
        minHeight: 40,
        paddingHorizontal: 6,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        fontSize: 14,
        textAlign: 'center',
        color: colors.text,
        backgroundColor: colors.surface,
    },
    stepContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    stepBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    resetBtn: {
        width: 36,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Colour swatch and picker dialog
    colorPickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.12)',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 8,
    },
    colorPickerContainer: {
        backgroundColor: colors.bg,
        borderRadius: 20,
        padding: 16,
        width: '88%',
        maxWidth: 340,
        maxHeight: '92%',
    },
    colorPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    colorPickerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    colorPickerActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
        marginTop: 14,
    },
    colorButton: {
        minWidth: 84,
        height: 44,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    colorValue: {
        fontSize: 11,
        fontWeight: '600',
        // White on a dark backing so the hex label reads on any swatch colour.
        color: '#FFFFFF',
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },

    // Select
    selectButton: {
        minWidth: 120,
        minHeight: 44,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        backgroundColor: colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectButtonText: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
    },
    selectDropdown: {
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        marginTop: 6,
        overflow: 'hidden',
    },
    selectOption: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    selectOptionActive: {
        backgroundColor: colors.selected,
    },
    iconChoiceRow: {
        flexDirection: 'row',
        gap: 4,
    },
    iconChoice: {
        width: 30,
        height: 30,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
    },
    iconChoiceActive: {
        backgroundColor: colors.text,
    },
    selectOptionText: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    selectOptionTextActive: {
        color: colors.text,
        fontWeight: '600',
    },

    // Image picker
    imagePicker: {
        gap: 8,
        minWidth: 160,
    },
    imagePreview: {
        width: '100%',
        height: 96,
        borderRadius: 12,
    },
    imageButton: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    imageButtonText: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '500',
    },
});
