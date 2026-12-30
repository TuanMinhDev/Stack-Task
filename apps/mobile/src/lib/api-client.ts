import type { ApiErrorBody, TokenPair } from '@stack-task/shared';
import { API_URL } from './config';
import { getTokens, saveTokens } from './tokens';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  taskId?: string;

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export class NetworkError extends Error {
  constructor() {
    super('Không kết nối được máy chủ');
  }
}

let onSignedOut: () => void = () => undefined;
let refreshing: Promise<boolean> | null = null;

export function setSignedOutHandler(handler: () => void): void {
  onSignedOut = handler;
}

async function send(method: HttpMethod, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {};
  const accessToken = getTokens()?.accessToken;
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isForm ? TIMEOUT_MS * 4 : TIMEOUT_MS);
  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }
}

async function runRefresh(): Promise<boolean> {
  const refreshToken = getTokens()?.refreshToken;
  if (!refreshToken) return false;
  const response = await send('POST', '/auth/refresh', { refreshToken });
  if (response.ok) {
    await saveTokens((await response.json()) as TokenPair);
    return true;
  }
  if (response.status >= 500) throw new NetworkError();
  await saveTokens(null);
  onSignedOut();
  return false;
}

export function refreshTokens(): Promise<boolean> {
  refreshing ??= runRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function toError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
  return new ApiError(
    response.status,
    body?.code ?? 'UNKNOWN',
    body?.message ?? 'Có lỗi xảy ra, hãy thử lại',
    body?.details,
  );
}

export async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  let response = await send(method, path, body);
  const canRefresh = response.status === 401 && !path.startsWith('/auth/login') && getTokens();
  if (canRefresh && (await refreshTokens())) response = await send(method, path, body);
  if (!response.ok) throw await toError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string, body?: unknown) => request<T>('DELETE', path, body),
};

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Có lỗi xảy ra, hãy thử lại';
}
