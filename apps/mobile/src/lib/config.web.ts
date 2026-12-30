const { protocol, hostname, origin } = window.location;

export const SERVER_URL =
  process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '') ??
  (process.env.NODE_ENV === 'development' ? `${protocol}//${hostname}:4000` : origin);
export const API_URL = `${SERVER_URL}/api`;
