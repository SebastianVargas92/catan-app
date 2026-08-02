import { useNavigate } from "react-router-dom";
import { Trophy, Users, Calendar, Crown } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { ContentCard } from "@/components/ui/ContentCard";
import { GAME_TYPE_LABELS, type GameType } from "@/shared/types/game";
import type { Game } from "../types";

const getGameTypePillStyles = (type: GameType) => {
  switch (type) {
    case "CATAN":
      return "bg-amber-50 text-amber-700 border-amber-200/60";
    case "SEAFARERS":
      return "bg-sky-50 text-sky-700 border-sky-200/60";
    case "CITIES_AND_KNIGHTS":
      return "bg-teal-50 text-teal-700 border-teal-200/60";
    case "TRADERS_AND_BARBARIANS":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/60";
    case "EXPLORERS_AND_PIRATES":
      return "bg-purple-50 text-purple-700 border-purple-200/60";
    case "NEW_ENERGIES":
      return "bg-emerald-50 text-emerald-700 border-emerald-200/60";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200/60";
  }
};

// Component to represent a single game card
export const GameCard = ({
  game,
  gameNumber,
  hideTournament = false,
}: {
  game: Game;
  gameNumber?: number;
  hideTournament?: boolean;
}) => {
  const navigate = useNavigate();

  // Find the winner's name
  const winner =
    game.players.find((p) => p.user.id === game.winnerId)?.user.name ||
    game.winnerId;

  return (
    <ContentCard
      onClick={() => navigate(`/games/${game.id}/players`)}
      interactive
      className="group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h3 className="font-semibold text-lg text-gray-900 leading-none">
              {gameNumber !== undefined
                ? `Game #${gameNumber}`
                : `Game ${game.id}`}
            </h3>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getGameTypePillStyles(game.type)}`}
            >
              {GAME_TYPE_LABELS[game.type] ?? game.type}
            </span>
          </div>

          <div className="flex items-center gap-1 text-sm text-gray-600 flex-wrap">
            <Crown className="w-4 h-4 text-yellow-600" />
            <span className="font-medium text-gray-900">{winner}</span>
            <span>
              {game.winnerId
                ? `wins with ${game.players.find((p) => p.user.id === game.winnerId)?.totalPoints || 0} points`
                : "pending result"}
            </span>
          </div>
        </div>
        <div className="shrink-0 ml-2">
          {!hideTournament && game.tournament ? (
            <div className="flex items-center gap-1 text-xs text-blue-600 font-semibold bg-blue-50 border border-blue-200/50 px-2.5 py-1.5 rounded-lg max-w-[128px] truncate">
              <Trophy className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span className="truncate">{game.tournament.name}</span>
            </div>
          ) : (
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${game.winnerId ? "bg-green-50" : "bg-gray-100"}`}
            >
              <Trophy
                className={`w-5 h-5 ${game.winnerId ? "text-green-600" : "text-gray-500"}`}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-650">
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4" />
          <span>{game.players.length} players</span>
        </div>
        <div className="flex items-center gap-1 text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>{formatDate(game.createdAt)}</span>
        </div>
      </div>
    </ContentCard>
  );
};
