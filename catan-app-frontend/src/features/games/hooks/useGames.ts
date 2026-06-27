import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { createGame } from "../api/createGame";
import { getGame } from "../api/getGame";
import { updateGame } from "../api/updateGame";
import type { CreateGameDto } from "../api/createGame";
import type { UpdateGameDto } from "../api/updateGame";
import type { Game } from "../types";

export const useGames = () => {
  return useQuery<Game[]>({
    queryKey: ["games"],
    queryFn: () => api('/games?page=1&limit=50'),
  });
};

export const useGame = (gameId?: string) => {
  return useQuery<Game>({
    queryKey: ["games", gameId],
    queryFn: () => getGame(gameId!),
    enabled: Boolean(gameId),
  });
};

export const useGamesByTournament = (tournamentId?: string) => {
  return useQuery<Game[]>({
    queryKey: ["games", "tournament", tournamentId],
    queryFn: () => api(`/games/tournament/${tournamentId}?page=1&limit=50`),
    enabled: Boolean(tournamentId),
  });
};

export const useCreateGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateGameDto) => createGame(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["games"] });
      queryClient.invalidateQueries({ queryKey: ["games", "tournament"] });
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    },
  });
};

export const useUpdateGame = (gameId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateGameDto) => updateGame(gameId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["games"] });
      queryClient.invalidateQueries({ queryKey: ["games", gameId] });
      queryClient.invalidateQueries({ queryKey: ["games", "tournament"] });
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    },
  });
};
