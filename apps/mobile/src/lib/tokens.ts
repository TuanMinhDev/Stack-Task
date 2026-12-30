import type { TokenPair } from '@stack-task/shared';
import * as SecureStore from 'expo-secure-store';

const KEY = 'stacktask.tokens';

let cached: TokenPair | null = null;

export async function loadTokens(): Promise<TokenPair | null> {
  const raw = await SecureStore.getItemAsync(KEY);
  cached = raw ? (JSON.parse(raw) as TokenPair) : null;
  return cached;
}

export function getTokens(): TokenPair | null {
  return cached;
}

export async function saveTokens(tokens: TokenPair | null): Promise<void> {
  cached = tokens && { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  if (cached) await SecureStore.setItemAsync(KEY, JSON.stringify(cached));
  else await SecureStore.deleteItemAsync(KEY);
}
