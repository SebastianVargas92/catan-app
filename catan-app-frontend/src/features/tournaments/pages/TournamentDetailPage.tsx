import { useMemo, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Plus,
  Trophy,
  Users,
  Gamepad2,
  CheckCircle,
} from "lucide-react";
import { GameCard } from "../../games/components/GameCard";
import { CreateGameModal } from "../../games/components/CreateGameModal";
import {
  useTournaments,
  useFinishTournament,
  useReopenTournament,
  useTournamentRanking,
} from "../hooks/useTournaments";
import { useGamesByTournament } from "../../games/hooks/useGames";
import { GAME_TYPES, GAME_TYPE_LABELS } from "@/shared/types/game";
import { FilterBar } from "@/components/FilterBar";
import { userIsAdmin } from "../../auth/hooks/useIsAdmin";

export function TournamentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: tournaments = [], isLoading: loadingTournaments } =
    useTournaments();
  const isAdmin = userIsAdmin();
  const { data: games = [], isLoading: loadingGames } =
    useGamesByTournament(id);
  const { data: ranking = [], isLoading: loadingRanking } =
    useTournamentRanking(id);
  const [showCreateGameModal, setShowCreateGameModal] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [filterType, setFilterType] = useState("");
  const [filterWinnerId, setFilterWinnerId] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    (searchParams.get("tab") as "positions" | "games") ?? "positions";
  const setActiveTab = (tab: "positions" | "games") =>
    setSearchParams({ tab }, { replace: true });

  const finishMutation = useFinishTournament(id ?? "");
  const reopenMutation = useReopenTournament(id ?? "");

  const handleFinish = () => {
    finishMutation.mutate(undefined, {
      onSuccess: () => {
        setShowFinishConfirm(false);
        navigate("/");
      },
    });
  };

  const handleReopen = () => {
    reopenMutation.mutate(undefined, {
      onSuccess: () => {
        navigate(0);
      },
    });
  };

  const tournament = useMemo(
    () => tournaments.find((t) => t.id === id) ?? null,
    [tournaments, id],
  );

  const sortedGames = useMemo(
    () =>
      [...games].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [games],
  );

  const filteredGames = useMemo(() => {
    return sortedGames.filter((game) => {
      if (filterType && game.type !== filterType) return false;
      if (filterWinnerId && game.winnerId !== filterWinnerId) return false;
      return true;
    });
  }, [sortedGames, filterType, filterWinnerId]);

  const clearGameFilters = () => {
    setFilterType("");
    setFilterWinnerId("");
  };

  const isLoading = loadingTournaments || loadingGames || loadingRanking;
  const tournamentUsers = tournament?.users ?? [];
  const playerCount = tournamentUsers.length;

  const winnerOptions = useMemo(() => {
    return tournamentUsers.map((u) => ({ value: u.id, label: u.name }));
  }, [tournamentUsers]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tournament...</p>
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Tournament not found
          </h2>
          <p className="text-gray-600 mb-4">
            The tournament you're looking for doesn't exist.
          </p>
          <Button onClick={() => navigate("/")}>Back to Tournaments</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/")}
                className="shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                  Tournament
                </p>
                <h1 className="text-xl font-bold text-gray-900 leading-tight truncate">
                  {tournament.name}
                </h1>
              </div>
            </div>
            {isAdmin && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {tournament.status !== "CLOSED" && (
                  <Button
                    variant="outline"
                    onClick={() => setShowFinishConfirm(true)}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Finish Tournament
                  </Button>
                )}
                {tournament.status === "CLOSED" && (
                  <Button
                    variant="outline"
                    onClick={handleReopen}
                    disabled={reopenMutation.isPending}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {reopenMutation.isPending
                      ? "Reopening..."
                      : "Reopen Tournament"}
                  </Button>
                )}
                {isAdmin && tournament.status !== "CLOSED" && (
                  <Button onClick={() => setShowCreateGameModal(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Game
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-2">
              <Gamepad2 className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-gray-600">Games</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{games.length}</p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-gray-600">Players</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{playerCount}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("positions")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "positions"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            Positions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("games")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "games"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            Games
          </button>
        </div>

        {activeTab === "positions" ? (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Tournament Positions
                  </h2>
                  <p className="text-sm text-gray-600">
                    Player stats based on tournament games.
                  </p>
                </div>
                <div className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  {tournament.status === "CLOSED" ? "Closed" : "Active"}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 font-medium text-gray-600">#</th>
                    <th className="px-4 py-3 font-medium text-gray-600">
                      Player
                    </th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">
                      Games
                    </th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">
                      Wins
                    </th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">
                      Total pts
                    </th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">
                      Avg pts
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {ranking.map((entry, index) => (
                    <tr key={entry.userId}>
                      <td className="px-4 py-3 text-gray-900 font-semibold">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-gray-900">{entry.name}</td>
                      <td className="px-4 py-3 text-gray-700 text-right">
                        {entry.gamesPlayed}
                      </td>
                      <td className="px-4 py-3 text-gray-700 text-right">
                        {entry.wins}
                      </td>
                      <td className="px-4 py-3 text-gray-700 text-right">
                        {entry.totalPoints}
                      </td>
                      <td className="px-4 py-3 text-gray-700 text-right font-semibold">
                        {entry.avgPoints.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <FilterBar
              filters={[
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
              onClear={clearGameFilters}
            />
            {games.length === 0 ? (
              <div className="bg-white rounded-lg p-8 text-center shadow-sm border">
                <Gamepad2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {tournament.status === "CLOSED"
                    ? "No games were recorded"
                    : "No games yet"}
                </h3>
                <p className="text-gray-600 mb-4">
                  {tournament.status === "CLOSED"
                    ? "This tournament was finished before any games were added."
                    : "Start playing by creating your first game!"}
                </p>
                {isAdmin && tournament.status !== "CLOSED" && (
                  <Button onClick={() => setShowCreateGameModal(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Game
                  </Button>
                )}
              </div>
            ) : filteredGames.length === 0 ? (
              <div className="bg-white rounded-lg p-8 text-center shadow-sm border">
                <Gamepad2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No games match filters
                </h3>
                <p className="text-gray-600">
                  {tournament.status === "CLOSED"
                    ? "This tournament history does not match the selected filters."
                    : "Try clearing the filters to see all games."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    gameNumber={games.length - sortedGames.indexOf(game)}
                    hideTournament={true}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <CreateGameModal
        open={showCreateGameModal}
        onClose={() => setShowCreateGameModal(false)}
        tournamentId={id}
        tournamentUsers={tournamentUsers}
      />

      {showFinishConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Finish Tournament?
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to finish this tournament? No more games can
              be added.
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowFinishConfirm(false)}
                disabled={finishMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleFinish}
                disabled={finishMutation.isPending}
              >
                {finishMutation.isPending
                  ? "Finishing..."
                  : "Finish Tournament"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
