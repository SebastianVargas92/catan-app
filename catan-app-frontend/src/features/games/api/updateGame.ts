import { api } from "@/lib/api";
import type { GameType } from "@/shared/types/game";

export type UpdateGamePlayerDto = {
  id: string;
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export type UpdateGameDto = {
  type: GameType;
  players: UpdateGamePlayerDto[];
};

export const updateGame = (gameId: string, data: UpdateGameDto) => {
  return api(`/games/${gameId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
};
