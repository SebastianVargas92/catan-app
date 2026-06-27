import { useAuthStore } from '@/store/authStore';

export const api = async (path: string, options?: RequestInit) => {
  const session = useAuthStore.getState().session;
  const token = session?.access_token;

  const res = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    throw new Error('API error');
  }

  return res.json();
};