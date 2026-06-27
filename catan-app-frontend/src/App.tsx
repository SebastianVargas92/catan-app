import { BrowserRouter, Routes, Route } from "react-router-dom"
import { TournamentsPage } from "./features/tournaments/pages/TournamentsPage"
import { TournamentDetailPage } from "./features/tournaments/pages/TournamentDetailPage"
import { GamesPage } from "./features/games/pages/GamesPage"
import { GamePlayersPage } from "./features/gamePlayer/pages/GamePlayersPage"
import { DashboardPage } from "./features/dashboard/pages/DashboardPage"
import { TabNavigation } from "./components/TabNavigation"
import { ProtectedRoute } from "./components/ProtectedRoute"
import { LoginPage } from "./features/auth/pages/LoginPage"
import { SignUpPage } from "./features/auth/pages/SignUpPage"
import { ForgotPasswordPage } from "./features/auth/pages/ForgotPasswordPage"
import { ResetPasswordPage } from "./features/auth/pages/ResetPasswordPage"

function App() {
  return (
    <BrowserRouter>
      <div className="pb-16">
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<TournamentsPage />} />
            <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
            <Route path="/games" element={<GamesPage />} />
            <Route path="/games/:id/players" element={<GamePlayersPage />} />
            <Route path="/profile" element={<DashboardPage />} />
          </Route>
        </Routes>
      </div>
      <TabNavigation />
    </BrowserRouter>
  )
}

export default App