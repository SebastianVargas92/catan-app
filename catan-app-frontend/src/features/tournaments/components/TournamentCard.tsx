import { useNavigate } from "react-router-dom";
import { Trophy, Users, Calendar } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { Tournament } from "../types";

type Props = {
  tournament: Tournament & {
    usersCount: number;
  };
};

export function TournamentCard({ tournament }: Props) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/tournaments/${tournament.id}`)}
      className="bg-white rounded-lg p-4 shadow-sm border cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-lg text-gray-900 leading-tight">{tournament.name}</h3>
        </div>
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0 ml-4">
          <Trophy className="w-5 h-5 text-blue-600" />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <div className="group relative flex items-center gap-1 cursor-help">
          <Users className="w-4 h-4" />
          <span>{tournament.usersCount} players</span>
          {tournament.users && tournament.users.length > 0 && (
            <div className="absolute bottom-full left-0 mb-2 invisible group-hover:visible opacity-0 group-hover:opacity-100 flex flex-col gap-1 bg-gray-900/95 backdrop-blur text-white text-xs rounded-lg p-2.5 shadow-xl z-20 w-48 border border-gray-800 transition-all duration-150">
              <span className="font-semibold text-gray-400 border-b border-gray-850 pb-1 mb-1">Registered Players:</span>
              {tournament.users.map((u) => (
                <span key={u.id} className="truncate text-gray-200">{u.name}</span>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Calendar className="w-4 h-4" />
          <span>{formatDate(tournament.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}