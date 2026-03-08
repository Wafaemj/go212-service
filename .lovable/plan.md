
Goal: remove the infinite loading state on `/admin` in a fail-safe, secure way (deny-by-default), and ignore the unrelated Lovable `postMessage` warning.

1) Root-cause fix in auth state management (`src/hooks/useAuth.tsx`)
- Refactor auth initialization into a single deterministic flow:
  - Restore session first (`getSession`), then compute admin status.
  - Do not block inside `onAuthStateChange` with awaited chained auth-dependent operations.
- Add a hardened `resolveAdminStatus(userId)` helper:
  - Calls backend role-check RPC.
  - Handles both returned errors and thrown errors.
  - Returns `false` on any failure (secure fallback).
- Add timeout protection (for both session restore and admin-role check):
  - If request hangs, stop loading and fall back to `isAdmin = false`.
  - Prevents “spinner forever” even on network/API stalls.
- Add `try/catch/finally` guarantees:
  - `loading` must always become `false` in every branch.
- Add unmount guard:
  - Avoid state updates after component unmount.

2) Route hardening so UI never blocks forever (`src/pages/AdminDashboard.tsx`, `src/pages/LoginPage.tsx`)
- Admin page:
  - Keep spinner only while auth is genuinely resolving.
  - After auth resolves, immediately redirect unauthorized users (replace navigation) and avoid rendering protected UI.
- Login page:
  - If user is already authenticated admin and auth is resolved, redirect immediately to `/admin`.
- This removes ambiguous intermediate states and prevents loops/stalls.

3) Security behavior (must remain strict)
- Keep admin access server-validated via role RPC only.
- Never trust client storage for role.
- On timeout/error: fail closed (`isAdmin = false`) and redirect to login.
- No database schema/policy change required for this fix.

4) Non-blocking console warning handling
- Treat `lovable.js postMessage origin mismatch` as benign platform noise (not root cause).
- Keep focus on auth readiness logic; optionally reduce debug noise with targeted auth error logging.

Technical details (implementation-focused)
- Files to update:
  - `src/hooks/useAuth.tsx` (main fix)
  - `src/pages/AdminDashboard.tsx` (guard rendering/redirect behavior)
  - `src/pages/LoginPage.tsx` (redirect behavior consistency)
- Key implementation pattern:
  - `loading=true` only during initial auth resolution cycle.
  - `onAuthStateChange` triggers async “fire-and-forget” resolver.
  - Resolver always exits via `finally => setLoading(false)` (unless unmounted).
  - Add `Promise.race([... , timeout])` for “never hang” guarantee.

Validation checklist
- Open `/admin` while logged out → redirects to `/login` quickly (no infinite spinner).
- Login with admin account → reaches `/admin` reliably.
- Refresh hard on `/admin` while authenticated → resolves and renders dashboard.
- Simulate backend delay/failure on role check → spinner stops; user is safely denied (redirect/login).
- Confirm no regression on public routes (`/`, `/goevent`, etc.).
