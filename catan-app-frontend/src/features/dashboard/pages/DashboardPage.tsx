import { useMemo, useState } from "react";
import { Trophy, Target, TrendingUp, Users } from "lucide-react";
import { useGames } from "../../games/hooks/useGames";
import { useCurrentUser } from "../../auth/hooks/useCurrentUser";
import { GAME_TYPES, GAME_TYPE_LABELS } from "@/shared/types/game";
import { FilterBar } from "@/components/FilterBar";

interface UserStats {
  totalGames: number;
  totalWins: number;
  winRate: number;
  averageScore: number;
  avgPosition: number;
  mostCommonPosition: number;
  longestRoads: number;
  largestArmies: number;
}

export function DashboardPage() {
  const { data: currentUser, isLoading: loadingUser } = useCurrentUser();
  const { data: games = [], isLoading: loadingGames } = useGames();
  const loading = loadingUser || loadingGames;

  const [filterTournamentId, setFilterTournamentId] = useState("");
  const [filterType, setFilterType] = useState("");

  // Unfiltered check — determines whether the user has any games at all
  const hasAnyGames = useMemo(() => {
    if (!currentUser || !games.length) return false;
    return games.some((game) =>
      game.players.some((player) => player.user.id === currentUser.id),
    );
  }, [currentUser, games]);

  // Tournament options — all tournaments the user has played in (all statuses)
  const tournamentOptions = useMemo(() => {
    if (!currentUser) return [];
    const seen = new Map<string, string>();
    games
      .filter((game) => game.players.some((p) => p.user.id === currentUser.id))
      .forEach((game) => {
        if (!seen.has(game.tournamentId)) {
          seen.set(game.tournamentId, game.tournament?.name ?? game.tournamentId);
        }
      });
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [games, currentUser]);

  const clearFilters = () => {
    setFilterTournamentId("");
    setFilterType("");
  };

  const stats = useMemo<UserStats | null>(() => {
    if (!currentUser || !games.length) {
      return null;
    }

    const userGames = games.filter((game) => {
      if (!game.players.some((player) => player.user.id === currentUser.id)) return false;
      if (filterTournamentId && game.tournamentId !== filterTournamentId) return false;
      if (filterType && game.type !== filterType) return false;
      return true;
    });

    if (!userGames.length) {
      return null;
    }

    const userEntries = userGames.flatMap((game) =>
      game.players.filter((player) => player.user.id === currentUser.id),
    );

    const totalGames = userGames.length;
    const totalWins = userGames.filter((game) => game.winnerId === currentUser.id).length;
    const totalPoints = userEntries.reduce((sum, player) => sum + player.totalPoints, 0);

    const rankCounts = userEntries.reduce((map, player) => {
      map.set(player.finalRank, (map.get(player.finalRank) ?? 0) + 1);
      return map;
    }, new Map<number, number>());

    const mostCommonPosition = [...rankCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([rank]) => rank)[0] ?? 0;

    const avgPosition = userEntries.length
      ? +(userEntries.reduce((sum, p) => sum + p.finalRank, 0) / userEntries.length).toFixed(1)
      : 0;

    return {
      totalGames,
      totalWins,
      winRate: totalGames ? +(totalWins / totalGames) * 100 : 0,
      averageScore: totalPoints ? +(totalPoints / totalGames).toFixed(1) : 0,
      avgPosition,
      mostCommonPosition,
      longestRoads: userEntries.filter((player) => player.roadsWin).length,
      largestArmies: userEntries.filter((player) => player.knightsWin).length,
    };
  }, [currentUser, games, filterTournamentId, filterType]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your stats...</p>
        </div>
      </div>
    );
  }

  if (!stats && !hasAnyGames) {
    const isConnectedUser = Boolean(currentUser);
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {isConnectedUser ? 'No stats yet' : 'No connected user'}
          </h2>
          <p className="text-gray-600 mb-4">
            {isConnectedUser
              ? 'You are connected, but no games have been recorded for your account yet.'
              : 'Connect your account to see your personalized stats.'}
          </p>
        </div>
      </div>
    );
  }

  const filterBar = (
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
      ]}
      onClear={clearFilters}
    />
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              {currentUser ? `${currentUser.name}'s Profile` : 'Your Profile'}
            </h1>
            <p className="text-gray-600 mt-1">Track your Catan performance</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Filters */}
        {filterBar}

        {!stats ? (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No stats match filters</h2>
            <p className="text-gray-600">Try adjusting or clearing the filters.</p>
          </div>
        ) : (
          <>
            {/* Main Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <StatCard
                icon={<Trophy className="w-5 h-5" />}
                label="Wins"
                value={stats.totalWins}
                subtext={`${stats.totalGames} games`}
                color="text-yellow-600"
                bgColor="bg-yellow-50"
              />
              <StatCard
                icon={<Target className="w-5 h-5" />}
                label="Win Rate"
                value={`${stats.winRate.toFixed(1)}%`}
                subtext="Success rate"
                color="text-blue-600"
                bgColor="bg-blue-50"
              />
              <StatCard
                icon={<TrendingUp className="w-5 h-5" />}
                label="Avg Score"
                value={stats.averageScore.toFixed(1)}
                subtext="Points per game"
                color="text-green-600"
                bgColor="bg-green-50"
              />
              <StatCard
                icon={<Users className="w-5 h-5" />}
                label="Total Games"
                value={stats.totalGames}
                subtext="Games played"
                color="text-purple-600"
                bgColor="bg-purple-50"
              />
            </div>

            {/* Additional Stats */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Most Common Position</p>
                  <p className="text-2xl font-bold text-gray-900">#{stats.mostCommonPosition}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Avg Position</p>
                  <p className="text-2xl font-bold text-gray-900">#{stats.avgPosition}</p>
                </div>
              </div>
            </div>

            {/* Achievements */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Achievements</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      🛣️
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Longest Roads</p>
                      <p className="text-xs text-gray-600">Strategic road building</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{stats.longestRoads}</p>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                      ⚔️
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Largest Armies</p>
                      <p className="text-xs text-gray-600">Knight development</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{stats.largestArmies}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext: string;
  color: string;
  bgColor: string;
}

function StatCard({ icon, label, value, subtext, color, bgColor }: StatCardProps) {
  return (
    <div className={`${bgColor} rounded-lg p-4 border`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p className={`text-2xl font-bold ${color} mt-1`}>{value}</p>
          <p className="text-xs text-gray-500 mt-1">{subtext}</p>
        </div>
        <div className={`${color} opacity-80`}>{icon}</div>
      </div>
    </div>
  );
}