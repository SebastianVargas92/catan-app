import { api } from "@/lib/api";

export const finishTournament = (id: string) => {
  return api(`/tournaments/${id}/finish`, {
    method: 'PATCH',
  });
};
