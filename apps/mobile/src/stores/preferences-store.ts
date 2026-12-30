import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jsonStorage } from './storage';

export type Appearance = 'system' | 'light' | 'dark';

interface Preferences {
  appearance: Appearance;
  remindersEnabled: boolean;
  reminderMinutes: number;
  allDayReminderTime: string;
  focusMinutes: number;
  breakMinutes: number;
  update: (changes: Partial<Omit<Preferences, 'update'>>) => void;
}

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      appearance: 'system',
      remindersEnabled: true,
      reminderMinutes: 30,
      allDayReminderTime: '08:00',
      focusMinutes: 25,
      breakMinutes: 5,
      update: (changes) => set(changes),
    }),
    { name: 'stacktask.preferences', storage: jsonStorage },
  ),
);
