export type GamePlayer = {
  id: string

  user: {
    id: string
    name: string
  }

  totalPoints: number
  finalRank: number

  roadsWin: boolean
  knightsWin: boolean

  victoryCardPoints: number
  expansionPoints: number

  game: number
}