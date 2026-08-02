import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import { TournamentCard } from "../components/TournamentCard";
import { CreateTournamentModal } from "../components/CreateTournamentModal";
import { useTournaments } from "../hooks/useTournaments";
import { userIsAdmin } from "../../auth/hooks/useIsAdmin";

export function TournamentsPage() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "closed">("active");

  const { data: tournaments = [], isLoading } = useTournaments();
  const isAdmin = userIsAdmin();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tournaments…</p>
        </div>
      </div>
    );
  }

  const mapped = tournaments.map((t) => ({
    ...t,
    usersCount: t.users?.length ?? 0,
  }));

  const active = mapped.filter((t) => t.status !== "CLOSED");
  const closed = mapped.filter((t) => t.status === "CLOSED");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Tournaments</h1>
              <p className="text-gray-600 mt-1">
                Join or create competitive Catan matches
              </p>
            </div>
            {isAdmin && (
              <Button onClick={() => setOpen(true)} className="shrink-0">
                Create Tournament
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Tabs */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("closed")}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              activeTab === "closed"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            Closed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("active")}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              activeTab === "active"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            Active
          </button>
        </div>

        {/* Active Tab */}
        {activeTab === "active" && (
          <>
            {active.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
                <Trophy className="w-14 h-14 text-gray-400 mx-auto mb-4" />
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                  No active tournaments
                </h2>
                <p className="text-sm text-gray-600 mb-6">
                  Start a new tournament to keep the competition going.
                </p>
                {isAdmin && (
                  <Button onClick={() => setOpen(true)}>
                    Create First Tournament
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Active Tournaments
                  </h2>
                  <span className="text-sm text-gray-600">
                    {active.length}{" "}
                    {active.length === 1 ? "tournament" : "tournaments"}
                  </span>
                </div>
                <div className="space-y-3">
                  {active.map((tournament) => (
                    <TournamentCard
                      key={tournament.id}
                      tournament={tournament}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Closed Tab */}
        {activeTab === "closed" && (
          <>
            {closed.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
                <Trophy className="w-14 h-14 text-gray-400 mx-auto mb-4" />
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                  No closed tournaments yet
                </h2>
                <p className="text-sm text-gray-600">
                  Finished tournaments will appear here once they are archived.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Previous Tournaments
                  </h2>
                  <span className="text-sm text-gray-600">
                    {closed.length}{" "}
                    {closed.length === 1 ? "tournament" : "tournaments"}
                  </span>
                </div>
                <div className="space-y-3">
                  {closed.map((tournament) => (
                    <TournamentCard
                      key={tournament.id}
                      tournament={tournament}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <CreateTournamentModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
