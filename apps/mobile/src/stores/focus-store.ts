import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jsonStorage } from './storage';

export type FocusPhase = 'FOCUS' | 'BREAK';

interface FocusState {
  taskId: string | null;
  taskTitle: string;
  phase: FocusPhase;
  startedAt: number | null;
  endsAt: number | null;
  pausedSeconds: number | null;
  rounds: number;
  patch: (changes: Partial<Omit<FocusState, 'patch' | 'reset'>>) => void;
  reset: () => void;
}

const IDLE = {
  taskId: null,
  taskTitle: '',
  phase: 'FOCUS' as FocusPhase,
  startedAt: null,
  endsAt: null,
  pausedSeconds: null,
  rounds: 0,
};

export const useFocusStore = create<FocusState>()(
  persist((set) => ({ ...IDLE, patch: (changes) => set(changes), reset: () => set(IDLE) }), {
    name: 'stacktask.focus',
    storage: jsonStorage,
  }),
);
