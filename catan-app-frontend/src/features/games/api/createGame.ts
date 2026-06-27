import { api } from "@/lib/api";
import type { GameType } from "@/shared/types/game";

export type CreateGamePlayerDto = {
  userId: string;
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export type CreateGameDto = {
  type: GameType;
  tournamentId: string;
  players: CreateGamePlayerDto[];
};

export const createGame = (data: CreateGameDto) => {
  return api('/games', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};
