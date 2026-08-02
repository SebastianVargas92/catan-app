import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Tournament } from "../types";
import { createTournament } from "../api/createTournament";
import { finishTournament } from "../api/finishTournament";
import { reopenTournament } from "../api/reopenTournament";

export interface TournamentRankingEntry {
  userId: string;
  name: string;
  gamesPlayed: number;
  wins: number;
  totalPoints: number;
  avgPoints: number;
}

export const useTournaments = () => {
  return useQuery<Tournament[]>({
    queryKey: ["tournaments"],
    queryFn: () => api("/tournaments"),
  });
};

export const useTournamentRanking = (id?: string) => {
  return useQuery<TournamentRankingEntry[]>({
    queryKey: ["tournaments", id, "ranking"],
    queryFn: () => api(`/tournaments/${id}/ranking`),
    enabled: !!id,
  });
};

export const useCreateTournament = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTournament,
    onSuccess: () => {
      // Invalidate and refetch tournaments
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    },
  });
};

export const useFinishTournament = (tournamentId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => finishTournament(tournamentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    },
  });
};

export const useReopenTournament = (tournamentId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => reopenTournament(tournamentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    },
  });
};
