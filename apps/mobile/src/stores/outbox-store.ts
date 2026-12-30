import type { FieldValues, Task } from '@stack-task/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HttpMethod } from '@/lib/api-client';
import { jsonStorage } from './storage';

export interface OutboxItem {
  id: string;
  label: string;
  title: string;
  method: HttpMethod;
  path: string;
  body?: unknown;
  replaceKey?: string;
  edit?: { taskId: string; changes: FieldValues; base: FieldValues; baseVersion: number };
  status: 'pending' | 'conflict' | 'failed';
  message?: string;
  conflict?: { fields: string[]; current: Task };
}

interface OutboxState {
  items: OutboxItem[];
  isFlushing: boolean;
  enqueue: (item: OutboxItem) => void;
  update: (id: string, changes: Partial<OutboxItem>) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      items: [],
      isFlushing: false,
      enqueue: (item) =>
        set(({ items }) => ({
          items: [
            ...items.filter(({ replaceKey }) => !replaceKey || replaceKey !== item.replaceKey),
            item,
          ],
        })),
      update: (id, changes) =>
        set(({ items }) => ({
          items: items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
        })),
      remove: (id) => set(({ items }) => ({ items: items.filter((item) => item.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'stacktask.outbox',
      storage: jsonStorage,
      partialize: ({ items }) => ({ items }),
    },
  ),
);
