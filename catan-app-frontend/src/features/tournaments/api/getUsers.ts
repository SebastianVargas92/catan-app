import { api } from "@/lib/api";

export const getUsers = () => {
  return api('/users');
};