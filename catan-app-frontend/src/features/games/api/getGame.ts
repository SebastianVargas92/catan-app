import { api } from "@/lib/api";
import type { Game } from "../types";

export const getGame = (gameId: string) => {
  return api(`/games/${gameId}`) as Promise<Game>;
};
