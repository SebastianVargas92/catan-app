import type { User } from '../../users/types';
import { useAuthStore } from '@/store/authStore';

export type CurrentUserResponse = {
  user: User;
};

export const getCurrentUser = async (): Promise<User | null> => {
  const session = useAuthStore.getState().session;
  const token = session?.access_token;

  if (!token) return null;

  const res = await fetch('/api/auth/me', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401 || res.status === 403) {
    return null;
  }

  if (!res.ok) {
    throw new Error('Failed to load current user');
  }

  const data = (await res.json()) as CurrentUserResponse;
  return data.user ?? null;
};
