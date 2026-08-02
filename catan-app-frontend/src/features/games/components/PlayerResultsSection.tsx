type PlayerResult = {
  id: string;
  name: string;
};

type PlayerStatsLike = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

interface PlayerResultsSectionProps<TStats extends PlayerStatsLike> {
  players: PlayerResult[];
  statsByPlayer: Record<string, TStats>;
  onStatChange: (
    playerId: string,
    field: keyof TStats,
    value: string | boolean,
  ) => void;
  getTotalPoints: (stats: TStats) => number;
  isSubmitting?: boolean;
  title?: string;
}

export function PlayerResultsSection<TStats extends PlayerStatsLike>({
  players,
  statsByPlayer,
  onStatChange,
  getTotalPoints,
  isSubmitting = false,
  title = "Player results",
}: PlayerResultsSectionProps<TStats>) {
  return (
    <div className="space-y-4 pb-4">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {players.map((player) => {
        const stats = statsByPlayer[player.id];
        const points = stats ? getTotalPoints(stats) : 0;

        return (
          <div
            key={player.id}
            className={`border rounded-lg p-4 bg-white transition-colors duration-150 ${points === 0 ? "border-red-200 bg-red-50/10" : "border-gray-200"}`}
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900">{player.name}</h4>
              <div className="text-right">
                <span
                  className={`text-lg font-bold ${points === 0 ? "text-red-500" : "text-blue-700"}`}
                >
                  {points} pts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block text-sm text-gray-700">
                Expansion Points
                <input
                  type="number"
                  min={0}
                  value={stats?.expansionPoints ?? 0}
                  onChange={(event) =>
                    onStatChange(
                      player.id,
                      "expansionPoints" as keyof TStats,
                      event.target.value,
                    )
                  }
                  className="mt-1 w-full px-3 py-2 border rounded-md"
                  disabled={isSubmitting}
                />
              </label>

              <label className="block text-sm text-gray-700">
                Victory Card Points
                <input
                  type="number"
                  min={0}
                  value={stats?.victoryCardPoints ?? 0}
                  onChange={(event) =>
                    onStatChange(
                      player.id,
                      "victoryCardPoints" as keyof TStats,
                      event.target.value,
                    )
                  }
                  className="mt-1 w-full px-3 py-2 border rounded-md"
                  disabled={isSubmitting}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-3 mt-3">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={stats?.roadsWin ?? false}
                  onChange={(event) =>
                    onStatChange(
                      player.id,
                      "roadsWin" as keyof TStats,
                      event.target.checked,
                    )
                  }
                  className="h-4 w-4 rounded border-gray-300"
                  disabled={isSubmitting}
                />
                Roads Win
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={stats?.knightsWin ?? false}
                  onChange={(event) =>
                    onStatChange(
                      player.id,
                      "knightsWin" as keyof TStats,
                      event.target.checked,
                    )
                  }
                  className="h-4 w-4 rounded border-gray-300"
                  disabled={isSubmitting}
                />
                Knights Win
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}
