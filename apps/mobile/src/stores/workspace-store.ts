import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jsonStorage } from './storage';

interface WorkspaceState {
  workspaceId: string | null;
  lastProjectId: string | null;
  setWorkspace: (workspaceId: string | null) => void;
  setLastProject: (lastProjectId: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      workspaceId: null,
      lastProjectId: null,
      setWorkspace: (workspaceId) => set({ workspaceId }),
      setLastProject: (lastProjectId) => set({ lastProjectId }),
    }),
    { name: 'stacktask.workspace', storage: jsonStorage },
  ),
);
