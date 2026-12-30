import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 4000;

function detectHost(): string {
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') return host;
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
}

export const SERVER_URL =
  process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '') ?? `http://${detectHost()}:${API_PORT}`;
export const API_URL = `${SERVER_URL}/api`;
