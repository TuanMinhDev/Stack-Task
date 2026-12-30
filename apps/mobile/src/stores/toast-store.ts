import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'error';
  action?: { label: string; onPress: () => void };
}

interface ToastState {
  toast: Toast | null;
  hide: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  hide: (id) => set((state) => (state.toast?.id === id ? { toast: null } : state)),
}));

export function showToast(message: string, options: Partial<Pick<Toast, 'tone' | 'action'>> = {}) {
  const toast: Toast = { id: nextId, message, tone: 'info', ...options };
  nextId += 1;
  useToastStore.setState({ toast });
}
