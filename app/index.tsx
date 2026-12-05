import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { ProjectScreens } from '@/components/home/ProjectScreens';
import { ProjectCard } from '@/components/home/ProjectCard';
import { CreateNameModal } from '@/components/home/CreateNameModal';
import { useHomeFileActions } from '@/components/home/useHomeFileActions';
import { PressableScale } from '@/components/common/PressableScale';
import { useProjectStore } from '@/editor/projectStore';
import { preloadTutorialAssets } from '@/components/tutorial/preloadTutorialAssets';
import { colors } from '@/constants/theme';
import { axisInFromLeft, axisInFromRight, axisOutToLeft, axisOutToRight, panelLayout, quickExit } from '@/constants/motion';

export default function HomeScreen() {
    const { handleCreate, handleOpen, handleShare, handleDelete, handleCreateProject, handleDeleteProject, handleExportProject } = useHomeFileActions();
    const { projects, selectedProjectId, currentScreens, screensLoading, isLoading: projectsLoading, selectProject, renameProject } = useProjectStore();

    const [showCreateModal, setShowCreateModal] = useState(false);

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
                    <Image source={require('@/assets/logo.png')} style={styles.emptyLogo} accessibilityIgnoresInvertColors />
                    <Text style={styles.emptyTitle}>Start your first project</Text>
                    <Text style={styles.emptyCopy}>A project holds the screens you build.</Text>
                    <PressableScale
                        accessibilityRole="button"
                        style={styles.emptyButton}
                        onPress={() => setShowCreateModal(true)}
                    >
                        <Ionicons name="add" size={18} color={colors.bg} />
                        <Text style={styles.createButtonText}>New project</Text>
                    </PressableScale>
                </View>
            );
        }

        // Tiles glide into place when a neighbour is deleted; they do not fade in on every visit.
        return (
            <View style={styles.grid}>
                {projects.map((project) => (
                    <Animated.View key={project.id} layout={panelLayout} exiting={quickExit} style={styles.gridItem}>
                        <ProjectCard
                            project={project}
                            onOpen={(id) => selectProject(id)}
                            onShare={(id) => { void handleExportProject(id); }}
                            onDelete={(id, name) => handleDeleteProject(id, name)}
                        />
                    </Animated.View>
                ))}
            </View>
        );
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
                    onRename={(name) => renameProject(selectedProjectId, name)}
                    onCreate={(name) => handleCreate(selectedProjectId, name)}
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
                    <Image source={require('@/assets/logo.png')} style={styles.logoChip} accessibilityIgnoresInvertColors />
                    <View style={styles.titleText}>
                        <Text accessibilityRole="header" style={styles.title}>Projects</Text>
                        <Text style={styles.subtitle}>{projects.length} project{projects.length !== 1 ? 's' : ''}</Text>
                    </View>
                </View>
                {projects.length > 0 && (
                    <PressableScale
                        accessibilityRole="button"
                        style={styles.createButton}
                        onPress={() => setShowCreateModal(true)}
                    >
                        <Ionicons name="add" size={18} color={colors.bg} />
                        <Text style={styles.createButtonText}>New project</Text>
                    </PressableScale>
                )}
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
                {renderProjectList()}
            </ScrollView>

            {showCreateModal && (
                <CreateNameModal
                    title="New project"
                    fieldLabel="Project name"
                    onClose={() => setShowCreateModal(false)}
                    onCreate={handleCreateProject}
                />
            )}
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
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    logoChip: {
        width: 36,
        height: 36,
        borderRadius: 9,
    },
    titleText: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        color: colors.text,
        fontSize: 28,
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
    scroll: {
        flex: 1,
    },
    list: {
        padding: 10,
        paddingBottom: 24,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    gridItem: {
        width: '50%',
        padding: 6,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 360,
        gap: 8,
        paddingHorizontal: 24,
    },
    emptyLogo: {
        width: 64,
        height: 64,
        borderRadius: 14,
        marginBottom: 8,
    },
    emptyTitle: {
        color: colors.text,
        fontSize: 20,
        fontWeight: '700',
    },
    emptyCopy: {
        color: colors.textSecondary,
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
        fontWeight: '500',
    },
    emptyButton: {
        marginTop: 12,
        minHeight: 44,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 10,
        backgroundColor: colors.text,
    },
    loadingText: {
        color: colors.textSecondary,
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        marginTop: 40,
    },
});
