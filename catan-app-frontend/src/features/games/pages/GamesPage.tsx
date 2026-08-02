import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy } from "lucide-react";
import { GameCard } from "../components/GameCard";
import { useGames } from "../hooks/useGames";
import { GAME_TYPES, GAME_TYPE_LABELS } from "@/shared/types/game";
import { FilterBar } from "@/components/FilterBar";
import { Button } from "@/components/ui/button";

type GamesPageLocationState = {
  from?: "tournament";
  tournamentId?: string;
  tournamentName?: string;
};

export const GamesPage = () => {
  const { data: games = [], isLoading } = useGames();
  const location = useLocation();
  const navigate = useNavigate();

  const viewContext = useMemo(() => {
    const state = (location.state as GamesPageLocationState | null) ?? {};

    if (state.from === "tournament") {
      return {
        kind: "tournament" as const,
        tournamentId: state.tournamentId ?? "",
        tournamentName: state.tournamentName ?? "",
      };
    }

    return {
      kind: "global" as const,
      tournamentId: "",
      tournamentName: "",
    };
  }, [location.state]);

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
    const grouped = new Map<
      string,
      { game: (typeof games)[number]; index: number }[]
    >();

    const sortedGames = [...games].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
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
      if (filterTournamentId && game.tournamentId !== filterTournamentId)
        return false;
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

  useEffect(() => {
    if (viewContext.kind === "tournament" && viewContext.tournamentId) {
      setFilterTournamentId(viewContext.tournamentId);
    }
  }, [viewContext.kind, viewContext.tournamentId]);

  const isTournamentContext = viewContext.kind === "tournament";
  const pageTitle = isTournamentContext ? "Tournament Games" : "Games";
  const pageDescription = isTournamentContext
    ? viewContext.tournamentName
      ? `Showing matches from ${viewContext.tournamentName}`
      : "Showing the games recorded for this tournament"
    : "Browse all completed Catan matches";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading games…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                {isTournamentContext ? "Tournament view" : "Overview"}
              </p>
              <h1 className="text-2xl font-bold text-gray-900">{pageTitle}</h1>
            </div>
            {isTournamentContext && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(-1)}
                className="shrink-0"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            )}
          </div>
          <p className="text-gray-600 mt-2">{pageDescription}</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {isTournamentContext && (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div>
              <h2 className="text-sm font-semibold text-blue-900">
                {viewContext.tournamentName || "Tournament context"}
              </h2>
              <p className="text-sm text-blue-700 mt-1">
                {games.length === 0
                  ? "No games have been recorded for this tournament yet."
                  : `${games.length} game${games.length === 1 ? "" : "s"} recorded in this tournament.`}
              </p>
            </div>
          </div>
        )}

        {/* Empty State — no games at all */}
        {games.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
            <Trophy className="w-14 h-14 text-gray-400 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              {isTournamentContext
                ? "No games for this tournament yet"
                : "No games yet"}
            </h2>
            <p className="text-sm text-gray-600">
              {isTournamentContext
                ? "Once matches are created for this tournament, they will appear here."
                : "Games will appear here once tournaments start."}
            </p>
          </div>
        )}

        {/* Games List */}
        {games.length > 0 && (
          <div className="space-y-4">
            <FilterBar
              filters={[
                ...(isTournamentContext
                  ? []
                  : [
                      {
                        id: "tournament",
                        label: "Tournament",
                        value: filterTournamentId,
                        options: tournamentOptions,
                        onChange: setFilterTournamentId,
                      },
                    ]),
                {
                  id: "type",
                  label: "Game Type",
                  value: filterType,
                  options: GAME_TYPES.map((gt) => ({
                    value: gt,
                    label: GAME_TYPE_LABELS[gt],
                  })),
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
              <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
                <Trophy className="w-14 h-14 text-gray-400 mx-auto mb-4" />
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                  {isTournamentContext
                    ? "No games match this tournament view"
                    : "No games yet"}
                </h2>
                <p className="text-sm text-gray-600">
                  {isTournamentContext
                    ? "Try changing the filters or return to the tournament detail page."
                    : "No games match the selected filters."}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Recent Games
                  </h2>
                  <span className="text-sm text-gray-600">
                    {filteredGames.length} games
                  </span>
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
