import type { CurrentUser } from '@stack-task/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jsonStorage } from './storage';

interface SessionState {
  user: CurrentUser | null;
  setUser: (user: CurrentUser | null) => void;
}

export const useSession = create<SessionState>()(
  persist((set) => ({ user: null, setUser: (user) => set({ user }) }), {
    name: 'stacktask.session',
    storage: jsonStorage,
  }),
);

export function useCurrentUser(): CurrentUser {
  const user = useSession((state) => state.user);
  if (!user) throw new Error('Signed out');
  return user;
}
