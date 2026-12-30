import * as Linking from 'expo-linking';

const PUBLIC_URL = process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '');

export const inviteLink = (code: string) =>
  PUBLIC_URL
    ? `${PUBLIC_URL}/workspace/join?code=${code}`
    : Linking.createURL('/workspace/join', { queryParams: { code } });

export const normalizeCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function codeFromLink(url: string): string | null {
  return /workspace\/join\?(?:.*&)?code=([A-Za-z0-9]+)/.exec(url)?.[1] ?? null;
}

export function codeFromScan(data: string): string | null {
  const code = normalizeCode(codeFromLink(data) ?? data);
  return /^[A-Z0-9]{6,16}$/.test(code) ? code : null;
}
