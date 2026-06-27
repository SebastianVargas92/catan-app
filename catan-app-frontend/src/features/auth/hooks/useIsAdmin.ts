import { useCurrentUser } from "./useCurrentUser";

export const userIsAdmin = (): boolean => {
  const { data: currentUser } = useCurrentUser();
  return currentUser?.role === 'admin';
};
