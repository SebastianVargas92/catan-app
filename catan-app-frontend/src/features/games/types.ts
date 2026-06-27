import type { GameType } from "@/shared/types/game"
import type { GamePlayer } from "../gamePlayer/Types"

export type Game = {
  id: string
  type: GameType
  winnerId?: string
  photoUrl?: string
  tournamentId: string
  tournament?: {
    id: string
    name: string
    status: 'ACTIVE' | 'CLOSED'
  }
  createdAt: string
  updatedAt: string
  players: GamePlayer[]
}