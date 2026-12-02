import { useCallback, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { ProjectScreens } from '@/components/home/ProjectScreens';
import { useHomeFileActions } from '@/components/home/useHomeFileActions';
import { useProjectStore } from '@/editor/projectStore';
import type { ProjectListItem as ProjectSummary } from '@/data/componentFileRepository';
import { preloadTutorialAssets } from '@/components/tutorial/preloadTutorialAssets';
import { colors } from '@/constants/theme';
import { axisInFromLeft, axisInFromRight, axisOutToLeft, axisOutToRight, menuEnter, panelLayout, quickExit } from '@/constants/motion';

function ProjectListItem({ project, onOpen, onDelete }: {
    project: ProjectSummary;
    onOpen: (id: number) => void;
    onDelete: (id: number, name: string) => void;
}) {
    return (
        // Rows glide into place when a neighbour is deleted; they do not fade in on every visit.
        <Animated.View layout={panelLayout} exiting={quickExit}>
            <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => onOpen(project.id)}>
                <View style={styles.projectIcon}>
                    <View style={styles.phoneOutline} />
                </View>

                <View style={styles.details}>
                    <Text style={styles.fileName} numberOfLines={2}>
                        {project.name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                        {project.screen_count} screen{project.screen_count !== 1 ? 's' : ''}
                    </Text>
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${project.name}`}
                    style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                    onPress={(event) => {
                        event.stopPropagation();
                        onDelete(project.id, project.name);
                    }}
                >
                    <Ionicons name="trash-outline" size={20} color={colors.textSecondary} />
                </Pressable>
            </Pressable>
        </Animated.View>
    );
}

export default function HomeScreen() {
    const { handleCreate, handleOpen, handleShare, handleDelete, handleCreateProject, handleDeleteProject, handleExportProject } = useHomeFileActions();
    const { projects, selectedProjectId, currentScreens, screensLoading, isLoading: projectsLoading, selectProject } = useProjectStore();

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');

    useEffect(() => {
        // Warm the tutorial image cache at app launch so the pictures
        // are instant, including on the very first tutorial open.
        preloadTutorialAssets();
    }, []);

    useFocusEffect(useCallback(() => {
        // Android Back returns from a project to the list instead of closing the app.
        // Scoped to focus so it never intercepts Back inside the editor, which sits above this screen.
        if (selectedProjectId === null) return;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            void selectProject(null);
            return true;
        });
        return () => subscription.remove();
    }, [selectedProjectId, selectProject]));

    function renderProjectList() {
        if (projectsLoading) {
            return <Text style={styles.loadingText}>Loading...</Text>;
        }

        if (projects.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyTitle}>No projects yet</Text>
                    <Text style={styles.emptyCopy}>
                        Create a project to organize your screens.
                    </Text>
                </View>
            );
        }

        return projects.map((project) => (
            <ProjectListItem
                key={project.id}
                project={project}
                onOpen={(id) => selectProject(id)}
                onDelete={(id, name) => handleDeleteProject(id, name)}
            />
        ));
    }

    // Both layers are absolutely filled so the outgoing and incoming screens overlap during the shared-axis move.
    if (selectedProjectId !== null) {
        return (
            <Animated.View key="project" entering={axisInFromRight} exiting={axisOutToRight} style={styles.screenLayer}>
                <ProjectScreens
                    key={selectedProjectId}
                    name={projects.find((project) => project.id === selectedProjectId)?.name ?? 'Project'}
                    screens={currentScreens}
                    loading={screensLoading}
                    onBack={() => { void selectProject(null); }}
                    onCreate={() => handleCreate(selectedProjectId)}
                    onExport={() => handleExportProject(selectedProjectId)}
                    onOpen={handleOpen}
                    onShare={handleShare}
                    onDelete={handleDelete}
                />
            </Animated.View>
        );
    }

    return (
        <Animated.View key="projects" entering={axisInFromLeft} exiting={axisOutToLeft} style={styles.screenLayer}>
            <View style={styles.header}>
                <View style={styles.titleGroup}>
                    <Text style={styles.title}>Projects</Text>
                    <Text style={styles.subtitle}>{projects.length} project{projects.length !== 1 ? 's' : ''}</Text>
                </View>
                <Pressable
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}
                    onPress={() => setShowCreateModal(true)}
                >
                    <Ionicons name="add" size={18} color={colors.bg} />
                    <Text style={styles.createButtonText}>New project</Text>
                </Pressable>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
                {renderProjectList()}
            </ScrollView>

            <Modal
                transparent
                visible={showCreateModal}
                onRequestClose={() => setShowCreateModal(false)}
                animationType="fade"
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable
                        style={styles.modalBackdrop}
                        onPress={() => setShowCreateModal(false)}
                    />
                    <Animated.View entering={menuEnter} style={styles.modal}>
                        <Text style={styles.modalTitle}>New project</Text>
                        <TextInput
                            style={styles.modalInput}
                            placeholder="Project name"
                            placeholderTextColor={colors.textSecondary}
                            value={newProjectName}
                            onChangeText={setNewProjectName}
                            autoFocus
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                accessibilityRole="button"
                                style={({ pressed }) => [styles.modalButton, styles.modalCancelButton, pressed && styles.pressed]}
                                onPress={() => {
                                    setShowCreateModal(false);
                                    setNewProjectName('');
                                }}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                style={({ pressed }) => [styles.modalButton, styles.modalConfirmButton, pressed && styles.pressed]}
                                onPress={async () => {
                                    const name = newProjectName.trim();
                                    if (!name) return;
                                    await handleCreateProject(name);
                                    setShowCreateModal(false);
                                    setNewProjectName('');
                                }}
                            >
                                <Text style={styles.modalConfirmText}>Create</Text>
                            </Pressable>
                        </View>
                    </Animated.View>
                </KeyboardAvoidingView>
            </Modal>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    screenLayer: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.bg,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.bg,
    },
    titleGroup: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        color: colors.text,
        fontSize: 24,
        fontWeight: '700',
        letterSpacing: -0.4,
    },
    subtitle: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '500',
        marginTop: 2,
    },
    createButton: {
        minHeight: 44,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 10,
        backgroundColor: colors.text,
    },
    createButtonText: {
        color: colors.bg,
        fontSize: 13,
        fontWeight: '600',
    },
    pressed: {
        transform: [{ scale: 0.97 }],
    },
    scroll: {
        flex: 1,
    },
    list: {
        padding: 14,
        gap: 8,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 200,
        gap: 6,
        paddingHorizontal: 24,
    },
    emptyTitle: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '700',
    },
    emptyCopy: {
        color: colors.textSecondary,
        fontSize: 13,
        lineHeight: 19,
        textAlign: 'center',
        fontWeight: '500',
    },
    loadingText: {
        color: colors.textSecondary,
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        marginTop: 40,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 14,
        paddingRight: 6,
        paddingVertical: 14,
        borderRadius: 14,
        backgroundColor: colors.surface,
    },
    projectIcon: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    phoneOutline: {
        width: 20,
        height: 34,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: colors.text,
    },
    details: {
        flex: 1,
        minWidth: 0,
        gap: 4,
    },
    fileName: {
        color: colors.text,
        fontSize: 16,
        fontWeight: '600',
        lineHeight: 20,
    },
    meta: {
        color: colors.textSecondary,
        fontSize: 12,
        fontWeight: '500',
    },
    deleteButton: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.scrim,
    },
    modal: {
        width: '85%',
        maxWidth: 400,
        backgroundColor: colors.surface,
        borderRadius: 18,
        padding: 24,
        gap: 20,
    },
    modalTitle: {
        color: colors.text,
        fontSize: 20,
        fontWeight: '700',
    },
    modalInput: {
        height: 48,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        fontSize: 16,
        color: colors.text,
        backgroundColor: colors.bg,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    modalButton: {
        minHeight: 44,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
    },
    modalCancelButton: {
        backgroundColor: colors.bg,
    },
    modalCancelText: {
        color: colors.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    modalConfirmButton: {
        backgroundColor: colors.text,
    },
    modalConfirmText: {
        color: colors.bg,
        fontSize: 14,
        fontWeight: '600',
    },
});
