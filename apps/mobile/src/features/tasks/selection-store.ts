import { create } from 'zustand';

interface SelectionState {
  ids: string[];
  toggle: (id: string) => void;
  clear: () => void;
}

export const useSelection = create<SelectionState>()((set) => ({
  ids: [],
  toggle: (id) =>
    set(({ ids }) => ({
      ids: ids.includes(id) ? ids.filter((selected) => selected !== id) : [...ids, id],
    })),
  clear: () => set({ ids: [] }),
}));
