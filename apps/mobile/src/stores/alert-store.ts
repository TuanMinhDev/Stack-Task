import type { AlertButton } from 'react-native';
import { create } from 'zustand';

interface AlertState {
  alert: { title: string; message?: string; buttons: AlertButton[] } | null;
}

export const useAlertStore = create<AlertState>()(() => ({ alert: null }));
