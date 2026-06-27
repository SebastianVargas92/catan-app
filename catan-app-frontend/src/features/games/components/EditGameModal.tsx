import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Gamepad2 } from "lucide-react";
import { useUpdateGame } from "../hooks/useGames";
import type { Game } from "../types";
import { GAME_TYPES, GAME_TYPE_LABELS, type GameType } from "@/shared/types/game";
import type { UpdateGameDto, UpdateGamePlayerDto } from "../api/updateGame";

interface EditGameModalProps {
  open: boolean;
  onClose: () => void;
  game: Game;
}

type PlayerEditStats = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export function EditGameModal({
  open,
  onClose,
  game,
}: EditGameModalProps) {
  const [gameType, setGameType] = useState<GameType>(game.type);
  const [playerStats, setPlayerStats] = useState<Record<string, PlayerEditStats>>({});

  const updateGameMutation = useUpdateGame(game.id);

  // Initialize stats when game or open changes
  useEffect(() => {
    if (open && game) {
      setGameType(game.type);
      const initialStats: Record<string, PlayerEditStats> = {};
      game.players.forEach((player) => {
        initialStats[player.id] = {
          expansionPoints: player.expansionPoints,
          roadsWin: player.roadsWin,
          knightsWin: player.knightsWin,
          victoryCardPoints: player.victoryCardPoints,
        };
      });
      setPlayerStats(initialStats);
    }
  }, [open, game]);

  const handleStatChange = (
    playerId: string,
    field: keyof PlayerEditStats,
    value: string | boolean,
  ) => {
    setPlayerStats((previous) => ({
      ...previous,
      [playerId]: {
        ...previous[playerId],
        [field]: typeof value === "string" ? Number(value) : value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!game) return;

    const playersPayload: UpdateGamePlayerDto[] = game.players.map((p) => {
      const stats = playerStats[p.id] ?? {
        expansionPoints: p.expansionPoints,
        roadsWin: p.roadsWin,
        knightsWin: p.knightsWin,
        victoryCardPoints: p.victoryCardPoints,
      };
      return {
        id: p.id,
        expansionPoints: stats.expansionPoints,
        roadsWin: stats.roadsWin,
        knightsWin: stats.knightsWin,
        victoryCardPoints: stats.victoryCardPoints,
      };
    });

    const payload: UpdateGameDto = {
      type: gameType,
      players: playersPayload,
    };

    try {
      await updateGameMutation.mutateAsync(payload);
      onClose();
    } catch (error) {
      console.error("Failed to update game:", error);
    }
  };

  const isSubmitting = updateGameMutation.isPending;

  const footer = (
    <>
      <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button onClick={handleSubmit} disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save Changes"}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={`Edit Game Results`}
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-md">
          <Gamepad2 className="w-5 h-5 text-blue-600" />
          <p className="text-sm text-blue-700">
            Modify the points or achievements for the players.Ranks and winners will recalculate automatically on save.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Game Type
            </label>
            <select
              value={gameType}
              onChange={(e) => setGameType(e.target.value as GameType)}
              className="w-full px-3 py-2 border rounded-md bg-white text-sm"
              disabled={isSubmitting}
            >
              {GAME_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {GAME_TYPE_LABELS[gt]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4 pb-4">
            <h3 className="text-sm font-semibold text-gray-900">Player stats</h3>
            {game.players.map((player) => {
              const stats = playerStats[player.id] ?? {
                expansionPoints: player.expansionPoints,
                roadsWin: player.roadsWin,
                knightsWin: player.knightsWin,
                victoryCardPoints: player.victoryCardPoints,
              };

              const computedTotal =
                stats.expansionPoints +
                stats.victoryCardPoints +
                (stats.roadsWin ? 2 : 0) +
                (stats.knightsWin ? 2 : 0);

              return (
                <div key={player.id} className="border rounded-lg p-4 bg-white">
                  <div className="flex items-center justify-between mb-3 border-b pb-2">
                    <h4 className="font-medium text-gray-900">
                      {player.user.name}
                    </h4>
                    <span className="text-lg font-bold text-blue-700">
                      {computedTotal} pts
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Expansion Points
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={stats.expansionPoints}
                        onChange={(event) =>
                          handleStatChange(player.id, 'expansionPoints', event.target.value)
                        }
                        className="mt-1 w-full px-3 py-2 border rounded-md text-sm"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Victory Card Points
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={stats.victoryCardPoints}
                        onChange={(event) =>
                          handleStatChange(player.id, 'victoryCardPoints', event.target.value)
                        }
                        className="mt-1 w-full px-3 py-2 border rounded-md text-sm"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 mt-3">
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={stats.roadsWin}
                        onChange={(event) =>
                          handleStatChange(player.id, 'roadsWin', event.target.checked)
                        }
                        className="h-4 w-4 rounded border-gray-300"
                        disabled={isSubmitting}
                      />
                      Roads Win
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={stats.knightsWin}
                        onChange={(event) =>
                          handleStatChange(player.id, 'knightsWin', event.target.checked)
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
        </div>
      </form>
    </Modal>
  );
}
