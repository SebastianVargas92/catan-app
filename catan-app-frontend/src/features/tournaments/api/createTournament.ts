import { api } from "@/lib/api";

export interface CreateTournamentDto {
  name: string;
  userIds: string[];
}

export const createTournament = (data: CreateTournamentDto) => {
  return api('/tournaments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};