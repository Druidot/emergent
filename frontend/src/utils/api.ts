import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem('auth_token');
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = await authHeaders();
  return fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> || {}) },
  });
}

export async function apiGet(path: string) {
  const resp = await apiFetch(path);
  if (resp.status === 401) throw new Error('UNAUTHORIZED');
  return resp.json();
}

export async function apiPost(path: string, body: any) {
  const resp = await apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
  if (resp.status === 401) throw new Error('UNAUTHORIZED');
  return resp.json();
}

export async function apiPut(path: string, body: any) {
  const resp = await apiFetch(path, { method: 'PUT', body: JSON.stringify(body) });
  if (resp.status === 401) throw new Error('UNAUTHORIZED');
  return resp.json();
}

export async function apiDelete(path: string) {
  const resp = await apiFetch(path, { method: 'DELETE' });
  if (resp.status === 401) throw new Error('UNAUTHORIZED');
  return resp.json();
}
