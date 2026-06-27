import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trophy, Shield, Star, Pencil } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { GAME_TYPE_LABELS, type GameType } from "@/shared/types/game";
import { useGame, useGamesByTournament } from "../../games/hooks/useGames";
import { EditGameModal } from "../../games/components/EditGameModal";
import { userIsAdmin } from "../../auth/hooks/useIsAdmin";

const getGameTypePillStyles = (type: GameType) => {
  switch (type) {
    case 'CATAN':
      return 'bg-amber-50 text-amber-700 border-amber-200/60';
    case 'SEAFARERS':
      return 'bg-sky-50 text-sky-700 border-sky-200/60';
    case 'CITIES_AND_KNIGHTS':
      return 'bg-teal-50 text-teal-700 border-teal-200/60';
    case 'TRADERS_AND_BARBARIANS':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200/60';
    case 'EXPLORERS_AND_PIRATES':
      return 'bg-purple-50 text-purple-700 border-purple-200/60';
    case 'NEW_ENERGIES':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/60';
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200/60';
  }
};

export const GamePlayersPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: game, isLoading, isError } = useGame(id);
  const { data: tournamentGames = [] } = useGamesByTournament(game?.tournamentId);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const isAdmin = userIsAdmin();

  const gameNumber = useMemo(() => {
    if (!game || !tournamentGames.length) return undefined;

    const sortedGames = [...tournamentGames].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const index = sortedGames.findIndex((g) => g.id === game.id);
    return index === -1 ? undefined : sortedGames.length - index;
  }, [game, tournamentGames]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading game players...</p>
        </div>
      </div>
    );
  }

  if (!game || isError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Game not found</h2>
          <p className="text-gray-600 mb-4">The game you're looking for doesn't exist.</p>
          <Button onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const sortedPlayers = [...game.players].sort((a, b) => a.finalRank - b.finalRank);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-gray-900 leading-none">
                    Game #{gameNumber ?? game.id}
                  </span>
                  <span className={`mt-1 inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full border leading-none ${getGameTypePillStyles(game.type)}`}>
                    {GAME_TYPE_LABELS[game.type] ?? game.type}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-sm text-gray-500">
                  <span>{formatDate(game.createdAt)}</span>
                  {game.tournament && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-blue-600">{game.tournament.name}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 pr-2">
              {isAdmin && game.tournament?.status !== 'CLOSED' && (
                <Button
                  size="sm"
                  className="flex items-center gap-1.5"
                  onClick={() => setIsEditOpen(true)}
                >
                  <Pencil className="w-4 h-4" />
                  Edit
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Players List */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Players</h2>

          <div className="space-y-3">
            {sortedPlayers.map((player) => (
              <div
                key={player.id}
                className="bg-white rounded-lg p-3.5 shadow-sm border flex items-center justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                    player.finalRank === 1 ? 'bg-yellow-50 text-yellow-800 ring-2 ring-yellow-400/20' :
                    player.finalRank === 2 ? 'bg-gray-50 text-gray-800 ring-2 ring-gray-400/20' :
                    player.finalRank === 3 ? 'bg-amber-50 text-amber-800 ring-2 ring-amber-400/20' :
                    'bg-gray-50 text-gray-500'
                  }`}>
                    {player.finalRank}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-gray-900 truncate">{player.user.name}</h3>
                      {player.roadsWin && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-sky-50 text-sky-700 border border-sky-200/50 rounded text-[10px] font-medium leading-none">
                          <Shield className="w-2.5 h-2.5 shrink-0" />
                          Longest Road
                        </span>
                      )}
                      {player.knightsWin && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200/50 rounded text-[10px] font-medium leading-none">
                          <Star className="w-2.5 h-2.5 shrink-0" />
                          Largest Army
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>Expansion: <strong className="text-gray-750 font-semibold">{player.expansionPoints}</strong></span>
                      <span>•</span>
                      <span>Victory Cards: <strong className="text-gray-750 font-semibold">{player.victoryCardPoints}</strong></span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-4">
                  <span className="text-2xl font-black text-gray-900 leading-none">{player.totalPoints}</span>
                  <span className="block text-[10px] text-gray-500 uppercase tracking-wider font-semibold">points</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <EditGameModal
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        game={game}
      />
    </div>
  );
}
