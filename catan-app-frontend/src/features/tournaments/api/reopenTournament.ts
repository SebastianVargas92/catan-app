import { api } from "@/lib/api";

export const reopenTournament = (id: string) => {
  return api(`/tournaments/${id}/reopen`, {
    method: "PATCH",
  });
};
