import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { GameCard } from "../components/GameCard";
import { useGames } from "../hooks/useGames";
import { GAME_TYPES, GAME_TYPE_LABELS } from "@/shared/types/game";
import { FilterBar } from "@/components/FilterBar";

export const GamesPage = () => {
  const { data: games = [], isLoading } = useGames();

  const [filterTournamentId, setFilterTournamentId] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterWinnerId, setFilterWinnerId] = useState("");

  const tournamentOptions = useMemo(() => {
    const seen = new Map<string, string>();
    games.forEach((game) => {
      if (!seen.has(game.tournamentId)) {
        seen.set(game.tournamentId, game.tournament?.name ?? game.tournamentId);
      }
    });
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [games]);

  const winnerOptions = useMemo(() => {
    const seen = new Map<string, string>();
    games.forEach((game) => {
      if (!game.winnerId) return;
      const winner = game.players.find((p) => p.user.id === game.winnerId);
      if (winner && !seen.has(winner.user.id)) {
        seen.set(winner.user.id, winner.user.name);
      }
    });
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [games]);

  const gamesWithNumbers = useMemo(() => {
    const grouped = new Map<string, { game: typeof games[number]; index: number }[]>();

    const sortedGames = [...games].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    sortedGames.forEach((game) => {
      const group = grouped.get(game.tournamentId) ?? [];
      group.push({ game, index: group.length });
      grouped.set(game.tournamentId, group);
    });

    return sortedGames.map((game) => {
      const group = grouped.get(game.tournamentId) ?? [];
      const index = group.findIndex((entry) => entry.game.id === game.id);
      const gameNumber = index === -1 ? undefined : group.length - index;
      return { game, gameNumber };
    });
  }, [games]);

  const filteredGames = useMemo(() => {
    return gamesWithNumbers.filter(({ game }) => {
      if (filterTournamentId && game.tournamentId !== filterTournamentId) return false;
      if (filterType && game.type !== filterType) return false;
      if (filterWinnerId && game.winnerId !== filterWinnerId) return false;
      return true;
    });
  }, [gamesWithNumbers, filterTournamentId, filterType, filterWinnerId]);

  const clearFilters = () => {
    setFilterTournamentId("");
    setFilterType("");
    setFilterWinnerId("");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading games...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Games</h1>
            <p className="text-gray-600 mt-1">Browse all completed Catan matches</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Empty State — no games at all */}
        {games.length === 0 && (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No games yet</h2>
            <p className="text-gray-600">Games will appear here once tournaments start.</p>
          </div>
        )}

        {/* Games List */}
        {games.length > 0 && (
          <div className="space-y-4">
            <FilterBar
              filters={[
                {
                  id: "tournament",
                  label: "Tournament",
                  value: filterTournamentId,
                  options: tournamentOptions,
                  onChange: setFilterTournamentId,
                },
                {
                  id: "type",
                  label: "Game Type",
                  value: filterType,
                  options: GAME_TYPES.map((gt) => ({ value: gt, label: GAME_TYPE_LABELS[gt] })),
                  onChange: setFilterType,
                },
                {
                  id: "winner",
                  label: "Winner",
                  value: filterWinnerId,
                  options: winnerOptions,
                  onChange: setFilterWinnerId,
                },
              ]}
              onClear={clearFilters}
            />

            {filteredGames.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">No games yet</h2>
                <p className="text-gray-600">No games match the selected filters.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Recent Games</h2>
                  <span className="text-sm text-gray-600">{filteredGames.length} games</span>
                </div>
                <div className="space-y-3">
                  {filteredGames.map(({ game, gameNumber }) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      gameNumber={gameNumber}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
