# Task: Implement Authentication Flow

## Motivation

The app currently has no login UI. Users land directly on the Tournaments page without any identity context. The Profile/Dashboard page is permanently empty because `useCurrentUser()` always returns `null` — the frontend never sends a Bearer token to `/api/auth/me`.

The backend auth infrastructure is already fully implemented (Supabase JWT guard, auto-provisioning local User on first login). This task wires up the frontend to use it.

## Supabase Auth Capabilities Available

Supabase handles the following out of the box (no custom backend code needed):
- Email + password sign in
- Email + password sign up (sends confirmation email)
- Password reset via email (`supabase.auth.resetPasswordForEmail`)
- Session persistence (localStorage by default)
- JWT access tokens refreshed automatically

The `@supabase/supabase-js` package is already installed in the backend. It needs to be added to the frontend.

---

## Scope

### Frontend (main work)

1. **Supabase client** — initialize a frontend Supabase client using the public `SUPABASE_URL` and `SUPABASE_ANON_KEY` (not the service role key).
2. **Auth store** — a Zustand store (already installed) that holds the current Supabase session and exposes `login`, `signup`, `logout`, `resetPassword` actions.
3. **Login page** — `/login` route with email + password form.
4. **Sign up page** — `/signup` route with name, email, password, confirm password.
5. **Forgot password page** — `/forgot-password` route; sends reset email via Supabase.
6. **Protected routes** — unauthenticated users are redirected to `/login`. After login they are redirected to `/`.
7. **Token injection** — `lib/api.ts` and `getCurrentUser.ts` must read the access token from the Supabase session and attach it as `Authorization: Bearer <token>` on every request.
8. **Session listener** — on app mount, listen to `supabase.auth.onAuthStateChange` to keep the store in sync (handles page refresh, token refresh, logout from another tab).
9. **Logout** — accessible from the Profile tab header.

### Backend (minimal changes)

The backend auth logic is already complete. The only needed change:
- Verify that `GET /api/auth/me` correctly returns the local user after the frontend starts sending a real Bearer token. No code changes are expected, but this must be smoke-tested.

---

## New Files

### Frontend

| File | Purpose |
|---|---|
| `src/lib/supabase.ts` | Supabase client singleton (anon key) |
| `src/store/authStore.ts` | Zustand store: session state + auth actions |
| `src/features/auth/pages/LoginPage.tsx` | Login form |
| `src/features/auth/pages/SignUpPage.tsx` | Sign up form |
| `src/features/auth/pages/ForgotPasswordPage.tsx` | Forgot password form |
| `src/components/ProtectedRoute.tsx` | Wrapper that redirects to `/login` if no session |

### Environment

| Variable | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | `catan-app-frontend/.env` | Same URL as backend `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | `catan-app-frontend/.env` | Supabase project anon/public key (NOT the service role key) |

> **Note:** The anon key is safe to expose on the frontend. The service role key must never leave the backend.

---

## Files to Change

### Frontend

| File | Change |
|---|---|
| `src/lib/api.ts` | Read token from Supabase session; inject `Authorization: Bearer <token>` header on every request |
| `src/features/auth/api/getCurrentUser.ts` | Same — add `Authorization` header |
| `src/App.tsx` | Add `/login`, `/signup`, `/forgot-password` routes; wrap authenticated routes with `ProtectedRoute` |
| `src/main.tsx` | Initialize auth session listener on mount |
| `src/components/TabNavigation.tsx` | Add logout button or link on the Profile tab header |

---

## Detailed Behaviour

### Login Flow

1. User visits any protected route → redirected to `/login`.
2. User enters email + password → `supabase.auth.signInWithPassword({ email, password })`.
3. On success: session stored in Zustand + localStorage. Redirect to `/`.
4. On error: show inline error message (invalid credentials).

### Sign Up Flow

1. User visits `/signup`.
2. Fills name, email, password, confirm password.
3. Frontend calls `supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })`.
4. Supabase sends a confirmation email. Show a "Check your email" confirmation screen.
5. After email confirmation, user can log in normally. On first login, `GET /api/auth/me` auto-provisions the local `User` record.

> **Note:** The `full_name` passed in `user_metadata` at signup is what `AuthService.verifyTokenAndSyncUser` reads to set the user's `name` in the local database.

### Forgot Password Flow

1. User visits `/forgot-password` from the login page.
2. Enters email → `supabase.auth.resetPasswordForEmail(email, { redirectTo: 'http://localhost:5173/reset-password' })`.
3. Show "Check your email" confirmation.
4. User clicks link in email → lands on `/reset-password` with a token in the URL hash.
5. `/reset-password` page calls `supabase.auth.updateUser({ password: newPassword })`.

> **Note:** This requires a `/reset-password` page to be added as well (can be a stretch goal or part of this task).

### Token Injection

`lib/api.ts` must become async or read synchronously from the Zustand store:

```ts
// Example approach
import { useAuthStore } from '@/store/authStore';

export const api = async (path: string, options?: RequestInit) => {
  const session = useAuthStore.getState().session;
  const token = session?.access_token;

  const res = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });
  ...
};
```

### Protected Routes

```tsx
// ProtectedRoute redirects to /login if no session
<Route element={<ProtectedRoute />}>
  <Route path="/" element={<TournamentsPage />} />
  <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
  <Route path="/games" element={<GamesPage />} />
  <Route path="/games/:id/players" element={<GamePlayersPage />} />
  <Route path="/profile" element={<DashboardPage />} />
</Route>
<Route path="/login" element={<LoginPage />} />
<Route path="/signup" element={<SignUpPage />} />
<Route path="/forgot-password" element={<ForgotPasswordPage />} />
<Route path="/reset-password" element={<ResetPasswordPage />} />
```

---

## Acceptance Criteria

- [ ] Unauthenticated users are always redirected to `/login` when visiting any app route.
- [ ] Login with valid credentials redirects to `/` and populates `useCurrentUser()` with the local user.
- [ ] Login with invalid credentials shows a clear error message, does not redirect.
- [ ] Sign up with a new email sends a Supabase confirmation email; user sees a confirmation screen.
- [ ] After confirming email and logging in, a local `User` record is auto-created with the correct name.
- [ ] Forgot password sends a reset email; user sees a confirmation screen.
- [ ] Reset password link lands on `/reset-password` and allows setting a new password.
- [ ] All API calls include `Authorization: Bearer <token>` when a session is active.
- [ ] `GET /api/auth/me` returns the correct local user when called with a valid token.
- [ ] The Dashboard/Profile page displays real user stats (no longer always empty).
- [ ] Logout clears the session and redirects to `/login`.
- [ ] Page refresh preserves the session (Supabase localStorage persistence).

## Known Constraints

- The Supabase anon key must be obtained from the Supabase project dashboard (API settings). It is different from the service role key in the backend `.env`.
- Email confirmation is enabled by default in Supabase. If testing locally, it can be disabled in Supabase Auth settings ("Confirm email" toggle).
- The `resetPasswordForEmail` redirect URL must be added to Supabase's allowed redirect URLs list in the Auth settings.
