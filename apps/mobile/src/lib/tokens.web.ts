import type { TokenPair } from '@stack-task/shared';

const KEY = 'stacktask.tokens';

export function getTokens(): TokenPair | null {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as TokenPair) : null;
}

export async function loadTokens(): Promise<TokenPair | null> {
  return getTokens();
}

export async function saveTokens(tokens: TokenPair | null): Promise<void> {
  if (!tokens) return localStorage.removeItem(KEY);
  const { accessToken, refreshToken } = tokens;
  localStorage.setItem(KEY, JSON.stringify({ accessToken, refreshToken }));
}
