import { Alert, type AlertButton } from 'react-native';

export function showAlert(
  title: string,
  message: string | undefined,
  buttons: AlertButton[],
): void {
  Alert.alert(title, message, buttons);
}
