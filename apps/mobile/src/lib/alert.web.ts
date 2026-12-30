import type { AlertButton } from 'react-native';
import { useAlertStore } from '@/stores/alert-store';

export function showAlert(
  title: string,
  message: string | undefined,
  buttons: AlertButton[],
): void {
  useAlertStore.setState({ alert: { title, message, buttons } });
}
