import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { User } from "@/features/users/types";


export const useUsers = () => {
  return useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api("/users"),
  });
};