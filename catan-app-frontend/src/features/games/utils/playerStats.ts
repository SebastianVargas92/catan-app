export type PlayerStats = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export const createDefaultPlayerStats = (): PlayerStats => ({
  expansionPoints: 0,
  roadsWin: false,
  knightsWin: false,
  victoryCardPoints: 0,
});

export const getPlayerTotalPoints = (stats: PlayerStats) =>
  stats.expansionPoints +
  stats.victoryCardPoints +
  (stats.roadsWin ? 2 : 0) +
  (stats.knightsWin ? 2 : 0);

export const getPlayersWithZeroPoints = <
  T extends { id: string; name?: string },
>(
  players: T[],
  statsByPlayer: Record<string, PlayerStats | undefined>,
) =>
  players
    .filter(
      (player) =>
        getPlayerTotalPoints(
          statsByPlayer[player.id] ?? createDefaultPlayerStats(),
        ) === 0,
    )
    .map((player) => player.name ?? player.id);
