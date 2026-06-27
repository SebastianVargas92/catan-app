import { api } from "@/lib/api";

export const getTournaments = () => {
  return api('/tournaments');
};