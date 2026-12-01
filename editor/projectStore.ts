import { create } from 'zustand';
import {
    createProject as createProjectInDb,
    deleteProjectById as deleteProjectFromDb,
    listProjects,
    listScreensByProjectId,
    updateProjectById as updateProjectInDb,
    type ComponentFileListItem,
    type ProjectListItem,
} from '@/data/componentFileRepository';

interface ProjectStore {
    projects: ProjectListItem[];
    selectedProjectId: number | null;
    currentScreens: ComponentFileListItem[];
    screensLoading: boolean;
    isLoading: boolean;

    loadProjects: () => Promise<void>;
    selectProject: (id: number | null) => Promise<void>;
    createProject: (name: string) => Promise<number | null>;
    renameProject: (id: number, name: string) => Promise<void>;
    deleteProject: (id: number) => Promise<void>;
}

let screensRequest = 0;

export const useProjectStore = create<ProjectStore>((set, get) => ({
    projects: [],
    selectedProjectId: null,
    currentScreens: [],
    screensLoading: false,
    isLoading: true,

    loadProjects: async () => {
        set({ isLoading: true });
        try {
            const projects = await listProjects();
            set({ projects });
        } catch (error) {
            console.error('Failed to load projects:', error);
        } finally {
            set({ isLoading: false });
        }
    },

    selectProject: async (id) => {
        const request = ++screensRequest;
        if (id === null) {
            set({ selectedProjectId: null, currentScreens: [], screensLoading: false });
            return;
        }

        if (get().selectedProjectId !== id) {
            set({ selectedProjectId: id, currentScreens: [], screensLoading: true });
        }
        try {
            const screens = await listScreensByProjectId(id);
            if (request === screensRequest) set({ currentScreens: screens });
        } catch (error) {
            if (request === screensRequest) console.error('Failed to load screens:', error);
        } finally {
            if (request === screensRequest) set({ screensLoading: false });
        }
    },

    createProject: async (name) => {
        try {
            const id = await createProjectInDb(name);
            await get().loadProjects();
            return id;
        } catch (error) {
            console.error('Failed to create project:', error);
            return null;
        }
    },

    renameProject: async (id, name) => {
        try {
            await updateProjectInDb(id, name);
            await get().loadProjects();
        } catch (error) {
            console.error('Failed to rename project:', error);
        }
    },

    deleteProject: async (id) => {
        try {
            await deleteProjectFromDb(id);
            if (get().selectedProjectId === id) {
                await get().selectProject(null);
            }
            await get().loadProjects();
        } catch (error) {
            console.error('Failed to delete project:', error);
        }
    },
}));
