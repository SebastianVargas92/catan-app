import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { UserSelector } from "@/components/ui/user-selector";
import { Gamepad2 } from "lucide-react";
import { useCreateGame } from "../hooks/useGames";
import { GAME_TYPES, GAME_TYPE_LABELS, type GameType } from "@/shared/types/game";
import type { User } from "@/features/users/types";
import type { CreateGameDto } from "../api/createGame";

interface CreateGameModalProps {
  open: boolean;
  onClose: () => void;
  tournamentId?: string;
  tournamentUsers?: User[];
}

type PlayerStats = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

const defaultPlayerStats: PlayerStats = {
  expansionPoints: 0,
  roadsWin: false,
  knightsWin: false,
  victoryCardPoints: 0,
};

export function CreateGameModal({
  open,
  onClose,
  tournamentId,
  tournamentUsers = [],
}: CreateGameModalProps) {
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [playerStats, setPlayerStats] = useState<Record<string, PlayerStats>>({});
  const [type, setType] = useState<GameType>(GAME_TYPES[0]);
  const [hasDefaultSelected, setHasDefaultSelected] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const createGameMutation = useCreateGame();

  const users = useMemo(() => tournamentUsers, [tournamentUsers]);

  // Auto-select up to 4 players by default when the modal is opened
  // Note: Standard Catan games are optimal with 3-4 players (up to 6 with expansion). 
  // We'll select up to 4 by default so they can start immediately, or up to 6 if that many are in the tournament.
  useEffect(() => {
    if (open && users.length > 0 && !hasDefaultSelected) {
      const defaultSlice = users.slice(0, 4).map((u) => u.id);
      setSelectedPlayers(defaultSlice);
      
      const stats: Record<string, PlayerStats> = {};
      defaultSlice.forEach((id) => {
        stats[id] = { ...defaultPlayerStats };
      });
      setPlayerStats(stats);
      setHasDefaultSelected(true);
    }
  }, [open, users, hasDefaultSelected]);

  // Reset flag when modal is closed
  useEffect(() => {
    if (!open) {
      setHasDefaultSelected(false);
    }
  }, [open]);

  const updateSelection = (ids: string[]) => {
    setSelectedPlayers(ids);
    setPlayerStats((previous) => {
      const next: Record<string, PlayerStats> = {};

      ids.forEach((userId) => {
        next[userId] = previous[userId] ?? { ...defaultPlayerStats };
      });

      return next;
    });
  };

  const handleStatChange = (
    userId: string,
    field: keyof PlayerStats,
    value: string | boolean,
  ) => {
    setPlayerStats((previous) => ({
      ...previous,
      [userId]: {
        ...previous[userId],
        [field]: typeof value === "string" ? Number(value) : value,
      },
    }));
  };

  const totalPoints = (stats: PlayerStats) =>
    stats.expansionPoints + (stats.roadsWin ? 2 : 0) + (stats.knightsWin ? 2 : 0) + stats.victoryCardPoints;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!tournamentId) return;
    if (selectedPlayers.length < 3 || selectedPlayers.length > 6) return;

    const zeroPointPlayer = selectedPlayers.find(
      (id) => totalPoints(playerStats[id] ?? defaultPlayerStats) === 0,
    );
    if (zeroPointPlayer) {
      const name = users.find((u) => u.id === zeroPointPlayer)?.name ?? 'A player';
      setSubmitError(`${name} has 0 total points. All players must have at least 1 point.`);
      return;
    }

    const players = selectedPlayers.map((userId) => {
      const stats = playerStats[userId] ?? defaultPlayerStats;
      return {
        userId,
        expansionPoints: stats.expansionPoints,
        roadsWin: stats.roadsWin,
        knightsWin: stats.knightsWin,
        victoryCardPoints: stats.victoryCardPoints,
      };
    });

    const payload: CreateGameDto = {
      type,
      tournamentId,
      players,
    };

    try {
      await createGameMutation.mutateAsync(payload);
      setSelectedPlayers([]);
      setPlayerStats({});
      setType(GAME_TYPES[0]);
      setSubmitError(null);
      onClose();
    } catch (error) {
      console.error("Failed to create game:", error);
    }
  };

  const handleClose = () => {
    if (!createGameMutation.isPending) {
      setSelectedPlayers([]);
      setPlayerStats({});
      setType(GAME_TYPES[0]);
      onClose();
    }
  };

  const canSubmit =
    selectedPlayers.length >= 3 &&
    selectedPlayers.length <= 6 &&
    Boolean(tournamentId) &&
    !createGameMutation.isPending &&
    selectedPlayers.every((id) => totalPoints(playerStats[id] ?? defaultPlayerStats) > 0);

  const footer = (
    <>
      <Button variant="outline" onClick={handleClose} disabled={createGameMutation.isPending}>
        Cancel
      </Button>
      <Button onClick={handleSubmit} disabled={!canSubmit}>
        {createGameMutation.isPending ? "Creating..." : "Create Game"}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      title="Create New Game"
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-md">
          <Gamepad2 className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-700">
            Select 3-6 players and enter their game results.
          </p>
        </div>

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{submitError}</p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Game Type
            </label>
            <select
              className="w-full px-3 py-2 border rounded-md"
              value={type}
              onChange={(e) => setType(e.target.value as GameType)}
            >
              {GAME_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {GAME_TYPE_LABELS[gt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Players ({selectedPlayers.length}/6)
            </label>
            <UserSelector
              users={users}
              selectedUserIds={selectedPlayers}
              onSelectionChange={updateSelection}
              isLoading={false}
            />
          </div>

          {selectedPlayers.length > 0 && selectedPlayers.length < 3 && (
            <p className="text-sm text-amber-600">
              Please select at least 3 players to start a game.
            </p>
          )}

          {selectedPlayers.length > 6 && (
            <p className="text-sm text-red-600">
              Maximum 6 players allowed per game.
            </p>
          )}

          {selectedPlayers.length > 0 && (
            <div className="space-y-4 pb-4">
              <h3 className="text-sm font-semibold text-gray-900">Player results</h3>
              {selectedPlayers.map((userId) => {
                const user = users.find((u) => u.id === userId);
                const stats = playerStats[userId] ?? defaultPlayerStats;
                const points = totalPoints(stats);

                return (
                  <div key={userId} className={`border rounded-lg p-4 bg-white transition-colors duration-150 ${points === 0 ? 'border-red-200 bg-red-50/10' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900">
                        {user?.name ?? userId}
                      </h4>
                      <div className="text-right">
                        <span className={`text-lg font-bold ${points === 0 ? 'text-red-500' : 'text-blue-700'}`}>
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
                          value={stats.expansionPoints}
                          onChange={(event) =>
                            handleStatChange(userId, 'expansionPoints', event.target.value)
                          }
                          className="mt-1 w-full px-3 py-2 border rounded-md"
                        />
                      </label>

                      <label className="block text-sm text-gray-700">
                        Victory Card Points
                        <input
                          type="number"
                          min={0}
                          value={stats.victoryCardPoints}
                          onChange={(event) =>
                            handleStatChange(userId, 'victoryCardPoints', event.target.value)
                          }
                          className="mt-1 w-full px-3 py-2 border rounded-md"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3 mt-3">
                      <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={stats.roadsWin}
                          onChange={(event) =>
                            handleStatChange(userId, 'roadsWin', event.target.checked)
                          }
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        Roads Win
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={stats.knightsWin}
                          onChange={(event) =>
                            handleStatChange(userId, 'knightsWin', event.target.checked)
                          }
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        Knights Win
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}